import { H, W } from '../config';

/**
 * Le socle des effets calculés par la puce graphique, dans le jeu (docs/moteur.md, « La puce graphique »).
 *
 * Un effet n'est jamais indispensable : l'image peinte par le processeur reste la référence, et le secours. `effet3d` rend `null`
 * si l'appareil n'a pas WebGPU, si sa puce est trop lente pour cet effet, si un shader ne se compile pas, ou si la puce a été reprise.
 * Le jeu continue alors comme avant, sans rien dire.
 */

/** « ?3d=non » : jamais d'effet ; « ?3d=oui » : toujours, même sur une puce lente (pour les essais) ; sinon, au choix de l'appareil. */
export function choixDeLa3D(adresse: string): 'non' | 'oui' | 'auto' {
  const choix = new URLSearchParams(adresse).get('3d');
  return choix === 'non' || choix === 'oui' ? choix : 'auto';
}

/** Moins de mouvement, si l'appareil le demande : ni secousse, ni éclair. */
export const calme = (): boolean => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** La puce ouverte, commune à tous les effets. */
export interface Puce {
  readonly device: Gpu;
  /** Une puce simulée par le processeur : trop lente, sauf pour les essais. */
  readonly simulee: boolean;
  /** Reprise par le navigateur, ou en erreur : plus rien ne se dessine. */
  perdue: boolean;
}

/** Un effet prêt à dessiner. */
export interface Effet3D {
  /** Dessine l'image la plus lourde de l'effet, pour la mesure. */
  essayer(): void;
}

let ouverture: Promise<Puce | null> | null = null;
/** La puce a signalé une erreur : plus d'effets jusqu'à la fin de la partie. */
let enErreur = false;

async function ouvrir(force: boolean): Promise<Puce | null> {
  try {
    const carte = await (navigator as Gpu).gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!carte) return null;
    const simulee = !!(carte.info?.isFallbackAdapter ?? carte.isFallbackAdapter);
    if (simulee && !force) return null;
    const device = await carte.requestDevice();
    const puce: Puce = { device, simulee, perdue: false };
    void device.lost.then(() => (puce.perdue = true));
    device.addEventListener('uncapturederror', (e: Gpu) => {
      // Une image fausse ne doit pas rester à l'écran : l'image peinte reprend.
      enErreur = puce.perdue = true;
      console.warn('La puce graphique :', e.error.message);
    });
    return puce;
  } catch {
    return null;
  }
}

/** La puce, ouverte une seule fois ; rouverte si le navigateur l'a reprise. */
async function laPuce(force: boolean): Promise<Puce | null> {
  if (enErreur) return null;
  const puce = await (ouverture ??= ouvrir(force));
  return puce?.perdue ? (ouverture = ouvrir(force)) : puce;
}

/** Le jeu calcule pendant la mesure, et peut la fausser : on garde la meilleure de plusieurs. */
const MESURES = 5;
const IMAGES_PAR_MESURE = 4;

/** La durée d'une image de l'effet sur la puce, en millisecondes. S'arrête à la première mesure sous le budget. */
export async function mesurer(effet: Effet3D, fini: () => Promise<unknown>, budget: number, maintenant = () => performance.now()): Promise<number> {
  let ms = Infinity;
  for (let i = 0; i < MESURES && ms > budget; i++) {
    const d = maintenant();
    for (let k = 0; k < IMAGES_PAR_MESURE; k++) effet.essayer();
    await fini();
    ms = Math.min(ms, (maintenant() - d) / IMAGES_PAR_MESURE);
  }
  return ms;
}

const prets = new Map<string, { effet: Promise<{ effet: Effet3D; puce: Puce } | null> }>();
const eteints = new Set<string>();
/** Les effets se font l'un après l'autre : une erreur de la puce pendant ce temps n'accuse que celui qui se fait. */
let file: Promise<unknown> = Promise.resolve();

/**
 * L'effet `nom`, fait une seule fois pour tout le jeu, ou `null`. `budget` : ce qu'une image peut coûter à la puce, en millisecondes.
 * L'appeler d'avance (pendant la notice, un écran calme) : la compilation des shaders et la mesure ne se voient alors pas.
 */
