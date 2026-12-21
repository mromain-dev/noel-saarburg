import { describe, expect, it } from 'vitest';
import { W } from '../src/config';
import { BALLES_MAX, CAPSULE, DINO, type EtatDeLaPlaine, type EvenementDeLaPlaine, OMBRES_MAX, PETER, SOMMEIL, bleuDeLaBulle, etatDeDepart } from '../src/plaine/etat';
import { ENTREE, OMBRE, boulePres, combienMenacent, faireVenir, menace } from '../src/plaine/ombres';
import { AU_REPOS, type CommandesDeLaPlaine, avancer, reprendre } from '../src/plaine/plaine';
import { AUBE, DUREE_TOTALE, MOMENTS, PAS, estUneVeille, pointDePassage } from '../src/plaine/veilles';

const rang = (nom: string) => MOMENTS.findIndex((m) => m.nom === nom);

/**
 * Le joueur de test : il lance sur l'ombre la plus proche de la capsule.
 * Il se met à côté du dinosaure, du côté de l'ombre (un peu en retrait pour un corbeau, qui vole plus haut),
 * lance dès qu'elle est à portée, et ramasse quand il n'a plus rien à faire. Une seule liste de commandes, réutilisée.
 */
function pilote(etat: EtatDeLaPlaine, c: CommandesDeLaPlaine): CommandesDeLaPlaine {
  c.gauche = c.droite = c.ramasser = false;
  c.viser = 0;
  const p = etat.peter;
  const d = etat.dino;
  let cible = null;
  let meilleur = Infinity;
  for (const o of etat.ombres) {
    if (!menace(o)) continue;
    const loin = Math.abs(o.x - d.x);
    if (loin < meilleur) {
      meilleur = loin;
      cible = o;
    }
  }
  let x: number | null = null;
  let cote: -1 | 1 = 1;
  let aPortee = false;
  if (cible) {
    cote = cible.x >= d.x ? 1 : -1;
    const corbeau = cible.sorte === 'corbeau';
    x = d.x + cote * (corbeau ? -10 : 14);
    const loin = (cible.x - p.x) * cote;
    aPortee = corbeau ? (cible.etat === 'pique' || cible.etat === 'rase') && loin >= 25 && loin <= 110 : loin >= 0 && loin <= 150;
  } else if (etat.bonhomme.etat === 'debout' && etat.bonhomme.x > d.x - 100) {
    cible = etat.bonhomme;
    cote = 1;
    x = d.x;
    aPortee = etat.bonhomme.x - p.x <= 120;
  }
  // Une boule déjà en vol de ce côté suffit, sauf pour le grand.
  const enVol = etat.balles.some((b) => b.active && b.eclat === 0 && Math.sign(b.vx) === cote);
  if (x === null) {
    if (p.boules < PETER.boulesMax) c.ramasser = true;
    else if (Math.abs(p.x - d.x) > 20) {
      c.gauche = p.x > d.x;
      c.droite = !c.gauche;
    }
    c.lancer = false;
    return c;
  }
  if (p.boules === 0) {
    c.ramasser = true;
    c.lancer = false;
    return c;
  }
  if (Math.abs(p.x - x) > 3 && !(aPortee && p.regard === cote)) {
    c.gauche = p.x > x;
    c.droite = !c.gauche;
    c.lancer = false;
    return c;
  }
  if (p.regard !== cote) {
    c.gauche = cote < 0;
    c.droite = cote > 0;
    c.lancer = false;
    return c;
  }
  const grand = cible !== null && 'sorte' in cible && cible.sorte === 'grand';
  // Un appui, puis on relâche : un appui ne lance qu'une boule.
  c.lancer = aPortee && (!enVol || grand) && !etat.lancerTenu && p.lancer === 0;
  return c;
}

/** Joue jusqu'à `fin` ou au bout de `max` pas. Rend tous les événements. */
function jouer(etat: EtatDeLaPlaine, choisir: (e: EtatDeLaPlaine) => Readonly<CommandesDeLaPlaine>, fin: (e: EtatDeLaPlaine) => boolean, max = DUREE_TOTALE * 2): EvenementDeLaPlaine[] {
  const tous: EvenementDeLaPlaine[] = [];
  for (let i = 0; i < max && !fin(etat); i++) tous.push(...avancer(etat, choisir(etat)).enTableau());
  return tous;
}

