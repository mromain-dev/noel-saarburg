import { describe, expect, it } from 'vitest';
import { ALPHABET, CODE_DU_JEU, GRAINE_DU_JEU, codeDeLaGraine, graineDuCode } from '../src/route/code';
import { APRES_LE_DERNIER_CONTROLE, ETAPES, RAMPE, TRONCON, tracer } from '../src/route/trace';
import { generateur } from '../src/core/hasard';

/** Cent graines, tirées à graine (le test se rejoue toujours pareil). */
const CENT = (() => {
  const h = generateur(1986);
  return Array.from({ length: 100 }, () => Math.floor(h() * 2 ** 40));
})();

describe('le code de la course (src/route/code.ts)', () => {
  it('va du code à la graine et revient, sans signes qui se confondent', () => {
    expect(ALPHABET).toHaveLength(32);
    for (const s of 'OI01') expect(ALPHABET).not.toContain(s);
    for (const g of CENT) {
      const c = codeDeLaGraine(g);
      expect(c).toHaveLength(8);
      expect(graineDuCode(c)).toBe(g);
      expect(codeDeLaGraine(graineDuCode(c) as number)).toBe(c);
    }
    expect(codeDeLaGraine(GRAINE_DU_JEU)).toBe(CODE_DU_JEU);
    expect(graineDuCode('saar burg')).toBe(GRAINE_DU_JEU);
    expect(graineDuCode('SAARBUR0')).toBeNull();
    expect(graineDuCode('COURT')).toBeNull();
  });
});

describe('le tracé (src/route/trace.ts)', () => {
  it('fait de 3 000 à 4 500 mètres par étape, et entre dans les virages par une rampe', () => {
    for (const g of CENT.slice(0, 20))
      for (let e = 0; e < ETAPES.length; e++) {
        const t = tracer(g, e);
        expect(t.longueur).toBeGreaterThanOrEqual(3000);
        expect(t.longueur).toBeLessThanOrEqual(4500);
        // Aucun saut de courbure : d'un tronçon à l'autre, au plus un pas de rampe.
        let pire = 0;
        for (let i = 1; i < t.troncons; i++) pire = Math.max(pire, Math.abs(t.courbure[i] - t.courbure[i - 1]));
        expect(pire).toBeLessThanOrEqual(1.6 / RAMPE);
        expect(Math.abs(t.courbure[0])).toBe(0);
        expect(Math.abs(t.courbure[t.troncons - 1])).toBe(0);
      }
  });

  it('donne le même tracé pour le même code', () => {
    const a = tracer(GRAINE_DU_JEU, 2);
    const b = tracer(GRAINE_DU_JEU, 2);
    expect([...a.courbure]).toEqual([...b.courbure]);
    expect([...a.altitude]).toEqual([...b.altitude]);
    expect(a.bord).toEqual(b.bord);
    expect(a.dangers).toEqual(b.dangers);
    expect(a.controles).toEqual(b.controles);
    // Une autre graine, un autre tracé.
    expect([...tracer(GRAINE_DU_JEU + 1, 2).courbure]).not.toEqual([...a.courbure]);
  });

  it('respecte les réglages de chaque étape sur cent codes, et garde ses passages imposés', () => {
    for (const g of CENT)
      for (let e = 0; e < ETAPES.length; e++) {
        const r = ETAPES[e];
        const t = tracer(g, e);
        expect(t.virages.length, `virages, graine ${g}, étape ${e}`).toBe(r.virages.nombre);
        expect(t.cotes.length, `côtes, graine ${g}, étape ${e}`).toBe(r.cotes.nombre);
        const compte = (type: string) => t.dangers.filter((d) => d.type === type).length;
        expect(compte('tronc')).toBe(r.dangers.troncs);
        expect(compte('congere')).toBe(r.dangers.congeres);
        expect(compte('plaque')).toBe(r.dangers.plaques);
        expect(compte('chasse-neige')).toBe(r.dangers.chasseNeige);
        expect(t.controles).toHaveLength(r.controles);
        expect(t.controles[t.controles.length - 1]).toBe(e === ETAPES.length - 1 ? t.longueur - APRES_LE_DERNIER_CONTROLE : t.longueur);
        for (let k = 1; k < t.controles.length; k++) expect(t.controles[k] - t.controles[k - 1]).toBeGreaterThan(150);
        // Les passages imposés, tous là ; ceux qui sont droits, droits et à plat.
        expect(t.passages.map((p) => p.type)).toEqual(r.imposes.map((p) => p.type));
        for (const p of t.passages) {
          for (const d of t.dangers) if (d.type !== 'chasse-neige') expect(d.z + d.longueur <= p.debut || d.z >= p.fin).toBe(true);
          if (!p.droit) continue;
          for (let z = p.debut; z < p.fin; z += TRONCON) expect(t.courbure[Math.floor(z / TRONCON)]).toBe(0);
        }
      }
  });

  it('laisse toujours un passage à côté d’un tronc', () => {
    for (const g of CENT.slice(0, 30)) {
      const t = tracer(g, 0);
      for (const d of t.dangers.filter((d) => d.type === 'tronc')) {
        const gauche = d.x - d.largeur / 2 - -1;
        const droite = 1 - (d.x + d.largeur / 2);
        expect(Math.max(gauche, droite)).toBeGreaterThan(0.6);
      }
    }
  });
});