export async function effet3d<T extends Effet3D>(nom: string, fabriquer: (puce: Puce) => Promise<T>, budget: number): Promise<T | null> {
  const choix = choixDeLa3D(globalThis.location?.search ?? '');
  if (choix === 'non' || eteints.has(nom) || !(globalThis.navigator as Gpu)?.gpu) return null;
  const force = choix === 'oui';
  const faire = async () => {
    const puce = await laPuce(force);
    if (!puce) return null;
    try {
      // Un shader que ce navigateur refuse n'éteint que son effet : l'erreur s'arrête ici, au lieu d'éteindre aussi celui qui joue.
      puce.device.pushErrorScope('validation');
      let effet: T;
      let erreur: { message: string } | null = null;
      try {
        effet = await fabriquer(puce);
        if (force) effet.essayer();
        else if (!((await mesurer(effet, () => puce.device.queue.onSubmittedWorkDone(), budget)) <= budget)) eteints.add(nom);
      } finally {
        erreur = await puce.device.popErrorScope();
      }
      if (erreur) throw new Error(erreur.message);
      return puce.perdue || eteints.has(nom) ? null : { effet, puce };
    } catch (e) {
      console.warn(`L'effet « ${nom} » ne s'ouvre pas :`, e);
      return null;
    } finally {
      // La puce s'est perdue pendant qu'il se faisait : il se refera à l'écran suivant.
      if (puce.perdue) prets.delete(nom);
    }
  };
  const aSonTour = () => {
    const effet = file.then(faire);
    file = effet;
    return effet;
  };
  let pret = prets.get(nom);
  if (!pret) prets.set(nom, (pret = { effet: aSonTour() }));
  let r = await pret.effet;
  if (r?.puce.perdue) {
    pret.effet = aSonTour();
    r = await pret.effet;
  }
  return (r?.effet as T | undefined) ?? null;
}

/** Éteint un effet jusqu'à la fin de la partie : l'appareil ne le tient pas (`Garde`). */
export const eteindre = (nom: string): void => void eteints.add(nom);

/**
 * La garde : elle regarde le temps entre deux images pendant qu'un effet joue. Si trop d'images traînent, deux fenêtres de suite,
 * l'effet s'éteint : la fluidité passe avant la lumière.
 */
export class Garde {
  private images = 0;
  private lentes = 0;
  private mauvaises = 0;

  /** `limite` : une image plus longue traîne (en ms) ; `fenetre` : le nombre d'images regardées ; `part` : la part de lentes permise. */
  constructor(
    private readonly limite = 25,
    private readonly fenetre = 60,
    private readonly part = 0.3,
  ) {}

  /** Une image de plus, `delta` ms après la précédente. Vrai : il faut éteindre. */
  image(delta: number): boolean {
    // Une longue pause (l'onglet caché) n'est pas une image lente.
    if (delta > 250) return false;
    this.images++;
    if (delta > this.limite) this.lentes++;
    if (this.images < this.fenetre) return false;
    this.mauvaises = this.lentes > this.fenetre * this.part ? this.mauvaises + 1 : 0;
    this.images = this.lentes = 0;
    return this.mauvaises >= 2;
  }
}

type Ressource = Gpu;
/** Une passe plein écran, ou un dessin : son pipeline. Les liens (`@binding`) se donnent à l'image. */
export type Passe = Gpu;

/**
 * L'atelier d'un effet : sa toile de 456 × 256, et les gestes courants de WebGPU, au plus court.
 * Rien ne s'y crée d'une image à l'autre : les groupes de liens sont gardés.
 */
export class Atelier {
  readonly toile: HTMLCanvasElement;
  readonly device: Gpu;
  readonly format: string;
  /** Lisse, sans répétition ; et au plus proche, pour les pixels nets. */
  readonly lisse: Gpu;
  readonly net: Gpu;
  private readonly contexte: Gpu;
  private readonly groupes = new Map<string, Gpu>();
  private readonly rangs = new WeakMap<object, number>();
  private rang = 0;

