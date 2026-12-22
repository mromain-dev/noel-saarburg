import { PAS } from '../../config';
import { DUREE_DE_LA_LETTRE } from '../../fin/lettre';
import { DEBUT_DU_MENU, MORCEAU_DE_L_INTRO, ORDRE_DU_MENU } from '../../ouverture/musique';
import type { Sequence } from '../types';

/**
 * S8, la fin (docs/sequences.md, « S8 »).
 * 1. `coeur` (10 s) : la lumière entière se pose sur le cœur du chat, qui ferme doucement les yeux.
 * 2. `chambre-lumiere` (12 s) : un éclat part du chat, la chambre retrouve toutes ses couleurs, les ombres se défont en neige.
 * 3a. `mains` (4 s) : les mains de l'homme tiennent la même feuille.
 * 3b. `lettre` : la seconde lettre en vectoriel (réutilise `RenduDeLaSecondeLettre` de src/fin/, lot E4).
 * 4. `saarburg` (10 s) : le quai au matin, la neige, Peter reprend son sapin ; le chat cligne des yeux à la fenêtre ouverte.
 *
 * Puis le générique. Les lignes du chat et la seconde lettre sont celles de Mathieu (21 décembre 2026).
 */
export const SEQUENCE_FIN: Sequence = {
  nom: 'fin',
  autoriseRevelation: true,
  sansSaut: true,
  musique: {
    fichier: MORCEAU_DE_L_INTRO,
    ordre: ORDRE_DU_MENU,
    temps: DEBUT_DU_MENU,
    fondu: 2,
    volume: 0.55,
  },
  plans: [
    // Plan 1 : le cœur du chat reçoit la lumière entière ; ses yeux se ferment paisiblement (10 s).
    {
      nom: 'coeur',
      duree: 500,
      entree: 'noir',
      sortie: 'blanc',
      couches: [{ image: 'fin/coeur', x: 0, y: 0 }],
      effets: [
        {
          type: 'lueur',
          x: 228,
          y: 138,
          xFin: 236,
          yFin: 108,
          debut: 40,
          fin: 300,
          rayon: 18,
          rayonFin: 36,
          force: 0.85,
          respiration: 0.08,
        },
        {
          type: 'paupiere',
          yeux: [
            { x: 200, y: 38, rx: 13, ry: 13 },
            { x: 254, y: 38, rx: 13, ry: 13 },
          ],
          sens: 'ferme',
          debut: 220,
          duree: 85,
          couleurPeau: '#4e5260',
        },
      ],
      lignes: [{ pas: 90, texte: 'Pose-la là. Doucement.', qui: 'chat' }],
    },
    // Plan 2 : la chambre inondée de lumière ; un éclat part du chat, les ombres aux coins se défont en neige (12 s).
    {
      nom: 'chambre-lumiere',
      duree: 600,
      entree: 'blanc',
      sortie: 'blanc',
      couches: [{ image: 'fin/chambre-lumiere', x: -144, y: 0, glisse: { dx: 144, dy: 0 } }],
      effets: [
        {
          type: 'eclat',
          x: 478,
          y: 96,
          couche: 0,
          debut: 15,
          duree: 160,
        },
        {
          type: 'ombres-neige',
          debut: 55,
          duree: 380,
          graine: 1986,
        },
      ],
      lignes: [{ pas: 160, texte: 'Je savais que tu viendrais.', qui: 'chat' }],
    },
    // Plan 3a : les mains de l'homme tiennent la feuille vierge avant l'écriture (4 s).
    {
      nom: 'mains',
      duree: 200,
      entree: 'blanc',
      sortie: 'blanc',
      couches: [{ image: 'fin/mains', x: 0, y: 0 }],
      sons: [{ pas: 25, son: 'papier' }],
    },
    // Plan 3b : la seconde lettre en vectoriel (`RenduDeLaSecondeLettre`, gère ses propres fondus au blanc).
    {
      nom: 'lettre',
      duree: Math.round(DUREE_DE_LA_LETTRE / PAS),
      entree: 'coupe',
      sortie: 'coupe',
      couches: [],
      secondeLettre: true,
    },
    // Plan 4 : Saarburg au matin de Noël ; la neige légère et un doux clignement du chat à la fenêtre ouverte (10 s).
    {
      nom: 'saarburg',
      duree: 500,
      entree: 'blanc',
      sortie: 'noir',
      couches: [{ image: 'fin/saarburg', x: 0, y: 0 }],
      effets: [
        {
          type: 'neige',
          densite: 0.45,
          vent: 4,
          souffle: 4,
          tient: false,
          graine: 2026,
        },
        {
          type: 'paupiere',
          yeux: [
            { x: 356, y: 27, rx: 1.1, ry: 1.1 },
            { x: 359, y: 27, rx: 1.1, ry: 1.1 },
          ],
          sens: 'cligne',
          debut: 220,
          duree: 24,
          couleurPeau: '#5a4f58',
        },
      ],
    },
  ],
};
