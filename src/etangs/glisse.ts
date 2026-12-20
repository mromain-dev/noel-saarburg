/**
 * La glisse de l'enfant sur la glace (docs/etangs.md, étape 1) : l'élan, le virage, la pirouette, la congère.
 * Sans Phaser, sans hasard : les mêmes commandes donnent toujours le même trajet.
 *
 * - **Glisser.** La direction donne une poussée, pas une vitesse. Sans rien toucher, on file tout droit, longtemps.
 * - **Virer.** Pousser de côté courbe le trajet sans rien perdre de l'élan. Plus on va vite, plus le virage est large
 *   (le rayon vaut vitesse² / virage).
 * - **Pas de frein.** Pousser en arrière ne fait que retenir un peu (`retenue`).
 * - **La congère.** Le bord de l'étang est de la neige tassée sur la glace : on s'y enfonce, elle amortit, on s'arrête.
 *   Jamais de chute, jamais de rebond brutal. On ne passe jamais le bord.
 * - **La pirouette.** Agir fait tourner l'enfant sur lui-même : il garde toute sa vitesse et part d'un coup
 *   dans l'autre sens (ou vers où l'on pousse).
 *
 * Tout se mesure en pixels de l'écran (320 × 256) et en secondes ; la logique avance par pas de 1/50 de seconde.
 */

import { PAS, W, H } from '../config';

/** Les réglages de la glisse. Tous ici, pour les changer d'un coup (et sur le banc, adresse « ?banc#etangs »). */
export interface ReglagesDeLaGlisse {
  /** La poussée, en pixels par seconde² : l'élan qu'on prend. */
  elan: number;
  /** La part de la vitesse gardée après une seconde sans commande (0,92 : on file longtemps). */
  garde: number;
  /** La force du virage, en pixels par seconde² : plus elle est grande, plus la courbe est serrée. */
  virage: number;
  /** Le virage le plus serré, en tours par seconde, même tout doucement. */
  virageMax: number;
  /** La vitesse au-delà de laquelle pousser n'accélère plus, en pixels par seconde. */
  vitesseMax: number;
  /** Sous cette vitesse, la poussée lance l'enfant droit où l'on pousse, sans courbe. */
  vitesseDeDepart: number;
  /** Pousser à l'envers : la part de la poussée qui retient (pas de frein : un peu seulement). */
  retenue: number;
  /** L'épaisseur de la congère sur le bord de la glace, en pixels. */
  neige: number;
  /** Combien la neige amortit, par seconde, au fond de la congère. */
  amorti: number;
  /** La vitesse au-dessus de laquelle la congère fait « pouf ». */
  vitessePouf: number;
  /** La durée de la pirouette, en secondes. */
  pirouette: number;
  /** Le nombre de tours de la pirouette. */
  tours: number;
}

/** Les réglages du jeu. Une copie se règle sur le banc ; celle-ci ne change pas. */
export const GLISSE: Readonly<ReglagesDeLaGlisse> = {
  elan: 150,
  garde: 0.92,
  virage: 170,
  virageMax: 0.75,
  vitesseMax: 150,
  vitesseDeDepart: 18,
  retenue: 0.3,
  neige: 10,
  amorti: 9,
  vitessePouf: 22,
  pirouette: 0.5,
  tours: 2,
};

/** Une copie des réglages du jeu, à régler. */
export function reglagesDuJeu(): ReglagesDeLaGlisse {
  return { ...GLISSE };
}

/** Ce que le joueur demande à un pas. */
export interface CommandeDeGlisse {
  /** La poussée, de −1 à 1 sur chaque axe (x vers la droite, y vers le bas) ; sa longueur ne dépasse pas 1. */
  x: number;
  y: number;
  /** Un appui sur « agir », ce pas-ci : la pirouette. */
  pirouette: boolean;
}

export const IMMOBILE: Readonly<CommandeDeGlisse> = { x: 0, y: 0, pirouette: false };

