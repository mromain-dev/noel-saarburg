/**
 * La glisse de l'enfant dans les étangs en isométrique (docs/etangs.md) : l'élan, le virage, la pirouette,
 * les pentes, les marches, les sauts. Sans Phaser, sans hasard : les mêmes commandes donnent toujours le même trajet.
 *
 * - **Glisser.** Sur la glace, la direction donne une poussée, pas une vitesse. Sans rien toucher, on file longtemps.
 * - **Virer.** Pousser de côté courbe le trajet sans rien perdre de l'élan. Plus on va vite, plus le virage est large.
 * - **Pas de frein.** Pousser en arrière ne fait que retenir un peu (`retenue`).
 * - **La neige** tient les patins : on y marche, lentement, on s'y arrête vite. On y tombe en riant (« pouf »).
 * - **Les pentes** font prendre de l'élan en descendant ; on les monte en poussant, plus vite avec de l'élan.
 * - **Les marches** : une case plus haute d'un niveau est un mur, l'enfant y rebondit doucement.
 *   Une case plus basse : il saute, et retombe plus loin. Le haut d'une pente qui s'arrête net est un tremplin.
 * - **La pirouette.** Agir fait tourner l'enfant sur lui-même avec un petit saut : il garde toute sa vitesse
 *   et part d'un coup dans l'autre sens (ou vers où l'on pousse). C'est la toupie.
 * - **Jamais de chute dans le vide**, jamais de mal : le bord d'un tableau ne se passe pas, sauf par un chenal.
 *
 * Tout se mesure dans le monde : en cases et en niveaux, en secondes ; la logique avance par pas de 1/50 de seconde.
 */

import { PAS } from '../config';
import { type Matiere, type Tableau, MUR, caseEn, sol, tableauEn } from './carte';

/** Les réglages de la glisse. Tous ici, pour les changer d'un coup (et sur le banc, adresse « ?banc#etangs »). */
export interface ReglagesDeLaGlisse {
  /** La poussée sur la glace, en cases par seconde² : l'élan qu'on prend. */
  elan: number;
  /** La part de la vitesse gardée après une seconde sans commande, sur la glace (0,92 : on file longtemps). */
  garde: number;
  /** La force du virage, en cases par seconde² : plus elle est grande, plus la courbe est serrée. */
  virage: number;
  /** Le virage le plus serré, en tours par seconde, même tout doucement. */
  virageMax: number;
  /** La vitesse au-delà de laquelle pousser sur la glace n'accélère plus, en cases par seconde. */
  vitesseMax: number;
  /** Sous cette vitesse, la poussée lance l'enfant droit où l'on pousse, sans courbe. */
  vitesseDeDepart: number;
  /** Pousser à l'envers : la part de la poussée qui retient (pas de frein : un peu seulement). */
  retenue: number;
  /** L'élan que donne une pente, en cases par seconde², vers le bas. */
  pente: number;
  /** La part de la vitesse gardée après une seconde sur la neige (presque rien : on s'arrête). */
  neige: number;
  /** La vitesse de la marche dans la neige, en cases par seconde. */
  vitesseNeige: number;
  /** La part de la vitesse gardée après une seconde sur le bois et la pierre. */
  gardeSol: number;
  /** La vitesse de la marche sur le bois et la pierre. */
  vitesseSol: number;
  /** La part de la vitesse rendue par un mur de glace ou de bois (un rebond doux). */
  rebond: number;
  /** La vitesse au-dessus de laquelle la neige fait « pouf », en cases par seconde. */
  vitessePouf: number;
  /** La durée de la pirouette, en secondes. */
  pirouette: number;
  /** Le nombre de tours de la pirouette. */
  tours: number;
  /** Le petit saut de la pirouette, en niveaux par seconde, vers le haut. */
  saut: number;
  /** La pesanteur, en niveaux par seconde². */
  pesanteur: number;
}

/** Les réglages du jeu. Une copie se règle sur le banc ; celle-ci ne change pas. */
export const GLISSE: Readonly<ReglagesDeLaGlisse> = {
  elan: 5,
  garde: 0.92,
  virage: 6,
  virageMax: 0.75,
  vitesseMax: 4.6,
  vitesseDeDepart: 0.6,
  retenue: 0.3,
  pente: 4,
  neige: 0.03,
  vitesseNeige: 1.7,
  gardeSol: 0.25,
  vitesseSol: 3,
  rebond: 0.4,
  vitessePouf: 1.3,
  pirouette: 0.5,
  tours: 2,
  saut: 3.2,
  pesanteur: 30,
};

