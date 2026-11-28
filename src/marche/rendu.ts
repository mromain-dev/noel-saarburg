import { H, W } from '../config';
import type { EcranAnime } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { pixelsDuPorteur } from '../ouverture/porteur';
import {
  COULEURS_LANTERNES,
  ETOILES,
  FLOCONS,
  LANTERNES,
  PLACEMENTS,
  SOL,
  TEINTES_ETOILES,
  couleurDuCiel,
  couleursDuPorteur,
  teintesDuSoir,
  xAEcran,
  type NomDeCouche,
  type Placement,
} from './decor';
import { dessinerRaccord } from './raccords';
import { RACCORD, RUE, camera, etatDuPorteurDansLaMarche, tombeeDeLaNuit } from './trajet';

/**
 * L'image de la marche au temps t, sans Phaser (les tests la dessinent aussi) :
 * le ciel copper, les étoiles, les couches de décor en parallaxe, le porteur, puis lanternes et flocons au premier plan.
 */

export type Couches = Record<NomDeCouche, EcranAnime>;

const ORDRE: readonly NomDeCouche[] = ['chateau', 'toits', 'pont', 'sarre', 'fonderie'];
/** Le milieu de chaque raccord de la rue (là où deux images Gemini se fondent l'une dans l'autre). */
export const RACCORDS = [RUE.sarre.x + RACCORD / 2, RUE.fonderie.x + RACCORD / 2];

export class RenduDeLaMarche {
  private readonly porteur: Map<string, readonly [number, number, number]>;
  private readonly couleursLanterne = { poteau: rgb(COULEURS_LANTERNES.poteau), lampe: rgb(COULEURS_LANTERNES.lampe), halo: rgb(COULEURS_LANTERNES.halo) };
  private readonly etoiles = TEINTES_ETOILES.map(rgb);
  private readonly neige = rgb('#eeeeff');

  constructor(
    readonly couches: Couches,
    readonly palette: readonly string[],
  ) {
    this.porteur = couleursDuPorteur(palette);
  }

  /** Une lanterne : sa lampe en haut (allumée, avec un halo tramé), son poteau jusqu'en bas. */
  private lanterne(poser: (x: number, y: number, c: readonly number[]) => void, lx: number, haut: number, bas: number, allumee: boolean): void {
    if (lx < -14 || lx > W + 14) return;
    if (allumee) {
      for (let j = -11; j <= 11; j++) {
        for (let i = -11; i <= 11; i++) {
          const d = Math.hypot(i, j * 1.2);
          if (d < 11 && bayer(lx + i, haut + 4 + j) < 0.28 * (1 - d / 11)) poser(lx + i, haut + 4 + j, this.couleursLanterne.halo);
        }
      }
    }
    for (let y = haut + 9; y < bas; y++) {
      poser(lx, y, this.couleursLanterne.poteau);
      poser(lx + 1, y, this.couleursLanterne.poteau);
    }
    for (let y = haut; y < haut + 9; y++) {
      for (let x = lx - 2; x < lx + 4; x++) {
        const bord = y === haut || y === haut + 8 || x === lx - 2 || x === lx + 3;
        poser(x, y, bord || !allumee ? this.couleursLanterne.poteau : this.couleursLanterne.lampe);
      }
    }
  }

  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const nuit = tombeeDeLaNuit(t);
    const poser = (x: number, y: number, c: readonly number[]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };

    // 1. Le ciel : le copper change sa teinte à chaque ligne, du crépuscule à la nuit.
    for (let y = 0; y < H; y++) {
      const c = couleurDuCiel(y, nuit);
      for (let x = 0; x < W; x++) poser(x, y, c);
    }
    // 2. Les étoiles, quand la nuit tombe.
    ETOILES.forEach((e, i) => {
      if (nuit >= e.seuil) poser(e.x, e.y, this.etoiles[(i + Math.floor(t * 3)) % this.etoiles.length]);
    });

    // 3. Les couches, du fond vers l'avant, dans la palette du soir.
    const porteur = etatDuPorteurDansLaMarche(t);
    const cam = camera(porteur.x);
    for (const nom of ORDRE) {
      const p: Placement = PLACEMENTS[nom];
      const couche = this.couches[nom];
      // Chaque couche a sa palette (celle de la marche, plus les teintes de ses cycles) : le soir tombe sur toutes.
      const teintes = teintesDuSoir(couche.paletteEtendue, t, nuit);
      couche.poser(t, sortie, W, H, xAEcran(p, cam), p.y, teintes, p.prolonger ?? false, p.fondu ?? 0);
    }

    // 4. Le porteur, sur le trottoir.
    const px = porteur.x - cam;
    for (const q of pixelsDuPorteur(porteur.pose, porteur.image)) {
      const c = this.porteur.get(q.couleur);
      if (c) poser(px + q.x, SOL - 17 + q.y, c);
    }

    // Sur chaque raccord d'images, un grand sapin sur une culée de pierre : il cache la jointure, le porteur passe derrière.
    for (const xr of RACCORDS) dessinerRaccord(poser, xr - cam, SOL, t);
    const allumees = nuit >= LANTERNES.allumage;

    // 5. Premier plan : les lanternes passent plus vite que la rue, les gros flocons tombent.
    const decalage = cam * LANTERNES.parallaxe;
    for (let k = Math.floor((decalage - 40) / LANTERNES.ecart); k <= Math.floor((decalage + W + 40) / LANTERNES.ecart); k++) {
      this.lanterne(poser, Math.round(k * LANTERNES.ecart + LANTERNES.decalage - decalage), LANTERNES.haut, H, allumees);
    }
    for (const f of FLOCONS) {
      const x = Math.floor((((f.x + Math.sin(t + f.vitesse) * 6 - decalage * 0.5) % W) + W) % W);
      const y = Math.floor((f.y + t * f.vitesse) % H);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) poser(x + i, y + j, this.neige);
    }
  }
}
