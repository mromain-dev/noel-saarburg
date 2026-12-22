import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { generateur } from '../src/core/hasard';
import {
  AILES,
  type EtatDuVol,
  PLACES_ENNEMIS,
  NAVETTE_X_MAX,
  NAVETTE_X_MIN,
  NAVETTE_Y_MAX,
  NAVETTE_Y_MIN,
  aSignale,
  copierLeVol,
  poseDe,
  volNeuf,
} from '../src/evasion/vol/etat';
import { BAS_DES_ENNEMIS, DUREE, GUET_DE_LA_GRANDE, GUET_X, HAUT_DES_ENNEMIS, LES_TEMPS, type Temps, vaguesDu } from '../src/evasion/vol/vagues';
import {
  APRES_LA_FIN,
  AVANT_LE_LOOPING,
  BOITE_X,
  BOITE_Y,
  type CommandesDuVol,
  DUREE_DE_L_ECLAT,
  DUREE_DU_LOOPING,
  ENTRE_DEUX_AILES,
  HAUTEUR_DU_SOLEIL,
  LACHE,
  RETOUR_DES_AILES,
  VIE,
  VITESSE_DE_LA_GRANDE,
  avancer,
  envolee,
  reprendre,
} from '../src/evasion/vol/vol';

const GRAINES = [1, 42, 1986, 123456789, 2 ** 31 + 5];
const TOUT_LE_VOL = LES_TEMPS.reduce((s, t) => s + DUREE[t], 0);

