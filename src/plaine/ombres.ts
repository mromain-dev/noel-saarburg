/**
 * Les ombres de la plaine, sans Phaser. Voir docs/plaine.md, « Ce qu'on fait ».
 *
 * Trois sortes : le marcheur (une boule), le corbeau (une boule quand il pique : avant, il est trop haut),
 * le grand (trois boules ; il recule à chaque coup). Elles viennent des deux côtés, vers la capsule.
 * Personne n'est blessé : une ombre touchée, ou qui touche la bulle, se défait en neige.
 *
 * Le piqué du corbeau suit celui de la ville (src/ville/ennemis.ts) : il guette haut, il plonge en une demi-seconde,
 * puis il rase la neige jusqu'à la bulle. C'est pendant qu'il rase qu'une boule l'atteint.
 *
 * La mémoire : les ombres viennent de la réserve fixe de l'état ; rien n'est créé pendant un pas.
 */

import { W } from '../config';
import { CORBEAU as CORBEAU_DE_LA_VILLE } from '../ville/ennemis';
import { CAPSULE, DEFAIRE, type EtatDeLaPlaine, type Ombre, tirer, tirerEntre } from './etat';
import { MOMENTS, type SorteDOmbre } from './veilles';

/** Les mesures de chaque sorte, en pixels du monde et en pas fixes. */
export const OMBRE = {
  marcheur: {
    /** 20 × 40, une silhouette à chapeau. */
    demiLargeur: 10,
    hauteur: 40,
    /** Elle vient vers le dinosaure à 25 pixels par seconde (en plus de son pas à lui). */
    vitesse: 0.5,
    boules: 1,
  },
  corbeau: {
    /** 24 × 16. */
    demiLargeur: 12,
    hauteur: 16,
    /** Il vient haut, à 40 pixels par seconde. */
    vitesse: 0.8,
    /** Sa hauteur de vol : trop haut pour une boule. */
    haut: 120,
    /** Il pique quand il arrive à cette distance du dinosaure. */
    distanceDuPique: 100,
    /** Le piqué dure ce temps, comme le plongeon des corbeaux de la ville. */
    pique: CORBEAU_DE_LA_VILLE.plongee,
    /** Le bas du piqué : à cette distance du dinosaure, à cette hauteur ; puis il rase vers la bulle. */
    basX: 64,
    basZ: 54,
    /** Il rase à 30 pixels par seconde. */
    rase: 0.6,
    boules: 1,
  },
  grand: {
    /** 40 × 56, lent et large. */
    demiLargeur: 20,
    hauteur: 56,
    vitesse: 0.25,
    boules: 3,
    /** Il recule de 30 pixels à chaque boule, en un tiers de seconde. */
    recul: 30,
    dureeDuRecul: 16,
  },
} as const;

/** Elles apparaissent juste hors de l'écran, qui suit le dinosaure (`W` de large). */
export const ENTREE = Math.floor(W / 2) + 24;

/** Le milieu vertical d'une ombre (pour viser), au-dessus de la neige. */
export function milieu(o: Ombre): number {
  return o.sorte === 'corbeau' ? o.z : OMBRE[o.sorte].hauteur / 2;
}

/** L'ombre est-elle là, et menace-t-elle encore la bulle ? */
export function menace(o: Ombre): boolean {
  return o.etat === 'vient' || o.etat === 'pique' || o.etat === 'rase' || o.etat === 'recule';
}

/** Une ombre libre dans la réserve, ou null si toutes sont prises. */
function libre(etat: EtatDeLaPlaine): Ombre | null {
  const ombres = etat.ombres;
  for (let i = 0; i < ombres.length; i++) if (ombres[i].etat === 'absente') return ombres[i];
  return null;
}