/** Une copie des réglages du jeu, à régler. */
export function reglagesDuJeu(): ReglagesDeLaGlisse {
  return { ...GLISSE };
}

/** Ce que le joueur demande à un pas, déjà tourné vers le monde (src/etangs/iso.ts, `versLeMonde`). */
export interface CommandeDeGlisse {
  /** La poussée, de −1 à 1 sur chaque axe du monde ; sa longueur ne dépasse pas 1. */
  x: number;
  y: number;
  /** Un appui sur « agir », ce pas-ci : la pirouette. */
  pirouette: boolean;
}

export const IMMOBILE: Readonly<CommandeDeGlisse> = { x: 0, y: 0, pirouette: false };

/** L'enfant. Sa position est celle de ses patins, dans le monde. */
export interface Patineur {
  x: number;
  y: number;
  /** La hauteur de ses patins, en niveaux. */
  z: number;
  /** La vitesse, en cases par seconde. */
  vx: number;
  vy: number;
  /** La vitesse verticale, en niveaux par seconde. */
  vz: number;
  /** Il est en l'air (un saut, une marche descendue). */
  enLAir: boolean;
  /** Où il regarde, dans le monde, en radians (0 : vers +x). */
  cap: number;
  /** Les pas qui restent à la pirouette (0 : il ne tourne pas). */
  pirouette: number;
  /** Il est sur la neige. */
  dansLaNeige: boolean;
  /** Il est sur la glace, au sol : ses patins laissent un trait. */
  surLaGlace: boolean;
  /** De combien il penche dans le virage, de −1 à 1, pour l'image. */
  penche: number;
  /** La vitesse verticale du sol sous lui au dernier pas (sur une pente) : elle le lance s'il quitte le sol. */
  vzSol: number;
}

/** Ce qui arrive à un pas, pour le son et l'image. */
export type EvenementDeGlisse = 'pouf' | 'pirouette' | 'vite' | 'choc' | 'saut' | 'atterrit';

/** La vitesse où l'enfant « va vite » (il rit, dans le poste). */
export const VITE = 3.4;

/** Le rayon de l'enfant, en cases : ce qu'il occupe sur la glace. */
export const RAYON = 0.2;

/** Ce qu'on monte sans s'en apercevoir, en niveaux. Au-delà, c'est un mur. */
const FRANCHI = 0.35;

/** Le départ, immobile, à ce point du monde. */
export function patineurEn(tableaux: readonly Tableau[], x: number, y: number): Patineur {
  return {
    x,
    y,
    z: sol(tableaux, x, y),
    vx: 0,
    vy: 0,
    vz: 0,
    enLAir: false,
    cap: -Math.PI * 0.75,
    pirouette: 0,
    dansLaNeige: false,
    surLaGlace: true,
    penche: 0,
    vzSol: 0,
  };
}

/** La matière sous un point du monde (la glace hors des tableaux, qu'on n'atteint jamais). */
function matiereEn(tableaux: readonly Tableau[], x: number, y: number): Matiere {
  const c = caseEn(tableaux, x, y);
  return c ? c.matiere : 'glace';
}

/** La case sous l'enfant monte-t-elle ? Rend la poussée de la pente dans `pousseePente` (vers le bas). */
const pousseePente = { x: 0, y: 0 };
function penteSous(tableaux: readonly Tableau[], x: number, y: number): void {
  pousseePente.x = 0;
  pousseePente.y = 0;
  const c = caseEn(tableaux, x, y);
  if (!c || c.bloquee) return;
  if (c.pente === 1) pousseePente.y = 1;
  else if (c.pente === 2) pousseePente.x = -1;
  else if (c.pente === 3) pousseePente.y = -1;
  else if (c.pente === 4) pousseePente.x = 1;
}

/** Ce que le dernier choc contre un mur a touché, pour le « pouf » ou le petit bruit. */
let chocMatiere: Matiere | null = null;
let chocVitesse = 0;

/** Le tableau où se trouve l'enfant au début du demi-pas (sur un axe). */
let tableauDeLEnfant = -1;

/**
 * Un mur devant ce point ? La hauteur du sol y dépasse ce qu'on franchit depuis z. Le bord d'un tableau
 * est un mur aussi, sauf là où la glace continue dans le tableau voisin : les chenaux.
 */
function murEn(tableaux: readonly Tableau[], x: number, y: number, z: number): boolean {
  if (sol(tableaux, x, y) > z + FRANCHI) return true;
  const ailleurs = tableauEn(tableaux, x, y);
  return ailleurs !== tableauDeLEnfant && matiereEn(tableaux, x, y) !== 'glace';
}