/** Joue avec le pilote ; à chaque défaite, reprend (et compte). */
function jouerAvecLePilote(graine: number, jusqua: (e: EtatDeLaPlaine) => boolean = (e) => e.mode === 'fini') {
  const etat = etatDeDepart(graine);
  const c: CommandesDeLaPlaine = { ...AU_REPOS };
  const evenements: EvenementDeLaPlaine[] = [];
  let reprises = 0;
  for (let i = 0; i < DUREE_TOTALE * 3 && !jusqua(etat); i++) {
    evenements.push(...avancer(etat, pilote(etat, c)).enTableau());
    if (etat.mode === 'defaite') {
      reprises++;
      evenements.push(...reprendre(etat).enTableau());
    }
  }
  return { etat, evenements, reprises };
}

const compter = (ev: EvenementDeLaPlaine[], e: EvenementDeLaPlaine) => ev.filter((x) => x === e).length;

describe('le déroulé de la plaine', () => {
  it('sept moments, du départ à l’aube, quatre à cinq minutes', () => {
    expect(MOMENTS.map((m) => m.nom)).toEqual(['depart', 'veille-1', 'calme-1', 'veille-2', 'calme-2', 'veille-3', 'aube']);
    const secondes = DUREE_TOTALE * PAS;
    expect(secondes).toBeGreaterThanOrEqual(240);
    expect(secondes).toBeLessThanOrEqual(300);
    expect(MOMENTS.map((m) => m.duree * PAS)).toEqual([20, 50, 20, 60, 20, 60, 30]);
  });

  it('trois veilles ; la neige cesse au premier calme ; le grand vient à la deuxième et à la troisième', () => {
    expect(MOMENTS.filter((_, r) => estUneVeille(r)).length).toBe(3);
    expect(MOMENTS[rang('veille-1')].neige).toBe(true);
    expect(MOMENTS[rang('calme-1')].neige).toBe(false);
    expect(MOMENTS[rang('veille-1')].venue?.sortes).toEqual(['marcheur']);
    expect(MOMENTS[rang('veille-1')].venue?.cotes).toBe('un');
    expect(MOMENTS[rang('veille-2')].venue?.sortes).toEqual(['marcheur', 'corbeau']);
    expect(MOMENTS[rang('veille-1')].venue?.grand).toBeNull();
    // À la deuxième, au milieu, quand on connaît déjà les marcheurs et les corbeaux ; à la troisième, plus tôt.
    expect(MOMENTS[rang('veille-2')].venue?.grand).toBe(MOMENTS[rang('veille-2')].duree / 2);
    expect(MOMENTS[rang('veille-3')].venue?.grand).not.toBeNull();
    expect(MOMENTS[rang('veille-3')].venue!.grand!).toBeLessThan(MOMENTS[rang('veille-2')].venue!.grand!);
    // Chaque veille est plus serrée que la précédente, et laisse au moins trois secondes entre deux ombres.
    const venues = ['veille-1', 'veille-2', 'veille-3'].map((nom) => MOMENTS[rang(nom)].venue!);
    for (let i = 0; i < venues.length; i++) {
      expect(venues[i].intervalle * PAS).toBeGreaterThanOrEqual(3);
      if (i > 0) expect(venues[i].intervalle + venues[i].ecart / 2).toBeLessThan(venues[i - 1].intervalle + venues[i - 1].ecart / 2);
    }
    expect(MOMENTS[AUBE].nom).toBe('aube');
  });

  it('le point de passage est le début de la dernière veille commencée', () => {
    expect(pointDePassage(rang('depart'))).toBe(-1);
    expect(pointDePassage(rang('veille-1'))).toBe(rang('veille-1'));
    expect(pointDePassage(rang('calme-1'))).toBe(rang('veille-1'));
    expect(pointDePassage(rang('calme-2'))).toBe(rang('veille-2'));
    expect(pointDePassage(AUBE)).toBe(rang('veille-3'));
  });
});