  constructor(
    readonly puce: Puce,
    readonly l = W,
    readonly h = H,
  ) {
    this.device = puce.device;
    this.toile = document.createElement('canvas');
    this.toile.width = l;
    this.toile.height = h;
    this.contexte = this.toile.getContext('webgpu');
    this.format = (navigator as Gpu).gpu.getPreferredCanvasFormat();
    this.contexte.configure({ device: this.device, format: this.format, alphaMode: 'premultiplied' });
    this.lisse = this.device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.net = this.device.createSampler({});
  }

  /** L'image qui part à l'écran. À demander à chaque image, et à recopier (`Devant3D.montrer`) dans la même tâche. */
  ecran(): Gpu {
    return this.contexte.getCurrentTexture().createView();
  }

  tampon(donnees: ArrayBufferView | number, usage: number): Gpu {
    const nombre = typeof donnees === 'number';
    const b = this.device.createBuffer({ size: nombre ? donnees : Math.ceil(donnees.byteLength / 4) * 4, usage: usage | GPUBufferUsage.COPY_DST });
    if (!nombre) this.device.queue.writeBuffer(b, 0, donnees);
    return b;
  }

  /** Une texture où l'on peut peindre et envoyer des pixels, et sa vue. */
  texture(l: number, h: number, format: string, plus: object = {}): { texture: Gpu; vue: Gpu } {
    const { COPY_DST, TEXTURE_BINDING, RENDER_ATTACHMENT } = GPUTextureUsage;
    const texture = this.device.createTexture({ size: [Math.max(1, l), Math.max(1, h)], format, usage: COPY_DST | TEXTURE_BINDING | RENDER_ATTACHMENT, ...plus });
    return { texture, vue: texture.createView() };
  }

  /** Envoie des pixels du processeur à la puce. `parLigne` : les octets d'une ligne. */
  envoyer(texture: Gpu, pixels: ArrayBufferView, parLigne: number, l: number, h: number): void {
    this.device.queue.writeTexture({ texture }, pixels, { bytesPerRow: parLigne }, [l, h]);
  }

  module(code: string): Gpu {
    return this.device.createShaderModule({ code });
  }

  /** Une passe qui peint toute sa cible : `plein` (src/gpu/socle.wgsl), puis le fragment `nom`. `melange` : l'ajouter ou la poser par-dessus. */
  plein(module: Gpu, nom: string, format: string, melange?: 'ajoute' | 'pose'): Promise<Passe> {
    const m = melange && { srcFactor: 'one', dstFactor: melange === 'ajoute' ? 'one' : 'one-minus-src-alpha' };
    return this.device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'plein' },
      fragment: { module, entryPoint: nom, targets: [{ format, ...(m ? { blend: { color: m, alpha: m } } : {}) }] },
      primitive: { topology: 'triangle-list' },
    });
  }

  /** Le groupe de liens d'une passe : fait une fois pour les mêmes ressources. */
  groupe(passe: Passe, liens: Record<number, Ressource>): Gpu {
    const rangDe = (o: object) => {
      let r = this.rangs.get(o);
      if (r === undefined) this.rangs.set(o, (r = this.rang++));
      return r;
    };
    let cle = `${rangDe(passe)}`;
    for (const k in liens) cle += `,${k}:${rangDe(liens[k].buffer ?? liens[k])}`;
    let g = this.groupes.get(cle);
    if (!g) {
      g = this.device.createBindGroup({ layout: passe.getBindGroupLayout(0), entries: Object.entries(liens).map(([k, resource]) => ({ binding: Number(k), resource })) });
      this.groupes.set(cle, g);
    }
    return g;
  }

  /** Peint toute la vue avec la passe. `garder` : par-dessus ce qui y est déjà. */
  peindre(enc: Gpu, passe: Passe, vue: Gpu, liens: Record<number, Ressource>, garder = false): void {
    const p = enc.beginRenderPass({ colorAttachments: [{ view: vue, loadOp: garder ? 'load' : 'clear', storeOp: 'store' }] });
    p.setPipeline(passe);
    p.setBindGroup(0, this.groupe(passe, liens));
    p.draw(3);
    p.end();
  }
}
