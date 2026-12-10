/**
 * L'image du passage, sans Phaser, dessinée par code dans un tampon RGBA de 320 × 256.
 *
 * Le fond bleu nuit et la neige derrière. La bande du poste en bas, qui grésille, puis la ligne de l'enfant.
 * L'éclat blanc de la cloche. Puis le rituel : une petite main, la manche en laine rouge, tend une disquette
 * 3,5 pouces, en polygones : elle se tourne vers nous, puis l'enfant trace sur l'étiquette le numéro au crayon
 * et une étoile qu'il colorie, en vectoriel. En bas, le lecteur attend,
 * sa fente ouverte. Une seconde passée, une lueur chaude entoure la disquette et deux flèches montrent la fente.
 * Un appui : la main lâche et se ferme, pouce levé ; la disquette descend dans la fente, le voyant s'allume,
 * le lecteur lit (le bruit est dans src/audio/audio.ts), puis le noir.
 * Aucune marque nulle part.
 */
import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { CELL_W, glyphPixels } from '../gfx/glyphs';
import { IDENTITE, type Point, type Trait, remplir, teinte, tracer } from '../vectoriel/moteur';
import { LIGNES_DU_PAPIER, PAPIER, couperLesTraits, traitsDeLEtiquette } from './etiquette';
import { DUREES, type EtatDuPassage, angleDeLaDisquette, disquettePrete, partDuTrace, poseDeLaMain, tempsEnCours, texteDeLaDisquette, voixEcrite } from './passage';

type Rgb = readonly [number, number, number];

const C = {
  ciel: [8, 10, 34] as Rgb,
  sol: [22, 30, 74] as Rgb,
  neige: [238, 238, 255] as Rgb,
  neigeLoin: [120, 130, 186] as Rgb,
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
  peau: [246, 196, 164] as Rgb,
  peauSombre: [214, 152, 124] as Rgb,
  // Le lecteur.
  boitier: [174, 168, 152] as Rgb,
  boitierClair: [210, 204, 188] as Rgb,
  boitierSombre: [112, 106, 96] as Rgb,
  fente: [18, 18, 24] as Rgb,
  voyantEteint: [34, 64, 34] as Rgb,
  voyant: [110, 255, 110] as Rgb,
};

/** La place de la disquette quand la main la tend (coin haut gauche), et sa taille. */
export const DISQUETTE = { x: 132, y: 74, w: 58, h: 62 } as const;
/** Le lecteur, en bas, et sa fente. */
export const LECTEUR = { x: 84, y: 194, w: 152, h: 42, dessus: 12, fenteX: 124, fenteY: 199, fenteW: 74 } as const;
/** La bande du poste, en bas de l'écran. */
export const BANDE = 228;
/** Le haut du texte « INSÈRE LA DISQUETTE ». */
export const HAUT_DU_TEXTE = 26;

interface Flocon {
  x: number;
  y: number;
  vitesse: number;
  phase: number;
  pres: boolean;
}

const lisse = (k: number) => k * k * (3 - 2 * k);

/** Les teintes de la main de l'enfant : le contour, la peau, sa lumière, son ombre, l'ongle. */
const TEINTES_DE_LA_MAIN: Record<string, Rgb | undefined> = {
  o: [150, 84, 70],
  p: [246, 196, 164],
  l: [255, 226, 202],
  s: [214, 150, 122],
  n: [255, 238, 232],
};

/** Le dos de la main qui serre le bord de la disquette : les doigts filent derrière elle (colonnes 11 à 13). */
const DOS_DE_LA_MAIN = [
  '....ooooo.....',
  '..oolllppoooo.',
  '.ollllpppppppo',
  'olllppppppsppo',
  'ollpppppppsppo',
  'olpppppppppppo',
  'olppppppppsppo',
  'oppppppppppppo',
  'opppppppppsppo',
  'osppppppppppso',
  'osppppppppppso',
  '.ospppppppppso',
  '.ossppppppsso.',
  '..ossssssssoo.',
  '...ooooooooo..',
];

/** Le pouce, devant la disquette, qui la tient ; l'ongle au bout. */
const POUCE = [
  '.oooooooo..',
  'ollllpppoo.',
  'olppppppnno',
  'ospppppnnno',
  '.osssssssoo',
  '..ooooooo..',
];

