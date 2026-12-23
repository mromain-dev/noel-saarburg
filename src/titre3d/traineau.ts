import { T_ECLAT, borner, lisser } from './choregraphie';
import { LIGNE, TEMPO } from '../titre/minutage';
import { type BruitDuDecor, Chemin, type DecorDuJeu, type Matiere, type Matrice, type Plateau, articuler, composer, hasardDe, lieuDe, matiere, poserVers } from './decor';
import { Atelier, type Forme, type V3, moins, plus } from './formes';

/**
 * Le décor de This Old Dream : le traîneau du père Noël traverse la séquence titre (docs/titre.md, « Le décor de chaque jeu »).
 * Une fois le logo complet, il passe au loin derrière les lettres, vire hors de l'écran, revient tout près et passe devant
 * dans une traînée d'or. Le père Noël fait signe. Tant que le logo reste, il repasse de temps en temps, d'un côté puis de l'autre.
 */

const enum M {
  Pelage,
  Ventre,
  Bois,
  Sabot,
  Rouge,
  RougeSombre,
  Or,
  Blanc,
  Peau,
  Noir,
  Sac,
  Bleu,
  Vert,
  Nez,
  Lampe,
  Cuir,
}

const MATIERES: Record<M, Matiere> = {
  [M.Pelage]: matiere('#a8693a'),
  [M.Ventre]: matiere('#e2b98a'),
  [M.Bois]: matiere('#ecd9b0'),
  [M.Sabot]: matiere('#3a2620'),
  [M.Rouge]: matiere('#e01f2c', 0.35),
  [M.RougeSombre]: matiere('#8c1024'),
  [M.Or]: matiere('#f5c451', 0.9),
  [M.Blanc]: matiere('#f6f6ff'),
  [M.Peau]: matiere('#f2b28c'),
  [M.Noir]: matiere('#241c2c', 0.4),
  [M.Sac]: matiere('#8a5a34'),
  [M.Bleu]: matiere('#2f7fd8', 0.3),
  [M.Vert]: matiere('#3fae49', 0.3),
  [M.Nez]: matiere('#ff2a1c', 3.4),
  [M.Lampe]: matiere('#ffb84a', 3.2),
  [M.Cuir]: matiere('#c8853a'),
};

/** Un renne sans ses pattes : `chef` a le nez rouge, qui brille. */
export function renne(chef: boolean): Forme {
  const a = new Atelier();
  a.tube(M.Pelage, [[-0.62, 1.0, 0], [-0.5, 1.03, 0], [-0.2, 1.02, 0], [0.15, 1.0, 0], [0.45, 1.05, 0], [0.62, 1.12, 0]], [0.12, 0.21, 0.25, 0.24, 0.23, 0.12], 8, 1.05);
  a.boule(M.Ventre, [0.5, 1.0, 0], [0.17, 0.2, 0.17], 6);
  // Le cou, la tête, le museau.
  a.tube(M.Pelage, [[0.45, 1.1, 0], [0.66, 1.36, 0], [0.78, 1.6, 0]], [0.18, 0.125, 0.1], 6);
  a.tube(M.Pelage, [[0.68, 1.64, 0], [0.84, 1.66, 0], [1.02, 1.57, 0], [1.16, 1.5, 0]], [0.08, 0.125, 0.09, 0.06], 6);
  a.boule(M.Ventre, [1.12, 1.49, 0], [0.09, 0.065, 0.075], 6);
  a.boule(chef ? M.Nez : M.Noir, [1.21, 1.53, 0], chef ? 0.085 : 0.045, 6);
  a.boule(M.Blanc, [-0.68, 1.1, 0], [0.09, 0.08, 0.06], 6);
  a.deux((s) => {
    a.boule(M.Noir, [0.92, 1.69, s * 0.1], 0.03, 4);
    a.plaque(M.Pelage, [[0.76, 1.7, s * 0.08], [0.68, 1.8, s * 0.26], [0.7, 1.68, s * 0.22]], [0.03, 0, 0]);
    // Les bois : une perche qui monte vers l'arrière puis revient, et ses andouillers.
    a.tube(M.Bois, [[0.78, 1.74, s * 0.05], [0.66, 1.94, s * 0.17], [0.64, 2.16, s * 0.27], [0.78, 2.36, s * 0.27]], [0.04, 0.036, 0.032, 0.02], 4);
    a.tube(M.Bois, [[0.69, 1.89, s * 0.14], [0.88, 2.0, s * 0.17], [0.98, 2.14, s * 0.17]], [0.032, 0.028, 0.018], 4);
    a.tube(M.Bois, [[0.64, 2.12, s * 0.25], [0.46, 2.26, s * 0.31]], [0.03, 0.018], 4);
  });
  // Le harnais rouge, ses grelots d'or, les traits de cuir qui filent vers l'arrière.
  a.tube(M.Rouge, [[0.5, 1.16, 0], [0.58, 1.24, 0]], [0.2, 0.18], 8);
  a.tube(M.Rouge, [[-0.12, 1.02, 0], [0.02, 1.01, 0]], 0.262, 8, 1.05);
  for (const z of [-0.12, 0, 0.12]) a.boule(M.Or, [0.68, 1.06 - Math.abs(z) * -0.6, z], 0.05, 5);
  a.deux((s) => a.boule(M.Or, [-0.05, 1.2, s * 0.17], 0.045, 5));
  return a.finir();
}

