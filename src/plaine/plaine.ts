/**
 * La plaine, pas à pas, sans Phaser. Voir docs/plaine.md.
 *
 * `avancer(etat, commandes)` fait un pas fixe de 1/50 de seconde : le dinosaure marche, Peter marche à côté, lance,
 * ramasse ; les boules volent ; les ombres viennent et se défont en neige ; le sommeil de l'enfant se perd et se répare.
 * Il rend les événements du pas (pour le son et l'écran) : toujours la même liste, vidée à chaque pas.
 *
 * Le sommeil remplace la vie. Une ombre qui touche la bulle la fait frémir : un cran de moins. Vingt secondes sans
 * qu'une ombre touche, et la bulle retrouve un cran de bleu, toute seule. À zéro, l'enfant se réveille en criant :
 * l'écran de la défaite, puis `reprendre` au début de la veille, les mains pleines, sans reproche.
 *
 * La mémoire : un pas ne crée aucun objet (pas de fermeture, pas de tableau neuf). Tout vient des réserves de l'état.
 */

import { melange } from '../core/hasard';
import { BOULE, DINO, type EtatDeLaPlaine, type Evenements, PETER, type Peter, SOMMEIL, tirer } from './etat';
import { avancerLesOmbres, boulePres, defaireToutes, faireVenirSelonLaVeille, recevoirUneBoule, viderLesOmbres } from './ombres';
import { AUBE, DEROULE_DE_L_AUBE, MOMENTS, estUneVeille } from './veilles';

/** Ce que le joueur tient à ce pas : clavier, manette et doigt ramenés à quatre gestes. */
export interface CommandesDeLaPlaine {
  /** Marcher à gauche, à droite (tenus). */
  gauche: boolean;
  droite: boolean;
  /** Lancer (tenu) : un appui lance une boule, du côté où Peter regarde. */
  lancer: boolean;
  /** Se baisser pour ramasser (tenu). */
  ramasser: boolean;
  /** Au doigt : toucher le haut de l'écran d'un côté tourne Peter de ce côté et lance. 0 : rien. */
  viser: -1 | 0 | 1;
}

/** Ne rien faire. */
export const AU_REPOS: Readonly<CommandesDeLaPlaine> = Object.freeze({ gauche: false, droite: false, lancer: false, ramasser: false, viser: 0 });

/** Le bonhomme de neige du départ : sa demi-largeur et sa hauteur. */
export const BONHOMME = { demiLargeur: 8, hauteur: 40 } as const;

function changerDePose(p: Peter, pose: Peter['pose']): void {
  if (p.pose === pose) p.ecoule++;
  else {
    p.pose = pose;
    p.ecoule = 0;
  }
}

/** Entre dans le moment `rang` : ses événements, et le point de passage au début d'une veille. */
function entrer(etat: EtatDeLaPlaine, rang: number): void {
  const avant = MOMENTS[etat.moment];
  etat.moment = rang;
  etat.dansLeMoment = 0;
  etat.prochaine = 0;
  etat.venues = 0;
  etat.grandVenu = false;
  const m = MOMENTS[rang];
  if (avant.neige && !m.neige) etat.evenements.ajouter('neige-cesse');
  if (estUneVeille(rang)) {
    etat.evenements.ajouter('veille');
    etat.passage.moment = rang;
    etat.passage.dinoX = etat.dino.x;
    etat.passage.hasard = etat.hasard;
    etat.cote = tirer(etat) < 0.5 ? -1 : 1;
  } else if (rang === AUBE) {
    // La lumière défait les ombres qui restent.
    etat.evenements.ajouter('aube');
    defaireToutes(etat);
  } else etat.evenements.ajouter('calme');
}

/** Un pas du dinosaure. Ce qu'il avance reste dans `dino.avance`. */
function avancerLeDino(etat: EtatDeLaPlaine): void {
  const d = etat.dino;
  d.ecoule++;
  d.avance = 0;
  if (etat.moment === AUBE) {
    const t = etat.dansLeMoment;
    if (t === DEROULE_DE_L_AUBE.baille) {
      d.pose = 'baille';
      d.ecoule = 0;
      etat.evenements.ajouter('baille');
    } else if (t === DEROULE_DE_L_AUBE.assis) {
      d.pose = 'assis';
      d.ecoule = 0;
      etat.evenements.ajouter('assis');
    } else if (t === DEROULE_DE_L_AUBE.couche) {
      d.pose = 'couche';
      d.ecoule = 0;
      etat.evenements.ajouter('couche');
    }
    if (t >= DEROULE_DE_L_AUBE.ronfle && (t - DEROULE_DE_L_AUBE.ronfle) % DEROULE_DE_L_AUBE.entreDeuxRonflements === 0) etat.evenements.ajouter('ronfle');
  }
  if (d.pose === 'leve') {
    if (d.ecoule >= DINO.leve) {
      d.pose = 'marche';
      d.ecoule = 0;
    }
    return;
  }
  if (d.pose !== 'marche') return;
  d.x += DINO.vitesse;
  d.avance = DINO.vitesse;
  if (d.ecoule % DINO.pas === 0) etat.evenements.ajouter('pas-du-dino');
}

