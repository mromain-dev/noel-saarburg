import { H, W } from '../config';
import { FEUILLE, type LigneEcrite, SIGNATURE, TACHE, hautDeLigne } from '../bouteille/lettre';
import { COULEURS_FEUILLE, LOIN_DE_LA_TACHE } from '../bouteille/rendu';
import { glyphPixels } from '../gfx/glyphs';
import { type Lutin, type Poser, poserLutin } from '../gfx/lutin';
import { melanger } from '../gfx/copper';
import { bayer, rgb } from '../gfx/palette';
import { emballer, vue32 } from '../gfx/tampon';
import { bruit } from '../ouverture/givre';
import { poseur, repere, tracer } from '../vectoriel/moteur';
import {
  DATE,
  DESSINS,
  HAUTEUR_DE_LA_FEUILLE,
  MISE_EN_PAGE,
  VIEUX_MOTS,
  baisseDeLaLettre,
  blanc,
  hautDeLaFeuille,
  lettresEcrites,
  matin,
  traceDuDessin,
  vieuxMots,
} from './lettre';

/**
 * L'image de la seconde lettre au temps t, sans Phaser (les tests la dessinent aussi).
 * La même feuille de cahier que dans la bouteille (ses couleurs, son encre, sa signature noyée), tenue par les mêmes mains.
 * Derrière elle, le matin se lève : la nuit bleue devient un jour doré. Ce fond est un effet calculé (docs/effets.md).
 */

/** Le ciel derrière la feuille, du haut vers le bas : la nuit, puis le matin. */
const NUIT = [rgb('#0a1030'), rgb('#1b2460')] as const;
const JOUR = [rgb('#5f9fe0'), rgb('#ffd890')] as const;

/** Les lumières douces du matin : de grands disques, flous, qui dérivent à peine. */
const LUMIERES = [
  { x: 0.1, y: 0.22, r: 30, c: rgb('#ffd27a') },
  { x: 0.9, y: 0.16, r: 24, c: rgb('#ffe8b0') },
  { x: 0.07, y: 0.72, r: 22, c: rgb('#ffb86a') },
  { x: 0.94, y: 0.64, r: 34, c: rgb('#ffcf8a') },
  { x: 0.86, y: 0.9, r: 18, c: rgb('#ffe2a0') },
] as const;

/** La hauteur des mains qui tiennent la lettre, comme dans la bouteille. */
const MAINS_Y = 196;

/** Les mains qui tiennent la feuille (les images de la bouteille), si on les a. */
export interface Mains {
  gauche: Lutin;
  droite: Lutin;
}

/**
 * Dans la fin entière (S8), la lettre suit la chambre inondée de lumière et le plan des mains nues : là, pas de mains
 * gantées, et le matin est déjà levé derrière la feuille (`jour`). Seule (`#lettre`), elle garde les mains de la bouteille
 * et la nuit qui devient matin.
 */
export interface OptionsDeLaLettre {
  /** Le matin est déjà là au début (0 à 1) : la part de jour au premier instant. */
  jour?: number;
}

export class RenduDeLaSecondeLettre {
  private readonly jour: number;

