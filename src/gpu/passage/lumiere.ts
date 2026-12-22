/**
 * Ce que la puce reçoit à chaque image du passage : la pose de la disquette, les lumières, l'heure de la poussière d'or.
 * Rien que des nombres tirés de l'état du passage, sans WebGPU : tout se teste. Le déroulé reste celui de src/passage/passage.ts.
 */
import { generateur } from '../../core/hasard';
import { A_PLAT, AU_LECTEUR, type Pose, boiteALEcran, projeter, tourner } from '../../passage/disquette3d';
import { DUREES, type EtatDuPassage, RITUEL, disquettePrete, momentDeLaDisquette, momentDeLaMain, partDuTrace, placeDeLaMain, poseDeLaDisquette, poseEnVol, tempsEnCours } from '../../passage/passage';
import { LECTEUR } from '../../passage/rendu';
import { momentVu } from './etiquette';
import { coinDeLaFenetre, coinsALEcran, matriceDeLaPose } from './forme';

const lisse = (k: number) => {
  const u = Math.max(0, Math.min(1, k));
  return u * u * (3 - 2 * u);
};
const meler = (a: number, b: number, k: number) => a + (b - a) * k;

/** La disquette se montre-t-elle à ce moment du passage ? */
export function disquetteVisible(e: EtatDuPassage): boolean {
  return e.plan.disquette !== null && ['disquette', 'insere', 'noir'].includes(tempsEnCours(e).nom);
}

/**
 * La pose dessinée. Au-dessus du lecteur, la disquette monte et descend d'un pixel entier à la fois : ses lignes restent nettes,
 * comme dans l'image peinte, au lieu de fondre entre deux rangées.
 */
export function poseNette(e: EtatDuPassage): Pose {
  const pose = poseDeLaDisquette(e);
  const m = momentDeLaDisquette(e);
  return m === 'attend' || m === 'insere' ? { ...pose, y: Math.round(pose.y) } : pose;
}

export interface Lumieres {
  /** La chaleur de la disquette autour d'elle (0 à 1). */
  halo: number;
  /** La lueur qui sort de la fente du lecteur (0 à 1). */
  fente: number;
  /** Ce qui reste de l'image dans le noir de la fin (1 : tout). */
  garde: number;
}

/**
 * Les lumières. La disquette tiédit pendant que l'enfant dessine, porte sa chaleur en vol, respire en attendant ;
 * dans la fente, c'est le lecteur qui s'allume, et qui garde sa chaleur comme une veilleuse.
 */
export function lumieresDuPassage(e: EtatDuPassage): Lumieres {
  const t = tempsEnCours(e);
  const m = momentDeLaDisquette(e);
  if (m === 'posee') return { halo: 0.1 + 0.2 * partDuTrace(e), fente: 0, garde: 1 };
  if (m === 'vol') {
    const u = (e.pas - RITUEL.envol) / (RITUEL.auLecteur - RITUEL.envol);
    return { halo: meler(0.3, 0.55, lisse(u * 2)), fente: 0.22 * lisse(u * 2 - 1), garde: 1 };
  }
  if (m === 'attend') {
    // Le même souffle que l'image peinte, une fois la disquette prête.
    const s = disquettePrete(e) ? (e.pas - RITUEL.pret) / 50 : 0;
    return { halo: 0.55 + 0.2 * Math.sin(s * 3.2), fente: 0.22 + 0.08 * Math.sin(s * 3.2), garde: 1 };
  }
  // Elle entre : sa chaleur passe dans la fente, qui monte, puis reste allumée tout doucement.
  const noir = t.nom === 'noir' || e.fini;
  const pas = noir ? DUREES.insere : e.pas;
  const s = pas / 50;
  const monte = lisse(s / 0.4);
  const fente = meler(0.24, meler(1, 0.62 + 0.08 * Math.sin(s * 3.2), lisse((s - 0.5) / 0.9)), monte);
  return { halo: 0.6 * (1 - lisse(s / 0.44)), fente, garde: e.fini ? 0 : noir ? 1 - Math.min(1, e.pas / DUREES.noir) : 1 };
}

/** La lumière qui touche les flocons voisins : son centre, sa force. Le processeur les teinte (src/passage/rendu.ts). */
export function lumiereSurLaNeige(e: EtatDuPassage): { x: number; y: number; force: number } {
  const b = boiteALEcran(poseNette(e));
  const { halo, fente } = lumieresDuPassage(e);
  const bas = Math.min(b.y1, LECTEUR.fenteY);
  const dedans = momentDeLaDisquette(e) === 'insere' ? 1 - Math.max(0, bas - b.y0) / (b.y1 - b.y0) : 0;
  return { x: (b.x0 + b.x1) / 2, y: meler((b.y0 + bas) / 2, LECTEUR.fenteY - 6, dedans), force: Math.max(halo, fente * dedans * 0.7) };
}

