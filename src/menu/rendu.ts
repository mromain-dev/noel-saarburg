import { H, W } from '../config';
import { generateur } from '../core/hasard';
import type { Rgb } from '../gfx/copper';
import { type EcranAnime, type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { CELL_W, GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { rgb } from '../gfx/palette';
import { adoucir } from '../ouverture/givre';
import type { RenduDeLaFenetre } from '../ouverture/rendu';
import { TEMPS } from '../ouverture/sequence';
import { clarte } from '../ouverture/cycles';
import { DUREES, MISE_EN_PAGE, type Option, largeurTexte, yDeLInvite, zonesDesOptions } from './menu';
import { CARREAUX, ZONE_LOGO, dansRect, densiteDeBuee, plusProcheRgb } from './places';

/**
 * L'image du nouvel écran titre, sans Phaser (les tests la dessinent aussi) :
 * la fenêtre peinte et ses cycles discrets, la neige derrière les carreaux,
 * le logo « THIS OLD DREAM » qui arrive lettre à lettre puis reçoit un reflet d'or,
 * et le menu dans la plaque bleu nuit de l'appui.
 *
 * Toutes les teintes (hors fondus au noir par la palette) viennent de la palette de l'écran et de celle du logo.
 * Aucune allocation pendant dessiner() ou pas().
 */

export interface EtatDuMenu {
  /** Temps passé sur l'écran titre, en secondes. */
  t: number;
  options: readonly Option[];
  selection: number;
  invite: string;
  pied: readonly string[];
  /** Temps écoulé depuis qu'on quitte l'écran, en secondes ; négatif tant qu'on y reste. */
  sortie: number;
  /** Vrai si l'écran sort directement du noir (on ne vient pas de la fenêtre de l'intro). */
  duNoir: boolean;
  /** Variante en colonne, pour comparer à l'œil (?colonne#titre). */
  colonne?: boolean;
}

export interface LettreDuMenu {
  readonly lettre: string;
  readonly x: number;
  readonly y: number;
  readonly image: ImageIndexee;
}

export interface LogoDuMenu {
  readonly largeur: number;
  readonly hauteur: number;
  readonly palette: readonly string[];
  readonly lettres: readonly LettreDuMenu[];
}

/** Période et durée du reflet d'or qui traverse le logo. */
const PERIODE_REFLET = 8;
const DUREE_REFLET = 1.1;

/** Nombre de flocons derrière les carreaux (trois plans de profondeur). */
const NB_FLOCONS = 84;

/** Calcule l'état du fondu par la palette (0 = noir, 1 = plein éclat) et si l'on montre encore la fenêtre de l'intro. */
export function etatDuFondu(e: EtatDuMenu): { surIntro: boolean; lumiere: number; tNouvelEcran: number } {
  if (!e.duNoir) {
    const finMaintien = DUREES.maintienIntro;
    const finFonduIntro = finMaintien + DUREES.fonduIntro;
    const finEntree = DUREES.transitionIntro;
    if (e.t < finMaintien) return { surIntro: true, lumiere: 1, tNouvelEcran: 0 };
    if (e.t < finFonduIntro) {
      const k = 1 - adoucir((e.t - finMaintien) / DUREES.fonduIntro);
      return { surIntro: true, lumiere: k, tNouvelEcran: 0 };
    }
    const tNouvelEcran = e.t - finFonduIntro;
    let lumiere = e.t < finEntree ? adoucir(tNouvelEcran / DUREES.entreeIntro) : 1;
    if (e.sortie >= DUREES.effacement) {
      const finSortie = Math.max(0.01, DUREES.sortie - DUREES.effacement);
      lumiere *= 1 - adoucir((e.sortie - DUREES.effacement) / finSortie);
    }
    return { surIntro: false, lumiere, tNouvelEcran };
  }

  let lumiere = e.t < DUREES.entree ? adoucir(e.t / DUREES.entree) : 1;
  if (e.sortie >= DUREES.effacement) {
    const finSortie = Math.max(0.01, DUREES.sortie - DUREES.effacement);
    lumiere *= 1 - adoucir((e.sortie - DUREES.effacement) / finSortie);
  }
  return { surIntro: false, lumiere, tNouvelEcran: e.t };
}

/**
 * Construit deux tables de décalage vers un or plus clair dans la palette du logo,
 * pour faire passer un reflet d'or sans ajouter une seule teinte.
 */
function tablesDeReflet(palette: readonly string[]): { reflet1: Uint8Array; reflet2: Uint8Array } {
  const teintes = palette.map(rgb);
  const n = teintes.length;
  const reflet1 = new Uint8Array(n);
  const reflet2 = new Uint8Array(n);
  const estOr = (r: number, g: number, b: number) => r > 120 && g > 55 && r > b + 40;
  // Trie les registres d'or du plus sombre au plus clair.
  const ors: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = teintes[i];
    if (estOr(c[0], c[1], c[2])) ors.push(i);
  }
  ors.sort((a, b) => clarte(teintes[a][0], teintes[a][1], teintes[a][2]) - clarte(teintes[b][0], teintes[b][1], teintes[b][2]));
  for (let i = 0; i < n; i++) {
    reflet1[i] = i;
    reflet2[i] = i;
  }
  for (let k = 0; k < ors.length; k++) {
    const reg = ors[k];
    reflet1[reg] = ors[Math.min(ors.length - 1, k + Math.max(1, Math.floor(ors.length / 5)))];
    reflet2[reg] = ors[Math.min(ors.length - 1, k + Math.max(2, Math.floor(ors.length / 3)))];
  }
  return { reflet1, reflet2 };
}

export class RenduDuMenu {
  private readonly logoTeintes: Rgb[];
  private readonly reflet1: Uint8Array;
  private readonly reflet2: Uint8Array;

  // Teintes du menu et de la neige, toutes prises dans la palette de l'écran.
  private readonly neigeClair: Rgb;
  private readonly neigePale: Rgb;
  private readonly texte: Rgb;
  private readonly texteDoux: Rgb;
  private readonly orVif: Rgb;
  private readonly orDoux: Rgb;
  private readonly coeurSelection: readonly Rgb[];
  private readonly bordSelection: readonly Rgb[];
  private readonly fondPlaque: Rgb;
  private readonly bordColonne: Rgb;
  private readonly inviteVif: Rgb;
  private readonly invitePale: Rgb;
  private readonly piedCouleur: Rgb;

  // Neige déterministe derrière les trois carreaux (tableaux typés, aucune allocation).
  private readonly floconX = new Float32Array(NB_FLOCONS);
  private readonly floconY = new Float32Array(NB_FLOCONS);
  private readonly floconVitesse = new Float32Array(NB_FLOCONS);
  private readonly floconPhase = new Float32Array(NB_FLOCONS);
  private readonly floconPlan = new Uint8Array(NB_FLOCONS);
  private readonly floconBuee = new Float32Array(NB_FLOCONS);
  private tNeige = 0;

  constructor(
    readonly ecran: EcranAnime,
    readonly logo: LogoDuMenu,
    readonly fenetre?: RenduDeLaFenetre,
  ) {
    const p = ecran.image.palette;
    this.logoTeintes = logo.palette.map(rgb);
    const tables = tablesDeReflet(logo.palette);
    this.reflet1 = tables.reflet1;
    this.reflet2 = tables.reflet2;

    this.neigeClair = plusProcheRgb(p, '#eeeeff');
    this.neigePale = plusProcheRgb(p, '#bbccff');
    this.texte = plusProcheRgb(p, '#eeeeff');
    this.texteDoux = plusProcheRgb(p, '#9db0e3');
    this.orVif = plusProcheRgb(p, '#fccc36');
    this.orDoux = plusProcheRgb(p, '#e29e19');
    this.coeurSelection = [plusProcheRgb(p, '#490900'), plusProcheRgb(p, '#7c1f00'), plusProcheRgb(p, '#884300')];
    this.bordSelection = [plusProcheRgb(p, '#e29e19'), plusProcheRgb(p, '#fec71b')];
    this.fondPlaque = plusProcheRgb(p, '#0b053a');
    this.bordColonne = plusProcheRgb(p, '#21164d');
    this.inviteVif = plusProcheRgb(p, '#bbccff');
    this.invitePale = plusProcheRgb(p, '#6677bb');
    this.piedCouleur = plusProcheRgb(p, '#e29e19');

    const hasard = generateur(25121986);
    const xMin = CARREAUX[0].x;
    const xMax = CARREAUX[CARREAUX.length - 1].x + CARREAUX[CARREAUX.length - 1].w;
    const yMin = CARREAUX[0].y;
    const yMax = CARREAUX[0].y + CARREAUX[0].h;
    for (let i = 0; i < NB_FLOCONS; i++) {
      const plan = i < 42 ? 0 : i < 70 ? 1 : 2;
      this.floconPlan[i] = plan;
      this.floconX[i] = xMin + hasard() * (xMax - xMin);
      this.floconY[i] = yMin + hasard() * (yMax - yMin);
      this.floconVitesse[i] = plan === 0 ? 7 + hasard() * 4 : plan === 1 ? 13 + hasard() * 5 : 21 + hasard() * 6;
      this.floconPhase[i] = hasard() * Math.PI * 2;
      this.floconBuee[i] = hasard();
    }
  }

  /** Avance d'un pas fixe (1/50 s) : la neige tombe doucement derrière la vitre. */
  pas(): void {
    this.fenetre?.pas();
    const dt = 1 / 50;
    this.tNeige += dt;
    const xMin = CARREAUX[0].x;
    const xMax = CARREAUX[CARREAUX.length - 1].x + CARREAUX[CARREAUX.length - 1].w;
    const yMin = CARREAUX[0].y;
    const yMax = CARREAUX[0].y + CARREAUX[0].h;
    const ventBase = Math.sin(this.tNeige * 0.4) * 5 + Math.sin(this.tNeige * 0.17) * 3;
    for (let i = 0; i < NB_FLOCONS; i++) {
      const plan = this.floconPlan[i];
      const poids = plan === 0 ? 0.4 : plan === 1 ? 0.75 : 1.1;
      const balancement = Math.sin(this.tNeige * (1.2 + plan * 0.4) + this.floconPhase[i]) * (3 + plan * 2);
      let x = this.floconX[i] + (ventBase * poids + balancement) * dt;
      let y = this.floconY[i] + this.floconVitesse[i] * dt;
      if (y >= yMax) y -= yMax - yMin;
      if (x < xMin) x += xMax - xMin;
      else if (x >= xMax) x -= xMax - xMin;
      this.floconX[i] = x;
      this.floconY[i] = y;
    }
  }

  dessiner(e: EtatDuMenu, d: Uint8ClampedArray | Uint8Array): void {
    const { surIntro, lumiere, tNouvelEcran } = etatDuFondu(e);

    // Fin de l'intro : la fenêtre givrée garde le titre 0,5 s puis glisse vers le noir (0,5 s).
    if (surIntro && this.fenetre) {
      this.fenetre.dessiner(TEMPS.ecranTitre, d, TEMPS.ecranTitre + e.t);
      if (lumiere < 1) appliquerLumiere(d, lumiere);
      return;
    }

    // 1. Le décor peint de la chambre et de la ville, avec ses cycles de couleurs.
    this.ecran.rendre(tNouvelEcran, d);

    // 2. La neige derrière la vitre, seulement dans les carreaux, plus rare dans la buée des coins.
    this.dessinerNeige(d);

    // 3. Le logo « THIS OLD DREAM » : arrivée lettre à lettre, puis reflet d'or toutes les ~8 s.
    this.dessinerLogo(tNouvelEcran, d);

    // 4. Le pied (« INFINITE MEGA STARS » ou les deux lignes de l'iPhone), en petit sous le logo.
    const menuVisible = e.sortie < 0 || e.sortie < DUREES.effacement * 0.55;
    const menuAttenue = e.sortie >= DUREES.effacement * 0.25 && e.sortie < DUREES.effacement * 0.55;
    if (tNouvelEcran > 0.35 && menuVisible) {
      const cPied = menuAttenue ? this.texteDoux : this.piedCouleur;
      for (let i = 0; i < e.pied.length; i++) {
        const ligne = e.pied[i];
        const x = Math.round((W - largeurTexte(ligne)) / 2);
        const y = MISE_EN_PAGE.pied + i * MISE_EN_PAGE.pasDuPied;
        ecrireTexte(d, ligne, x, y, cPied, this.fondPlaque);
      }
    }

    // 5. Le menu dans la plaque bleu nuit (ou en colonne si demandé), et l'invite.
    if (menuVisible) {
      this.dessinerMenu(e, tNouvelEcran, menuAttenue, d);
    }

    // 6. Fondu par la palette (entrée depuis le noir, ou sortie vers le noir).
    if (lumiere < 1) appliquerLumiere(d, lumiere);
  }

  private dessinerNeige(d: Uint8ClampedArray | Uint8Array): void {
    for (let i = 0; i < NB_FLOCONS; i++) {
      const x = Math.floor(this.floconX[i]);
      const y = Math.floor(this.floconY[i]);
      let dansCarreau = false;
      for (let c = 0; c < CARREAUX.length; c++) {
        if (dansRect(CARREAUX[c], x, y)) {
          dansCarreau = true;
          break;
        }
      }
      if (!dansCarreau) continue;
      if (densiteDeBuee(x, y) > this.floconBuee[i]) continue;
      const plan = this.floconPlan[i];
      const couleur = plan === 0 ? this.neigePale : this.neigeClair;
      poserPixel(d, x, y, couleur);
      if (plan === 2) {
        if (x + 1 < W) poserPixel(d, x + 1, y, couleur);
        if (y + 1 < H) poserPixel(d, x, y + 1, this.neigePale);
      }
    }
  }

  private dessinerLogo(t: number, d: Uint8ClampedArray | Uint8Array): void {
    const x0 = ZONE_LOGO.x;
    const y0 = ZONE_LOGO.y;
    const lettres = this.logo.lettres;
    const finArrivee = 0.08 + lettres.length * 0.06 + 0.18;

    // Position du reflet d'or qui traverse le logo toutes les 8 s (en pixels X du logo, ou -999 hors reflet).
    let refletX = -999;
    if (t > finArrivee + 1) {
      const dansCycle = (t - finArrivee - 1) % PERIODE_REFLET;
      if (dansCycle < DUREE_REFLET) {
        refletX = -24 + (dansCycle / DUREE_REFLET) * (this.logo.largeur + 64);
      }
    }

    for (let li = 0; li < lettres.length; li++) {
      const depart = 0.08 + li * 0.06;
      if (t < depart) continue;
      const l = lettres[li];
      const u = adoucir((t - depart) / 0.18);
      const decalageY = Math.round((1 - u) * -6);
      const { largeur, hauteur, registres } = l.image;
      const lx = x0 + l.x;
      const ly = y0 + l.y + decalageY;
      for (let py = 0; py < hauteur; py++) {
        const dy = ly + py;
        if (dy < 0 || dy >= H) continue;
        const rowSrc = py * largeur;
        const rowDst = dy * W;
        for (let px = 0; px < largeur; px++) {
          let reg = registres[rowSrc + px];
          if (reg === TRANSPARENT) continue;
          const dx = lx + px;
          if (dx < 0 || dx >= W) continue;
          if (refletX > -900) {
            const dist = Math.abs(l.x + px + (l.y + py) * 0.45 - refletX);
            if (dist < 5) reg = this.reflet2[reg];
            else if (dist < 11) reg = this.reflet1[reg];
          }
          const c = this.logoTeintes[reg];
          const o = (rowDst + dx) * 4;
          d[o] = c[0];
          d[o + 1] = c[1];
          d[o + 2] = c[2];
          d[o + 3] = 255;
        }
      }
    }
  }

  private dessinerMenu(e: EtatDuMenu, t: number, attenue: boolean, d: Uint8ClampedArray | Uint8Array): void {
    const colonne = e.colonne === true;
    const zones = zonesDesOptions(e.options, colonne);
    // Respiration douce du choix en cours (trois paliers dans la palette de l'écran, sans clignoter).
    const souffle = 0.5 + 0.5 * Math.sin(t * 2.6);
    const rangCoeur = attenue ? 0 : souffle < 0.33 ? 0 : souffle < 0.72 ? 1 : 2;
    const rangBord = attenue ? 0 : souffle < 0.5 ? 0 : 1;
    const cCoeur = this.coeurSelection[rangCoeur];
    const cBord = this.bordSelection[rangBord];
    const cOr = attenue ? this.orDoux : this.orVif;
    const cTexte = attenue ? this.texteDoux : this.texte;

    for (let i = 0; i < e.options.length; i++) {
      const z = zones[i];
      const o = e.options[i];
      const selectionne = i === e.selection;
      if (selectionne) {
        // Cartouche allumé comme un bouton enfoncé de la ville : bordure d'or, cœur chaud qui respire.
        remplirRect(d, z.x, z.y, z.w, z.h, cCoeur);
        cadreRect(d, z.x, z.y, z.w, z.h, cBord);
      } else {
        if (colonne) remplirRect(d, z.x, z.y, z.w, z.h, this.fondPlaque);
        cadreRect(d, z.x, z.y, z.w, z.h, this.bordColonne);
      }
      const tx = Math.round(z.x + (z.w - largeurTexte(o.texte)) / 2);
      const ty = z.y + 2;
      ecrireTexte(d, o.texte, tx, ty, selectionne ? cOr : cTexte);
    }

    // L'invite : pâlit une demi-seconde sur deux, sans disparaître.
    const cInvite = attenue ? this.invitePale : Math.floor(t * 2) % 2 ? this.invitePale : this.inviteVif;
    const yInv = yDeLInvite(e.options, colonne);
    const xInv = Math.round((W - largeurTexte(e.invite)) / 2);
    // Hors de la plaque (quatre choix sur deux rangées), un fin contour sombre garde l'invite nette sur le bois.
    const contour = yInv < 221 || yInv > 246 ? this.fondPlaque : undefined;
    ecrireTexte(d, e.invite, xInv, yInv, cInvite, contour);
  }
}

function poserPixel(d: Uint8ClampedArray | Uint8Array, x: number, y: number, c: Rgb): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const o = (y * W + x) * 4;
  d[o] = c[0];
  d[o + 1] = c[1];
  d[o + 2] = c[2];
  d[o + 3] = 255;
}

