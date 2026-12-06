/**
 * La radio de la route (PLAN_ROUTE.md, étape 8 et partie 4) : ce que partagent les cinq musiques (src/music/route.ts)
 * et l'écran de la route (src/scenes/RouteScene.ts). Sans Phaser et sans son : testé.
 *
 * Un seul air, rapide, en cinq couleurs : une par époque (2026, 2016, 2006, 1996, 1986). Les cinq morceaux ont
 * le même tempo, le même plan et les mêmes accords, motif par motif : un motif dure deux mesures (3,2 s).
 *
 * Le poste a trois stations (`STATIONS`, src/route/conduite.ts) : la musique de l'époque, celle de l'époque d'avant
 * (en 1986, on retombe sur 2026), et le moteur seul. Changer de station lance l'autre morceau tout de suite, au début
 * du motif où en est le premier, en fondu court : on entend le poste qui passe d'une station à l'autre.
 * Quand l'année recule, la station de l'époque change de couleur au début du motif suivant, en fondu enchaîné :
 * le même air continue, avec d'autres instruments.
 *
 * Sous la musique, le moteur tourne, discret ; sur la station du moteur seul, on n'entend plus que lui (et le vent).
 *
 * Sans import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

/** Les années des cinq étapes, dans l'ordre des étapes. */
export const EPOQUES = ['2026', '2016', '2006', '1996', '1986'] as const;

/** Les cinq morceaux (music/), un par époque. */
export const MORCEAUX = EPOQUES.map((an) => `route-${an}.mod`);

/** 150 noires par minute, vitesse 6 : une ligne dure 0,1 s. */
export const TEMPO = 150;
export const VITESSE = 6;
/** Durée d'une ligne, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;
/** À 4/4, une noire vaut 4 lignes, une mesure 16 (1,6 s). */
export const LIGNES_PAR_TEMPS = 4;
export const LIGNES_PAR_MESURE = 16;
/** Un motif : deux mesures, deux accords. Il s'arrête à la 32e ligne (effet D00), au lieu des 64 d'un motif entier. */
export const LIGNES_PAR_MOTIF = 32;
export const DUREE_DU_MOTIF = LIGNES_PAR_MOTIF * LIGNE;
/** Vingt motifs, joués dans l'ordre, puis la boucle repart au premier : 64 s. */
export const MOTIFS = 20;
export const DUREE = MOTIFS * DUREE_DU_MOTIF;

/** Le motif où en est un morceau de la radio qui joue depuis `position` secondes (0 s'il ne joue pas). */
export function ordreA(position: number | null): number {
  if (position === null || !Number.isFinite(position) || position < 0) return 0;
  return Math.floor(position / DUREE_DU_MOTIF + 1e-9) % MOTIFS;
}

/** Le début du motif `ordre`, en secondes depuis le début du morceau. */
export function tempsDeLOrdre(ordre: number): number {
  return ordre * DUREE_DU_MOTIF;
}

/** La station du moteur seul. */
export const MOTEUR_SEUL = 2;

/** Le morceau de la station `station` à l'époque `epoque` (0 : 2026, 4 : 1986) ; null pour le moteur seul. */
export function morceauDeLaStation(station: number, epoque: number): string | null {
  if (station === MOTEUR_SEUL) return null;
  const e = Math.max(0, Math.min(EPOQUES.length - 1, epoque));
  return MORCEAUX[(e + station) % MORCEAUX.length];
}

/**
 * Les fondus, en secondes : le poste passe vite d'une station à l'autre ; l'époque change en douceur ;
 * à la défaite, la radio s'efface sous le piano de l'écran « Guru Meditation » ; à la fin, elle se tait avec l'image.
 */
export const FONDUS = { entree: 0.6, station: 0.25, epoque: 1.2, silence: 1.2 } as const;

/** Le nouveau morceau de l'époque part un peu avant le début du motif suivant : un pas fixe et demi (0,03 s). */
export const AVANCE = 0.03;

