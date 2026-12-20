/**
 * L'image de l'étang d'essai, dessinée par code (étape 1 de docs/etangs.md) : la neige et les sapins autour,
 * la congère sur le bord, la glace et le reflet de la lune, les traits des patins, l'enfant et son ombre,
 * la neige qui vole. Sans Phaser.
 *
 * Le fond se fait une fois. Les traits des patins s'y ajoutent au fur et à mesure (jamais effacés) ;
 * chaque image ne fait que recopier ce fond et poser l'enfant par-dessus. Rien n'est jeté dans les boucles.
 * Couleurs : une petite palette, tramée ; le pixel art reste sous 256 couleurs par ligne.
 */

import { H, PAS, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { bayer, rgb } from '../gfx/palette';
import { type EtatDesEtangs, FLOCONS, lireLesTraitsNeufs } from './etat';
import { ETOILES_TOTAL, directionVersEtang } from './etoiles';
import { profondeur, tourDeLaPirouette } from './glisse';
import type { ImagesDesEtangs, LutinEnImage, NomDeBord } from './images';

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
  /** Les étoiles sur la glace et en haut de l'écran. */
  etoile: ['#d89628', '#f5c451', '#fff4b0'],
  etoileVide: '#2a4478',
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
} as const;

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
  private readonly etoileSombre = mot(COULEURS.etoile[0]);
  private readonly etoileClair = mot(COULEURS.etoile[1]);
  private readonly etoileBrille = mot(COULEURS.etoile[2]);
  private readonly etoileVide = mot(COULEURS.etoileVide);
  /** Les images chargées (toutes facultatives : sans elles, on dessine par code). */
  private readonly images?: ImagesDesEtangs;
  /** Position de Peter sur la rive de l'étang courant (les pieds). */
  private peterX = -1;
  private peterY = -1;
  /** L'étang actuellement peint dans `nu` et `fond`. */
  private etangDessine = -1;
  /** La fonction qui pose un trait neuf, faite une fois. */
  private readonly poserUnTrait: (i: number, fois: number) => void;

  constructor(private readonly etat: EtatDesEtangs, images?: ImagesDesEtangs) {
    this.images = images;
    this.glace = COULEURS.glace.map(mot);
    this.neige = COULEURS.neige.map(mot);
    this.poses = {
      face: faireLutin(POSES.face, false),
      dos: faireLutin(POSES.dos, false),
      profil: faireLutin(POSES.profil, false),
      profilGauche: faireLutin(POSES.profil, true),
    };
    this.poserUnTrait = (i, fois) => {
      this.fond[i] = this.couleurRayee(i, fois);
    };
    this.preparerLEtang();
  }

  /** Repeint le fond et relit tous les traits de l'étang courant. */
  private preparerLEtang(): void {
    this.peindreLeFond();
    this.fond.set(this.nu);
    this.relireLesTraits();
    this.etangDessine = this.etat.etangIndex;
  }

  /** La glace rayée : plus claire à chaque passage, jusqu'à trois. */
  private couleurRayee(i: number, fois: number): number {
    if (fois === 0) return this.nu[i];
    return entre(this.nu[i], this.rayure, Math.min(3, fois) * 0.2 + 0.1);
  }

  /** Relit tous les traits (au départ, changement d'étang, ou après trop de traits d'un coup). */
  private relireLesTraits(): void {
    const t = this.etat.traits;
    for (let i = 0; i < t.length; i++) this.fond[i] = t[i] ? this.couleurRayee(i, t[i]) : this.nu[i];
    this.etat.traitsNeufs = 0;
    this.etat.toutRelire = false;
  }

  /** Place Peter sur la rive enneigée, en bas à gauche de l'étang courant. */
  private placerPeter(): void {
    const f = this.etat.forme;
    let px = Math.round(f.cx - f.a * 0.65);
    let py = Math.round(f.cy + f.b * 0.72);
    for (let k = 0; k < 28; k++) {
      const a = Math.PI * 0.72 + k * 0.03;
      for (let dist = 1.05; dist <= 1.45; dist += 0.04) {
        const cx = Math.round(f.cx + Math.cos(a) * f.a * dist);
        const cy = Math.round(f.cy + Math.sin(a) * f.b * dist);
        if (cx < 20 || cx > W - 20 || cy < 52 || cy > H - 8) continue;
        const p = profondeur(f, cx, cy);
        if (p <= -12 && p >= -30) {
          this.peterX = cx;
          this.peterY = cy;
          return;
        }
      }
    }
    this.peterX = Math.max(20, Math.min(W - 20, px));
    this.peterY = Math.max(52, Math.min(H - 8, py));
  }

  /** Pose un lutin en image ancré par le bas au centre (`cx`, `basY`), sans allocation. */
  private poserLutin(cible: Uint32Array, lutin: LutinEnImage, cx: number, basY: number, penche = 0): void {
    const gauche = Math.round(cx - lutin.l / 2);
    const haut = Math.round(basY - lutin.h + 1);
    const seuilPenche = Math.floor(lutin.h * 0.7);
    for (let j = 0; j < lutin.h; j++) {
      const yy = haut + j;
      if (yy < 0 || yy >= H) continue;
      const decale = j < seuilPenche ? penche : 0;
      const row = j * lutin.l;
      for (let i = 0; i < lutin.l; i++) {
        const c = lutin.px[row + i];
        if (c === 0) continue;
        const xx = gauche + i + decale;
        if (xx < 0 || xx >= W) continue;
        cible[yy * W + xx] = c;
      }
    }
  }

  /** Une ombre ovale bleutée sur la neige sous un arbre, un rocher ou Peter. */
  private peindreOmbreNeige(cible: Uint32Array, cx: number, cy: number, rx: number, ry: number): void {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(W - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(H - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) / ry;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        if (dx * dx + dy * dy <= 1) cible[y * W + x] = this.neige[4];
      }
    }
  }

  /** Le fond : neige et sapins, congère, glace et reflet de la lune, quelques fêlures. Fait une fois par étang. */
  private peindreLeFond(): void {
    const e = this.etat;
    const f = e.forme;
    const neigeEp = e.reglages.neige;
    this.placerPeter();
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
          // Le reflet de la lune : une tache longue et douce, en haut à gauche (plus large sur l'étang de la lune).
          const decX = e.etangIndex === 2 ? 0.12 : 0.38;
          const decY = e.etangIndex === 2 ? 0.22 : 0.42;
          const rx = (ux + decX) / (e.etangIndex === 2 ? 0.55 : 0.32);
          const ry = (uy + decY) / (e.etangIndex === 2 ? 0.34 : 0.16);
          const reflet = Math.max(0, 1 - Math.sqrt(rx * rx + ry * ry));
          u += reflet * reflet * (e.etangIndex === 2 ? 0.8 : 0.75);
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

    const bords = this.images?.bords;
    if (bords && (bords['sapin-petit'] || bords['sapin-grand'] || bords['sapins-duo'])) {
      this.peindreLesBordsEnImages(bords);
      if (f.ile) {
        const duo = bords['sapins-duo'];
        if (duo) {
          this.peindreOmbreNeige(this.nu, f.ile.cx + 3, f.ile.cy + 4, 13, 5);
          this.poserLutin(this.nu, duo, f.ile.cx, f.ile.cy + 6);
        } else {
          const g = bords['sapin-grand'] ?? bords['sapin-petit']!;
          const p = bords['sapin-petit'] ?? g;
          this.peindreOmbreNeige(this.nu, f.ile.cx - 4, f.ile.cy + 2, 10, 4);
          this.poserLutin(this.nu, g, f.ile.cx - 6, f.ile.cy + 4);
          this.peindreOmbreNeige(this.nu, f.ile.cx + 10, f.ile.cy + 4, 8, 3);
          this.poserLutin(this.nu, p, f.ile.cx + 8, f.ile.cy + 6);
        }
      }
    } else {
      const sapins = this.placerLesSapins();
      for (let i = 0; i < sapins.length; i++) this.peindreUnSapin(sapins[i].x, sapins[i].y, sapins[i].r);
      if (f.ile) {
        this.peindreUnSapin(f.ile.cx - 8, f.ile.cy - 2, 11);
        this.peindreUnSapin(f.ile.cx + 10, f.ile.cy + 3, 9);
      }
    }
  }

  /** Pose une variété d'arbres, de bouleaux, de buissons, de rochers et de congères sur la neige autour de l'étang. */
  private peindreLesBordsEnImages(bords: Partial<Record<NomDeBord, LutinEnImage>>): void {
    const e = this.etat;
    const f = e.forme;
    let h = melange(e.graine + e.etangIndex * 31, 5);
    const t = () => (h = pasDuHasard(h)) / 4294967296;

    const arbres: NomDeBord[] = [];
    if (bords['sapin-petit']) arbres.push('sapin-petit', 'sapin-petit');
    if (bords['sapin-grand']) arbres.push('sapin-grand', 'sapin-grand');
    if (bords['sapins-duo']) arbres.push('sapins-duo');
    if (bords['bouleau']) arbres.push('bouleau');

    const details: NomDeBord[] = [];
    if (bords['buisson']) details.push('buisson');
    if (bords['rocher']) details.push('rocher');
    if (bords['congere-ronde']) details.push('congere-ronde');
    if (bords['congere-longue']) details.push('congere-longue');

    const elements: { x: number; y: number; r: number; lutin: LutinEnImage; ombre: boolean }[] = [];
    const prochePeter = (x: number, y: number) => Math.hypot(x - this.peterX, y - this.peterY) < 28;
    const chevauche = (x: number, y: number, r: number) => elements.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + r);

    // Arbres sur la neige, bien loin de la glace et sous la bande des treize lumières.
    const cibleArbres = 38;
    for (let essai = 0; essai < 900 && elements.length < cibleArbres; essai++) {
      const x = 12 + t() * (W - 24);
      const y = 44 + t() * (H - 48);
      const nom = arbres[Math.floor(t() * arbres.length)];
      const lutin = bords[nom]!;
      if (y - lutin.h < 22) continue;
      if (profondeur(f, x, y) > -16) continue;
      if (profondeur(f, x, y - 6) > -14) continue;
      if (prochePeter(x, y)) continue;
      const r = nom === 'sapins-duo' ? 11 : nom === 'sapin-grand' ? 10 : 8;
      if (chevauche(x, y, r * 0.85)) continue;
      elements.push({ x, y, r, lutin, ombre: true });
    }

    // Petits détails de berge (congères, buissons, rochers) plus près du rivage.
    const cibleDetails = 12;
    for (let essai = 0; essai < 500 && elements.length < cibleArbres + cibleDetails && details.length > 0; essai++) {
      const x = 16 + t() * (W - 32);
      const y = 38 + t() * (H - 44);
      const nom = details[Math.floor(t() * details.length)];
      const lutin = bords[nom]!;
      if (y - lutin.h < 22) continue;
      const p = profondeur(f, x, y);
      if (p > -8 || p < -26) continue;
      if (prochePeter(x, y)) continue;
      const r = 7;
      if (chevauche(x, y, r)) continue;
      elements.push({ x, y, r, lutin, ombre: nom === 'buisson' || nom === 'rocher' });
    }

    elements.sort((a, b) => a.y - b.y);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      if (el.ombre) this.peindreOmbreNeige(this.nu, el.x + 2, el.y - 2, el.r * 0.95, 4);
      this.poserLutin(this.nu, el.lutin, el.x, el.y);
    }
  }

  /** Quelques fêlures claires dans la glace, tirées de la graine de l'étang. */
  private peindreLesFelures(): void {
    const e = this.etat;
    let h = melange(e.graine + e.etangIndex * 31, 7);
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

  /** Des sapins sur la neige, loin de la glace et sous la bande des treize lumières. */
  private placerLesSapins(): { x: number; y: number; r: number }[] {
    const e = this.etat;
    let h = melange(e.graine + e.etangIndex * 31, 5);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    const out: { x: number; y: number; r: number }[] = [];
    const cible = Math.round((26 * W) / 320);
    for (let essai = 0; essai < 700 && out.length < cible; essai++) {
      const x = t() * W;
      const y = 26 + t() * (H - 26);
      const r = 6 + t() * 8;
      if (y - r * 1.6 < 22) continue;
      if (profondeur(e.forme, x, y + r) > -r - 6) continue;
      if (profondeur(e.forme, x, y - r * 0.5) > -r - 4) continue;
      if (out.some((s) => Math.hypot(s.x - x, s.y - y) < (s.r + r) * 0.9)) continue;
      out.push({ x, y, r });
    }
    // Du haut vers le bas : ceux de devant passent devant.
    return out.sort((a, b) => a.y - b.y);
  }

  /** Un sapin vu de dessus, un peu penché : des étages de branches, la neige dessus, l'ombre sur la neige. */
  private peindreUnSapin(cx: number, cy: number, r: number): void {
    const sapin = COULEURS.sapin.map(mot);
    // L'ombre, vers le bas à droite.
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
          let c = l > 0.55 && d < 0.8 ? this.neige[1] : l > 0.2 ? sapin[2] : l > -0.3 ? sapin[1] : sapin[0];
          if (l > 0.3 && (x + y * 3) % 5 === 0) c = this.neige[2];
          this.nu[y * W + x] = c;
        }
    }
  }

  /** Un pixel opaque posé dans les bornes de l'écran. */
  private pixel(pixels: Uint32Array, x: number, y: number, c: number): void {
    if (x >= 0 && y >= 0 && x < W && y < H) pixels[y * W + x] = c;
  }

  /** Une étoile à quatre branches qui scintille sur la glace. */
  private dessinerEtoile(pixels: Uint32Array, cx: number, cy: number, phase: number, aidee: boolean): void {
    const pulse = (phase & 31) < 16;
    const rayon = aidee ? (pulse ? 7 : 5) : pulse ? 5 : 4;
    const bord = aidee ? this.etoileClair : this.etoileSombre;
    const coeur = aidee ? this.etoileBrille : this.etoileClair;
    for (let i = -rayon; i <= rayon; i++) {
      const c = Math.abs(i) <= 1 ? this.etoileBrille : Math.abs(i) <= rayon - 2 ? coeur : bord;
      this.pixel(pixels, cx + i, cy, c);
      this.pixel(pixels, cx, cy + i, c);
    }
    this.pixel(pixels, cx - 1, cy - 1, coeur);
    this.pixel(pixels, cx + 1, cy - 1, coeur);
    this.pixel(pixels, cx - 1, cy + 1, coeur);
    this.pixel(pixels, cx + 1, cy + 1, coeur);
    if (aidee) {
      this.pixel(pixels, cx - 2, cy - 2, bord);
      this.pixel(pixels, cx + 2, cy - 2, bord);
      this.pixel(pixels, cx - 2, cy + 2, bord);
      this.pixel(pixels, cx + 2, cy + 2, bord);
    }
  }

  /** Le bandeau des treize lumières en haut de l'écran : rien d'autre. */
  private dessinerBandeau(pixels: Uint32Array): void {
    const pasX = 12;
    const debutX = Math.round(W / 2 - ((ETOILES_TOTAL - 1) * pasX) / 2);
    const y = 10;
    const ramassees = this.etat.etoilesRamassees;
    for (let k = 0; k < ETOILES_TOTAL; k++) {
      const cx = debutX + k * pasX;
      if (k < ramassees) {
        this.pixel(pixels, cx, y - 2, this.etoileClair);
        this.pixel(pixels, cx, y + 2, this.etoileClair);
        this.pixel(pixels, cx - 2, y, this.etoileClair);
        this.pixel(pixels, cx + 2, y, this.etoileClair);
        this.pixel(pixels, cx - 1, y, this.etoileClair);
        this.pixel(pixels, cx + 1, y, this.etoileClair);
        this.pixel(pixels, cx, y - 1, this.etoileClair);
        this.pixel(pixels, cx, y + 1, this.etoileClair);
        this.pixel(pixels, cx, y, this.etoileBrille);
      } else {
        this.pixel(pixels, cx - 1, y, this.etoileVide);
        this.pixel(pixels, cx + 1, y, this.etoileVide);
        this.pixel(pixels, cx, y - 1, this.etoileVide);
        this.pixel(pixels, cx, y + 1, this.etoileVide);
        this.pixel(pixels, cx, y, this.glace[3]);
      }
    }
  }

  /**
   * Dessine l'image dans `pixels` (mots de 32 bits RGBA, 456 × 256).
   * `fraction` : la part du pas entamée, pour placer l'enfant entre deux pas.
   */
  dessiner(pixels: Uint32Array, fraction = 0): void {
    const e = this.etat;
    if (e.etangIndex !== this.etangDessine) this.preparerLEtang();
    else if (!lireLesTraitsNeufs(e, this.poserUnTrait)) this.relireLesTraits();
    pixels.set(this.fond);

    // Les étoiles non ramassées de l'étang courant.
    for (let i = 0; i < e.etoiles.length; i++) {
      const s = e.etoiles[i];
      if (s.ramassee || s.etang !== e.etangIndex) continue;
      this.dessinerEtoile(pixels, s.x, s.y, e.pas + s.id * 9, s.id === e.etoileAidee);
    }

    // Aide discrète : un scintillement doré à l'entrée du chenal qui mène à l'étoile aidée.
    if (e.etoileAidee >= 0 && e.etoileAidee < e.etoiles.length) {
      const cible = e.etoiles[e.etoileAidee];
      if (!cible.ramassee && cible.etang !== e.etangIndex) {
        const dir = directionVersEtang(e.etangIndex, cible.etang);
        const chenaux = e.etangs[e.etangIndex].chenaux;
        for (let i = 0; i < chenaux.length; i++) {
          const ch = chenaux[i];
          if (ch.cote !== dir) continue;
          const cx = ch.cote === 'est' ? W - 18 : ch.cote === 'ouest' ? 18 : ch.position;
          const cy = ch.cote === 'sud' ? H - 18 : ch.cote === 'nord' ? 18 : ch.position;
          this.dessinerEtoile(pixels, cx, cy, e.pas, true);
        }
      }
    }

    const p = e.enfant;
    const x = p.x + p.vx * PAS * fraction;
    const y = p.y + p.vy * PAS * fraction;

    // Peter sur la rive, qui regarde toujours l'enfant.
    const peter = this.images?.peter;
    if (peter && this.peterX >= 0) {
      const pdx = x - this.peterX;
      const pdy = y - this.peterY;
      const peterLutin = Math.abs(pdx) > Math.abs(pdy) ? (pdx >= 0 ? peter.e : peter.o) : pdy >= 0 ? peter.s : peter.n;
      this.peindreOmbreNeige(pixels, this.peterX, this.peterY - 1, 6, 2.5);
      this.poserLutin(pixels, peterLutin, this.peterX, this.peterY);
    }

    // La neige qui vole, derrière l'enfant quand elle est plus haut que lui à l'écran.
    this.dessinerLesFlocons(pixels, y, false);

    // L'ombre sous lui : elle dit où il est quand il tournoie.
    const ox = Math.round(x);
    const oy = Math.round(y);
    for (let j = -1; j <= 1; j++)
      for (let i = -4; i <= 4; i++) {
        if ((j !== 0 && Math.abs(i) > 2) || ox + i < 0 || oy + j < 0 || ox + i >= W || oy + j >= H) continue;
        const k = (oy + j) * W + ox + i;
        pixels[k] = ombre(this.fond[k]);
      }

    // L'enfant : en images (8 directions, pirouette, pouf) si disponibles, sinon dessiné par code.
    const angle = p.cap + tourDeLaPirouette(p, e.reglages);
    const saut = p.pirouette > 0 ? Math.round(Math.sin((p.pirouette / Math.max(1, e.reglages.pirouette * 50)) * Math.PI) * 2) : 0;
    const penche = p.pirouette > 0 ? 0 : Math.round(p.penche * 1.4);
    const enfantImg = this.images?.enfant;
    if (enfantImg) {
      let lutin: LutinEnImage;
      if (p.pirouette > 0) {
        const idx = ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4;
        lutin = enfantImg.pirouette[idx];
      } else if (p.dansLaNeige && p.vx * p.vx + p.vy * p.vy < 40 * 40) {
        lutin = enfantImg.pouf;
      } else {
        const dir = ((Math.round(p.cap / (Math.PI / 4)) % 8) + 8) % 8;
        lutin = enfantImg.directions[dir];
      }
      this.poserLutin(pixels, lutin, ox, oy - saut, p.pirouette > 0 || lutin === enfantImg.pouf ? 0 : penche);
    } else {
      const pose = this.poseDe(angle);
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

    this.dessinerLesFlocons(pixels, y, true);
    this.dessinerBandeau(pixels);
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
