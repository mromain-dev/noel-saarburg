import { type Travail, dUnTrait } from '../core/preparation';
import { H, W } from '../config';
import type { Copper } from '../gfx/copper';
import type { EcranAnime, ImageIndexee } from '../gfx/cycle';
import { rgb } from '../gfx/palette';
import { vue32 } from '../gfx/tampon';
import { COULEURS_CADRE, cadreDeLaFenetre } from './cadre';
import { CARREAUX, type Carreau, CARREAU_CENTRAL, carreauxDesCotes, dansRect } from './carreaux';
import { FENETRES_DE_LA_VILLE, type FenetresDeLaVille, copperDeLaFenetre, masqueDuCiel } from './cycles';
import { GIVRE_BLANC, GIVRE_CLAIR, bruit, clair } from './givre';
import { GivreDuCarreau, TRAME, enUnMot } from './givreDuCarreau';
import { Neige } from './neige';
import { HAUTEUR_PORTEUR, TRAJET, etatDuPorteur, pixelsDuPorteur } from './porteur';
import {
  EMPREINTE,
  TEMPS,
  empreinte,
  etoileFilante,
  fonduDEntree,
  givreAuTemps,
  givreEpais,
  illumination,
  imageDuReflet,
  ondes,
  presenceDuGarcon,
  presenceDuReflet,
  recouvrement,
  vibration,
} from './sequence';
import { Gravure } from './gravure';
import { vitreDuDehors } from './vitreDehors';

/**
 * L'image de l'écran de la fenêtre au temps t, sans Phaser (les tests la dessinent aussi) : plans 4 à 6 du storyboard.
 * Toutes ses couleurs sont dans la palette de l'écran ; le copper ne change qu'une couleur par ligne
 * (le haut du ciel, les barres) : chaque ligne garde au plus 32 couleurs.
 */

/** Une image posée à l'écran (garçon, reflet), lue une fois pour être tramée pixel par pixel. */
export interface Calque {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  pixels: ArrayLike<number>;
}

/** La traîne de l'étoile filante, de la tête à la queue : blanc, or pâle, bleu, puis violet qui s'efface. */
const TRAINE = ['#ffffff', '#fff6cc', '#ffe9a0', '#cce4ff', '#99bbee', '#7799dd', '#6655bb', '#443399'].map((c) => enUnMot(rgb(c)));
/**
 * Le trajet de l'étoile filante : elle part tout en haut à droite, plonge derrière la tour et les remparts du château,
 * franchit les montants, passe derrière le sapin suspendu du grand carreau et disparaît derrière les toits.
 */
const ETOILE = { depart: [319, 6], arrivee: [96, 86], traine: 90 } as const;
/** Ce qui apparaît au bord de l'écran quand il vibre. */
const FOND_VIBRATION = enUnMot(rgb('#000011'));

const BLANC = enUnMot(rgb(GIVRE_BLANC));
const LILAS = enUnMot(rgb(GIVRE_CLAIR));
/** La largeur de la fenêtre centrale. */
const LARGEUR = 320;

/** Opacité d'un pixel de reflet selon sa clarté : le clair se reflète, le sombre laisse voir à travers. */
function opaciteDuReflet(r: number, g: number, b: number): number {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (l < 110) return 0.15;
  if (l < 155) return 0.45;
  if (l < 200) return 0.9;
  return 1;
}

/**
 * Un calque prêt à poser, pixel par pixel (ceux qu'on ne verra jamais n'y sont pas) : sa place dans l'image, sa teinte d'un mot,
 * son seuil de tramage et son opacité.
 */
interface CalquePret {
  places: Int32Array;
  mots: Int32Array;
  seuils: Float64Array;
  opacites: Float64Array;
}