/** Les grains de lumière : ceux de la traîne, puis ceux de l'attente ; les derniers passent devant la disquette. */
export const GRAINS = 176;
const GRAINS_DE_L_ATTENTE = 14;
export const GRAINS_DEVANT = 22;
/** Les nombres d'un grain : sa place, sa naissance (en pas du rituel), son hasard ; son élan, sa vie (en pas), son genre (0 : or, 1 : flocon, 2 : or de l'attente). */
export const NOMBRES_PAR_GRAIN = 8;

/**
 * La traîne, calculée une fois : le vol est toujours le même. Chaque grain naît au bord de la disquette, à un pas du vol,
 * garde un peu de son élan, puis descend comme la neige.
 */
export function traine(): Float32Array {
  const hasard = generateur(1986);
  const grains = new Float32Array(GRAINS * NOMBRES_PAR_GRAIN);
  const duree = RITUEL.auLecteur - RITUEL.envol;
  for (let i = 0; i < GRAINS; i++) {
    const poser = (...nombres: number[]) => grains.set(nombres, i * NOMBRES_PAR_GRAIN);
    if (i < GRAINS_DE_L_ATTENTE) {
      // Autour de la disquette qui attend : quelques grains montent dans sa chaleur, comme au-dessus d'une bougie.
      const cote = i % 2 ? 1 : -1;
      poser(AU_LECTEUR.x + cote * (31 + hasard() * 22), 128 + hasard() * 62, RITUEL.auLecteur + hasard() * 150, hasard(), cote * 0.015, -0.09 - hasard() * 0.1, 130 + hasard() * 130, 2);
      continue;
    }
    // Plus de grains au départ et à l'arrivée du vol ; ceux qui passent devant elle, seulement au départ : rien ne salit l'étiquette ensuite.
    const devant = i >= GRAINS - GRAINS_DEVANT;
    const pas = RITUEL.envol + duree * (0.5 + 0.5 * Math.sin((hasard() - 0.5) * Math.PI)) * (devant ? 0.3 : 0.98);
    const pose = poseEnVol(pas);
    const suite = poseEnVol(Math.min(RITUEL.auLecteur - 0.01, pas + 1));
    // Un point du bord de la face, un peu à côté : la traîne reste large même quand la disquette passe de profil.
    const tour = hasard() * 2 * Math.PI;
    const px = 29 + Math.cos(tour) * 27 * (0.55 + 0.45 * hasard());
    const py = 31 + Math.sin(tour) * 29 * (0.55 + 0.45 * hasard());
    const [x, y] = projeter(pose, px, py, 1.5);
    const [xs, ys] = projeter(suite, px, py, 1.5);
    const flocon = hasard() < 0.3 ? 1 : 0;
    poser(
      x + (hasard() - 0.5) * 14,
      y + (hasard() - 0.5) * 6,
      pas,
      hasard(),
      (xs - x) * 0.32 + (hasard() - 0.5) * 0.7,
      (ys - y) * 0.32 + (hasard() - 0.5) * 0.4,
      34 + hasard() * 46,
      flocon,
    );
  }
  return grains;
}

/** Le pas du rituel qui continue après l'appui : la poussière déjà en l'air finit de tomber. `appui` : le pas où la disquette est partie. */
export function pasDeLaTraine(e: EtatDuPassage, appui: number): number {
  const t = tempsEnCours(e).nom;
  return t === 'disquette' ? e.pas : t === 'insere' ? appui + e.pas : t === 'noir' ? appui + DUREES.insere + e.pas : -1;
}

/** Les nombres du cadre (`Cadre`, src/gpu/passage/passage.wgsl). */
export const NOMBRES_DU_CADRE = 56;

/** Tout ce que le shader lit pour une image. `appui` : le pas du rituel où la disquette est entrée. */
export function cadreDuPassage(e: EtatDuPassage, appui: number, sortie = new Float32Array(NOMBRES_DU_CADRE)): Float32Array {
  const pose = poseNette(e);
  const coin = coinDeLaFenetre(pose);
  const boite = boiteALEcran(pose);
  const { halo, fente, garde } = lumieresDuPassage(e);
  const basMax = momentDeLaDisquette(e) === 'insere' ? LECTEUR.fenteY + 2 : 1000;
  matriceDeLaPose(pose, coin, sortie);
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((axe, i) => sortie.set(tourner(axe as [number, number, number], pose), 16 + i * 4));
  sortie.set([pose.x, pose.y, pose.z, momentVu(partDuTrace(e)) / 255], 28);
  sortie.set([coin[0], coin[1], basMax, pasDeLaTraine(e, appui)], 32);
  sortie.set([boite.x0, boite.y0, boite.x1, Math.min(boite.y1, LECTEUR.fenteY + 2)], 36);
  sortie.set([halo, fente, garde, e.total / 50], 40);
  sortie.set(coinsALEcran(pose), 48);
  // L'ombre de la main sur la disquette, pendant que l'enfant dessine.
  const main = momentDeLaMain(e) === 'partie' ? null : placeDeLaMain(e);
  const pres = main ? Math.max(0, 1 - Math.hypot(main.x - projeter(A_PLAT, 29, 31)[0], main.y - projeter(A_PLAT, 29, 31)[1]) / 60) : 0;
  sortie.set([main?.x ?? 0, main?.y ?? 0, pres, 0], 44);
  return sortie;
}
