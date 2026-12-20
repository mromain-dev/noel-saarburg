/**
 * Le regard sur la chambre, dans le passage d'une épreuve vers la route (docs/hub.md, « Le regard après chaque
 * épreuve » ; PLAN_NOEL.md, session N10). Sans Phaser, testé.
 *
 * Pour Noël, la chambre ne se joue pas encore : on la voit trois secondes, en image fixe (l'ébauche de Canva,
 * assets/chambre/), sans commandes. Ce qui n'est pas encore revenu est gris. Ce que la route vient de rendre,
 * puis ce que l'épreuve vient de rendre, reprend ses couleurs par un fondu de palette d'une seconde, comme l'Amiga :
 * chaque teinte glisse de son gris vers sa couleur, toutes ensemble.
 *
 * Une épreuve sautée (pas encore programmée) n'a pas de regard : ses couleurs reviennent au regard suivant.
 * Au premier regard (après les étangs, à Noël), beaucoup de choses reviennent d'un coup : c'est le premier.
 *
 * Imports avec extension : Node lit ce fichier en écrivant les images (scripts/maquette-chambre.ts).
 */
import { H, W } from '../config.ts';
import { CHOSES, type Chose, FIL, type Halte, RETOURS, chosesEnCouleur, epreuveDe, etapeDeLaRoute, heure } from '../jeu/progression.ts';

/**
 * Les teintes de chaque image de la chambre (assets/chambre/regard-*.png). Pendant un fondu, une ligne compte
 * au plus ces teintes en couleur, les mêmes à mi-chemin, et les gris : 96 + 96 + 32, sous les 256.
 */
export const COULEURS_DU_REGARD = 96;
/** Les gris du noir et blanc : la clarté de chaque teinte, en 32 niveaux. */
export const GRIS = 32;
/** Dans la carte des choses (assets/chambre/choses.png), une chose de rang `n` est un gris de `n` fois ce pas. */
export const PAS_DE_LA_CARTE = 12;

/** Le minutage du regard, en pas fixes depuis son début (il dure 150 pas, DUREES.regard de passage.ts). */
export const MINUTAGE_DU_REGARD = {
  /** La chambre sort du noir. */
  apparition: 15,
  /** La première vague (ce que la route a rendu) : de ce pas… */
  route: 20,
  /** … la seconde (ce que l'épreuve a rendu). */
  epreuve: 80,
  /** Un fondu dure une seconde. */
  fondu: 50,
} as const;

/** L'image de la chambre, prête : ses couleurs (RVB, trois octets par pixel) et le rang de la chose de chaque pixel. */
export interface ImageDeLaChambre {
  l: number;
  h: number;
  rvb: Uint8Array;
  choses: Uint8Array;
}

/** Ce que montre un regard : l'heure à la fenêtre, ce qui était déjà en couleur, et les deux vagues qui reviennent. */
export interface PlanDuRegard {
  heure: 0 | 1 | 2 | 3;
  avant: ReadonlySet<Chose>;
  /** D'abord ce que la route a rendu (le temps de l'adulte), puis ce que l'épreuve a rendu (le monde de l'enfant). */
  vagues: readonly [readonly Chose[], readonly Chose[]];
}

/** Ce passage a-t-il un regard ? D'une épreuve vers une étape de la route. */
export function aUnRegard(de: Halte, vers: Halte): boolean {
  return epreuveDe(de) !== null && etapeDeLaRoute(vers) !== null;
}

/**
 * Le regard qui suit l'épreuve `de`. Ce qui revient : tout ce que les haltes ont rendu depuis le regard d'avant
 * (celui de la dernière épreuve jouée qui menait à la route), même les haltes sautées.
 * `existe` dit si une halte a son écran.
 */
export function planDuRegard(de: Halte, existe: (halte: Halte) => boolean): PlanDuRegard {
  const rang = FIL.indexOf(de);
  let debut = -1;
  for (let r = rang - 1; r >= 0; r--) {
    const h = FIL[r];
    if (epreuveDe(h) && existe(h) && aUnRegard(h, FIL[r + 1])) {
      debut = r;
      break;
    }
  }
  const avant: ReadonlySet<Chose> = debut >= 0 ? chosesEnCouleur(FIL[debut]) : new Set<Chose>(['vue']);
  const route: Chose[] = [];
  const epreuve: Chose[] = [];
  for (const [h, choses] of RETOURS) {
    const r = FIL.indexOf(h);
    if (r > debut && r <= rang) (epreuveDe(h) ? epreuve : route).push(...choses);
  }
  return { heure: heure({ rang: rang + 1 }), avant, vagues: [route, epreuve] };
}