function preparer(c: Calque, dans: (x: number, y: number) => boolean, opacite: (r: number, g: number, b: number) => number): CalquePret {
  const g = c.pixels;
  const garde: number[] = [];
  for (let j = 0; j < c.hauteur; j++)
    for (let i = 0; i < c.largeur; i++) {
      const [x, y] = [c.x + i, c.y + j];
      if (g[(j * c.largeur + i) * 4 + 3] && x >= 0 && x < LARGEUR && y >= 0 && y < H && dans(x, y)) garde.push(j * c.largeur + i);
    }
  const place = (k: number) => (c.y + Math.floor(k / c.largeur)) * LARGEUR + c.x + (k % c.largeur);
  return {
    places: Int32Array.from(garde, place),
    mots: Int32Array.from(garde, (k) => enUnMot([g[4 * k], g[4 * k + 1], g[4 * k + 2]])),
    seuils: Float64Array.from(garde, (k) => TRAME[(((place(k) / LARGEUR) & 3) << 2) | (place(k) % LARGEUR & 3)]),
    opacites: Float64Array.from(garde, (k) => opacite(g[4 * k], g[4 * k + 1], g[4 * k + 2])),
  };
}

/** Un pixel n'apparaît que si son seuil de tramage est sous `part` × son opacité. */
function poserLeCalque(c: CalquePret, part: number, s32: Int32Array): void {
  const { places, mots, seuils, opacites } = c;
  for (let k = 0; k < places.length; k++) if (seuils[k] < part * opacites[k]) s32[places[k]] = mots[k];
}

/** Le bois d'une fenêtre, un mot par pixel, 0 sur le verre. */
function boisDe(largeur: number): Int32Array {
  const mots = new Map<string | null, number>([[null, 0]]);
  for (const hex of Object.values(COULEURS_CADRE)) mots.set(hex, enUnMot(rgb(hex)));
  const cadre = cadreDeLaFenetre(largeur);
  const bois = new Int32Array(cadre.length);
  for (let i = 0; i < cadre.length; i++) bois[i] = mots.get(cadre[i]) ?? 0;
  return bois;
}

/** Ce qui ne bouge pas dans la fenêtre : le bois et les tables du givre, au centre et sur les côtés (quand le décor est plus large), le ciel, le garçon, ses reflets. */
export interface PartsDeLaFenetre {
  centre: { cadre: Int32Array; givre: readonly GivreDuCarreau[] };
  cotes: { cadre: Int32Array; givre: readonly GivreDuCarreau[] } | null;
  ciel: Uint8Array;
  garcon: CalquePret;
  reflets: readonly CalquePret[];
  gravure: Gravure;
}

/** Ces parts, faites par morceaux, un carreau ou un calque à la fois : la fenêtre se prépare pendant la montée (src/core/preparation.ts). */
export function* partsDeLaFenetre(decor: ImageIndexee, garcon: Calque, reflets: readonly Calque[]): Travail<PartsDeLaFenetre> {
  const faire = function* (largeur: number, carreaux: readonly Carreau[]) {
    const cadre = boisDe(largeur);
    const givre: GivreDuCarreau[] = [];
    for (const c of carreaux) {
      yield;
      givre.push(new GivreDuCarreau(c));
    }
    yield;
    return { cadre, givre };
  };
  const centre = yield* faire(LARGEUR, CARREAUX);
  const cotes = decor.largeur > LARGEUR ? yield* faire(decor.largeur, carreauxDesCotes(decor.largeur)) : null;
  const ciel = masqueDuCiel(decor);
  yield;
  // Le garçon se voit partout ; ses reflets, sur le verre seulement.
  const garconPret = preparer(garcon, () => true, () => 1);
  const refletsPrets: CalquePret[] = [];
  for (const c of reflets) {
    yield;
    refletsPrets.push(preparer(c, (x, y) => centre.cadre[y * LARGEUR + x] === 0, opaciteDuReflet));
  }
  yield;
  return { centre, cotes, ciel, garcon: garconPret, reflets: refletsPrets, gravure: new Gravure() };
}