  constructor(
    private readonly mains: Mains | null = null,
    options: OptionsDeLaLettre = {},
  ) {
    this.jour = Math.min(1, Math.max(0, options.jour ?? 0));
  }

  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const poser = poseur(sortie, W, H);
    this.fond(t, poser, sortie);
    const baisse = baisseDeLaLettre(t);
    if (baisse < H) {
      const mainsY = MAINS_Y + baisse + Math.round(Math.sin(t * 1.1) * 0.8);
      this.feuille(t, hautDeLaFeuille(t) + baisse, poser);
      if (this.mains) {
        poserLutin(this.mains.gauche, poser, 'bord', FEUILLE.x, mainsY);
        poserLutin(this.mains.droite, poser, 'bord', FEUILLE.x + FEUILLE.largeur - 1, mainsY);
      }
    }
    // La lumière : l'image en sort au début, et y retourne à la fin.
    const b = blanc(t);
    if (b > 0) {
      for (let i = 0; i < W * H * 4; i += 4) {
        sortie[i] += (255 - sortie[i]) * b;
        sortie[i + 1] += (255 - sortie[i + 1]) * b;
        sortie[i + 2] += (255 - sortie[i + 2]) * b;
      }
    }
  }

  /** Le matin qui se lève : un dégradé lisse, et quelques lumières douces. */
  private fond(t: number, poser: Poser, sortie: Uint8ClampedArray | Uint8Array): void {
    const m = this.jour + (1 - this.jour) * matin(t);
    const haut = melanger(NUIT[0], JOUR[0], m);
    const bas = melanger(NUIT[1], JOUR[1], m);
    const s32 = vue32(sortie);
    for (let y = 0; y < H; y++) {
      const ligne = melanger(haut, bas, y / (H - 1));
      if (s32) s32.fill(emballer(ligne, sortie), y * W, (y + 1) * W);
      else for (let x = 0; x < W; x++) poser(x, y, ligne);
    }
    const force = 0.25 + 0.5 * m;
    for (const l of LUMIERES) {
      const cx = l.x * W + Math.sin(t * 0.3 + l.r) * 3;
      const cy = l.y * H + Math.cos(t * 0.24 + l.r) * 2;
      const r = l.r * (1 + 0.4 * m);
      for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, cy + r); y++) {
        // La teinte de la ligne, une fois par ligne et non par pixel.
        const ligne = melanger(haut, bas, y / (H - 1));
        for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(W, cx + r); x++) {
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d >= 1) continue;
          const a = force * (1 - d * d) ** 2;
          // `melanger(ligne, l.c, a)`, écrit ici : un tableau par pixel de lumière, c'était 17 Mo jetés par seconde.
          const o = (y * W + x) * 4;
          sortie[o] = Math.min(255, Math.max(0, Math.round(ligne[0] + (l.c[0] - ligne[0]) * a)));
          sortie[o + 1] = Math.min(255, Math.max(0, Math.round(ligne[1] + (l.c[1] - ligne[1]) * a)));
          sortie[o + 2] = Math.min(255, Math.max(0, Math.round(ligne[2] + (l.c[2] - ligne[2]) * a)));
          sortie[o + 3] = 255;
        }
      }
    }
  }

  /** Une ligne d'écriture : `lettres` lettres, à l'encre ; `reste` (0 à 1) : ce que l'eau du temps en a laissé. */
  private ecrire(l: LigneEcrite, haut: number, sur: Poser, lettres: number, reste = 1): void {
    const C = COULEURS_FEUILLE;
    const yl = haut + hautDeLigne(l.n);
    if (yl > H || yl + 12 < 0 || lettres <= 0 || reste <= 0) return;
    [...l.texte].slice(0, lettres).forEach((ch, i) => {
      // Une lettre sur quatre monte d'un pixel, comme un enfant écrit ; pas les lettres accentuées.
      const dy = bruit(i * 7 + l.n, 3) > 0.72 && /[A-Z0-9]/.test(ch) ? -1 : 0;
      const x0 = FEUILLE.x + l.x + i * 6;
      for (const [gx, gy] of glyphPixels(ch)) {
        const x = x0 + gx;
        const y = yl + gy + dy;
        // L'encre qui s'efface : elle pâlit d'abord, puis part point par point.
        if (reste < 1 && bayer(x, y) >= reste * 1.4) continue;
        const encre = bruit(x, y) > 0.86 || reste < 0.7 ? C.encrePale : C.encre;
        sur(x, y, reste < 0.45 ? C.tache[2] : encre);
      }
    });
  }

  /** La feuille de cahier : le papier, la date, les vieux mots qui s'effacent, les nouveaux, les dessins, la signature noyée. */
  private feuille(t: number, haut: number, poser: Poser): void {
    const F = FEUILLE;
    const C = COULEURS_FEUILLE;
    const dansLaFeuille = (x: number, y: number) => x >= F.x && x < F.x + F.largeur && y >= haut && y < haut + HAUTEUR_DE_LA_FEUILLE;
    const sur: Poser = (x, y, c) => (dansLaFeuille(x, y) ? poser(x, y, c) : undefined);
    const yTache = haut + hautDeLigne(MISE_EN_PAGE.signature) + TACHE.y;
    const xTache = F.x + TACHE.x;
    const dansLaTache = (x: number, y: number) => {
      const d = Math.hypot((x - xTache) / TACHE.rx, (y - yTache) / TACHE.ry);
      const coulure = y > yTache && Math.abs(((x - xTache + 40) % 13) - 6) < 1 && y - yTache < 8 + bruit(Math.floor((x - xTache + 40) / 13), 9) * 16;
      return d + (bruit(x >> 1, y >> 1) - 0.5) * 0.35 + (coulure ? -1 : 0);
    };

    for (let y = Math.max(0, haut); y < Math.min(H, haut + HAUTEUR_DE_LA_FEUILLE); y++) {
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

    // La date reste : c'est le même jour. Les vieux mots s'effacent ; les nouveaux s'écrivent à leur place.
    this.ecrire(DATE, haut, sur, DATE.texte.length);
    const reste = vieuxMots(t);
    if (reste > 0) for (const l of VIEUX_MOTS) this.ecrire(l, haut, sur, l.texte.length, reste);
    else for (const l of MISE_EN_PAGE.lignes) this.ecrire(l, haut, sur, lettresEcrites(l, t));

    for (const d of MISE_EN_PAGE.dessins) {
      const part = traceDuDessin(t, d.arret);
      if (part > 0) tracer(DESSINS[d.nom], part, repere(F.x + 33, haut + hautDeLigne(d.n) + 5), sur, 0.88);
    }

    // La signature, et la tache d'eau qui la noie toujours : le prénom ne se lit pas.
    tracer(SIGNATURE, 1, repere(F.x + 152, haut + hautDeLigne(MISE_EN_PAGE.signature) + 1), sur);
    for (let y = Math.max(0, yTache - TACHE.ry - 4); y < Math.min(H, yTache + 30); y++) {
      for (let x = xTache - TACHE.rx - 4; x < xTache + TACHE.rx + 4; x++) {
        const d = dansLaTache(x, y);
        if (d >= 1) continue;
        const k = d < 0.45 ? 0 : d < 0.75 ? 1 : 2;
        if (k < 2 || bayer(x, y) < 0.6) sur(x, y, C.tache[k]);
      }
    }
  }
}
