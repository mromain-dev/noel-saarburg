import { H, W } from '../config.ts';
import { ECLAT } from './generique.ts';
import { DUREE_DU_RECUL } from './mur.ts';

/**
 * Le défilé, en bas du mur des jeux (demandé par Mathieu le 20 décembre 2026) : quand l'air de la musique du mur éclate,
 * la caméra recule, et les personnages, les engins et les vaisseaux du jeu passent sur la neige, de droite à gauche,
 * au hasard (à graine). D'autres apparaissent sur place en fondu, restent un peu, et s'effacent : le chat qui cligne des yeux,
 * le chien qui dort, le bonhomme de neige, le dinosaure qui bâille, les habitants de la ville.
 * Ce sont les images du jeu, retournées quand elles regardent à droite. Rien qui fasse peur : ni ombres, ni corbeaux.
 * Sans Phaser, testé. L'image : `dessinerLeDefile` (rendu.ts).
 */

/** Le haut du tapis de neige ; les pieds s'y enfoncent de deux pixels. */
export const SOL = H - 6;
const PIEDS = SOL + 2;

/** Un fondu d'apparition ou de disparition : une seconde. */
export const FONDU = 50;

/** Une image du passant (ou un jeu d'images qui s'animent). */
export interface Piece {
  /** Les clés des images, telles que BootScene les charge (« plaine-peter-marche-1 »…). */
  readonly images: readonly string[];
  /** La taille de la plus grande, avant l'échelle (vérifiée par les tests). */
  readonly l: number;
  readonly h: number;
  readonly echelle: number;
  /** Retournée : l'image regarde à droite, le passant va à gauche. */
  readonly miroir: boolean;
  /** Le nombre de pas que dure chaque image (0 : immobile). */
  readonly pose: number;
  /** L'ordre des images (par défaut, l'une après l'autre). */
  readonly ordre?: readonly number[];
  /** La place de la pièce : depuis le bord gauche du passant, et au-dessus de son bas (en pixels de l'écran). */
  readonly dx: number;
  readonly dy: number;
  /** Un bercement de haut en bas : son ampleur (pixels) et sa période (pas). */
  readonly balance?: number;
  readonly periode?: number;
  /** Un décalage de l'animation et du bercement, en pas (les bonbons ne volent pas tous ensemble). */
  readonly phase?: number;
}

export interface Passant {
  readonly nom: string;
  /** Il traverse l'écran de droite à gauche, ou il apparaît sur place en fondu. */
  readonly sorte: 'traverse' | 'apparait';
  /** En pixels par pas (pour ceux qui traversent). */
  readonly vitesse: number;
  /** Combien de pas il reste entier, entre ses deux fondus (pour ceux qui apparaissent). */
  readonly duree: number;
  /** La ligne de son bas : les pieds dans la neige, ou plus haut, en vol. */
  readonly bas: number;
  readonly pieces: readonly Piece[];
  /** Deux passants de la même famille (le dinosaure qui marche, et assis) ne se suivent pas de près. */
  readonly famille?: string;
}

const piece = (p: Partial<Piece> & Pick<Piece, 'images' | 'l' | 'h'>): Piece => ({ echelle: 1, miroir: false, pose: 0, dx: 0, dy: 0, ...p });
const suite = (prefixe: string, n: number) => Array.from({ length: n }, (_, i) => `${prefixe}-${i + 1}`);

