import { describe, expect, it } from 'vitest';
import { CASES_D_INVENTAIRE, type Regles, ajouter, inventaireVide, objetEnMain, possede, prendreEnMain, retirer, sortes } from '../src/jeu/inventaire';

const REGLES: Regles = { lettre: { max: 1, garde: true }, neige: { max: 6 } };

describe('l’inventaire (commun à tout le jeu)', () => {
  it('a huit cases, vides au départ, les mains vides', () => {
    const inv = inventaireVide();
    expect(inv.cases).toHaveLength(CASES_D_INVENTAIRE);
    expect(CASES_D_INVENTAIRE).toBe(8);
    expect(inv.cases.every((c) => c === null)).toBe(true);
    expect(objetEnMain(inv)).toBeNull();
  });

  it('un objet gardé ne peut pas sortir', () => {
    const inv = inventaireVide();
    ajouter(inv, 'lettre', REGLES);
    expect(retirer(inv, 'lettre', REGLES)).toBe(false);
    expect(possede(inv, 'lettre')).toBe(1);
  });

  it('empile jusqu’au maximum, refuse au-delà sans rien changer', () => {
    const inv = inventaireVide();
    for (let i = 0; i < 6; i++) expect(ajouter(inv, 'neige', REGLES)).toBe('ajoute');
    const avant = structuredClone(inv);
    expect(ajouter(inv, 'neige', REGLES)).toBe('pile-pleine');
    expect(inv).toEqual(avant);
    expect(possede(inv, 'neige')).toBe(6);
    expect(sortes(inv)).toEqual(['neige']);
  });

  it('une neuvième sorte d’objet est refusée sans rien perdre', () => {
    const inv = inventaireVide();
    for (let i = 0; i < 8; i++) expect(ajouter(inv, `objet-${i}`, REGLES)).toBe('ajoute');
    const avant = structuredClone(inv);
    expect(ajouter(inv, 'objet-9', REGLES)).toBe('inventaire-plein');
    expect(inv).toEqual(avant);
    // Une sorte déjà là s'empile encore.
    expect(ajouter(inv, 'neige', REGLES)).toBe('inventaire-plein');
  });

  it('retirer libère la case et vide les mains si l’objet y était', () => {
    const inv = inventaireVide();
    ajouter(inv, 'cle', REGLES);
    ajouter(inv, 'neige', REGLES, 2);
    expect(prendreEnMain(inv, 1)).toBe(true);
    expect(objetEnMain(inv)).toBe('neige');
    expect(retirer(inv, 'neige', REGLES)).toBe(true);
    expect(objetEnMain(inv)).toBe('neige');
    expect(retirer(inv, 'neige', REGLES, 2)).toBe(false);
    expect(retirer(inv, 'neige', REGLES)).toBe(true);
    expect(inv.cases[1]).toBeNull();
    expect(objetEnMain(inv)).toBeNull();
    expect(retirer(inv, 'absent', REGLES)).toBe(false);
    // Une case vide ne se prend pas en main ; la clé garde sa case.
    expect(prendreEnMain(inv, 1)).toBe(false);
    expect(inv.cases[0]).toEqual({ objet: 'cle', nombre: 1 });
  });
});