/**
 * L'image se compose dans un tampon à elle, un pixel de 32 bits à la fois (src/gfx/tampon.ts), puis se recopie dans celui de l'écran.
 * Ce qui ne bouge pas est calculé à la construction : le bois, la fenêtre vue du dehors, les tables du givre, les calques.
 */
export class RenduDeLaFenetre {
  /** La neige derrière la vitre : elle avance d'un pas à chaque appel de `pas()`. */
  readonly neige = new Neige();
  /** Largeur logique du décor central (320, les coordonnées du garçon, des reflets et du titre). */
  readonly largeur = LARGEUR;
  /** Décalage horizontal pour centrer la fenêtre centrale dans `W`. */
  readonly decalageX = Math.floor((W - LARGEUR) / 2);
  private readonly copper: Copper;
  private readonly eteinte: number;
  /** Le doigt qui écrit le titre dans le givre du grand carreau (gravure.ts). */
  private readonly gravure: Gravure;
  /** Les pixels de l'empreinte de la main. */
  private readonly main: Int32Array;
  /** Les pixels où le givre n'a pas le droit d'être à cet instant : l'empreinte nette de la main. */
  private readonly libres = new Uint8Array(LARGEUR * H);
  private readonly couleurs = new Map<string, number>();
  /** Le ciel derrière la vitre : l'étoile filante n'est dessinée que là (derrière le château, derrière le sapin). */
  private readonly ciel: Uint8Array;
  /** La fenêtre centrale, sa copie pour les vibrations, une ligne pour les ondes. */
  private readonly image = new Int32Array(LARGEUR * H);
  private readonly octets = new Uint8Array(this.image.buffer);
  private readonly copie = new Int32Array(LARGEUR * H);
  private readonly ligne = new Int32Array(LARGEUR);
  /** Le bois de la fenêtre centrale, dessiné par le jeu : la teinte de chaque pixel, 0 sur le verre. */
  private readonly cadre: Int32Array;
  private readonly givre: readonly GivreDuCarreau[];
  private readonly garconPret: CalquePret;
  private readonly refletsPrets: readonly CalquePret[];
  /** Le décor et les carreaux des côtés, quand le décor fait plus de 320 de large (456 × 256). */
  private readonly cotes: { image: Int32Array; octets: Uint8Array; cadre: Int32Array; givre: readonly GivreDuCarreau[] } | null = null;
  /** L'écran entier, pour un tampon qui ne s'écrit pas par mots. */
  private ecran: Int32Array | null = null;

  constructor(
    readonly decor: EcranAnime,
    readonly palette: readonly string[],
    readonly garcon: Calque,
    readonly reflets: readonly Calque[],
    readonly fenetres: FenetresDeLaVille,
    /** Ce qui ne bouge pas, si c'est déjà fait (`partsDeLaFenetre`, par morceaux). */
    prets: PartsDeLaFenetre = dUnTrait(partsDeLaFenetre(decor.image, garcon, reflets)),
  ) {
    this.cadre = prets.centre.cadre;
    this.givre = prets.centre.givre;
    if (prets.cotes) {
      const image = new Int32Array(decor.image.largeur * H);
      this.cotes = { image, octets: new Uint8Array(image.buffer), ...prets.cotes };
    }
    this.copper = copperDeLaFenetre(palette);
    this.ciel = prets.ciel;
    this.eteinte = enUnMot(rgb(FENETRES_DE_LA_VILLE.eteinte));
    this.gravure = prets.gravure;
    this.main = Int32Array.from(EMPREINTE.forme.flatMap((ligne, j) => [...ligne].flatMap((k, i) => (k === 'x' ? [(EMPREINTE.y + j) * LARGEUR + EMPREINTE.x + i] : []))));
    this.garconPret = prets.garcon;
    this.refletsPrets = prets.reflets;
  }

  pas(): void {
    this.neige.pas();
  }

  private couleur(hex: string): number {
    let c = this.couleurs.get(hex);
    if (c === undefined) {
      c = enUnMot(rgb(hex));
      this.couleurs.set(hex, c);
    }
    return c;
  }