/** Le haut d'une patte (le pivot est à la hanche), puis le bas et son sabot (le pivot est au genou). */
const CUISSE = 0.44;
const cuisse = () => new Atelier().tube(M.Pelage, [[0, 0.06, 0], [0, -0.2, 0], [0, -CUISSE, 0]], [0.1, 0.075, 0.048], 5).finir();
const jambe = () => new Atelier().tube(M.Ventre, [[0, 0.02, 0], [0, -0.36, 0]], [0.047, 0.036], 5).tube(M.Sabot, [[0, -0.36, 0], [0.015, -0.47, 0]], [0.042, 0.055], 5).finir();

/** Le flanc du traîneau : la ligne du haut et celle du bas, du dossier à la proue qui s'enroule. */
const HAUT_DU_FLANC: readonly [number, number][] = [[-1.2, 1.5], [-1.0, 1.3], [-0.6, 1.02], [-0.1, 0.9], [0.4, 0.92], [0.78, 1.06], [1.0, 1.3], [1.24, 1.42]];
const BAS_DU_FLANC: readonly [number, number][] = [[-1.12, 1.42], [-1.02, 0.8], [-0.72, 0.52], [-0.1, 0.44], [0.45, 0.46], [0.86, 0.62], [1.1, 0.96], [1.28, 1.34]];

