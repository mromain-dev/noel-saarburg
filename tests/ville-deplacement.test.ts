import { describe, expect, it } from 'vitest';
import type { Action } from '../src/input/actions';
import { DIRECTIONS, casesDuLieu, franchissable, lieuEn } from '../src/ville/carte';
import { DUREE_DU_PAS, type Evenement, avancer, tourner } from '../src/ville/deplacement';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';

/** Les événements du déplacement ; ceux des ennemis (le chien qui grogne, un corbeau) se testent dans ville-ennemis. */
const DU_DEPLACEMENT = new Set<Evenement>(['pas-dans-la-neige', 'choc', 'tourne']);

/** Joue une action, puis attend que le pas soit fini. Rend les événements du déplacement. */
function jouer(etat: EtatDeLaVille, action: Action): Evenement[] {
  const ev = avancer(etat, action);
  for (let i = 0; i < DUREE_DU_PAS; i++) ev.push(...avancer(etat, null));
  return ev.filter((e) => DU_DEPLACEMENT.has(e));
}

/** Un état sur la case (x, y), tourné vers `direction`. */
function etatEn(x: number, y: number, direction: EtatDeLaVille['direction']): EtatDeLaVille {
  return { ...etatDeDepart(), x, y, direction };
}

/**
 * Une partie enregistrée : l'action partie à chaque pas fixe (ou rien), du quai à la place.
 * Les appuis tombent n'importe quand, même pendant un glissement : ils attendent la fin du pas.
 */
const DU_QUAI_A_LA_PLACE: (Action | null)[] = (() => {
  const pas: (Action | null)[] = [];
  const appui = (a: Action, attente: number) => {
    pas.push(a);
    for (let i = 0; i < attente; i++) pas.push(null);
  };
  appui('tourner-gauche', 3);
  appui('tourner-droite', 5);
  for (let i = 0; i < 6; i++) appui('avancer', 4 + (i % 3) * 3);
  for (let i = 0; i < 2 * DUREE_DU_PAS; i++) pas.push(null);
  return pas;
})();

