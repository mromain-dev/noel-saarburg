import { H } from '../config';
import { CARREAUX, type Carreau, carreauxDesCotes } from './carreaux';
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

/** La couleur du bois au pixel (x, y), ou null sur un carreau (là, on voit la vue). `verre` : ce pixel est-il sur un carreau ? */
function couleurDuCadre(x: number, y: number, verre: (x: number, y: number) => boolean): string | null {
  if (verre(x, y)) return null;
  // Le bord qui touche un carreau : la lumière de la pièce prend le haut et la gauche du verre, l'ombre le bas et la droite.
  if (verre(x, y + 1) || verre(x + 1, y)) return C.ombre;
  if (verre(x, y - 1) || verre(x - 1, y)) return C.eclat;
  if (verre(x, y - 2) || verre(x - 2, y)) return C.boisClair;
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
  // Le verre d'abord, carreau par carreau : chaque pixel de bois n'a plus qu'à regarder ses voisins.
  const masque = new Uint8Array(largeur * H);
  for (const c of carreaux) for (let y = c.y; y < c.y + c.h; y++) masque.fill(1, y * largeur + c.x, y * largeur + c.x + c.w);
  const verre = (x: number, y: number) => x >= 0 && x < largeur && y >= 0 && y < H && masque[y * largeur + x] === 1;
  const out: (string | null)[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < largeur; x++) out.push(couleurDuCadre(x, y, verre));
  return out;
}
