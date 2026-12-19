import { H, W } from '../config';
import { type Rgb, degrade } from '../gfx/copper';
import { rgb } from '../gfx/palette';
import {
  CADRE,
  ETOILES_FILANTES,
  type EtatDuGuru,
  type FondDuGuru,
  HAUT_DU_FOND,
  HAUT_DU_CIEL,
  cadreAllume,
  eclatDEtoile,
  etoileFilante,
  etoilesDuCiel,
  lumiere,
} from './guru';

/**
 * L'image de l'écran « Guru Meditation », sans Phaser. Du fond vers l'avant :
 * la nuit (un dégradé copper, noir en haut comme l'écran planté, bleu nuit en bas), les étoiles qui scintillent,
 * l'étoile filante ; le cadre noir et son trait rouge qui clignote ; le message en rouge, le récit en pâle ; la neige posée ;
 * les flocons.
 * Avec une image de fond (`fond`), elle remplace la nuit, les étoiles et l'étoile filante : le reste ne change pas.
 * Quand on repart, tout s'éteint par paliers.
 */

/** Le rouge du message de l'Amiga. */
export const ROUGE = rgb('#ee1100');
const NOIR: Rgb = [0, 0, 0];
const NEIGE = rgb('#eeeeff');
const NEIGE_LOIN = rgb('#8899cc');
/** Le récit, sous le cadre : pâle, comme le journal de la ville. */
const PALE = rgb('#9aa6d6');
/** Le ciel, ligne par ligne : noir sous le cadre, puis le bleu de la nuit qui monte du bas. */
const CIEL = degrade(['#000000', '#000000', '#04051a', '#0a0d2c', '#121844'], H);
/** Les étoiles, de la plus pâle à la plus vive. */
const ETOILES = ['#2a3050', '#445077', '#7788bb', '#aabbee', '#ddeeff', '#ffffff'].map(rgb);
/** La traîne de l'étoile filante, de la tête à la queue (comme celle de l'intro) : blanc, or pâle, bleu, violet. */
const TRAINE = ['#ffffff', '#fff6cc', '#ffe9a0', '#cce4ff', '#99bbee', '#7799dd', '#6655bb', '#443399'].map(rgb);

export class RenduDuGuru {
  private readonly etoiles = etoilesDuCiel();
  /** L'image derrière le récit, à la place de la nuit ; `null` : la nuit et ses étoiles. */
  fond: FondDuGuru | null = null;
  /** La neige qui tombe et tient sur les lettres. La plaine l'éteint : sur son image, elle gênait la lecture. */
  neige = true;

  dessiner(etat: EtatDuGuru, sortie: Uint8ClampedArray | Uint8Array): void {
    const t = etat.pas / 50;
    const poser = (x: number, y: number, c: Rgb) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };

    // 1. La nuit, ou l'image de fond sous le cadre (noir au-dessus, comme l'écran planté).
    const fond = this.fond;
    if (fond) {
      const lignes = Math.min(fond.hauteur, H - HAUT_DU_FOND);
      const largeur = Math.min(fond.largeur, W);
      const ox = Math.floor((W - fond.largeur) / 2);
      const dstX = Math.max(0, ox);
      const srcX = Math.max(0, -ox);
      const copie = Math.min(fond.largeur - srcX, W - dstX);
      sortie.fill(0);
      for (let y = 0; y < lignes; y++) {
        const de = (y * fond.largeur + srcX) * 4;
        const vers = ((HAUT_DU_FOND + y) * W + dstX) * 4;
        sortie.set(fond.pixels.subarray(de, de + copie * 4), vers);
      }
      for (let i = 3; i < W * H * 4; i += 4) sortie[i] = 255;
      if (largeur > 0) fond.vivre?.(etat.pas, sortie, HAUT_DU_FOND, lignes, ox);
    } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poser(x, y, CIEL[y]);

    // 2. Les étoiles fixes, qui scintillent.
    for (const e of fond ? [] : this.etoiles) {
      const eclat = eclatDEtoile(e, t);
      poser(e.x, e.y, ETOILES[Math.min(ETOILES.length - 1, Math.floor(eclat * ETOILES.length))]);
    }

    // 3. L'étoile filante : une tête de trois pixels, une traîne qui s'amincit et pâlit.
    const filante = fond ? null : etoileFilante(t);
    if (filante) {
      const { u, etoile } = filante;
      const longueur = Math.hypot(etoile.x1 - etoile.x0, etoile.y1 - etoile.y0);
      const ux = (etoile.x1 - etoile.x0) / longueur;
      const uy = (etoile.y1 - etoile.y0) / longueur;
      const traine = ETOILES_FILANTES.traine;
      // La tête va un peu au-delà de la fin du trajet pendant que la traîne s'efface.
      const avance = u * (longueur + traine * 0.5);
      for (let k = traine; k >= 0; k--) {
        const d = avance - k;
        if (d < 0 || d > longueur) continue;
        const x = Math.round(etoile.x0 + ux * d);
        const y = Math.round(etoile.y0 + uy * d);
        if (y < HAUT_DU_CIEL) continue;
        const c = TRAINE[Math.min(TRAINE.length - 1, Math.floor((k / traine) * TRAINE.length))];
        poser(x, y, c);
        if (k < 3) {
          poser(x - 1, y, TRAINE[0]);
          poser(x + 1, y, TRAINE[0]);
          poser(x, y - 1, TRAINE[1]);
          poser(x, y + 1, TRAINE[1]);
        } else if (k < traine * 0.35) poser(x, y + 1, c);
      }
    }

    // 4. Le cadre : noir dedans ; son trait rouge clignote.
    const { x: cx, y: cy, largeur, hauteur, trait } = CADRE;
    const allume = cadreAllume(etat.pas);
    for (let y = cy; y < cy + hauteur; y++) {
      for (let x = cx; x < cx + largeur; x++) {
        const bord = x < cx + trait || x >= cx + largeur - trait || y < cy + trait || y >= cy + hauteur - trait;
        poser(x, y, bord && allume ? ROUGE : NOIR);
      }
    }

    // 5. Le message, en rouge, et le récit, pâle ; puis la neige posée sur leurs lettres et au pied de l'écran.
    for (let i = 0; i < W * H; i++) {
      if (etat.lettres[i]) poser(i % W, Math.floor(i / W), etat.lettres[i] === 1 ? ROUGE : PALE);
      else if (this.neige && etat.neige.posee[i]) poser(i % W, Math.floor(i / W), NEIGE);
    }

    // 6. Les flocons qui tombent, devant tout : les proches blancs, les lointains plus pâles.
    for (const f of this.neige ? etat.neige.flocons : []) {
      const { x, y } = etat.neige.position(f);
      poser(x, y, etat.neige.proche(f) ? NEIGE : NEIGE_LOIN);
    }

    // 7. Quand on repart : tout s'éteint par paliers.
    const l = lumiere(etat);
    if (l < 1) for (let i = 0; i < W * H * 4; i += 4) for (let k = 0; k < 3; k++) sortie[i + k] = Math.round(sortie[i + k] * l);
  }
}