/** Le traîneau, le sac de cadeaux et le père Noël, sauf le bras qui fait signe. */
export function traineau(): Forme {
  const a = new Atelier();
  const L = 0.46;
  const n = HAUT_DU_FLANC.length;
  // La coque : deux flancs un peu évasés, le fond, tout en faces plates, puis les liserés d'or.
  a.deux((s) => {
    const h = (k: number): V3 => [HAUT_DU_FLANC[k][0], HAUT_DU_FLANC[k][1], s * (L + 0.05)];
    const b = (k: number): V3 => [BAS_DU_FLANC[k][0], BAS_DU_FLANC[k][1], s * L];
    for (let k = 0; k + 1 < n; k++) a.face(M.Rouge, b(k), b(k + 1), h(k + 1), h(k));
    a.tube(M.Or, HAUT_DU_FLANC.map((_, k) => h(k)), 0.045, 5);
    a.tube(M.Or, BAS_DU_FLANC.slice(1, -1).map((_, k) => plus(b(k + 1), [0, 0.03, s * 0.02])), 0.028, 4);
    // Une volute d'or sur le flanc.
    const volute = Array.from({ length: 11 }, (_, k): V3 => {
      const u = k / 10;
      return [0.12 - 0.2 * (1 - u * 0.75) * Math.cos(u * 8), 0.69 + 0.15 * (1 - u * 0.75) * Math.sin(u * 8), s * (L + 0.05)];
    });
    a.tube(M.Or, volute, 0.022, 4);
    // Les patins, qui s'enroulent devant, et leurs montants.
    a.tube(M.Or, [[-1.25, 0.2, s * 0.42], [-1.0, 0.1, s * 0.42], [0.8, 0.1, s * 0.42], [1.25, 0.2, s * 0.42], [1.5, 0.48, s * 0.42], [1.46, 0.78, s * 0.42], [1.26, 0.8, s * 0.42]], 0.045, 5);
    for (const x of [-0.75, 0, 0.7]) a.tube(M.Or, [[x - 0.05, 0.1, s * 0.42], [x, 0.56, s * 0.42]], 0.032, 4);
  });
  for (let k = 0; k + 1 < n; k++) {
    const [p, q] = [BAS_DU_FLANC[k], BAS_DU_FLANC[k + 1]];
    a.face(M.RougeSombre, [p[0], p[1], -L], [q[0], q[1], -L], [q[0], q[1], L], [p[0], p[1], L]);
  }
  // Le dossier et la banquette.
  a.boite(M.RougeSombre, [-0.28, 1.05, 0], [0.09, 0.32, 0.42]).boite(M.Cuir, [0.02, 0.8, 0], [0.24, 0.08, 0.42]);
  // Le sac, bien rempli : des paquets et leurs rubans en dépassent.
  a.boule(M.Sac, [-0.72, 1.3, 0], [0.44, 0.5, 0.42], 10).tube(M.Cuir, [[-0.72, 1.68, 0], [-0.72, 1.76, 0]], 0.27, 8);
  const paquet = (m: M, r: M, c: V3, d: number, lacet: number) => {
    a.boite(m, c, [d, d, d], lacet).boite(r, c, [d * 1.05, d * 1.05, d * 0.22], lacet).boite(r, c, [d * 0.22, d * 1.05, d * 1.05], lacet);
    a.boule(r, plus(c, [0, d * 1.25, d * 0.3]), d * 0.32, 5).boule(r, plus(c, [0, d * 1.25, -d * 0.3]), d * 0.32, 5);
  };
  paquet(M.Bleu, M.Or, [-0.6, 1.9, 0.16], 0.17, 0.4);
  paquet(M.Vert, M.Rouge, [-0.84, 1.9, -0.12], 0.18, -0.3);
  paquet(M.Blanc, M.Rouge, [-0.98, 1.78, 0.2], 0.13, 0.9);
  // Le père Noël : le manteau, la ceinture, le col.
  a.boule(M.Rouge, [0.1, 1.24, 0], [0.32, 0.42, 0.33], 10);
  a.tube(M.Noir, [[0.1, 1.12, 0], [0.1, 1.2, 0]], 0.335, 10).boite(M.Or, [0.43, 1.16, 0], [0.03, 0.06, 0.07]);
  a.tube(M.Blanc, [[0.12, 1.56, 0], [0.12, 1.63, 0]], 0.19, 8);
  a.deux((s) => a.tube(M.Rouge, [[0.15, 0.98, s * 0.17], [0.5, 1.0, s * 0.18], [0.6, 0.78, s * 0.18]], [0.15, 0.13, 0.11], 6));
  // La main droite tient les rênes ; la gauche, vers nous, fait signe (`bras`).
  a.tube(M.Rouge, [[0.12, 1.44, 0.28], [0.32, 1.24, 0.36], [0.58, 1.3, 0.26]], [0.12, 0.11, 0.09], 6).tube(M.Blanc, [[0.56, 1.29, 0.27], [0.63, 1.31, 0.24]], 0.1, 6).boule(M.Vert, [0.7, 1.33, 0.22], 0.09, 6);
  // La tête : la barbe, la moustache, les joues, le bonnet et son pompon.
  a.boule(M.Peau, [0.16, 1.79, 0], 0.18, 8);
  a.boule(M.Blanc, [0.24, 1.64, 0], [0.16, 0.22, 0.2], 8).boule(M.Blanc, [0.12, 1.74, 0], [0.16, 0.13, 0.205], 8);
  a.deux((s) => a.boule(M.Blanc, [0.34, 1.74, s * 0.06], [0.05, 0.035, 0.08], 5).boule(M.Noir, [0.325, 1.84, s * 0.07], 0.024, 4));
  a.boule(M.Peau, [0.36, 1.79, 0], 0.045, 5);
  a.tube(M.Rouge, [[0.14, 1.9, 0], [0.06, 2.06, 0], [-0.1, 2.16, 0], [-0.26, 2.1, 0.04], [-0.34, 1.98, 0.06]], [0.185, 0.15, 0.1, 0.065, 0.03], 8);
  a.tube(M.Blanc, [[0.17, 1.86, 0], [0.14, 1.94, 0]], 0.2, 8).boule(M.Blanc, [-0.36, 1.93, 0.06], 0.075, 6);
  // La lanterne, sur la proue.
  a.tube(M.Or, [[1.02, 1.28, 0], [1.1, 1.74, 0], [1.24, 1.8, 0]], 0.025, 4).boule(M.Lampe, [1.26, 1.64, 0], [0.075, 0.1, 0.075], 6).boite(M.Or, [1.26, 1.76, 0], [0.06, 0.025, 0.06]).boite(M.Or, [1.26, 1.53, 0], [0.06, 0.02, 0.06]);
  return a.finir();
}

