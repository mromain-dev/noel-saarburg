import { H, W } from '../config';
import { type Copper, type Rgb, melanger } from '../gfx/copper';
import type { EcranAnime } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { CARREAUX, CARREAU_CENTRAL, dansRect } from './carreaux';
import { FENETRES_DE_LA_VILLE, type FenetresDeLaVille, copperDeLaFenetre } from './cycles';
import { BORD, GIVRE_BLANC, GIVRE_BLEU, GIVRE_CLAIR, SANS, bruit, clair, distanceAuCoin, etatGivre } from './givre';
import { Neige, pixelLibre } from './neige';
import { HAUTEUR_PORTEUR, TRAJET, etatDuPorteur, pixelsDuPorteur } from './porteur';
import {
  EMPREINTE,
  TEMPS,
  ecritureDuTitre,
  empreinte,
  etoileFilante,
  fonduDEntree,
  givreAuTemps,
  illumination,
  imageDuReflet,
  ondes,
  presenceDuGarcon,
  presenceDuReflet,
  recouvrement,
} from './sequence';
import { pixelsDuTitre } from './titre';
import { couleurDeLaVitreDuDehors } from './vitreDehors';

/**
 * L'image de l'écran de la fenêtre au temps t, sans Phaser (les tests la dessinent aussi) : plans 4 à 6 du storyboard.
 * Toutes ses couleurs sont dans la palette de l'écran ; le copper ne change qu'une couleur par ligne
 * (le haut du ciel, les barres) : chaque ligne garde au plus 32 couleurs.
 */

/** Une image posée à l'écran (garçon, reflet), lue une fois pour être tramée pixel par pixel. */
export interface Calque {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  pixels: ArrayLike<number>;
}

type Poser = (x: number, y: number, c: readonly number[]) => void;

/** Les couleurs qui tournent dans le givre illuminé : or, ambre, rose, rouge, turquoise, bleu pâle. */
const ILLUMINE = ['#ee9922', '#dd9944', '#aa4455', '#991133', '#33aadd', '#99bbee'].map(rgb);
/** La traîne de l'étoile filante, de la tête à la queue. */
const TRAINE = ['#eeeeff', '#ccddff', '#99bbee', '#33aadd', '#6655bb'].map(rgb);
/** Les barres copper des coups de minuit, du bord au milieu : or, magenta, turquoise. */
const BARRES = [
  ['#331100', '#663300', '#aa6600', '#ee9922', '#ffcc33', '#ffee88', '#ffffcc'],
  ['#330022', '#660044', '#991166', '#cc2288', '#ee44aa', '#ff88cc', '#ffccee'],
  ['#002222', '#114444', '#226666', '#338888', '#44ccbb', '#88eedd', '#ccffff'],
].map((r) => r.map(rgb));

const BLANC = rgb(GIVRE_BLANC);
const LILAS = rgb(GIVRE_CLAIR);
const BLEU = rgb(GIVRE_BLEU);

/** Opacité d'un pixel de reflet selon sa clarté : le clair se reflète, le sombre laisse voir à travers. */
function opaciteDuReflet(r: number, g: number, b: number): number {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (l < 110) return 0.15;
  if (l < 155) return 0.45;
  if (l < 200) return 0.9;
  return 1;
}

/** Vrai si le pixel du carreau c est sur un des deux bras de la spirale qui tourne dans le givre illuminé. */
function surLaSpirale(c: { x: number; y: number; w: number; h: number }, x: number, y: number, t: number): boolean {
  const dx = x - (c.x + c.w / 2);
  const dy = (y - (c.y + c.h / 2)) * 0.8;
  const bras = (Math.hypot(dx, dy) * 0.045 + (Math.atan2(dy, dx) / (2 * Math.PI)) * 2 - t * 0.9) % 1;
  return (bras + 1) % 1 < 0.55;
}

export class RenduDeLaFenetre {
  /** La neige derrière la vitre : elle avance d'un pas à chaque appel de `pas()`. */
  readonly neige = new Neige();
  private readonly copper: Copper;
  private readonly vitre: Rgb[] = [];
  private readonly eteinte: Rgb;
  /** Pour chaque pixel : le moment où le doigt l'écrit (0 à 1), ou -1 hors du titre. */
  private readonly titre = new Float32Array(W * H).fill(-1);
  private readonly main = new Uint8Array(W * H);
  private readonly couleurs = new Map<string, Rgb>();

