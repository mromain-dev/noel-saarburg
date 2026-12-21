import type { Cycle, ImageIndexee } from '../gfx/cycle';
import { numeroterTaches } from '../gfx/cycle';
import type { Rgb } from '../gfx/copper';
import { rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';
import { FAMILLES, clarte } from '../ouverture/cycles';

/**
 * Les zones relevées sur le nouvel écran titre (assets/ecran-titre/ecran.png, 456 × 256)
 * et ses cycles de couleurs (cascade, sapin, fenêtres, flamme de la bougie).
 * Toutes les teintes des cycles sont prises dans la palette de l'écran : aucune couleur en plus.
 */

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const dansRect = (r: Rect, x: number, y: number): boolean =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** L'intérieur bleu nuit de la plaque de l'appui, où s'écrit le menu. */
export const PLAQUE: Rect = { x: 130, y: 221, w: 196, h: 26 };

/** Les trois carreaux de la fenêtre, pour la neige qui tombe dehors. */
export const CARREAUX: readonly Rect[] = [
  { x: 78, y: 37, w: 69, h: 166 },
  { x: 164, y: 37, w: 128, h: 167 },
  { x: 309, y: 37, w: 69, h: 166 },
];

/** La place du logo « THIS OLD DREAM » (260 × 48), centré sur le haut de la fenêtre. */
export const ZONE_LOGO: Rect = { x: 98, y: 0, w: 260, h: 48 };

/** La cascade au centre, le sapin suspendu au-dessus, et la flamme de la bougie sur l'appui. */
export const ZONE_CASCADE: Rect = { x: 200, y: 92, w: 56, h: 86 };
export const ZONE_SAPIN: Rect = { x: 205, y: 40, w: 50, h: 52 };
export const ZONE_BOUGIE: Rect = { x: 97, y: 176, w: 11, h: 17 };

/** La teinte de la palette la plus proche d'un code hexadécimal (en #rrggbb). */
export function plusProcheHex(palette: readonly string[], hex: string): string {
  const [r, g, b] = rgb(hex);
  let meilleure = palette[0];
  let ecart = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = rgb(palette[i]);
    const e = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
    if (e < ecart) {
      ecart = e;
      meilleure = palette[i];
    }
  }
  return meilleure;
}

/** La couleur RGB de la palette la plus proche d'un code hexadécimal. */
export function plusProcheRgb(palette: readonly string[], hex: string): Rgb {
  return rgb(plusProcheHex(palette, hex));
}

/**
 * Estime la part de buée dans les coins d'un carreau (0 au centre, jusqu'à 1 dans les coins) :
 * la neige qui tombe derrière la vitre y est plus rare.
 */
export function densiteDeBuee(x: number, y: number): number {
  for (let i = 0; i < CARREAUX.length; i++) {
    const c = CARREAUX[i];
    if (!dansRect(c, x, y)) continue;
    const dx = Math.min(x - c.x, c.x + c.w - 1 - x);
    const dy = Math.min(y - c.y, c.y + c.h - 1 - y);
    if (dx < 16 && dy < 16) return Math.max(0, 1 - (dx + dy) / 22);
    return 0;
  }
  return 1;
}

const placeSelonClarte = (r: number, g: number, b: number, n: number, bas = 130, haut = 245) =>
  Math.max(0, Math.min(n - 1, Math.floor(((clarte(r, g, b) - bas) / (haut - bas)) * n)));

function lecteur(image: ImageIndexee) {
  const { largeur, hauteur, registres, palette } = image;
  const teintes = palette.map(rgb);
  return (x: number, y: number): Rgb =>
    x < 0 || y < 0 || x >= largeur || y >= hauteur ? [0, 0, 0] : teintes[registres[y * largeur + x]];
}

const EAU_CIBLE = ['#33aadd', '#88bbee', '#bbddff', '#eeeeff', '#bbddff', '#88bbee'];
const LUMIERES_CIBLE = ['#ffaa22', '#fec71b', '#cd2304', '#ff6688', '#33bbee', '#eeeeff', '#1f4a2a'];
const FLAMME_CIBLE = ['#e29e19', '#fec71b', '#fccc36', '#eeeeff', '#fccc36', '#fec71b'];
const FENETRE_CIBLE = ['#fec71b', '#fec71b', '#fec71b', '#fec71b', '#fec71b', '#e29e19', '#884300', '#e29e19'];

