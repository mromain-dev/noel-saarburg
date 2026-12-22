import { ORDRE_MAX } from './carreaux';
import { adoucir, niveauGivre } from './givre';
import { MESURE } from './musique';

/**
 * Le minutage de l'écran de la fenêtre, en secondes depuis son début (storyboard, plans 4 à 6 ; voir docs/storyboard.md).
 * Tout est calculé à partir du temps : la même seconde donne toujours la même image.
 *
 *   plan 4, la fenêtre    0 à 24 s : fondu depuis la vitre vue du dehors, le givre recule, les fenêtres s'allument,
 *                                    le porteur traverse le pont, le garçon apparaît, l'étoile filante, le vœu ;
 *   plan 5, minuit       24 à 51 s : douze coups, le sourire, le garçon s'efface, les ondes, le givre s'illumine ;
 *   plan 6, le titre     51 à 60 s : le titre s'écrit au doigt dans le givre ; l'écran titre prend alors la suite
 *                                    (src/menu/). Quand on le quitte, 61 à 63 s : le givre recouvre tout.
 */

/** Une mesure de la musique (3 temps à 80 battements par minute) : l'écart entre deux coups de minuit. */
export { MESURE };
export const COUPS = 12;

export const TEMPS = {
  /** Fin du fondu depuis la vitre vue du dehors (fin de la montée). */
  fondu: 1.2,
  /** Le givre commence à fondre, carreau par carreau. */
  degivrage: 1.5,
  /** Le porteur de sapin sort de derrière le montant. */
  porteur: 5,
  /** Le garçon apparaît devant la fenêtre. */
  garconApparait: 12,
  garconVisible: 15,
  /** L'étoile filante passe au-dessus du château, au début d'une mesure : la musique fait tomber une pluie de notes. */
  etoile: 19.5,
  /** Le porteur lève la tête vers la fenêtre. */
  regard: 23,
  /** Premier coup de minuit. */
  minuit: 24,
  /** Le garçon s'efface ; l'empreinte de sa main reste sur la vitre. */
  garconSefface: 26,
  garconParti: 29,
  /** Au cinquième coup, le givre repousse et s'illumine. */
  illumination: 24 + 4 * MESURE,
  /** Le douzième coup. */
  dernierCoup: 24 + 11 * MESURE,
  /** Les ondes se calment, les couleurs du givre s'éteignent. */
  finDuCalme: 51,
  /** Le titre s'écrit au doigt dans le givre. */
  titre: 51.3,
  titreEcrit: 58.6,
  /** L'intro s'arrête là : l'écran titre garde cette image, et y pose son menu. */
  ecranTitre: 60,
  /** Quand on quitte l'écran titre, le givre recouvre les lettres et l'empreinte. */
  regivrage: 61,
  fin: 63,
} as const;

/** La fin de l'intro : le titre est écrit, l'écran titre commence. */
export const FIN_INTRO = TEMPS.ecranTitre;
/** La fin de tout : le givre a tout recouvert (à la sortie de l'écran titre). */
export const FIN_SEQUENCE = TEMPS.fin;
export const FIN_DEGIVRAGE = TEMPS.degivrage + ORDRE_MAX * 0.9 + 2.4;
export const DUREE_ETOILE = 2.2;

const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Part de l'écran déjà passée de la vitre vue du dehors à la fenêtre vue de la pièce. */
export function fonduDEntree(t: number): number {
  return entre(t, 0, TEMPS.fondu);
}

/** L'instant du coup numéro k (1 à 12). */
export function instantDuCoup(k: number): number {
  return TEMPS.minuit + (k - 1) * MESURE;
}

/** Le nombre de coups déjà sonnés au temps t. */
export function coupsSonnes(t: number): number {
  if (t < TEMPS.minuit) return 0;
  return Math.min(COUPS, Math.floor((t - TEMPS.minuit) / MESURE) + 1);
}

/** Le temps que met un carreau à se couvrir quand le givre repousse ; ceux du bord commencent les premiers. */
const DUREE_REPOUSSE = 7;
const ECART_REPOUSSE = (TEMPS.dernierCoup - DUREE_REPOUSSE - TEMPS.illumination) / ORDRE_MAX;

/**
 * Niveau de givre d'un carreau : il fond au début ; au cinquième coup, il repousse des carreaux du bord vers le centre,
 * et couvre toute la vitre au douzième.
 */
export function givreAuTemps(ordre: number, t: number): number {
  if (t < TEMPS.illumination) return niveauGivre(ordre, t, TEMPS.degivrage);
  return adoucir((t - TEMPS.illumination - (ORDRE_MAX - ordre) * ECART_REPOUSSE) / DUREE_REPOUSSE);
}

/** Force des couleurs dans le givre (0 à 1) : elles montent au cinquième coup et s'éteignent après le douzième. */
export function illumination(t: number): number {
  return entre(t, TEMPS.illumination, TEMPS.illumination + 1) * (1 - adoucir(entre(t, TEMPS.dernierCoup, TEMPS.finDuCalme)));
}

/**
 * Les ondes de cloche, du deuxième au douzième coup : l'amplitude (en pixels) de l'ondulation de la ville derrière la vitre.
 * Tout se calme à la fin du plan 5.
 */