/** Les passants. Le premier, l'enfant qui glisse et tourne, suivi de Peter, ouvre toujours le défilé. */
export const PASSANTS: readonly Passant[] = [
  {
    nom: 'l’enfant et Peter',
    sorte: 'traverse',
    vitesse: 0.7,
    duree: 0,
    bas: PIEDS,
    pieces: [
      piece({ images: suite('etangs-enfant-pirouette', 4), l: 12, h: 16, echelle: 2, pose: 6 }),
      piece({ images: suite('plaine-peter-marche', 4), l: 26, h: 41, miroir: true, pose: 8, dx: 44 }),
    ],
  },
  {
    nom: 'le porteur du sapin',
    sorte: 'traverse',
    vitesse: 0.55,
    duree: 0,
    bas: PIEDS,
    pieces: [piece({ images: suite('marche-porteur', 6), l: 21, h: 34, miroir: true, pose: 8 })],
  },
  {
    nom: 'le dinosaure et l’enfant',
    famille: 'dinosaure',
    sorte: 'traverse',
    vitesse: 0.45,
    duree: 0,
    bas: PIEDS,
    pieces: [piece({ images: suite('plaine-dinosaure-marche', 6), l: 100, h: 72, echelle: 0.55, miroir: true, pose: 9 })],
  },
  {
    nom: 'la navette',
    sorte: 'traverse',
    vitesse: 2,
    duree: 0,
    bas: SOL - 12,
    pieces: [piece({ images: ['evasion-navette-roulis-2', 'evasion-navette-roulis-3', 'evasion-navette-roulis-4'], l: 49, h: 29, miroir: true, pose: 12, ordre: [1, 0, 1, 2], balance: 2, periode: 90 })],
  },
  {
    nom: 'la montgolfière',
    sorte: 'traverse',
    vitesse: 0.4,
    duree: 0,
    bas: SOL - 8,
    pieces: [piece({ images: ['evasion-etrange-montgolfiere'], l: 60, h: 56, echelle: 0.55, balance: 2, periode: 160 })],
  },
  {
    nom: 'la roulotte et le cheval de bois',
    sorte: 'traverse',
    vitesse: 0.4,
    duree: 0,
    bas: PIEDS,
    pieces: [
      piece({ images: ['evasion-etrange-cheval'], l: 38, h: 32, miroir: true, balance: 1, periode: 24 }),
      piece({ images: ['evasion-etrange-roulotte'], l: 46, h: 42, dx: 34, balance: 1, periode: 12, phase: 3 }),
    ],
  },
  {
    nom: 'les bonbons',
    sorte: 'traverse',
    vitesse: 1,
    duree: 0,
    bas: SOL - 8,
    pieces: [
      piece({ images: suite('evasion-vol-papillote', 2), l: 34, h: 14, pose: 10, dy: 10, balance: 3, periode: 70 }),
      piece({ images: suite('evasion-vol-sucette', 2), l: 18, h: 29, pose: 10, dx: 40, balance: 3, periode: 70, phase: 18 }),
      piece({ images: suite('evasion-vol-papillote-verte', 2), l: 34, h: 14, pose: 10, dx: 64, dy: 10, balance: 3, periode: 70, phase: 36 }),
    ],
  },
  {
    nom: 'le chat',
    sorte: 'apparait',
    vitesse: 0,
    duree: 250,
    bas: PIEDS,
    // Il cligne des yeux, de temps en temps.
    pieces: [piece({ images: ['ville-chat', 'ville-chat-yeux-fermes'], l: 22, h: 33, pose: 10, ordre: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1] })],
  },
  {
    nom: 'le chien qui dort',
    sorte: 'apparait',
    vitesse: 0,
    duree: 250,
    bas: PIEDS,
    pieces: [piece({ images: ['ville-chien-dort'], l: 42, h: 25 })],
  },
  {
    nom: 'le bonhomme de neige',
    sorte: 'apparait',
    vitesse: 0,
    duree: 250,
    bas: PIEDS,
    pieces: [piece({ images: ['plaine-bonhomme'], l: 40, h: 40, echelle: 0.9 })],
  },
  {
    nom: 'le dinosaure qui bâille',
    famille: 'dinosaure',
    sorte: 'apparait',
    vitesse: 0,
    duree: 300,
    bas: PIEDS,
    pieces: [piece({ images: ['plaine-dinosaure-assis', 'plaine-dinosaure-baille'], l: 93, h: 72, echelle: 0.55, pose: 25, ordre: [0, 0, 0, 1, 1, 0, 0, 0] })],
  },
  {
    nom: 'les habitants de la ville',
    sorte: 'apparait',
    vitesse: 0,
    duree: 300,
    bas: PIEDS,
    pieces: [
      piece({ images: ['ville-en-pied-marchande'], l: 52, h: 96, echelle: 0.4 }),
      piece({ images: ['ville-en-pied-fondeur'], l: 55, h: 96, echelle: 0.4, dx: 25 }),
      piece({ images: ['ville-en-pied-veilleur'], l: 61, h: 108, echelle: 0.4, dx: 52 }),
    ],
  },
  {
    nom: 'le manège',
    sorte: 'apparait',
    vitesse: 0,
    duree: 250,
    bas: PIEDS,
    pieces: [piece({ images: ['evasion-etrange-manege'], l: 50, h: 46, echelle: 0.8 })],
  },
];

