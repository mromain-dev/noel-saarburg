/**
 * L'air et la neige de la ville, côté processeur (docs/ville.md, « L'air et la neige sur la puce ») : tout ce que l'effet envoie
 * à la puce graphique, calculé ici, sans elle, et testé. Rien n'est inventé : les lampes, leur vacillement, leurs ombres
 * et le vent sont ceux du jeu (src/ville/lumiere.ts, src/ville/neige.ts).
 */

import { generateur } from '../../core/hasard';
import { HAUTEUR, LARGEUR } from '../../ville/carte';
import { VUE } from '../../ville/interface';
import {
  BRILLE,
  type CartesDeLumiere,
  FINI,
  LAMPES_FIXES,
  LANTERNE_DE_PETER,
  LUMIERES,
  POINTS_PAR_CASE,
  type TamponDeLumiere,
  forceDeLaLanterne,
  lanterneDePeter,
  rectangleDeLaLampe,
  vacillement,
} from '../../ville/lumiere';
import { VENT, cheminDuVent, forceDuVent } from '../../ville/neige';
import { lointain } from '../../ville/rendu';
import { type Camera, HAUTEUR_OEIL, Z_LOIN, versCamera } from '../../ville/vue';

/** La profondeur du ciel et du lointain : plus loin que tout. */
export const AU_LOIN = 99;

/**
 * La profondeur de chaque pixel de la vue, pour la puce : un seul nombre dit tout. Négatif : le pixel brille seul (une fenêtre
 * allumée, une lanterne) ; `AU_LOIN` : le ciel. À refaire seulement quand la vue change.
 */
export function profondeurs(tampon: Pick<TamponDeLumiere, 'sorte' | 'drapeaux' | 'z'>, vers: Float32Array): Float32Array {
  const { sorte, drapeaux, z } = tampon;
  for (let i = 0; i < vers.length; i++) vers[i] = sorte[i] === FINI ? AU_LOIN : drapeaux[i] & BRILLE ? -z[i] : z[i];
  return vers;
}

/** Les ombres sur le sol, en image : seize points par case (`CartesDeLumiere.sol`). */
export const OMBRES = { largeur: LARGEUR * POINTS_PAR_CASE, hauteur: HAUTEUR * POINTS_PAR_CASE } as const;

/**
 * Ce que chaque lumière voit du sol, rangé en couleurs : le rouge, le vert et le bleu pour les trois lampes fixes, l'opacité pour la lune.
 * Les lampes sont plus basses que les murs : ce qu'elles voient du sol, elles le voient aussi au-dessus. Une image suffit pour l'air.
 */
export function ombresDeLaVille(cartes: Pick<CartesDeLumiere, 'sol'>): Uint8Array {
  const n = OMBRES.largeur * OMBRES.hauteur;
  const image = new Uint8Array(4 * n);
  for (let k = 0; k < LUMIERES; k++) for (let i = 0; i < n; i++) image[4 * i + ((k + 3) % 4)] = Math.round(255 * cartes.sol[k * n + i]);
  return image;
}

/** Le côté du cube de brume, en points ; il se répète sans couture. */
export const COTE_DE_LA_BRUME = 32;
/** Ce que le cube couvre dans la ville, en cases. */
export const TAILLE_DE_LA_BRUME = 3;

/** Le grain de l'air froid : un bruit doux en trois dimensions, trois octaves, qui boucle dans les trois sens. De 0 à 255. */
export function cubeDeBrume(graine = 1986): Uint8Array {
  const N = COTE_DE_LA_BRUME;
  const hasard = generateur(graine);
  const somme = new Float32Array(N * N * N);
  for (const [mailles, force] of [
    [4, 1],
    [8, 0.5],
    [16, 0.25],
  ]) {
    const noeuds = Float32Array.from({ length: mailles ** 3 }, () => hasard() * force);
    const noeud = (x: number, y: number, z: number) => noeuds[((z % mailles) * mailles + (y % mailles)) * mailles + (x % mailles)];
    const doux = (f: number) => f * f * (3 - 2 * f);
    const pas = mailles / N;
    for (let z = 0, i = 0; z < N; z++)
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++, i++) {
          const [cx, cy, cz] = [Math.floor(x * pas), Math.floor(y * pas), Math.floor(z * pas)];
          const [fx, fy, fz] = [doux(x * pas - cx), doux(y * pas - cy), doux(z * pas - cz)];
          for (let c = 0; c < 8; c++) {
            const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
            somme[i] += noeud(cx + a, cy + b, cz + d) * (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (d ? fz : 1 - fz);
          }
        }
  }
  let min = Infinity;
  let max = -Infinity;
  for (const s of somme) {
    if (s < min) min = s;
    if (s > max) max = s;
  }
  return Uint8Array.from(somme, (s) => Math.round((255 * (s - min)) / (max - min)));
}

/** La brume suit le vent, bien plus lente que les flocons : la part du chemin du vent, et sa montée (en cases par seconde). */
const BRUME = { vent: 0.16, montee: 0.02 } as const;

/** Une lumière dans l'air : sa force, jusqu'où elle se voit, sa douceur (le rayon de son cœur, en cases : plus il est grand, moins elle pointe), sa force sur les flocons. */
interface DansLAir {
  readonly air: number;
  readonly rayon: number;
  readonly douceur: number;
  readonly flocons: number;
  /** La part de blanc dans la teinte des flocons qu'elle allume : la neige près de Peter reste de la neige, pas des étincelles. */
  readonly blanc: number;
  /** Où la flamme se voit : sur l'image de l'habitant, à cette distance à droite de son milieu (en cases) ; null : à la place de la lampe. */
  readonly droite: number | null;
}