/** Lâchée, la main se ferme en un petit poing, le pouce dressé : « c'est bon ». */
const POING = [
  '........ooo...',
  '.......olnso..',
  '.......olpso..',
  '.......olpso..',
  '.......olpso..',
  '..ooooooolpoo.',
  '.olllppppppppo',
  'ollpppppppsppo',
  'olppsppppppppo',
  'opppppppppsppo',
  'oppssppppppppo',
  'osppppppppsppo',
  'osppssppppppso',
  '.ospppppppppso',
  '.ossssssssssoo',
  '..oooooooooo..',
];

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

  private leFond(t: number): void {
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
      if (f.pres) {
        this.poser(x, y, C.neige);
        this.poser(x + 1, y, C.neige);
        this.poser(x, y + 1, C.neige);
        this.poser(x + 1, y + 1, C.neige);
      } else this.poser(x, y, C.neigeLoin);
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
   * La disquette, en polygones : une boîte plate de 58 × 62 × 3, tournée autour de son bord gauche (là où la main
   * la tient), en perspective, éclairée selon l'angle, comme dans les démos de l'Amiga. Puis l'étiquette, où l'enfant
   * trace le numéro et l'étoile (src/passage/etiquette.ts). (x, y) : le coin haut gauche quand elle est de face ;
   * `angle` en degrés (0 : de face) ; `trace` : la part déjà dessinée (0 à 1) ; rien sous la ligne `basMax`.
   */
  private laDisquette(x: number, y: number, numero: number, basMax: number, angle: number, trace: number): void {
    const a = (angle * Math.PI) / 180;
    const co = Math.cos(a);
    const si = Math.sin(a);
    const F = 240;
    const mi = DISQUETTE.h / 2;
    /** Un point de la disquette (px, py sur la face, pz dans l'épaisseur) vers l'écran. */
    const projeter = (px: number, py: number, pz = 0): Point => {
      const X = px * co - pz * si;
      const Z = px * si + pz * co;
      const k = F / (F + Z);
      return [x + X * k, y + mi + (py - mi) * k];
    };
    const poser = (px: number, py: number, c: Rgb) => {
      if (py < basMax) this.poser(px, py, c);
    };
    // La lumière vient de face : la face s'assombrit en tournant ; la tranche est dans l'ombre.
    const lumiere = 0.55 + 0.45 * Math.max(0, co);
    const teindre = (c: Rgb): Rgb => [c[0] * lumiere, c[1] * lumiere, c[2] * lumiere];
    const face = (pts: readonly Point[], c: Rgb) => remplir(pts.map(([px, py]) => projeter(px, py)), poser, teindre(c));
    const rect = (rx: number, ry: number, rw: number, rh: number): Point[] => [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]];
    const { w, h } = DISQUETTE;
    const T = 3;
    // La tranche gauche, vue quand la disquette tourne (la normale regarde vers nous).
    if (si > 0.02) remplir([projeter(0, 0, 0), projeter(0, 0, T), projeter(0, h, T), projeter(0, h, 0)], poser, C.corpsSombre);
    if (si < -0.02) remplir([projeter(w, 5, 0), projeter(w, 5, T), projeter(w, h, T), projeter(w, h, 0)], poser, C.corpsSombre);
    // Le corps, le coin haut droit coupé en biais, ses bords clairs en haut et à gauche, sombres en bas.
    const corps: Point[] = [[0, 0], [w - 5, 0], [w, 5], [w, h], [0, h]];
    face(corps, C.corpsSombre);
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
    // L'étiquette : le papier, ses lignes, puis ce que l'enfant y trace au crayon.
    face(rect(PAPIER.x, PAPIER.y, PAPIER.w, PAPIER.h), C.papier);
    const projeterLesTraits = (traits: readonly Trait[]): Trait[] => traits.map((t) => ({ ...t, points: t.points.map(([px, py]) => projeter(px, py)) }));
    const teindreHex = (hex: string) => teindre(teinte(hex));
    tracer(projeterLesTraits(LIGNES_DU_PAPIER), 1, IDENTITE, poser, 1, teindreHex);
    if (trace > 0) tracer(projeterLesTraits(couperLesTraits(this.traitsDe(numero), trace)), 1, IDENTITE, poser, 0.9, teindreHex);
  }

  /** Ce que l'enfant trace pour chaque numéro, gardé : rien n'est refait d'une image à l'autre. */
  private readonly etiquettes = new Map<number, Trait[]>();
  private traitsDe(numero: number): Trait[] {
    let t = this.etiquettes.get(numero);
    if (!t) this.etiquettes.set(numero, (t = traitsDeLEtiquette(numero)));
    return t;
  }

  /** Pose un motif de pixels (une lettre par couleur, « . » : rien) ; rien sous la ligne `basMax`. */
  private motif(lignes: readonly string[], x: number, y: number, basMax = H): void {
    for (let j = 0; j < lignes.length; j++) {
      if (y + j >= basMax) break;
      const l = lignes[j];
      for (let i = 0; i < l.length; i++) {
        const c = TEINTES_DE_LA_MAIN[l[i]];
        if (c) this.poser(x + i, y + j, c);
      }
    }
  }

  /**
   * La manche et la main de l'enfant, qui tient la disquette par son bord gauche : le dos de la main derrière
   * la disquette (`devant` faux), le pouce devant elle (`devant` vrai). `pouceLeve` : la main a lâché ; elle se
   * ferme en un petit poing, le pouce dressé.
   */
  private laMain(bordX: number, milieuY: number, pouceLeve: boolean, devant: boolean): void {
    const y0 = milieuY - 9;
    if (!devant) {
      // La manche en laine : des côtes, une lumière en haut, une ombre en bas, un bord qui ondule un peu.
      const finDeManche = bordX - 17;
      for (let x = 0; x < finDeManche; x++) {
        const haut = y0 - 1 + Math.round(Math.sin(x * 0.05) * 1.5);
        for (let y = haut; y < haut + 20; y++) {
          const k = y - haut;
          let c = C.manche;
          if (k === 0 || k === 19) c = C.mancheSombre;
          else if (k === 1 || k === 2) c = C.mancheClaire;
          else if (k >= 16) c = C.mancheSombre;
          else if (x % 4 === 0) c = C.mancheSombre;
          else if (x % 4 === 2 && (k + (x >> 2)) % 3 === 0) c = C.mancheClaire;
          this.poser(x, y, c);
        }
      }
      // Le poignet tricoté, blanc, à côtes grises, un peu plus gros que la manche.
      for (let x = 0; x < 7; x++)
        for (let y = -1; y < 19; y++) {
          const bord = y === -1 || y === 18 || x === 6;
          this.poser(finDeManche + x, y0 + y, bord ? C.poignetSombre : x % 2 === 1 ? C.poignetCote : C.poignet);
        }
      this.motif(pouceLeve ? POING : DOS_DE_LA_MAIN, bordX - 11, pouceLeve ? y0 - 5 : y0);
      return;
    }
    if (!pouceLeve) this.motif(POUCE, bordX - 4, y0 + 5);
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
  private laLueur(x: number, y: number, force: number): void {
    if (force <= 0) return;
    const px = this.px;
    const R = 26;
    const cx0 = x;
    const cx1 = x + DISQUETTE.w;
    const cy0 = y;
    const cy1 = y + DISQUETTE.h;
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

  /** Dessine le passage dans `rgba` (320 × 256 × 4). `invite` : la petite ligne sous le lecteur. */
  dessiner(e: EtatDuPassage, rgba: Uint8ClampedArray | Uint8Array, invite: string): void {
    this.px = rgba;
    const t = tempsEnCours(e);
    const secondes = e.total / 50;
    // Un passage sans disquette : la nuit et la neige, puis le noir.
    const avecDisquette = e.plan.disquette !== null;
    this.leFond(secondes);
    if (!avecDisquette) {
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
    const pose = poseDeLaMain(e);
    const enAttente = t.nom === 'disquette';
    const arrivee = enAttente ? lisse(Math.min(1, e.pas / DUREES.arrivee)) : 1;
    // La main glisse depuis la gauche ; puis elle tend la disquette, qui respire d'un pixel.
    const decale = Math.round((1 - arrivee) * -170);
    const respire = 0;
    let dx = DISQUETTE.x + decale;
    let dy = DISQUETTE.y + respire;
    // Lâchée, elle descend dans la fente : d'abord droit au-dessus, puis dedans, de plus en plus vite.
    let mainX = dx;
    if (t.nom === 'insere' || t.nom === 'noir' || e.fini) {
      const k = t.nom === 'insere' && !e.fini ? Math.min(1, e.pas / 24) : 1;
      const cible = LECTEUR.fenteX + Math.round((LECTEUR.fenteW - DISQUETTE.w) / 2);
      dx = Math.round(DISQUETTE.x + (cible - DISQUETTE.x) * lisse(Math.min(1, k * 3)));
      dy = Math.round(DISQUETTE.y + (LECTEUR.fenteY + 2 - DISQUETTE.y) * k * k);
      mainX = DISQUETTE.x - Math.round(lisse(Math.min(1, (t.nom === 'insere' ? e.pas : 99) / 30)) * 60);
    }
    const prete = disquettePrete(e);
    const appel = prete ? (e.pas - DUREES.garde) / 50 : 0;
    // Le texte s'écrit en tramage pendant que la main arrive.
    const part = enAttente ? Math.min(1, e.pas / DUREES.arrivee) : 1;
    this.texte(texteDeLaDisquette(numero), Math.round((W - texteDeLaDisquette(numero).length * CELL_W * 2) / 2), HAUT_DU_TEXTE, C.or, 2, part);
    const voyant = t.nom === 'insere' && e.pas >= 20 && Math.floor(e.pas / 5) % 3 !== 0;
    this.leLecteur(voyant || t.nom === 'noir', appel);
    if (prete) this.laLueur(dx, dy, 0.55 + 0.25 * Math.sin(appel * 3.2));
    const milieu = DISQUETTE.y + respire + 34;
    this.laMain(mainX, milieu, pose === 'lache', false);
    this.laDisquette(dx, dy, numero, LECTEUR.fenteY + 2, angleDeLaDisquette(e), partDuTrace(e));
    this.laMain(mainX, milieu, pose === 'lache', true);
    // L'invite, sous le lecteur, qui clignote doucement.
    if (prete && Math.floor(appel * 1.6) % 2 === 0) this.texte(invite, Math.round((W - [...invite].length * CELL_W) / 2), LECTEUR.y + LECTEUR.h + 6, C.invite);
    if (t.nom === 'noir') this.meler(-Math.min(1, e.pas / DUREES.noir));
    if (e.fini) this.meler(-1);
  }
}
