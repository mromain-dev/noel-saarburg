import commun from './commun.wgsl?raw';
import calcul from './calcul.wgsl?raw';
import espace from './espace.wgsl?raw';
import objets from './objets.wgsl?raw';
import image from './image.wgsl?raw';
import { H, W } from '../config';
import { PIXEL, trier } from './mode';
import { ecriteaux, placeDeLImage } from './ecriteaux';
import type { DecorPuce } from './decorPuce';
import { CHAMP, PLACES, champDeDistance, maillage, neigePosee } from './glyphes';
import { CHOCS, T_ECLAT, ambianceA, borner, cameraA, forceDuChoc, lettreA, lisser, vitesseA } from './choregraphie';

/**
 * Le moteur : WebGPU, sans bibliothèque. À chaque image, la puce graphique calcule les vagues de la barrière et les grains,
 * puis dessine la nébuleuse, la scène, la lueur, les rayons et la pellicule.
 */

const GRAINS = PIXEL ? 9216 : 36864;
/** En gros pixels, dix fois moins de points à l'écran : bien moins d'étincelles suffisent. */
const PART = PIXEL ? 0.2 : 1;
/** Les échantillons par pixel : quatre lissent les bords ; un seul les laisse francs. */
const ECHANTILLONS = PIXEL ? 1 : 4;
const ETINCELLES = (GRAINS * 2) / 3;
/** Le côté des faces du reflet, et le nombre de réductions de la lueur. */
const REFLET = 96;
const LUEURS = 6;
/** Sous-pas des vagues par image. */
const VAGUES = 4;

export interface Options {
  /** Pas de secousse, pas d'éclair, pas de flou : le réglage « réduire les animations » du téléphone. */
  calme?: boolean;
  hdr?: boolean;
  /** Dans un jeu : les couleurs ordinaires (sRGB), celles de ses autres images, et pas d'aide à l'écran. */
  dansLeJeu?: boolean;
  /** Ce que le jeu ajoute à la scène : son décor (decorPuce.ts). */
  decor?: DecorPuce;
}

type Ressource = Gpu;
interface Passe {
  pipeline: Gpu;
  /** Les numéros des ressources que ce shader lit. */
  liens: readonly number[];
}

export class Moteur {
  t = -1;
  /** La part de la définition de l'écran à laquelle la scène se calcule. */
  echelle = 0.62;
  doigt: [number, number] = [0, 0];
  hdr = false;
  /** Vrai si la puce graphique est simulée par le processeur : bien trop lent. */
  simulee = false;
  /** L'instant de l'image d'avant : un choc tombé entre les deux lance ses étincelles, une seule fois. */
  private tAvant = -1;
  private image = 0;
  private chemin = 0;
  private cheminDuGaz = 0;
  private grain = 0;
  private bascule = 0;
  private cadre = new Float32Array(23 * 4);
  private etats = new Float32Array(PLACES.length * 16);
  private passes: Record<string, Passe> = {};
  private fixes: Record<number, Ressource> = {};
  private tailles: Gpu = null;
  private vues: Gpu = {};
  private modules: Record<string, Gpu> = {};
  private tampons: Record<string, Gpu> = {};
  private compte = { lettres: 0, neige: 0 };
  private formatHdr = 'rgba16float';
  private facesDuReflet: Gpu[] = [];
  private texte: Gpu = null;
  private ondes: Gpu[] = [];
  /** Les groupes de liens déjà faits, par pipeline et par ressources : rien à refaire d'une image à l'autre. */
  private groupes = new Map<string, Gpu>();
  private rangs = new WeakMap<object, number>();
  private rang = 0;

  private constructor(
    readonly device: Gpu,
    private readonly toile: HTMLCanvasElement,
    private readonly contexte: Gpu,
    private readonly formatEcran: string,
    private readonly options: Options,
  ) {}