/** Ce que la radio joue, d'après l'écran : le morceau lancé, sur quelle station et à quelle époque. */
export interface Radio {
  morceau: string | null;
  station: number;
  epoque: number;
  /** L'année a reculé : le motif où en était le morceau quand on l'a su. La couleur change au motif suivant. */
  attente: number | null;
}

/** Ce que le jeu demande à la radio, à ce pas : la station, l'époque, et si elle doit se taire (le compte à rebours, la défaite, le noir de la fin). */
export interface Demande {
  station: number;
  epoque: number;
  silence: boolean;
}

/** Ce que l'écran doit faire de la musique : lancer un morceau (fondu enchaîné, à l'ordre donné), l'arrêter en fondu, ou rien. */
export type ConsigneDeLaRadio = { jouer: string; fondu: number; ordre: number } | { arreter: number } | null;

export function radioEteinte(): Radio {
  return { morceau: null, station: 0, epoque: 0, attente: null };
}

/**
 * Un pas fixe de la radio. `position` : depuis combien de secondes le morceau en cours joue (null s'il ne joue pas,
 * ou si le son n'a pas démarré). Met `r` à jour et rend la consigne pour l'écran.
 */
export function avancerLaRadio(r: Radio, d: Demande, position: number | null): ConsigneDeLaRadio {
  const voulu = d.silence ? null : morceauDeLaStation(d.station, d.epoque);
  const changer = (morceau: string | null) => Object.assign(r, { morceau, station: d.station, epoque: d.epoque, attente: null });
  if (voulu === r.morceau) {
    changer(voulu);
    return null;
  }
  if (voulu === null) {
    changer(null);
    return { arreter: d.silence ? FONDUS.silence : FONDUS.station };
  }
  // La radio s'allume, ou on change de station : tout de suite, au début du motif en cours.
  if (r.morceau === null || d.station !== r.station || position === null) {
    const fondu = r.morceau === null ? FONDUS.entree : FONDUS.station;
    changer(voulu);
    return { jouer: voulu, fondu, ordre: ordreA(position) };
  }
  // L'année a reculé : la même station change de couleur au début du motif suivant (ou dès qu'on l'a passé :
  // une image lente peut sauter l'instant juste).
  const ordre = ordreA(position);
  r.attente ??= ordre;
  const proche = tempsDeLOrdre(ordre + 1) - (position % DUREE) <= AVANCE;
  if (ordre === r.attente && !proche) return null;
  const depart = ordre === r.attente ? (ordre + 1) % MOTIFS : ordre;
  changer(voulu);
  return { jouer: voulu, fondu: FONDUS.epoque, ordre: depart };
}

/**
 * Le moteur : cinq rapports, qui passent à ces parts de la pointe. Dans chaque rapport, le régime monte de 0,4 à 1 ;
 * à l'arrêt, il tourne au ralenti (0,2).
 */
export const RAPPORTS = [0, 0.16, 0.34, 0.54, 0.76, 1] as const;
export const RALENTI = 0.2;

/** Le son du moteur : sa hauteur au ralenti et à fond (Hz), et son volume sous la musique et seul. */
export const MOTEUR = { grave: 34, aigu: 150, sousLaMusique: 0.35, seul: 1 } as const;

/** Le régime du moteur (0 à 1) à la vitesse `vitesse` (m/s), pour une voiture de pointe `pointe`. */
export function regime(vitesse: number, pointe: number): number {
  const v = Math.abs(vitesse) / Math.max(1, pointe);
  if (v <= 0) return RALENTI;
  for (let k = 1; k < RAPPORTS.length; k++) {
    if (v < RAPPORTS[k] || k === RAPPORTS.length - 1) {
      const part = (v - RAPPORTS[k - 1]) / (RAPPORTS[k] - RAPPORTS[k - 1]);
      return Math.max(RALENTI, Math.min(1, 0.4 + 0.6 * part));
    }
  }
  return 1;
}

/** La hauteur du moteur (Hz) au régime `r`. */
export function hauteurDuMoteur(r: number): number {
  return MOTEUR.grave + (MOTEUR.aigu - MOTEUR.grave) * Math.max(0, Math.min(1, r));
}