const lisse = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};

/** Où en est une vague (0 : grise, 1 : en couleur), au pas `pas` du regard. */
export function partDeLaVague(pas: number, vague: 0 | 1): number {
  const debut = vague === 0 ? MINUTAGE_DU_REGARD.route : MINUTAGE_DU_REGARD.epreuve;
  return lisse((pas - debut) / MINUTAGE_DU_REGARD.fondu);
}

/** Le gris d'une teinte : sa clarté, en 32 niveaux. */
export function grisDe(r: number, g: number, b: number): number {
  return Math.round((Math.round(((0.299 * r + 0.587 * g + 0.114 * b) / 255) * (GRIS - 1)) * 255) / (GRIS - 1));
}

/** L'image de la chambre, depuis deux images RGBA de même taille : ses couleurs, et la carte des choses. */
export function imageDeLaChambre(l: number, h: number, couleurs: Uint8Array | Uint8ClampedArray, carte: Uint8Array | Uint8ClampedArray): ImageDeLaChambre {
  const rvb = new Uint8Array(l * h * 3);
  const choses = new Uint8Array(l * h);
  for (let i = 0; i < l * h; i++) {
    rvb[i * 3] = couleurs[i * 4];
    rvb[i * 3 + 1] = couleurs[i * 4 + 1];
    rvb[i * 3 + 2] = couleurs[i * 4 + 2];
    choses[i] = Math.min(CHOSES.length - 1, Math.round(carte[i * 4] / PAS_DE_LA_CARTE));
  }
  return { l, h, rvb, choses };
}

/** La part de couleur de chaque chose (par rang), au pas `pas` du regard ; `pas` au-delà de la fin : tout est revenu. */
export function partsDeCouleur(plan: PlanDuRegard, pas: number, sortie: Float32Array = new Float32Array(CHOSES.length)): Float32Array {
  const [route, epreuve] = plan.vagues;
  const k0 = partDeLaVague(pas, 0);
  const k1 = partDeLaVague(pas, 1);
  CHOSES.forEach((c, n) => {
    sortie[n] = plan.avant.has(c) ? 1 : route.includes(c) ? k0 : epreuve.includes(c) ? k1 : 0;
  });
  return sortie;
}

/**
 * Dessine la chambre dans `px` (RGBA, W × H), au centre, sur le noir. `parts` : la part de couleur de chaque chose
 * (partsDeCouleur) ; `lumiere` : 0 (noir) à 1, pour sortir du noir et y rentrer.
 */
export function dessinerLaChambre(px: Uint8Array | Uint8ClampedArray, image: ImageDeLaChambre, parts: Float32Array, lumiere: number): void {
  px.fill(0);
  for (let o = 3; o < px.length; o += 4) px[o] = 255;
  const x0 = (W - image.l) >> 1;
  const y0 = (H - image.h) >> 1;
  for (let y = 0; y < image.h; y++) {
    for (let x = 0; x < image.l; x++) {
      const i = y * image.l + x;
      const r = image.rvb[i * 3];
      const g = image.rvb[i * 3 + 1];
      const b = image.rvb[i * 3 + 2];
      const k = parts[image.choses[i]];
      const o = ((y0 + y) * W + x0 + x) * 4;
      if (k >= 1) {
        px[o] = Math.round(r * lumiere);
        px[o + 1] = Math.round(g * lumiere);
        px[o + 2] = Math.round(b * lumiere);
      } else {
        const gris = grisDe(r, g, b);
        px[o] = Math.round((gris + Math.round((r - gris) * k)) * lumiere);
        px[o + 1] = Math.round((gris + Math.round((g - gris) * k)) * lumiere);
        px[o + 2] = Math.round((gris + Math.round((b - gris) * k)) * lumiere);
      }
    }
  }
}
