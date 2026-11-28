import { type Copper, degrade } from '../gfx/copper';
import { type Cycle, type ImageIndexee, numeroterTaches } from '../gfx/cycle';
import { CARREAUX, dansRect } from './carreaux';
import { bruit } from './givre';

/**
 * Ce qui bouge dans le décor de la fenêtre, par cycle de couleurs et copper (voir src/gfx/) :
 * la cascade coule, les lumières du sapin clignotent, les étoiles scintillent, le haut du ciel fonce.
 * Toutes les couleurs sont prises dans la palette de l'écran (assets/ouverture/saarburg.palette.json).
 */

/** La chute d'eau, dans le grand carreau, entre les deux maisons. */
export const ZONE_CASCADE = { x: 141, y: 112, w: 46, h: 88 } as const;
/** Le sapin suspendu au-dessus de la cascade. */
export const ZONE_SAPIN = { x: 134, y: 14, w: 62, h: 90 } as const;

/**
 * L'écume, du turquoise au blanc, et retour : en tournant, les bandes claires descendent.
 * Seuls les pixels clairs de la cascade tournent ; ses filets bleus et turquoise restent en place et gardent le dessin de l'eau.
 */
const EAU = ['#33aadd', '#99bbee', '#ccddff', '#eeeeff', '#ccddff', '#99bbee'];
/** Place de départ de chaque couleur claire dans la rampe. */
const DEPART_EAU: Record<string, number> = { '#8899ee': 1, '#99bbee': 1, '#bbccff': 2, '#ccddff': 2, '#eeeeff': 3 };
/** Hauteur d'une bande d'écume, en lignes, et largeur d'un filet d'eau, en colonnes. */
const BANDE = 4;
const FILET = 3;

/** Les lumières du sapin : or, rouge, rose, turquoise, blanc, et éteinte (le vert sombre des aiguilles). */
const LUMIERES = ['#ee9922', '#dd9944', '#991133', '#aa4455', '#33aadd', '#ccddff', '#004444'];
const COULEURS_DES_LUMIERES = ['#ee9922', '#dd9944', '#aa8844', '#991133', '#aa4455', '#aa4433', '#33aadd', '#99bbee', '#ccddff'];
const AIGUILLES = new Set(['#004444', '#225533', '#448844']);

/** Les étoiles : un petit point entouré de nuit, qui monte du violet au blanc puis redescend. */
const ETOILES = ['#442299', '#6655bb', '#99bbee', '#ccddff', '#eeeeff', '#ccddff', '#99bbee', '#6655bb'];
const POINTS_CLAIRS = ['#eeeeff', '#ccddff', '#bbccff', '#99bbee', '#8899ee', '#6655bb', '#442299', '#33aadd'];
const NUIT = new Set(['#000022', '#000077', '#002288', '#331155']);

/** Vitesses, en places de rampe par seconde. */
export const VITESSES = { cascade: 12, lumieres: 2.5, etoiles: 2, fumees: 5 } as const;

/** Les fumées peintes au-dessus des cheminées des carreaux de gauche. Dans celle du bas, le violet est aussi celui des murs : il reste en place. */
const FUMEES = [
  { zone: { x: 17, y: 52, w: 12, h: 27 }, avecLeViolet: true },
  { zone: { x: 58, y: 52, w: 14, h: 28 }, avecLeViolet: true },
  { zone: { x: 8, y: 118, w: 22, h: 50 }, avecLeViolet: false },
];
const FUMEE = ['#6655bb', '#8899ee', '#99bbee', '#bbccff', '#99bbee', '#8899ee'];
const DEPART_FUMEE: Record<string, number> = { '#8899ee': 1, '#99bbee': 2, '#bbccff': 3 };