describe('le joueur de test', () => {
  it('lance sur l’ombre la plus proche et finit l’épreuve, sans réveiller l’enfant', () => {
    for (const graine of [1, 7, 1986, 2026, 31337]) {
      const { etat, evenements, reprises } = jouerAvecLePilote(graine);
      expect(etat.mode, `graine ${graine}`).toBe('fini');
      expect(reprises, `graine ${graine}`).toBe(0);
      expect(compter(evenements, 'veille')).toBe(3);
      expect(compter(evenements, 'fini')).toBe(1);
      expect(compter(evenements, 'defait')).toBeGreaterThan(20);
    }
  });

  it('à l’aube, le dinosaure bâille, s’assoit, se couche en rond ; un tout petit ronflement', () => {
    const { etat, evenements } = jouerAvecLePilote(5);
    const ordre = evenements.filter((e) => ['aube', 'baille', 'assis', 'couche', 'fini'].includes(e));
    expect(ordre).toEqual(['aube', 'baille', 'assis', 'couche', 'fini']);
    expect(compter(evenements, 'ronfle')).toBeGreaterThanOrEqual(2);
    expect(etat.dino.pose).toBe('couche');
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max);
  });

  it('le dinosaure avance seul, toujours vers la droite, et Peter reste à côté de lui', () => {
    const etat = etatDeDepart(3);
    const c: CommandesDeLaPlaine = { ...AU_REPOS };
    let avant = etat.dino.x;
    for (let i = 0; i < DUREE_TOTALE && etat.mode === 'jeu'; i++) {
      avancer(etat, pilote(etat, c));
      expect(etat.dino.x).toBeGreaterThanOrEqual(avant);
      expect(Math.abs(etat.peter.x - etat.dino.x)).toBeLessThanOrEqual(PETER.ecartMax);
      avant = etat.dino.x;
    }
    expect(etat.dino.x).toBeGreaterThan(2000);
  });
});

describe('le nombre d’ombres', () => {
  it('neuf à la première veille, treize à la deuxième, quinze à la troisième, grands compris ; jamais plus que la réserve', () => {
    for (const graine of [1, 7, 1986, 2026, 31337]) {
      const etat = etatDeDepart(graine);
      const c: CommandesDeLaPlaine = { ...AU_REPOS };
      const venues = MOMENTS.map(() => 0);
      const grands = MOMENTS.map(() => 0);
      let ensemble = 0;
      jouer(
        etat,
        (e) => {
          for (const o of e.ombres)
            // Une ombre qui vient de venir : son premier pas, sans avoir été touchée (le grand qui recule revient).
            if (o.etat === 'vient' && o.ecoule === 1 && o.touches === 0) {
              venues[e.moment]++;
              if (o.sorte === 'grand') grands[e.moment]++;
            }
          ensemble = Math.max(ensemble, e.ombres.filter((o) => o.etat !== 'absente').length);
          return pilote(e, c);
        },
        (e) => e.mode === 'fini' || e.mode === 'defaite',
      );
      expect(etat.mode, `graine ${graine}`).toBe('fini');
      const v = (nom: string) => venues[rang(nom)];
      expect(v('veille-1'), `graine ${graine}`).toBeGreaterThanOrEqual(8);
      expect(v('veille-1')).toBeLessThanOrEqual(10);
      expect(v('veille-2'), `graine ${graine}`).toBeGreaterThanOrEqual(12);
      expect(v('veille-2')).toBeLessThanOrEqual(15);
      expect(v('veille-3'), `graine ${graine}`).toBeGreaterThanOrEqual(13);
      expect(v('veille-3')).toBeLessThanOrEqual(17);
      expect(grands.map((n, r) => (n > 0 ? MOMENTS[r].nom : '')).filter(Boolean)).toEqual(['veille-2', 'veille-3']);
      expect(grands[rang('veille-2')]).toBe(1);
      expect(grands[rang('veille-3')]).toBe(1);
      // Aucune ombre pendant les moments calmes.
      for (const nom of ['depart', 'calme-1', 'calme-2', 'aube']) expect(v(nom)).toBe(0);
      expect(ensemble).toBeLessThanOrEqual(OMBRES_MAX / 2);
    }
  });
});