  /** Vrai si ce pixel de la fenêtre centrale est du verre, et non du bois. */
  private surLeVerre(x: number, y: number): boolean {
    return x >= 0 && x < LARGEUR && y >= 0 && y < H && this.cadre[y * LARGEUR + x] === 0;
  }

  private poser(x: number, y: number, mot: number): void {
    if (x >= 0 && x < LARGEUR && y >= 0 && y < H) this.image[y * LARGEUR + x] = mot;
  }

  /** Les pixels que le givre épargne à cet instant, ou null s'il n'y en a pas : l'empreinte nette, jusqu'à ce qu'il recouvre tout à la fin. */
  private pixelsLibres(nette: boolean, recouvre: number): Uint8Array | null {
    if (!nette) return null;
    const { libres, main } = this;
    libres.fill(0);
    const liberer = (i: number) => {
      if (TRAME[(((i / LARGEUR) & 3) << 2) | (i % LARGEUR & 3)] >= recouvre) libres[i] = 1;
    };
    for (let k = 0; k < main.length; k++) liberer(main[k]);
    return libres;
  }

  /**
   * `tDecor` : le temps des couleurs qui tournent dans la ville. L'écran titre arrête la séquence sur une image (t fixe),
   * mais la cascade coule et le sapin clignote toujours derrière le givre.
   */
  dessiner(t: number, d: Uint8ClampedArray | Uint8Array, tDecor = t): void {
    const LW = LARGEUR;
    const { image, cotes } = this;

    // 1. La ville, avec ses couleurs qui tournent et le haut du ciel par le copper.
    const decor = cotes ? cotes.image : image;
    this.decor.rendre(tDecor, cotes ? cotes.octets : this.octets, this.copper);
    // Les fenêtres de la ville s'allument une à une ; avant, une vitre éteinte.
    const { pixels, allumage } = this.fenetres;
    for (let k = 0; k < pixels.length; k++) if (allumage[k] > t) decor[pixels[k]] = this.eteinte;
    if (cotes) {
      const gw = this.decor.image.largeur;
      for (let y = 0; y < H; y++) image.set(decor.subarray(y * gw + this.decalageX, y * gw + this.decalageX + LW), y * LW);
    }
    // Le bois de la fenêtre, par-dessus la vue : seuls les carreaux laissent voir la ville.
    const { cadre } = this;
    for (let i = 0; i < LW * H; i++) if (cadre[i] !== 0) image[i] = cadre[i];

    // 2. Le porteur de sapin, sur le pont, caché par les montants hors du grand carreau.
    if (t >= TEMPS.porteur) {
      const porteur = etatDuPorteur(t, TEMPS.porteur, TEMPS.regard);
      const haut = TRAJET.sol - (HAUTEUR_PORTEUR - 1);
      for (const p of pixelsDuPorteur(porteur.pose, porteur.image)) {
        const x = porteur.x + p.x;
        const y = haut + p.y;
        if (dansRect(CARREAU_CENTRAL, x, y)) this.poser(x, y, this.couleur(p.couleur));
      }
    }

    // 3. La neige, derrière la vitre.
    for (const f of this.neige.flocons) {
      const { x, y } = this.neige.position(f);
      if (this.surLeVerre(x, y)) this.poser(x, y, f.plan ? BLANC : LILAS);
    }

    // 4. La grande étoile filante : elle traverse le ciel de droite à gauche, derrière le château et le sapin.
    const u = etoileFilante(t);
    if (u >= 0) this.poserLEtoile(u);

    // 5. Les ondes de cloche : derrière la vitre, la ville ondule ligne par ligne. Les montants restent droits.
    const amplitude = ondes(t);
    if (amplitude > 0.05) {
      const { ligne } = this;
      for (let y = 0; y < H; y++) {
        const decalage = Math.round(Math.sin(y * 0.09 + t * 5) * amplitude + Math.sin(y * 0.21 - t * 3) * amplitude * 0.4);
        if (!decalage) continue;
        const o = y * LW;
        ligne.set(image.subarray(o, o + LW));
        const x1 = Math.min(LW, LW - decalage);
        for (let x = Math.max(0, -decalage); x < x1; x++) if (cadre[o + x] === 0 && cadre[o + x + decalage] === 0) image[o + x] = ligne[x + decalage];
      }
    }

    // 6. L'empreinte de la main : de la buée d'abord.
    const main = empreinte(t);
    if (main === 'buee') {
      for (const i of this.main) {
        const x = i % LW;
        const y = (i - x) / LW;
        if (clair(x, y, 0.55)) image[i] = bruit(x, y) < 0.3 ? BLANC : LILAS;
      }
    }

    // 7. Le givre : il recule, puis repousse aux coups de minuit en s'illuminant de couleurs qui tournent.
    // Il épargne l'empreinte nette, jusqu'à ce qu'il recouvre tout à la fin. Le calme revenu, le grand carreau est au doigt qui écrit.
    const instant = { t, force: illumination(t), epais: givreEpais(t) };
    const libres = this.pixelsLibres(main === 'nette', recouvrement(t));
    const ecrit = t >= TEMPS.finDuCalme;
    for (const g of this.givre) if (!ecrit || g.carreau !== CARREAU_CENTRAL) g.poser(image, LW, givreAuTemps(g.carreau.ordre, t), instant, libres);
    if (ecrit) {
      // `tDecor` : sous l'écran titre, qui garde cette image un instant, les derniers grains finissent de tomber.
      this.gravure.aLInstant(tDecor);
      this.gravure.poser(image, LW, tDecor, libres, recouvrement(t));
    }

    // 8. Le reflet de son visage dans la vitre, seulement sur le verre. Comme un vrai reflet, le clair se reflète fort
    // (bonnet, peau) et le sombre presque pas : les yeux et la bouche apparaissent en creux.
    const reflet = imageDuReflet(t);
    if (reflet >= 0) poserLeCalque(this.refletsPrets[reflet], presenceDuReflet(t), image);

    // 9. Le garçon, dans la pièce, devant la vitre : il apparaît et s'efface pixel par pixel.
    const presence = presenceDuGarcon(t);
    if (presence > 0) poserLeCalque(this.garconPret, presence, image);

    // 10. Au début, la fenêtre vue du dehors (fin de la montée) laisse place, en tramage, à la fenêtre vue de la pièce.
    const entree = fonduDEntree(t);
    if (entree < 1) this.poserLaVitre(image, LW, 0, LW, this.decalageX, entree);

    // 11. À chaque coup de minuit, tout l'écran vibre.
    const { x: vx, y: vy } = vibration(t);
    if (vx || vy) {
      this.copie.set(image);
      decaler(this.copie, image, LW, vx, vy);
    }

    if (d.length === LW * H * 4) {
      d.set(this.octets);
      return;
    }
    // Recopie centrée dans le tampon de l'écran large, prolongée par les carreaux latéraux quand le décor fait 456 × 256.
    const s32 = vue32(d);
    const ecran = s32 ?? (this.ecran ??= new Int32Array(W * H));
    this.poserLesCotes(ecran, vx, vy);
    if (cotes) {
      for (const g of cotes.givre) g.poser(ecran, W, givreAuTemps(g.carreau.ordre, t), instant, null);
      // Fondu d'entrée depuis la vitre extérieure sur les bandes latérales.
      if (entree < 1) {
        this.poserLaVitre(ecran, W, 0, this.decalageX, 0, entree);
        this.poserLaVitre(ecran, W, this.decalageX + LW, W, 0, entree);
      }
    }
    for (let y = 0; y < H; y++) ecran.set(image.subarray(y * LW, (y + 1) * LW), y * W + this.decalageX);
    if (!s32) d.set(new Uint8Array(ecran.buffer));
  }

