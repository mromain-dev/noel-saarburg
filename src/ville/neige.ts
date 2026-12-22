import { generateur } from '../core/hasard';
import { VUE } from './interface';
import type { Camera } from './vue';

/**
 * La neige et le vent de la ville. Le vent souffle par rafales : il pousse les flocons, et on l'entend (le même calcul règle
 * le bruit du vent, `audio.vent`, et la course des flocons : la rafale qu'on entend est celle qu'on voit).
 * Il vient toujours du même côté de la ville : quand Peter se tourne, la neige change de sens à l'écran.
 * Trois plans de flocons (docs/effets.md) : au fond, des points pâles qui passent derrière les maisons ; au milieu et devant,
 * des flocons plus gros et plus vifs, qui filent en traits quand la rafale est forte.
 * Tout se calcule d'après le temps seul : la même image pour le même instant, sans rien garder en mémoire.
 */

/** D'où vient le vent : de l'ouest, un peu du nord. Un vecteur d'une unité sur la carte (x vers l'est, y vers le sud). */
export const VENT = { dx: 0.94, dy: 0.34 } as const;

/** Le vent calme, et les trois ondes qui font les rafales : [ampleur, pulsation, décalage]. Une grande toutes les 30 s, des petites entre. */
const CALME = 0.5;
const ONDES = [
  [0.26, 0.21, 0],
  [0.15, 0.53, 1.3],
  [0.09, 1.13, 4],
] as const;

/** La force du vent au temps t (en secondes) : de 0, l'air immobile, à 1, la plus forte rafale. */
export function forceDuVent(t: number): number {
  let f = CALME;
  for (const [a, w, p] of ONDES) f += a * Math.sin(w * t + p);
  return f;
}

/** Le chemin fait par le vent depuis le temps 0 : la somme de sa force. Les flocons le suivent, chacun selon son plan. */
export function cheminDuVent(t: number): number {
  let c = CALME * t;
  for (const [a, w, p] of ONDES) c -= (a / w) * (Math.cos(w * t + p) - Math.cos(p));
  return c;
}

/** Les trois plans : le nombre de flocons, la chute (pixels par seconde), la prise au vent (pixels par seconde, en pleine rafale), le balancement. */
export const PLANS = [
  { nombre: 110, chute: [9, 15], vent: 22, balancement: 1.5 },
  { nombre: 90, chute: [20, 30], vent: 55, balancement: 3 },
  { nombre: 22, chute: [36, 50], vent: 110, balancement: 5 },
] as const;

/** Au-delà de cette vitesse de côté (pixels par seconde), un flocon laisse un trait derrière lui. */
export const VITESSE_DU_TRAIT = 30;

interface Flocon {
  x: number;
  y: number;
  chute: number;
  phase: number;
  frequence: number;
  plan: 0 | 1 | 2;
}

export interface FloconVu {
  x: number;
  y: number;
  plan: 0 | 1 | 2;
  /** Le trait derrière le flocon : sa longueur en pixels, du côté d'où il vient (négatif : il vient de la droite). 0 : pas de trait. */
  trait: number;
}

/** Une marge autour de la vue : un flocon sorti d'un côté rentre de l'autre sans surgir au bord. */
const MARGE = 12;

/** Le nombre de flocons des trois plans ensemble. */
const NOMBRE = PLANS[0].nombre + PLANS[1].nombre + PLANS[2].nombre;

export class NeigeDeLaVille {
  /** Les flocons, plan après plan : le plan k commence à `debuts[k]`. */
  private readonly flocons: Flocon[] = [];
  private readonly debuts: number[] = [];
  /** Les flocons rangés par `placer` : la colonne, la ligne et le trait de chacun. Toujours les mêmes listes : rien à jeter. */
  readonly x = new Int16Array(NOMBRE);
  readonly y = new Int16Array(NOMBRE);
  readonly trait = new Int8Array(NOMBRE);

  constructor(graine = 1986) {
    const hasard = generateur(graine);
    for (const plan of [0, 1, 2] as const) {
      this.debuts.push(this.flocons.length);
      for (let i = 0; i < PLANS[plan].nombre; i++) {
        const [lente, vive] = PLANS[plan].chute;
        this.flocons.push({
          x: hasard() * (VUE.largeur + 2 * MARGE),
          y: hasard() * (VUE.hauteur + 2 * MARGE),
          chute: lente + hasard() * (vive - lente),
          phase: hasard() * Math.PI * 2,
          frequence: 0.7 + hasard() * 1.1,
          plan,
        });
      }
    }
  }

  /** Le vent vu par la caméra : sa part vers la droite de l'écran, et sa part dans le dos de Peter (négative : de face). */
  static ventVu(cam: Camera): { cote: number; dos: number } {
    return { cote: VENT.dx * cam.rx + VENT.dy * cam.ry, dos: VENT.dx * cam.fx + VENT.dy * cam.fy };
  }

  /**
   * Range dans `x`, `y` et `trait` les flocons du plan demandé qui se voient au temps t ; rend leur nombre.
   * `part` : la part des flocons du plan (1 : tous), toujours les mêmes ; la puce graphique fait le reste (src/gpu/ville/).
   */
  placer(cam: Camera, t: number, plan: 0 | 1 | 2, part = 1): number {
    if (part <= 0) return 0;
    const cote = VENT.dx * cam.rx + VENT.dy * cam.ry;
    const dos = VENT.dx * cam.fx + VENT.dy * cam.fy;
    const reglage = PLANS[plan];
    const chemin = cheminDuVent(t) * reglage.vent * cote;
    const vitesse = forceDuVent(t) * reglage.vent * cote;
    const force = Math.abs(vitesse);
    // Le trait est le même pour tout le plan : le vent les pousse ensemble.
    const trait = plan > 0 && force > VITESSE_DU_TRAIT ? Math.sign(vitesse) * (force > 2 * VITESSE_DU_TRAIT ? 2 : 1) : 0;
    const l = VUE.largeur + 2 * MARGE;
    const h = VUE.hauteur + 2 * MARGE;
    const milieu = VUE.largeur / 2;
    const debut = this.debuts[plan];
    let n = 0;
    const fin = debut + Math.ceil(reglage.nombre * part);
    for (let k = debut; k < fin; k++) {
      const f = this.flocons[k];
      const y = ((f.y + f.chute * t) % h) - MARGE;
      let x = ((((f.x + chemin + Math.sin(t * f.frequence + f.phase) * reglage.balancement) % l) + l) % l) - MARGE;
      // Vent de face : les flocons s'écartent en tombant, ils viennent sur Peter. Vent dans le dos : ils se resserrent, ils fuient devant lui.
      x = milieu + (x - milieu) * (1 - 0.35 * dos * (y / VUE.hauteur - 0.5) * (0.4 + 0.3 * plan));
      const px = Math.floor(x);
      const py = Math.floor(y);
      if (px < 0 || py < 0 || px >= VUE.largeur || py >= VUE.hauteur) continue;
      this.x[n] = px;
      this.y[n] = py;
      this.trait[n] = trait;
      n++;
    }
    return n;
  }

  /** Les flocons du plan demandé, à leur place dans la vue au temps t, en liste (les essais) : ce que range `placer`. */
  vus(cam: Camera, t: number, plan: 0 | 1 | 2): FloconVu[] {
    return Array.from({ length: this.placer(cam, t, plan) }, (_, k) => ({ x: this.x[k], y: this.y[k], plan, trait: this.trait[k] }));
  }
}
