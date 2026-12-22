import { H, W } from '../../config';
import { FLOCONS_MAX } from '../../route/effets';
import { VUE_H } from '../../route/camera';
import { LUMIERE, Lueur } from '../lueur';
import { Atelier, type Effet3D, type Passe, type Puce } from '../puce';
import { avecLeSocle } from '../socle';
import { COTE_DU_BRUIT, EnvoiDeLaRoute, HALOS_MAX, NOMBRES, PAR_HALO, POUDRE_MAX, RANG, bruitDeLAir } from './envoi';
import code from './route.wgsl?raw';

/** Ce que l'image peinte donne à la puce : ses couleurs, et pour chaque pixel sa profondeur et sa teinte (src/route/rendu.ts). */
export interface ImagePeinte {
  readonly rgba: Uint8ClampedArray | Uint8Array;
  readonly profondeurs: Float32Array;
  readonly indices: Uint8Array;
}

type Image2D = { texture: Gpu; vue: Gpu };

/**
 * La lumière et la neige de la route, sur la puce graphique (PLAN_3D.md, docs/route.md). Elle reçoit l'image peinte et rend
 * l'image entière, éclairée : les phares ont un volume dans l'air, ce qui brille déborde, les flocons s'allument en traversant la lumière.
 * Là où il n'y a pas de lumière à ajouter, chaque pixel sort tel qu'il est entré.
 *
 * Trois temps par image : ce qui brille, à demi-taille ; son étalement (`Lueur`) ; puis, d'un seul trait, l'image, les halos et les flocons.
 */
export class EffetDeLaRoute implements Effet3D {
  private readonly couleurs: Image2D;
  private readonly profondeur: Image2D;
  private readonly teintes: Image2D;
  private readonly brille: Image2D;
  private readonly emission: Image2D;
  private readonly air: Gpu;
  private readonly repete: Gpu;
  private readonly nombres: Gpu;
  private readonly nombresLies: { buffer: Gpu };
  private readonly halos: Gpu;
  private readonly flocons: Gpu;
  private essai: { envoi: EnvoiDeLaRoute; image: ImagePeinte } | null = null;

