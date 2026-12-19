import { H } from '../config';
import { CARREAUX, type Carreau, carreauxDesCotes, dansRect } from './carreaux';
import { bruit } from './givre';

/**
 * Le bois de la fenêtre vue de la pièce, dessiné par le jeu par-dessus la vue sur Saarburg (faite avec Canva) :
 * tout ce qui n'est pas un carreau est du bois. Les carreaux gardent ainsi leur place au pixel près
 * (givre, reflet, empreinte de la main, titre), quelle que soit l'image de la vue.
 * Le bois est éclairé par la lampe de la pièce : un fil clair sur le haut et la gauche de chaque carreau,
 * un fil sombre en bas et à droite, et le fil du bois, vertical.
 */

export const COULEURS_CADRE = {
  ombre: '#220604',
  bois: '#440000',
  boisMoyen: '#5a1608',
  boisClair: '#772200',
  eclat: '#9a3a1c',
} as const;

const C = COULEURS_CADRE;

/** Distance (en pixels, jusqu'à 3) au carreau le plus proche dans une direction donnée, ou 0 si aucun. */
function carreauA(carreaux: readonly Carreau[], x: number, y: number, dx: number, dy: number): number {
  for (let k = 1; k <= 3; k++) if (carreaux.some((c) => dansRect(c, x + dx * k, y + dy * k))) return k;
  return 0;
}

/** La couleur du bois au pixel (x, y), ou null sur un carreau (là, on voit la vue). */
export function couleurDuCadre(x: number, y: number, carreaux: readonly Carreau[] = CARREAUX): string | null {
  if (carreaux.some((c) => dansRect(c, x, y))) return null;
  // Le bord qui touche un carreau : la lumière de la pièce prend le haut et la gauche du verre, l'ombre le bas et la droite.
  const dessous = carreauA(carreaux, x, y, 0, 1);
  const droite = carreauA(carreaux, x, y, 1, 0);
  const dessus = carreauA(carreaux, x, y, 0, -1);
  const gauche = carreauA(carreaux, x, y, -1, 0);
  if (dessous === 1 || droite === 1) return C.ombre;
  if (dessus === 1 || gauche === 1) return C.eclat;
  if (dessus === 2 || gauche === 2) return C.boisClair;
  // Le fil du bois, vertical, avec quelques nœuds.
  const fil = bruit(x, Math.floor(y / 6)) + bruit(x >> 1, Math.floor(y / 17)) * 0.6;
  if (fil > 1.25) return C.boisClair;
  if (fil > 0.75) return C.boisMoyen;
  if (fil < 0.18) return C.ombre;
  return C.bois;
}

/** Le bois de toute la fenêtre, calculé une fois : la couleur de chaque pixel, ou null sur le verre. */
export function cadreDeLaFenetre(largeur = 320): (string | null)[] {
  const ox = largeur > 320 ? Math.floor((largeur - 320) / 2) : 0;
  const carreaux: readonly Carreau[] =
    ox === 0
      ? CARREAUX
      : [...carreauxDesCotes(largeur), ...CARREAUX.map((c) => ({ ...c, x: c.x + ox }))];
  const out: (string | null)[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < largeur; x++) out.push(couleurDuCadre(x, y, carreaux));
  return out;
}