/** Les huit directions, et ne pas bouger. */
const DIRECTIONS: readonly [number, number][] = [
  [0, 0],
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/**
 * Le pilote de test : il esquive et il tire. Tous les quatre pas, il essaie chaque direction sur une copie du vol
 * (douze pas dans cette direction, puis dix-huit sans bouger) et garde celle qui ne perd pas d'aile,
 * en restant à gauche de l'écran, plutôt au milieu. Dans le ciel, il lâche tout.
 */
function pilote(): (e: EtatDuVol) => CommandesDuVol {
  let choix: CommandesDuVol = { ...LACHE, tir: true };
  return (e) => {
    if (e.temps === 'ciel') return LACHE;
    if (e.pas % 4 !== 0) return choix;
    let meilleur = -Infinity;
    for (const [dx, dy] of DIRECTIONS) {
      const essai = copierLeVol(e);
      const c: CommandesDuVol = { x: dx, y: dy, tir: true, doigt: null };
      const repos: CommandesDuVol = { ...LACHE, tir: true };
      let note = 0;
      for (let i = 0; i < 30 && essai.mode === 'vol'; i++) {
        avancer(essai, i < 12 ? c : repos);
        if (aSignale(essai, 'choc')) note -= 1000 * (30 - i);
        if (aSignale(essai, 'chapeau') || aSignale(essai, 'eclat') || aSignale(essai, 'grande')) note += 5;
      }
      const n = essai.navette;
      note -= Math.abs(n.x - 80) * 0.2 + Math.abs(n.y - H / 2) * 0.05;
      if (dx === 0 && dy === 0) note += 0.5;
      if (note > meilleur) {
        meilleur = note;
        choix = c;
      }
    }
    return choix;
  };
}

/** Vole jusqu'à la fin, la défaite ou `jusqua`, en appelant `regarder` après chaque pas. */
function voler(e: EtatDuVol, conduite: (e: EtatDuVol) => CommandesDuVol, regarder?: (e: EtatDuVol) => void, jusqua = TOUT_LE_VOL + 10): void {
  for (let i = 0; i < jusqua && e.mode === 'vol'; i++) {
    avancer(e, conduite(e));
    regarder?.(e);
  }
}

/** Des commandes au hasard (à graine), qui changent souvent : flèches, tir, doigt n'importe où, même hors de l'écran. */
function auHasard(graine: number): (e: EtatDuVol) => CommandesDuVol {
  const g = generateur(graine);
  let c: CommandesDuVol = LACHE;
  return () => {
    if (g() < 0.1) {
      const r = g();
      if (r < 0.15) c = LACHE;
      else if (r < 0.45) c = { x: g() * 4 - 2, y: g() * 4 - 2, tir: g() < 0.5, doigt: null };
      else if (r < 0.7) c = { x: Math.round(g() * 2 - 1), y: Math.round(g() * 2 - 1), tir: true, doigt: null };
      else c = { ...LACHE, doigt: { x: g() * (W + 200) - 100, y: g() * (H + 200) - 100 } };
    }
    return c;
  };
}

describe('les vagues', () => {
  it('la même graine donne les mêmes vagues ; une autre graine, d’autres', () => {
    for (const t of LES_TEMPS) expect(vaguesDu(42, t)).toEqual(vaguesDu(42, t));
    expect(vaguesDu(42, 'sarre')).not.toEqual(vaguesDu(43, 'sarre'));
  });

  it('rien dans la sortie ni dans le ciel ; une centaine de bonbons dans la Sarre ; dix ombres et trois grandes dans les sapins', () => {
    for (const g of GRAINES) {
      expect(vaguesDu(g, 'sortie')).toEqual([]);
      expect(vaguesDu(g, 'ciel')).toEqual([]);
      const sarre = vaguesDu(g, 'sarre');
      expect(sarre.length).toBeGreaterThanOrEqual(95);
      expect(sarre.length).toBeLessThanOrEqual(135);
      expect(sarre.every((v) => v.sorte === 'papillote' || v.sorte === 'sucette')).toBe(true);
      expect(sarre.some((v) => v.sorte === 'sucette')).toBe(true);
      expect(sarre.some((v) => v.vise)).toBe(true);
      const sapins = vaguesDu(g, 'sapins');
      expect(sapins.filter((v) => v.sorte === 'ombre').length).toBe(10);
      expect(sapins.filter((v) => v.sorte === 'grande').length).toBe(3);
      expect(sapins.every((v) => v.sorte === 'ombre' || v.sorte === 'grande')).toBe(true);
      // La première est une petite ombre ; la dernière, la grande, vers la fin, avec le temps de la défaire.
      expect(sapins[0].sorte).toBe('ombre');
      const derniere = sapins[sapins.length - 1];
      expect(derniere.sorte).toBe('grande');
      expect(derniere.pas).toBeGreaterThan(DUREE.sapins * 0.75);
      expect(derniere.pas).toBeLessThan(DUREE.sapins - 600);
      // Chacune guette à sa place, à droite de l'écran, loin de la navette.
      for (const v of sapins) {
        expect(v.guet).toBeGreaterThan(W * 0.65);
        expect(v.guet).toBeLessThan(W - 30);
        if (v.sorte === 'grande') expect(v.guet).toBe(GUET_DE_LA_GRANDE);
        else expect(Math.abs(v.guet - GUET_X)).toBeLessThanOrEqual(40);
      }
      // Deux fois, deux ombres ensemble : l'une au-dessus de la navette, l'autre au-dessous.
      const paires = sapins.filter((v, i) => i > 0 && v.sorte === 'ombre' && sapins[i - 1].sorte === 'ombre' && v.pas - sapins[i - 1].pas === 40);
      expect(paires.length).toBe(2);
      for (const t of ['sarre', 'sapins'] as Temps[]) {
        const vs = vaguesDu(g, t);
        for (let i = 0; i < vs.length; i++) {
          if (i > 0) expect(vs[i].pas).toBeGreaterThanOrEqual(vs[i - 1].pas);
          expect(vs[i].pas).toBeLessThan(DUREE[t]);
          expect(vs[i].y - vs[i].ampleur).toBeGreaterThanOrEqual(HAUT_DES_ENNEMIS);
          expect(vs[i].y + vs[i].ampleur).toBeLessThanOrEqual(BAS_DES_ENNEMIS);
        }
      }
    }
  });
});

describe('la Sarre', () => {
  it('calme au début, dense à la fin', () => {
    let debut = 0;
    let fin = 0;
    for (const g of GRAINES) {
      const sarre = vaguesDu(g, 'sarre');
      const d = sarre.filter((v) => v.pas < DUREE.sarre / 4).length;
      const f = sarre.filter((v) => v.pas >= DUREE.sarre / 2).length;
      // Le premier quart : moins d'un bonbon sur cinq. La seconde moitié : plus de la moitié.
      expect(d * 5, `graine ${g}`).toBeLessThan(sarre.length);
      expect(f * 2, `graine ${g}`).toBeGreaterThan(sarre.length);
      debut += d;
      fin += f;
      // Les trois premières secondes : rien.
      expect(sarre[0].pas).toBeGreaterThanOrEqual(150);
    }
    expect(fin).toBeGreaterThan(debut * 2.5);
  });

  it('les places suffisent : jamais plus d’ennemis à la fois que la liste n’en tient, même sans tirer', () => {
    for (const g of GRAINES)
      for (const t of ['sarre', 'sapins'] as Temps[]) {
        const e = volNeuf(g, t);
        const vagues = e.vagues.length;
        let entres = 0;
        let max = 0;
        for (let i = 0; i < DUREE[t] - 1; i++) {
          // Rien ne touche la navette : elle reste gardée, pour voir tout le temps sans défaite.
          e.navette.garde = 10;
          avancer(e, LACHE);
          // Un ennemi entré à ce pas a un pas d'âge.
          entres += e.ennemis.filter((en) => en.actif && en.age === 1).length;
          max = Math.max(max, e.ennemis.filter((en) => en.actif).length);
        }
        // Tous sont entrés : aucun n'a manqué de place.
        expect(entres, `graine ${g}, ${t}`).toBe(vagues);
        expect(max).toBeLessThanOrEqual(PLACES_ENNEMIS - 8);
      }
  });
});

describe('le vol', () => {
  it('un joueur qui esquive et tire finit le vol, sans défaite, et défait les ombres', () => {
    for (const g of GRAINES) {
      const e = volNeuf(g);
      const vus = new Set<Temps>();
      let chapeaux = 0;
      let barreaux = 0;
      voler(e, pilote(), (x) => {
        vus.add(x.temps);
        if (aSignale(x, 'chapeau')) chapeaux++;
        if (aSignale(x, 'barreaux')) barreaux++;
      });
      expect(e.mode, `graine ${g}`).toBe('fini');
      expect(e.reprises).toBe(0);
      expect([...vus]).toEqual(LES_TEMPS);
      expect(barreaux).toBe(1);
      expect(chapeaux, `graine ${g}`).toBeGreaterThanOrEqual(8);
      expect(e.pas).toBe(TOUT_LE_VOL);
    }
  }, 120_000);

  it('un joueur immobile perd dans « La Sarre »', () => {
    for (const g of GRAINES) {
      const e = volNeuf(g);
      let chocs = 0;
      voler(e, () => LACHE, (x) => {
        if (aSignale(x, 'choc')) chocs++;
      });
      expect(e.mode, `graine ${g}`).toBe('defaite');
      expect(e.temps).toBe('sarre');
      expect(chocs).toBe(AILES);
      expect(e.navette.ailes).toBe(0);
    }
  });

  it('dans la sortie, rien ne vient', () => {
    const e = volNeuf(7);
    voler(e, auHasard(7), (x) => expect(x.ennemis.some((en) => en.actif)).toBe(false), DUREE.sortie - 1);
    expect(e.navette.ailes).toBe(AILES);
  });

  it('la même graine et les mêmes commandes donnent le même vol', () => {
    for (const g of GRAINES.slice(0, 3)) {
      const a = volNeuf(g);
      const b = volNeuf(g);
      const ca = auHasard(g + 1);
      const cb = auHasard(g + 1);
      for (let i = 0; i < TOUT_LE_VOL && a.mode === 'vol'; i++) {
        avancer(a, ca(a));
        avancer(b, cb(b));
        if (i % 500 === 0) expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      }
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });
});

describe('la navette', () => {
  it('ne sort jamais de l’écran : sous les flèches, le doigt, la panne, le looping', () => {
    for (const g of GRAINES) {
      for (const depart of LES_TEMPS) {
        const e = volNeuf(g, depart);
        const conduite = auHasard(g * 7 + depart.length);
        for (let i = 0; i < 6000; i++) {
          if (e.mode === 'defaite') reprendre(e);
          if (e.mode === 'fini') break;
          avancer(e, conduite(e));
          const n = e.navette;
          expect(n.x).toBeGreaterThanOrEqual(NAVETTE_X_MIN);
          expect(n.x).toBeLessThanOrEqual(NAVETTE_X_MAX);
          expect(n.y).toBeGreaterThanOrEqual(NAVETTE_Y_MIN);
          expect(n.y).toBeLessThanOrEqual(NAVETTE_Y_MAX);
          if (n.looping >= 0) {
            // Tournée, elle tient dans l'écran sur sa demi-diagonale.
            expect(Math.min(n.x, W - n.x, n.y, H - n.y)).toBeGreaterThanOrEqual(26.8);
          }
        }
      }
    }
  }, 60_000);

  it('roule comme vue d’en bas : en montant, son ventre (roulis vers −2) ; en descendant, le dessus des ailes (vers 2)', () => {
    const e = volNeuf(3);
    for (let i = 0; i < 12; i++) avancer(e, { x: 0, y: -1, tir: false, doigt: null });
    expect(e.navette.roulis).toBeLessThan(-1.9);
    expect(poseDe(e.navette)).toBe('monte');
    // Lâchée, elle revient à plat ; poussée vers le bas, elle montre le dessus.
    for (let i = 0; i < 20; i++) avancer(e, LACHE);
    expect(Math.abs(e.navette.roulis)).toBeLessThan(0.01);
    for (let i = 0; i < 12; i++) avancer(e, { x: 0, y: 1, tir: false, doigt: null });
    expect(e.navette.roulis).toBeGreaterThan(1.9);
    expect(poseDe(e.navette)).toBe('descend');
  });

  it('suit le doigt, un peu en avant de lui, et tire toute seule', () => {
    const e = volNeuf(3);
    let tirs = 0;
    for (let i = 0; i < 150; i++) {
      avancer(e, { ...LACHE, doigt: { x: 100, y: 180 } });
      if (aSignale(e, 'tir')) tirs++;
    }
    expect(e.navette.x).toBeCloseTo(128, 0);
    expect(e.navette.y).toBeCloseTo(174, 0);
    expect(tirs).toBeGreaterThan(10);
  });

  it('un choc la fait pencher un instant, puis elle est gardée ; au troisième, la défaite reprend au début du temps', () => {
    const e = volNeuf(1986, 'sarre');
    const vagues = JSON.stringify(e.vagues);
    let chocs = 0;
    for (let i = 0; i < DUREE.sarre && e.mode === 'vol'; i++) {
      avancer(e, LACHE);
      if (aSignale(e, 'choc')) {
        chocs++;
        expect(poseDe(e.navette)).toBe('penche');
        expect(e.navette.garde).toBeGreaterThan(0);
        // Pas d'explosion : la navette est toujours là, et repart.
        expect(e.navette.ailes).toBe(AILES - chocs);
      }
    }
    expect(e.mode).toBe('defaite');
    expect(aSignale(e, 'defaite')).toBe(true);
    const pas = e.pas;
    avancer(e, LACHE);
    expect(e.pas).toBe(pas);
    reprendre(e);
    expect(e.mode).toBe('vol');
    expect(e.temps).toBe('sarre');
    expect(e.pasDuTemps).toBe(0);
    expect(e.navette.ailes).toBe(AILES);
    expect(e.ennemis.some((en) => en.actif)).toBe(false);
    expect(JSON.stringify(e.vagues)).toBe(vagues);
  });
});

describe('les ailes rendues au milieu de la Sarre', () => {
  /** Un vol dans `temps`, juste avant le rendez-vous, avec `ailes` ailes et rien autour. */
  const avant = (temps: Temps, ailes: number): EtatDuVol => {
    const e = volNeuf(1, temps);
    e.vagues = [];
    e.navette.ailes = ailes;
    e.pasDuTemps = RETOUR_DES_AILES - 1;
    return e;
  };
  const rendues = (e: EtatDuVol, pas: number): number => {
    let n = 0;
    for (let i = 0; i < pas; i++) {
      avancer(e, LACHE);
      if (aSignale(e, 'aile')) n++;
    }
    return n;
  };

  it('reviennent une à une', () => {
    const e = avant('sarre', 1);
    expect(rendues(e, 1)).toBe(1);
    expect(e.navette.ailes).toBe(2);
    expect(rendues(e, ENTRE_DEUX_AILES)).toBe(1);
    expect(e.navette.ailes).toBe(AILES);
    expect(rendues(e, 200)).toBe(0);
  });

  it('jamais plus de trois, et seulement dans la Sarre', () => {
    const pleine = avant('sarre', AILES);
    expect(rendues(pleine, 200)).toBe(0);
    expect(pleine.navette.ailes).toBe(AILES);
    const sapins = avant('sapins', 1);
    expect(rendues(sapins, 200)).toBe(0);
    expect(sapins.navette.ailes).toBe(1);
  });
});

describe('les bonbons', () => {
  it('touché, un bonbon éclate sur place, dérive un peu avec le vent, ne touche plus rien, puis s’efface', () => {
    const e = volNeuf(4, 'sarre');
    const tirs = { ...LACHE, tir: true };
    let bonbon = e.ennemis.find((en) => en.actif && en.sorte === 'papillote');
    for (let i = 0; i < 600 && !bonbon; i++) {
      avancer(e, LACHE);
      bonbon = e.ennemis.find((en) => en.actif && en.sorte === 'papillote');
    }
    expect(bonbon).toBeDefined();
    if (!bonbon) return;
    let eclat = false;
    for (let i = 0; i < 2000 && !eclat && e.mode === 'vol'; i++) {
      const dy = bonbon.y - e.navette.y;
      avancer(e, { ...tirs, y: Math.abs(dy) > 3 ? Math.sign(dy) : 0 });
      if (bonbon.phase === 'eclate') eclat = aSignale(e, 'eclat') || bonbon.compte === 0;
    }
    expect(eclat).toBe(true);
    const { x, y } = bonbon;
    for (let i = 0; i < 30; i++) avancer(e, LACHE);
    // Il ne tombe pas : l'éclat reste en l'air, et le vent le pousse un peu vers la gauche.
    expect(bonbon.y).toBe(y);
    expect(bonbon.x).toBeLessThan(x);
    expect(bonbon.x).toBeGreaterThan(x - 40);
    for (let i = 0; i < DUREE_DE_L_ECLAT; i++) avancer(e, LACHE);
    expect(bonbon.actif).toBe(false);
  });
});

describe('les ombres', () => {
  it('touchées trois fois, elles perdent leur chapeau et se défont en neige ; elles ne touchent plus rien', () => {
    const e = volNeuf(5, 'sapins');
    const tirs = { ...LACHE, tir: true };
    let ombre = e.ennemis.find((en) => en.actif && en.sorte === 'ombre');
    for (let i = 0; i < 600 && !ombre; i++) {
      avancer(e, LACHE);
      ombre = e.ennemis.find((en) => en.actif && en.sorte === 'ombre');
    }
    expect(ombre).toBeDefined();
    if (!ombre) return;
    let chapeau = false;
    let touches = 0;
    for (let i = 0; i < 3000 && !chapeau && e.mode === 'vol'; i++) {
      // Se placer à sa hauteur, et tirer.
      const dy = ombre.y - e.navette.y;
      avancer(e, { ...tirs, y: Math.abs(dy) > 3 ? Math.sign(dy) : 0 });
      if (aSignale(e, 'touche')) touches++;
      if (aSignale(e, 'chapeau')) chapeau = true;
    }
    expect(chapeau).toBe(true);
    expect(touches).toBe(2);
    expect(ombre.phase).toBe('defaite');
    expect(ombre.vie).toBe(0);
    // Le chapeau saute, puis tombe en tournant.
    const y = ombre.chapeauY;
    for (let i = 0; i < 60; i++) avancer(e, LACHE);
    expect(ombre.chapeauY).toBeGreaterThan(y);
    expect(ombre.chapeauAngle).not.toBe(0);
  });

  it('chacune guette à sa place : deux ombres ensemble ne se cachent pas l’une l’autre', () => {
    for (const g of GRAINES) {
      const e = volNeuf(g, 'sapins');
      let ensemble = 0;
      for (let i = 0; i < DUREE.sapins - 1; i++) {
        e.navette.garde = 10;
        avancer(e, LACHE);
        const guet = e.ennemis.filter((en) => en.actif && en.sorte === 'ombre' && en.phase === 'guette' && en.compte > 60);
        for (let a = 0; a < guet.length; a++)
          for (let b = a + 1; b < guet.length; b++) {
            ensemble++;
            // Pas au même endroit : écartées d'au moins la moitié de leur boîte, en large ou en haut.
            const dx = Math.abs(guet[a].x - guet[b].x);
            const dy = Math.abs(guet[a].y - guet[b].y);
            expect(dx >= BOITE_X.ombre || dy >= BOITE_Y.ombre, `graine ${g}, pas ${i} : ${dx}, ${dy}`).toBe(true);
          }
      }
      expect(ensemble).toBeGreaterThan(0);
    }
  });

  it('elles ne tirent pas : rien d’autre que la navette ne lance de boule de lumière', () => {
    const e = volNeuf(9, 'sapins');
    voler(e, () => LACHE, (x) => expect(x.tirs.some((t) => t.actif)).toBe(false), DUREE.sapins);
  });
});

describe('la grande ombre', () => {
  /** Un vol dans les sapins, vidé de ses vagues, avec une seule grande ombre qui entre tout de suite. */
  function avecLaGrande(): { e: EtatDuVol; grande: EtatDuVol['ennemis'][number] } {
    const e = volNeuf(5, 'sapins');
    e.vagues = [{ pas: 1, sorte: 'grande', y: 128, vise: false, ampleur: 5, periode: 140, phase: 0, vitesse: 1, guet: GUET_DE_LA_GRANDE, ecart: 0 }];
    avancer(e, LACHE);
    const grande = e.ennemis.find((en) => en.actif)!;
    return { e, grande };
  }

  it('prend six coups, deux fois plus qu’une ombre, dans une boîte à sa taille', () => {
    expect(VIE.grande).toBe(6);
    expect(VIE.grande).toBeGreaterThanOrEqual(VIE.ombre * 2 - 1);
    expect(BOITE_X.grande).toBeGreaterThan(BOITE_X.ombre);
    expect(BOITE_Y.grande).toBeGreaterThan(BOITE_Y.ombre);
    // Sa boîte pardonne : plus petite que son image (51 × 54).
    expect(BOITE_X.grande * 2).toBeLessThan(51);
    expect(BOITE_Y.grande * 2).toBeLessThan(54);
    const { e, grande } = avecLaGrande();
    expect(grande.sorte).toBe('grande');
    expect(grande.vie).toBe(6);
    let touches = 0;
    let defaite = false;
    for (let i = 0; i < 3000 && !defaite && e.mode === 'vol'; i++) {
      // Rien ne touche la navette, pour compter les coups sans défaite.
      e.navette.garde = 10;
      const dy = grande.y - e.navette.y;
      avancer(e, { ...LACHE, tir: true, y: Math.abs(dy) > 3 ? Math.sign(dy) : 0 });
      if (aSignale(e, 'touche')) touches++;
      if (aSignale(e, 'grande')) defaite = true;
      // Elle ne perd pas de chapeau : elle n'en porte pas.
      expect(aSignale(e, 'chapeau')).toBe(false);
    }
    expect(defaite).toBe(true);
    expect(touches).toBe(5);
    expect(grande.phase).toBe('defaite');
    expect(grande.vie).toBe(0);
  });

  it('un tir qui passe au-dessus de sa tête ou sous ses pieds ne la touche pas ; à sa hauteur, loin de son milieu, oui', () => {
    for (const [dy, touche] of [[-(BOITE_Y.grande + 6), false], [BOITE_Y.grande + 6, false], [BOITE_Y.grande - 2, true], [-(BOITE_Y.ombre + 4), true]] as [number, boolean][]) {
      const { e, grande } = avecLaGrande();
      Object.assign(grande, { phase: 'guette', x: 300, y: 128, y0: 128, attente: 9999, ampleur: 0 });
      Object.assign(e.navette, { y: 128 + dy - 2, x: 200, garde: 9999 });
      e.navette.avantY = e.navette.y;
      let vu = false;
      for (let i = 0; i < 40; i++) {
        grande.y0 = 128;
        avancer(e, { ...LACHE, tir: true });
        if (aSignale(e, 'touche')) vu = true;
      }
      expect(vu, `tir à ${dy}`).toBe(touche);
    }
  });

  it('plus lente que les autres : elle arrive et fond moins vite, et on la voit venir', () => {
    const { e, grande } = avecLaGrande();
    const x = grande.x;
    avancer(e, LACHE);
    expect(x - grande.x).toBeCloseTo(1, 5);
    let vitesseMax = 0;
    for (let i = 0; i < 1000 && grande.actif; i++) {
      e.navette.garde = 10;
      const ax = grande.x;
      const ay = grande.y;
      avancer(e, LACHE);
      if (grande.phase === 'fond') vitesseMax = Math.max(vitesseMax, Math.hypot(grande.x - ax, grande.y - ay));
    }
    expect(vitesseMax).toBeGreaterThan(1);
    expect(vitesseMax).toBeLessThanOrEqual(VITESSE_DE_LA_GRANDE + 1e-9);
    // La navette va deux fois plus vite qu'elle.
    expect(VITESSE_DE_LA_GRANDE * 2).toBeLessThanOrEqual(3.5);
  });

  it('elle touche la navette comme une ombre : une aile, puis elle remonte guetter ; défaite, elle ne touche plus rien, puis s’efface', () => {
    const { e, grande } = avecLaGrande();
    Object.assign(grande, { phase: 'fond', x: e.navette.x + 10, y: e.navette.y, vx: 0, vy: 0, compte: 0 });
    avancer(e, LACHE);
    expect(aSignale(e, 'choc')).toBe(true);
    expect(e.navette.ailes).toBe(AILES - 1);
    expect(grande.phase).toBe('remonte');
    // Défaite, sur la navette : rien.
    Object.assign(grande, { phase: 'defaite', compte: 0, x: e.navette.x, y: e.navette.y });
    e.navette.garde = 0;
    for (let i = 0; i < 125; i++) {
      avancer(e, LACHE);
      expect(aSignale(e, 'choc')).toBe(false);
      expect(grande.actif).toBe(true);
    }
    for (let i = 0; i < 10; i++) avancer(e, LACHE);
    expect(grande.actif).toBe(false);
    expect(e.navette.ailes).toBe(AILES - 1);
  });

  it('si on ne la défait pas, elle s’en va d’elle-même ; et au bout des sapins, celle qui reste s’en va sans rien toucher', () => {
    const { e, grande } = avecLaGrande();
    let partie = false;
    for (let i = 0; i < 1500 && !partie; i++) {
      e.navette.garde = 10;
      avancer(e, LACHE);
      if (grande.phase === 'fuite') partie = true;
    }
    expect(partie).toBe(true);
    // La dernière grande ombre du temps, laissée là : le ciel commence, elle fuit.
    const f = volNeuf(5, 'sapins');
    for (let i = 0; i < DUREE.sapins; i++) {
      f.navette.garde = 10;
      avancer(f, LACHE);
    }
    expect(f.temps).toBe('ciel');
    const restes = f.ennemis.filter((en) => en.actif && en.sorte === 'grande');
    expect(restes.length).toBe(1);
    expect(restes[0].phase).toBe('fuite');
  });

  it('un joueur qui esquive et tire les défait toutes les trois', () => {
    for (const g of GRAINES.slice(0, 2)) {
      const e = volNeuf(g, 'sapins');
      let grandes = 0;
      let chapeaux = 0;
      voler(e, pilote(), (x) => {
        if (aSignale(x, 'grande')) grandes++;
        if (aSignale(x, 'chapeau')) chapeaux++;
      }, DUREE.sapins);
      expect(e.reprises).toBe(0);
      expect(e.mode).toBe('vol');
      expect(grandes, `graine ${g}`).toBe(3);
      expect(chapeaux, `graine ${g}`).toBeGreaterThanOrEqual(8);
    }
  }, 120_000);
});

describe('le ciel', () => {
  it('rien ne peut toucher la navette, et elle ne tire plus', () => {
    for (const g of GRAINES) {
      const e = volNeuf(g, 'ciel');
      // Même un ennemi posé sur elle ne la touche pas.
      const en = e.ennemis[0];
      Object.assign(en, { actif: true, sorte: 'ombre', phase: 'fond', x: e.navette.x, y: e.navette.y, vie: 3, periode: 90 });
      voler(e, auHasard(g), (x) => {
        expect(aSignale(x, 'choc')).toBe(false);
        expect(aSignale(x, 'tir')).toBe(false);
        expect(x.navette.ailes).toBe(AILES);
      });
      expect(e.mode).toBe('fini');
      expect(aSignale(e, 'fin')).toBe(true);
    }
  });

  it('en arrivant dans le ciel, ce qui restait s’en va sans plus rien toucher', () => {
    const e = volNeuf(11, 'sapins');
    voler(e, pilote(), undefined, DUREE.sapins - 400);
    // Une ombre fond sur la navette juste avant le ciel.
    const en = e.ennemis.find((x) => !x.actif);
    if (!en) throw new Error('aucune place');
    Object.assign(en, { actif: true, sorte: 'ombre', phase: 'fond', x: 200, y: 128, vx: -1, vy: 0, vie: 3, periode: 90 });
    voler(e, () => LACHE, undefined, 400);
    expect(e.temps).toBe('ciel');
    for (const x of e.ennemis) if (x.actif) expect(['fuite', 'eclate', 'defaite']).toContain(x.phase);
    voler(e, () => LACHE, (x) => expect(aSignale(x, 'choc')).toBe(false));
  }, 30_000);

  it('deux secondes sans toucher à rien : un looping, qui revient à sa place', () => {
    const e = volNeuf(1, 'ciel');
    const x = e.navette.x;
    const y = e.navette.y;
    let debut = -1;
    for (let i = 0; i < AVANT_LE_LOOPING + 5 && debut < 0; i++) {
      avancer(e, LACHE);
      if (aSignale(e, 'looping')) debut = e.pasDuTemps;
    }
    expect(debut).toBe(AVANT_LE_LOOPING);
    expect(poseDe(e.navette)).toBe('looping');
    let plusHaut = y;
    let plusADroite = x;
    for (let i = 1; i < DUREE_DU_LOOPING; i++) {
      avancer(e, LACHE);
      plusHaut = Math.min(plusHaut, e.navette.y);
      plusADroite = Math.max(plusADroite, e.navette.x);
    }
    expect(e.navette.looping).toBe(-1);
    expect(e.navette.x).toBeCloseTo(x, 5);
    expect(e.navette.y).toBeCloseTo(y, 5);
    expect(y - plusHaut).toBeCloseTo(60, 0);
    expect(plusADroite - x).toBeCloseTo(30, 0);
  });

  it('près du bord, elle glisse vers le milieu avant de boucler ; une commande l’arrête', () => {
    const e = volNeuf(2, 'ciel');
    for (let i = 0; i < 80; i++) avancer(e, { ...LACHE, y: -1 });
    expect(e.navette.y).toBe(NAVETTE_Y_MIN);
    let loopings = 0;
    for (let i = 0; i < 400; i++) {
      avancer(e, LACHE);
      if (aSignale(e, 'looping')) loopings++;
      if (loopings && e.navette.looping > 20) break;
    }
    expect(loopings).toBe(1);
    avancer(e, { ...LACHE, x: 1 });
    expect(e.navette.looping).toBe(-1);
    expect(poseDe(e.navette)).not.toBe('looping');
  });

  it('hors du ciel, pas de looping', () => {
    const e = volNeuf(1, 'sortie');
    voler(e, () => LACHE, (x) => expect(x.navette.looping).toBe(-1), DUREE.sortie - 1);
  });
});

describe('la fin', () => {
  it('au bout du ciel, la navette s’en va toute seule vers le soleil, et le décor continue de défiler', () => {
    const e = volNeuf(3, 'ciel');
    voler(e, () => LACHE, undefined, DUREE.ciel + 5);
    expect(e.mode).toBe('fini');
    const x = e.navette.x;
    const d = e.distance;
    const pas = e.pasDuTemps;
    // Rien n'avance plus par `avancer` : la fin a sa propre suite.
    avancer(e, { x: -1, y: 1, tir: true, doigt: null });
    expect(e.pasDuTemps).toBe(pas);
    for (let i = 0; i < APRES_LA_FIN; i++) {
      envolee(e);
      expect(e.nbEvenements).toBe(0);
    }
    expect(e.pasDuTemps).toBe(pas + APRES_LA_FIN);
    expect(e.distance).toBeGreaterThan(d + APRES_LA_FIN - 1);
    // Elle file vers la droite et vers la hauteur du soleil, sans looping, à plat.
    expect(e.navette.x).toBeGreaterThan(x + 200);
    expect(Math.abs(e.navette.y - HAUTEUR_DU_SOLEIL)).toBeLessThan(30);
    expect(e.navette.looping).toBe(-1);
    expect(Math.abs(e.navette.roulis)).toBeLessThan(0.01);
    // Avant la fin, `envolee` ne fait rien.
    const v = volNeuf(3, 'sarre');
    envolee(v);
    expect(v.pas).toBe(0);
  });
});

describe('la mémoire', () => {
  it('un pas ne crée rien : les listes et leurs objets restent les mêmes', () => {
    const e = volNeuf(1986);
    const ennemis = e.ennemis;
    const tirs = e.tirs;
    const evenements = e.evenements;
    const objets = [...e.ennemis, ...e.tirs, e.navette];
    let vagues = e.vagues;
    let temps = e.temps;
    const conduite = pilote();
    voler(e, (x) => (x.pas % 4 === 0 ? conduite(x) : { ...LACHE, tir: true }), (x) => {
      if (x.temps !== temps) {
        temps = x.temps;
        vagues = x.vagues;
      }
      // Les vagues ne se tirent qu'en changeant de temps.
      expect(x.vagues).toBe(vagues);
    });
    expect(e.ennemis).toBe(ennemis);
    expect(e.tirs).toBe(tirs);
    expect(e.evenements).toBe(evenements);
    expect([...e.ennemis, ...e.tirs, e.navette].every((o, i) => o === objets[i])).toBe(true);
  }, 60_000);

  it('rien dans le code d’un pas ne crée de fonction, de liste ni d’objet', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('../src/evasion/vol/vol.ts', import.meta.url), 'utf8');
    // Le corps des fonctions d'un pas (après les réglages) : ni flèche, ni crochet ouvrant une liste, ni objet neuf.
    const corps = source.slice(source.indexOf('export function avancer'));
    expect(corps).not.toMatch(/=>/);
    expect(corps).not.toMatch(/\.(map|filter|find|forEach|reduce|slice|concat)\(/);
    expect(corps).not.toMatch(/=\s*\[/);
    expect(corps).not.toMatch(/=\s*\{/);
  });
});