  constructor(
    readonly decor: EcranAnime,
    readonly palette: readonly string[],
    readonly garcon: Calque,
    readonly reflets: readonly Calque[],
    readonly fenetres: FenetresDeLaVille,
  ) {
    this.copper = copperDeLaFenetre(palette);
    this.eteinte = rgb(FENETRES_DE_LA_VILLE.eteinte);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.vitre.push(rgb(couleurDeLaVitreDuDehors(x, y)));
    for (const p of pixelsDuTitre()) this.titre[p.y * W + p.x] = p.ordre;
    EMPREINTE.forme.forEach((ligne, j) => [...ligne].forEach((k, i) => (this.main[(EMPREINTE.y + j) * W + EMPREINTE.x + i] = k === 'x' ? 1 : 0)));
  }

  pas(): void {
    this.neige.pas();
  }

  private couleur(hex: string): Rgb {
    let c = this.couleurs.get(hex);
    if (!c) {
      c = rgb(hex);
      this.couleurs.set(hex, c);
    }
    return c;
  }

  /** Pose un calque pixel par pixel : un pixel n'apparaît que si son seuil de tramage est sous `part` × son opacité. */
  private poserCalque(c: Calque, part: number, dans: (x: number, y: number) => boolean, poser: Poser, opacite: (r: number, g: number, b: number) => number = () => 1): void {
    const g = c.pixels;
    for (let j = 0; j < c.hauteur; j++) {
      const y = c.y + j;
      if (y >= H) break;
      for (let i = 0; i < c.largeur; i++) {
        const k = (j * c.largeur + i) * 4;
        if (!g[k + 3]) continue;
        const x = c.x + i;
        if (bayer(x, y) >= part * opacite(g[k], g[k + 1], g[k + 2]) || !dans(x, y)) continue;
        poser(x, y, [g[k], g[k + 1], g[k + 2]]);
      }
    }
  }

  dessiner(t: number, d: Uint8ClampedArray | Uint8Array): void {
    const poser: Poser = (x, y, c) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    };

    // 1. La ville, avec ses couleurs qui tournent et le haut du ciel par le copper.
    this.decor.rendre(t, d, this.copper);
    // Les fenêtres de la ville s'allument une à une ; avant, une vitre éteinte.
    const { pixels, allumage } = this.fenetres;
    for (let k = 0; k < pixels.length; k++) if (allumage[k] > t) poser(pixels[k] % W, Math.floor(pixels[k] / W), this.eteinte);

    // 2. Le porteur de sapin, sur le pont, caché par les montants hors du grand carreau.
    if (t >= TEMPS.porteur) {
      const porteur = etatDuPorteur(t, TEMPS.porteur, TEMPS.regard);
      const haut = TRAJET.sol - (HAUTEUR_PORTEUR - 1);
      for (const p of pixelsDuPorteur(porteur.pose, porteur.image)) {
        const x = porteur.x + p.x;
        const y = haut + p.y;
        if (dansRect(CARREAU_CENTRAL, x, y)) poser(x, y, this.couleur(p.couleur));
      }
    }

    // 3. La neige, derrière la vitre.
    for (const f of this.neige.flocons) {
      const { x, y } = this.neige.position(f);
      if (x < 0 || x >= W || y < 0 || y >= H || !pixelLibre(x, y)) continue;
      poser(x, y, f.plan ? BLANC : LILAS);
    }