describe('le joueur qui ne fait rien', () => {
  it('perd à la première veille : l’enfant se réveille, puis l’écran de la défaite', () => {
    const etat = etatDeDepart(1);
    const ev = jouer(etat, () => AU_REPOS, (e) => e.mode === 'defaite');
    expect(etat.mode).toBe('defaite');
    expect(MOMENTS[etat.moment].nom).toBe('veille-1');
    expect(compter(ev, 'fremit')).toBe(SOMMEIL.max);
    expect(ev.indexOf('reveil')).toBeLessThan(ev.indexOf('defaite'));
    expect(etat.defaites).toBe(1);
  });

  it('au réveil, plus aucune ombre ne reste près de lui', () => {
    const etat = etatDeDepart(2);
    jouer(etat, () => AU_REPOS, (e) => e.mode === 'reveil');
    expect(combienMenacent(etat)).toBe(0);
  });

  it('pendant l’écran de la défaite, rien ne bouge', () => {
    const etat = etatDeDepart(1);
    jouer(etat, () => AU_REPOS, (e) => e.mode === 'defaite');
    avancer(etat, AU_REPOS);
    const avant = JSON.stringify(etat);
    for (let i = 0; i < 200; i++) expect(avancer(etat, { ...AU_REPOS, droite: true, lancer: i % 2 === 0 }).n).toBe(0);
    expect(JSON.stringify(etat)).toBe(avant);
  });

  it('deux lancers enchaînés : le second geste repart de sa première pose', () => {
    const etat = etatDeDepart(5);
    etat.peter.boules = PETER.boulesMax;
    const viser = { ...AU_REPOS, viser: 1 as const };
    avancer(etat, viser);
    expect(etat.peter.pose).toBe('lance');
    const premier = etat.peter.ecoule;
    let pas = 1;
    while (etat.peter.lancer > 1 && pas < 100) {
      avancer(etat, viser);
      pas++;
    }
    avancer(etat, viser); // Le second lancer part.
    expect(etat.peter.pose).toBe('lance');
    expect(etat.peter.ecoule).toBe(premier);
  });
});

/** Met l'état au début d'un moment, sans ombre qui vienne d'elle-même pendant `n` pas. */
function auMoment(nom: string): EtatDeLaPlaine {
  const etat = etatDeDepart(4);
  etat.moment = rang(nom);
  etat.dansLeMoment = 0;
  etat.dino.pose = 'marche';
  return etat;
}

describe('le sommeil', () => {
  it('perd un cran par ombre qui touche ; la bulle frémit', () => {
    const etat = auMoment('calme-1');
    faireVenir(etat, 'marcheur', 1);
    const ev = jouer(etat, () => AU_REPOS, (e) => e.enfant.sommeil < SOMMEIL.max, 2000);
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max - 1);
    expect(ev).toContain('fremit');
    expect(ev).toContain('defait');
    expect(etat.enfant.fremit).toBeGreaterThan(0);
    expect(etat.ombres.find((o) => o.etat === 'defaite')?.aTouche).toBe(true);
  });

  it('regagne un cran après vingt secondes sans qu’une ombre touche, tout seul, jusqu’au bleu', () => {
    const etat = auMoment('calme-1');
    etat.enfant.sommeil = 1;
    const ev: EvenementDeLaPlaine[] = [];
    const bleus: number[] = [];
    for (let i = 0; i < SOMMEIL.reparation - 1; i++) {
      ev.push(...avancer(etat, AU_REPOS).enTableau());
      bleus.push(bleuDeLaBulle(etat.enfant));
    }
    expect(etat.enfant.sommeil).toBe(1);
    // La bulle rebleuit peu à peu pendant l'attente : on voit le sommeil revenir.
    expect(bleus[bleus.length - 1]).toBeGreaterThan(bleus[0]);
    for (let i = 1; i < bleus.length; i++) expect(bleus[i]).toBeGreaterThanOrEqual(bleus[i - 1]);
    ev.push(...avancer(etat, AU_REPOS).enTableau());
    expect(etat.enfant.sommeil).toBe(2);
    expect(compter(ev, 'repare')).toBe(1);
    // Encore vingt secondes : le bleu entier.
    etat.moment = rang('calme-1');
    etat.dansLeMoment = 0;
    for (let i = 0; i < SOMMEIL.reparation; i++) avancer(etat, AU_REPOS);
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max);
    expect(bleuDeLaBulle(etat.enfant)).toBe(1);
  });

  it('une ombre qui touche remet l’attente à zéro', () => {
    const etat = auMoment('calme-1');
    etat.enfant.sommeil = 2;
    etat.enfant.calme = SOMMEIL.reparation - 10;
    faireVenir(etat, 'marcheur', -1);
    etat.ombres[0].x = etat.dino.x - CAPSULE.porteeAuSol - 1;
    avancer(etat, AU_REPOS);
    avancer(etat, AU_REPOS);
    expect(etat.enfant.sommeil).toBe(1);
    expect(etat.enfant.calme).toBeLessThan(5);
  });
});

