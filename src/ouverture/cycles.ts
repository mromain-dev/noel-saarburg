import { type Copper, type Rgb, melanger } from '../gfx/copper';
import { type Cycle, type ImageIndexee, numeroterTaches } from '../gfx/cycle';
import { rgb } from '../gfx/palette';
import { CARREAUX, carreauxDesCotes, dansRect } from './carreaux';
import { bruit } from './givre';

/**
 * Ce qui bouge dans le décor de la fenêtre, par cycle de couleurs et copper (voir src/gfx/) :
 * la cascade coule, les lumières du sapin clignotent, les étoiles scintillent, les fumées montent, le haut du ciel fonce.
 * Depuis le passage à l'AGA (256 couleurs), les pixels animés se reconnaissent à leur famille de teintes
 * (un bleu clair, un or vif), et non plus à une couleur exacte : une reconversion de l'image ne casse rien.
 */

/** La chute d'eau, dans le grand carreau, entre les deux maisons. */
export const ZONE_CASCADE = { x: 135, y: 88, w: 58, h: 118 } as const;
/** Le sapin suspendu au-dessus de la cascade. */
export const ZONE_SAPIN = { x: 126, y: 2, w: 78, h: 84 } as const;

/** Clarté perçue d'une teinte, de 0 à 255. */
export const clarte = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Familles de teintes du décor. */
export const FAMILLES = {
  /** L'écume claire de la cascade : un bleu clair ou un blanc bleuté. */
  ecume: (r: number, g: number, b: number) => b >= r && b > 150 && clarte(r, g, b) > 150,
  /** Une lumière vive : or, orange, rouge, rose, turquoise, ou presque blanc. */
  lumiere: (r: number, g: number, b: number) =>
    (r > 140 && r > b + 40 && clarte(r, g, b) > 80) || (b > 160 && g > 120 && r < 120) || clarte(r, g, b) > 200,
  /** Les aiguilles du sapin : un vert sombre. */
  aiguille: (r: number, g: number, b: number) => g > r + 8 && g + 6 >= b && clarte(r, g, b) < 140,
  /** Le ciel de la nuit : un bleu profond, sans rouge. */
  nuit: (r: number, g: number, b: number) => r < 60 && b > g + 20 && b > 40 && clarte(r, g, b) < 110,
  /** Un point qui brille dans la nuit (une étoile). */
  point: (r: number, g: number, b: number) => b >= r && clarte(r, g, b) > 70,
  /** Une fumée : un lilas ou un bleu pâle. */
  fumee: (r: number, g: number, b: number) => b > r && clarte(r, g, b) > 100,
  /** La lumière chaude d'une fenêtre allumée. */
  fenetre: (r: number, g: number, b: number) => r > 170 && g > 100 && b < 150 && r > b + 60,
} as const;

/** Une place de départ dans une rampe de n teintes, selon la clarté (de `bas` à `haut`). */
const placeSelonClarte = (r: number, g: number, b: number, n: number, bas = 130, haut = 245) =>
  Math.max(0, Math.min(n - 1, Math.floor(((clarte(r, g, b) - bas) / (haut - bas)) * n)));

/**
 * L'écume, du turquoise au blanc, et retour : en tournant, les bandes claires descendent.
 * Seuls les pixels clairs de la cascade tournent ; ses filets bleus et turquoise restent en place et gardent le dessin de l'eau.
 */
const EAU = ['#33aadd', '#88bbee', '#bbddff', '#eef4ff', '#bbddff', '#88bbee'];
/** Hauteur d'une bande d'écume, en lignes, et largeur d'un filet d'eau, en colonnes. */
const BANDE = 4;
const FILET = 3;

/** Les lumières du sapin : or, ambre, rouge, rose, turquoise, blanc, et éteinte (le vert sombre des aiguilles). */
const LUMIERES = ['#ffaa22', '#ffcc55', '#cc1133', '#ee5577', '#33bbee', '#f4f4ff', '#0b3a2a'];

/** Les étoiles : un petit point entouré de nuit, qui monte du violet au blanc puis redescend. */
const ETOILES = ['#443399', '#6655bb', '#99bbee', '#ccddff', '#ffffff', '#ccddff', '#99bbee', '#6655bb'];

/** Vitesses, en places de rampe par seconde. */
export const VITESSES = { cascade: 12, lumieres: 2.5, etoiles: 2, fumees: 5 } as const;

