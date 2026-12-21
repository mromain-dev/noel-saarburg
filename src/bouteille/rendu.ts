import { H, W } from '../config';
import { type Brume, brume } from '../gfx/brume';
import { type Rgb, melanger } from '../gfx/copper';
import type { EcranAnime } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { type Poser, type PointDuLutin, pointAEcran, poserLutin } from '../gfx/lutin';
import { bayer, rgb } from '../gfx/palette';
import { emballer, emballerLesTeintes, vue32 } from '../gfx/tampon';
import type { RenduDeLaMarche } from '../marche/rendu';
import { SOL } from '../marche/rue';
import { bruit } from '../ouverture/givre';
import { aCle, ellipse, poseur, repere, teinte, tracer } from '../vectoriel/moteur';
import type { LutinsDeLaBouteille, NomDObjet } from './images';
import { DESSINS, FEUILLE, SIGNATURE, TACHE, hautDeLigne } from './lettre';
import { ARRET, MARCHES, TEMPS_QUAI, TROUEE, peterAuQuai } from './peter';
import {
  DEBUTS,
  HAUTEUR_DE_LA_FEUILLE,
  MISE_EN_PAGE,
  TEMPS_LETTRE,
  TEMPS_MAIN,
  baisseDeLaLettre,
  deroule,
  hautDeLaFeuille,
  miseAuPoint,
  noirFinal,
  plan,
  traceDuDessin,
} from './sequence';

/**
 * L'image de la séquence de la bouteille au temps t, sans Phaser (les tests la dessinent aussi).
 * Tout est en images, comme le reste du jeu : le gros plan sur la Sarre et la rue de la marche pour les décors ;
 * la bouteille, Peter et son sapin, sa main, les mains qui tiennent la lettre pour ce qui bouge (src/bouteille/images.ts).
 * Seule la lettre est vectorielle (src/vectoriel/moteur.ts) : l'écriture, et les dessins qui se tracent au crayon.
 */

/** La brume du gros plan : légère, pour que les reflets des lumières restent le sujet. */
const BRUME_SUR_L_EAU = { densite: 0.8, nappes: 0.5 } as const;
/** La première ligne d'eau du gros plan (au-dessus : le bord du quai enneigé). */
export const EAU_HAUT = 25;
/** Où flotte la bouteille (le milieu de son ventre), dans le gros plan. */
const FLOTTE = { x: 150 + Math.floor((W - 320) / 2), y: 142 } as const;
/** La caméra du plan large : elle suit Peter du pont jusqu'aux marches (bord gauche de l'écran, en pixels de la rue). */
export const cameraDuQuai = (tau: number) => Math.round(aCle([[0.6, 0], [TEMPS_QUAI.finDeLaMarche + 0.6, CAMERA_AUX_MARCHES]], tau));
/** Où s'arrête la caméra : Peter au tiers gauche, les marches et la bouteille au milieu, les lanternes de part et d'autre. */
export const CAMERA_AUX_MARCHES = 260;

/**
 * Les poses de la bouteille, chacune tournée à la conversion (en degrés, sens des aiguilles d'une montre) :
 * penchées de quelques degrés quand elle tangue sur l'eau, puis de plus en plus droites quand la main la lève par le goulot.
 */
const POSES_DE_LA_BOUTEILLE: readonly (readonly [number, NomDObjet])[] = [
  [4, 'bouteille-p4'],
  [2, 'bouteille-p2'],
  [0, 'bouteille'],
  [-2, 'bouteille-m2'],
  [-4, 'bouteille-m4'],
  [-26, 'bouteille-m26'],
  [-52, 'bouteille-m52'],
  [-78, 'bouteille-m78'],
];
/** La pose la plus proche d'un angle. */
export function poseDeLaBouteille(angle: number): NomDObjet {
  let meilleure = POSES_DE_LA_BOUTEILLE[0];
  for (const p of POSES_DE_LA_BOUTEILLE) if (Math.abs(p[0] - angle) < Math.abs(meilleure[0] - angle)) meilleure = p;
  return meilleure[1];
}

const EAU_SOMBRE = rgb('#0b1540');
/** Sous l'eau, une couleur garde 45 % de sa teinte et prend le reste à l'eau sombre (comme le mode Half-Brite de l'Amiga, en bleuté). */
const SOUS_L_EAU = 0.55;
const RIDE = rgb('#6f9fe8');
const GOUTTE = rgb('#bfe0ff');
const NEIGE = rgb('#eeeeff');
const NOIR: Rgb = [0, 0, 0];

