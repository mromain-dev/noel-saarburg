import { cameraDe } from '../../ville/vue';
import { VUE } from '../../ville/interface';
import type { CartesDeLumiere } from '../../ville/lumiere';
import type { VueDessinee } from '../../ville/rendu';
import { LUMIERE, Lueur } from '../lueur';
import { Atelier, type Effet3D, type Passe, type Puce } from '../puce';
import { avecLeSocle } from '../socle';
import { COTE_DE_LA_BRUME, OMBRES, TAILLE_DES_REGLAGES, coinDeLaVue, cubeDeBrume, ombresDeLaVille, profondeurs, reglages } from './air';
import code from './air.wgsl?raw';

const { largeur: L, hauteur: HV } = VUE;
/** Les flocons des deux nuées, celle qui va loin et celle qui entoure Peter (`PROCHES`, air.wgsl). */
const FLOCONS = 3700;
/** Les étages de la lueur : deux, un petit halo autour des fenêtres. */
const ETAGES = 2;
/** Plus haut que tous les murs de la ville : pour l'essai, avant d'avoir une ville. */
const HAUT_DE_L_ESSAI = 2;

type Image = { texture: Gpu; vue: Gpu };

/**
 * L'air et la neige de la ville (docs/ville.md) : il reçoit la vue peinte par le processeur, sans sa neige ni son halo, et rend
 * la même, l'air éclairé autour des lampes, ce qui brille qui déborde un peu, et la neige dans la vraie profondeur.
 * Sa toile a la taille de la vue : il ne peut pas toucher à l'habillage.
 */
export class EffetDeLaVille implements Effet3D {
  private readonly nombres = new Float32Array(TAILLE_DES_REGLAGES);
  private readonly fond = new Float32Array(L * HV);
  /** Ce que la puce a déjà : la profondeur de cette vue-là, les ombres de cette ville-là. */
  private rendu: VueDessinee | null = null;
  private vue = -1;
  private cartes: CartesDeLumiere | null = null;
  /** Le premier pixel de la vue dans l'image peinte : gardé, pour ne rien créer d'une image à l'autre. */
  private peinture: Uint8ClampedArray | null = null;
  private coin: Uint8Array | null = null;

  private constructor(
    readonly atelier: Atelier,
    private readonly lueur: Lueur,
    private readonly passes: { brillance: Passe; air: Passe; neige: Passe },
    private readonly images: { peint: Image; fond: Image; brillance: Image; ombres: Image },
    private readonly brume: Gpu,
    private readonly tour: Gpu,
    private readonly tampon: Gpu,
  ) {}

  static async faire(puce: Puce): Promise<EffetDeLaVille> {
    const a = new Atelier(puce, L, HV);
    const m = a.module(avecLeSocle(code));
    const [lueur, brillance, air, neige] = await Promise.all([
      Lueur.faire(a, L, HV, ETAGES),
      a.plein(m, 'brillance', LUMIERE),
      a.plein(m, 'air', a.format),
      a.device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module: m, entryPoint: 'flocon' },
        fragment: {
          module: m,
          entryPoint: 'neige',
          targets: [{ format: a.format, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }],
        },
        primitive: { topology: 'triangle-strip' },
      }),
    ]);
    const images = { peint: a.texture(L, HV, 'rgba8unorm'), fond: a.texture(L, HV, 'r32float'), brillance: a.texture(L, HV, LUMIERE), ombres: a.texture(OMBRES.largeur, OMBRES.hauteur, 'rgba8unorm') };
    const N = COTE_DE_LA_BRUME;
    const { COPY_DST, TEXTURE_BINDING } = GPUTextureUsage;
    const cube = a.device.createTexture({ size: [N, N, N], dimension: '3d', format: 'r8unorm', usage: COPY_DST | TEXTURE_BINDING });
    a.device.queue.writeTexture({ texture: cube }, cubeDeBrume(), { bytesPerRow: N, rowsPerImage: N }, [N, N, N]);
    const boucle = { addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear' };
    return new EffetDeLaVille(a, lueur, { brillance, air, neige }, images, cube.createView(), a.device.createSampler(boucle), a.tampon(TAILLE_DES_REGLAGES * 4, GPUBufferUsage.UNIFORM));
  }

  /**
   * Dessine l'instant : `rendu`, la vue que le processeur vient de peindre dans `sortie` (l'image de l'écran, `largeur` pixels par ligne) ;
   * `part` : le fondu, de 0 à 1. La profondeur ne part à la puce que si la vue a changé.
   */
  dessiner(rendu: VueDessinee, sortie: Uint8ClampedArray, largeur: number, decalage: number, part: number): void {
    const { atelier: a, images } = this;
    const { tampon, cartes, camera } = rendu;
    if (!cartes || !camera) return;
    if (this.cartes !== cartes) {
      this.cartes = cartes;
      a.envoyer(images.ombres.texture, ombresDeLaVille(cartes), OMBRES.largeur * 4, OMBRES.largeur, OMBRES.hauteur);
    }
    if (this.rendu !== rendu || this.vue !== rendu.numeroDeLaVue) {
      this.rendu = rendu;
      this.vue = rendu.numeroDeLaVue;
      a.envoyer(images.fond.texture, profondeurs(tampon, this.fond), L * 4, L, HV);
    }
    if (this.peinture !== sortie || !this.coin) {
      this.peinture = sortie;
      this.coin = new Uint8Array(sortie.buffer, sortie.byteOffset + coinDeLaVue(largeur, decalage));
    }
    a.envoyer(images.peint.texture, this.coin, largeur * 4, L, HV);
    reglages(camera, rendu.temps, part, cartes.hautMax, this.nombres);
    this.peindre();
  }

  private peindre(): void {
    const { atelier: a, passes, images, tampon: buffer } = this;
    a.device.queue.writeBuffer(buffer, 0, this.nombres);
    const vue = { buffer };
    const enc = a.device.createCommandEncoder();
    a.peindre(enc, passes.brillance, images.brillance.vue, { 2: images.peint.vue, 3: images.fond.vue });
    const lueur = this.lueur.passer(enc, images.brillance.vue);
    const p = enc.beginRenderPass({ colorAttachments: [{ view: a.ecran(), loadOp: 'clear', storeOp: 'store' }] });
    p.setPipeline(passes.air);
    p.setBindGroup(0, a.groupe(passes.air, { 0: a.lisse, 1: vue, 2: images.peint.vue, 3: images.fond.vue, 4: lueur, 5: images.ombres.vue, 6: this.brume, 7: this.tour }));
    p.draw(3);
    p.setPipeline(passes.neige);
    p.setBindGroup(0, a.groupe(passes.neige, { 0: a.lisse, 1: vue, 3: images.fond.vue, 5: images.ombres.vue }));
    p.draw(4, FLOCONS);
    p.end();
    a.device.queue.submit([enc.finish()]);
  }

  /** La mesure : le regard sur le pont, les trois lampes et tous les flocons. */
  essayer(): void {
    this.fond.fill(4);
    this.atelier.envoyer(this.images.fond.texture, this.fond, L * 4, L, HV);
    this.rendu = null;
    reglages(cameraDe(5, 5, 'nord'), 60, 1, HAUT_DE_L_ESSAI, this.nombres);
    this.peindre();
  }
}
