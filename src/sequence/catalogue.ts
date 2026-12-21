import { SEQUENCE_ARRIVEE } from './sequences/arrivee';
import { SEQUENCE_FIN } from './sequences/fin';
import { RETOUR_ETANGS, RETOUR_EVASION, RETOUR_PLAINE } from './sequences/retours';
import type { Sequence } from './types';

/**
 * Registre des séquences jouables.
 * En P1, une petite séquence de démonstration vérifie les dessins de remplacement,
 * les fondus par la palette, le lutin du chat et la distinction de couleur entre locuteurs.
 * Les séquences de la narration s'y ajoutent aux lots P2 (arrivee), P3 (retours) et P4 (fin).
 */
export const SEQUENCE_DEMO: Sequence = {
  nom: 'demo',
  plans: [
    {
      nom: 'apercu-chat',
      duree: 200,
      entree: 'noir',
      sortie: 'noir',
      couches: [{ image: 'demo/absent', x: 0, y: 0 }],
      lutins: [
        {
          nom: 'chat',
          x: 228,
          y: 146,
          moments: [
            { pas: 0, pose: 'chat/assis-face' },
            { pas: 90, pose: 'chat/tete-gauche' },
          ],
        },
      ],
      effets: [{ type: 'neige', densite: 0.4, vent: 4, souffle: 4, tient: false }],
      lignes: [{ pas: 20, texte: 'Tu en as mis, du temps.', qui: 'chat' }],
      sons: [{ pas: 10, son: 'cloche' }],
    },
    {
      nom: 'apercu-enfant',
      duree: 200,
      entree: 'noir',
      sortie: 'noir',
      couches: [{ image: 'demo/absent-2', x: 0, y: 0 }],
      lignes: [{ pas: 20, texte: "Là-bas ! Ça brille !", qui: 'enfant' }],
      sons: [{ pas: 15, son: 'gresille' }],
    },
  ],
};

export const SEQUENCES: Record<string, Sequence> = {
  demo: SEQUENCE_DEMO,
  arrivee: SEQUENCE_ARRIVEE,
  'retour-etangs': RETOUR_ETANGS,
  'retour-plaine': RETOUR_PLAINE,
  'retour-evasion': RETOUR_EVASION,
  fin: SEQUENCE_FIN,
};

export const SEQUENCE_DEFAUT = 'arrivee';

export function sequenceParNom(nom: string | null | undefined): Sequence {
  if (nom && Object.prototype.hasOwnProperty.call(SEQUENCES, nom)) return SEQUENCES[nom];
  return SEQUENCES[SEQUENCE_DEFAUT];
}