/** Fait venir une ombre d'un côté (−1 : la gauche, l'arrière ; 1 : la droite). Rend false si la réserve est pleine. */
export function faireVenir(etat: EtatDeLaPlaine, sorte: SorteDOmbre, cote: -1 | 1): boolean {
  const o = libre(etat);
  if (!o) return false;
  o.sorte = sorte;
  o.etat = 'vient';
  o.cote = cote;
  o.x = etat.dino.x + cote * ENTREE;
  o.z = sorte === 'corbeau' ? OMBRE.corbeau.haut : 0;
  o.ecoule = 0;
  o.touches = 0;
  o.depuisX = 0;
  o.depuisZ = 0;
  o.dx = 0;
  o.dz = 0;
  o.aTouche = false;
  return true;
}

/** L'ombre se défait en neige. */
export function defaire(etat: EtatDeLaPlaine, o: Ombre, aTouche: boolean): void {
  o.etat = 'defaite';
  o.ecoule = 0;
  o.aTouche = aTouche;
  etat.evenements.ajouter('defait');
}

/** Toutes les ombres présentes se défont (l'aube, le réveil). */
export function defaireToutes(etat: EtatDeLaPlaine): void {
  const ombres = etat.ombres;
  for (let i = 0; i < ombres.length; i++) if (menace(ombres[i])) defaire(etat, ombres[i], false);
}

/** Vide la réserve, sans un bruit (la reprise). */
export function viderLesOmbres(etat: EtatDeLaPlaine): void {
  const ombres = etat.ombres;
  for (let i = 0; i < ombres.length; i++) ombres[i].etat = 'absente';
}

/**
 * Une boule touche-t-elle cette ombre ? `x`, `z` : la place de la boule. Une ombre debout se touche du pied au chapeau ;
 * le corbeau, seulement près de lui, donc quand il pique ou rase.
 */
export function boulePres(o: Ombre, x: number, z: number, rayon: number): boolean {
  if (!menace(o)) return false;
  const m = OMBRE[o.sorte];
  if (Math.abs(x - o.x) > m.demiLargeur + rayon) return false;
  if (o.sorte === 'corbeau') return Math.abs(z - o.z) <= m.hauteur / 2 + rayon;
  return z >= -rayon && z <= m.hauteur + rayon;
}

/** Une boule touche l'ombre : elle se défait, ou (le grand) recule. La boule s'arrête là. */
export function recevoirUneBoule(etat: EtatDeLaPlaine, o: Ombre): void {
  o.touches++;
  etat.evenements.ajouter('touche');
  if (o.touches >= OMBRE[o.sorte].boules) {
    defaire(etat, o, false);
    return;
  }
  // Le grand recule, loin de la capsule.
  o.etat = 'recule';
  o.ecoule = 0;
}

/** L'ombre touche la bulle : l'enfant frémit (plaine.ts), et elle se défait. */
function toucherLaBulle(etat: EtatDeLaPlaine, o: Ombre): void {
  defaire(etat, o, true);
  etat.evenements.ajouter('fremit');
}