/** Un côté de l'écran, où un chenal peut ouvrir vers un étang voisin. */
export type Cote = 'nord' | 'sud' | 'est' | 'ouest';

/** Une ouverture de chenal sur le bord d'un étang. */
export interface OuvertureDeChenal {
  cote: Cote;
  /** Centre du chenal sur l'axe perpendiculaire (y pour est/ouest, x pour nord/sud). */
  position: number;
  /** Demi-largeur totale du chenal (glace + congères), en pixels. */
  demiLargeur: number;
}

/**
 * La forme d'un étang : un ovale aux bords un peu bosselés.
 * `bosses` : pour chaque harmonique k (1, 2, 3…), son ampleur et sa phase ; le bord est à `rayon(θ) = 1 + Σ a·sin(kθ + φ)`.
 */
export interface FormeDeLEtang {
  cx: number;
  cy: number;
  /** Les demi-axes, en pixels. */
  a: number;
  b: number;
  bosses: readonly { k: number; ampleur: number; phase: number }[];
  /** Optionnel : une île au milieu (on glisse autour, avec sa propre congère). */
  ile?: FormeDeLEtang;
  /** Optionnel : ouvertures vers les étangs voisins. */
  chenaux?: readonly OuvertureDeChenal[];
}

/** Le bord rapporté au centre : 1 sur le bord, moins de 1 dedans. */
function rapport(f: FormeDeLEtang, x: number, y: number): number {
  const u = (x - f.cx) / f.a;
  const v = (y - f.cy) / f.b;
  const rho = Math.sqrt(u * u + v * v);
  const theta = Math.atan2(v, u);
  let r = 1;
  for (let i = 0; i < f.bosses.length; i++) {
    const b = f.bosses[i];
    r += b.ampleur * Math.sin(b.k * theta + b.phase);
  }
  return rho / r;
}

/** La distance signée au bord de l'ovale seul : positive dedans, négative dehors. */
function profondeurOvale(f: FormeDeLEtang, x: number, y: number): number {
  const r = rapport(f, x, y);
  const gx = rapport(f, x + 0.5, y) - rapport(f, x - 0.5, y);
  const gy = rapport(f, x, y + 0.5) - rapport(f, x, y - 0.5);
  const g = Math.sqrt(gx * gx + gy * gy) || 1e-6;
  return (1 - r) / g;
}

