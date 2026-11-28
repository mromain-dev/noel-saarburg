import { bruit } from './givre';

/**
 * Le porteur de sapin : l'adulte qui traverse le pont, un sapin sur l'épaule.
 * Dessiné pixel par pixel (18 × 18), dans la palette de l'écran d'ouverture, tourné vers la gauche.
 * Le corps est écrit à la main ; le sapin est calculé (un triangle couché sur l'épaule, de la neige sur le dessus).
 */

export type PoseDuPorteur = 'marche' | 'arret' | 'regard';

export const COULEURS_PORTEUR: Record<string, string> = {
  o: '#000022', // contour
  h: '#661122', // bonnet
  s: '#aa8844', // peau
  S: '#aa4433', // peau dans l'ombre
  r: '#991133', // écharpe
  c: '#440000', // manteau
  C: '#772200', // manteau, reflet
  b: '#000022', // pantalon, chaussures
  t: '#225533', // sapin
  T: '#448844', // sapin, côté éclairé
  n: '#bbccff', // neige sur le sapin
  B: '#772200', // tronc
};

export const LARGEUR_PORTEUR = 18;
export const HAUTEUR_PORTEUR = 18;

/** Tête et buste, lignes 2 à 14. Tête levée pour la pose « regard ». */
const HAUT = [
  '...oo....',
  '..ohho...',
  '..ohhho..',
  '..sSooo..',
  '..sSSoo..',
  '..rrrro..',
  '.occccco.',
  '.occCcco.',
  '.ocsCcco.',
  '.occCcco.',
  '..occcco.',
  '..occcco.',
  '..obbbo..',
];
const HAUT_REGARD = [
  '....oo...',
  '...ohho..',
  '..oohhho.',
  '.ssSooo..',
  '..sSSoo..',
  '..rrrro..',
  ...HAUT.slice(6),
];

/** Jambes, lignes 15 à 17 : deux appuis écartés, deux passages jambes jointes. */
const JAMBES = [
  ['.ob..bo..', 'ob....bo.', 'bb....bb.'],
  ['..obbo...', '..obbo...', '..bbbb...'],
  ['.ob..bo..', 'ob....bo.', 'bb....bb.'],
  ['..obbo...', '..obbo...', '..bbbb...'],
];

export interface PixelDeSprite {
  x: number;
  y: number;
  couleur: string;
}

/** Le sapin couché sur l'épaule : base près de l'épaule, pointe vers l'arrière et vers le haut. */
function sapin(dy: number): PixelDeSprite[] {
  const out: PixelDeSprite[] = [];
  const ax = 7.5;
  const ay = 7.5;
  const bx = 17;
  const by = 0.5;
  const lx = bx - ax;
  const ly = by - ay;
  const l2 = lx * lx + ly * ly;
  for (let y = 0; y < 10; y++) {
    for (let x = 5; x < LARGEUR_PORTEUR; x++) {
      const u = ((x - ax) * lx + (y - ay) * ly) / l2;
      if (u < 0 || u > 1) continue;
      const px = ax + u * lx;
      const py = ay + u * ly;
      const d = Math.hypot(x - px, y - py);
      // Des étages de branches : le bord est en dents de scie, comme un vrai sapin.
      const etage = (u * 5) % 1;
      const demi = (3.2 * (1 - u) + 0.6) * (0.7 + 0.45 * etage);
      if (d > demi) continue;
      // Côté du dessus (vers le haut à gauche de l'axe) : éclairé, avec un peu de neige.
      const dessus = (x - px) * ly - (y - py) * lx < 0;
      let couleur = dessus ? 'T' : 't';
      if (dessus && d > demi - 1 && bruit(x * 5, y * 3) < 0.55) couleur = 'n';
      out.push({ x, y: y + dy, couleur });
    }
  }
  // Le tronc qui dépasse devant l'épaule.
  out.push({ x: 6, y: 8 + dy, couleur: 'B' }, { x: 5, y: 9 + dy, couleur: 'B' });
  return out;
}

/** Les pixels d'une image du porteur, en coordonnées du sprite (0 à 17), le bas des pieds à la ligne 17. */
export function pixelsDuPorteur(pose: PoseDuPorteur, image: number): PixelDeSprite[] {
  const pas = ((image % 4) + 4) % 4;
  // Au passage d'une jambe, tout le haut du corps monte d'un pixel.
  const rebond = pose === 'marche' && pas % 2 === 1 ? -1 : 0;
  const haut = pose === 'regard' ? HAUT_REGARD : HAUT;
  const jambes = pose === 'marche' ? JAMBES[pas] : JAMBES[1];
  const out: PixelDeSprite[] = [];
  const poser = (ligne: string, y: number) => {
    [...ligne].forEach((k, x) => {
      if (k !== '.') out.push({ x, y, couleur: k });
    });
  };
  // Le sapin d'abord : le bonnet et l'épaule passent devant.
  out.push(...sapin(rebond));
  haut.forEach((ligne, i) => poser(ligne, 2 + i + rebond));
  jambes.forEach((ligne, i) => poser(ligne, 15 + i));
  // Le dernier pixel posé l'emporte.
  const vus = new Map<string, PixelDeSprite>();
  for (const p of out) vus.set(`${p.x},${p.y}`, p);
  return [...vus.values()].map((p) => ({ ...p, couleur: COULEURS_PORTEUR[p.couleur] }));
}

/** Le trajet sur le pont, en pixels de l'écran. */
export const TRAJET = {
  /** Le porteur sort de derrière le montant de la fenêtre… */
  depart: 230,
  /** … et s'arrête au milieu du pont, au pied de la cascade. */
  arrivee: 158,
  /** Bas des pieds, sur la neige du parapet du pont. */
  sol: 210,
  /** Vitesse, en pixels par seconde. */
  vitesse: 11,
} as const;

/** Où en est le porteur au temps `t` de la séquence, s'il marche depuis `debut`. */
export function etatDuPorteur(t: number, debut: number, regardA: number): { x: number; pose: PoseDuPorteur; image: number } {
  if (t < debut) return { x: TRAJET.depart, pose: 'marche', image: 0 };
  const parcouru = (t - debut) * TRAJET.vitesse;
  const x = TRAJET.depart - parcouru;
  if (x > TRAJET.arrivee) return { x: Math.round(x), pose: 'marche', image: Math.floor((t - debut) / 0.12) };
  return { x: TRAJET.arrivee, pose: t >= regardA ? 'regard' : 'arret', image: 0 };
}