/** La lanterne de Peter : juste hors de la vue, en bas à droite. Un souffle de chaleur dans ce coin, pas un voile sur l'image. */
const DE_PETER: DansLAir = { air: 0.009, rayon: 0.24, douceur: 0.08, flocons: 0.4, blanc: 1, droite: null };
/**
 * Les lampes fixes, dans l'ordre de `LAMPES_FIXES`. Le veilleur tient la sienne à droite de l'image, d'où qu'on le regarde. La forge
 * brûle au fond de la rue, derrière le fondeur. Le réchaud de la marchande ne se voit pas : l'air est tiède devant elle, sans flamme.
 */
const DES_LAMPES: readonly DansLAir[] = [
  { air: 0.019, rayon: 1.5, douceur: 0.065, flocons: 1, blanc: 0, droite: 0.08 },
  { air: 0.045, rayon: 1.15, douceur: 0.12, flocons: 1, blanc: 0, droite: null },
  { air: 0.008, rayon: 1, douceur: 0.2, flocons: 1, blanc: 0, droite: 0.06 },
];
/** La flamme vacille comme dans le jeu ; l'air autour d'elle, plus calme, n'en suit que cette part : une veilleuse, pas un clignotant. */
const CALME = 0.5;
/** Ce que le brouillard du jeu retire à une lumière au fond de la rue : elle reste une promesse, pas un phare. */
const DANS_LE_LOINTAIN = 0.4;
/** Ce que l'air garde d'une lumière à `devant` cases : rien au bout de la vue, où celui qui la porte ne se dessine plus. */
const dansLaRue = (devant: number): number => (1 - DANS_LE_LOINTAIN * lointain(devant)) * Math.min(1, Math.max(0, Z_LOIN - devant));
/** La flamme tenue passe un rien devant celui qui la tient. */
const DEVANT_LUI = 0.06;

/** La neige dans la ville, en cases : la chute (par seconde), la prise au vent (par seconde, en pleine rafale). */
export const NEIGE = { chute: 0.26, vent: 0.62 } as const;

/** Les nombres envoyés à la puce à chaque image (`Vue`, src/gpu/ville/air.wgsl) : quatre par quatre, l'en-tête puis quatre lumières. */
const EN_TETE = 16;
const PAR_LUMIERE = 16;
export const LUMIERES_DANS_L_AIR = 1 + LAMPES_FIXES.length;
export const TAILLE_DES_REGLAGES = EN_TETE + PAR_LUMIERE * LUMIERES_DANS_L_AIR;

/**
 * Tout ce qui change d'une image à l'autre, rangé dans `r` : l'œil, le vent, et les lumières qui touchent la vue, avec leur
 * vacillement. `part` : le fondu de l'effet, de 0 (rien) à 1. Rend le nombre de lumières.
 */
export function reglages(cam: Camera, t: number, part: number, hautMax: number, r: Float32Array): number {
  const chemin = cheminDuVent(t);
  const { ex, ey, fx, fy, rx, ry } = cam;
  // Une place dans le cube de brume, qui boucle : ramenée à un tour, les grands nombres perdraient leur précision sur la puce.
  const tour = (v: number) => ((v % TAILLE_DE_LA_BRUME) + TAILLE_DE_LA_BRUME) % TAILLE_DE_LA_BRUME;
  r.set([ex, ey, HAUTEUR_OEIL, t], 0);
  r.set([fx, fy, rx, ry], 4);
  r.set([tour(chemin * BRUME.vent * VENT.dx), tour(chemin * BRUME.vent * VENT.dy), tour(-t * BRUME.montee), part], 8);
  r.set([chemin * NEIGE.vent, forceDuVent(t) * NEIGE.vent, t * NEIGE.chute, 0], 12);

  let n = 0;
  const poser = (x: number, y: number, h: number, rayon: number, couleur: readonly number[], force: number, comment: DansLAir, canal: number) => {
    const o = EN_TETE + PAR_LUMIERE * n++;
    const [droite, devant] = versCamera(cam, x, y);
    r.set([droite, HAUTEUR_OEIL - h, devant, comment.rayon], o);
    r.set([couleur[0] * force, couleur[1] * force, couleur[2] * force, comment.air * dansLaRue(devant)], o + 4);
    r.set([x, y, h, comment.douceur], o + 8);
    r.set([canal, comment.flocons, rayon, comment.blanc], o + 12);
  };
  const lanterne = lanterneDePeter(cam, t);
  // Le canal −1 : aucune ombre ; elle est trop près de l'œil pour qu'on les voie.
  poser(lanterne.x, lanterne.y, lanterne.h, LANTERNE_DE_PETER.rayon, LANTERNE_DE_PETER.couleur, forceDeLaLanterne(t), DE_PETER, -1);
  LAMPES_FIXES.forEach((lampe, k) => {
    if (!rectangleDeLaLampe(cam, lampe, hautMax)) return;
    const comment = DES_LAMPES[k];
    let { x, y } = lampe;
    if (comment.droite !== null) {
      // Le milieu de sa case, puis sur le côté où l'image montre la flamme.
      x = Math.floor(x) + 0.5 + comment.droite * rx - DEVANT_LUI * fx;
      y = Math.floor(y) + 0.5 + comment.droite * ry - DEVANT_LUI * fy;
    }
    poser(x, y, lampe.h, lampe.rayon, lampe.couleur, 1 + CALME * (vacillement(lampe, t) - 1), comment, k);
  });
  r[15] = n;
  return n;
}

/** Le premier pixel de la vue dans l'image de l'écran (`largeur` pixels de large, la vue décalée de `decalage`). */
export const coinDeLaVue = (largeur: number, decalage: number): number => (VUE.y * largeur + VUE.x + decalage) * 4;
