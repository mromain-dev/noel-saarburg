import { ORDRE_MAX } from './carreaux';
import { adoucir, niveauGivre } from './givre';

/**
 * Le minutage de la séquence d'ouverture, en secondes (voir docs/ouverture.md).
 * Tout est calculé à partir du temps de la séquence : la même seconde donne toujours la même image.
 */
export const TEMPS = {
  /** Le givre commence à fondre, carreau par carreau. */
  degivrage: 1,
  /** Le porteur de sapin sort de derrière le montant. */
  porteur: 3,
  /** Le garçon apparaît devant la fenêtre. */
  garconApparait: 10,
  garconVisible: 12,
  /** Le porteur lève la tête. */
  regard: 12.5,
  /** La cloche sonne au loin. */
  cloche: 13,
  /** Le garçon s'efface ; l'empreinte de sa main reste sur la vitre. */
  garconSefface: 15.5,
  garconParti: 17,
  /** Le givre revient, des bords vers le centre, et recouvre tout. */
  regivrage: 18,
} as const;

const ECART_REGIVRAGE = 0.6;
const DUREE_REGIVRAGE = 2;

export const FIN_DEGIVRAGE = TEMPS.degivrage + ORDRE_MAX * 0.9 + 2.4;
export const FIN_SEQUENCE = TEMPS.regivrage + ORDRE_MAX * ECART_REGIVRAGE + DUREE_REGIVRAGE;

/** Niveau de givre d'un carreau : il fond au début, puis revient à la fin, les carreaux du bord d'abord. */
export function givreAuTemps(ordre: number, t: number): number {
  if (t < TEMPS.regivrage) return niveauGivre(ordre, t, TEMPS.degivrage);
  return adoucir((t - TEMPS.regivrage - (ORDRE_MAX - ordre) * ECART_REGIVRAGE) / DUREE_REGIVRAGE);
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
 * Quatre images : yeux ouverts, mi-clos, fermés, puis rouverts avec un léger sourire.
 */
export const REFLET = {
  apparait: 12,
  visible: 12.8,
  miClos: 13,
  fermes: 13.4,
  sourire: 14.6,
  /** Part maximale de pixels montrés ; chaque pixel la module encore selon sa clarté (voir OuvertureScene). */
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

/** Part de pixels du reflet qu'on voit (tramage), de 0 à REFLET.intensite. */
export function presenceDuReflet(t: number): number {
  if (imageDuReflet(t) < 0) return 0;
  const entree = adoucir((t - REFLET.apparait) / (REFLET.visible - REFLET.apparait));
  const sortie = t < TEMPS.garconSefface ? 1 : 1 - adoucir((t - TEMPS.garconSefface) / (TEMPS.garconParti - TEMPS.garconSefface));
  return REFLET.intensite * entree * sortie;
}

/** L'empreinte de la main existe dès que le garçon commence à s'effacer ; le givre la recouvre ensuite. */
export function empreinteVisible(t: number): boolean {
  return t >= TEMPS.garconSefface;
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