/** Toutes les images du défilé (BootScene les charge déjà, avec le reste du jeu). */
export const IMAGES_DU_DEFILE: readonly string[] = [...new Set(PASSANTS.flatMap((p) => p.pieces.flatMap((q) => q.images)))];

/** La largeur d'un passant sur l'écran. */
export function largeur(p: Passant): number {
  return Math.max(...p.pieces.map((q) => q.dx + Math.round(q.l * q.echelle)));
}

/** La durée d'un passage, en pas : la traversée entière, ou les deux fondus et l'attente entre eux. */
export function dureeDuPassage(p: Passant): number {
  return p.sorte === 'traverse' ? Math.ceil((W + largeur(p) + 4) / p.vitesse) : 2 * FONDU + p.duree;
}

/** Le premier passant part quand la caméra a fini de reculer. */
export const PREMIER_DEPART = ECLAT + DUREE_DU_RECUL;

/** Une entrée du défilé : quand, qui, et où (pour ceux qui apparaissent). */
export interface Entree {
  readonly depart: number;
  readonly passant: number;
  readonly x: number;
}

function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Les entrées déjà tirées, pour chaque graine : le défilé est toujours le même, et ne se tire qu'une fois. */
const TIRAGES = new Map<number, { h: () => number; entrees: Entree[]; sac: number[] }>();

/**
 * Le sac : tous les passants, une fois chacun, dans un ordre tiré au hasard ; quand il est vide, on le remplit encore.
 * Chacun revient donc une fois par tour, jamais deux fois de suite. Le premier tour commence par l'enfant et Peter ;
 * deux passants d'une même famille (ou le même, d'un tour à l'autre) ont toujours au moins trois autres entre eux.
 */
function remplirLeSac(sac: number[], entrees: readonly Entree[], h: () => number): void {
  const derniers = entrees.slice(-3).map((e) => e.passant);
  const famille = (j: number) => PASSANTS[j].famille ?? PASSANTS[j].nom;
  // Les trois derniers, puis le sac : deux d'une même famille à moins de quatre places, c'est trop près.
  const tropPres = () => {
    const suite = [...derniers, ...sac].map(famille);
    return suite.some((f, a) => suite.slice(a + 1, a + 4).includes(f));
  };
  for (let essai = 0; essai < 50; essai++) {
    sac.length = 0;
    for (let j = 0; j < PASSANTS.length; j++) sac.push(j);
    for (let j = sac.length - 1; j > 0; j--) {
      const r = Math.floor(h() * (j + 1));
      [sac[j], sac[r]] = [sac[r], sac[j]];
    }
    if (entrees.length === 0) {
      sac.splice(sac.indexOf(0), 1);
      sac.unshift(0);
    }
    if (!tropPres()) return;
  }
}