/**
 * Avance d'un demi-pas sur un axe, en rebondissant sur les murs : le bord de devant de l'enfant (au rayon)
 * et ses deux côtés sont regardés.
 */
function avancerSurX(p: Patineur, t: readonly Tableau[], h: number, r: ReglagesDeLaGlisse): void {
  if (p.vx === 0) return;
  tableauDeLEnfant = tableauEn(t, p.x, p.y);
  const nx = p.x + p.vx * h;
  const bord = nx + (p.vx > 0 ? RAYON : -RAYON);
  const z = p.z;
  if (murEn(t, bord, p.y, z) || murEn(t, bord, p.y - RAYON * 0.6, z) || murEn(t, bord, p.y + RAYON * 0.6, z)) {
    chocMatiere = matiereEn(t, bord, p.y);
    chocVitesse = Math.max(chocVitesse, Math.abs(p.vx));
    p.vx = -p.vx * (chocMatiere === 'neige' ? r.rebond * 0.35 : r.rebond);
    return;
  }
  p.x = nx;
}

function avancerSurY(p: Patineur, t: readonly Tableau[], h: number, r: ReglagesDeLaGlisse): void {
  if (p.vy === 0) return;
  tableauDeLEnfant = tableauEn(t, p.x, p.y);
  const ny = p.y + p.vy * h;
  const bord = ny + (p.vy > 0 ? RAYON : -RAYON);
  const z = p.z;
  if (murEn(t, p.x, bord, z) || murEn(t, p.x - RAYON * 0.6, bord, z) || murEn(t, p.x + RAYON * 0.6, bord, z)) {
    chocMatiere = matiereEn(t, p.x, bord);
    chocVitesse = Math.max(chocVitesse, Math.abs(p.vy));
    p.vy = -p.vy * (chocMatiere === 'neige' ? r.rebond * 0.35 : r.rebond);
    return;
  }
  p.y = ny;
}

/**
 * Avance la glisse d'un pas. Range dans `evenements` ce qui arrive (le tableau est vidé d'abord).
 * Rend l'élan du « pouf », de 0 à 1, s'il y en a un, pour la neige qui vole.
 */