  static async ouvrir(toile: HTMLCanvasElement, options: Options = {}): Promise<Moteur> {
    const gpu = (navigator as Gpu).gpu;
    const carte = await gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!carte) throw new Error('WebGPU absent');
    const compact = 'rg11b10ufloat-renderable';
    const device = await carte.requestDevice({ requiredFeatures: carte.features.has(compact) ? [compact] : [] });
    const contexte = toile.getContext('webgpu') as Gpu;
    let format = gpu.getPreferredCanvasFormat();
    const large = { device, colorSpace: !options.dansLeJeu && matchMedia('(color-gamut: p3)').matches ? 'display-p3' : 'srgb' };
    let hdr = false;
    if (options.hdr !== false && matchMedia('(dynamic-range: high)').matches) {
      // Un écran HDR montre plus clair que le blanc : on ne le demande que si le navigateur dit l'avoir compris.
      try {
        contexte.configure({ ...large, format: 'rgba16float', toneMapping: { mode: 'extended' } });
        hdr = contexte.getConfiguration?.()?.toneMapping?.mode === 'extended';
      } catch {
        hdr = false;
      }
    }
    if (hdr) format = 'rgba16float';
    else contexte.configure({ ...large, format });
    const m = new Moteur(device, toile, contexte, format, options);
    m.hdr = hdr;
    m.simulee = !!(carte.info?.isFallbackAdapter ?? carte.isFallbackAdapter);
    if (carte.features.has(compact)) m.formatHdr = 'rg11b10ufloat';
    await m.preparer();
    return m;
  }

  private tampon(donnees: ArrayBufferView | number, usage: number): Gpu {
    const taille = typeof donnees === 'number' ? donnees : donnees.byteLength;
    const b = this.device.createBuffer({ size: taille, usage: usage | GPUBufferUsage.COPY_DST });
    if (typeof donnees !== 'number') this.device.queue.writeBuffer(b, 0, donnees);
    return b;
  }

  private texture(largeur: number, hauteur: number, format: string, usage: number, plus: object = {}): Gpu {
    return this.device.createTexture({ size: [Math.max(1, largeur), Math.max(1, hauteur)], format, usage: usage | GPUTextureUsage.TEXTURE_BINDING, ...plus });
  }

  private async preparer(): Promise<void> {
    const { device } = this;
    for (const [nom, code] of Object.entries({ calcul, espace, objets, image })) this.modules[nom] = device.createShaderModule({ code: import.meta.env.DEV ? trier(commun + code) : commun + code });

    // Les formes.
    const lettres = maillage();
    const neige = neigePosee();
    this.compte = { lettres: lettres.indices.length, neige: neige.indices.length };
    const { VERTEX, INDEX, UNIFORM, STORAGE } = GPUBufferUsage;
    this.tampons = {
      lettres: this.tampon(lettres.points, VERTEX),
      lettresI: this.tampon(lettres.indices, INDEX),
      neige: this.tampon(neige.points, VERTEX),
      neigeI: this.tampon(neige.indices, INDEX),
      grains: this.tampon(GRAINS * 32, STORAGE),
      cadre: this.tampon(this.cadre.byteLength, UNIFORM),
      etats: this.tampon(this.etats.byteLength, STORAGE),
    };

    // Le bruit, le champ de distance, le reflet, les vagues.
    const bruit = device.createTexture({ size: [64, 64, 64], dimension: '3d', format: 'rgba8unorm', usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    const champ = this.texture(CHAMP.largeur, CHAMP.hauteur, 'rg16float', GPUTextureUsage.COPY_DST);
    device.queue.writeTexture({ texture: champ }, enDemi(champDeDistance()), { bytesPerRow: CHAMP.largeur * 4 }, [CHAMP.largeur, CHAMP.hauteur]);
    const reflet = device.createTexture({ size: [REFLET, REFLET, 6], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.ondes = [0, 1].map(() => this.texture(256, 256, 'rgba16float', GPUTextureUsage.STORAGE_BINDING).createView());
    const echantillon = (mode: string) => device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: mode, addressModeV: mode, addressModeW: mode });
    this.fixes = {
      0: { buffer: this.tampons.cadre },
      1: echantillon('clamp-to-edge'),
      2: echantillon('repeat'),
      3: bruit.createView({ dimension: '3d' }),
      4: champ.createView(),
      5: reflet.createView({ dimension: 'cube' }),
      6: { buffer: this.tampons.etats },
      7: this.texture(256, 256, 'rgba16float', 0).createView(),
      11: { buffer: this.tampons.grains },
    };
    if (PIXEL) {
      const texte = this.texture(W, H, 'rg8unorm', GPUTextureUsage.COPY_DST);
      device.queue.writeTexture({ texture: texte }, ecriteaux(!this.options.dansLeJeu), { bytesPerRow: W * 2 }, [W, H]);
      this.texte = texte.createView();
    }
    // Les six faces du cube : la droite, le bas, l'avant de chacune.
    const faces = [
      [0, 0, -1, 0, -1, 0, 1, 0, 0],
      [0, 0, 1, 0, -1, 0, -1, 0, 0],
      [1, 0, 0, 0, 0, 1, 0, 1, 0],
      [1, 0, 0, 0, 0, -1, 0, -1, 0],
      [1, 0, 0, 0, -1, 0, 0, 0, 1],
      [-1, 0, 0, 0, -1, 0, 0, 0, -1],
    ];
    this.facesDuReflet = faces.map((f, i) => ({
      vue: reflet.createView({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1 }),
      base: { buffer: this.tampon(new Float32Array([f[0], f[1], f[2], 0, f[3], f[4], f[5], 0, f[6], f[7], f[8], 0]), UNIFORM) },
    }));

    const calculer = async (nom: string, liens: readonly number[]) => {
      this.passes[nom] = { liens, pipeline: await device.createComputePipelineAsync({ layout: 'auto', compute: { module: this.modules.calcul, entryPoint: nom } }) };
    };
    const plein = async (module: string, nom: string, format: string, liens: readonly number[]) => {
      const m = this.modules[module];
      this.passes[nom] = {
        liens,
        pipeline: await device.createRenderPipelineAsync({ layout: 'auto', vertex: { module: m, entryPoint: 'plein' }, fragment: { module: m, entryPoint: nom, targets: [{ format }] }, primitive: { topology: 'triangle-list' } }),
      };
    };
    const additif = { srcFactor: 'one', dstFactor: 'one' };
    const verre = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
    const objet = async (nom: string, module: string, vs: string, fs: string, liens: readonly number[], plus: Gpu) => {
      const m = this.modules[module];
      this.passes[nom] = {
        liens,
        pipeline: await device.createRenderPipelineAsync({
          layout: 'auto',
          vertex: { module: m, entryPoint: vs, buffers: plus.points ?? [] },
          fragment: { module: m, entryPoint: fs, targets: [{ format: this.formatHdr, ...(plus.melange ? { blend: { color: plus.melange, alpha: plus.melange } } : {}) }] },
          primitive: { topology: plus.forme ?? 'triangle-list', cullMode: plus.dos ?? 'none' },
          depthStencil: { format: 'depth32float', depthWriteEnabled: !!plus.ecrit, depthCompare: plus.compare ?? 'greater' },
          multisample: { count: ECHANTILLONS },
        }),
      };
    };
    const flottants = (...n: number[]) => {
      let offset = 0;
      return [{ arrayStride: 28, attributes: n.map((k, i) => ({ shaderLocation: i, format: k > 1 ? `float32x${k}` : 'float32', offset: (offset += k * 4) - k * 4 })) }];
    };
    await Promise.all([
      calculer('bruiter', [9]),
      calculer('onduler', [0, 4, 8, 10]),
      calculer('animer', [0, 1, 2, 3, 4, 6, 11]),
      plein('espace', 'nebuleuse', 'rgba16float', [0, 1, 2, 3, 8]),
      plein('espace', 'reflet', 'rgba16float', [0, 2, 3, 9]),
      objet('ciel', 'espace', 'plein', 'ciel', PIXEL ? [0, 2, 3, 10] : [0, 1, 2, 3, 10], { compare: 'greater-equal' }),
      objet('lettres', 'objets', 'vsLettre', 'fsLettre', [0, 1, 2, 3, 4, 5, 6], { points: flottants(3, 3, 1), ecrit: true, dos: 'back' }),
      objet('neige', 'objets', 'vsNeige', 'fsNeige', [0, 2, 3, 6], { points: flottants(2, 2, 2, 1), ecrit: true }),
      ...(PIXEL
        ? [
            objet('contour', 'objets', 'vsContour', 'fsContour', [0, 6], { points: flottants(3, 3, 1), ecrit: true, dos: 'front' }),
            objet('etoiles', 'objets', 'vsEtoile', 'fsLutin', [0], { forme: 'triangle-strip', melange: additif }),
            objet('filantes', 'objets', 'vsFilante', 'fsTrait', [0], { forme: 'line-list', melange: additif }),
            objet('grains', 'objets', 'vsGrain', 'fsLutin', [0, 8], { forme: 'triangle-strip', melange: verre }),
            objet('queues', 'objets', 'vsQueue', 'fsTrait', [0, 8], { forme: 'line-list', melange: additif }),
            objet('brillants', 'objets', 'vsBrillant', 'fsLutin', [0, 6], { forme: 'triangle-strip', melange: additif, compare: 'always' }),
            plein('image', 'grossir', this.formatEcran, [8]),
          ]
        : [
            objet('etoiles', 'objets', 'vsEtoile', 'fsEtoile', [0], { forme: 'triangle-strip', melange: additif }),
            objet('grains', 'objets', 'vsGrain', 'fsGrain', [0, 8], { forme: 'triangle-strip', melange: additif }),
          ]),
      objet('eclats', 'objets', 'vsEclat', 'fsEclat', [0, 1, 5], { melange: verre }),
      plein('image', 'premiere', this.formatHdr, [0, 1, 7, 8]),
      plein('image', 'reduire', this.formatHdr, [1, 8]),
      plein('image', 'agrandir', this.formatHdr, [1, 8, 9]),
      plein('image', 'rayons', this.formatHdr, [0, 1, 8, 9]),
      plein('image', 'finir', this.formatEcran, PIXEL ? [0, 1, 7, 8, 9, 10, 11] : [0, 1, 7, 8, 9, 10]),
      this.options.decor?.preparer({ device, modules: this.modules, tampon: (d, u) => this.tampon(d, u), objet, flottants }),
    ]);

    this.cadrer(0);
    const enc = device.createCommandEncoder();
    this.calculer(enc, 'bruiter', { 9: bruit.createView({ dimension: '3d' }) }, 16, 16, 16);
    device.queue.submit([enc.finish()]);
    this.refleter(6);
  }

  private groupe(nom: string, plus: Record<number, Ressource>): Gpu {
    const { pipeline, liens } = this.passes[nom];
    const entries = liens.map((binding) => ({ binding, resource: plus[binding] ?? this.fixes[binding] }));
    const cle = entries.reduce((c, { resource: o }) => {
      if (!this.rangs.has(o)) this.rangs.set(o, ++this.rang);
      return `${c}/${this.rangs.get(o)}`;
    }, nom);
    let g = this.groupes.get(cle);
    if (!g) this.groupes.set(cle, (g = this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries })));
    return g;
  }

  private calculer(enc: Gpu, nom: string, plus: Record<number, Ressource>, ...n: number[]): void {
    const p = enc.beginComputePass();
    p.setPipeline(this.passes[nom].pipeline);
    p.setBindGroup(0, this.groupe(nom, plus));
    p.dispatchWorkgroups(...n);
    p.end();
  }

  /** Une passe plein écran : `nom` lit `plus` et écrit dans `vue`. */
  private peindre(enc: Gpu, nom: string, vue: Gpu, plus: Record<number, Ressource>, place?: number[]): void {
    // Autour de l'image en gros pixels, la nuit du jeu (#02030c).
    const p = enc.beginRenderPass({ colorAttachments: [{ view: vue, loadOp: 'clear', storeOp: 'store', clearValue: PIXEL ? [0.008, 0.012, 0.047, 1] : undefined }] });
    if (PIXEL && place) p.setViewport(...place, 0, 1);
    p.setPipeline(this.passes[nom].pipeline);
    p.setBindGroup(0, this.groupe(nom, plus));
    p.draw(3);
    p.end();
  }

  /** Redessine `n` faces du reflet de la nébuleuse, à tour de rôle. */
  private refleter(n: number, enc = this.device.createCommandEncoder()): void {
    for (let k = 0; k < n; k++) {
      const f = this.facesDuReflet[(this.image + k) % 6];
      this.peindre(enc, 'reflet', f.vue, { 9: f.base });
    }
    if (n > 1) this.device.queue.submit([enc.finish()]);
  }

  /** Les images intermédiaires, à la taille de l'écran et à l'échelle du moment. */
  private tailler(): void {
    const { width, height } = this.toile;
    const cle = PIXEL ? 'fixe' : `${width}/${height}/${this.echelle}`;
    if (this.tailles?.cle === cle) return;
    for (const t of this.tailles?.liste ?? []) t.destroy();
    this.groupes.clear();
    const [l, h] = PIXEL ? [W, H] : [width, height].map((v) => Math.max(8, Math.round((v * this.echelle) / 2) * 2));
    const { RENDER_ATTACHMENT, TRANSIENT_ATTACHMENT } = GPUTextureUsage;
    const liste: Gpu[] = [];
    const faire = (a: number, b: number, format: string, plus?: object) => {
      const t = this.texture(Math.round(a), Math.round(b), format, RENDER_ATTACHMENT, plus);
      liste.push(t);
      return t.createView();
    };
    // Les échantillons ne servent que pendant la passe : sur un téléphone, ils restent dans la mémoire de la puce, si le navigateur le permet.
    const passager = { sampleCount: ECHANTILLONS, ...(TRANSIENT_ATTACHMENT ? { usage: RENDER_ATTACHMENT | TRANSIENT_ATTACHMENT } : {}) };
    this.vues = {
      multi: PIXEL ? null : faire(l, h, this.formatHdr, passager),
      fond: faire(l, h, 'depth32float', passager),
      scene: faire(l, h, this.formatHdr),
      gaz: [0, 1].map(() => faire(PIXEL ? l : l / 3, PIXEL ? h : h / 3, 'rgba16float')),
      lueurs: Array.from({ length: LUEURS }, (_, k) => faire(l >> (k + 1), h >> (k + 1), this.formatHdr)),
      montees: Array.from({ length: LUEURS - 1 }, (_, k) => faire(l >> (k + 1), h >> (k + 1), this.formatHdr)),
      rayons: faire(l / 4, h / 4, this.formatHdr),
      petite: PIXEL && faire(l, h, this.formatEcran),
    };
    this.tailles = { cle, liste, l, h };
    this.image = 0;
  }

  /** Remet la scène à zéro, avant le premier appui ou pour la rejouer. */
  recommencer(t: number): void {
    this.t = this.tAvant = t;
    this.device.queue.writeBuffer(this.tampons.grains, 0, new Float32Array(GRAINS * 8));
    const enc = this.device.createCommandEncoder();
    // Des vagues plates : on lit une texture vide, on écrit dans les deux.
    this.cadre.fill(0, 76);
    this.device.queue.writeBuffer(this.tampons.cadre, 0, this.cadre);
    for (const o of this.ondes) this.calculer(enc, 'onduler', { 8: this.fixes[7], 10: o }, 32, 32);
    this.device.queue.submit([enc.finish()]);
  }

  /**
   * L'échauffement, avant le premier appui : quelques images du moment le plus lourd, pour que tous les shaders soient prêts
   * et pour savoir ce que la puce tient. Rend la durée d'une image, en millisecondes.
   */
  async echauffer(n = 4): Promise<number> {
    this.recommencer(T_ECLAT - 0.01);
    const d = performance.now();
    for (let k = 0; k < n; k++) this.avancer(T_ECLAT + 1 + k / 60, 1 / 60);
    await this.device.queue.onSubmittedWorkDone();
    return (performance.now() - d) / n;
  }

  /** Remplit le cadre : tout ce que les shaders savent de l'instant. */
  private cadrer(dt: number): void {
    const { cadre: c, t } = this;
    const calme = this.options.calme ?? false;
    this.tailler();
    const { l, h } = this.tailles;
    const avant = c.slice(4, 16);
    const cam = cameraA(t, PIXEL ? W / H : this.toile.width / this.toile.height, this.doigt, calme, this.options.decor?.decor.recul);
    const a = ambianceA(t, calme);
    const v = vitesseA(t);
    this.chemin += v * dt;
    this.cheminDuGaz += v * dt * 0.0052;
    c.set([...cam.place, performance.now() / 1000 % 1000, ...cam.droite, cam.tx, ...cam.haut, cam.ty, ...cam.avant, dt]);
    c.set(this.image ? avant : c.slice(4, 16), 16);
    c.set([l, h, 1 / l, 1 / h, this.chemin, Math.abs(v), a.saut, this.cheminDuGaz, 0, 0.5, -75, a.soleil], 28);
    c.set([t - T_ECLAT, a.onde, a.eclair, a.neige, this.image, this.hdr ? 3.2 : 1, a.barriere, a.reflet], 40);
    c.set([a.flou, a.exposition, t - T_ECLAT > 0.5 ? 1 : 0, Math.max(1, h * 0.00085 * (l < h ? 0.62 : 1))], 48);

    // Les six derniers chocs, pour leur lumière ; les jets d'étincelles de cette image.
    c.fill(0, 52);
    let k = 0;
    for (let i = CHOCS.length - 1; i >= 0 && k < 6; i--) {
      if (t >= CHOCS[i]) c.set([PLACES[i].x, PLACES[i].y, t - CHOCS[i], forceDuChoc(i) ** 0.7], 52 + 4 * k++);
    }
    k = 0;
    const jet = (nombre: number, lettre: number, force: number) => {
      if (k >= 4) return;
      c.set([this.grain, nombre, lettre, force], 76 + 4 * k++);
      this.grain = (this.grain + nombre) % ETINCELLES;
    };
    CHOCS.forEach((choc, i) => {
      if (choc > this.tAvant && choc > t - 0.1 && choc <= t) jet((i === 16 ? 7000 : 1300) * PART, i, forceDuChoc(i));
    });
    PLACES.forEach((p, i) => {
      const e = lettreA(i, t);
      this.etats.set([...e.matrice, e.chaleur, e.arrivee, p.lettre === 'A' ? 0.2 : p.largeur / 2 - 0.05, 0], i * 16);
      if (e.visible && !e.arrivee) jet(Math.round(1800 * PART * Math.min(dt, 0.04) * lisser(-1, -0.2, t - CHOCS[i])), i, -1);
    });
    this.tAvant = t;
    this.options.decor?.cadrer(c, t);
    this.device.queue.writeBuffer(this.tampons.cadre, 0, c);
    this.device.queue.writeBuffer(this.tampons.etats, 0, this.etats);
  }

  /** Avance au temps `t` et dessine l'image. Sans `dessiner`, seuls les calculs avancent (pour sauter à un instant). */
  avancer(t: number, dt: number, dessiner = true): void {
    const { device } = this;
    this.t = t;
    dt = borner(dt, 0, 0.05);
    this.cadrer(dt);
    const enc = device.createCommandEncoder();
    if (t >= 0) {
      if (t < T_ECLAT + 1) {
        for (let k = 0; k < VAGUES; k++) {
          this.calculer(enc, 'onduler', { 8: this.ondes[this.bascule], 10: this.ondes[1 - this.bascule] }, 32, 32);
          this.bascule = 1 - this.bascule;
        }
      }
      this.calculer(enc, 'animer', {}, GRAINS / 64);
    }
    if (dessiner) this.dessiner(enc, t);
    device.queue.submit([enc.finish()]);
    this.image++;
  }

  private dessiner(enc: Gpu, t: number): void {
    const v = this.vues;
    const pair = this.image % 2;
    this.refleter(1, enc);
    this.peindre(enc, 'nebuleuse', v.gaz[pair], { 8: v.gaz[1 - pair] });

    const p = enc.beginRenderPass({
      colorAttachments: [PIXEL ? { view: v.scene, loadOp: 'clear', storeOp: 'store' } : { view: v.multi, resolveTarget: v.scene, loadOp: 'clear', storeOp: 'discard' }],
      depthStencilAttachment: { view: v.fond, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'discard' },
    });
    const poser = (nom: string, plus: Record<number, Ressource> = {}) => {
      p.setPipeline(this.passes[nom].pipeline);
      p.setBindGroup(0, this.groupe(nom, plus));
    };
    const e = t - T_ECLAT;
    // D'abord ce qui cache, ensuite le ciel, là où rien ne le cache, puis la lumière.
    if (t >= 0) {
      poser('lettres');
      p.setVertexBuffer(0, this.tampons.lettres);
      p.setIndexBuffer(this.tampons.lettresI, 'uint32');
      p.drawIndexed(this.compte.lettres);
      if (PIXEL) {
        poser('contour');
        p.drawIndexed(this.compte.lettres, 2);
      }
    }
    if (e > 0.9) {
      poser('neige');
      p.setVertexBuffer(0, this.tampons.neige);
      p.setIndexBuffer(this.tampons.neigeI, 'uint32');
      p.drawIndexed(this.compte.neige);
    }
    this.options.decor?.solides(p, poser);
    poser('ciel', { 10: v.gaz[pair] });
    p.draw(3);
    poser('etoiles');
    p.draw(4, PIXEL ? 2900 : 4800);
    if (PIXEL && t >= 0) {
      poser('filantes');
      p.draw(2, 900);
    }
    if (e > 0 && e < 7) {
      poser('eclats');
      p.draw(3, 7072);
    }
    this.options.decor?.lumieres(p, poser);
    if (t >= 0) {
      if (PIXEL) {
        poser('queues', { 8: this.fixes[11] });
        p.draw(2, GRAINS);
      }
      poser('grains', { 8: this.fixes[11] });
      p.draw(4, GRAINS);
      if (PIXEL) {
        poser('brillants');
        p.draw(4, 6);
      }
    }
    p.end();

    this.peindre(enc, 'premiere', v.lueurs[0], { 7: this.ondes[this.bascule], 8: v.scene });
    for (let k = 1; k < LUEURS; k++) this.peindre(enc, 'reduire', v.lueurs[k], { 8: v.lueurs[k - 1] });
    this.peindre(enc, 'rayons', v.rayons, { 8: v.lueurs[1], 9: v.lueurs[3] });
    // La lueur remonte de la plus petite image à la plus grande ; chaque étage s'ajoute au suivant.
    for (let k = LUEURS - 2; k >= 0; k--) this.peindre(enc, 'agrandir', v.montees[k], { 8: k === LUEURS - 2 ? v.lueurs[k + 1] : v.montees[k + 1], 9: v.lueurs[k] });
    const ecran = this.contexte.getCurrentTexture().createView();
    this.peindre(enc, 'finir', PIXEL ? v.petite : ecran, { 7: this.ondes[this.bascule], 8: v.scene, 9: v.montees[0], 10: v.rayons, 11: this.texte });
    if (PIXEL) this.peindre(enc, 'grossir', ecran, { 8: v.petite }, placeDeLImage(this.toile.width, this.toile.height));
  }
}

/** Des nombres 32 bits aux nombres 16 bits que la puce sait lisser. */
export function enDemi(f: Float32Array): Uint16Array {
  const sortie = new Uint16Array(f.length);
  const v = new Float32Array(1);
  const b = new Uint32Array(v.buffer);
  f.forEach((x, i) => {
    v[0] = x;
    const e = ((b[0] >> 23) & 255) - 112;
    sortie[i] = ((b[0] >> 16) & 0x8000) | (e <= 0 ? 0 : (e << 10) | ((b[0] >> 13) & 1023));
  });
  return sortie;
}
