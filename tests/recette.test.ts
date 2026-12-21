import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ECRANS } from '../src/core/depart';
import { FIL, type Halte, finirJusqua, halteEnCours, jeuFini, partieNeuve, sauter, suivante } from '../src/jeu/progression';
import { type Coffre, garder, reprendre } from '../src/jeu/sauvegarde';
import { avancer, etatDuPassage, planDuPassage, texteDeLaDisquette } from '../src/passage/passage';
import { aUnRegard, planDuRegard } from '../src/passage/regard';
import { SCENES, existe } from '../src/scenes/fil';

/**
 * La recette (PLAN_NOEL.md, session N11) : le fil de Noël suivi d'un bout à l'autre, comme le jeu le suit.
 * Chaque épreuve a son pilote de test, qui la finit en jouant (etangs, plaine, evasion-vol, route-partie, ville-partie).
 * Ici, on vérifie ce qui les relie : la partie qui avance, la partie gardée, chaque passage, les disquettes, les regards,
 * et que chaque écran nommé par le fil est bien branché dans le jeu. Le jeu lui-même, dans un navigateur : `npm run recette`.
 */

/** Un coffre en mémoire, à la place de celui du navigateur. */
function coffreEnMemoire(): Coffre {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

interface Etape {
  halte: Halte;
  vers: Halte;
  temps: string[];
  disquette: number | null;
  regard: boolean;
}

/** Joue le fil comme `halteFinie` et `PassageScene` (src/scenes/) : chaque halte finie, la partie gardée, le passage joué jusqu'au bout. */
function jouerLeFil(): { etapes: Etape[]; coffre: Coffre } {
  const coffre = coffreEnMemoire();
  const etapes: Etape[] = [];
  let halte = halteEnCours(sauter(partieNeuve(), existe));
  for (let garde = 0; halte !== 'fin' && garde < FIL.length; garde++) {
    const avant = reprendre(coffre);
    const apres = finirJusqua(avant, halte, existe);
    expect(apres.rang, `${halte} fait avancer la partie`).toBeGreaterThan(avant.rang);
    garder(apres, coffre);
    const vers = suivante(halte, existe);
    const plan = planDuPassage(halte, vers, { existe, chambreEnImage: true });
    // Le passage se joue jusqu'au bout : le joueur appuie une fois par seconde.
    const e = etatDuPassage(plan);
    for (let pas = 0; !e.fini && pas < 50 * 60; pas++) avancer(e, pas % 50 === 0);
    expect(e.fini, `le passage ${halte} → ${vers} finit`).toBe(true);
    etapes.push({ halte, vers, temps: plan.temps.map((t) => t.nom), disquette: plan.disquette, regard: plan.temps.some((t) => t.nom === 'regard') });
    // CONTINUER, à l'écran titre, reprendrait ici.
    expect(halteEnCours(sauter(reprendre(coffre), existe))).toBe(vers);
    halte = vers;
  }
  return { etapes, coffre };
}

describe('la recette : le fil de Noël', () => {
  const { etapes, coffre } = jouerLeFil();

  it('va de la ville à la fin, par la chambre, une seule étape de la route avant chaque épreuve, les étangs, la plaine et le vol', () => {
    expect(etapes.map((x) => x.halte)).toEqual(['ville', 'chambre', 'route-1', 'etangs', 'route-4', 'plaine', 'route-5', 'evasion']);
    expect(etapes.at(-1)?.vers).toBe('fin');
  });

  it('ne lance que des écrans qui existent', () => {
    for (const { vers } of etapes) expect(SCENES[vers], vers).not.toBeNull();
  });

  it('demande les disquettes 2, 3 et 4, avant chaque épreuve', () => {
    const avecDisquette = etapes.filter((x) => x.disquette !== null);
    expect(avecDisquette.map((x) => [x.vers, x.disquette])).toEqual([
      ['etangs', 2],
      ['plaine', 3],
      ['evasion', 4],
    ]);
    for (const n of [2, 3, 4]) expect(texteDeLaDisquette(n)).toContain(String(n));
  });

  it('regarde la chambre après les étangs et après la plaine', () => {
    expect(etapes.filter((x) => x.regard).map((x) => x.halte)).toEqual(['etangs', 'plaine']);
    for (const x of etapes) expect(x.regard, x.halte).toBe(aUnRegard(x.halte, x.vers));
    // Après le vol, le fil mène à la fin, pas à la route : pas de regard (la navette revient dans la chambre de la fin, en janvier).
    expect(aUnRegard('evasion', 'fin')).toBe(false);
    expect(planDuRegard('etangs', existe).heure).toBe(1);
    expect(planDuRegard('plaine', existe).heure).toBe(2);
  });

  it('garde la partie finie : CONTINUER rejoue la fin', () => {
    const partie = reprendre(coffre);
    expect(halteEnCours(partie)).toBe('fin');
    expect(jeuFini(partie)).toBe(true);
    expect(halteEnCours(sauter(partie, existe))).toBe('fin');
  });
});

describe('la recette : chaque écran est branché', () => {
  const sources = Object.fromEntries(readdirSync('src/scenes').map((f) => [f, readFileSync(`src/scenes/${f}`, 'utf8')]));
  const main = readFileSync('src/main.ts', 'utf8');
  /** La classe de l'écran qui porte cette clé (`super('etangs')`), et si main.ts la donne au jeu. */
  const classeDe = (cle: string) => {
    for (const [fichier, texte] of Object.entries(sources)) {
      if (new RegExp(`super\\(\\s*\\{?\\s*(key:\\s*)?'${cle}'`).test(texte)) return fichier.replace(/\.ts$/, '');
    }
    return null;
  };

  it('a une classe pour chaque écran du fil, donnée au jeu dans main.ts', () => {
    for (const cle of new Set(Object.values(SCENES).filter((s): s is string => s !== null))) {
      const classe = classeDe(cle);
      expect(classe, `l'écran « ${cle} »`).not.toBeNull();
      expect(main, classe!).toMatch(new RegExp(`scene: \\[[^\\]]*\\b${classe}\\b`));
    }
    for (const cle of ['passage', 'hub', 'guru', 'menu', 'notice']) {
      const classe = classeDe(cle);
      expect(classe, cle).not.toBeNull();
      expect(main, classe!).toMatch(new RegExp(`scene: \\[[^\\]]*\\b${classe}\\b`));
    }
  });

  it('peut ouvrir chaque écran du fil seul, par son adresse', () => {
    for (const cle of Object.values(SCENES)) if (cle && cle !== 'generique') expect(ECRANS as readonly string[], cle).toContain(cle);
    expect(ECRANS as readonly string[]).toContain('generique');
  });
});
