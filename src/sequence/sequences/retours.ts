import type { Halte } from '../../jeu/progression';
import type { Sequence } from '../types';

/**
 * S4, S5 et S6 : les retours dans la chambre après chaque épreuve de Noël
 * (docs/sequences.md, « S2 à S7 », 14 secondes chacun).
 *
 * Tous suivent le même rythme :
 * 1. `fragment` (4 s) : la dernière image de l'épreuve ; la lueur se détache et monte vers le blanc.
 * 2. `chambre` (8 s) : la lumière entre par la fenêtre jusqu'au cœur du chat ; les couleurs reviennent (`grisDe` de src/passage/regard.ts) ; la ligne du chat.
 * 3. `regard` (2 s) : le chat tourne la tête vers le poste ; fondu au noir.
 *
 * Les trois lignes sont celles validées par Mathieu le 21 décembre 2026.
 */

interface ReglageDeRetour {
  nom: string;
  image: string;
  ligne: string;
  fenetre: { x: number; y: number };
  chat: { x: number; y: number; coeurX?: number; coeurY: number };
  poses: readonly { pas: number; pose: string }[];
  poseRegardDepart: string;
  lueurDerriere?: boolean;
}

function construireRetour(r: ReglageDeRetour): Sequence {
  const coeurX = r.chat.coeurX ?? r.chat.x;
  return {
    nom: r.nom,
    musiqueContinue: true,
    plans: [
      {
        nom: 'fragment',
        duree: 200,
        entree: 'coupe',
        sortie: 'blanc',
        couches: [{ image: r.image, x: 0, y: 0, capture: true }],
        effets: [
          {
            type: 'lueur',
            x: 228,
            y: 120,
            xFin: 228,
            yFin: 22,
            debut: 20,
            fin: 165,
            rayon: 12,
            rayonFin: 34,
            force: 0.9,
          },
        ],
        sons: [{ pas: 5, son: 'cloche' }],
      },
      {
        nom: 'chambre',
        duree: 400,
        entree: 'blanc',
        sortie: 'coupe',
        couches: [{ image: r.image, x: 0, y: 0 }],
        lutins: [
          {
            nom: 'chat',
            ancre: 'pieds',
            x: r.chat.x,
            y: r.chat.y,
            moments: r.poses,
          },
        ],
        effets: [
          { type: 'couleurs', debut: 55, duree: 95, garderChaudes: true },
          {
            type: 'lueur',
            x: r.fenetre.x,
            y: r.fenetre.y,
            xFin: coeurX,
            yFin: r.chat.coeurY,
            debut: 15,
            fin: 95,
            rayon: 16,
            rayonFin: r.lueurDerriere ? 16 : 9,
            force: r.lueurDerriere ? 0.72 : 0.6,
            respiration: 0.12,
            derriere: r.lueurDerriere,
          },
        ],
        lignes: [{ pas: 140, texte: r.ligne, qui: 'chat' }],
      },
      {
        nom: 'regard',
        duree: 100,
        entree: 'coupe',
        sortie: 'noir',
        couches: [{ image: r.image, x: 0, y: 0 }],
        lutins: [
          {
            nom: 'chat',
            ancre: 'pieds',
            x: r.chat.x,
            y: r.chat.y,
            moments: [
              { pas: 0, pose: r.poseRegardDepart },
              { pas: 25, pose: 'chat/tete-gauche' },
            ],
          },
        ],
        effets: [
          {
            type: 'lueur',
            x: r.chat.x - 4,
            y: r.chat.coeurY,
            rayon: 9,
            force: 0.55,
          },
        ],
      },
    ],
  };
}

/** S4 : après les étangs (la toupie sur le tapis). */
export const RETOUR_ETANGS: Sequence = construireRetour({
  nom: 'retour-etangs',
  image: 'retours/etangs',
  ligne: 'Il a ri. Tu as entendu ?',
  fenetre: { x: 220, y: 18 },
  chat: { x: 266, y: 152, coeurX: 262, coeurY: 135 },
  poses: [
    { pas: 0, pose: 'chat/trois-quarts' },
    { pas: 95, pose: 'chat/coeur-demi' },
    { pas: 160, pose: 'chat/tete-gauche' },
    { pas: 290, pose: 'chat/coeur-demi' },
  ],
  poseRegardDepart: 'chat/coeur-demi',
});

/** S5 : après la plaine (le dinosaure couché, les lampes allumées). */
export const RETOUR_PLAINE: Sequence = construireRetour({
  nom: 'retour-plaine',
  image: 'retours/plaine',
  ligne: 'Il dort. Parle bas.',
  fenetre: { x: 220, y: 26 },
  chat: { x: 280, y: 154, coeurX: 274, coeurY: 145 },
  poses: [{ pas: 0, pose: 'chat/couche' }],
  poseRegardDepart: 'chat/couche',
});

/** S6 : après l'évasion (la navette sur le rebord de la fenêtre, le matin). */
export const RETOUR_EVASION: Sequence = construireRetour({
  nom: 'retour-evasion',
  image: 'retours/evasion',
  ligne: 'Encore un peu. Je garde la place.',
  fenetre: { x: 284, y: 16 },
  chat: { x: 278, y: 144, coeurX: 278, coeurY: 126 },
  poses: [{ pas: 0, pose: 'chat/dos' }],
  poseRegardDepart: 'chat/dos',
  lueurDerriere: true,
});

/** Associe chaque épreuve de Noël à sa séquence de retour. */
export const SEQUENCE_DE_RETOUR: Partial<Record<Halte, string>> = {
  etangs: 'retour-etangs',
  plaine: 'retour-plaine',
  evasion: 'retour-evasion',
};