/** Les fumées peintes au-dessus des cheminées de gauche (relevées sur la vue faite avec Canva). */
const FUMEES = [
  { x: 25, y: 5, w: 26, h: 37 },
  { x: 66, y: 34, w: 19, h: 35 },
];
const FUMEE = ['#6655bb', '#8899ee', '#99bbee', '#bbccff', '#99bbee', '#8899ee'];

type Famille = (r: number, g: number, b: number) => boolean;

/**
 * Un pixel de l'image est-il de cette famille ? (Hors image : noir.) La réponse ne dépend que de sa teinte :
 * elle se calcule une fois par registre de la palette, puis se lit dans une table.
 */
function lecteur(image: ImageIndexee) {
  const { largeur, hauteur, registres, palette } = image;
  const teintes = palette.map(rgb);
  return (famille: Famille): ((x: number, y: number) => boolean) => {
    const table = Uint8Array.from(teintes, (c) => (famille(...c) ? 1 : 0));
    const dehors = famille(0, 0, 0);
    return (x, y) => (x < 0 || y < 0 || x >= largeur || y >= hauteur ? dehors : table[registres[y * largeur + x]] === 1);
  };
}

/** Les pixels de verre d'une fenêtre de cette largeur, un octet chacun. */
function masqueDuVerre(largeur: number, hauteur: number): Uint8Array {
  const verre = new Uint8Array(largeur * hauteur);
  for (const c of tousLesCarreaux(largeur))
    for (let y = Math.max(0, c.y); y < Math.min(hauteur, c.y + c.h); y++) verre.fill(1, y * largeur + Math.max(0, c.x), y * largeur + Math.min(largeur, c.x + c.w));
  return verre;
}

const decalerZone = (z: { x: number; y: number; w: number; h: number }, ox: number) => ({ ...z, x: z.x + ox });
const tousLesCarreaux = (largeur: number) => {
  const ox = largeur > 320 ? Math.floor((largeur - 320) / 2) : 0;
  return ox === 0 ? CARREAUX : [...carreauxDesCotes(largeur), ...CARREAUX.map((c) => ({ ...c, x: c.x + ox }))];
};

export function cyclesDeLaFenetre(image: ImageIndexee): Cycle[] {
  const { largeur, hauteur } = image;
  const ox = largeur > 320 ? Math.floor((largeur - 320) / 2) : 0;
  const cascade = decalerZone(ZONE_CASCADE, ox);
  const sapin = decalerZone(ZONE_SAPIN, ox);
  const fumees = FUMEES.map((z) => decalerZone(z, ox));
  const verre = masqueDuVerre(largeur, hauteur);
  const est = lecteur(image);
  const [aiguille, lumiere, nuit, brille] = [est(FAMILLES.aiguille), est(FAMILLES.lumiere), est(FAMILLES.nuit), est(FAMILLES.point)];

  // Une lumière du sapin : un pixel vif, avec des aiguilles tout près (les câbles et la neige n'en ont pas).
  const presDesAiguilles = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (aiguille(x + dx, y + dy)) return true;
    return false;
  };
  const estLumiere = (x: number, y: number) => dansRect(sapin, x, y) && lumiere(x, y) && presDesAiguilles(x, y);
  // Chaque lumière (une petite tache de pixels) clignote à son heure.
  const taches = numeroterTaches(largeur, hauteur, estLumiere);

  // Une étoile : une petite tache claire (six pixels au plus) sur le verre, dans le haut, entourée de nuit de tous côtés.
  const point = (x: number, y: number) => y <= 110 && verre[y * largeur + x] === 1 && !dansRect(sapin, x, y) && !nuit(x, y) && brille(x, y);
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
          if (v !== n && !nuit(x + dx, y + dy)) entoure = false;
        }
      }
      dansLaNuit.set(n, entoure);
    }
  }
  const estEtoile = (x: number, y: number) => {
    const n = points[y * largeur + x];
    return n > 0 && (taille.get(n) ?? 99) <= 6 && dansLaNuit.get(n) === true;
  };

  return [
    {
      rampe: EAU,
      couleurs: (r, g, b) => (FAMILLES.ecume(r, g, b) ? 1 + placeSelonClarte(r, g, b, 3, 150, 240) : undefined),
      vitesse: VITESSES.cascade,
      zone: (x, y) => dansRect(cascade, x, y),
      // Les bandes descendent ; chaque filet a son retard, pour que l'eau tombe en filets et non en marches.
      decalage: (x, y) => -Math.floor((y + Math.floor(bruit(Math.floor(x / FILET), 7) * 2 * BANDE)) / BANDE),
    },
    {
      rampe: LUMIERES,
      couleurs: () => 0,
      vitesse: VITESSES.lumieres,
      zone: estLumiere,
      decalage: (x, y) => Math.floor(bruit(taches[y * largeur + x], 11) * LUMIERES.length * 4),
    },
    {
      rampe: ETOILES,
      couleurs: () => 0,
      vitesse: VITESSES.etoiles,
      zone: estEtoile,
      decalage: (x, y) => Math.floor(bruit(points[y * largeur + x], 13) * ETOILES.length * 4),
    },
    // Les fumées des cheminées montent : leurs teintes lilas tournent vers le haut.
    ...fumees.map(
      (zone): Cycle => ({
        rampe: FUMEE,
        couleurs: (r, g, b) => (FAMILLES.fumee(r, g, b) ? 1 + placeSelonClarte(r, g, b, 3, 100, 220) : undefined),
        vitesse: VITESSES.fumees,
        zone: (x, y) => dansRect(zone, x, y),
        decalage: (x, y) => Math.floor(y / 3) + Math.floor(bruit(x, 61) * 2),
      }),
    ),
  ];
}

