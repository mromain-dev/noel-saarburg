/**
 * L'étiquette de la disquette pour la puce graphique : une petite image, quatre fois plus fine que l'écran,
 * où chaque point sait à quel moment du dessin le crayon de l'enfant passe sur lui. Calculée une seule fois par passage :
 * la puce montre ce qui est déjà tracé, sans rien recevoir de plus. Le rythme est celui de `etatDuTrace`, ses levers de crayon compris.
 */
import { PAPIER, etatDuTrace } from '../../passage/etiquette';
import { RITUEL } from '../../passage/passage';
import type { Point, Trait } from '../../vectoriel/moteur';

/** Les points de l'étiquette par pixel de la disquette, dans chaque sens. */
export const FIN = 4;
export const LARGEUR = PAPIER.w * FIN;
export const HAUTEUR = PAPIER.h * FIN;

/** Le dessin avance d'un cran par pas du rituel. */
const CRANS = RITUEL.finDuDessin - RITUEL.dessin;

/** Les crayons, dans l'ordre où l'enfant les prend : le numéro, le bord de l'étoile, son coloriage. */
export const crayons = (traits: readonly Trait[]): string[] => [...new Set(traits.map((t) => t.couleur))];

/** Le moment où un point tracé au cran `k` apparaît : de 1 à 255 (0 : jamais tracé). */
const moment = (k: number) => 1 + Math.round((k / CRANS) * 254);
/** Ce qui est tracé quand le dessin en est à `part` (0 à 1) : tous les moments jusqu'à celui-ci, sur 255. */
export const momentVu = (part: number): number => (part <= 0 ? 0 : 1 + part * 254 + 0.6);

/**
 * L'image : quatre nombres par point. Le numéro et le bord de l'étoile (0 : le moment, 1 : le rang du crayon),
 * puis le coloriage, qui passe par-dessus (2 : son moment) ; et l'appui du crayon (3), plus fort au milieu du trait.
 */
export function etiquetteEnTemps(traits: readonly Trait[]): Uint8Array {
  const image = new Uint8Array(LARGEUR * HAUTEUR * 4);
  const rangs = crayons(traits);
  const poser = (a: Point, b: Point, t: Trait, k: number) => {
    const rang = rangs.indexOf(t.couleur);
    // Les traits d'aujourd'hui remplissent le pixel à droite de leur milieu ; le crayon épais, deux pixels.
    const gros = t.epaisseur === 2;
    const dx = (gros ? 1 : 0.5) - PAPIER.x;
    const dy = 0.5 - PAPIER.y;
    const r = (rang === 2 ? 0.85 : gros ? 0.95 : 0.62) * FIN;
    const [ax, ay, bx, by] = [(a[0] + dx) * FIN, (a[1] + dy) * FIN, (b[0] + dx) * FIN, (b[1] + dy) * FIN];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y < Math.min(HAUTEUR, Math.max(ay, by) + r); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x < Math.min(LARGEUR, Math.max(ax, bx) + r); x++) {
        const px = x + 0.5 - ax;
        const py = y + 0.5 - ay;
        const u = l2 ? Math.max(0, Math.min(1, (px * (bx - ax) + py * (by - ay)) / l2)) : 0;
        const d = Math.hypot(px - (bx - ax) * u, py - (by - ay) * u);
        if (d >= r) continue;
        const o = (y * LARGEUR + x) * 4;
        const canal = rang === 2 ? 2 : 0;
        if (!image[o + canal]) {
          image[o + canal] = moment(k);
          if (!canal) image[o + 1] = rang;
        }
        image[o + 3] = Math.max(image[o + 3], Math.round(255 * (1 - (d / r) ** 2)));
      }
  };
  // On rejoue le dessin cran par cran : à chacun, seul le bout de trait en plus se pose.
  let faits = 0;
  let points = 0;
  let bout: Point | null = null;
  for (let k = 1; k <= CRANS; k++) {
    const { traits: vus } = etatDuTrace(traits, k / CRANS);
    for (let i = Math.max(0, faits - 1); i < vus.length; i++) {
      const t = vus[i];
      if (i >= faits) {
        points = 1;
        bout = t.points[0];
        faits = i + 1;
      }
      for (let j = points; j < t.points.length; j++) {
        poser(bout!, t.points[j], t, k);
        bout = t.points[j];
      }
      // Le dernier point n'est peut-être qu'une étape vers un sommet du trait : on repart de lui vers ce même sommet.
      points = t.points.length - 1;
    }
  }
  return image;
}