export function ondes(t: number): number {
  let amplitude = 0;
  for (let k = 2; k <= COUPS; k++) {
    const d = t - instantDuCoup(k);
    if (d >= 0) amplitude = Math.max(amplitude, 2.5 * Math.exp(-d * 1.3));
  }
  return amplitude * (1 - entre(t, TEMPS.dernierCoup, TEMPS.finDuCalme));
}

/**
 * La vibration de l'écran à chaque coup de minuit : un décalage de tout l'écran, en pixels, fort au premier instant
 * puis qui s'éteint en une demi-seconde. Le douzième coup secoue un peu plus.
 */
export function vibration(t: number): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (let k = 1; k <= COUPS; k++) {
    const d = t - instantDuCoup(k);
    if (d < 0 || d > 0.8) continue;
    const force = (k === COUPS ? 4 : 3) * Math.exp(-d * 6);
    x += force * Math.sin(d * 70 + k);
    y += force * 0.6 * Math.cos(d * 53 + k * 2);
  }
  return { x: Math.round(x), y: Math.round(y) };
}

/** Où en est l'étoile filante (0 à 1), ou -1 si elle n'est pas là. */
export function etoileFilante(t: number): number {
  const u = (t - TEMPS.etoile) / DUREE_ETOILE;
  return u >= 0 && u <= 1 ? u : -1;
}

/** Présence du garçon, de 0 (absent) à 1 (là) : elle se lit en tramage, pixel par pixel. */
export function presenceDuGarcon(t: number): number {
  if (t < TEMPS.garconApparait || t >= TEMPS.garconParti) return 0;
  if (t < TEMPS.garconVisible) return adoucir((t - TEMPS.garconApparait) / (TEMPS.garconVisible - TEMPS.garconApparait));
  if (t < TEMPS.garconSefface) return 1;
  return 1 - adoucir((t - TEMPS.garconSefface) / (TEMPS.garconParti - TEMPS.garconSefface));
}

/**
 * Le reflet du visage du garçon dans la vitre, un peu à droite de sa tête (vu de dos, sa tête cacherait le vrai reflet).
 * C'est son reflet : il apparaît et s'efface avec lui, au même rythme.
 * Quatre images : yeux ouverts ; mi-clos, puis fermés quand passe l'étoile filante (un vœu, jamais dit) ;
 * rouverts avec un léger sourire au premier coup de minuit.
 */
export const REFLET = {
  apparait: TEMPS.garconApparait,
  visible: TEMPS.garconVisible,
  miClos: TEMPS.etoile + 1.5,
  fermes: TEMPS.etoile + 1.9,
  sourire: TEMPS.minuit + 0.2,
  /** Part maximale de pixels montrés ; chaque pixel la module encore selon sa clarté (voir le rendu). */
  intensite: 0.95,
} as const;

/** L'image du reflet à montrer (0 à 3), ou -1 s'il n'y en a pas. */
export function imageDuReflet(t: number): number {
  if (t < REFLET.apparait || t >= TEMPS.garconParti) return -1;
  if (t < REFLET.miClos) return 0;
  if (t < REFLET.fermes) return 1;
  if (t < REFLET.sourire) return 2;
  return 3;
}

/** Part de pixels du reflet qu'on voit (tramage), de 0 à REFLET.intensite : celle du garçon, un peu plus pâle. */
export function presenceDuReflet(t: number): number {
  if (imageDuReflet(t) < 0) return 0;
  return REFLET.intensite * presenceDuGarcon(t);
}

/**
 * L'empreinte de la main : de la buée quand le garçon s'efface ; puis, quand le givre repousse, elle reste nette,
 * une petite main de verre clair au milieu du givre, jusqu'à ce que le givre la recouvre à la fin.
 */
export function empreinte(t: number): 'aucune' | 'buee' | 'nette' {
  if (t < TEMPS.garconSefface) return 'aucune';
  return t < TEMPS.illumination ? 'buee' : 'nette';
}

/** L'épaisseur du givre après le douzième coup : il se referme (0 à 1), plus un trou, une page blanche pour le titre. */
export function givreEpais(t: number): number {
  return adoucir(entre(t, TEMPS.dernierCoup, TEMPS.finDuCalme));
}


/** Part du titre et de l'empreinte déjà recouverte par le givre, à la toute fin (0 à 1). */
export function recouvrement(t: number): number {
  return adoucir(entre(t, TEMPS.regivrage, TEMPS.fin - 0.4));
}

/** L'empreinte de la main du garçon sur la vitre, en buée. Coin haut gauche à l'écran. */
export const EMPREINTE = {
  x: 124,
  y: 194,
  forme: [
    '...x..x.x...',
    '..xx.xx.xx..',
    '..xx.xx.xx.x',
    '..xx.xx.xx.x',
    '..xxxxxxxxxx',
    'x.xxxxxxxxxx',
    'xxxxxxxxxxx.',
    '.xxxxxxxxxx.',
    '..xxxxxxxxx.',
    '..xxxxxxxx..',
    '...xxxxxx...',
  ],
} as const;