/** Le bras gauche, levé (le pivot est à l'épaule), et sa moufle. */
const bras = () => new Atelier().tube(M.Rouge, [[0, 0, 0], [0.04, 0.26, 0], [0, 0.48, 0]], [0.125, 0.105, 0.09], 6).tube(M.Blanc, [[0, 0.47, 0], [0, 0.55, 0]], 0.11, 6).boule(M.Vert, [0, 0.66, 0], [0.09, 0.12, 0.07], 6).boule(M.Vert, [0.09, 0.62, 0], 0.045, 5).finir();
/** Un trait de cuir d'une unité de long, entre deux bêtes. */
const lien = () => new Atelier().tube(M.Cuir, [[0, 0, 0], [1, 0, 0]], 1, 4).finir();

/** La taille du traîneau dans la scène, et les rangs de l'attelage : leur avance sur le traîneau, dans l'unité du modèle. */
const ECHELLE = 0.47;
const RANGS = [2.3, 3.95, 5.6] as const;
/** Chaque renne : son rang, son côté, le retard de son galop. */
const RENNES: readonly (readonly [rang: number, cote: number, retard: number])[] = [[0, -0.36, 0], [0, 0.36, 0.45], [1, -0.36, 0.25], [1, 0.36, 0.7], [2, 0, 0.1]];
const PATTES: readonly (readonly [x: number, z: number, retard: number])[] = [[0.42, -0.12, 0], [0.42, 0.12, 0.12], [-0.45, -0.12, 0.52], [-0.45, 0.12, 0.64]];
/** Ils galopent en mesure : une foulée par temps de la musique. Les grelots sonnent dessus. */
const GALOPS_PAR_SECONDE = TEMPO / 60;

/**
 * Le chemin d'un passage, en secondes : de gauche à droite au loin, derrière le logo ; un virage hors de l'écran ;
 * puis de droite à gauche, tout près, en montant. Il ne traverse le plan des lettres (z = 0) que loin d'elles.
 */
