import { describe, expect, it } from 'vitest';
import { type Dialogue, type Effet, type Monde, defauts, depart, repondre, reponsesVisibles, tient } from '../src/jeu/dialogue';

/** Un petit monde pour les essais : des objets et des drapeaux dans des ensembles. */
function monde(objets: string[] = [], drapeaux: string[] = []): Monde & { objets: Set<string>; drapeaux: Set<string>; effets: Effet[] } {
  const m = {
    objets: new Set(objets),
    drapeaux: new Set(drapeaux),
    effets: [] as Effet[],
    possede: (o: string) => m.objets.has(o),
    drapeau: (n: string) => m.drapeaux.has(n),
    appliquer: (e: Effet) => {
      m.effets.push(e);
      if (e.type === 'donner') m.objets.add(e.objet);
      if (e.type === 'prendre') m.objets.delete(e.objet);
      if (e.type === 'drapeau') m.drapeaux.add(e.nom);
    },
  };
  return m;
}

const BON: Dialogue = {
  departs: [{ vers: 'apres', si: { drapeau: 'vu' } }, { vers: 'debut' }],
  noeuds: {
    debut: {
      replique: 'Bonjour.',
      reponses: [
        { texte: 'Donne.', vers: 'apres', si: { possede: 'piece', sansDrapeau: 'vu' }, effets: [{ type: 'prendre', objet: 'piece' }, { type: 'donner', objet: 'pain' }, { type: 'drapeau', nom: 'vu' }] },
        { texte: 'Au revoir.', vers: null },
      ],
    },
    apres: { replique: 'Merci.', reponses: [{ texte: 'Au revoir.', vers: null }] },
  },
};

describe('le moteur des dialogues', () => {
  it('les conditions : objet possédé ou non, drapeau posé ou non, toutes ensemble', () => {
    const m = monde(['piece'], ['vu']);
    expect(tient(undefined, m)).toBe(true);
    expect(tient({ possede: 'piece' }, m)).toBe(true);
    expect(tient({ manque: 'piece' }, m)).toBe(false);
    expect(tient({ drapeau: 'vu' }, m)).toBe(true);
    expect(tient({ sansDrapeau: 'vu' }, m)).toBe(false);
    expect(tient({ possede: 'piece', sansDrapeau: 'vu' }, m)).toBe(false);
  });

  it('commence au premier départ dont la condition tient', () => {
    expect(depart(BON, monde())).toBe('debut');
    expect(depart(BON, monde([], ['vu']))).toBe('apres');
  });

  it('une réponse cachée ne se choisit pas ; une réponse choisie applique ses effets dans l’ordre', () => {
    const sans = monde();
    expect(reponsesVisibles(BON, 'debut', sans).map((r) => r.texte)).toEqual(['Au revoir.']);
    expect(repondre(BON, 'debut', 1, sans)).toBeUndefined();
    const avec = monde(['piece']);
    expect(repondre(BON, 'debut', 0, avec)).toBe('apres');
    expect(avec.effets.map((e) => e.type)).toEqual(['prendre', 'donner', 'drapeau']);
    expect([...avec.objets]).toEqual(['pain']);
    // Le drapeau posé, la réponse disparaît : l'échange n'a lieu qu'une fois.
    expect(reponsesVisibles(BON, 'debut', avec).map((r) => r.texte)).toEqual(['Au revoir.']);
    expect(repondre(BON, 'apres', 0, avec)).toBeNull();
  });

  it('un bon dialogue n’a aucun défaut', () => {
    expect(defauts(BON)).toEqual([]);
  });

  it('trouve les défauts : nœud absent, hors d’atteinte, sans réponse toujours visible, sans sortie', () => {
    const mauvais: Dialogue = {
      departs: [{ vers: 'a' }],
      noeuds: {
        a: { replique: '.', reponses: [{ texte: '.', vers: 'b' }, { texte: '.', vers: 'absent' }] },
        b: { replique: '.', reponses: [{ texte: '.', vers: 'a' }] },
        c: { replique: '.', reponses: [{ texte: '.', vers: null, si: { possede: 'x' } }] },
      },
    };
    const d = defauts(mauvais).join('\n');
    expect(d).toContain('nœud absent : absent');
    expect(d).toContain("hors d'atteinte : c");
    expect(d).toContain('c : aucune réponse toujours visible');
    expect(d).toContain('a : aucune sortie');
    expect(d).toContain('b : aucune sortie');
  });
});
