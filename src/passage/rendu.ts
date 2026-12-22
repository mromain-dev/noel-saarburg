/**
 * L'image du passage, sans Phaser, dessinée par code dans un tampon RGBA de 320 × 256.
 *
 * Le fond bleu nuit et la neige derrière. La bande du poste en bas, qui grésille, puis la ligne de l'enfant.
 * L'éclat blanc de la cloche. Puis le rituel : une disquette 3,5 pouces est posée dans le vide, à plat ; on n'en
 * voit que la tranche. La main de l'enfant arrive, un crayon de couleur entre ses cinq doigts, le bras dans
 * une manche de laine rouge, et dessine sur l'étiquette. Puis la disquette décolle, se redresse en tournant et
 * vole jusqu'au-dessus du lecteur : on découvre le numéro et l'étoile. Elle attend, une lueur chaude autour
 * d'elle, deux flèches montrent la fente. Un appui : elle descend dans la fente, le voyant s'allume, le lecteur
 * lit (le bruit est dans src/audio/audio.ts), puis le noir. La disquette et la main sont en polygones
 * (disquette3d.ts, main.ts), l'étiquette en traits (etiquette.ts). Aucune marque nulle part.
 */
import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { CELL_W, glyphPixels } from '../gfx/glyphs';
import { IDENTITE, type Point, type Trait, ellipse, remplir, teinte, tracer } from '../vectoriel/moteur';
import { ARRIERE, AVANT, CONTOUR, COTES, type Pose, TAILLE, boiteALEcran, eclairage, projeter } from './disquette3d';
import { LIGNES_DU_PAPIER, PAPIER } from './etiquette';
import { MAIN, MANCHE, type TeinteDeLaMain } from './main';
import { type ImageDeLaChambre, MINUTAGE_DU_REGARD, type PlanDuRegard, dessinerLaChambre, partsDeCouleur } from './regard';
import {
  DUREES,
  type EtatDuPassage,
  RITUEL,
  disquettePrete,
  etatDuDessin,
  momentDeLaDisquette,
  placeDeLaMain,
  poseDeLaDisquette,
  tempsEnCours,
  texteDeLaDisquette,
  voixEcrite,
} from './passage';

type Rgb = readonly [number, number, number];

const C = {
  ciel: [8, 10, 34] as Rgb,
  sol: [22, 30, 74] as Rgb,
  neige: [238, 238, 255] as Rgb,
  neigeLoin: [120, 130, 186] as Rgb,
  neigeDoree: [255, 214, 140] as Rgb,
  bande: [10, 9, 22] as Rgb,
  bord: [44, 40, 78] as Rgb,
  or: [255, 204, 68] as Rgb,
  ombre: [7, 5, 15] as Rgb,
  invite: [170, 180, 230] as Rgb,
  // La disquette.
  corps: [46, 84, 170] as Rgb,
  corpsClair: [86, 128, 214] as Rgb,
  corpsSombre: [22, 40, 96] as Rgb,
  metal: [184, 192, 204] as Rgb,
  metalClair: [226, 230, 238] as Rgb,
  metalSombre: [112, 120, 136] as Rgb,
  trou: [14, 14, 22] as Rgb,
  papier: [242, 236, 218] as Rgb,
  // La main de l'enfant et sa manche.
  manche: [198, 46, 52] as Rgb,
  mancheSombre: [146, 28, 42] as Rgb,
  mancheClaire: [228, 84, 82] as Rgb,
  poignet: [240, 236, 244] as Rgb,
  poignetCote: [206, 204, 222] as Rgb,
  poignetSombre: [160, 156, 184] as Rgb,
  mancheBord: [104, 18, 32] as Rgb,
  peau: [246, 196, 164] as Rgb,
  peauOmbre: [214, 150, 122] as Rgb,
  peauLumiere: [255, 222, 196] as Rgb,
  ongle: [255, 236, 228] as Rgb,
  contourDeLaPeau: [140, 74, 62] as Rgb,
  contourDuStylo: [36, 28, 44] as Rgb,
  bois: [234, 202, 150] as Rgb,
  // Le lecteur.
  boitier: [174, 168, 152] as Rgb,
  boitierClair: [210, 204, 188] as Rgb,
  boitierSombre: [112, 106, 96] as Rgb,
  fente: [18, 18, 24] as Rgb,
  voyantEteint: [34, 64, 34] as Rgb,
  voyant: [110, 255, 110] as Rgb,
};

