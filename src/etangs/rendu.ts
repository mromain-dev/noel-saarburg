/**
 * L'image des étangs, dessinée par code (docs/etangs.md) : la neige et les sapins autour, la lisière sombre en haut,
 * la congère sur le bord, la glace et le reflet de la lune, les traits des patins, les étoiles tombées sur la glace,
 * Peter sur la rive et sa lanterne, l'enfant et son ombre, la neige qui vole, les étoiles ramassées en haut.
 * Et la fin : la vue d'ensemble, les étangs sous le ciel, le dessin des patins qui se trace, les étoiles qui remontent.
 * Sans Phaser.
 *
 * Les lueurs (étoiles, lanterne, lune) et les fondus sont des effets calculés : ils s'ajoutent à l'image, sans palette.
 *
 * Le fond se fait une fois. Les traits des patins s'y ajoutent au fur et à mesure (jamais effacés) ;
 * chaque image ne fait que recopier ce fond et poser l'enfant par-dessus. Rien n'est jeté dans les boucles.
 * Couleurs : une petite palette, tramée ; le pixel art reste sous 256 couleurs par ligne.
 */

import { H, PAS, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { bayer, rgb } from '../gfx/palette';
import { DUREE_DE_LA_VUE, ETOILES, type EtatDesEtangs, FLOCONS, REGLES, etoileAidee, lireLesTraitsNeufs } from './etat';
import { profondeur, tourDeLaPirouette } from './glisse';

/** Une couleur en un nombre, rangée comme dans un tampon RGBA lu en mots de 32 bits (petit-boutiste). */
export function mot(hex: string): number {
  const [r, g, b] = rgb(hex);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** La palette de l'étang, la nuit claire. */
export const COULEURS = {
  /** La neige au clair de lune, du plus clair au plus bleu. */
  neige: ['#eeeeff', '#d6dcf6', '#bcc6ec', '#9eaadc', '#7f8cc6'],
  /** La glace, du plus profond au reflet de la lune. */
  glace: ['#0f2450', '#173266', '#1f427c', '#2a5694', '#3a6eac', '#5a8ec8', '#8cb8e6', '#cfe4fa'],
  /** Les sapins. */
  sapin: ['#0b1c2c', '#143040', '#1e4650'],
  /** Les traits des patins : la glace rayée devient plus claire. */
  rayure: '#c8e0fa',
  /** L'enfant. */
  bonnet: '#d23c3c',
  pompon: '#eeeeff',
  cheveux: '#b08850',
  peau: '#f2c6a0',
  yeux: '#3a2418',
  echarpe: '#f5c451',
  manteau: '#3a6fd0',
  manteauOmbre: '#284e9e',
  gants: '#d23c3c',
  pantalon: '#2a2a4a',
  bottes: '#4a2c20',
  lames: '#dfe6f2',
  /** Les étoiles : le cœur, les branches. */
  etoile: ['#ffffff', '#ffe9a0', '#f5c451'],
  /** Peter : les cheveux, le manteau et son ombre, la lanterne. */
  cheveuxDePeter: '#4a3424',
  manteauDePeter: '#34405e',
  manteauDePeterOmbre: '#232c44',
  lanterne: ['#ffe9a0', '#f5c451'],
  /** La lisière, en haut : la forêt dans la nuit. */
  lisiere: ['#050c18', '#0a1626', '#102236'],
  /** La vue d'ensemble : le ciel, du haut vers l'horizon ; la neige de nuit, du plus clair au plus sombre. */
  ciel: ['#040818', '#1c2e66'],
  neigeDeNuit: ['#4a62a0', '#3a4f8a', '#2c3f78', '#223366', '#1a2854', '#131e44'],
  astres: ['#6a7cb0', '#9eaadc'],
  /** Le dessin des patins, vu de haut. */
  dessin: '#eaf4ff',
} as const;

/** Les lueurs, en rouge, vert, bleu (des effets : elles s'ajoutent). */
const OR = [255, 214, 120] as const;
const CHAUD = [255, 176, 84] as const;
const LUNE = [150, 180, 255] as const;

/**
 * Peter, 10 × 19, vu comme l'enfant : debout sur la rive, la lanterne au bout du bras.
 * h cheveux, f peau, e yeux, s écharpe, c manteau, C son ombre, g gants, L la lanterne, l son bas, j pantalon, k bottes.
 */
const PETER = [
  '...hhhh...',
  '..hhhhhh..',
  '..hffffh..',
  '..feffef..',
  '...ffff...',
  '..ssssss..',
  '.cccccccc.',
  'cccccccccc',
  'cccccccccc',
  'ccCccccCcc',
  'g.CccccC.g',
  'k.CccccC..',
  'LL.cccc...',
  'LL.jjjj...',
  'll.jj.jj..',
  '...jj.jj..',
  '...jj.jj..',
  '...kk.kk..',
  '..kkk.kkk.',
] as const;
const LARGEUR_PETER = 10;
const HAUTEUR_PETER = PETER.length;

/** La place d'une étoile ramassée, en haut de l'écran, sur la lisière. */
export function placeEnHaut(place: number): { x: number; y: number } {
  return { x: Math.round(W / 2 + (place - (ETOILES - 1) / 2) * 14), y: 9 };
}

/** L'horizon de la vue d'ensemble : le ciel au-dessus, les étangs dessous. */
const HORIZON = 66;

/**
 * Les poses de l'enfant, 12 × 16, vu de dessus un peu penché. « face » : il va vers le bas ; « dos » : vers le haut ;
 * « profil » : vers la droite (retourné pour la gauche).
 * b bonnet, p pompon, h cheveux, f peau, e yeux, s écharpe, m manteau, M son ombre, g gants, j pantalon, k bottes, l lames.
 */
const POSES = {
  face: [
    '.....pp.....',
    '....bbbb....',
    '...bbbbbb...',
    '...hhhhhh...',
    '...hffffh...',
    '...feffef...',
    '....ffff....',
    '..ssssssss..',
    '.gmmmmmmmmg.',
    '.gmmmmmmmmg.',
    '..mmmmmmmm..',
    '..MMMMMMMM..',
    '...jj..jj...',
    '...jj..jj...',
    '...kk..kk...',
    '..lll..lll..',
  ],
  dos: [
    '.....pp.....',
    '....bbbb....',
    '...bbbbbb...',
    '...hhhhhh...',
    '...hhhhhh...',
    '...hhhhhh...',
    '....hhhh....',
    '..ssssssss..',
    '.gmmmsmmmmg.',
    '.gmmmsmmmmg.',
    '..mmmmmmmm..',
    '..MMMMMMMM..',
    '...jj..jj...',
    '...jj..jj...',
    '...kk..kk...',
    '..lll..lll..',
  ],
  profil: [
    '....pp......',
    '....bbbb....',
    '...bbbbbb...',
    '...hhhhff...',
    '...hhhffef..',
    '...hhhffff..',
    '....hfff....',
    '..sssssss...',
    '.sssmmmmm...',
    '...mmmmmmg..',
    '...mmmmmm...',
    '...MMMMMM...',
    '....jjj.....',
    '....jj.j....',
    '....kk.kk...',
    '..llllllll..',
  ],
} as const;

type Pose = keyof typeof POSES;

/** Une pose prête à poser : un mot de couleur par pixel, 0 pour le vide. */
type Lutin = Uint32Array;

const LARGEUR_ENFANT = 12;
const HAUTEUR_ENFANT = 16;

function faireLutin(lignes: readonly string[], miroir: boolean): Lutin {
  const c: Record<string, number> = {
    b: mot(COULEURS.bonnet),
    p: mot(COULEURS.pompon),
    h: mot(COULEURS.cheveux),
    f: mot(COULEURS.peau),
    e: mot(COULEURS.yeux),
    s: mot(COULEURS.echarpe),
    m: mot(COULEURS.manteau),
    M: mot(COULEURS.manteauOmbre),
    g: mot(COULEURS.gants),
    j: mot(COULEURS.pantalon),
    k: mot(COULEURS.bottes),
    l: mot(COULEURS.lames),
  };
  const out = new Uint32Array(LARGEUR_ENFANT * HAUTEUR_ENFANT);
  for (let y = 0; y < HAUTEUR_ENFANT; y++)
    for (let x = 0; x < LARGEUR_ENFANT; x++) {
      const ch = lignes[y][miroir ? LARGEUR_ENFANT - 1 - x : x];
      out[y * LARGEUR_ENFANT + x] = c[ch] ?? 0;
    }
  return out;
}

/** Une teinte entre deux mots de couleur (t de 0 à 1). */
function entre(a: number, b: number, t: number): number {
  const r = (a & 255) + ((b & 255) - (a & 255)) * t;
  const g = ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * t;
  const bl = ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * t;
  return ((255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

/** Une rampe tramée : la valeur u (0 à 1) choisit deux teintes voisines, la trame de Bayer les alterne. */
function rampe(teintes: readonly number[], u: number, x: number, y: number): number {
  const v = Math.max(0, Math.min(0.9999, u)) * (teintes.length - 1);
  const i = Math.floor(v);
  return v - i > bayer(x, y) ? teintes[Math.min(teintes.length - 1, i + 1)] : teintes[i];
}

/** L'ombre : la couleur deux fois plus sombre. */
const ombre = (c: number) => (((c >>> 1) & 0x7f7f7f) | 0xff000000) >>> 0;

export class RenduDesEtangs {
  /** Le fond nu, sans traits. */
  private readonly nu = new Uint32Array(W * H);
  /** Le fond avec les traits des patins, tenu à jour. */
  private readonly fond = new Uint32Array(W * H);
  private readonly poses: Record<Pose | 'profilGauche', Lutin>;
  private readonly glace: number[];
  private readonly neige: number[];
  private readonly rayure = mot(COULEURS.rayure);
  private readonly blanc = mot(COULEURS.neige[0]);
  private readonly ombreDeFlocon = mot(COULEURS.neige[3]);
  /** La fonction qui pose un trait neuf, faite une fois. */
  private readonly poserUnTrait: (i: number, fois: number) => void;
  /** L'étang peint dans le fond. */
  private rangPeint = -1;
  private readonly peter: Lutin;
  private readonly etoile = COULEURS.etoile.map(mot);
  /** La chute d'une lueur, du centre (1) au bord (0), d'après le carré de la distance. */
  private readonly chute = new Float32Array(256);
  /** La vue d'ensemble : son image, faite une fois quand elle s'ouvre, où le dessin se trace peu à peu. */
  private readonly vue = new Uint32Array(W * H);
  private vuePeinte = false;
  /** Les points du trajet déjà tracés dans la vue d'ensemble. */
  private pointsTraces = 0;
  private readonly dessin = mot(COULEURS.dessin);
  /** La place de chaque étang dans la vue d'ensemble : son centre, son échelle en large et en haut. */
  private readonly places: { cx: number; cy: number; sx: number; sy: number }[] = [];
  /** La place de chaque étoile dans le ciel de la vue d'ensemble. */
  private readonly cielX = new Float32Array(ETOILES);
  private readonly cielY = new Float32Array(ETOILES);

  constructor(private readonly etat: EtatDesEtangs) {
    this.glace = COULEURS.glace.map(mot);
    this.neige = COULEURS.neige.map(mot);
    this.poses = {
      face: faireLutin(POSES.face, false),
      dos: faireLutin(POSES.dos, false),
      profil: faireLutin(POSES.profil, false),
      profilGauche: faireLutin(POSES.profil, true),
    };
    this.peter = this.fairePeter();
    for (let k = 0; k < 256; k++) this.chute[k] = (1 - Math.sqrt(k / 255)) ** 2;
    this.placerLaVue();
    this.peindreLeFond();
    this.fond.set(this.nu);
    this.poserUnTrait = (i, fois) => {
      this.fond[i] = this.couleurRayee(i, fois);
    };
    this.relireLesTraits();
  }

  /** La glace rayée : plus claire à chaque passage, jusqu'à trois. */
  private couleurRayee(i: number, fois: number): number {
    if (fois === 0) return this.nu[i];
    return entre(this.nu[i], this.rayure, Math.min(3, fois) * 0.2 + 0.1);
  }

  /** Relit tous les traits (au départ, ou après trop de traits d'un coup). */
  private relireLesTraits(): void {
    const t = this.etat.traits;
    for (let i = 0; i < t.length; i++) this.fond[i] = t[i] ? this.couleurRayee(i, t[i]) : this.nu[i];
    this.etat.traitsNeufs = 0;
    this.etat.toutRelire = false;
  }

  /** Le fond : neige et sapins, congère, glace et reflet de la lune, quelques fêlures. Fait une fois. */
  private peindreLeFond(): void {
    const e = this.etat;
    const f = e.forme;
    const neigeEp = e.reglages.neige;
    const sapins = this.placerLesSapins();
    const n = { x: 0, y: 0 };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const p = profondeur(f, x, y, n);
        let c: number;
        if (p >= neigeEp) {
          // La glace : plus profonde au milieu, plus claire vers le haut de l'écran (la lune est en haut, à gauche).
          const ux = (x - f.cx) / f.a;
          const uy = (y - f.cy) / f.b;
          let u = 0.18 + 0.22 * Math.min(1, (p - neigeEp) / 30) - uy * 0.08;
          // Le reflet de la lune : une tache longue et douce, en haut à gauche.
          const rx = (ux + 0.38) / 0.32;
          const ry = (uy + 0.42) / 0.16;
          const reflet = Math.max(0, 1 - Math.sqrt(rx * rx + ry * ry));
          u += reflet * reflet * 0.75;
          // Près de la neige, la glace s'éclaire un peu (la neige renvoie la lune).
          u += Math.max(0, 1 - (p - neigeEp) / 6) * 0.12;
          c = rampe(this.glace, u, x, y);
        } else if (p >= -7) {
          // La congère : une crête de neige tassée sur le bord. Sa pente vers la glace est à l'ombre en bas, au soleil de lune en haut.
          const crete = 1 - Math.abs(p - (neigeEp * 0.35)) / (neigeEp * 0.65 + 7);
          const lune = -n.y * 0.5 - n.x * 0.3;
          const u = 1 - Math.max(0, Math.min(1, crete * 0.8 + 0.1 + (p > neigeEp * 0.35 ? lune * 0.5 : 0.15)));
          c = rampe(this.neige, u * 0.85, x, y);
        } else {
          // La neige autour, sous la lune.
          const u = 0.25 + 0.2 * (y / H) + 0.1 * Math.sin(x * 0.05 + y * 0.03);
          c = rampe(this.neige, u, x, y);
        }
        this.nu[i] = c;
      }
    this.peindreLesFelures();
    for (const s of sapins) this.peindreUnSapin(s.x, s.y, s.r);
    this.peindreLaLisiere();
    this.rangPeint = e.rang;
  }

  /** La lisière, en haut : la forêt serrée, dans la nuit. Les étoiles ramassées s'y rangent, comme dans un ciel. */
  private peindreLaLisiere(): void {
    let h = melange(this.etat.etangs[this.etat.rang].graine, 9);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    const noir = mot(COULEURS.lisiere[0]);
    for (let y = 0; y < 7; y++) for (let x = 0; x < W; x++) this.nu[y * W + x] = noir;
    for (let rangee = 0; rangee < 3; rangee++)
      for (let x = -4 + rangee * 4; x < W + 8; x += 9 + Math.floor(t() * 4)) this.peindreUnSapin(x, 4 + rangee * 6 + t() * 2, 8 + t() * 3, true);
  }

  /** Quelques fêlures claires dans la glace, tirées de la graine. */
  private peindreLesFelures(): void {
    const e = this.etat;
    let h = melange(e.etangs[e.rang].graine, 7);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    const clair = this.glace[4];
    for (let k = 0; k < 9; k++) {
      let x = e.forme.cx + (t() - 0.5) * e.forme.a * 1.4;
      let y = e.forme.cy + (t() - 0.5) * e.forme.b * 1.4;
      let a = t() * Math.PI * 2;
      const long = 10 + t() * 26;
      for (let s = 0; s < long; s++) {
        a += (t() - 0.5) * 0.6;
        x += Math.cos(a);
        y += Math.sin(a) * 0.8;
        const xi = Math.round(x);
        const yi = Math.round(y);
        if (xi < 0 || yi < 0 || xi >= W || yi >= H) break;
        if (profondeur(e.forme, xi, yi) < e.reglages.neige + 2) break;
        this.nu[yi * W + xi] = clair;
      }
    }
  }

  /** Des sapins sur la neige, loin de la glace. */
  private placerLesSapins(): { x: number; y: number; r: number }[] {
    const e = this.etat;
    let h = melange(e.etangs[e.rang].graine, 5);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    const out: { x: number; y: number; r: number }[] = [];
    for (let essai = 0; essai < 400 && out.length < 26; essai++) {
      const x = t() * W;
      const y = t() * H;
      const r = 6 + t() * 8;
      if (profondeur(e.forme, x, y + r) > -r - 6) continue;
      if (out.some((s) => Math.hypot(s.x - x, s.y - y) < (s.r + r) * 0.9)) continue;
      out.push({ x, y, r });
    }
    // Du haut vers le bas : ceux de devant passent devant.
    return out.sort((a, b) => a.y - b.y);
  }

  /** Un sapin vu de dessus, un peu penché : des étages de branches, la neige dessus, l'ombre sur la neige. */
  private peindreUnSapin(cx: number, cy: number, r: number, sombre = false): void {
    const sapin = (sombre ? COULEURS.lisiere : COULEURS.sapin).map(mot);
    // L'ombre, vers le bas à droite.
    if (!sombre)
    for (let y = Math.floor(cy - r); y <= cy + r * 1.4; y++)
      for (let x = Math.floor(cx - r); x <= cx + r * 2; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const dx = (x - cx - r * 0.6) / (r * 1.1);
        const dy = (y - cy - r * 0.5) / (r * 0.6);
        if (dx * dx + dy * dy < 1) this.nu[y * W + x] = this.neige[4];
      }
    // Le sapin : trois étages, du bas vers le haut.
    for (let etage = 0; etage < 3; etage++) {
      const re = r * (1 - etage * 0.28);
      const ey = cy - etage * r * 0.45;
      for (let y = Math.floor(ey - re * 0.7); y <= ey + re * 0.5; y++)
        for (let x = Math.floor(cx - re); x <= cx + re; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const dx = (x - cx) / re;
          const dy = (y - ey) / (re * 0.6);
          const d = dx * dx + dy * dy;
          if (d >= 1) continue;
          // La lune éclaire le haut à gauche ; la neige tient sur le dessus des branches.
          const l = -dx * 0.5 - dy * 0.8;
          let c = !sombre && l > 0.55 && d < 0.8 ? this.neige[1] : l > 0.2 ? sapin[2] : l > -0.3 ? sapin[1] : sapin[0];
          if (!sombre && l > 0.3 && (x + y * 3) % 5 === 0) c = this.neige[2];
          this.nu[y * W + x] = c;
        }
    }
  }

  private fairePeter(): Lutin {
    const c: Record<string, number> = {
      h: mot(COULEURS.cheveuxDePeter),
      f: mot(COULEURS.peau),
      e: mot(COULEURS.yeux),
      s: mot(COULEURS.echarpe),
      c: mot(COULEURS.manteauDePeter),
      C: mot(COULEURS.manteauDePeterOmbre),
      g: mot(COULEURS.gants),
      L: mot(COULEURS.lanterne[0]),
      l: mot(COULEURS.lanterne[1]),
      j: mot(COULEURS.pantalon),
      k: mot(COULEURS.bottes),
    };
    const out = new Uint32Array(LARGEUR_PETER * HAUTEUR_PETER);
    for (let y = 0; y < HAUTEUR_PETER; y++) for (let x = 0; x < LARGEUR_PETER; x++) out[y * LARGEUR_PETER + x] = c[PETER[y][x]] ?? 0;
    return out;
  }

  /**
   * Une lueur ronde (un effet calculé : pas de palette). Elle s'ajoute à l'image ; avec `teinter`, elle la tire
   * vers sa teinte : sur la neige claire, la lanterne dore au lieu de blanchir.
   */
  private lueur(pixels: Uint32Array, cx: number, cy: number, rayon: number, teinte: readonly number[], force: number, teinter = false): void {
    const x0 = Math.max(0, Math.floor(cx - rayon));
    const x1 = Math.min(W - 1, Math.ceil(cx + rayon));
    const y0 = Math.max(0, Math.floor(cy - rayon));
    const y1 = Math.min(H - 1, Math.ceil(cy + rayon));
    const inv = 255 / (rayon * rayon);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) * inv;
        if (k >= 255) continue;
        const a = this.chute[k | 0] * force;
        const i = y * W + x;
        const c = pixels[i];
        let r = c & 255;
        let g = (c >>> 8) & 255;
        let b = (c >>> 16) & 255;
        if (teinter) {
          r += (teinte[0] - r) * a;
          g += (teinte[1] - g) * a;
          b += (teinte[2] - b) * a;
        } else {
          r = Math.min(255, r + teinte[0] * a);
          g = Math.min(255, g + teinte[1] * a);
          b = Math.min(255, b + teinte[2] * a);
        }
        pixels[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      }
  }

  /** Un fondu vers le noir : `v` de 0 (noir) à 1 (l'image). */
  private voiler(pixels: Uint32Array, v: number): void {
    if (v >= 1) return;
    if (v <= 0) {
      pixels.fill(0xff000000);
      return;
    }
    const k = Math.round(v * 256);
    for (let i = 0; i < pixels.length; i++) {
      const c = pixels[i];
      pixels[i] = (0xff000000 | ((((c >>> 16) & 255) * k) >> 8 << 16) | ((((c >>> 8) & 255) * k) >> 8 << 8) | (((c & 255) * k) >> 8)) >>> 0;
    }
  }

  private point(pixels: Uint32Array, x: number, y: number, c: number): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    pixels[y * W + x] = c;
  }

  /**
   * Une étoile : un cœur blanc, quatre branches dorées, et sa lueur. `rayons` : la longueur de ses longs rayons
   * (0 : elle n'en a pas, ce pas-ci). `force` : sa lueur, de 0 à 1.
   */
  private dessinerUneEtoile(pixels: Uint32Array, cx: number, cy: number, rayons: number, halo: number, force: number): void {
    const x = Math.round(cx);
    const y = Math.round(cy);
    if (halo > 0) this.lueur(pixels, x, y, halo, OR, force);
    const [blanc, pale, or] = this.etoile;
    for (let k = 2; k <= rayons; k++) {
      const c = k <= 2 ? pale : or;
      this.point(pixels, x + k, y, c);
      this.point(pixels, x - k, y, c);
      this.point(pixels, x, y + k, c);
      this.point(pixels, x, y - k, c);
    }
    this.point(pixels, x + 1, y, pale);
    this.point(pixels, x - 1, y, pale);
    this.point(pixels, x, y + 1, pale);
    this.point(pixels, x, y - 1, pale);
    this.point(pixels, x, y, blanc);
  }

  /** Les étoiles de l'étang, encore sur la glace : elles scintillent, chacune à son rythme. Celle que le jeu aide brille plus fort. */
  private dessinerLesEtoilesSurLaGlace(pixels: Uint32Array): void {
    const e = this.etat;
    const s = e.etoiles;
    const aidee = etoileAidee(e);
    for (let i = 0; i < ETOILES; i++) {
      if (s.etang[i] !== e.rang || s.priseAu[i] >= 0) continue;
      const phase = e.pas * 0.07 + i * 2.4;
      const bat = 0.5 + 0.5 * Math.sin(phase);
      if (i === aidee) {
        const fort = 0.5 + 0.5 * Math.sin(e.pas * 0.16);
        this.dessinerUneEtoile(pixels, s.x[i], s.y[i], 5 + Math.round(fort * 4), 20 + fort * 8, 0.75);
      } else this.dessinerUneEtoile(pixels, s.x[i], s.y[i], bat > 0.8 ? 4 : bat > 0.45 ? 3 : 2, 10 + bat * 3, 0.5 + bat * 0.15);
    }
  }

  /** Les étoiles ramassées : l'éclat là où elles étaient, la montée, puis leur petite lumière en haut. */
  private dessinerLesEtoilesRamassees(pixels: Uint32Array): void {
    const e = this.etat;
    const s = e.etoiles;
    const [blanc, pale] = this.etoile;
    for (let i = 0; i < ETOILES; i++) {
      if (s.priseAu[i] < 0) continue;
      const la = placeEnHaut(s.place[i]);
      const age = e.pas - s.priseAu[i];
      if (age >= REGLES.montee || s.etang[i] !== e.rang) {
        // Rangée en haut : une petite lumière, qui bat doucement.
        const bat = Math.sin(e.pas * 0.05 + i * 1.9);
        this.dessinerUneEtoile(pixels, la.x, la.y, bat > 0.92 ? 3 : bat > 0 ? 2 : 0, 6, 0.35 + bat * 0.08);
        continue;
      }
      const t = age / REGLES.montee;
      // L'éclat : un anneau d'étincelles qui s'ouvre et s'éteint.
      if (age < 22) {
        const r = 3 + age * 0.7;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + i;
          this.point(pixels, Math.round(s.x[i] + Math.cos(a) * r), Math.round(s.y[i] + Math.sin(a) * r * 0.8), age < 12 ? blanc : pale);
        }
        this.lueur(pixels, s.x[i], s.y[i], 16, OR, 0.6 * (1 - age / 22));
      }
      // La montée : elle part doucement, file, et se pose.
      const u = t * t * (3 - 2 * t);
      const x = s.x[i] + (la.x - s.x[i]) * u + Math.sin(t * Math.PI) * 14;
      const y = s.y[i] + (la.y - s.y[i]) * u;
      this.dessinerUneEtoile(pixels, x, y, 3, 9, 0.6);
    }
  }

  /** Peter sur la rive, et sa lanterne : une lueur chaude sur la neige et la glace près de lui. */
  private dessinerPeter(pixels: Uint32Array): void {
    const e = this.etat;
    const px = Math.round(e.peter.x);
    const py = Math.round(e.peter.y);
    const gauche = px - LARGEUR_PETER / 2;
    const haut = py - HAUTEUR_PETER + 1;
    // Son ombre sur la neige.
    for (let i = -4; i <= 5; i++) {
      const k = py * W + px + i;
      if (py >= 0 && py < H && px + i >= 0 && px + i < W) pixels[k] = ombre(pixels[k]);
    }
    // La lanterne tremble à peine.
    const flamme = 0.62 + 0.04 * Math.sin(e.pas * 0.31) + 0.02 * Math.sin(e.pas * 0.83);
    this.lueur(pixels, gauche + 1, haut + 13, 44, CHAUD, flamme, true);
    for (let j = 0; j < HAUTEUR_PETER; j++)
      for (let i = 0; i < LARGEUR_PETER; i++) {
        const c = this.peter[j * LARGEUR_PETER + i];
        if (c !== 0) this.point(pixels, gauche + i, haut + j, c);
      }
    this.lueur(pixels, gauche + 1, haut + 13, 6, OR, 0.6);
  }

  /**
   * Dessine l'image dans `pixels` (mots de 32 bits RGBA, 320 × 256).
   * `fraction` : la part du pas entamée, pour placer l'enfant entre deux pas.
   */
  dessiner(pixels: Uint32Array, fraction = 0): void {
    const e = this.etat;
    if (e.mode !== 'glisse') {
      this.dessinerLaVue(pixels);
      return;
    }
    if (e.rang !== this.rangPeint) {
      // Un nouvel étang : le fond se refait, une fois.
      this.peindreLeFond();
      this.relireLesTraits();
    } else if (!lireLesTraitsNeufs(e, this.poserUnTrait)) this.relireLesTraits();
    pixels.set(this.fond);

    const p = e.enfant;
    const x = p.x + p.vx * PAS * fraction;
    const y = p.y + p.vy * PAS * fraction;

    this.dessinerLesEtoilesSurLaGlace(pixels);
    this.dessinerPeter(pixels);

    // La neige qui vole, derrière l'enfant quand elle est plus haut que lui à l'écran.
    this.dessinerLesFlocons(pixels, y, false);
    this.dessinerLEnfant(pixels, x, y);
    this.dessinerLesFlocons(pixels, y, true);
    this.dessinerLesEtoilesRamassees(pixels);

    // Le noir ouvre l'étang, et le referme avant le suivant.
    let v = Math.min(1, (e.pas - e.arrivee) / REGLES.fondu);
    if (e.attente > 0) v = Math.min(v, e.attente / REGLES.fondu);
    this.voiler(pixels, v);
  }

  private dessinerLEnfant(pixels: Uint32Array, x: number, y: number): void {
    const e = this.etat;
    const p = e.enfant;
    // L'ombre sous lui : elle dit où il est quand il tournoie.
    const ox = Math.round(x);
    const oy = Math.round(y);
    for (let j = -1; j <= 1; j++)
      for (let i = -4; i <= 4; i++) {
        if ((j !== 0 && Math.abs(i) > 2) || ox + i < 0 || oy + j < 0 || ox + i >= W || oy + j >= H) continue;
        const k = (oy + j) * W + ox + i;
        pixels[k] = ombre(pixels[k]);
      }

    // L'enfant : la pose d'après où il regarde (et la pirouette qui le fait tourner), un petit saut pendant qu'il tourne.
    const angle = p.cap + tourDeLaPirouette(p, e.reglages);
    const pose = this.poseDe(angle);
    const saut = p.pirouette > 0 ? Math.round(Math.sin((p.pirouette / Math.max(1, e.reglages.pirouette * 50)) * Math.PI) * 2) : 0;
    const penche = p.pirouette > 0 ? 0 : Math.round(p.penche * 1.4);
    const gauche = ox - LARGEUR_ENFANT / 2;
    const haut = oy - HAUTEUR_ENFANT + 1 - saut;
    for (let j = 0; j < HAUTEUR_ENFANT; j++) {
      // Le haut du corps penche dans le virage.
      const decale = j < 11 ? penche : 0;
      const yy = haut + j;
      if (yy < 0 || yy >= H) continue;
      for (let i = 0; i < LARGEUR_ENFANT; i++) {
        const c = pose[j * LARGEUR_ENFANT + i];
        if (c === 0) continue;
        const xx = gauche + i + decale;
        if (xx < 0 || xx >= W) continue;
        pixels[yy * W + xx] = c;
      }
    }
  }

  // --- La vue d'ensemble ---

  /** Où se pose chaque étang dans la vue d'ensemble, du plus proche (en bas) au plus loin, et chaque étoile dans le ciel. */
  private placerLaVue(): void {
    const e = this.etat;
    const n = e.etangs.length;
    for (let k = 0; k < n; k++) {
      const t = n > 1 ? k / (n - 1) : 0;
      const ech = 0.46 - 0.1 * t;
      this.places.push({ cx: 160 + (k % 2 === 0 ? -1 : 1) * (64 - 20 * t), cy: 212 - t * 108, sx: ech, sy: ech * 0.62 });
    }
    let h = melange(e.graine, 21);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    for (let i = 0; i < ETOILES; i++) {
      const u = ETOILES > 1 ? i / (ETOILES - 1) : 0.5;
      this.cielX[i] = 44 + u * 236 + (t() - 0.5) * 8;
      this.cielY[i] = 46 - 28 * Math.sin(u * Math.PI) + (t() - 0.5) * 9;
    }
  }

  /** Un point d'un étang, vu d'en haut. */
  private vx(k: number, x: number): number {
    return this.places[k].cx + (x - this.etat.etangs[k].forme.cx) * this.places[k].sx;
  }
  private vy(k: number, y: number): number {
    return this.places[k].cy + (y - this.etat.etangs[k].forme.cy) * this.places[k].sy;
  }

  /** Le fond de la vue d'ensemble : le ciel, la lune, la forêt à l'horizon, la neige de nuit, les chenaux, les étangs. Fait une fois. */
  private peindreLaVue(): void {
    const e = this.etat;
    const v = this.vue;
    let h = melange(e.graine, 23);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    const haut = mot(COULEURS.ciel[0]);
    const bas = mot(COULEURS.ciel[1]);
    const nuit = COULEURS.neigeDeNuit.map(mot);
    // Le ciel : une couleur par ligne (le copper), du noir bleu à la clarté de l'horizon.
    for (let y = 0; y < HORIZON; y++) v.fill(entre(haut, bas, (y / HORIZON) ** 1.6), y * W, (y + 1) * W);
    // La neige de nuit : plus claire au loin, sous la lune, plus sombre vers nous.
    for (let y = HORIZON; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = 0.12 + 0.62 * ((y - HORIZON) / (H - HORIZON)) + 0.07 * Math.sin(x * 0.045 + y * 0.06) + 0.05 * Math.sin(x * 0.013 - y * 0.03);
        v[y * W + x] = rampe(nuit, u, x, y);
      }
    // Quelques astres pâles, qui ne sont pas les nôtres.
    const astres = COULEURS.astres.map(mot);
    for (let k = 0; k < 46; k++) v[Math.floor(t() * (HORIZON - 12)) * W + Math.floor(t() * W)] = astres[k % 5 === 0 ? 1 : 0];
    // La lune, en haut à gauche, et son halo.
    const lx = 28;
    const ly = 17;
    const blanc = mot(COULEURS.neige[0]);
    const gris = mot(COULEURS.neige[2]);
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        if (x * x + y * y > 50) continue;
        v[(ly + y) * W + lx + x] = (x - 3) * (x - 3) + (y + 2) * (y + 2) < 9 || (x + 2) * (x + 2) + (y - 3) * (y - 3) < 4 ? gris : blanc;
      }
    this.lueur(v, lx, ly, 34, LUNE, 0.4);
    // La forêt à l'horizon : une ligne de sapins noirs.
    const noir = mot(COULEURS.lisiere[0]);
    const cimes: { x: number; h: number }[] = [];
    for (let x = -4; x < W + 4; x += 3 + Math.floor(t() * 4)) cimes.push({ x, h: 3 + t() * 7 });
    for (let x = 0; x < W; x++) {
      let hc = 2;
      for (const c of cimes) hc = Math.max(hc, c.h - Math.abs(x - c.x) * 1.5);
      for (let y = HORIZON - Math.round(hc); y < HORIZON + 2; y++) v[y * W + x] = noir;
    }
    // Les chenaux, d'un étang à l'autre : un ruban de glace.
    const glaceSombre = this.glace[1];
    for (let k = 0; k + 1 < this.places.length; k++) {
      const a = this.places[k];
      const b = this.places[k + 1];
      for (let s = 0; s <= 200; s++) {
        const u = s / 200;
        const x = Math.round(a.cx + (b.cx - a.cx) * u + Math.sin(u * Math.PI) * 10 * (k % 2 === 0 ? -1 : 1));
        const y = Math.round(a.cy + (b.cy - a.cy) * u);
        this.point(v, x, y, glaceSombre);
        this.point(v, x + 1, y, glaceSombre);
      }
    }
    // Les étangs, du plus loin au plus proche : la congère en liseré clair, la glace sombre, le reflet de la lune.
    const neigeEp = e.reglages.neige;
    for (let k = this.places.length - 1; k >= 0; k--) {
      const f = e.etangs[k].forme;
      const pl = this.places[k];
      const lw = Math.ceil((f.a * 1.2 + 8) * pl.sx);
      const lh = Math.ceil((f.b * 1.2 + 8) * pl.sy);
      for (let y = Math.max(HORIZON, Math.floor(pl.cy - lh)); y <= Math.min(H - 1, pl.cy + lh); y++)
        for (let x = Math.max(0, Math.floor(pl.cx - lw)); x <= Math.min(W - 1, pl.cx + lw); x++) {
          const X = f.cx + (x - pl.cx) / pl.sx;
          const Y = f.cy + (y - pl.cy) / pl.sy;
          const p = profondeur(f, X, Y);
          if (p < -7) continue;
          if (p < neigeEp) {
            v[y * W + x] = rampe(nuit, p < 1 ? 0.3 : 0.02, x, y);
            continue;
          }
          const ux = (X - f.cx) / f.a;
          const uy = (Y - f.cy) / f.b;
          const rx = (ux + 0.38) / 0.34;
          const ry = (uy + 0.42) / 0.2;
          const reflet = Math.max(0, 1 - Math.sqrt(rx * rx + ry * ry));
          v[y * W + x] = rampe(this.glace, 0.06 + 0.12 * Math.min(1, (p - neigeEp) / 30) - uy * 0.05 + reflet * reflet * 0.5, x, y);
        }
    }
    // De petits sapins épars sur la neige, plus grands vers nous.
    const sapin = mot(COULEURS.sapin[0]);
    const givre = nuit[0];
    for (let essai = 0, poses = 0; essai < 600 && poses < 70; essai++) {
      const x = Math.floor(t() * W);
      const y = HORIZON + 4 + Math.floor(t() * (H - HORIZON - 4));
      let libre = true;
      for (let k = 0; k < this.places.length; k++) {
        const f = e.etangs[k].forme;
        const pl = this.places[k];
        if (profondeur(f, f.cx + (x - pl.cx) / pl.sx, f.cy + (y - pl.cy) / pl.sy) > -26) libre = false;
      }
      if (!libre) continue;
      poses++;
      const taille = 2 + Math.round(((y - HORIZON) / (H - HORIZON)) * 4);
      for (let j = 0; j < taille * 2; j++) {
        const demi = Math.floor((j * taille) / (taille * 2 - 1) / 1.6);
        for (let i = -demi; i <= demi; i++) this.point(v, x + i, y - taille * 2 + j, i === -demi && j % 2 === 1 ? givre : sapin);
      }
    }
    this.vuePeinte = true;
    this.pointsTraces = 0;
  }

  /** Trace dans la vue d'ensemble les points du trajet jusqu'à `jusqua` : le dessin des patins, qui ne s'efface plus. */
  private tracerLeDessin(jusqua: number): void {
    const tr = this.etat.trajet;
    const v = this.vue;
    for (let k = this.pointsTraces; k < jusqua; k++) {
      const g = tr.etang[k];
      const x = this.vx(g, tr.x[k]);
      const y = this.vy(g, tr.y[k]);
      this.rayerLaVue(v, Math.round(x), Math.round(y));
      // Le milieu avec le point d'avant, pour un trait sans trou.
      if (k > 0 && tr.etang[k - 1] === g && Math.hypot(tr.x[k] - tr.x[k - 1], tr.y[k] - tr.y[k - 1]) < 8) {
        const mx = Math.round((x + this.vx(g, tr.x[k - 1])) / 2);
        const my = Math.round((y + this.vy(g, tr.y[k - 1])) / 2);
        if (mx !== Math.round(x) || my !== Math.round(y)) this.rayerLaVue(v, mx, my);
      }
    }
    this.pointsTraces = Math.max(this.pointsTraces, jusqua);
  }

  private rayerLaVue(v: Uint32Array, x: number, y: number): void {
    if (x < 0 || y < HORIZON || x >= W || y >= H) return;
    v[y * W + x] = entre(v[y * W + x], this.dessin, 0.55);
  }

  /**
   * La vue d'ensemble : la vue s'élève, on voit tous les étangs sous le ciel. Le dessin des patins se trace,
   * les étoiles remontent de là où elles ont été ramassées, puis le noir.
   */
  private dessinerLaVue(pixels: Uint32Array): void {
    const e = this.etat;
    if (e.mode === 'fini') {
      pixels.fill(0xff000000);
      return;
    }
    if (!this.vuePeinte) this.peindreLaVue();
    const tr = e.trajet;
    const part = Math.max(0, Math.min(1, (e.vue - REGLES.vueOuverture) / REGLES.vueTrace));
    const jusqua = Math.floor(tr.n * part);
    this.tracerLeDessin(jusqua);
    pixels.set(this.vue);

    // Peter et sa lanterne, sur la rive du dernier étang ; l'enfant tout près de lui, arrêté.
    const dernier = e.etangs.length - 1;
    const px = Math.round(this.vx(dernier, e.peter.x));
    const py = Math.round(this.vy(dernier, e.peter.y));
    this.lueur(pixels, px, py - 2, 17, CHAUD, 0.55 + 0.04 * Math.sin(e.pas * 0.31));
    this.point(pixels, px, py - 3, mot(COULEURS.cheveuxDePeter));
    this.point(pixels, px, py - 2, mot(COULEURS.manteauDePeter));
    this.point(pixels, px, py - 1, mot(COULEURS.manteauDePeter));
    this.point(pixels, px - 1, py - 1, this.etoile[1]);
    const ex = Math.round(this.vx(dernier, e.enfant.x));
    const ey = Math.round(this.vy(dernier, e.enfant.y));
    this.point(pixels, ex, ey - 2, mot(COULEURS.bonnet));
    this.point(pixels, ex, ey - 1, mot(COULEURS.manteau));

    // La pointe du trait, tant qu'il se trace : une étincelle.
    if (part > 0 && part < 1 && jusqua > 0) {
      const g = tr.etang[jusqua - 1];
      const x = Math.round(this.vx(g, tr.x[jusqua - 1]));
      const y = Math.round(this.vy(g, tr.y[jusqua - 1]));
      this.lueur(pixels, x, y, 6, LUNE, 0.7);
      this.point(pixels, x, y, this.etoile[0]);
    }

    // Les étoiles : chacune remonte quand le trait passe là où elle a été ramassée.
    const s = e.etoiles;
    for (let i = 0; i < ETOILES; i++) {
      if (s.priseAu[i] < 0) continue;
      const depart = REGLES.vueOuverture + Math.ceil((REGLES.vueTrace * s.auPoint[i]) / Math.max(1, tr.n));
      const age = e.vue - depart;
      if (age < 0) continue;
      const g = s.etang[i];
      const x0 = this.vx(g, s.x[i]);
      const y0 = this.vy(g, s.y[i]);
      const x1 = this.cielX[s.place[i]];
      const y1 = this.cielY[s.place[i]];
      if (age >= REGLES.vueMontee) {
        const bat = Math.sin(e.pas * 0.06 + i * 1.9);
        this.dessinerUneEtoile(pixels, x1, y1, bat > 0.85 ? 4 : bat > 0 ? 3 : 2, 9 + bat, 0.5 + bat * 0.1);
        continue;
      }
      const t = age / REGLES.vueMontee;
      const u = t * t * (3 - 2 * t);
      // Sa traîne : quelques points pâles derrière elle.
      for (let q = 1; q <= 5; q++) {
        const tq = Math.max(0, t - q * 0.03);
        const uq = tq * tq * (3 - 2 * tq);
        this.point(pixels, Math.round(x0 + (x1 - x0) * uq), Math.round(y0 + (y1 - y0) * uq), this.etoile[q < 3 ? 1 : 2]);
      }
      if (age < 14) this.lueur(pixels, x0, y0, 10, OR, 0.6 * (1 - age / 14));
      this.dessinerUneEtoile(pixels, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 3, 9, 0.6);
    }

    // Le noir ouvre la vue et la referme.
    this.voiler(pixels, Math.min(1, e.vue / REGLES.vueOuverture, (DUREE_DE_LA_VUE - e.vue) / REGLES.vueFermeture));
  }

  /** La pose qui regarde le plus près de cet angle. */
  private poseDe(angle: number): Lutin {
    const q = Math.round(angle / (Math.PI / 2));
    const k = ((q % 4) + 4) % 4;
    return k === 0 ? this.poses.profil : k === 1 ? this.poses.face : k === 2 ? this.poses.profilGauche : this.poses.dos;
  }

  /** Les flocons : devant l'enfant ceux qui sont plus bas que lui à l'écran, derrière les autres. */
  private dessinerLesFlocons(pixels: Uint32Array, yEnfant: number, devant: boolean): void {
    const f = this.etat.flocons;
    // D'abord les ombres des flocons en l'air, sur la neige : c'est elles qu'on voit voler sur le blanc.
    if (!devant)
      for (let i = 0; i < FLOCONS; i++) {
        if (f.vie[i] === 0 || f.z[i] < 1) continue;
        const x = Math.round(f.x[i]);
        const y = Math.round(f.y[i]);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        pixels[y * W + x] = this.ombreDeFlocon;
      }
    for (let i = 0; i < FLOCONS; i++) {
      if (f.vie[i] === 0) continue;
      if (f.y[i] >= yEnfant !== devant) continue;
      const x = Math.round(f.x[i]);
      const y = Math.round(f.y[i] - f.z[i]);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      pixels[y * W + x] = this.blanc;
      // Les gros flocons, tout près du sol, font deux pixels.
      if (f.z[i] > 4 && x + 1 < W && (i & 1) === 0) pixels[y * W + x + 1] = this.blanc;
    }
  }
}