/** Union douce de deux distances signées, pour raccorder un chenal sans angle sec. */
function smax(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

/** Distance signée d'un point à la glace d'un chenal : positive dedans, négative dehors. */
function profondeurChenal(f: FormeDeLEtang, c: OuvertureDeChenal, x: number, y: number): number {
  let dx = 0;
  let dy = 0;
  if (c.cote === 'est') {
    dx = Math.max(f.cx - x, 0, x - (W + 40));
    dy = Math.abs(y - c.position);
  } else if (c.cote === 'ouest') {
    dx = Math.max(x - f.cx, 0, -40 - x);
    dy = Math.abs(y - c.position);
  } else if (c.cote === 'sud') {
    dx = Math.abs(x - c.position);
    dy = Math.max(f.cy - y, 0, y - (H + 40));
  } else {
    dx = Math.abs(x - c.position);
    dy = Math.max(y - f.cy, 0, -40 - y);
  }
  return c.demiLargeur - Math.sqrt(dx * dx + dy * dy);
}

/** Distance signée complète : ovale, union douce des chenaux, moins l'île éventuelle. */
function profondeurBrute(f: FormeDeLEtang, x: number, y: number): number {
  let d = profondeurOvale(f, x, y);
  const chenaux = f.chenaux;
  if (chenaux) {
    for (let i = 0; i < chenaux.length; i++) d = smax(d, profondeurChenal(f, chenaux[i], x, y), 12);
  }
  if (f.ile) {
    const dIle = -profondeurOvale(f.ile, x, y);
    if (dIle < d) d = dIle;
  }
  return d;
}

/** Un vecteur rendu par `normale`, réutilisé (aucune mémoire jetée à chaque pas). */
export interface Vecteur {
  x: number;
  y: number;
}

/**
 * La profondeur d'un point dans l'étang, en pixels : positive sur la glace, nulle sur le bord, négative dehors.
 * Une approximation de la distance au bord, juste tout près du bord (c'est là qu'elle sert).
 * Si `n` est donné, il reçoit la normale du bord, tournée vers l'extérieur de la glace.
 */
export function profondeur(f: FormeDeLEtang, x: number, y: number, n?: Vecteur): number {
  if (!f.ile && (!f.chenaux || f.chenaux.length === 0)) {
    const r = rapport(f, x, y);
    const gx = rapport(f, x + 0.5, y) - rapport(f, x - 0.5, y);
    const gy = rapport(f, x, y + 0.5) - rapport(f, x, y - 0.5);
    const g = Math.sqrt(gx * gx + gy * gy) || 1e-6;
    if (n) {
      n.x = gx / g;
      n.y = gy / g;
    }
    return (1 - r) / g;
  }
  const d = profondeurBrute(f, x, y);
  if (n) {
    const nx = profondeurBrute(f, x - 0.5, y) - profondeurBrute(f, x + 0.5, y);
    const ny = profondeurBrute(f, x, y - 0.5) - profondeurBrute(f, x, y + 0.5);
    const g = Math.sqrt(nx * nx + ny * ny) || 1e-6;
    n.x = nx / g;
    n.y = ny / g;
  }
  return d;
}

/** L'enfant sur la glace. Sa position est celle de ses patins. */
export interface Patineur {
  x: number;
  y: number;
  /** La vitesse, en pixels par seconde. */
  vx: number;
  vy: number;
  /** Où il regarde, en radians (0 : vers la droite, π/2 : vers le bas). */
  cap: number;
  /** Les pas qui restent à la pirouette (0 : il ne tourne pas). */
  pirouette: number;
  /** Il est dans la congère. */
  dansLaNeige: boolean;
  /** De combien il penche dans le virage, de −1 (à gauche) à 1 (à droite), pour l'image. */
  penche: number;
}

/** Ce qui arrive à un pas, pour le son et l'image. */
export type EvenementDeGlisse = 'pouf' | 'pirouette' | 'vite';

/** La vitesse où l'enfant « va vite » (il rira, plus tard, dans le poste). */
export const VITE = 110;

const n = { x: 0, y: 0 };

/**
 * Avance la glisse d'un pas. Range dans `evenements` ce qui arrive (le tableau est vidé d'abord).
 * Rend l'élan du « pouf », de 0 à 1, s'il y en a un, pour la neige qui vole.
 */
export function glisser(p: Patineur, c: CommandeDeGlisse, f: FormeDeLEtang, r: ReglagesDeLaGlisse, evenements: EvenementDeGlisse[]): number {
  evenements.length = 0;
  const dt = PAS;
  const vitesseAvant = Math.hypot(p.vx, p.vy);

  // La poussée, jamais plus longue que 1.
  let px = c.x;
  let py = c.y;
  const lp = Math.hypot(px, py);
  if (lp > 1) {
    px /= lp;
    py /= lp;
  }

  // La pirouette : on garde l'élan, on part dans l'autre sens, ou vers où l'on pousse.
  if (c.pirouette && p.pirouette === 0) {
    p.pirouette = Math.max(1, Math.round(r.pirouette / dt));
    if (lp > 0.2) {
      const v = vitesseAvant;
      p.vx = (px / Math.min(1, lp)) * v;
      p.vy = (py / Math.min(1, lp)) * v;
    } else {
      p.vx = -p.vx;
      p.vy = -p.vy;
    }
    evenements.push('pirouette');
  }

  // Pousser.
  const v = Math.hypot(p.vx, p.vy);
  let penche = 0;
  if (lp > 0) {
    // Lancé : la poussée va droit où l'on pousse. En route : elle se partage entre l'élan et le virage.
    const lance = Math.min(1, v / r.vitesseDeDepart);
    const droit = 1 - lance;
    p.vx += px * r.elan * dt * droit;
    p.vy += py * r.elan * dt * droit;
    const v2 = Math.hypot(p.vx, p.vy);
    if (v2 > 1e-6 && lance > 0) {
      const ux = p.vx / v2;
      const uy = p.vy / v2;
      const long = px * ux + py * uy;
      const cote = -px * uy + py * ux;
      // L'élan : pousser dans le sens de la marche accélère (moins près de la vitesse la plus grande) ; à l'envers, retient un peu.
      const gain = long > 0 ? long * r.elan * Math.max(0, 1 - v2 / r.vitesseMax) : long * r.elan * r.retenue;
      const nv = Math.max(0, v2 + gain * dt * lance);
      // Le virage : tourner la vitesse sans la perdre.
      const vMin = Math.max(v2, 1);
      const omegaMax = r.virageMax * 2 * Math.PI;
      const omega = Math.max(-omegaMax, Math.min(omegaMax, (cote * r.virage) / vMin)) * lance;
      const a = Math.atan2(uy, ux) + omega * dt;
      p.vx = Math.cos(a) * nv;
      p.vy = Math.sin(a) * nv;
      penche = Math.max(-1, Math.min(1, (omega * v2) / (r.virage || 1)));
    }
  }
  p.penche += (penche - p.penche) * 0.2;

  // La glace : on file, on garde presque tout.
  const garde = Math.pow(r.garde, dt);
  p.vx *= garde;
  p.vy *= garde;

  // Avancer.
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // La congère : la neige amortit, d'autant plus qu'on s'y enfonce ; le bord ne se passe jamais.
  let prof = profondeur(f, p.x, p.y, n);
  const dedans = prof < r.neige;
  let pouf = 0;
  if (dedans) {
    const s = Math.min(1, 1 - prof / r.neige);
    const amorti = Math.exp(-r.amorti * s * dt);
    // Ce qui pousse vers le dehors s'amortit deux fois plus vite.
    const sortant = p.vx * n.x + p.vy * n.y;
    p.vx *= amorti;
    p.vy *= amorti;
    if (sortant > 0) {
      const enPlus = sortant * amorti * (1 - amorti);
      p.vx -= n.x * enPlus;
      p.vy -= n.y * enPlus;
    }
    if (!p.dansLaNeige && vitesseAvant > r.vitessePouf) {
      pouf = Math.min(1, vitesseAvant / r.vitesseMax);
      evenements.push('pouf');
    }
  }
  p.dansLaNeige = dedans;
  for (let i = 0; i < 3 && prof < 0; i++) {
    // Au bord : on reste sur la glace, et ce qui sortait s'arrête.
    p.x += n.x * (prof - 0.01);
    p.y += n.y * (prof - 0.01);
    const sortant = p.vx * n.x + p.vy * n.y;
    if (sortant > 0) {
      p.vx -= n.x * sortant;
      p.vy -= n.y * sortant;
    }
    prof = profondeur(f, p.x, p.y, n);
  }

  // Où il regarde : là où il va ; pendant la pirouette, il tourne sur lui-même (l'image s'en charge).
  const vApres = Math.hypot(p.vx, p.vy);
  if (vApres > 4) p.cap = Math.atan2(p.vy, p.vx);
  else if (lp > 0.2) p.cap = Math.atan2(py, px);
  if (p.pirouette > 0) p.pirouette--;
  if (vitesseAvant < VITE && vApres >= VITE) evenements.push('vite');
  return pouf;
}

/** L'angle de la pirouette en cours, à ajouter au cap pour l'image (0 hors pirouette). */
export function tourDeLaPirouette(p: Patineur, r: ReglagesDeLaGlisse): number {
  if (p.pirouette <= 0) return 0;
  const total = Math.max(1, Math.round(r.pirouette / PAS));
  const t = 1 - p.pirouette / total;
  // Vite au début, plus doux à la fin : comme une toupie qui ralentit.
  const e = 1 - (1 - t) * (1 - t);
  return e * r.tours * 2 * Math.PI;
}