/** Le lecteur, en bas, et sa fente. */
export const LECTEUR = { x: Math.round((W - 152) / 2), y: 194, w: 152, h: 42, dessus: 12, fenteX: Math.round((W - 74) / 2), fenteY: 199, fenteW: 74 } as const;
/** La bande du poste, en bas de l'écran. */
export const BANDE = 228;
/** Le haut du texte « INSÈRE LA DISQUETTE ». */
export const HAUT_DU_TEXTE = 26;

/** La lumière que la disquette pose sur la neige : son centre à l'écran, sa force (0 à 1). */
export interface LumiereDeLaDisquette {
  x: number;
  y: number;
  force: number;
}
/** Au-delà de cette distance, en pixels, les flocons restent bleus. */
const PORTEE_DE_L_ECLAT = 105;

/** Où tombe la pointe du crayon dans l'image de la main seule (`dessinerLaMain`) : tout le bras y tient. */
export const POINTE_DU_CRAYON = { x: 290, y: 60 } as const;

interface Flocon {
  x: number;
  y: number;
  vitesse: number;
  phase: number;
  pres: boolean;
}

/** Les pixels de chaque lettre, calculés une fois : rien n'est jeté d'une image à l'autre. */
const GLYPHES = new Map<string, [number, number][]>();
function lettre(ch: string): [number, number][] {
  let g = GLYPHES.get(ch);
  if (!g) GLYPHES.set(ch, (g = glyphPixels(ch)));
  return g;
}

export class RenduDuPassage {
  private readonly flocons: Flocon[];
  /** Le dégradé du fond, une couleur par ligne, calculé une fois. */
  private readonly fond: Uint32Array;
  private px!: Uint8ClampedArray | Uint8Array;
  /**
   * Le regard sur la chambre (src/passage/regard.ts) : son image, à la bonne heure, et ce qui revient.
   * Sans lui, le temps du regard reste noir.
   */
  regard: { image: ImageDeLaChambre; plan: PlanDuRegard } | null = null;
  /** La part de couleur de chaque chose, gardée d'une image à l'autre. */
  private parts?: Float32Array;

  constructor() {
    const hasard = generateur(25121986);
    this.flocons = Array.from({ length: 90 }, () => ({
      x: hasard() * W,
      y: hasard() * H,
      vitesse: 8 + hasard() * 16,
      phase: hasard() * 6.28,
      pres: hasard() < 0.25,
    }));
    this.fond = new Uint32Array(H);
    for (let y = 0; y < H; y++) {
      const k = y / (H - 1);
      const r = Math.round(C.ciel[0] + (C.sol[0] - C.ciel[0]) * k);
      const g = Math.round(C.ciel[1] + (C.sol[1] - C.ciel[1]) * k);
      const b = Math.round(C.ciel[2] + (C.sol[2] - C.ciel[2]) * k);
      this.fond[y] = (r << 16) | (g << 8) | b;
    }
  }