/** L'attente avant le passant suivant : qu'il ait fait un bon bout de chemin, ou presque fini d'apparaître. */
function attente(p: Passant, h: () => number): number {
  const base = p.sorte === 'traverse' ? Math.max(150, (0.45 * W + largeur(p)) / p.vitesse) : 0.6 * dureeDuPassage(p);
  return Math.round(base * (0.8 + 0.4 * h()));
}

/** La `i`-ième entrée du défilé (comptée depuis 0). */
export function entree(i: number, graine = 1986): Entree {
  let t = TIRAGES.get(graine);
  if (!t) {
    t = { h: hasard(graine), entrees: [], sac: [] };
    TIRAGES.set(graine, t);
  }
  const { h, entrees, sac } = t;
  while (entrees.length <= i) {
    const k = entrees.length;
    if (sac.length === 0) remplirLeSac(sac, entrees, h);
    const passant = sac.shift()!;
    const p = PASSANTS[passant];
    const avant = entrees[k - 1];
    const depart = avant ? avant.depart + attente(PASSANTS[avant.passant], h) : PREMIER_DEPART;
    let x = 0;
    if (p.sorte === 'apparait') {
      // Pas par-dessus un autre qui est encore là : six essais, puis tant pis.
      const fin = depart + dureeDuPassage(p);
      const genent = entrees.slice(-4).filter((e) => PASSANTS[e.passant].sorte === 'apparait' && e.depart + dureeDuPassage(PASSANTS[e.passant]) > depart && e.depart < fin);
      for (let essai = 0; essai < 6; essai++) {
        x = 12 + Math.floor(h() * (W - 24 - largeur(p)));
        if (genent.every((e) => x + largeur(p) + 8 < e.x || e.x + largeur(PASSANTS[e.passant]) + 8 < x)) break;
      }
    }
    entrees.push({ depart, passant, x });
  }
  return entrees[i];
}

/** Un passant vu à l'écran : son bord gauche, sa lumière (le fondu), et depuis combien de pas il est là. */
export interface Vu {
  readonly passant: Passant;
  readonly x: number;
  readonly alpha: number;
  readonly t: number;
}

/** La plus longue durée d'un passage : on ne cherche pas plus loin en arrière. */
const PLUS_LONG = Math.max(...PASSANTS.map(dureeDuPassage));

/** Les passants à l'écran au pas `pas`, dans l'ordre où les dessiner : ceux qui volent d'abord, puis ceux qui marchent. */
export function defileAuPas(pas: number, graine = 1986): Vu[] {
  const vus: Vu[] = [];
  if (pas < PREMIER_DEPART) return vus;
  // Le dernier parti, puis en arrière tant qu'un passage peut encore durer.
  let i = 0;
  while (entree(i + 1, graine).depart <= pas) i++;
  for (; i >= 0; i--) {
    const e = entree(i, graine);
    const t = pas - e.depart;
    if (t > PLUS_LONG) break;
    const p = PASSANTS[e.passant];
    if (t >= dureeDuPassage(p)) continue;
    if (p.sorte === 'traverse') vus.push({ passant: p, x: Math.round(W + 2 - t * p.vitesse), alpha: 1, t });
    else vus.push({ passant: p, x: e.x, alpha: Math.min(1, t / FONDU, (dureeDuPassage(p) - t) / FONDU), t });
  }
  return vus.sort((a, b) => a.passant.bas - b.passant.bas);
}

/** L'image d'une pièce au temps `t` : son indice dans `images`. */
export function imageDeLaPiece(q: Piece, t: number): number {
  if (!q.pose) return 0;
  const ordre = q.ordre ?? q.images.map((_, i) => i);
  return ordre[Math.floor((t + (q.phase ?? 0)) / q.pose) % ordre.length];
}

/** Le bercement d'une pièce au temps `t`, en pixels (vers le haut, positif). */
export function bercement(q: Piece, t: number): number {
  if (!q.balance || !q.periode) return 0;
  return Math.round(q.balance * Math.sin((2 * Math.PI * (t + (q.phase ?? 0))) / q.periode));
}