export function cyclesDeLaFenetre(image: ImageIndexee): Cycle[] {
  const { largeur, hauteur, registres, palette } = image;
  const couleur = (x: number, y: number) => (x < 0 || y < 0 || x >= largeur || y >= hauteur ? '' : palette[registres[y * largeur + x]]);
  const verre = (x: number, y: number) => CARREAUX.some((c) => dansRect(c, x, y));

  // Une lumière du sapin : un pixel vif, avec des aiguilles tout près (les câbles et la neige n'en ont pas).
  const vives = new Set(COULEURS_DES_LUMIERES);
  const presDesAiguilles = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (AIGUILLES.has(couleur(x + dx, y + dy))) return true;
    return false;
  };
  const estLumiere = (x: number, y: number) => dansRect(ZONE_SAPIN, x, y) && vives.has(couleur(x, y)) && presDesAiguilles(x, y);
  // Chaque lumière (une petite tache de pixels) clignote à son heure.
  const taches = numeroterTaches(largeur, hauteur, estLumiere);

  // Une étoile : une petite tache claire (cinq pixels au plus) sur le verre, dans le haut, entourée de nuit de tous côtés.
  const clairs = new Set(POINTS_CLAIRS);
  const point = (x: number, y: number) => y <= 110 && verre(x, y) && clairs.has(couleur(x, y)) && !dansRect(ZONE_SAPIN, x, y);
  const points = numeroterTaches(largeur, hauteur, point);
  const taille = new Map<number, number>();
  const dansLaNuit = new Map<number, boolean>();
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const n = points[y * largeur + x];
      if (!n) continue;
      taille.set(n, (taille.get(n) ?? 0) + 1);
      let entoure = dansLaNuit.get(n) ?? true;
      for (let dy = -1; dy <= 1 && entoure; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = y + dy < 0 || x + dx < 0 || x + dx >= largeur ? 0 : points[(y + dy) * largeur + x + dx];
          if (v !== n && !NUIT.has(couleur(x + dx, y + dy))) entoure = false;
        }
      }
      dansLaNuit.set(n, entoure);
    }
  }
  const estEtoile = (x: number, y: number) => {
    const n = points[y * largeur + x];
    return n > 0 && (taille.get(n) ?? 99) <= 5 && dansLaNuit.get(n) === true;
  };

  return [
    {
      rampe: EAU,
      couleurs: DEPART_EAU,
      vitesse: VITESSES.cascade,
      zone: (x, y) => dansRect(ZONE_CASCADE, x, y),
      // Les bandes descendent ; chaque filet a son retard, pour que l'eau tombe en filets et non en marches.
      decalage: (x, y) => -Math.floor((y + Math.floor(bruit(Math.floor(x / FILET), 7) * 2 * BANDE)) / BANDE),
    },
    {
      rampe: LUMIERES,
      couleurs: Object.fromEntries(COULEURS_DES_LUMIERES.map((c) => [c, 0])),
      vitesse: VITESSES.lumieres,
      zone: estLumiere,
      decalage: (x, y) => Math.floor(bruit(taches[y * largeur + x], 11) * LUMIERES.length * 4),
    },
    {
      rampe: ETOILES,
      couleurs: Object.fromEntries(POINTS_CLAIRS.map((c) => [c, 0])),
      vitesse: VITESSES.etoiles,
      zone: estEtoile,
      decalage: (x, y) => Math.floor(bruit(points[y * largeur + x], 13) * ETOILES.length * 4),
    },
    // Les fumées des cheminées montent : leurs teintes lilas tournent vers le haut.
    ...FUMEES.map(
      (f): Cycle => ({
        rampe: FUMEE,
        couleurs: f.avecLeViolet ? { '#6655bb': 0, ...DEPART_FUMEE } : DEPART_FUMEE,
        vitesse: VITESSES.fumees,
        zone: (x, y) => dansRect(f.zone, x, y),
        decalage: (x, y) => Math.floor(y / 3) + Math.floor(bruit(x, 61) * 2),
      }),
    ),
  ];
}

/**
 * Les fenêtres de la ville : chaque petite tache de lumière chaude sur le verre (hors du sapin et de la cascade)
 * reçoit son heure d'allumage. Avant, elle prend la teinte d'une vitre éteinte, prise dans la palette :
 * aucune couleur nouvelle à l'écran.
 */
export const FENETRES_DE_LA_VILLE = {
  couleurs: ['#ee9922', '#dd9944', '#aa8844'],
  eteinte: '#331155',
  premiere: 2,
  derniere: 9,
} as const;

export interface FenetresDeLaVille {
  /** Indice de chaque pixel de fenêtre dans l'image. */
  pixels: Int32Array;
  /** Son heure d'allumage, en secondes. */
  allumage: Float32Array;
}

export function fenetresDeLaVille(image: ImageIndexee): FenetresDeLaVille {
  const { largeur, hauteur, registres, palette } = image;
  const chaudes = new Set<string>(FENETRES_DE_LA_VILLE.couleurs);
  const estFenetre = (x: number, y: number) =>
    chaudes.has(palette[registres[y * largeur + x]]) &&
    CARREAUX.some((c) => dansRect(c, x, y)) &&
    !dansRect(ZONE_SAPIN, x, y) &&
    !dansRect(ZONE_CASCADE, x, y);
  const taches = numeroterTaches(largeur, hauteur, estFenetre);
  const pixels: number[] = [];
  const allumage: number[] = [];
  const { premiere, derniere } = FENETRES_DE_LA_VILLE;
  for (let i = 0; i < taches.length; i++) {
    if (!taches[i]) continue;
    pixels.push(i);
    allumage.push(premiere + bruit(taches[i], 71) * (derniere - premiere));
  }
  return { pixels: Int32Array.from(pixels), allumage: Float32Array.from(allumage) };
}

/** Le copper du ciel : en haut des carreaux, le bleu nuit fonce, ligne par ligne, jusqu'au bleu de l'image. */
export const CIEL_COPPER = { couleur: '#000077', haut: 8, bas: 72, etapes: ['#000022', '#000044', '#000077'] } as const;

export function copperDeLaFenetre(palette: readonly string[]): Copper {
  const registre = palette.indexOf(CIEL_COPPER.couleur);
  if (registre < 0) return () => undefined;
  const lignes = degrade(CIEL_COPPER.etapes, CIEL_COPPER.bas - CIEL_COPPER.haut + 1).map((c) => new Map([[registre, c]]));
  return (y) => (y >= CIEL_COPPER.haut && y <= CIEL_COPPER.bas ? lignes[y - CIEL_COPPER.haut] : undefined);
}
