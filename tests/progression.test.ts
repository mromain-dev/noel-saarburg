import { describe, expect, it } from 'vitest';
import {
  DISQUETTE,
  EPREUVES,
  FIL,
  JOUETS,
  depuisLeTexte,
  enTexte,
  epreuveDe,
  estFaite,
  etapeDeLaRoute,
  etatDuJouet,
  finir,
  halteEnCours,
  heure,
  jeuFini,
  partieNeuve,
  sauter,
  type Halte,
  type Jouet,
  type Progression,
} from '../src/jeu/progression';
import { effacer, garder, partieCommencee, reprendre, type Coffre } from '../src/jeu/sauvegarde';

/** Joue le fil jusqu'à cette halte (qui reste à jouer). */
function jusqua(halte: Halte): Progression {
  let p = partieNeuve();
  while (halteEnCours(p) !== halte) p = finir(p, halteEnCours(p));
  return p;
}

function fauxCoffre(): Coffre & { contenu: Map<string, string> } {
  const contenu = new Map<string, string>();
  return {
    contenu,
    getItem: (cle) => contenu.get(cle) ?? null,
    setItem: (cle, valeur) => void contenu.set(cle, valeur),
    removeItem: (cle) => void contenu.delete(cle),
  };
}

describe('le fil du jeu', () => {
  it('commence par la ville et finit par « fin »', () => {
    expect(FIL[0]).toBe('ville');
    expect(FIL[FIL.length - 1]).toBe('fin');
    expect(halteEnCours(partieNeuve())).toBe('ville');
  });

  it('met une épreuve après chaque étape de la route, dans l’ordre', () => {
    for (let etape = 1; etape <= 5; etape++) {
      const rang = FIL.indexOf(`route-${etape}` as Halte);
      expect(FIL[rang + 1]).toBe(EPREUVES[etape - 1]);
    }
    expect(FIL.filter((h) => epreuveDe(h))).toEqual([...EPREUVES]);
  });

  it('ne nomme aucune halte deux fois', () => {
    expect(new Set(FIL).size).toBe(FIL.length);
  });

  it('avance d’une halte quand on finit la halte en cours', () => {
    let p = partieNeuve();
    for (const halte of FIL.slice(0, -1)) {
      expect(halteEnCours(p)).toBe(halte);
      expect(jeuFini(p)).toBe(false);
      p = finir(p, halte);
      expect(estFaite(p, halte)).toBe(true);
    }
    expect(jeuFini(p)).toBe(true);
  });

  it('ne bouge pas quand on finit une autre halte que celle en cours', () => {
    const p = jusqua('route-2');
    expect(finir(p, 'relais')).toBe(p); // rejouée
    expect(finir(p, 'plaine')).toBe(p); // ouverte par son adresse
    expect(finir(p, 'fin')).toBe(p);
    const fini = jusqua('fin');
    for (const halte of FIL) expect(finir(fini, halte)).toBe(fini);
  });

  it('saute les haltes qui n’existent pas encore', () => {
    const existe = (h: Halte) => h === 'ville' || etapeDeLaRoute(h) !== null || h === 'plaine';
    let p = sauter(finir(partieNeuve(), 'ville'), existe);
    expect(halteEnCours(p)).toBe('route-1');
    p = sauter(finir(p, 'route-1'), existe);
    expect(halteEnCours(p)).toBe('route-2');
    p = sauter(jusqua('plaine'), existe);
    expect(halteEnCours(p)).toBe('plaine');
    expect(jeuFini(sauter(jusqua('evasion'), existe))).toBe(true);
    const tout = jusqua('chalet');
    expect(sauter(tout, () => true)).toBe(tout);
  });

  it('donne l’étape de la route, de 0 à 4', () => {
    expect(etapeDeLaRoute('route-1')).toBe(0);
    expect(etapeDeLaRoute('route-5')).toBe(4);
    expect(etapeDeLaRoute('plaine')).toBeNull();
  });

  it('numérote les disquettes de 2 à 7, dans l’ordre des épreuves', () => {
    expect(EPREUVES.map((e) => DISQUETTE[e])).toEqual([2, 3, 4, 5, 6, 7]);
  });
});

describe('la chambre', () => {
  it('fait avancer la fenêtre : la nuit, la nuit claire, l’aube, le matin', () => {
    expect(heure(partieNeuve())).toBe(0);
    expect(heure(jusqua('chalet'))).toBe(0);
    expect(heure(jusqua('route-3'))).toBe(1);
    expect(heure(jusqua('route-5'))).toBe(2);
    expect(heure(jusqua('parc'))).toBe(3);
    expect(heure(jusqua('fin'))).toBe(3);
  });

  it('mène chaque jouet à une halte différente', () => {
    const haltes = Object.values(JOUETS);
    expect(new Set(haltes).size).toBe(haltes.length);
    for (const epreuve of EPREUVES) expect(haltes).toContain(epreuve);
  });

  it('éveille un jouet quand sa halte est faite, sans l’ouvrir avant la fin', () => {
    const p = jusqua('route-3');
    expect(etatDuJouet(p, 'poste')).toBe('appelle');
    expect(etatDuJouet(p, 'micro')).toBe('eveille');
    expect(etatDuJouet(p, 'boule')).toBe('eveille');
    expect(etatDuJouet(p, 'toupie')).toBe('endormi');
    expect(etatDuJouet(p, 'navette')).toBe('endormi');
  });

  it('ouvre tous les jouets quand le jeu est fini', () => {
    const fini = jusqua('fin');
    for (const jouet of Object.keys(JOUETS) as Jouet[]) expect(etatDuJouet(fini, jouet)).toBe('ouvert');
  });
});

describe('la partie gardée', () => {
  it('se relit telle quelle, à chaque halte', () => {
    for (const halte of FIL) {
      const p = jusqua(halte);
      expect(depuisLeTexte(enTexte(p))).toEqual(p);
    }
  });

  it('rend une partie neuve pour un texte vide, abîmé ou inconnu', () => {
    for (const texte of [null, undefined, '', 'fil1:', 'fil1:lune', 'n’importe quoi', '{"rang":4}'])
      expect(depuisLeTexte(texte)).toEqual(partieNeuve());
  });

  it('survit à un rang abîmé', () => {
    expect(halteEnCours({ rang: -3 })).toBe('ville');
    expect(halteEnCours({ rang: 999 })).toBe('fin');
    expect(halteEnCours({ rang: Number.NaN })).toBe('ville');
  });

  it('se garde et se reprend dans le coffre', () => {
    const coffre = fauxCoffre();
    expect(partieCommencee(coffre)).toBe(false);
    expect(garder(jusqua('etangs'), coffre)).toBe(true);
    expect(partieCommencee(coffre)).toBe(true);
    expect(halteEnCours(reprendre(coffre))).toBe('etangs');
    effacer(coffre);
    expect(reprendre(coffre)).toEqual(partieNeuve());
  });

  it('ne casse rien sans coffre, ni avec un coffre qui refuse', () => {
    expect(garder(jusqua('relais'), null)).toBe(false);
    expect(reprendre(null)).toEqual(partieNeuve());
    const refus = (): never => {
      throw new Error('refus');
    };
    const coffre: Coffre = { getItem: refus, setItem: refus, removeItem: refus };
    expect(garder(jusqua('relais'), coffre)).toBe(false);
    expect(reprendre(coffre)).toEqual(partieNeuve());
    expect(partieCommencee(coffre)).toBe(false);
    expect(() => effacer(coffre)).not.toThrow();
  });
});