  private poser(x: number, y: number, c: Rgb): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    this.px[o] = c[0];
    this.px[o + 1] = c[1];
    this.px[o + 2] = c[2];
    this.px[o + 3] = 255;
  }

  private rect(x: number, y: number, w: number, h: number, c: Rgb, basMax = H): void {
    const y1 = Math.min(y + h, basMax);
    for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) this.poser(i, j, c);
  }

  /** Une ligne de texte de la police du jeu ; `echelle` 1 ou 2 ; une ombre d'un pixel ; `part` : la part des pixels montrés (tramage). */
  private texte(s: string, x: number, y: number, c: Rgb, echelle = 1, part = 1, ombre = true): void {
    const lettres = [...s];
    for (const passe of ombre ? [1, 0] : [0]) {
      const couleur = passe ? C.ombre : c;
      lettres.forEach((ch, i) => {
        for (const [gx, gy] of lettre(ch)) {
          for (let dy = 0; dy < echelle; dy++)
            for (let dx = 0; dx < echelle; dx++) {
              const px = x + (i * CELL_W + gx) * echelle + dx + passe;
              const py = y + gy * echelle + dy + passe;
              if (part >= 1 || ((px * 7 + py * 13) % 16) / 16 < part) this.poser(px, py, couleur);
            }
        }
      });
    }
  }

  /** `eclat` : la lumière de la disquette, qui dore les flocons autour d'elle ; `null` : la nuit seule. */
  private leFond(t: number, eclat: LumiereDeLaDisquette | null): void {
    const px = this.px;
    for (let y = 0; y < H; y++) {
      const c = this.fond[y];
      const r = c >> 16;
      const g = (c >> 8) & 255;
      const b = c & 255;
      for (let o = y * W * 4, fin = o + W * 4; o < fin; o += 4) {
        px[o] = r;
        px[o + 1] = g;
        px[o + 2] = b;
        px[o + 3] = 255;
      }
    }
    for (const f of this.flocons) {
      const x = Math.floor((f.x + Math.sin(t * 0.8 + f.phase) * 5 + W) % W);
      const y = Math.floor((f.y + t * f.vitesse * (f.pres ? 1.6 : 1)) % H);
      let c = f.pres ? C.neige : C.neigeLoin;
      if (eclat) {
        const k = eclat.force * Math.max(0, 1 - Math.hypot(x - eclat.x, y - eclat.y) / PORTEE_DE_L_ECLAT) ** 1.5;
        if (k > 0.01) c = [c[0] + (C.neigeDoree[0] - c[0]) * k, c[1] + (C.neigeDoree[1] - c[1]) * k, c[2] + (C.neigeDoree[2] - c[2]) * k];
      }
      this.poser(x, y, c);
      if (f.pres) {
        this.poser(x + 1, y, c);
        this.poser(x, y + 1, c);
        this.poser(x + 1, y + 1, c);
      }
    }
  }

  /** La bande du poste : elle grésille, puis la ligne de l'enfant s'écrit, lettre à lettre, au milieu. */
  private laBande(e: EtatDuPassage): void {
    this.rect(0, BANDE, W, 1, C.bord);
    this.rect(0, BANDE + 1, W, H - BANDE - 1, C.bande);
    const t = tempsEnCours(e);
    if (t.nom === 'gresille' || (t.nom === 'voix' && e.pas < 12)) {
      // Des points qui crépitent : le poste cherche la voix. Un calcul sur la place et le pas, sans hasard.
      for (let y = BANDE + 3; y < H - 2; y++)
        for (let x = 0; x < W; x++) {
          const h = (x * 374761393 + y * 668265263 + e.total * 2147483647) >>> 0;
          if ((h ^ (h >>> 13)) % 23 === 0) this.poser(x, y, C.neigeLoin);
        }
    }
    const voix = e.plan.voix ?? '';
    if (voix) {
      const x = Math.round((W - [...voix].length * CELL_W) / 2);
      this.texte(voixEcrite(e).toUpperCase(), x, BANDE + 6, C.neige, 1, 1, false);
    }
  }

  /**
   * La disquette, en polygones : une boîte plate au coin coupé, posée dans l'espace (disquette3d.ts), en perspective,
   * chaque face éclairée selon son angle, comme dans les démos de l'Amiga. Sur sa face avant, le volet de métal,
   * l'étiquette et ce que l'enfant y a déjà tracé (`traits`, dans le repère de la face) ; sur l'arrière, le moyeu.
   * Rien n'est dessiné sous la ligne `basMax` (la fente du lecteur).
   */
  private laDisquette(pose: Pose, basMax: number, traits: readonly Trait[]): void {
    const poser = (px: number, py: number, c: Rgb) => {
      if (py < basMax) this.poser(px, py, c);
    };
    const ombrer = (c: Rgb, l: number): Rgb => [c[0] * l, c[1] * l, c[2] * l];
    const rect = (rx: number, ry: number, rw: number, rh: number): Point[] => [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]];
    const { w, h, t: T } = TAILLE;
    // La tranche : les côtés qui regardent la caméra.
    for (const cote of COTES) {
      const { vue, lumiere } = eclairage(pose, cote);
      if (!vue) continue;
      const pts = [projeter(pose, cote.de[0], cote.de[1], 0), projeter(pose, cote.a[0], cote.a[1], 0), projeter(pose, cote.a[0], cote.a[1], T), projeter(pose, cote.de[0], cote.de[1], T)];
      remplir(pts, poser, ombrer(C.corps, lumiere * 0.85));
    }
    // L'arrière : le corps, le volet, le moyeu de métal au milieu.
    const arriere = eclairage(pose, ARRIERE);
    if (arriere.vue) {
      const face = (pts: readonly Point[], c: Rgb) => remplir(pts.map(([px, py]) => projeter(pose, px, py, T)), poser, ombrer(c, arriere.lumiere));
      face(CONTOUR, C.corps);
      face(rect(14, 1, 26, 20), C.metal);
      face(ellipse(w / 2, 38, 8, 8, 12), C.metal);
      face(rect(w / 2 - 2, 36, 4, 4), C.trou);
    }
    const avant = eclairage(pose, AVANT);
    if (!avant.vue) return;
    const l = avant.lumiere;
    const face = (pts: readonly Point[], c: Rgb) => remplir(pts.map(([px, py]) => projeter(pose, px, py)), poser, ombrer(c, l));
    // Le corps, ses bords clairs en haut et à gauche, sombres en bas.
    face(CONTOUR, C.corpsSombre);
    face([[0.6, 0.6], [w - 5.2, 0.6], [w - 0.6, 5.2], [w - 0.6, h - 1], [0.6, h - 1]], C.corpsClair);
    face([[1.4, 1.4], [w - 5.5, 1.4], [w - 1.4, 5.5], [w - 1.4, h - 1.4], [1.4, h - 1.4]], C.corps);
    // Le creux du volet, le volet de métal, ses reflets, sa fenêtre.
    face(rect(10, 1, 34, 20), C.corpsSombre);
    face(rect(14, 1, 26, 20), C.metal);
    face(rect(14, 1, 26, 1.2), C.metalClair);
    face(rect(14, 19.8, 26, 1.2), C.metalSombre);
    face(rect(28, 4, 7, 13), C.trou);
    // Le trou de protection et le petit carré, en bas.
    face(rect(w - 7, h - 8, 4, 4), C.trou);
    face(rect(3, h - 8, 4, 4), C.corpsSombre);
    // L'étiquette : le papier, ses lignes, puis ce que l'enfant y a tracé.
    face(rect(PAPIER.x, PAPIER.y, PAPIER.w, PAPIER.h), C.papier);
    const projeterLesTraits = (ts: readonly Trait[]): Trait[] => ts.map((tr) => ({ ...tr, points: tr.points.map(([px, py]) => projeter(pose, px, py)) }));
    const teindreHex = (hex: string) => ombrer(teinte(hex), l);
    tracer(projeterLesTraits(LIGNES_DU_PAPIER), 1, IDENTITE, poser, 1, teindreHex);
    if (traits.length) tracer(projeterLesTraits(traits), 1, IDENTITE, poser, 0.9, teindreHex);
  }

  /**
   * Un morceau de manche, de `a` à `b`, large de `largeur` : de la laine rouge à côtes, une lumière en haut,
   * une ombre en bas, un bord sombre. `rond` : arrondi au bout `a` (le coude).
   */
  private unMembre(a: Point, b: Point, largeur: number, rond: boolean): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    const ax = dx / l;
    const ay = dy / l;
    // La normale qui monte (y vers le bas : on prend celle dont y est négatif).
    let nx = -ay;
    let ny = ax;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const r = largeur / 2;
    const pts: Point[] = rond
      ? [...Array.from({ length: 9 }, (_, i) => {
          const t = Math.atan2(ny, nx) + (Math.PI * i) / 8;
          return [a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r] as Point;
        }), [b[0] - nx * r, b[1] - ny * r], [b[0] + nx * r, b[1] + ny * r]]
      : [[a[0] + nx * r, a[1] + ny * r], [b[0] + nx * r, b[1] + ny * r], [b[0] - nx * r, b[1] - ny * r], [a[0] - nx * r, a[1] - ny * r]];
    remplir(pts, (x, y) => {
      const u = (x + 0.5 - a[0]) * nx + (y + 0.5 - a[1]) * ny;
      const v = (x + 0.5 - a[0]) * ax + (y + 0.5 - a[1]) * ay;
      let c = C.manche;
      if (Math.abs(u) > r - 1.2 || (rond && v < 0 && Math.hypot(x + 0.5 - a[0], y + 0.5 - a[1]) > r - 1.2)) c = C.mancheBord;
      else if (u > r - 4) c = C.mancheClaire;
      else if (u < -r + 5) c = C.mancheSombre;
      else if (Math.floor(u + 64) % 3 === 0) c = C.mancheSombre;
      else if (Math.floor(u + 64) % 3 === 1 && Math.floor(v / 2) % 3 === 0) c = C.mancheClaire;
      this.poser(x, y, c);
    }, C.manche);
  }

  /** Le bord tricoté du poignet : blanc, à côtes grises, un peu plus large que la manche. */
  private lePoignet(a: Point, b: Point, largeur: number): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    const nx = dy / l;
    const ny = -dx / l;
    const r = largeur / 2;
    const pts: Point[] = [[a[0] + nx * r, a[1] + ny * r], [b[0] + nx * r, b[1] + ny * r], [b[0] - nx * r, b[1] - ny * r], [a[0] - nx * r, a[1] - ny * r]];
    remplir(pts, (x, y) => {
      const u = (x + 0.5 - a[0]) * nx + (y + 0.5 - a[1]) * ny;
      const v = ((x + 0.5 - a[0]) * dx + (y + 0.5 - a[1]) * dy) / l;
      let c = Math.floor(u + 64) % 2 === 0 ? C.poignet : C.poignetCote;
      if (Math.abs(u) > r - 1.2 || v < 0.8 || v > l - 0.8) c = C.poignetSombre;
      this.poser(x, y, c);
    }, C.poignet);
  }

  /**
   * Le bras et la main de l'enfant, la pointe du crayon en (ox, oy) : la manche du coude au poignet, puis la main
   * en polygones (main.ts), chaque morceau cerné d'un trait sombre qui sépare les doigts. `couleur` : celle du
   * crayon, la couleur du trait qu'il dessine.
   */
  private laMain(ox: number, oy: number, couleur: string): void {
    const ici = (p: Point): Point => [p[0] + ox, p[1] + oy];
    const poignet = ici(MANCHE.poignet);
    const coude = ici(MANCHE.coude);
    const epaule = ici(MANCHE.epaule);
    this.unMembre(coude, epaule, MANCHE.bras, true);
    this.unMembre(poignet, coude, MANCHE.avantBras, false);
    const stylo = teinte(couleur);
    const teintes: Record<TeinteDeLaMain, Rgb> = {
      peau: C.peau,
      peauOmbre: C.peauOmbre,
      peauLumiere: C.peauLumiere,
      ongle: C.ongle,
      stylo,
      styloOmbre: [stylo[0] * 0.65, stylo[1] * 0.65, stylo[2] * 0.65],
      bois: C.bois,
      mine: [stylo[0] * 0.8, stylo[1] * 0.8, stylo[2] * 0.8],
    };
    const poser = (x: number, y: number, c: Rgb) => this.poser(x, y, c);
    MAIN.forEach((m, i) => {
      const pts = m.points.map(ici);
      if (m.contour) {
        const trait = m.teinte === 'stylo' || m.teinte === 'bois' ? C.contourDuStylo : C.contourDeLaPeau;
        for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) remplir(pts.map(([x, y]) => [x + ddx, y + ddy] as Point), poser, trait);
      }
      remplir(pts, poser, teintes[m.teinte]);
      // Le bord tricoté vient juste après le dos de la main : il en couvre le poignet.
      if (i === 3) {
        const dir = [MANCHE.coude[0] - MANCHE.poignet[0], MANCHE.coude[1] - MANCHE.poignet[1]];
        const n = Math.hypot(dir[0], dir[1]);
        this.lePoignet(poignet, [poignet[0] + (dir[0] / n) * MANCHE.bord, poignet[1] + (dir[1] / n) * MANCHE.bord], MANCHE.avantBras + 2);
      }
    });
  }

  /** Le lecteur de disquettes, vu un peu d'en haut : la fente sur le dessus, le voyant et le bouton devant. */
  private leLecteur(voyant: boolean, appel: number): void {
    const L = LECTEUR;
    // Le dessus, plus clair, un peu plus étroit (la perspective) ; la fente au milieu.
    for (let j = 0; j < L.dessus; j++) {
      const retrait = Math.round((L.dessus - j) / 3);
      this.rect(L.x + retrait, L.y + j, L.w - 2 * retrait, 1, j === 0 ? C.metalClair : C.boitierClair);
    }
    this.rect(L.fenteX - 1, L.fenteY - 1, L.fenteW + 2, 5, C.boitierSombre);
    this.rect(L.fenteX, L.fenteY, L.fenteW, 3, C.fente);
    // Le devant.
    const y = L.y + L.dessus;
    const h = L.h - L.dessus;
    this.rect(L.x, y, L.w, h, C.boitier);
    this.rect(L.x, y, L.w, 1, C.metalClair);
    this.rect(L.x, y + h - 1, L.w, 1, C.boitierSombre);
    this.rect(L.x + L.w - 1, y, 1, h, C.boitierSombre);
    for (let k = 0; k < 4; k++) this.rect(L.x + 40 + k * 4, y + 6, 2, h - 12, C.boitierSombre);
    // Le bouton pour éjecter, et le voyant.
    this.rect(L.x + L.w - 26, y + 18, 12, 5, C.boitierSombre);
    this.rect(L.x + L.w - 25, y + 18, 10, 4, C.boitierClair);
    this.rect(L.x + 10, y + 19, 7, 3, voyant ? C.voyant : C.voyantEteint);
    // Deux flèches d'or qui montrent la fente, et qui respirent.
    if (appel > 0) {
      const dy = Math.round(Math.sin(appel * 4) * 1.5);
      for (const cx of [L.fenteX - 22, L.fenteX + L.fenteW + 10]) this.texte('▼', cx, L.y - 24 + dy, C.or, 2, Math.min(1, appel * 2));
    }
  }

  /** Une lueur chaude autour de la disquette : elle donne envie d'appuyer (un effet calculé, sans limite de couleurs). */
  private laLueur(boite: { x0: number; y0: number; x1: number; y1: number }, force: number): void {
    if (force <= 0) return;
    const px = this.px;
    const R = 26;
    const cx0 = Math.round(boite.x0);
    const cx1 = Math.round(boite.x1);
    const cy0 = Math.round(boite.y0);
    const cy1 = Math.round(boite.y1);
    for (let j = Math.max(0, cy0 - R); j < Math.min(H, cy1 + R); j++) {
      const dy = j < cy0 ? cy0 - j : j > cy1 ? j - cy1 : 0;
      for (let i = Math.max(0, cx0 - R); i < Math.min(W, cx1 + R); i++) {
        const dx = i < cx0 ? cx0 - i : i > cx1 ? i - cx1 : 0;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= R) continue;
        const k = (1 - d / R) ** 2 * force;
        const o = (j * W + i) * 4;
        px[o] = Math.min(255, px[o] + 70 * k);
        px[o + 1] = Math.min(255, px[o + 1] + 48 * k);
        px[o + 2] = Math.min(255, px[o + 2] + 14 * k);
      }
    }
  }

  /** Mêle tout l'écran au blanc (k = 1 : tout blanc) ou au noir (k = -1 : tout noir). */
  private meler(k: number): void {
    if (k === 0) return;
    const px = this.px;
    if (k > 0) {
      for (let o = 0; o < px.length; o += 4) {
        px[o] += (255 - px[o]) * k;
        px[o + 1] += (255 - px[o + 1]) * k;
        px[o + 2] += (255 - px[o + 2]) * k;
      }
    } else {
      const garde = 1 + k;
      for (let o = 0; o < px.length; o += 4) {
        px[o] *= garde;
        px[o + 1] *= garde;
        px[o + 2] *= garde;
      }
    }
  }

  /** La main et le bras seuls, sur du vide, la pointe du crayon en `POINTE_DU_CRAYON` : l'image se pose devant celle de la puce. */
  dessinerLaMain(rgba: Uint8ClampedArray | Uint8Array, couleur: string): void {
    this.px = rgba;
    rgba.fill(0);
    this.laMain(POINTE_DU_CRAYON.x, POINTE_DU_CRAYON.y, couleur);
  }

  /**
   * Dessine le passage dans `rgba` (456 × 256 × 4). `invite` : la petite ligne sous le lecteur.
   * `eclat` : la puce graphique dessine la disquette (src/gpu/passage/) ; il ne reste ici que ce qui est derrière elle,
   * et les flocons que sa lumière touche. La main se pose à part, devant (`dessinerLaMain`).
   */
  dessiner(e: EtatDuPassage, rgba: Uint8ClampedArray | Uint8Array, invite: string, eclat: LumiereDeLaDisquette | null = null): void {
    this.px = rgba;
    const t = tempsEnCours(e);
    const secondes = e.total / 50;
    // Un passage sans disquette : la nuit et la neige, puis le noir.
    const avecDisquette = e.plan.disquette !== null;
    this.leFond(secondes, eclat);
    if (!avecDisquette) {
      const regard = this.regard;
      const apresLeRegard = regard !== null && e.plan.temps.some((x) => x.nom === 'regard') && (t.nom === 'noir' || e.fini);
      if (regard && (t.nom === 'regard' || apresLeRegard)) {
        // La chambre sort du noir ; ce qui revient reprend ses couleurs ; puis elle rentre dans le noir, toute revenue.
        const pas = t.nom === 'regard' ? e.pas : Infinity;
        this.parts = partsDeCouleur(regard.plan, pas, this.parts);
        const lumiere = e.fini ? 0 : t.nom === 'regard' ? Math.min(1, e.pas / MINUTAGE_DU_REGARD.apparition) : 1 - Math.min(1, e.pas / DUREES.noir);
        dessinerLaChambre(this.px, regard.image, this.parts, lumiere);
        return;
      }
      if (t.nom === 'cloche') this.meler(Math.max(0, 1 - e.pas / DUREES.cloche) ** 2 * 0.9);
      else if (t.nom === 'noir') this.meler(-Math.min(1, e.pas / DUREES.noir));
      else if (t.nom === 'regard') this.meler(-1);
      if (e.fini) this.meler(-1);
      return;
    }
    if (t.nom === 'gresille' || t.nom === 'voix') {
      this.laBande(e);
      return;
    }
    if (t.nom === 'cloche') {
      // La bande s'efface sous l'éclat de la cloche, qui retombe doucement sur la nuit.
      if (e.pas < DUREES.cloche / 2) this.laBande(e);
      this.meler(Math.max(0, 1 - e.pas / DUREES.cloche) ** 1.5 * 0.95);
      return;
    }
    // Le rituel de la disquette.
    const numero = e.plan.disquette ?? 2;
    const md = momentDeLaDisquette(e);
    const pose = poseDeLaDisquette(e);
    const prete = disquettePrete(e);
    const appel = prete ? (e.pas - RITUEL.pret) / 50 : 0;
    // Le texte s'écrit en tramage pendant que la disquette vole vers le lecteur.
    const part = md === 'posee' ? 0 : md === 'vol' ? (e.pas - RITUEL.envol) / (RITUEL.auLecteur - RITUEL.envol) : 1;
    const texte = texteDeLaDisquette(numero);
    if (part > 0) this.texte(texte, Math.round((W - texte.length * CELL_W * 2) / 2), HAUT_DU_TEXTE, C.or, 2, part);
    const voyant = t.nom === 'insere' && e.pas >= 20 && Math.floor(e.pas / 5) % 3 !== 0;
    this.leLecteur(voyant || t.nom === 'noir', appel);
    if (!eclat) {
      if (prete) this.laLueur(boiteALEcran(pose), 0.55 + 0.25 * Math.sin(appel * 3.2));
      this.laDisquette(pose, md === 'insere' ? LECTEUR.fenteY + 2 : H, etatDuDessin(e).traits);
      const main = placeDeLaMain(e);
      if (main) this.laMain(main.x, main.y, main.couleur);
    }
    // L'invite, sous le lecteur, qui clignote doucement.
    if (prete && Math.floor(appel * 1.6) % 2 === 0) this.texte(invite, Math.round((W - [...invite].length * CELL_W) / 2), LECTEUR.y + LECTEUR.h + 6, C.invite);
    if (t.nom === 'noir') this.meler(-Math.min(1, e.pas / DUREES.noir));
    if (e.fini) this.meler(-1);
  }
}