describe('les ombres', () => {
  it('le marcheur se défait en neige sous une boule', () => {
    const etat = auMoment('calme-1');
    faireVenir(etat, 'marcheur', 1);
    etat.ombres[0].x = etat.dino.x + 100;
    etat.peter.x = etat.dino.x;
    const ev = jouer(etat, (e) => ({ ...AU_REPOS, lancer: e.pas % 2 === 0 }), (e) => e.ombres[0].etat === 'defaite', 200);
    expect(ev).toContain('lance');
    expect(ev).toContain('touche');
    expect(etat.ombres[0].aTouche).toBe(false);
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max);
  });

  it('le corbeau vole trop haut pour une boule, puis pique et rase : alors une boule l’atteint', () => {
    const etat = auMoment('calme-1');
    faireVenir(etat, 'corbeau', 1);
    const k = etat.ombres[0];
    expect(k.z).toBe(OMBRE.corbeau.haut);
    // Haut, aucune boule ne monte jusqu'à lui (elles montent à 46 pixels au plus).
    expect(boulePres(k, k.x, 46, 8)).toBe(false);
    jouer(etat, () => AU_REPOS, (e) => e.ombres[0].etat === 'rase', 1000);
    expect(k.etat).toBe('rase');
    expect(boulePres(k, k.x, 44, 8)).toBe(true);
  });

  it('le corbeau qui n’est pas repoussé touche la bulle', () => {
    const etat = auMoment('calme-1');
    faireVenir(etat, 'corbeau', -1);
    const ev = jouer(etat, () => AU_REPOS, (e) => e.ombres[0].etat === 'defaite', 2000);
    expect(ev).toContain('fremit');
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max - 1);
  });

  it('le grand vient par l’arrière ; il recule à chaque boule et se défait à la troisième', () => {
    const etat = auMoment('calme-1');
    faireVenir(etat, 'grand', -1);
    const g = etat.ombres[0];
    expect(g.x).toBeLessThan(etat.dino.x);
    g.x = etat.dino.x - 90;
    etat.peter.x = etat.dino.x - 10;
    etat.peter.regard = -1;
    const ev = jouer(etat, (e) => ({ ...AU_REPOS, lancer: e.pas % 2 === 0 }), (e) => e.ombres[0].etat === 'defaite', 600);
    expect(compter(ev, 'touche')).toBe(OMBRE.grand.boules);
    expect(g.touches).toBe(3);
    expect(g.aTouche).toBe(false);
  });

  it('une veille en amène, d’un seul côté à la fois à la première', () => {
    const etat = etatDeDepart(9);
    const c: CommandesDeLaPlaine = { ...AU_REPOS };
    const cotes: number[] = [];
    jouer(
      etat,
      (e) => {
        for (const o of e.ombres)
          // Une ombre qui vient de venir : son premier pas.
          if (o.etat === 'vient' && o.ecoule === 1) cotes.push(o.cote);
        return pilote(e, c);
      },
      (e) => e.moment > rang('veille-1'),
    );
    expect(cotes.length).toBeGreaterThanOrEqual(5);
    // Par vagues de trois du même côté.
    for (let i = 0; i + 2 < cotes.length; i += 3) expect(new Set(cotes.slice(i, i + 3)).size).toBe(1);
  });

  it('elles apparaissent hors de l’écran, qui suit le dinosaure', () => {
    expect(ENTREE).toBeGreaterThan(W / 2 + OMBRE.grand.demiLargeur);
  });

  it('à l’aube, la lumière défait les ombres qui restent', () => {
    const etat = auMoment('veille-3');
    etat.dansLeMoment = MOMENTS[etat.moment].duree - 1;
    etat.prochaine = 999;
    faireVenir(etat, 'marcheur', 1);
    faireVenir(etat, 'corbeau', -1);
    const ev = avancer(etat, AU_REPOS).enTableau();
    expect(ev).toContain('aube');
    expect(combienMenacent(etat)).toBe(0);
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max);
  });
});

