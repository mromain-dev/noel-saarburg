import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { type EcranAnime, TRANSPARENT } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { emballer, vue32 } from '../gfx/tampon';
import { COULEURS_LANTERNES, ETOILES, FLOCONS, LANTERNES, TEINTES_ETOILES, couleurDuCiel, teintesDuSoir } from './decor';
import { NEIGES_DU_QUAI, dessinerEau, dessinerGardeCorps, dessinerTrottoirEtQuai } from './quai';
import { type Morceau, type NomDImage, PLANS, PONT, POSES_DU_PORTEUR, SOL, taille, xAEcran } from './rue';
import { camera, etatDuPorteurDansLaMarche, tombeeDeLaNuit } from './trajet';

/**
 * L'image de la marche au temps t, sans Phaser (les tests la dessinent aussi), du fond vers l'avant :
 * le ciel copper et ses étoiles, les collines et le château, les toits, les maisons dans la brume, la rue,
 * le trottoir et le quai, le pont, la rivière et ses reflets, le porteur, le garde-corps,
 * puis les grands sapins, les lanternes et les gros flocons du premier plan.
 */

export type Images = Record<NomDImage, EcranAnime>;

type Poser = (x: number, y: number, c: readonly number[]) => void;

/** Pour reprendre la rue comme décor d'un autre écran (le plan large de la bouteille, la cascade à la fin de la lettre). */
export interface ReglagesDeLaRue {
  /** Le bord gauche de l'écran, en pixels de la rue (sinon, la caméra suit le porteur). */
  camera?: number;
  /** Dessine le porteur de la marche (oui par défaut). */
  porteur?: boolean;
  /** Dessine les grands sapins du premier plan (oui par défaut). */
  sapins?: boolean;
  /** Une trouée dans le garde-corps, en pixels de la rue (un escalier qui descend à l'eau). */
  trouee?: readonly [number, number];
  /** Dessiné juste après le mur du quai (des marches taillées dedans). */
  surLeQuai?: (poser: Poser, camera: number) => void;
  /** Dessiné à la place du porteur : devant la rivière, derrière le garde-corps. */
  personnages?: (poser: Poser, camera: number) => void;
}

export class RenduDeLaMarche {
  private readonly couleursLanterne = { poteau: rgb(COULEURS_LANTERNES.poteau), lampe: rgb(COULEURS_LANTERNES.lampe), halo: rgb(COULEURS_LANTERNES.halo) };
  private readonly etoiles = TEINTES_ETOILES.map(rgb);
  private readonly neige = rgb('#eeeeff');
  /** Les couleurs d'origine : le porteur ne prend pas les teintes du soir (son visage ne s'allume pas comme une fenêtre). */
  private readonly teintesDeBase: Rgb[];

  constructor(
    readonly images: Images,
    readonly palette: readonly string[],
  ) {
    this.teintesDeBase = palette.map(rgb);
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

  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array, reglages: ReglagesDeLaRue = {}): void {
    const nuit = tombeeDeLaNuit(t);
    const poser = (x: number, y: number, c: readonly number[]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };

    // 1. Le ciel : le copper change sa teinte à chaque ligne, du crépuscule à la nuit. Puis les étoiles.
    const s32 = vue32(sortie);
    for (let y = 0; y < H; y++) {
      const c = couleurDuCiel(y, nuit);
      if (s32) s32.fill(emballer(c, sortie), y * W, (y + 1) * W);
      else for (let x = 0; x < W; x++) poser(x, y, c);
    }
    ETOILES.forEach((e, i) => {
      if (nuit >= e.seuil) poser(e.x, e.y, this.etoiles[(i + Math.floor(t * 3)) % this.etoiles.length]);
    });

    // Le soir tombe sur toutes les images : une palette du soir commune, une à part pour celles qui ont des cycles.
    const soir = teintesDuSoir(this.palette, t, nuit);
    const teintes = (e: EcranAnime) => (e.paletteEtendue.length === this.palette.length ? soir : teintesDuSoir(e.paletteEtendue, t, nuit));
    const porteur = etatDuPorteurDansLaMarche(t);
    const cam = reglages.camera ?? camera(porteur.x);
    const poserMorceau = (m: Morceau, parallaxe: number) => {
      const e = this.images[m.image];
      const x = xAEcran(m, parallaxe, cam);
      if (x >= W || x + e.image.largeur <= 0) return;
      e.poser(t, sortie, W, H, x, m.y, teintes(e));
    };

    // 2. Les plans du fond, puis les maisons de la rue.
    for (const plan of [PLANS.collines, PLANS.toits, PLANS.brume, PLANS.rue]) for (const m of plan.morceaux) poserMorceau(m, plan.parallaxe);

    // 3. Le trottoir et le quai devant les maisons, puis le pont qui passe devant eux.
    const finDuPont = xAEcran(PONT, 1, cam) + taille('pont')[0];
    const neige = teintesDuSoir(NEIGES_DU_QUAI, t, nuit);
    dessinerTrottoirEtQuai(poser, finDuPont - 2, cam, neige);
    reglages.surLeQuai?.(poser, cam);
    poserMorceau(PONT, 1);

    // 4. La rivière, partout où les pierres du pont ne la cachent pas (elle coule sous son arche).
    const pont = this.images.pont.image;
    const xp = xAEcran(PONT, 1, cam);
    dessinerEau(sortie, t, nuit, cam, (x, y) => {
      const px = x - xp;
      const py = y - PONT.y;
      if (px < 0 || px >= pont.largeur || py < 0 || py >= pont.hauteur) return true;
      return pont.registres[py * pont.largeur + px] === TRANSPARENT;
    });

    // 5. Le porteur, sur le trottoir ou sur le pont, dans ses couleurs d'origine.
    if (reglages.porteur ?? true) {
      const poses = POSES_DU_PORTEUR[porteur.pose];
      const sprite = this.images[poses[porteur.image % poses.length]];
      sprite.poser(t, sortie, W, H, porteur.x - cam, SOL - sprite.image.hauteur, this.teintesDeBase);
    }
    reglages.personnages?.(poser, cam);

    // 6. Le garde-corps du quai passe devant ses jambes.
    const trouee = reglages.trouee;
    dessinerGardeCorps(trouee ? (x, y, c) => (x + cam >= trouee[0] && x + cam < trouee[1] ? undefined : poser(x, y, c)) : poser, finDuPont, cam, neige);

    // 7. Premier plan : les grands sapins filent, les lanternes passent plus vite que la rue, les gros flocons tombent.
    if (reglages.sapins ?? true) for (const m of PLANS.sapins.morceaux) poserMorceau(m, PLANS.sapins.parallaxe);
    const allumees = nuit >= LANTERNES.allumage;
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