describe('le déplacement dans la ville', () => {
  it('avancer contre une façade ou l’eau ne déplace pas Peter et rend « choc »', () => {
    // À l'ouest du départ, une façade ; au sud, la Sarre.
    for (const direction of ['ouest', 'sud'] as const) {
      const etat = etatEn(1, 4, direction);
      expect(jouer(etat, 'avancer')).toEqual(['choc']);
      expect([etat.x, etat.y]).toEqual([1, 4]);
    }
    // Le tas de neige au nord ne se traverse pas non plus ; la porte condamnée, jamais.
    const tas = etatEn(1, 4, 'nord');
    expect(jouer(tas, 'avancer')).toEqual(['choc']);
    const porte = etatEn(4, 4, 'sud');
    expect(jouer(porte, 'avancer')).toEqual(['choc']);
    expect([porte.x, porte.y]).toEqual([4, 4]);
    // La porte de la cour est fermée tant qu'on ne l'a pas ouverte (étape 3).
    const cour = etatEn(5, 9, 'nord');
    expect(jouer(cour, 'avancer')).toEqual(['choc']);
    cour.drapeaux.porteDeLaCourOuverte = true;
    expect(jouer(cour, 'avancer')).toEqual(['pas-dans-la-neige']);
    expect([cour.x, cour.y]).toEqual([5, 8]);
  });

  it('un pas de côté aussi bute sur l’eau', () => {
    const etat = etatEn(1, 4, 'est');
    expect(jouer(etat, 'pas-droite')).toEqual(['choc']);
    expect(jouer(etat, 'pas-gauche')).toEqual(['choc']); // le tas de neige
    const pont = etatEn(5, 4, 'est');
    expect(jouer(pont, 'pas-gauche')).toEqual(['pas-dans-la-neige']);
    expect([pont.x, pont.y, pont.direction]).toEqual([5, 3, 'est']);
  });

  it('quatre quarts de tour ramènent à la direction de départ', () => {
    for (const sens of ['tourner-droite', 'tourner-gauche'] as const) {
      for (const depart of DIRECTIONS) {
        const etat = etatEn(5, 4, depart);
        const vus = new Set<string>();
        for (let i = 0; i < 4; i++) {
          expect(jouer(etat, sens)).toEqual(['tourne']);
          vus.add(etat.direction);
        }
        expect(etat.direction).toBe(depart);
        expect(vus.size).toBe(4);
        expect([etat.x, etat.y]).toEqual([5, 4]);
      }
    }
    expect(tourner('nord', 1)).toBe('est');
    expect(tourner('nord', -1)).toBe('ouest');
  });

  it('avancer puis reculer ramène à la case de départ, dans toutes les directions où l’on peut avancer', () => {
    const rue = [...casesDuLieu('place'), ...casesDuLieu('pont'), ...casesDuLieu('quai')].filter(({ x, y }) => franchissable({ drapeaux: {} }, x, y));
    let essais = 0;
    for (const { x, y } of rue) {
      for (const direction of DIRECTIONS) {
        const etat = etatEn(x, y, direction);
        if (jouer(etat, 'avancer')[0] !== 'pas-dans-la-neige') continue;
        expect([etat.x, etat.y]).not.toEqual([x, y]);
        expect(jouer(etat, 'reculer')).toEqual(['pas-dans-la-neige']);
        expect([etat.x, etat.y, etat.direction]).toEqual([x, y, direction]);
        essais++;
      }
    }
    expect(essais).toBeGreaterThan(20);
  });

  it('un pas dure 0,16 s : Peter est sur sa nouvelle case, la vue glisse, un appui pendant le glissement attend la fin', () => {
    expect(DUREE_DU_PAS).toBe(8); // 8 pas de 1/50 s
    const etat = etatEn(1, 4, 'est');
    expect(avancer(etat, 'avancer')).toEqual(['pas-dans-la-neige']);
    expect(etat.x).toBe(2);
    expect(etat.mouvement).toEqual({ dx: 1, dy: 0, ecoule: 0 });
    expect(avancer(etat, 'avancer')).toEqual([]);
    expect(etat.enAttente).toBe('avancer');
    for (let i = 0; i < DUREE_DU_PAS - 2; i++) expect(avancer(etat, null)).toEqual([]);
    expect(etat.x).toBe(2);
    // Le glissement finit : le pas en attente part aussitôt.
    expect(avancer(etat, null)).toEqual(['pas-dans-la-neige']);
    expect(etat.x).toBe(3);
  });

  it('le journal dit le lieu où l’on arrive', () => {
    const etat = etatDeDepart();
    for (let i = 0; i < 3; i++) jouer(etat, 'avancer');
    expect(lieuEn(etat.x, etat.y)).toBe('pont');
    expect(etat.journal.at(-1)).toBe('Le pont. La cascade gronde sous tes pieds.');
    for (const ligne of etat.journal) expect(ligne.length).toBeLessThanOrEqual(53);
  });

  it('une suite d’actions enregistrée mène du quai à la place, deux fois de suite au même état', () => {
    const rejouer = () => {
      const etat = etatDeDepart();
      const evenements: Evenement[][] = DU_QUAI_A_LA_PLACE.map((a) => avancer(etat, a));
      return { etat, evenements };
    };
    const a = rejouer();
    const b = rejouer();
    expect(lieuEn(a.etat.x, a.etat.y)).toBe('place');
    expect([a.etat.x, a.etat.y, a.etat.direction]).toEqual([7, 4, 'est']);
    expect(a.etat.mouvement).toBeNull();
    expect(b.etat).toEqual(a.etat);
    expect(b.evenements).toEqual(a.evenements);
    expect(a.etat.pas).toBe(DU_QUAI_A_LA_PLACE.length);
  });
});