    // 4. L'étoile filante, au-dessus du château.
    const u = etoileFilante(t);
    if (u >= 0) {
      const hx = 314 - u * 76;
      const hy = 10 + u * 34;
      for (let k = 27; k >= 0; k--) {
        const x = Math.round(hx + k * 1.45);
        const y = Math.round(hy - k * 0.65);
        const c = TRAINE[Math.min(TRAINE.length - 1, Math.floor(k / 6))];
        const points = k < 3 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]];
        for (const [i, j] of points) if (pixelLibre(x + i, y + j)) poser(x + i, y + j, c);
      }
    }

    // 5. Les ondes de cloche : derrière la vitre, la ville ondule ligne par ligne. Les montants restent droits.
    const vague = ondes(t);
    if (vague.amplitude > 0.05) {
      const ligne = new Uint8Array(W * 4);
      for (let y = 0; y < H; y++) {
        const decalage = Math.round(Math.sin(y * 0.09 + t * 5) * vague.amplitude + Math.sin(y * 0.21 - t * 3) * vague.amplitude * 0.4);
        if (!decalage) continue;
        ligne.set(d.subarray(y * W * 4, (y + 1) * W * 4));
        for (let x = 0; x < W; x++) {
          const sx = x + decalage;
          if (sx < 0 || sx >= W || !pixelLibre(x, y) || !pixelLibre(sx, y)) continue;
          d.set(ligne.subarray(sx * 4, sx * 4 + 4), (y * W + x) * 4);
        }
      }
    }

    // 6. L'empreinte de la main : de la buée d'abord.
    const main = empreinte(t);
    if (main === 'buee') {
      for (let i = 0; i < W * H; i++) {
        if (!this.main[i]) continue;
        const x = i % W;
        const y = (i - x) / W;
        if (clair(x, y, 0.55)) poser(x, y, bruit(x, y) < 0.3 ? BLANC : LILAS);
      }
    }

    // 7. Le givre : il recule, puis repousse aux coups de minuit en s'illuminant de couleurs qui tournent.
    // Il épargne l'empreinte nette et les lettres déjà écrites, jusqu'à ce qu'il recouvre tout à la fin.
    const force = illumination(t);
    const ecrit = ecritureDuTitre(t);
    const recouvre = recouvrement(t);
    const pasDeCouleur = Math.floor(t * 4);
    for (const c of CARREAUX) {
      const niveau = givreAuTemps(c.ordre, t);
      if (niveau <= 0) continue;
      for (let y = c.y; y < c.y + c.h; y++) {
        for (let x = c.x; x < c.x + c.w; x++) {
          const i = y * W + x;
          const libre = (main === 'nette' && this.main[i]) || (this.titre[i] >= 0 && this.titre[i] < ecrit);
          if (libre && bayer(x, y) >= recouvre) continue;
          const etat = etatGivre(c, x, y, niveau);
          if (etat === SANS) continue;
          let teinte: Rgb;
          if (etat === BORD) teinte = clair(x, y, 0.5) ? BLANC : LILAS;
          else {
            // Givre translucide : un pixel sur deux ou trois laisse voir la ville, davantage quand il fond.
            const dist = distanceAuCoin(c, x, y);
            const densite = 0.35 + 0.5 * niveau + 0.3 * (1 - dist) + 0.15 * (bruit(x, y) - 0.5);
            if (!clair(x, y, densite)) continue;
            const n = bruit(x * 3 + 1, y * 7 + 2);
            teinte = n < 0.12 ? BLANC : n < 0.62 ? LILAS : BLEU;
          }
          if (force > 0) {
            if (bruit(x * 7, y * 3) > 0.9) teinte = BLANC;
            else if (bayer(x, y) < force * 0.95 && surLaSpirale(c, x, y, t)) {
              const dx = x - (c.x + c.w / 2);
              const dy = (y - (c.y + c.h / 2)) * 0.8;
              const k = Math.floor(Math.hypot(dx, dy) * 0.12 + bruit(x, y) * 1.5) - pasDeCouleur;
              teinte = ILLUMINE[((k % ILLUMINE.length) + ILLUMINE.length) % ILLUMINE.length];
            }
          }
          poser(x, y, teinte);
        }
      }
    }

    // 8. Le reflet de son visage dans la vitre, seulement sur le verre. Comme un vrai reflet, le clair se reflète fort
    // (bonnet, peau) et le sombre presque pas : les yeux et la bouche apparaissent en creux.
    const image = imageDuReflet(t);
    if (image >= 0) this.poserCalque(this.reflets[image], presenceDuReflet(t), pixelLibre, poser, opaciteDuReflet);

    // 9. Le garçon, dans la pièce, devant la vitre : il apparaît et s'efface pixel par pixel.
    const presence = presenceDuGarcon(t);
    if (presence > 0) this.poserCalque(this.garcon, presence, () => true, poser);

    // 10. Au début, la fenêtre vue du dehors (fin de la montée) laisse place, en tramage, à la fenêtre vue de la pièce.
    const entree = fonduDEntree(t);
    if (entree < 1) for (let i = 0; i < W * H; i++) if (bayer(i % W, Math.floor(i / W)) >= entree) poser(i % W, Math.floor(i / W), this.vitre[i]);

    // 11. Les barres copper des coups de minuit : sur leurs lignes, chaque couleur prend la teinte de la barre.
    // Une même couleur devient toujours la même teinte sur une ligne : la ligne ne gagne aucune couleur.
    for (const b of vague.barres) {
      for (let j = -6; j <= 6; j++) {
        const y = Math.round(b.centre) + j;
        if (y < 0 || y >= H) continue;
        const cible = BARRES[b.couleur][6 - Math.abs(j)];
        const part = 0.6 * (1 - Math.abs(j) / 7);
        for (let x = 0; x < W; x++) {
          const o = (y * W + x) * 4;
          const c = melanger([d[o], d[o + 1], d[o + 2]], cible, part);
          d[o] = c[0];
          d[o + 1] = c[1];
          d[o + 2] = c[2];
        }
      }
    }
  }
}