describe('Peter', () => {
  it('part les mains pleines, lance une boule par appui, ramasse trois boules en une demi-seconde', () => {
    const etat = etatDeDepart(1);
    expect(etat.peter.boules).toBe(PETER.boulesMax);
    avancer(etat, { ...AU_REPOS, lancer: true });
    for (let i = 0; i < 40; i++) avancer(etat, { ...AU_REPOS, lancer: true });
    expect(etat.peter.boules).toBe(PETER.boulesMax - 1);
    for (let i = 0; i < 200; i++) avancer(etat, { ...AU_REPOS, lancer: i % 2 === 0 });
    expect(etat.peter.boules).toBe(0);
    avancer(etat, { ...AU_REPOS, lancer: true });
    expect(etat.peter.boules).toBe(0);
    const ev: EvenementDeLaPlaine[] = [];
    for (let i = 0; i < PETER.ramasser; i++) ev.push(...avancer(etat, { ...AU_REPOS, ramasser: true }).enTableau());
    expect(etat.peter.boules).toBe(PETER.parRamassage);
    expect(ev).toContain('ramasse');
    for (let i = 0; i < PETER.ramasser * 3; i++) avancer(etat, { ...AU_REPOS, ramasser: true });
    expect(etat.peter.boules).toBe(PETER.boulesMax);
  });

  it('au doigt, toucher le haut d’un côté le tourne et lance', () => {
    const etat = etatDeDepart(1);
    expect(etat.peter.regard).toBe(1);
    const ev = avancer(etat, { ...AU_REPOS, viser: -1 }).enTableau();
    expect(etat.peter.regard).toBe(-1);
    expect(ev).toContain('lance');
    expect(etat.balles.some((b) => b.active && b.vx < 0)).toBe(true);
  });

  it('au départ, une boule défait le bonhomme de neige ; le dinosaure se lève, puis marche', () => {
    const etat = etatDeDepart(1);
    expect(etat.dino.pose).toBe('leve');
    etat.peter.x = etat.bonhomme.x - 80;
    const ev = jouer(etat, (e) => ({ ...AU_REPOS, lancer: e.pas === 1 }), (e) => e.bonhomme.etat === 'defait', 200);
    expect(ev).toContain('defait');
    jouer(etat, () => AU_REPOS, () => false, DINO.leve);
    expect(etat.dino.pose).toBe('marche');
  });
});

describe('la reprise', () => {
  it('au début de la veille en cours, les mains pleines, l’enfant rendormi', () => {
    const etat = etatDeDepart(1);
    jouer(etat, () => AU_REPOS, (e) => e.moment === rang('veille-1') && e.dansLeMoment === 0 && e.pas > 0);
    const dinoX = etat.dino.x;
    jouer(etat, (e) => ({ ...AU_REPOS, lancer: e.pas % 2 === 0 }), (e) => e.mode === 'defaite');
    expect(etat.mode).toBe('defaite');
    expect(etat.dino.x).toBeGreaterThan(dinoX);
    const ev = reprendre(etat).enTableau();
    expect(ev).toEqual(['reprise', 'veille']);
    expect(etat.mode).toBe('jeu');
    expect(etat.moment).toBe(rang('veille-1'));
    expect(etat.dansLeMoment).toBe(0);
    expect(etat.dino.x).toBe(dinoX);
    expect(etat.peter.boules).toBe(PETER.boulesMax);
    expect(etat.enfant.sommeil).toBe(SOMMEIL.max);
    expect(combienMenacent(etat)).toBe(0);
    expect(etat.balles.every((b) => !b.active)).toBe(true);
  });

  it('une défaite dans la deuxième veille reprend au début de la deuxième veille, pas avant', () => {
    const { etat } = jouerAvecLePilote(11, (e) => e.moment === rang('veille-2') && e.dansLeMoment === 100);
    const dinoX = etat.passage.dinoX;
    jouer(etat, () => AU_REPOS, (e) => e.mode === 'defaite');
    expect(etat.mode).toBe('defaite');
    reprendre(etat);
    expect(etat.moment).toBe(rang('veille-2'));
    expect(etat.dino.x).toBe(dinoX);
    // Et l'on peut finir après.
    const c: CommandesDeLaPlaine = { ...AU_REPOS };
    jouer(etat, (e) => pilote(e, c), (e) => e.mode !== 'jeu');
    expect(etat.mode).toBe('fini');
  });

  it('la reprise ne fait rien hors de la défaite', () => {
    const etat = etatDeDepart(1);
    expect(reprendre(etat).n).toBe(0);
    expect(etat.mode).toBe('jeu');
  });
});

