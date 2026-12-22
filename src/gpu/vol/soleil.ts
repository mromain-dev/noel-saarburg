import { H, W } from '../../config';
import type { EtatDuVol } from '../../evasion/vol/etat';
import type { PoseDeLaNavette } from '../../evasion/vol/images';
import { LUMIERE } from '../lueur';
import { Atelier, type Effet3D, type Passe, type Puce, calme } from '../puce';
import { avecLeSocle } from '../socle';
import { SceneDuSoleil, TAILLE_DU_CADRE } from './cadre';
import code from './soleil.wgsl?raw';

/** Le côté de la table de bruit, qui se répète ; celui de l'image de la navette (la plus grande pose, au looping, en fait 56). */
const BRUIT = 256;
const COTE = 64;
/** Les poussières d'or dans la lumière. */
const POUSSIERES = 150;
/** Celles que le fil de lumière sème. */
const ETINCELLES = 60;

/**
 * Le soleil du matin, à la fin du vol (docs/evasion.md, « Le soleil »). Il reçoit l'image peinte, avec la sorte de chaque pixel notée
 * dans son opacité (`SORTES`, src/evasion/vol/rendu.ts), et y ajoute la lumière : les rayons, le halo, la mer de nuages allumée,
 * la poussière d'or, et la navette qui s'en va. Trois petites passes à demi-taille, puis une seule à l'écran.
 */
export class SoleilDuVol implements Effet3D {
  private readonly scene = new SceneDuSoleil();
  private readonly calme = calme();
  private readonly cadre: Gpu;
  private readonly fil: Gpu;
  private readonly image: { texture: Gpu; vue: Gpu };
  private readonly navette: { texture: Gpu; vue: Gpu };
  private readonly bruit: Gpu;
  private readonly demies: Gpu[];
  private readonly boucle: Gpu;
  /** La pose déjà envoyée à la puce. */
  private pose: PoseDeLaNavette | null = null;

  private constructor(
    readonly atelier: Atelier,
    private readonly passes: Record<'source' | 'fins' | 'larges' | 'finir' | 'fil' | 'navette' | 'poussiere' | 'etincelle', Passe>,
    bruit: Gpu,
  ) {
    const a = atelier;
    this.cadre = a.tampon(TAILLE_DU_CADRE * 4, GPUBufferUsage.UNIFORM);
    this.fil = a.tampon(this.scene.fil.points, GPUBufferUsage.STORAGE);
    this.image = a.texture(W, H, 'rgba8unorm');
    this.navette = a.texture(COTE, COTE, 'rgba8unorm');
    this.demies = [0, 1].map(() => a.texture(W / 2, H / 2, LUMIERE).vue);
    this.boucle = boucle(a);
    this.bruit = bruit;
  }

  static async faire(puce: Puce): Promise<SoleilDuVol> {
    const a = new Atelier(puce);
    const m = a.module(avecLeSocle(code));
    const dessin = (vs: string, fs: string) => {
      const pose = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
      return a.device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module: m, entryPoint: vs },
        fragment: { module: m, entryPoint: fs, targets: [{ format: a.format, blend: { color: pose, alpha: pose } }] },
        primitive: { topology: 'triangle-strip' },
      });
    };
    const [bruiter, source, fins, larges, finir, fil, navette, poussiere, etincelle] = await Promise.all([
      a.plein(m, 'bruiter', 'rgba8unorm'),
      a.plein(m, 'source', LUMIERE),
      a.plein(m, 'rayonsFins', LUMIERE),
      a.plein(m, 'rayonsLarges', LUMIERE),
      a.plein(m, 'finir', a.format),
      dessin('vsFil', 'fsFil'),
      dessin('vsNavette', 'fsNavette'),
      dessin('vsPoussiere', 'fsPoussiere'),
      dessin('vsEtincelle', 'fsPoussiere'),
    ]);
    // La table de bruit se peint une fois pour toutes.
    const bruit = a.texture(BRUIT, BRUIT, 'rgba8unorm').vue;
    const enc = a.device.createCommandEncoder();
    a.peindre(enc, bruiter, bruit, {});
    a.device.queue.submit([enc.finish()]);
    return new SoleilDuVol(a, { source, fins, larges, finir, fil, navette, poussiere, etincelle }, bruit);
  }

  /** L'image la plus lourde : l'envolée, la navette encore grande. */
  essayer(): void {
    this.scene.cadre.set([340.5, 124.5, 1, 0.3, 200, 2000, 0.1, 60, 250, 124, 0.8, 0.9, 48, 24, 0.4, 1, 0, 38, 0, 0]);
    this.peindre();
  }

  /** `pixels` : l'image peinte pour la puce (`RenduDuVol.dessiner(…, true)`) ; `pose` : l'image de la navette en ce moment. */
  dessiner(pixels: ArrayBufferView, e: EtatDuVol, fraction: number, pose: PoseDeLaNavette): void {
    const a = this.atelier;
    this.scene.suivre(e, fraction, pose, this.calme);
    a.envoyer(this.image.texture, pixels, W * 4, W, H);
    if (e.mode === 'fini') {
      if (pose !== this.pose) a.envoyer(this.navette.texture, pose.px, pose.l * 4, Math.min(COTE, pose.l), Math.min(COTE, pose.h));
      this.pose = pose;
      a.device.queue.writeBuffer(this.fil, 0, this.scene.fil.points);
    }
    this.peindre();
  }

  private peindre(): void {
    const { atelier: a, passes, demies } = this;
    const cadre = { buffer: this.cadre };
    a.device.queue.writeBuffer(this.cadre, 0, this.scene.cadre);
    const enc = a.device.createCommandEncoder();
    a.peindre(enc, passes.source, demies[0], { 0: cadre, 2: this.boucle, 3: this.image.vue, 4: this.bruit });
    a.peindre(enc, passes.fins, demies[1], { 0: cadre, 1: a.lisse, 5: demies[0] });
    a.peindre(enc, passes.larges, demies[0], { 0: cadre, 1: a.lisse, 5: demies[1] });
    const p = enc.beginRenderPass({ colorAttachments: [{ view: a.ecran(), loadOp: 'clear', storeOp: 'store' }] });
    const poser = (passe: Passe, liens: Record<number, Gpu>, points: number, fois = 1, premier = 0) => {
      p.setPipeline(passe);
      p.setBindGroup(0, a.groupe(passe, liens));
      p.draw(points, fois, 0, premier);
    };
    poser(passes.finir, { 0: cadre, 1: a.lisse, 2: this.boucle, 3: this.image.vue, 4: this.bruit, 5: demies[0] }, 3);
    if (this.scene.cadre[15] > 0) {
      const { premier, dernier } = this.scene.fil;
      if (dernier >= 0) {
        const liens = { 0: cadre, 7: { buffer: this.fil } };
        poser(passes.fil, liens, 4, dernier + 1 - premier, premier);
        poser(passes.etincelle, liens, 4, ETINCELLES);
      }
      poser(passes.navette, { 0: cadre, 6: this.navette.vue }, 4);
    }
    poser(passes.poussiere, { 0: cadre, 1: a.lisse, 5: demies[0] }, 4, POUSSIERES);
    p.end();
    a.device.queue.submit([enc.finish()]);
  }
}

/** Lisse, et qui se répète : pour la table de bruit. */
const boucle = (a: Atelier): Gpu => a.device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' });
