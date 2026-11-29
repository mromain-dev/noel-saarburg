import { H, W } from '../config';
import type { Copper, Rgb } from '../gfx/copper';
import type { EcranAnime } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { cadreDeLaFenetre } from './cadre';
import { CARREAUX, CARREAU_CENTRAL, dansRect } from './carreaux';
import { FENETRES_DE_LA_VILLE, type FenetresDeLaVille, copperDeLaFenetre, masqueDuCiel } from './cycles';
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
  vibration,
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
/** La traîne de l'étoile filante, de la tête à la queue : blanc, or pâle, bleu, puis violet qui s'efface. */
const TRAINE = ['#ffffff', '#fff6cc', '#ffe9a0', '#cce4ff', '#99bbee', '#7799dd', '#6655bb', '#443399'].map(rgb);
/**
 * Le trajet de l'étoile filante : elle part tout en haut à droite, plonge derrière la tour et les remparts du château,
 * franchit les montants, passe derrière le sapin suspendu du grand carreau et disparaît derrière les toits.
 */
const ETOILE = { depart: [319, 6], arrivee: [96, 86], traine: 90 } as const;
/** Ce qui apparaît au bord de l'écran quand il vibre. */
const FOND_VIBRATION = rgb('#000011');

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
  /** Le ciel derrière la vitre : l'étoile filante n'est dessinée que là (derrière le château, derrière le sapin). */
  private readonly ciel: Uint8Array;
  private readonly copie = new Uint8Array(W * H * 4);
  /** Le bois de la fenêtre, dessiné par le jeu : la couleur de chaque pixel, ou null sur le verre. */
  private readonly cadre: (Rgb | null)[];

  constructor(
    readonly decor: EcranAnime,
    readonly palette: readonly string[],
    readonly garcon: Calque,
    readonly reflets: readonly Calque[],
    readonly fenetres: FenetresDeLaVille,
  ) {
    this.copper = copperDeLaFenetre(palette);
    this.cadre = cadreDeLaFenetre().map((c) => (c ? rgb(c) : null));
    this.ciel = masqueDuCiel(decor.image);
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

  /**
   * `tDecor` : le temps des couleurs qui tournent dans la ville. L'écran titre arrête la séquence sur une image (t fixe),
   * mais la cascade coule et le sapin clignote toujours derrière le givre.
   */
  dessiner(t: number, d: Uint8ClampedArray | Uint8Array, tDecor = t): void {
    const poser: Poser = (x, y, c) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    };

    // 1. La ville, avec ses couleurs qui tournent et le haut du ciel par le copper.
    this.decor.rendre(tDecor, d, this.copper);
    // Les fenêtres de la ville s'allument une à une ; avant, une vitre éteinte.
    const { pixels, allumage } = this.fenetres;
    for (let k = 0; k < pixels.length; k++) if (allumage[k] > t) poser(pixels[k] % W, Math.floor(pixels[k] / W), this.eteinte);
    // Le bois de la fenêtre, par-dessus la vue : seuls les carreaux laissent voir la ville.
    for (let i = 0; i < W * H; i++) {
      const c = this.cadre[i];
      if (c) poser(i % W, (i - (i % W)) / W, c);
    }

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

    // 4. La grande étoile filante : elle traverse le ciel de droite à gauche, derrière le château et le sapin.
    const u = etoileFilante(t);
    if (u >= 0) {
      const [x0, y0] = ETOILE.depart;
      const [x1, y1] = ETOILE.arrivee;
      const longueur = Math.hypot(x1 - x0, y1 - y0);
      const ux = (x1 - x0) / longueur;
      const uy = (y1 - y0) / longueur;
      // La tête avance un peu au-delà de l'arrivée pendant que la traîne s'efface.
      const avance = u * (longueur + ETOILE.traine * 0.5);
      for (let k = ETOILE.traine; k >= 0; k--) {
        const d = avance - k;
        if (d < 0 || d > longueur) continue;
        const x = Math.round(x0 + ux * d);
        const y = Math.round(y0 + uy * d);
        const c = TRAINE[Math.min(TRAINE.length - 1, Math.floor((k / ETOILE.traine) * TRAINE.length))];
        // Une tête de trois pixels de large, une traîne qui s'amincit.
        const epaisseur = k < 4 ? 1 : k < ETOILE.traine * 0.35 ? 0.5 : 0;
        for (let j = -1; j <= 1; j++) {
          if (Math.abs(j) > epaisseur * 2) continue;
          const yy = y + j;
          if (yy >= 0 && yy < H && x >= 0 && x < W && this.ciel[yy * W + x]) poser(x, yy, c);
        }
        if (k < 3) for (const dx of [-1, 1]) if (this.ciel[y * W + x + dx]) poser(x + dx, y, TRAINE[0]);
      }
    }

    // 5. Les ondes de cloche : derrière la vitre, la ville ondule ligne par ligne. Les montants restent droits.
    const amplitude = ondes(t);
    if (amplitude > 0.05) {
      const ligne = new Uint8Array(W * 4);
      for (let y = 0; y < H; y++) {
        const decalage = Math.round(Math.sin(y * 0.09 + t * 5) * amplitude + Math.sin(y * 0.21 - t * 3) * amplitude * 0.4);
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

    // 11. À chaque coup de minuit, tout l'écran vibre.
    const { x: vx, y: vy } = vibration(t);
    if (vx || vy) {
      this.copie.set(d);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const sx = x - vx;
          const sy = y - vy;
          const o = (y * W + x) * 4;
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) {
            d[o] = FOND_VIBRATION[0];
            d[o + 1] = FOND_VIBRATION[1];
            d[o + 2] = FOND_VIBRATION[2];
          } else d.set(this.copie.subarray((sy * W + sx) * 4, (sy * W + sx) * 4 + 4), o);
        }
      }
    }
  }
}