export const PASSAGE = new Chemin([
  [0, -22, 8.4, -24],
  [1.1, -6.5, 7.8, -21],
  [2.1, 7.6, 1.6, -15],
  [2.8, 10.6, -1.8, -7],
  [3.3, 8.2, -2.3, 0.6],
  [4.0, 4.6, -1.75, 2.2],
  [5.1, 0.4, -0.55, 2.7],
  [6.2, -3.6, 1.2, 2.2],
  [7.0, -8.4, 3.6, 0.4],
]);
/** Le premier passage part juste après l'éclat ; les suivants reviennent, en miroir une fois sur deux. */
export const DEPART = T_ECLAT + 0.45;
export const PERIODE = 24;

const POUDRE = 900;
const VIE_DE_LA_POUDRE = 1.5;

/** Où en est le passage au temps `t` : ses secondes, de 0 à sa durée, et son côté ; ou `null`. */
export function passageA(t: number): { u: number; miroir: number; rang: number } | null {
  if (t < DEPART) return null;
  const rang = Math.floor((t - DEPART) / PERIODE);
  const u = t - DEPART - rang * PERIODE;
  // L'attelage dépasse devant, la poudre reste un peu derrière : le passage finit une fois tout parti.
  return u <= PASSAGE.duree + VIE_DE_LA_POUDRE ? { u, miroir: rang % 2 ? -1 : 1, rang } : null;
}

/** La place d'une bête ou du traîneau : à `avance` du traîneau sur le chemin, à `cote` de son axe. */
function surLeChemin(d: number, avance: number, cote: number, bond = 0): Matrice {
  const ou = d + avance * ECHELLE;
  const p = PASSAGE.aLaDistance(ou);
  const { avant, virage } = PASSAGE.cap(ou, 0.5);
  // Il se penche dans le virage, comme un oiseau.
  const penche = borner(virage * 2.4, -0.75, 0.75);
  const droit = poserVers(p, [avant[0], avant[1] * 0.75, avant[2]], [0, 1, 0], ECHELLE);
  const [c, s] = [Math.cos(-penche), Math.sin(-penche)];
  return composer(droit, [1, 0, 0, 0, 0, c, -s, bond, 0, s, c, cote]);
}

const FORMES = { traineau: 0, bras: 1, renne: 2, chef: 3, cuisse: 4, jambe: 5, lien: 6 } as const;

