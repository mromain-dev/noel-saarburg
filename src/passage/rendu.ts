/**
 * L'image du passage, sans Phaser, dessinée par code dans un tampon RGBA de 320 × 256.
 *
 * Le fond bleu nuit et la neige derrière. La bande du poste en bas, qui grésille, puis la ligne de l'enfant.
 * L'éclat blanc de la cloche. Puis le rituel : une petite main, la manche en laine rouge, tend une disquette
 * 3,5 pouces. Son étiquette porte le numéro au crayon et une étoile coloriée. En bas, le lecteur attend,
 * sa fente ouverte. Une seconde passée, une lueur chaude entoure la disquette et deux flèches montrent la fente.
 * Un appui : la main lâche, la disquette descend dans la fente, le voyant s'allume, puis le noir.
 * Aucune marque nulle part.
 */
import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { CELL_W, glyphPixels } from '../gfx/glyphs';
import { DUREES, type EtatDuPassage, disquettePrete, poseDeLaMain, tempsEnCours, texteDeLaDisquette, voixEcrite } from './passage';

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
  ligne: [196, 204, 232] as Rgb,
  crayon: [58, 56, 110] as Rgb,
  etoile: [250, 196, 40] as Rgb,
  etoileBord: [214, 64, 54] as Rgb,
  // La main de l'enfant et sa manche.
  manche: [198, 46, 52] as Rgb,
  mancheSombre: [146, 28, 42] as Rgb,
  poignet: [236, 232, 240] as Rgb,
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

  /** La disquette, son coin haut gauche en (x, y) ; rien n'est dessiné sous la ligne `basMax` (la fente du lecteur). */
  private laDisquette(x: number, y: number, numero: number, basMax: number): void {
    const { w, h } = DISQUETTE;
    const coupe = 5;
    for (let j = 0; j < h; j++) {
      const py = y + j;
      if (py >= basMax) break;
      for (let i = 0; i < w; i++) {
        // Le coin haut droit coupé en biais, comme les vraies.
        if (i - (w - coupe) > j) continue;
        let c = C.corps;
        if (i === 0 || j === 0 || i - (w - coupe) === j) c = C.corpsClair;
        else if (i === w - 1 || j === h - 1) c = C.corpsSombre;
        this.poser(x + i, py, c);
      }
    }
    // Le volet de métal, en haut, avec sa fenêtre, et le creux où il glisse.
    this.rect(x + 10, y + 1, 34, 20, C.corpsSombre, basMax);
    this.rect(x + 14, y + 1, 26, 20, C.metal, basMax);
    this.rect(x + 14, y + 1, 26, 1, C.metalClair, basMax);
    this.rect(x + 14, y + 20, 26, 1, C.metalSombre, basMax);
    this.rect(x + 28, y + 4, 7, 13, C.trou, basMax);
    // Le trou de protection, en bas à droite, et le petit carré en bas à gauche.
    this.rect(x + w - 7, y + h - 8, 4, 4, C.trou, basMax);
    this.rect(x + 3, y + h - 8, 4, 4, C.corpsSombre, basMax);
    // L'étiquette : du papier, des lignes, le numéro au crayon, une étoile coloriée.
    const ex = x + 8;
    const ey = y + 26;
    const ew = w - 18;
    const eh = h - 30;
    this.rect(ex, ey, ew, eh, C.papier, basMax);
    for (let l = ey + 8; l < ey + eh - 1; l += 6) this.rect(ex + 2, l, ew - 4, 1, C.ligne, basMax);
    const chiffres = String(numero);
    const nx = ex + 5;
    const ny = ey + 3 - 6;
    [...chiffres].forEach((ch, k) => {
      for (const [gx, gy] of lettre(ch))
        for (let dy = 0; dy < 3; dy++)
          for (let dx = 0; dx < 3; dx++) {
            // Un trait de crayon : un peu penché, et pas tout à fait plein.
            const px = nx + k * 16 + gx * 3 + dx + Math.floor((21 - gy * 3 - dy) / 9);
            const py = ny + gy * 3 + dy;
            if (py < basMax && (dx + dy + gx) % 5 !== 4) this.poser(px, py, C.crayon);
          }
    });
    this.lEtoile(ex + ew - 12, ey + 4, basMax);
  }

  /** Une étoile coloriée au feutre, un peu de travers. */
  private lEtoile(x: number, y: number, basMax: number): void {
    const motif = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.'];
    motif.forEach((ligne, j) => {
      for (let i = 0; i < ligne.length; i++) {
        if (ligne[i] !== '#' || y + j >= basMax) continue;
        const bord = ligne[i - 1] !== '#' || ligne[i + 1] !== '#' || motif[j - 1]?.[i] !== '#' || motif[j + 1]?.[i] !== '#';
        this.poser(x + i, y + j, bord ? C.etoileBord : C.etoile);
      }
    });
  }

  /** La manche et la main de l'enfant, qui tient la disquette par son bord gauche. `pouceLeve` : la main lâche. */
  private laMain(bordX: number, milieuY: number, pouceLeve: boolean, devant: boolean): void {
    const y0 = milieuY - 9;
    if (!devant) {
      // La manche en laine, des côtes plus sombres, puis le poignet blanc.
      for (let x = 0; x < bordX - 16; x++) {
        const haut = y0 - 1 + Math.round(Math.sin(x * 0.05) * 1.5);
        for (let y = haut; y < haut + 20; y++) {
          const bordure = y === haut || y === haut + 19;
          this.poser(x, y, bordure || x % 4 === 0 ? C.mancheSombre : C.manche);
        }
      }
      this.rect(bordX - 16, y0, 6, 18, C.poignet);
      this.rect(bordX - 16, y0 + 17, 6, 1, C.ligne);
      // La paume, derrière la disquette.
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 12; x++) {
          if ((x === 11 && (y < 2 || y > 13)) || (x > 9 && (y === 0 || y === 15))) continue;
          this.poser(bordX - 10 + x, y0 + 1 + y, y > 12 ? C.peauSombre : C.peau);
        }
      return;
    }
    // Lâchée, la main s'ouvre : le pouce se dresse, comme un petit signe.
    if (pouceLeve) {
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 4; x++) {
          if (y === 0 && (x === 0 || x === 3)) continue;
          this.poser(bordX - 1 + x, y0 - 5 + y, x === 3 ? C.peauSombre : C.peau);
        }
      return;
    }
    // Le pouce, devant la disquette : il la tient.
    const py = y0 + 4;
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 9; x++) {
        if ((x === 8 && (y === 0 || y === 4)) || (x === 0 && y === 4)) continue;
        this.poser(bordX - 2 + x, py + y, y === 4 ? C.peauSombre : C.peau);
      }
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
    const respire = pose === 'tend' ? Math.round(Math.sin(secondes * 2.2)) : 0;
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
    this.laDisquette(dx, dy, numero, LECTEUR.fenteY + 2);
    this.laMain(mainX, milieu, pose === 'lache', true);
    // L'invite, sous le lecteur, qui clignote doucement.
    if (prete && Math.floor(appel * 1.6) % 2 === 0) this.texte(invite, Math.round((W - [...invite].length * CELL_W) / 2), LECTEUR.y + LECTEUR.h + 6, C.invite);
    if (t.nom === 'noir') this.meler(-Math.min(1, e.pas / DUREES.noir));
    if (e.fini) this.meler(-1);
  }
}