/**
 * Le ciel visible derrière la vitre (sur les 320 colonnes centrales, où file l'étoile filante) : pour chaque colonne de verre,
 * ce qui est au-dessus de la ligne des toits, du château et du sapin.
 */
export function masqueDuCiel(image: ImageIndexee): Uint8Array {
  const { largeur, hauteur } = image;
  const ox = largeur > 320 ? Math.floor((largeur - 320) / 2) : 0;
  const nuit = lecteur(image)(FAMILLES.nuit);
  const masque = new Uint8Array(320 * hauteur);
  for (const c of CARREAUX) {
    for (let x = c.x; x < c.x + c.w; x++) {
      let commence = false;
      let trou = 0;
      for (let y = c.y; y < c.y + c.h; y++) {
        if (nuit(x + ox, y)) {
          for (let k = 0; k <= trou; k++) masque[(y - k) * 320 + x] = 1;
          commence = true;
          trou = 0;
        } else if (!commence) {
          if (y - c.y > 6) break;
        } else if (++trou > 3) break;
      }
    }
  }
  return masque;
}

/**
 * Les fenêtres de la ville : chaque petite tache de lumière chaude sur le verre (hors du sapin et de la cascade)
 * reçoit son heure d'allumage. Avant, elle prend la teinte d'une vitre éteinte.
 */
export const FENETRES_DE_LA_VILLE = {
  eteinte: '#2a1a44',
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
  const { largeur, hauteur } = image;
  const ox = largeur > 320 ? Math.floor((largeur - 320) / 2) : 0;
  const sapin = decalerZone(ZONE_SAPIN, ox);
  const cascade = decalerZone(ZONE_CASCADE, ox);
  const verre = masqueDuVerre(largeur, hauteur);
  const chaude = lecteur(image)(FAMILLES.fenetre);
  const estFenetre = (x: number, y: number) =>
    chaude(x, y) && verre[y * largeur + x] === 1 && !dansRect(sapin, x, y) && !dansRect(cascade, x, y);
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

/** Le copper du ciel : en haut des carreaux, les bleus de la nuit foncent, ligne par ligne, jusqu'à leur teinte de l'image. */
export const CIEL_COPPER = { haut: 8, bas: 72, profondeur: rgb('#000018'), force: 0.55 } as const;

export function copperDeLaFenetre(palette: readonly string[]): Copper {
  const nuits = palette.map((hex, i) => [i, rgb(hex)] as const).filter(([, c]) => FAMILLES.nuit(...c));
  const lignes: Map<number, Rgb>[] = [];
  for (let y = CIEL_COPPER.haut; y <= CIEL_COPPER.bas; y++) {
    const part = CIEL_COPPER.force * (1 - (y - CIEL_COPPER.haut) / (CIEL_COPPER.bas - CIEL_COPPER.haut));
    lignes.push(new Map(nuits.map(([i, c]) => [i, melanger(c, CIEL_COPPER.profondeur, part)])));
  }
  return (y) => (y >= CIEL_COPPER.haut && y <= CIEL_COPPER.bas ? lignes[y - CIEL_COPPER.haut] : undefined);
}