describe('le hasard à graine', () => {
  it('la même graine et les mêmes actions donnent la même partie', () => {
    const a = jouerAvecLePilote(1234);
    const b = jouerAvecLePilote(1234);
    expect(a.evenements).toEqual(b.evenements);
    expect(JSON.stringify(a.etat)).toBe(JSON.stringify(b.etat));
  });

  it('une autre graine donne une autre partie', () => {
    const a = jouerAvecLePilote(1234, (e) => e.moment === rang('calme-1'));
    const b = jouerAvecLePilote(4321, (e) => e.moment === rang('calme-1'));
    expect(JSON.stringify(a.etat.ombres)).not.toBe(JSON.stringify(b.etat.ombres));
  });
});

describe('la mémoire', () => {
  it('un pas ne crée rien : les mêmes réserves, la même liste d’événements', () => {
    const etat = etatDeDepart(8);
    const ombres = etat.ombres;
    const lesOmbres = [...ombres];
    const balles = etat.balles;
    const lesBalles = [...balles];
    const c: CommandesDeLaPlaine = { ...AU_REPOS };
    const liste = avancer(etat, pilote(etat, c));
    for (let i = 0; i < DUREE_TOTALE && etat.mode === 'jeu'; i++) {
      expect(avancer(etat, pilote(etat, c))).toBe(liste);
      if ((etat.mode as string) === 'defaite') expect(reprendre(etat)).toBe(liste);
    }
    expect(etat.ombres).toBe(ombres);
    expect(etat.balles).toBe(balles);
    expect(ombres.length).toBe(OMBRES_MAX);
    expect(balles.length).toBe(BALLES_MAX);
    ombres.forEach((o, i) => expect(o).toBe(lesOmbres[i]));
    balles.forEach((b, i) => expect(b).toBe(lesBalles[i]));
  });

  // Avec `NODE_OPTIONS=--expose-gc npm test` : la mémoire jetée se mesure (sinon, ce test est sauté).
  const gc = (globalThis as { gc?: () => void }).gc;
  it.runIf(typeof gc === 'function')('la mémoire jetée pendant une partie reste presque nulle', () => {
    const etat = etatDeDepart(8);
    const c: CommandesDeLaPlaine = { ...AU_REPOS };
    // Des commandes sans calcul (le pilote, lui, crée des objets) : marcher, lancer, ramasser, et reprendre après la défaite.
    const jouerUnPas = (i: number) => {
      c.droite = i % 160 < 80;
      c.gauche = !c.droite;
      c.lancer = i % 9 < 2;
      c.ramasser = i % 400 > 360;
      avancer(etat, c);
      if (etat.mode === 'defaite') reprendre(etat);
    };
    // Le moteur JavaScript compile d'abord le code (ce qui prend de la mémoire) : on chauffe longtemps avant de mesurer.
    for (let i = 0; i < 30000; i++) jouerUnPas(i);
    gc?.();
    const avant = process.memoryUsage().heapUsed;
    for (let i = 0; i < 20000; i++) jouerUnPas(i);
    const octets = (process.memoryUsage().heapUsed - avant) / 20000;
    expect(octets).toBeLessThan(4);
  });

  it('cinq minutes de plaine se calculent vite', () => {
    const etat = etatDeDepart(8);
    const debut = performance.now();
    for (let i = 0; i < DUREE_TOTALE; i++) avancer(etat, AU_REPOS);
    // Bien moins d'une microseconde par pas en pratique ; une marge large pour les machines lentes.
    expect(performance.now() - debut).toBeLessThan(500);
  });
});