  private constructor(
    readonly atelier: Atelier,
    private readonly lueur: Lueur,
    private readonly passes: Record<'emettre' | 'composer' | 'halo' | 'flocon' | 'poudre', Passe>,
  ) {
    const a = atelier;
    const { UNIFORM, VERTEX } = GPUBufferUsage;
    this.couleurs = a.texture(W, H, 'rgba8unorm');
    this.profondeur = a.texture(W, VUE_H, 'r32float');
    this.teintes = a.texture(W, VUE_H, 'r8uint');
    this.brille = a.texture(256, 1, 'r8unorm');
    this.emission = a.texture(W / 2, H / 2, LUMIERE);
    const n = COTE_DU_BRUIT;
    const { TEXTURE_BINDING, COPY_DST } = GPUTextureUsage;
    const bruit = a.device.createTexture({ size: [n, n, n], format: 'r8unorm', dimension: '3d', usage: TEXTURE_BINDING | COPY_DST });
    a.device.queue.writeTexture({ texture: bruit }, bruitDeLAir(), { bytesPerRow: n, rowsPerImage: n }, [n, n, n]);
    this.air = bruit.createView();
    const m = 'repeat';
    this.repete = a.device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: m, addressModeV: m, addressModeW: m });
    this.nombres = a.tampon(4 * NOMBRES, UNIFORM);
    this.nombresLies = { buffer: this.nombres };
    this.halos = a.tampon(4 * HALOS_MAX * PAR_HALO, VERTEX);
    this.flocons = a.tampon(16 * FLOCONS_MAX, VERTEX);
  }

  static async faire(puce: Puce): Promise<EffetDeLaRoute> {
    const a = new Atelier(puce);
    const m = a.module(avecLeSocle(code));
    /** Un dessin en carrés, un par lampe ou par flocon : ses vecteurs de quatre nombres, et comment il se pose sur l'image. */
    const carres = (sommet: string, fragment: string, vecteurs: number, melange: object): Promise<Passe> =>
      a.device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: {
          module: m,
          entryPoint: sommet,
          buffers: vecteurs === 0 ? [] : [{ arrayStride: 16 * vecteurs, stepMode: 'instance', attributes: Array.from({ length: vecteurs }, (_, k) => ({ shaderLocation: k, offset: 16 * k, format: 'float32x4' })) }],
        },
        fragment: { module: m, entryPoint: fragment, targets: [{ format: a.format, blend: { color: melange, alpha: { srcFactor: 'zero', dstFactor: 'one' } } }] },
        primitive: { topology: 'triangle-strip' },
      });
    const [emettre, composer, halo, flocon, poudre, lueur] = await Promise.all([
      a.plein(m, 'emettre', LUMIERE),
      a.plein(m, 'composer', a.format),
      // La lumière s'ajoute à ce qui reste jusqu'au blanc : jamais de bord brûlé.
      carres('halo', 'briller', 2, { srcFactor: 'one', dstFactor: 'one-minus-src' }),
      carres('flocon', 'neiger', 1, { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }),
      carres('poudre', 'neiger', 0, { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }),
      Lueur.faire(a, W / 2, H / 2, 4),
    ]);
    return new EffetDeLaRoute(a, lueur, { emettre, composer, halo, flocon, poudre });
  }

  /** Dessine l'image éclairée sur la toile de l'atelier. */
  dessiner(envoi: EnvoiDeLaRoute, image: ImagePeinte): void {
    const { atelier: a, passes: p } = this;
    const { queue } = a.device;
    a.envoyer(this.couleurs.texture, image.rgba, 4 * W, W, H);
    a.envoyer(this.profondeur.texture, image.profondeurs, 4 * W, W, VUE_H);
    a.envoyer(this.teintes.texture, image.indices, W, W, VUE_H);
    a.envoyer(this.brille.texture, envoi.brille, 256, 256, 1);
    queue.writeBuffer(this.nombres, 0, envoi.nombres);
    if (envoi.combienDeHalos) queue.writeBuffer(this.halos, 0, envoi.halos, 0, PAR_HALO * envoi.combienDeHalos);
    if (envoi.combienDeFlocons) queue.writeBuffer(this.flocons, 0, envoi.flocons, 0, 4 * envoi.combienDeFlocons);
    const enc = a.device.createCommandEncoder();
    const nombres = this.nombresLies;
    a.peindre(enc, p.emettre, this.emission.vue, { 1: this.couleurs.vue, 2: this.profondeur.vue, 3: this.teintes.vue, 4: this.brille.vue });
    const lueur = this.lueur.passer(enc, this.emission.vue);
    const passe = enc.beginRenderPass({ colorAttachments: [{ view: a.ecran(), loadOp: 'clear', storeOp: 'store' }] });
    const tracer = (pipeline: Passe, liens: Record<number, Gpu>, tampon: Gpu | null, sommets: number, combien: number) => {
      if (combien === 0) return;
      passe.setPipeline(pipeline);
      passe.setBindGroup(0, a.groupe(pipeline, liens));
      if (tampon) passe.setVertexBuffer(0, tampon);
      passe.draw(sommets, combien);
    };
    tracer(p.composer, { 0: nombres, 1: this.couleurs.vue, 2: this.profondeur.vue, 3: this.teintes.vue, 4: this.brille.vue, 5: this.air, 6: this.repete, 7: lueur, 8: a.lisse }, null, 3, 1);
    const seuls = { 0: nombres, 2: this.profondeur.vue };
    tracer(p.halo, seuls, this.halos, 4, envoi.combienDeHalos);
    tracer(p.poudre, seuls, null, 4, envoi.combienDePoudre);
    tracer(p.flocon, seuls, this.flocons, 4, envoi.combienDeFlocons);
    passe.end();
    queue.submit([enc.finish()]);
  }

  /** L'image la plus lourde : la tempête de nuit à la sortie du tunnel, mille flocons, vingt lampes. */
  essayer(): void {
    if (!this.essai) {
      const envoi = new EnvoiDeLaRoute();
      const V: Rang = (rang, a, b, c, d) => envoi.mettre(RANG[rang], a, b, c, d);
      V('voiture', 0, 0, 1, 0);
      V('phares', 1, 0.95, 0.84, 0.05);
      V('miel', 1, 0.8, 0.5, 0);
      V('air', 0, 0, 0, 2);
      V('soleil', 100, 40, 0.1, 0);
      V('sortie', 0, 2, 60, 0.3);
      V('tunnel', 1e4, 1e4, 0, 0);
      V('vol', 0, -2.4, -30, 0);
      V('ambiance', 0.4, 0.4, 0.6, 1);
      V('vue', 35, 240, 0.04, 12);
      V('poudre', 0, 0, 0, 1);
      for (let k = 0; k < 24; k++) envoi.halo(20 + 18 * k, 100, 12, 30, [255, 200, 120], 0.3, 1);
      for (let k = 0; k < 4 * FLOCONS_MAX; k += 4) envoi.flocons.set([((k * 7) % 40) - 20, (k * 3) % 11, 3 + (k % 60), 1], k);
      envoi.combienDeFlocons = FLOCONS_MAX;
      envoi.combienDePoudre = POUDRE_MAX;
      envoi.brille.fill(128);
      this.essai = { envoi, image: { rgba: new Uint8Array(4 * W * H).fill(60), profondeurs: new Float32Array(W * H).fill(200), indices: new Uint8Array(W * H) } };
    }
    this.dessiner(this.essai.envoi, this.essai.image);
  }
}

type Rang = (rang: keyof typeof RANG, a: number, b: number, c: number, d: number) => void;