/**
 * Les cycles de couleurs discrets du nouvel écran titre :
 * la cascade qui coule, le sapin qui clignote, quelques fenêtres qui palpitent, la flamme de la bougie qui vacille.
 * Chaque rampe est ramenée à la palette de l'écran : aucune teinte n'est ajoutée.
 */
export function cyclesDeLEcranTitre(image: ImageIndexee): Cycle[] {
  const { largeur, hauteur, palette } = image;
  const teinte = lecteur(image);
  const est = (famille: (r: number, g: number, b: number) => boolean, x: number, y: number) => famille(...teinte(x, y));
  const verre = (x: number, y: number) => CARREAUX.some((c) => dansRect(c, x, y));

  const rampe = (cibles: readonly string[]) => cibles.map((hex) => plusProcheHex(palette, hex));

  // Lumières du sapin : un pixel vif à deux pixels au plus des aiguilles vertes.
  const presDesAiguilles = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (est(FAMILLES.aiguille, x + dx, y + dy)) return true;
      }
    }
    return false;
  };
  const estLumiere = (x: number, y: number) =>
    dansRect(ZONE_SAPIN, x, y) && est(FAMILLES.lumiere, x, y) && presDesAiguilles(x, y);
  const tachesSapin = numeroterTaches(largeur, hauteur, estLumiere);

  // Quelques fenêtres de la ville (une sur cinq environ) qui baissent parfois puis se rallument doucement.
  const estFenetre = (x: number, y: number) =>
    verre(x, y) && !dansRect(ZONE_SAPIN, x, y) && !dansRect(ZONE_CASCADE, x, y) && est(FAMILLES.fenetre, x, y);
  const tachesFenetres = numeroterTaches(largeur, hauteur, estFenetre);
  const estFenetreAnimee = (x: number, y: number) => {
    const id = tachesFenetres[y * largeur + x];
    return id > 0 && bruit(id, 43) < 0.22;
  };

  // La flamme de la bougie : pixels clairs et chauds au-dessus de la mèche.
  const estFlamme = (r: number, g: number, b: number) => r > 200 && g > 140 && clarte(r, g, b) > 165;

  const EAU = rampe(EAU_CIBLE);
  const LUMIERES = rampe(LUMIERES_CIBLE);
  const FLAMME = rampe(FLAMME_CIBLE);
  const FENETRE = rampe(FENETRE_CIBLE);

  return [
    {
      rampe: EAU,
      couleurs: (r, g, b) => (FAMILLES.ecume(r, g, b) ? 1 + placeSelonClarte(r, g, b, 3, 150, 240) : undefined),
      vitesse: 10,
      zone: (x, y) => dansRect(ZONE_CASCADE, x, y),
      decalage: (x, y) => -Math.floor((y + Math.floor(bruit(Math.floor(x / 3), 7) * 8)) / 4),
    },
    {
      rampe: LUMIERES,
      couleurs: () => 0,
      vitesse: 2.2,
      zone: estLumiere,
      decalage: (x, y) => Math.floor(bruit(tachesSapin[y * largeur + x], 11) * LUMIERES.length * 4),
    },
    {
      rampe: FLAMME,
      couleurs: (r, g, b) => (estFlamme(r, g, b) ? placeSelonClarte(r, g, b, 4, 165, 250) : undefined),
      vitesse: 7,
      zone: (x, y) => dansRect(ZONE_BOUGIE, x, y),
      decalage: (x, y) => Math.floor(y / 2) + Math.floor(bruit(x, 19) * 2),
    },
    {
      rampe: FENETRE,
      couleurs: () => 0,
      vitesse: 0.45,
      zone: estFenetreAnimee,
      decalage: (x, y) => Math.floor(bruit(tachesFenetres[y * largeur + x], 71) * FENETRE.length * 3),
    },
  ];
}