  /** L'étoile filante, à la part `u` (0 à 1) de son trajet. */
  private poserLEtoile(u: number): void {
    const [x0, y0] = ETOILE.depart;
    const [x1, y1] = ETOILE.arrivee;
    const longueur = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / longueur;
    const uy = (y1 - y0) / longueur;
    // La tête avance un peu au-delà de l'arrivée pendant que la traîne s'efface.
    const avance = u * (longueur + ETOILE.traine * 0.5);
    for (let k = ETOILE.traine; k >= 0; k--) {
      const dE = avance - k;
      if (dE < 0 || dE > longueur) continue;
      const x = Math.round(x0 + ux * dE);
      const y = Math.round(y0 + uy * dE);
      const c = TRAINE[Math.min(TRAINE.length - 1, Math.floor((k / ETOILE.traine) * TRAINE.length))];
      // Une tête de trois pixels de large, une traîne qui s'amincit.
      const epaisseur = k < 4 ? 1 : k < ETOILE.traine * 0.35 ? 0.5 : 0;
      for (let j = -1; j <= 1; j++) {
        if (Math.abs(j) > epaisseur * 2) continue;
        const yy = y + j;
        if (yy >= 0 && yy < H && x >= 0 && x < LARGEUR && this.ciel[yy * LARGEUR + x]) this.poser(x, yy, c);
      }
      if (k < 3) for (let dx = -1; dx <= 1; dx += 2) if (this.ciel[y * LARGEUR + x + dx]) this.poser(x + dx, y, TRAINE[0]);
    }
  }