/** Un pas d'une ombre. Elle suit le pas du dinosaure (`dino.avance`). Rend true si elle touche la bulle. */
function avancerUneOmbre(etat: EtatDeLaPlaine, o: Ombre): boolean {
  o.ecoule++;
  const pasDuDino = etat.dino.avance;
  // La distance au dinosaure, positive du côté d'où elle vient, se calcule ici même :
  // une petite fonction qui rendrait ce nombre à virgule jetterait de la mémoire à chaque pas de chaque ombre.
  const dinoX = etat.dino.x;
  switch (o.etat) {
    case 'absente':
      return false;
    case 'defaite':
      if (o.ecoule >= DEFAIRE) o.etat = 'absente';
      return false;
    case 'recule': {
      // Le grand recule un moment, puis revient.
      const g = OMBRE.grand;
      o.x += pasDuDino + o.cote * (g.recul / g.dureeDuRecul);
      if (o.ecoule >= g.dureeDuRecul) {
        o.etat = 'vient';
        o.ecoule = 0;
      }
      return false;
    }
    case 'vient': {
      if (o.sorte === 'corbeau') {
        o.x += pasDuDino - o.cote * OMBRE.corbeau.vitesse;
        if ((o.x - dinoX) * o.cote <= OMBRE.corbeau.distanceDuPique) {
          o.etat = 'pique';
          o.ecoule = 0;
          o.depuisX = (o.x - dinoX) * o.cote;
          o.depuisZ = o.z;
        }
        return false;
      }
      o.x += pasDuDino - o.cote * OMBRE[o.sorte].vitesse;
      if ((o.x - dinoX) * o.cote <= CAPSULE.porteeAuSol) {
        toucherLaBulle(etat, o);
        return true;
      }
      return false;
    }
    case 'pique': {
      // Vite d'abord, puis il ralentit en bas : une courbe, comme un oiseau qui plonge.
      const c = OMBRE.corbeau;
      const u = Math.min(1, o.ecoule / c.pique);
      const v = 1 - (1 - u) * (1 - u);
      o.x = dinoX + o.cote * (o.depuisX + (c.basX - o.depuisX) * u);
      o.z = o.depuisZ + (c.basZ - o.depuisZ) * v;
      if (u >= 1) {
        o.etat = 'rase';
        o.ecoule = 0;
      }
      return false;
    }
    case 'rase': {
      // Il file vers la bulle, en descendant doucement jusqu'à sa hauteur.
      o.x += pasDuDino - o.cote * OMBRE.corbeau.rase;
      o.z += (CAPSULE.hauteur - o.z) * 0.05;
      if ((o.x - dinoX) * o.cote <= CAPSULE.porteeEnVol) {
        toucherLaBulle(etat, o);
        return true;
      }
      return false;
    }
  }
}

/** Un pas de toutes les ombres. Rend le nombre d'ombres qui ont touché la bulle. */
export function avancerLesOmbres(etat: EtatDeLaPlaine): number {
  let touches = 0;
  const ombres = etat.ombres;
  for (let i = 0; i < ombres.length; i++) {
    const o = ombres[i];
    const x = o.x;
    const z = o.z;
    if (avancerUneOmbre(etat, o)) touches++;
    // Ce qu'elle a bougé, pour l'image entre deux pas. Une ombre qui vient d'arriver part de sa place.
    o.dx = o.etat === 'absente' ? 0 : o.x - x;
    o.dz = o.etat === 'absente' ? 0 : o.z - z;
  }
  return touches;
}

/** Les ombres présentes qui menacent encore. */
export function combienMenacent(etat: EtatDeLaPlaine): number {
  let n = 0;
  const ombres = etat.ombres;
  for (let i = 0; i < ombres.length; i++) if (menace(ombres[i])) n++;
  return n;
}

/**
 * La venue des ombres pendant une veille, d'après le tableau (veilles.ts). Appelée à chaque pas du moment en cours.
 * Une seule ombre à la fois au plus par pas ; le hasard à graine choisit la sorte, le côté et l'attente.
 */
export function faireVenirSelonLaVeille(etat: EtatDeLaPlaine): void {
  const venue = MOMENTS[etat.moment]?.venue;
  if (!venue) return;
  const t = etat.dansLeMoment;
  // Le grand, par l'arrière (la gauche : le dinosaure va vers la droite).
  if (venue.grand !== null && !etat.grandVenu && t >= venue.grand) etat.grandVenu = faireVenir(etat, 'grand', -1);
  if (t < venue.premiere || t >= MOMENTS[etat.moment].duree - venue.silenceFinal) return;
  if (etat.prochaine > 0) {
    etat.prochaine--;
    return;
  }
  const sorte = venue.sortes[Math.min(venue.sortes.length - 1, Math.floor(tirer(etat) * venue.sortes.length))];
  let cote: -1 | 1;
  if (venue.cotes === 'un') {
    // Une vague d'un côté, puis de l'autre.
    if (etat.venues > 0 && etat.venues % venue.parVague === 0) etat.cote = etat.cote === 1 ? -1 : 1;
    cote = etat.cote;
  } else cote = tirer(etat) < 0.5 ? -1 : 1;
  if (faireVenir(etat, sorte, cote)) etat.venues++;
  etat.prochaine = tirerEntre(etat, venue.intervalle, venue.ecart);
}
