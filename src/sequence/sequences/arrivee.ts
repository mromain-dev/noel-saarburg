import { DEBUT_DU_MENU, MORCEAU_DE_L_INTRO, ORDRE_DU_MENU } from '../../ouverture/musique';
import type { Sequence } from '../types';

/**
 * S1, l'arrivée (docs/sequences.md, « S1 », 25 secondes).
 * Après la grande maison de la ville, Peter entre dans la chambre de l'enfant.
 * Le chat ouvre un œil, regarde le poste radio, et la route commence dans la lumière des phares.
 * Les lignes du chat sont celles validées par Mathieu le 21 décembre 2026.
 */
export const SEQUENCE_ARRIVEE: Sequence = {
  nom: 'arrivee',
  musique: {
    fichier: MORCEAU_DE_L_INTRO,
    ordre: ORDRE_DU_MENU,
    temps: DEBUT_DU_MENU,
    fondu: 2,
    volume: 0.55,
  },
  plans: [
    // Plan 1 : l'œil du chat s'ouvre doucement dans les mains de Peter (5 s).
    {
      nom: 'oeil',
      duree: 250,
      entree: 'noir',
      sortie: 'noir',
      couches: [{ image: 'arrivee/oeil', x: 0, y: 0 }],
      effets: [
        {
          type: 'paupiere',
          yeux: [
            { x: 194, y: 94, rx: 15, ry: 14 },
            { x: 262, y: 94, rx: 15, ry: 14 },
          ],
          sens: 'ouvre',
          decale: true,
          debut: 45,
          duree: 65,
          couleurPeau: '#3c3e48',
        },
      ],
      sons: [{ pas: 10, son: 'cloche' }],
    },
    // Plan 2 : la chambre grise, seule la fenêtre neigeuse est en couleur ; le chat est sur le lit de droite (9 s).
    {
      nom: 'chambre',
      duree: 450,
      entree: 'noir',
      sortie: 'noir',
      couches: [{ image: 'arrivee/chambre', x: 0, y: 0, glisse: { dx: -144, dy: 0 } }],
      lutins: [
        {
          nom: 'chat',
          ancre: 'pieds',
          x: 486,
          y: 158,
          couche: 0,
          moments: [
            { pas: 0, pose: 'chat/assis-face' },
            { pas: 155, pose: 'chat/tete-gauche' },
            { pas: 295, pose: 'chat/assis-face' },
            { pas: 365, pose: 'chat/assis-fermes' },
            { pas: 380, pose: 'chat/assis-face' },
          ],
        },
      ],
      effets: [
        {
          type: 'neige',
          zone: { x: 222, y: 2, l: 126, h: 98 },
          densite: 0.7,
          vent: 5,
          souffle: 4,
          tient: false,
          couche: 0,
          graine: 1986,
        },
      ],
      lignes: [{ pas: 150, texte: 'Tu en as mis, du temps.', qui: 'chat' }],
    },
    // Plan 3 : le poste radio en gros plan, le chat déjà peint à droite ; le cadran s'allume et grésille (8 s).
    {
      nom: 'poste',
      duree: 400,
      entree: 'noir',
      sortie: 'blanc',
      couches: [{ image: 'arrivee/poste', x: 0, y: 0 }],
      cycles: [
        {
          nom: 'cadran',
          zone: { x: 132, y: 44, l: 94, h: 20 },
          rampe: ['#e29e19', '#ffcc22', '#ffe066', '#ffcc22'],
          vitesse: 4,
          couleurs: 'chaudes',
        },
      ],
      effets: [
        {
          type: 'lueur',
          x: 179,
          y: 54,
          debut: 45,
          fin: 180,
          rayon: 10,
          rayonFin: 24,
          force: 0.55,
          respiration: 0.1,
        },
      ],
      sons: [{ pas: 60, son: 'gresille' }],
      lignes: [{ pas: 100, texte: "Écoute. Il t'appelle.", qui: 'chat' }],
    },
    // Plan 4 : deux phares naissent du cadran dans le blanc, vers la route (3 s).
    {
      nom: 'phares',
      duree: 150,
      entree: 'blanc',
      sortie: 'blanc',
      dureeEntree: 15,
      dureeSortie: 35,
      couches: [],
      fond: '#080c1c',
      effets: [
        {
          type: 'phares',
          debut: 10,
          duree: 120,
          x1: 210,
          x2: 246,
          y: 84,
        },
      ],
    },
  ],
};