/** Les couleurs de la feuille de cahier ; la seconde lettre (src/fin/) les reprend. */
export const COULEURS_FEUILLE = {
  papier: rgb('#f3ecd6'),
  fibre: rgb('#e8dfc4'),
  bord: rgb('#cfc3a2'),
  ligne: rgb('#a9bde3'),
  marge: rgb('#e08a96'),
  encre: rgb('#26348a'),
  encrePale: rgb('#4652a6'),
  aureole: rgb('#ddd0ac'),
  rouleau: ['#9a8c6a', '#c2b593', '#e6dcc0', '#f8f3e4', '#fdf9ee'].map(rgb),
  tache: ['#5a63ad', '#7d86c4', '#a8aedb'].map(rgb),
};

/** Le flou des lumières derrière la lettre : de grands disques tramés, comme une ville hors de la mise au point. */
const LUMIERES_FLOUES = [
  { x: 20, y: 40, r: 22, c: '#a87a2a' },
  { x: W - 20, y: 30, r: 18, c: '#2f8f8f' },
  { x: 8, y: 150, r: 26, c: '#8f2f5a' },
  { x: W - 8, y: 128, r: 24, c: '#b0602a' },
  { x: Math.round(W / 2), y: -6, r: 20, c: '#3f5fbf' },
  { x: W - 30, y: 236, r: 20, c: '#a87a2a' },
  { x: 30, y: 250, r: 18, c: '#2f8f8f' },
  { x: Math.round(W * 0.18), y: 100, r: 18, c: '#3f5fbf' },
  { x: Math.round(W * 0.84), y: 190, r: 16, c: '#8f2f5a' },
].map((l) => ({ ...l, t: rgb(l.c) }));

/**
 * Au-delà de cette distance de la tache (en rayons), aucun pixel ne peut être de l'auréole : celle-ci demande une distance
 * de 1,325 au plus, ou de 2,325 sous une coulure (`dansLaTache` : la distance, plus un bruit de ± 0,175, moins 1 sous une coulure).
 */
export const LOIN_DE_LA_TACHE = 2.5;

/** Le fond derrière les lumières floues : la nuit, une teinte par ligne. */
const FOND_DES_LUMIERES: readonly Rgb[] = Array.from({ length: H }, (_, y) => melanger(rgb('#060a24'), rgb('#161c4a'), y / H));

/** Les flocons des gros plans : deux tailles, qui tombent en dérivant. */
const FLOCONS = Array.from({ length: 36 }, (_, i) => ({ x: bruit(i, 71) * W, y: bruit(i, 72) * H, v: 18 + bruit(i, 73) * 26, gros: i % 3 === 0 }));

/** La hauteur des mains qui tiennent la lettre (le bord de la feuille, à hauteur des pouces). */
const MAINS_Y = 196;

/** Le gros plan de la main, au temps τ : où sont la bouteille et la main, et quelles images montrer. */
interface EtatDeLaMain {
  /** La bouteille qui flotte, avant d'être saisie : le milieu de son ventre et sa pose. */
  flotte: { x: number; y: number; bouteille: NomDObjet };
  /** Le point de la main qui serre (la prise), à l'écran : le goulot de la bouteille une fois saisie. */
  prise: PointDuLutin;
  main: NomDObjet;
  saisie: boolean;
  /** La pose de la bouteille saisie, accrochée à la main par le goulot. */
  bouteille: NomDObjet;
}

export class RenduDeLaBouteille {
  /** La palette de la rivière, avec les couleurs de ses cycles. */
  private readonly teintesRiviere: readonly Rgb[];
  /** La brume sur l'eau du gros plan : des bancs derrière la bouteille, un banc et des nappes devant. */
  private readonly brume: Brume;
  /** Où Peter plante son sapin, en pixels de la rue : là où il le pose, devant lui, dans l'image où il le tient. */
  private readonly sapinPlante: number;
  /** Les registres d'une ligne de la rivière, relus à chaque ligne (rien de jeté). */
  private readonly ligneDeLaRiviere: Uint8Array;