function remplirRect(d: Uint8ClampedArray | Uint8Array, x0: number, y0: number, w: number, h: number, c: Rgb): void {
  const x1 = Math.min(W, x0 + w);
  const y1 = Math.min(H, y0 + h);
  for (let y = Math.max(0, y0); y < y1; y++) {
    for (let x = Math.max(0, x0); x < x1; x++) {
      const o = (y * W + x) * 4;
      d[o] = c[0];
      d[o + 1] = c[1];
      d[o + 2] = c[2];
      d[o + 3] = 255;
    }
  }
}

function cadreRect(d: Uint8ClampedArray | Uint8Array, x0: number, y0: number, w: number, h: number, c: Rgb): void {
  for (let x = x0; x < x0 + w; x++) {
    poserPixel(d, x, y0, c);
    poserPixel(d, x, y0 + h - 1, c);
  }
  for (let y = y0; y < y0 + h; y++) {
    poserPixel(d, x0, y, c);
    poserPixel(d, x0 + w - 1, y, c);
  }
}

function ecrireTexte(d: Uint8ClampedArray | Uint8Array, texte: string, x0: number, y0: number, couleur: Rgb, contour?: Rgb): void {
  if (contour) {
    for (let k = 0; k < texte.length; k++) {
      const pts = glyphPixels(texte[k]);
      for (let i = 0; i < pts.length; i++) {
        const px = x0 + k * CELL_W + pts[i][0];
        const py = y0 + pts[i][1] - GLYPH_TOP;
        poserPixel(d, px - 1, py, contour);
        poserPixel(d, px + 1, py, contour);
        poserPixel(d, px, py - 1, contour);
        poserPixel(d, px, py + 1, contour);
      }
    }
  }
  for (let k = 0; k < texte.length; k++) {
    const pts = glyphPixels(texte[k]);
    for (let i = 0; i < pts.length; i++) {
      const px = x0 + k * CELL_W + pts[i][0];
      const py = y0 + pts[i][1] - GLYPH_TOP;
      poserPixel(d, px, py, couleur);
    }
  }
}

/** Applique un fondu par la palette (toutes les teintes glissent ensemble vers le noir). */
function appliquerLumiere(d: Uint8ClampedArray | Uint8Array, lumiere: number): void {
  const f = Math.max(0, Math.min(256, Math.round(lumiere * 256)));
  if (f === 0) {
    for (let o = 0; o < d.length; o += 4) {
      d[o] = 0;
      d[o + 1] = 0;
      d[o + 2] = 0;
      d[o + 3] = 255;
    }
    return;
  }
  for (let o = 0; o < d.length; o += 4) {
    d[o] = (d[o] * f) >> 8;
    d[o + 1] = (d[o + 1] * f) >> 8;
    d[o + 2] = (d[o + 2] * f) >> 8;
  }
}