/** Lance une boule du côté où Peter regarde, s'il en a une et qu'une place est libre dans la réserve. */
function lancer(etat: EtatDeLaPlaine): void {
  const p = etat.peter;
  if (p.boules <= 0 || p.lancer > 0) return;
  const balles = etat.balles;
  for (let i = 0; i < balles.length; i++) {
    const b = balles[i];
    if (b.active) continue;
    b.active = true;
    b.x = p.x + p.regard * 6;
    b.z = BOULE.depart;
    b.vx = p.regard * BOULE.vx;
    b.vz = BOULE.vz;
    b.eclat = 0;
    p.boules--;
    p.lancer = PETER.lancer;
    p.ramasse = 0;
    // Le geste repart de sa première pose, même enchaîné à un autre lancer.
    p.pose = 'lance';
    p.ecoule = 0;
    etat.evenements.ajouter('lance');
    return;
  }
}

/** Un pas de Peter, d'après les commandes. */
function avancerPeter(etat: EtatDeLaPlaine, c: Readonly<CommandesDeLaPlaine>): void {
  const p = etat.peter;
  const depart = p.x;
  const appui = c.lancer && !etat.lancerTenu;
  etat.lancerTenu = c.lancer;
  if (p.lancer > 0) p.lancer--;
  if (c.viser !== 0 && p.lancer === 0) {
    p.regard = c.viser;
    lancer(etat);
  } else if (appui) lancer(etat);

  if (p.lancer > 0) {
    // Le geste du lancer : il ne marche pas pendant ce temps.
    changerDePose(p, 'lance');
  } else if (c.ramasser && p.boules < PETER.boulesMax) {
    changerDePose(p, 'baisse');
    p.ramasse++;
    if (p.ramasse >= PETER.ramasser) {
      p.boules = Math.min(PETER.boulesMax, p.boules + PETER.parRamassage);
      p.ramasse = 0;
      etat.evenements.ajouter('ramasse');
    }
  } else if (c.gauche !== c.droite) {
    p.regard = c.gauche ? -1 : 1;
    p.x += p.regard * PETER.vitesse;
    p.ramasse = 0;
    changerDePose(p, 'marche');
  } else {
    p.ramasse = 0;
    changerDePose(p, 'debout');
  }
  // Il reste à côté du dinosaure.
  const min = etat.dino.x - PETER.ecartMax;
  const max = etat.dino.x + PETER.ecartMax;
  if (p.x < min) p.x = min;
  else if (p.x > max) p.x = max;
  p.dx = p.x - depart;
}

/** Un pas des boules en vol : elles touchent le bonhomme, une ombre, ou retombent dans la neige. */
function avancerLesBalles(etat: EtatDeLaPlaine): void {
  const balles = etat.balles;
  const ombres = etat.ombres;
  const portee = BOULE.rayon + BOULE.marge;
  for (let i = 0; i < balles.length; i++) {
    const b = balles[i];
    if (!b.active) continue;
    if (b.eclat > 0) {
      b.eclat--;
      if (b.eclat === 0) b.active = false;
      continue;
    }
    b.x += b.vx;
    b.z += b.vz;
    b.vz -= BOULE.gravite;
    const bh = etat.bonhomme;
    if (bh.etat === 'debout' && Math.abs(b.x - bh.x) <= BONHOMME.demiLargeur + portee && b.z <= BONHOMME.hauteur + portee) {
      bh.etat = 'defait';
      bh.ecoule = 0;
      b.eclat = BOULE.eclat;
      etat.evenements.ajouter('touche');
      etat.evenements.ajouter('defait');
      continue;
    }
    let touche = false;
    for (let j = 0; j < ombres.length && !touche; j++) {
      if (!boulePres(ombres[j], b.x, b.z, portee)) continue;
      recevoirUneBoule(etat, ombres[j]);
      touche = true;
    }
    if (touche) {
      b.eclat = BOULE.eclat;
      continue;
    }
    if (b.z <= 0) {
      b.z = 0;
      b.eclat = BOULE.eclat;
      etat.evenements.ajouter('ecrase');
    }
  }
}