  constructor(
    readonly riviere: EcranAnime,
    readonly rue: RenduDeLaMarche,
    readonly lutins: LutinsDeLaBouteille,
  ) {
    this.teintesRiviere = riviere.teintesDeBase;
    this.ligneDeLaRiviere = new Uint8Array(riviere.image.largeur);
    const ox = Math.floor((W - riviere.image.largeur) / 2);
    this.brume = brume({ palette: this.teintesRiviere, zone: { x: Math.max(0, ox), y: EAU_HAUT, l: Math.min(W, riviere.image.largeur), h: H - EAU_HAUT }, ...BRUME_SUR_L_EAU });
    const pose = lutins['peter-pose'];
    this.sapinPlante = ARRET + Math.round(pose.points.sapin[0] - pose.points.pieds[0]);
  }

  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const p = plan(t);
    const poser = poseur(sortie, W, H);
    if (p.nom === 'riviere') this.planRiviere(p.t, t, sortie, poser);
    else if (p.nom === 'quai') this.planQuai(p.t, t, sortie);
    else if (p.nom === 'main') this.planMain(p.t, t, sortie, poser);
    else this.planLettre(p.t, t, sortie, poser);
  }

  /** La Sarre en gros plan : chaque ligne d'eau ondule un peu, la cascade coule (cycle de couleurs). */
  private dessinerRiviere(t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const e = this.riviere;
    const iw = e.image.largeur;
    const ox = Math.floor((W - iw) / 2);
    const s32 = vue32(sortie);
    if (s32) {
      // Le chemin rapide : les registres de la ligne lus d'un coup, un pixel écrit d'un coup (src/gfx/tampon.ts), à l'image près.
      const t32 = emballerLesTeintes(this.teintesRiviere, sortie);
      const noir = emballer(NOIR, sortie);
      const ligne = this.ligneDeLaRiviere;
      const x0 = Math.max(0, ox);
      const x1 = Math.min(W, ox + iw);
      for (let y = 0; y < H; y++) {
        const profondeur = y - EAU_HAUT;
        const vague = profondeur < 0 ? 0 : Math.round(Math.sin(y * 0.55 + t * 2.4) * (0.5 + profondeur * 0.01) + Math.sin(y * 0.13 - t * 1.1) * 0.9);
        e.registresDeLaLigne(y, t, ligne);
        const o = y * W;
        if (x0 > 0) s32.fill(noir, o, o + x0);
        if (x1 < W) s32.fill(noir, o + x1, o + W);
        const dernier = iw - 1;
        for (let x = x0; x < x1; x++) {
          const ix = x - ox + vague;
          s32[o + x] = t32[ligne[ix < 0 ? 0 : ix > dernier ? dernier : ix]];
        }
      }
      return;
    }
    for (let y = 0; y < H; y++) {
      const profondeur = y - EAU_HAUT;
      const vague = profondeur < 0 ? 0 : Math.round(Math.sin(y * 0.55 + t * 2.4) * (0.5 + profondeur * 0.01) + Math.sin(y * 0.13 - t * 1.1) * 0.9);
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const ix = x - ox;
        if (ix < 0 || ix >= iw) {
          sortie[o] = 0;
          sortie[o + 1] = 0;
          sortie[o + 2] = 0;
          sortie[o + 3] = 255;
          continue;
        }
        const sx = Math.min(iw - 1, Math.max(0, ix + vague));
        const c = this.teintesRiviere[e.registre(sx, y, t)];
        sortie[o] = c[0];
        sortie[o + 1] = c[1];
        sortie[o + 2] = c[2];
        sortie[o + 3] = 255;
      }
    }
  }

  private flocons(t: number, poser: Poser, vent = 0): void {
    for (const f of FLOCONS) {
      const x = Math.floor((((f.x + Math.sin(t * 0.8 + f.v) * 5 + vent * t) % W) + W) % W);
      const y = Math.floor((f.y + t * f.v) % H);
      poser(x, y, NEIGE);
      if (f.gros) {
        poser(x + 1, y, NEIGE);
        poser(x, y + 1, NEIGE);
        poser(x + 1, y + 1, NEIGE);
      }
    }
  }

  /** Les teintes vues sous l'eau, gardées en mémoire. */
  private readonly sousLEau = new Map<number, Rgb>();
  private teinteSousLEau(c: Rgb): Rgb {
    const cle = (c[0] << 16) | (c[1] << 8) | c[2];
    let t = this.sousLEau.get(cle);
    if (!t) {
      t = melanger(c, EAU_SOMBRE, SOUS_L_EAU);
      this.sousLEau.set(cle, t);
    }
    return t;
  }

  /**
   * La bouteille en gros plan, posée par l'un de ses points. Sous la surface de l'eau (la ligne `surface`),
   * elle s'assombrit et bleuit, vue à travers l'eau.
   */
  private bouteille(poser: Poser, nom: NomDObjet, point: string, x: number, y: number, surface: number): void {
    poserLutin(this.lutins[nom], (px, py, c) => poser(px, py, py > surface ? this.teinteSousLEau(c) : c), point, x, y);
  }

  /** Un rond dans l'eau, qui s'élargit et s'efface. */
  private ride(poser: Poser, x: number, y: number, rayon: number, force: number): void {
    if (force <= 0) return;
    tracer([{ couleur: '#6f9fe8', points: ellipse(x, y, rayon, rayon * 0.22, 24) }], 1, repere(0, 0), poser, 0.25 + 0.6 * force, () => RIDE);
  }

  private planRiviere(tau: number, t: number, sortie: Uint8ClampedArray | Uint8Array, poser: Poser): void {
    this.dessinerRiviere(t, sortie);
    this.brume.aLInstant(t);
    this.brume.voiler(sortie, 'derriere');
    // La bouteille arrive de la droite, portée par le courant, ralentit devant nous et tangue.
    const departBouteille = Math.floor((W - this.riviere.image.largeur) / 2) + this.riviere.image.largeur + 60;
    const x = Math.round(aCle([[0, departBouteille], [4, FLOTTE.x + 14]], tau));
    const y = Math.round(FLOTTE.y + Math.sin(tau * 1.7) * 2);
    const nom = poseDeLaBouteille(Math.sin(tau * 1.3) * 4);
    this.ride(poser, x - 2, y + 2, 60 + Math.sin(tau * 2) * 2, 0.6);
    this.bouteille(poser, nom, 'centre', x, y, FLOTTE.y + 1);
    // Un éclat sur le verre.
    const eclat = Math.max(0, 1 - Math.abs(tau - 2.8) * 3);
    if (eclat > 0) {
      const [ex, ey] = pointAEcran(this.lutins[nom], 'centre', x, y, 'eclat');
      const n = eclat > 0.5 ? 3 : 1;
      for (let k = -n; k <= n; k++) {
        poser(Math.round(ex) + k, Math.round(ey), NEIGE);
        poser(Math.round(ex), Math.round(ey) + k, NEIGE);
      }
    }
    this.brume.voiler(sortie, 'devant');
    this.flocons(t, poser);
  }

  /** Les marches taillées dans le mur du quai, qui descendent à l'eau : le creux sombre, puis chaque marche, neige sur le dessus. */
  private marches(poser: Poser, cam: number): void {
    const creux = teinte('#141022');
    const contremarche = teinte('#3a3358');
    const joint = teinte('#2a2440');
    const neige = teinte('#d4d9f4');
    const ombre = teinte('#9098cc');
    for (let x = TROUEE[0]; x < TROUEE[1]; x++) for (let y = 217; y < 232; y++) poser(x - cam, y, creux);
    MARCHES.forEach((m, i) => {
      const fin = i === MARCHES.length - 1 ? TROUEE[1] - 1 : m.x + 7;
      for (let x = m.x; x < fin; x++) {
        for (let y = m.y; y < 232; y++) {
          let c = contremarche;
          if (y === m.y) c = neige;
          else if (y === m.y + 1) c = ombre;
          else if (x === m.x || (y - m.y) % 6 === 5) c = joint;
          poser(x - cam, y, c);
        }
      }
    });
  }

  private planQuai(tau: number, t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const peter = peterAuQuai(tau);
    const cam = cameraDuQuai(tau);
    this.rue.dessiner(40 + t, sortie, {
      camera: cam,
      porteur: false,
      sapins: false,
      trouee: TROUEE,
      surLeQuai: (p, c) => this.marches(p, c),
      personnages: (p, c) => {
        // La bouteille, au loin dans la rivière : un éclat vert que le courant amène près des marches.
        const bx = Math.round(aCle([[0, 524], [7, 396]], tau) + Math.sin(tau * 1.3) * 1.5 - c);
        const by = 240 + Math.round(Math.sin(tau * 1.7));
        poserLutin(this.lutins['petite-bouteille'], p, 'centre', bx, by);
        if (Math.floor(tau * 2.5) % 3 === 0) for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, -1]]) p(bx - 4 + i, by - 2 + j, NEIGE);
        // Le sapin planté dans la neige, puis Peter, devant lui.
        if (peter.sapinPlante) poserLutin(this.lutins['sapin-plante'], p, 'pied', this.sapinPlante - c, SOL);
        poserLutin(this.lutins[peter.image], p, 'pieds', peter.x - c, SOL);
      },
    });
  }

  /** Le gros plan de la main au temps τ. */
  private etatDeLaMain(tau: number): EtatDeLaMain {
    const T = TEMPS_MAIN;
    // Avant d'être saisie, la bouteille flotte et tangue.
    const flotte = {
      x: Math.round(FLOTTE.x + Math.sin(tau * 0.9) * 2),
      y: Math.round(FLOTTE.y + Math.sin(tau * 1.7) * 2),
      bouteille: poseDeLaBouteille(Math.sin(tau * 1.3) * 4),
    };
    const goulot = pointAEcran(this.lutins[flotte.bouteille], 'centre', flotte.x, flotte.y, 'goulot');
    // La main descend du haut de l'écran jusqu'au goulot, s'ouvre, se ferme, puis remonte avec la bouteille.
    const descente = aCle([[T.descend, -220], [T.touche, 0]], tau);
    const montee = aCle([[T.monte, 0], [T.sortie, -340]], tau);
    const prise: PointDuLutin = [goulot[0], Math.round(goulot[1] + descente + montee)];
    const main: NomDObjet = tau < T.touche ? 'main-1' : tau < T.ferme ? 'main-2' : 'main-3';
    // Saisie par le goulot, elle se redresse en sortant de l'eau, le fond vers le bas.
    const angle = aCle([[T.monte, Math.sin(T.ferme * 1.3) * 4], [T.monte + 0.7, -78]], tau);
    return { flotte, prise, main, saisie: tau >= T.ferme, bouteille: poseDeLaBouteille(angle) };
  }

  private planMain(tau: number, t: number, sortie: Uint8ClampedArray | Uint8Array, poser: Poser): void {
    const T = TEMPS_MAIN;
    this.dessinerRiviere(t, sortie);
    this.brume.aLInstant(t);
    this.brume.voiler(sortie, 'derriere');
    const e = this.etatDeLaMain(tau);
    const surface = FLOTTE.y + 1;

    // Les rides : la bouteille qui flotte, puis le choc de la main, puis le vide qui se referme.
    if (!e.saisie) this.ride(poser, e.flotte.x - 2, e.flotte.y + 2, 60, 0.6);
    const depuis = tau - T.touche;
    if (depuis > 0) {
      for (const retard of [0, 0.35, 0.7]) {
        const d = depuis - retard;
        if (d > 0) this.ride(poser, e.prise[0] - 14, surface + 3, 16 + d * 40, 1 - d / 2.6);
      }
    }

    if (e.saisie) {
      this.bouteille(poser, e.bouteille, 'goulot', e.prise[0], e.prise[1], surface);
      // Les gouttes qui tombent du fond de la bouteille, chacune partie du fond là où il était.
      for (let k = 0; k < 5; k++) {
        const t0 = T.monte + 0.2 + k * 0.28;
        const d = tau - t0;
        if (d < 0) continue;
        const depart = this.etatDeLaMain(t0);
        const [fx, fy] = pointAEcran(this.lutins[depart.bouteille], 'goulot', depart.prise[0], depart.prise[1], 'fond');
        const gx = Math.round(fx + (k % 2 ? 1 : -1));
        const gy = Math.round(fy + 300 * d * d);
        if (gy < surface) {
          poser(gx, gy, GOUTTE);
          poser(gx, gy + 1, GOUTTE);
        } else if (d < 1.6) this.ride(poser, gx, surface + 2, 3 + d * 8, 0.8);
      }
    } else this.bouteille(poser, e.flotte.bouteille, 'centre', e.flotte.x, e.flotte.y, surface);

    // La main gantée, par-dessus : son poing cache le goulot qu'il serre. Le bras descend du haut de l'écran.
    // Ses doigts, sous la surface, se voient à travers l'eau.
    if (tau >= T.descend - 0.2 && tau < T.sortie) {
      const sousLaSurface: Poser = (px, py, c) => poser(px, py, py > surface ? this.teinteSousLEau(c) : c);
      poserLutin(this.lutins[e.main], sousLaSurface, 'prise', e.prise[0], e.prise[1], { prolongerEnHaut: true });
    }
    this.brume.voiler(sortie, 'devant');
    this.flocons(t, poser);
  }

  /** Derrière la lettre : la nuit et les lumières de la ville, floues, comme hors de la mise au point. */
  private lumieresFloues(tau: number, sortie: Uint8ClampedArray | Uint8Array, seulement?: (x: number, y: number) => boolean): void {
    const poser = poseur(sortie, W, H);
    const derive = hautDeLaFeuille(tau) * 0.04;
    // Le fond d'abord, une teinte par ligne ; puis chaque lumière, dans l'ordre, sur le seul carré qui l'entoure.
    // (Avant, chaque pixel de l'écran mesurait sa distance aux neuf lumières : un million de calculs par image, pour la même image.)
    const s32 = seulement ? null : vue32(sortie);
    for (let y = 0; y < H; y++) {
      const fond = FOND_DES_LUMIERES[y];
      if (s32) s32.fill(emballer(fond, sortie), y * W, (y + 1) * W);
      else for (let x = 0; x < W; x++) if (!seulement || seulement(x, y)) poser(x, y, fond);
    }
    for (const l of LUMIERES_FLOUES) {
      const cy = l.y + derive;
      const y0 = Math.max(0, Math.ceil(cy - l.r));
      const y1 = Math.min(H - 1, Math.floor(cy + l.r));
      const x0 = Math.max(0, l.x - l.r);
      const x1 = Math.min(W - 1, l.x + l.r);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (seulement && !seulement(x, y)) continue;
          const d = Math.hypot(x - l.x, y - cy) / l.r;
          if (d < 1 && bayer(x, y) < 0.5 * (1 - d ** 4)) poser(x, y, l.t);
        }
      }
    }
  }

  private planLettre(tau: number, t: number, sortie: Uint8ClampedArray | Uint8Array, poser: Poser): void {
    // Le fond : les lumières floues, puis, quand la lettre descend, la cascade nette (la mise au point se fait).
    const nette = miseAuPoint(tau);
    if (nette > 0) {
      this.rue.dessiner(40 + t, sortie, { camera: 0, porteur: false });
      if (nette < 1) this.lumieresFloues(tau, sortie, (x, y) => bayer(x, y) >= nette);
    } else this.lumieresFloues(tau, sortie);
    // La neige tombe derrière la lettre : devant, elle cacherait l'écriture.
    if (tau < TEMPS_LETTRE.noir) this.flocons(t, poser, 3);

    const baisse = baisseDeLaLettre(tau);
    if (baisse < H) {
      // La feuille, puis les mains qui la tiennent par les bords : le pouce devant, les doigts cachés derrière.
      const mainsY = MAINS_Y + baisse + Math.round(Math.sin(tau * 1.1) * 0.8);
      this.feuille(tau, hautDeLaFeuille(tau) + baisse, poser);
      poserLutin(this.lutins['main-lettre'], poser, 'bord', FEUILLE.x, mainsY);
      poserLutin(this.lutins['main-lettre-droite'], poser, 'bord', FEUILLE.x + FEUILLE.largeur - 1, mainsY);
    }
    const noir = noirFinal(tau);
    if (noir > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < noir) poser(x, y, NOIR);
  }

  /** La feuille de cahier, son écriture, ses dessins et sa signature noyée. `haut` : le haut de la feuille à l'écran. */
  private feuille(tau: number, haut: number, poser: Poser): void {
    const F = FEUILLE;
    const C = COULEURS_FEUILLE;
    const derouleJusqua = Math.min(HAUTEUR_DE_LA_FEUILLE, deroule(tau));
    const dansLaFeuille = (x: number, y: number) => x >= F.x && x < F.x + F.largeur && y >= haut && y < haut + derouleJusqua;
    const sur: Poser = (x, y, c) => (dansLaFeuille(x, y) ? poser(x, y, c) : undefined);
    const yTache = haut + hautDeLigne(MISE_EN_PAGE.signature) + TACHE.y;
    const xTache = F.x + TACHE.x;
    const dansLaTache = (x: number, y: number) => {
      const d = Math.hypot((x - xTache) / TACHE.rx, (y - yTache) / TACHE.ry);
      const coulure = y > yTache && Math.abs(((x - xTache + 40) % 13) - 6) < 1 && y - yTache < 8 + bruit(Math.floor((x - xTache + 40) / 13), 9) * 16;
      return d + (bruit(x >> 1, y >> 1) - 0.5) * 0.35 + (coulure ? -1 : 0);
    };

    // Le papier, ses fibres, les lignes du cahier, la marge rouge, l'auréole laissée par l'eau.
    for (let y = Math.max(0, haut); y < Math.min(H, haut + derouleJusqua); y++) {
      const py = y - haut;
      const ligne = py > F.haut && (py - F.haut - 10) % F.interligne === 0;
      for (let x = F.x; x < F.x + F.largeur; x++) {
        const px = x - F.x;
        let c = C.papier;
        if (bruit(x, py) > 0.93) c = C.fibre;
        if (ligne) c = C.ligne;
        if (px === F.marge) c = C.marge;
        if (px === 0 || px === F.largeur - 1) c = C.bord;
        // L'auréole borde la tache : loin d'elle (plus de deux fois et demie ses rayons), inutile de la mesurer.
        if (Math.abs(x - xTache) <= LOIN_DE_LA_TACHE * TACHE.rx && Math.abs(y - yTache) <= LOIN_DE_LA_TACHE * TACHE.ry) {
          const tache = dansLaTache(x, y);
          if (tache > 0.95 && tache < 1.15) c = C.aureole;
        }
        poser(x, y, c);
      }
    }

    // L'écriture : des majuscules à l'encre bleue, un peu de travers, comme un enfant les écrit.
    for (const l of MISE_EN_PAGE.lignes) {
      const yl = haut + hautDeLigne(l.n);
      if (yl > H || yl + 12 < 0) continue;
      [...l.texte].forEach((ch, i) => {
        // Une lettre sur quatre monte d'un pixel ; pas les lettres accentuées, dont l'accent toucherait la ligne du dessus.
        const dy = bruit(i * 7 + l.n, 3) > 0.72 && /[A-Z0-9]/.test(ch) ? -1 : 0;
        const x0 = F.x + l.x + i * 6;
        for (const [gx, gy] of glyphPixels(ch)) sur(x0 + gx, yl + gy + dy, bruit(x0 + gx, yl + gy) > 0.86 ? C.encrePale : C.encre);
      });
    }

    // Les dessins aux crayons de couleur : ils se tracent pendant qu'on lit leur paragraphe.
    for (const d of MISE_EN_PAGE.dessins) {
      const part = traceDuDessin(tau, d.arret);
      if (part > 0) tracer(DESSINS[d.nom], part, repere(F.x + 33, haut + hautDeLigne(d.n) + 5), sur, 0.88);
    }

    // La signature, puis la tache d'encre délavée qui la noie, et ses coulures.
    tracer(SIGNATURE, 1, repere(F.x + 152, haut + hautDeLigne(MISE_EN_PAGE.signature) + 1), sur);
    for (let y = Math.max(0, yTache - TACHE.ry - 4); y < Math.min(H, yTache + 30); y++) {
      for (let x = xTache - TACHE.rx - 4; x < xTache + TACHE.rx + 4; x++) {
        const d = dansLaTache(x, y);
        if (d >= 1) continue;
        const k = d < 0.45 ? 0 : d < 0.75 ? 1 : 2;
        if (k < 2 || bayer(x, y) < 0.6) sur(x, y, C.tache[k]);
      }
    }

    // Tant que la feuille se déroule, son bout reste roulé : un petit rouleau ombré.
    if (derouleJusqua < HAUTEUR_DE_LA_FEUILLE) {
      const yr = haut + derouleJusqua;
      for (let k = 0; k < C.rouleau.length * 2; k++) {
        // Du bord sombre au milieu clair, et retour : un cylindre éclairé.
        const c = C.rouleau[C.rouleau.length - 1 - Math.min(C.rouleau.length - 1, Math.abs(k - C.rouleau.length))];
        for (let x = F.x - 1; x < F.x + F.largeur + 1; x++) poser(x, yr - 3 + k, c);
      }
    }
  }
}

/** Pour les tests : le début de chaque plan. */
export { DEBUTS };