export function glisser(p: Patineur, c: CommandeDeGlisse, t: readonly Tableau[], r: ReglagesDeLaGlisse, evenements: EvenementDeGlisse[]): number {
  evenements.length = 0;
  const dt = PAS;
  const vitesseAvant = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  const dansLaNeigeAvant = p.dansLaNeige;
  let pouf = 0;

  // La poussée, jamais plus longue que 1.
  let px = c.x;
  let py = c.y;
  const lp = Math.sqrt(px * px + py * py);
  if (lp > 1) {
    px /= lp;
    py /= lp;
  }

  // La pirouette : on garde l'élan, on part dans l'autre sens, ou vers où l'on pousse ; un petit saut.
  if (c.pirouette && p.pirouette === 0) {
    p.pirouette = Math.max(1, Math.round(r.pirouette / dt));
    if (lp > 0.2) {
      const l = Math.min(1, lp);
      p.vx = (px / l) * vitesseAvant;
      p.vy = (py / l) * vitesseAvant;
    } else {
      p.vx = -p.vx;
      p.vy = -p.vy;
    }
    if (!p.enLAir) {
      p.enLAir = true;
      p.vz = r.saut;
    }
    evenements.push('pirouette');
  }

  const matiere = matiereEn(t, p.x, p.y);
  let penche = 0;
  if (!p.enLAir && lp > 0) {
    if (matiere === 'glace') {
      // Lancé : la poussée va droit où l'on pousse. En route : elle se partage entre l'élan et le virage.
      const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const lance = Math.min(1, v / r.vitesseDeDepart);
      const droit = 1 - lance;
      p.vx += px * r.elan * dt * droit;
      p.vy += py * r.elan * dt * droit;
      const v2 = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (v2 > 1e-6 && lance > 0) {
        const ux = p.vx / v2;
        const uy = p.vy / v2;
        const long = px * ux + py * uy;
        const cote = -px * uy + py * ux;
        // L'élan : pousser dans le sens de la marche accélère (moins près de la vitesse la plus grande) ; à l'envers, retient un peu.
        const gain = long > 0 ? long * r.elan * Math.max(0, 1 - v2 / r.vitesseMax) : long * r.elan * r.retenue;
        const nv = Math.max(0, v2 + gain * dt * lance);
        // Le virage : tourner la vitesse sans la perdre.
        const vMin = Math.max(v2, 0.05);
        const omegaMax = r.virageMax * 2 * Math.PI;
        const omega = Math.max(-omegaMax, Math.min(omegaMax, (cote * r.virage) / vMin)) * lance;
        const a = Math.atan2(uy, ux) + omega * dt;
        p.vx = Math.cos(a) * nv;
        p.vy = Math.sin(a) * nv;
        penche = Math.max(-1, Math.min(1, (omega * v2) / (r.virage || 1)));
      }
    } else {
      // Sur la neige, le bois, la pierre : on marche où l'on pousse, sans dépasser sa vitesse.
      const vmax = matiere === 'neige' ? r.vitesseNeige : r.vitesseSol;
      const force = r.elan * (matiere === 'neige' ? 1.8 : 1.4);
      const avant = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      p.vx += px * force * dt;
      p.vy += py * force * dt;
      const apres = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const plafond = Math.max(avant, vmax);
      if (apres > plafond) {
        p.vx *= plafond / apres;
        p.vy *= plafond / apres;
      }
    }
  }
  p.penche += (penche - p.penche) * 0.2;

  if (!p.enLAir) {
    // La pente : elle pousse vers le bas.
    penteSous(t, p.x, p.y);
    p.vx += pousseePente.x * r.pente * dt;
    p.vy += pousseePente.y * r.pente * dt;
    // Ce que la matière garde de la vitesse.
    const garde = Math.pow(matiere === 'glace' ? r.garde : matiere === 'neige' ? r.neige : r.gardeSol, dt);
    p.vx *= garde;
    p.vy *= garde;
  }

  // Avancer, en deux demi-pas, en rebondissant sur les murs.
  chocMatiere = null;
  chocVitesse = 0;
  for (let i = 0; i < 2; i++) {
    avancerSurX(p, t, dt / 2, r);
    avancerSurY(p, t, dt / 2, r);
  }
  if (chocMatiere !== null && chocVitesse > 0.4) {
    if (chocMatiere === 'neige' && chocVitesse > r.vitessePouf) {
      pouf = Math.max(pouf, Math.min(1, chocVitesse / r.vitesseMax));
      evenements.push('pouf');
    } else evenements.push('choc');
  }

  // La hauteur : on suit le sol, on saute d'une marche, on retombe.
  const h = sol(t, p.x, p.y);
  if (p.enLAir) {
    p.vz -= r.pesanteur * dt;
    p.z += p.vz * dt;
    if (p.z <= h) {
      const chute = -p.vz;
      p.z = h;
      p.vz = 0;
      p.enLAir = false;
      p.vzSol = 0;
      if (chute > 4) {
        if (matiereEn(t, p.x, p.y) === 'neige') {
          pouf = Math.max(pouf, Math.min(1, chute / 12));
          evenements.push('pouf');
        } else evenements.push('atterrit');
      }
    }
  } else if (h < MUR) {
    const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (h < p.z - (v * dt * 1.1 + 0.03)) {
      // Le sol s'en va : une marche, ou le haut d'un tremplin.
      p.enLAir = true;
      p.vz = Math.max(0, p.vzSol);
      if (p.vz > 1.5) evenements.push('saut');
    } else {
      p.vzSol = (h - p.z) / dt;
      p.z = h;
    }
  }

  // La neige : y entrer vite fait « pouf ».
  const sous = matiereEn(t, p.x, p.y);
  p.dansLaNeige = !p.enLAir && sous === 'neige';
  p.surLaGlace = !p.enLAir && sous === 'glace';
  if (p.dansLaNeige && !dansLaNeigeAvant && vitesseAvant > r.vitessePouf && !evenements.includes('pouf')) {
    pouf = Math.max(pouf, Math.min(1, vitesseAvant / r.vitesseMax));
    evenements.push('pouf');
  }

  // Où il regarde : là où il va ; pendant la pirouette, il tourne sur lui-même (l'image s'en charge).
  const vApres = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  if (vApres > 0.15) p.cap = Math.atan2(p.vy, p.vx);
  else if (lp > 0.2) p.cap = Math.atan2(py, px);
  if (p.pirouette > 0) p.pirouette--;
  if (vitesseAvant < VITE && vApres >= VITE) evenements.push('vite');
  return pouf;
}

/** L'angle de la pirouette en cours, à ajouter au cap pour l'image (0 hors pirouette). */
export function tourDeLaPirouette(p: Patineur, r: ReglagesDeLaGlisse): number {
  if (p.pirouette <= 0) return 0;
  const total = Math.max(1, Math.round(r.pirouette / PAS));
  const tt = 1 - p.pirouette / total;
  // Vite au début, plus doux à la fin : comme une toupie qui ralentit.
  const e = 1 - (1 - tt) * (1 - tt);
  return e * r.tours * 2 * Math.PI;
}