function placer(plateau: Plateau, t: number): void {
  const passage = passageA(t);
  if (!passage) return;
  const { u, miroir, rang } = passage;
  const d = PASSAGE.distance(u);
  const parti = u > PASSAGE.duree;

  if (!parti) {
    const voile = (m: Matrice) => 0.5 * lisser(4, 34, -m[11]);
    // Un passage en miroir se retourne tout entier : le père Noël nous fait toujours signe du bon côté.
    const poser = (k: number, m: Matrice, v = voile(m)) => plateau.forme(k, miroir < 0 ? m.map((x, i) => (i < 4 ? -x : x)) : m, v);
    const luge = surLeChemin(d, 0, 0, 0.05 * Math.sin(t * 5.2));
    poser(FORMES.traineau, luge);
    // Il agite la main, par petites salves.
    poser(FORMES.bras, composer(luge, composer([1, 0, 0, 0, 0, 0.88, 0.47, 1.44, 0, -0.47, 0.88, -0.26], articuler([0, 0, 0], salut(t)))));
    const tirer = (a: V3, b: V3, epais: number, v: number) => {
      const l = Math.hypot(...moins(b, a));
      const m = poserVers(a, moins(b, a), [0, 1, 0], epais * ECHELLE) as number[];
      for (const k of [0, 4, 8]) m[k] *= l / (epais * ECHELLE);
      poser(FORMES.lien, m, v);
    };
    const attaches: V3[] = [lieuDe(luge, [1.1, 0.75, -0.3]), lieuDe(luge, [1.1, 0.75, 0.3])];
    const main = lieuDe(luge, [0.74, 1.34, 0.22]);
    RENNES.forEach(([r, cote, retard], i) => {
      const phase = (t * GALOPS_PAR_SECONDE + retard) * Math.PI * 2;
      // Le bond : le corps monte et bascule un peu à chaque foulée.
      const m = composer(surLeChemin(d, RANGS[r], cote, 0.1 * Math.sin(phase + 1)), articuler([0, 0, 0], 0.09 * Math.cos(phase + 1)));
      const v = voile(m);
      poser(r === 2 ? FORMES.chef : FORMES.renne, m, v);
      for (const [x, z, decale] of PATTES) {
        const f = phase - decale * Math.PI * 2;
        const hanche = composer(m, articuler([x, 0.95, z], (x > 0 ? 0.25 : -0.2) + 0.85 * Math.sin(f)));
        poser(FORMES.cuisse, hanche, v);
        // Le genou plie quand la patte revient vers l'avant.
        poser(FORMES.jambe, composer(hanche, articuler([0, -CUISSE, 0], (x > 0 ? -1 : 1) * (0.25 + 0.75 * Math.max(0, Math.cos(f))) * (x > 0 ? 1 : 0.8))), v);
      }
      // Les traits de cuir : du poitrail au rang de derrière, puis les rênes jusqu'à la main.
      const cotes = cote ? [Math.sign(cote)] : [-1, 1];
      for (const s of cotes) {
        const k = s < 0 ? 0 : 1;
        const poitrail = lieuDe(m, [0.5, 1.02, s * 0.24]);
        tirer(attaches[k], poitrail, 0.022, v);
        attaches[k] = poitrail;
      }
      if (i > 2) tirer(main, lieuDe(m, [0.62, 1.44, 0]), 0.014, v);
    });
    // Le nez du premier renne et la lanterne éclairent autour d'eux.
    const chef = surLeChemin(d, RANGS[2], 0);
    const briller = ([x, y, z]: V3, force: number, r: number, v: number, b: number) => plateau.point(x * miroir, y, z, -1, force * r, force * v, force * b, -1);
    briller(lieuDe(chef, [1.24, 1.55, 0]), 1.2 + 0.4 * Math.sin(t * 5), 1, 0.12, 0.05);
    const lampe = lieuDe(luge, [1.26, 1.64, 0]);
    briller(lampe, 1.1 + 0.2 * Math.sin(t * 13), 1, 0.6, 0.16);
    // Le chrome des lettres prend l'or de la lanterne quand il passe devant.
    Object.assign(plateau.lampe, { x: lampe[0] * miroir, y: lampe[1], force: 1.5 * lisser(-0.5, 1.5, lampe[2]) * lisser(7, 3, Math.abs(lampe[0])), doree: true });
  }

  // La poudre d'or : chaque grain naît sous les patins, s'écarte, tombe et scintille. Au loin, moins de grains, plus fins.
  for (let i = 0; i < POUDRE; i++) {
    const age = (((u + (i / POUDRE) * VIE_DE_LA_POUDRE) % VIE_DE_LA_POUDRE) + VIE_DE_LA_POUDRE) % VIE_DE_LA_POUDRE;
    const ne = u - age;
    if (ne < 0 || ne > PASSAGE.duree) continue;
    const k = rang * 4096 + Math.floor((ne + 9) / VIE_DE_LA_POUDRE + i / POUDRE) * 977 + i * 7;
    const [h1, h2, h3, h4] = [hasardDe(k, 1), hasardDe(k, 2), hasardDe(k, 3), hasardDe(k, 4)];
    // Une sur quatre naît sous les sabots, les autres derrière le traîneau.
    const p = PASSAGE.aLaDistance(PASSAGE.distance(ne) + ECHELLE * (i % 4 ? -1.1 + h4 * 1.6 : RANGS[i % 3] - 0.5 + h4));
    const x = age / VIE_DE_LA_POUDRE;
    const ouvre = 0.1 + 0.42 * Math.sqrt(x);
    const vif = (1 - x) ** 1.4 * (0.45 + 0.55 * Math.sin(t * (9 + 14 * h1) + h2 * 40)) * (i % 4 ? 1 : 0.6);
    if (vif < 0.04) continue;
    const loin = lisser(-34, -2, p[2]);
    const force = vif * (0.7 + 2 * loin);
    plateau.point(
      (p[0] + (h1 - 0.5) * ouvre) * miroir,
      p[1] + 0.12 * ECHELLE + (h2 - 0.5) * ouvre - 0.34 * age * age,
      p[2] + (h3 - 0.5) * ouvre,
      0.012 + 0.032 * h4 * h4,
      force * 1.6,
      force * (0.62 + 0.5 * h3 * (1 - x)),
      force * (0.1 + 0.5 * h3 * (1 - x) ** 3),
      h4 > 0.93 && loin > 0.6 ? -1 : 0,
    );
  }
}