/** Le sommeil : un cran de moins par ombre qui touche ; un cran de plus après vingt secondes calmes. */
function avancerLeSommeil(etat: EtatDeLaPlaine, touches: number): void {
  const e = etat.enfant;
  e.souffle++;
  if (e.fremit > 0) e.fremit--;
  if (touches > 0) {
    e.sommeil = Math.max(0, e.sommeil - touches);
    e.calme = 0;
    e.fremit = SOMMEIL.fremissement;
    if (e.sommeil === 0) {
      // Il se réveille en criant. Les ombres se défont : rien ne reste autour de lui.
      etat.mode = 'reveil';
      etat.reveil = SOMMEIL.reveil;
      etat.evenements.ajouter('reveil');
      defaireToutes(etat);
    }
    return;
  }
  if (e.sommeil >= SOMMEIL.max) {
    e.calme = Math.min(e.calme + 1, SOMMEIL.reparation);
    return;
  }
  e.calme++;
  if (e.calme >= SOMMEIL.reparation) {
    e.sommeil++;
    e.calme = 0;
    etat.evenements.ajouter('repare');
  }
}

/** Un pas fixe de la plaine. Rend les événements du pas (la même liste à chaque pas, à lire tout de suite). */
export function avancer(etat: EtatDeLaPlaine, commandes: Readonly<CommandesDeLaPlaine> = AU_REPOS): Evenements {
  etat.evenements.vider();
  if (etat.mode === 'defaite' || etat.mode === 'fini') return etat.evenements;
  etat.pas++;

  if (etat.mode === 'reveil') {
    // Une seconde : il s'assoit dans la bulle et crie. Plus rien ne vient ; les ombres finissent de se défaire.
    etat.dino.avance = 0;
    etat.peter.dx = 0;
    avancerLesOmbres(etat);
    avancerLesBalles(etat);
    if (etat.enfant.fremit > 0) etat.enfant.fremit--;
    etat.reveil--;
    if (etat.reveil <= 0) {
      etat.mode = 'defaite';
      etat.defaites++;
      etat.evenements.ajouter('defaite');
    }
    return etat.evenements;
  }

  avancerLeDino(etat);
  avancerPeter(etat, commandes);
  avancerLesBalles(etat);
  faireVenirSelonLaVeille(etat);
  const touches = avancerLesOmbres(etat);
  avancerLeSommeil(etat, touches);
  if (etat.bonhomme.etat === 'defait') etat.bonhomme.ecoule++;
  if (etat.mode !== 'jeu') return etat.evenements;

  etat.dansLeMoment++;
  if (etat.dansLeMoment >= MOMENTS[etat.moment].duree) {
    if (etat.moment === MOMENTS.length - 1) {
      etat.mode = 'fini';
      etat.evenements.ajouter('fini');
    } else entrer(etat, etat.moment + 1);
  }
  return etat.evenements;
}

/**
 * La reprise, quand le joueur quitte l'écran de la défaite : au début de la veille en cours, les mains pleines,
 * l'enfant rendormi, le dinosaure là où il était. Le hasard change un peu : la veille ne revient pas tout à fait pareille.
 */
export function reprendre(etat: EtatDeLaPlaine): Evenements {
  etat.evenements.vider();
  if (etat.mode !== 'defaite') return etat.evenements;
  const rang = Math.max(0, etat.passage.moment);
  const d = etat.dino;
  d.x = etat.passage.dinoX;
  d.pose = 'marche';
  d.ecoule = 0;
  d.avance = 0;
  const p = etat.peter;
  p.x = d.x + PETER.departX;
  p.dx = 0;
  p.regard = 1;
  p.pose = 'debout';
  p.ecoule = 0;
  p.boules = PETER.boulesMax;
  p.ramasse = 0;
  p.lancer = 0;
  const e = etat.enfant;
  e.sommeil = SOMMEIL.max;
  e.calme = 0;
  e.fremit = 0;
  viderLesOmbres(etat);
  for (let i = 0; i < etat.balles.length; i++) etat.balles[i].active = false;
  etat.hasard = melange(etat.passage.hasard, etat.defaites);
  etat.reveil = 0;
  etat.mode = 'jeu';
  // Une touche encore tenue ne lance pas tout de suite.
  etat.lancerTenu = true;
  etat.evenements.ajouter('reprise');
  // On rentre dans la veille comme la première fois, sans la neige qui cesse une seconde fois.
  etat.moment = rang;
  entrer(etat, rang);
  return etat.evenements;
}