  /** La fenêtre vue du dehors, là où le fondu d'entrée (0 à 1) n'est pas encore passé, de la colonne x0 à la colonne x1 ; `ox` : la colonne de l'écran où commence l'image. */
  private poserLaVitre(s32: Int32Array, largeur: number, x0: number, x1: number, ox: number, entree: number): void {
    const vitre = vitreDuDehors();
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) if (TRAME[((y & 3) << 2) | (x & 3)] >= entree) s32[y * largeur + x] = vitre[y * W + ox + x];
  }

  /** Les deux bandes de chaque côté de la fenêtre centrale : le décor et le bois, qui vibrent avec elle ; ou un fond uni. */
  private poserLesCotes(s32: Int32Array, vx: number, vy: number): void {
    const { cotes, decalageX: ox } = this;
    const droite = ox + LARGEUR;
    if (!cotes) {
      for (let y = 0; y < H; y++) {
        s32.fill(FOND_VIBRATION, y * W, y * W + ox);
        s32.fill(FOND_VIBRATION, y * W + droite, (y + 1) * W);
      }
      return;
    }
    const gw = this.decor.image.largeur;
    const { image, cadre } = cotes;
    for (let y = 0; y < H; y++) {
      const sy = y - vy;
      for (let x = 0; x < W; x++) {
        if (x === ox) x = droite;
        const sx = x - vx;
        if (sx < 0 || sy < 0 || sx >= gw || sy >= H) s32[y * W + x] = FOND_VIBRATION;
        else s32[y * W + x] = cadre[sy * gw + sx] || image[sy * gw + sx];
      }
    }
  }
}

/** Recopie `de` dans `vers`, décalée de (vx, vy) ; ce qui apparaît au bord prend la teinte du fond. */
function decaler(de: Int32Array, vers: Int32Array, largeur: number, vx: number, vy: number): void {
  for (let y = 0; y < H; y++) {
    const o = y * largeur;
    const sy = y - vy;
    if (sy < 0 || sy >= H) {
      vers.fill(FOND_VIBRATION, o, o + largeur);
      continue;
    }
    const x0 = Math.max(0, vx);
    const x1 = Math.min(largeur, largeur + vx);
    vers.fill(FOND_VIBRATION, o, o + x0);
    vers.fill(FOND_VIBRATION, o + x1, o + largeur);
    vers.set(de.subarray(sy * largeur + x0 - vx, sy * largeur + x1 - vx), o + x0);
  }
}