/** Les grelots sur un temps, comme un galop : la ligne de partition, et sa force. */
const SECOUSSES: readonly (readonly [ligne: number, force: number])[] = [[0, 1], [2, 0.6], [3, 0.35]];
/** La caméra, au milieu devant le logo ; à cette distance ou plus près, les grelots sont au plus fort. */
const OREILLE: V3 = [0, 0, 6.6];
const TOUT_PRES = 4;

/** Les grelots des rennes entre deux instants : ils tintent au loin, se rapprochent, passent, et s'en vont avec l'attelage. */
export function grelots(debut: number, fin: number): BruitDuDecor[] {
  const liste: BruitDuDecor[] = [];
  const TEMPS = 4 * LIGNE;
  for (let k = Math.max(0, Math.floor(debut / TEMPS)); k * TEMPS < fin; k++) {
    SECOUSSES.forEach(([ligne, force], i) => {
      const t = (k * 4 + ligne) * LIGNE;
      const passage = t >= debut && t < fin ? passageA(t) : null;
      if (!passage) return;
      const { u, miroir } = passage;
      const [x, y, z] = PASSAGE.aLaDistance(PASSAGE.distance(u) + RANGS[1] * ECHELLE);
      const pres = Math.min(1, TOUT_PRES / Math.hypot(x - OREILLE[0], y - OREILLE[1], z - OREILLE[2]));
      // Il sort de l'image : on l'entend encore un peu s'éloigner.
      const parti = 1 - lisser(PASSAGE.duree, PASSAGE.duree + VIE_DE_LA_POUDRE, u);
      liste.push({ t, rang: k * SECOUSSES.length + i, force: force * pres ** 0.6 * parti * lisser(-0.2, 0.8, u), clarte: pres, cote: borner((x * miroir) / 7, -0.8, 0.8) });
    });
  }
  return liste;
}

/** L'angle du bras levé : une salve de trois saluts, une pause. */
const salut = (t: number) => 0.5 + 0.42 * Math.sin(t * 8.5) * lisser(0.15, 0.4, Math.abs(((t * 0.42) % 1) - 0.5) * 2);

export const LE_TRAINEAU: DecorDuJeu = {
  neige: true,
  recul: 1,
  matieres: Object.values(MATIERES),
  formes: [
    { forme: traineau(), places: 1, cerne: true },
    { forme: bras(), places: 1, cerne: true },
    { forme: renne(false), places: 4, cerne: true },
    { forme: renne(true), places: 1, cerne: true },
    { forme: cuisse(), places: 20, cerne: true },
    { forme: jambe(), places: 20, cerne: true },
    { forme: lien(), places: 8 },
  ],
  points: POUDRE + 8,
  traits: 0,
  placer,
  bruits: grelots,
};
