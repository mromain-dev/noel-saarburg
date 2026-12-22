import { bayer, rgb } from '../gfx/palette';
import { generateur } from '../core/hasard';
import { type Carreau, CARREAU_CENTRAL } from './carreaux';
import { RAMPE_DU_GIVRE, hauteursDuGivre, rangDuGivre } from './cristaux';
import { enUnMot } from './givreDuCarreau';
import { type TraitDuDoigt, traitsDuTitre } from './titre';

/**
 * Le doigt qui écrit le titre dans le givre du grand carreau. Le givre est une matière : une carte de hauteurs (cristaux.ts).
 * Le doigt la creuse jusqu'au verre et la pousse sur les bords, en bourrelets que la lumière accroche. Ce qu'il arrache part en
 * grains : ils sautent devant lui, tombent, et s'entassent sur le bois. Des miettes se décrochent des bourrelets ; quelques gouttes
 * d'eau coulent sous les lettres et tracent un filet clair ; des cristaux scintillent.
 * Tout avance par pas de 1/50 de seconde avec le hasard à graine : la même seconde donne toujours la même image.
 */

const PAS = 1 / 50;
/** Le rayon du doigt, et la largeur du bourrelet autour, en pixels. */
const DOIGT = 2.7;
const BOURRELET = 2.6;
/** Le petit tas laissé au bout d'un trait, quand le doigt se lève. */
const TAS_DU_DOIGT = 4;
/** Des réserves fixes : rien ne s'alloue pendant que le titre s'écrit. */
const GRAINS = 420;
const GOUTTES = 9;

/** Pesanteur (pixels par seconde au carré) et part de la vitesse gardée à chaque pas : la neige est légère, l'air la freine. */
const PESANTEUR = 150;
const AIR = 0.965;
/** La hauteur des tas de neige sur le bois, au plus. */
const TAS_MAX = 7;

const TEINTES = Int32Array.from(RAMPE_DU_GIVRE, (c) => enUnMot(c));
const ECLAT = TEINTES.length - 1;
/** L'ombre d'un grain sur le givre, sans laquelle on ne verrait pas du blanc tomber sur du blanc. */
const OMBRE = TEINTES[1];
/** Quelques grains passent devant une fenêtre allumée et prennent sa lumière. */
const DORES = ['#ffeeaa', '#ffcc66'].map((c) => enUnMot(rgb(c)));
const EAU = enUnMot(rgb('#99ddff'));

export class Gravure {
  readonly carreau: Carreau = CARREAU_CENTRAL;
  private readonly traits: readonly TraitDuDoigt[] = traitsDuTitre();
  private readonly depart = Math.floor(this.traits[0].debut / PAS) * PAS;
  private readonly neuf: Float32Array;
  private readonly h: Float32Array;
  /** 1 : le doigt est passé, on voit la nuit ; 2 : un filet d'eau ; 0 : le givre. */
  private readonly verre: Uint8Array;
  private readonly teinte: Int32Array;
  /** La neige tombée sur le bois, colonne par colonne. */
  private readonly tas: Float32Array;
  private readonly gx = new Float32Array(GRAINS);
  private readonly gy = new Float32Array(GRAINS);
  private readonly gu = new Float32Array(GRAINS);
  private readonly gv = new Float32Array(GRAINS);
  /** Ce qu'il reste à vivre à un grain, en secondes (0 : la place est libre), sa taille (0 : poudre, 1 : grain, 2 : miette, 3 : motte), sa teinte. */
  private readonly vie = new Float32Array(GRAINS);
  private readonly taille = new Uint8Array(GRAINS);
  private readonly couleur = new Int32Array(GRAINS);
  private readonly gouttes = Array.from({ length: GOUTTES }, () => ({ x: 0, y: 0, bas: 0, depart: 0, vitesse: 0 }));
  private prochain = 0;
  private alea = generateur(1986);
  /** Où en est le doigt : le trait en cours, et ses points déjà faits. */
  private trait = 0;
  private fait = 0;
  private pasFaits = 0;

  constructor() {
    const c = this.carreau;
    this.neuf = hauteursDuGivre(c);
    this.h = new Float32Array(this.neuf.length);
    this.verre = new Uint8Array(this.neuf.length);
    this.teinte = new Int32Array(this.neuf.length);
    this.tas = new Float32Array(c.w);
    this.recommencer();
  }

  /** Le givre intact, avant le premier trait. */
  private recommencer(): void {
    this.h.set(this.neuf);
    this.verre.fill(0);
    this.tas.fill(0);
    this.vie.fill(0);
    this.alea = generateur(1986);
    this.trait = this.fait = this.pasFaits = this.prochain = 0;
    this.teindre(0, 0, this.carreau.w - 1, this.carreau.h - 1);
    // Les gouttes partent du bas de quelques lettres, une fois le mot écrit, et s'arrêtent avant le mot suivant.
    const bas = this.traits.filter((t) => t.points[t.points.length - 1][1] - t.points[0][1] > 15);
    this.gouttes.forEach((g, i) => {
      const t = bas[Math.floor(((i + 0.3 + 0.5 * this.alea()) / GOUTTES) * bas.length)];
      const [x, y] = t.points[t.points.length - 1];
      g.x = Math.round(x - this.carreau.x);
      g.y = Math.round(y - this.carreau.y + 1);
      g.bas = g.y + 7 + Math.floor(this.alea() * (t.lettre < 7 ? 6 : 34));
      g.depart = t.fin + 0.5 + this.alea() * 0.9;
      g.vitesse = 5 + this.alea() * 9;
    });
  }

  /** Avance (ou recommence) jusqu'au temps `t` de la séquence. Si l'image a sauté, tout ce qui manque se rejoue d'un coup. */
  aLInstant(t: number): void {
    const cible = Math.max(0, Math.round((t - this.depart) / PAS));
    if (cible < this.pasFaits) this.recommencer();
    while (this.pasFaits < cible) this.pas(this.depart + ++this.pasFaits * PAS);
  }

  private pas(t: number): void {
    this.ecrire(t);
    this.tomber();
    this.couler(t);
  }

  // ——— Le doigt ———

  private ecrire(t: number): void {
    const { traits } = this;
    while (this.trait < traits.length && t >= traits[this.trait].debut) {
      const trait = traits[this.trait];
      const n = trait.points.length;
      const jusqua = Math.min(n, Math.ceil(((t - trait.debut) / (trait.fin - trait.debut)) * n));
      for (; this.fait < jusqua; this.fait++) {
        const [x, y] = trait.points[this.fait];
        const [xa, ya] = trait.points[Math.max(0, this.fait - 3)];
        const l = Math.hypot(x - xa, y - ya) || 1;
        this.creuser(x - this.carreau.x, y - this.carreau.y, (x - xa) / l, (y - ya) / l);
      }
      if (jusqua < n) return;
      this.finirLeTrait(trait);
      this.trait++;
      this.fait = 0;
    }
  }

  /** Le doigt appuyé en (x, y), qui va vers (ux, uy) : il ôte le givre sous lui, en pousse une part sur les bords, et le reste saute. */
  private creuser(x: number, y: number, ux: number, uy: number): void {
    const { w, h: haut } = this.carreau;
    const { h, verre } = this;
    const R = DOIGT + BOURRELET;
    const [x0, y0] = [Math.max(0, Math.floor(x - R)), Math.max(0, Math.floor(y - R))];
    const [x1, y1] = [Math.min(w - 1, Math.ceil(x + R)), Math.min(haut - 1, Math.ceil(y + R))];
    let ote = 0;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const k = j * w + i;
        // Le bord du doigt n'est pas un trait de compas : le givre s'y casse un peu au hasard.
        const d = Math.hypot(i - x, j - y) + (this.neuf[k] - 0.5) * 1.1;
        if (d < DOIGT) {
          if (verre[k] !== 1) ote += h[k];
          verre[k] = 1;
          h[k] = 0;
        } else if (d < R && verre[k] === 0) {
          const creux = (d - DOIGT) / BOURRELET;
          const pousse = 1.05 + 0.5 * (1 - creux) * (0.5 + this.neuf[(k * 7) % h.length]);
          if (pousse * (1 - creux * 0.55) > h[k]) h[k] = pousse * (1 - creux * 0.55);
        }
      }
    this.teindre(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    // Ce qui saute : plus le doigt ôte de givre, plus il en part. Devant lui et de côté, un peu vers le haut.
    for (let n = ote * 0.22 + this.alea() * 0.9; n >= 1; n--) {
      const cote = this.alea() < 0.5 ? -1 : 1;
      const force = 14 + 46 * this.alea() * this.alea();
      const ecart = this.alea();
      this.lacher(
        x + (ux * 0.6 - uy * cote * ecart) * DOIGT,
        y + (uy * 0.6 + ux * cote * ecart) * DOIGT,
        (ux * (0.7 - 0.4 * ecart) - uy * cote * ecart) * force + (this.alea() - 0.5) * 14,
        (uy * (0.7 - 0.4 * ecart) + ux * cote * ecart) * force - 26 * this.alea(),
        this.alea(),
      );
    }
  }

  /** Le doigt se lève : la neige qu'il poussait devant lui reste là, en petit tas, et une motte ou deux s'en détachent. */
  private finirLeTrait(trait: TraitDuDoigt): void {
    const { points } = trait;
    const [x1, y1] = points[points.length - 1];
    const [xa, ya] = points[Math.max(0, points.length - 5)];
    const l = Math.hypot(x1 - xa, y1 - ya) || 1;
    const [ux, uy] = [(x1 - xa) / l, (y1 - ya) / l];
    const { w, h: haut } = this.carreau;
    const [x, y] = [x1 - this.carreau.x + ux * (DOIGT + 1.6), y1 - this.carreau.y + uy * (DOIGT + 1.6)];
    const [x0, y0] = [Math.floor(x - TAS_DU_DOIGT), Math.floor(y - TAS_DU_DOIGT)];
    for (let j = Math.max(0, y0); j <= Math.min(haut - 1, y + TAS_DU_DOIGT); j++)
      for (let i = Math.max(0, x0); i <= Math.min(w - 1, x + TAS_DU_DOIGT); i++) {
        const k = j * w + i;
        const d = (Math.hypot(i - x, j - y) + (this.neuf[k] - 0.5) * 1.4) / TAS_DU_DOIGT;
        if (d < 1 && this.verre[k] === 0) this.h[k] = Math.max(this.h[k], 0.7 + 0.95 * Math.sqrt(1 - Math.max(0, d) ** 2));
      }
    this.teindre(x0 - 1, y0 - 1, Math.ceil(x + TAS_DU_DOIGT) + 1, Math.ceil(y + TAS_DU_DOIGT) + 1);
    for (let n = 0; n < 2; n++) this.lacher(x + (this.alea() - 0.5) * 4, y + 1, ux * 16 + (this.alea() - 0.5) * 20, uy * 10 - 8, 0.99);
  }

  // ——— Les grains ———

  private lacher(x: number, y: number, u: number, v: number, sort: number): void {
    const n = this.prochain;
    this.prochain = (n + 1) % GRAINS;
    this.gx[n] = x;
    this.gy[n] = y;
    this.gu[n] = u;
    this.gv[n] = v;
    this.taille[n] = sort < 0.45 ? 0 : sort < 0.84 ? 1 : sort < 0.97 ? 2 : 3;
    this.vie[n] = sort < 0.45 ? 0.35 + this.alea() * 0.6 : 12;
    this.couleur[n] = this.alea() < 0.07 ? DORES[n % DORES.length] : TEINTES[ECLAT - Math.floor(this.alea() * 3)];
  }

  private tomber(): void {
    const { gx, gy, gu, gv, vie, taille, tas } = this;
    const { w, h: haut } = this.carreau;
    for (let n = 0; n < GRAINS; n++) {
      if (vie[n] <= 0) continue;
      vie[n] -= PAS;
      // La poudre flotte ; les grains tombent ; les miettes tombent vite.
      const poids = taille[n] === 0 ? 0.3 : taille[n] === 1 ? 0.8 : 1.15;
      gu[n] = gu[n] * AIR + Math.sin((this.pasFaits + n * 37) * 0.09) * 0.7;
      gv[n] = (gv[n] + PESANTEUR * poids * PAS) * AIR;
      gx[n] += gu[n] * PAS;
      gy[n] += gv[n] * PAS;
      if (gx[n] < 0 || gx[n] > w - 1) gu[n] = -gu[n] * 0.3;
      gx[n] = Math.min(w - 1, Math.max(0, gx[n]));
      if (gy[n] >= haut - tas[Math.floor(gx[n])] - 0.5) this.tasser(Math.floor(gx[n]), n);
    }
    // De temps en temps, une miette se décroche du bourrelet, sous un trait, et tombe à son tour.
    if (this.trait > 0 && this.alea() < 0.16) {
      const passes = this.traits[Math.floor(this.alea() * this.trait)].points;
      const [px, py] = passes[Math.floor(this.alea() * passes.length)];
      const i = Math.round(px - this.carreau.x);
      const j = Math.round(py - this.carreau.y + DOIGT + 1);
      const k = j * w + i;
      if (j < haut - 1 && this.verre[k] === 0 && this.h[k] > 1) {
        this.h[k] = this.h[k + 1] = 0.55;
        this.teindre(i - 1, j - 1, i + 2, j + 1);
        this.lacher(i, j + 1, 0, 4, 0.9);
      }
    }
  }

  /** Un grain touche le bois : il roule vers la colonne la plus basse à côté, et le tas monte. */
  private tasser(x: number, n: number): void {
    const { tas } = this;
    this.vie[n] = 0;
    for (let k = 0; k < 6; k++) {
      const gauche = x > 0 ? tas[x - 1] : Infinity;
      const droite = x < tas.length - 1 ? tas[x + 1] : Infinity;
      if (Math.min(gauche, droite) >= tas[x] - 0.6) break;
      x += gauche < droite ? -1 : 1;
    }
    tas[x] = Math.min(TAS_MAX, tas[x] + [0, 0.45, 1, 1.8][this.taille[n]]);
  }

  // ——— L'eau ———

  private couler(t: number): void {
    const { w } = this.carreau;
    for (const g of this.gouttes) {
      if (t < g.depart || g.y >= g.bas) continue;
      // Une goutte sur une vitre : elle colle, puis file d'un coup.
      const file = Math.sin(t * 3.1 + g.x) > 0.2 ? 2.4 : 0.35;
      const avant = Math.floor(g.y);
      g.y = Math.min(g.bas, g.y + g.vitesse * file * PAS);
      for (let j = avant; j < Math.floor(g.y); j++) {
        const k = j * w + g.x;
        if (this.verre[k] !== 0) continue;
        this.verre[k] = 2;
        this.h[k] = 0;
        this.teindre(g.x - 1, j - 1, g.x + 1, j + 1);
      }
    }
  }

  // ——— L'image ———

  /** Refait les teintes du givre dans un rectangle du carreau : seulement là où il a changé. */
  private teindre(x0: number, y0: number, x1: number, y1: number): void {
    const { x: ox, y: oy, w, h: haut } = this.carreau;
    for (let y = Math.max(0, y0); y <= Math.min(haut - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
        const k = y * w + x;
        if (this.verre[k] === 0) {
          this.teinte[k] = TEINTES[rangDuGivre(this.h, w, haut, x, y, ox, oy)];
          continue;
        }
        // Le verre dégagé : la nuit, et l'ombre du bourrelet d'en haut à gauche, qui dit la profondeur du trait.
        const ombre = this.verre[k] === 1 && ((x > 0 && this.verre[k - 1] === 0) || (y > 0 && this.verre[k - w] === 0));
        this.teinte[k] = ombre ? -1 : 0;
      }
  }

  /**
   * Pose le givre gravé dans l'image `s32`, large de `largeur` pixels. `libres` : les pixels (1) que le givre épargne (l'empreinte).
   * `recouvre` : la part (0 à 1) des lettres que le givre a reprise, à la toute fin.
   */
  poser(s32: Int32Array, largeur: number, t: number, libres: Uint8Array | null, recouvre: number): void {
    const { x: ox, y: oy, w, h: haut } = this.carreau;
    const { teinte, verre } = this;
    for (let y = 0; y < haut; y++) {
      let o = (oy + y) * largeur + ox;
      for (let k = y * w; k < (y + 1) * w; k++, o++) {
        if (libres !== null && libres[o] !== 0) continue;
        if (verre[k] === 0) s32[o] = teinte[k];
        else if (recouvre > 0 && bayer(ox + k - y * w, oy + y) < recouvre) s32[o] = TEINTES[7];
        else s32[o] = teinte[k] === -1 ? NUIT : assombrir(s32[o]);
      }
    }
    if (recouvre > 0) return;
    const poser = (x: number, y: number, c: number) => {
      if (x >= 0 && x < w && y >= 0 && y < haut) s32[(oy + y) * largeur + ox + x] = c;
    };
    this.poserLesGouttes(poser, t);
    this.poserLesEclats(poser, t);
    this.poserLesGrains(poser);
  }

  private poserLesGouttes(poser: (x: number, y: number, c: number) => void, t: number): void {
    for (const g of this.gouttes) {
      if (t < g.depart) continue;
      const y = Math.floor(g.y);
      poser(g.x, y, EAU);
      poser(g.x, y - 1, TEINTES[ECLAT]);
      poser(g.x, y + 1, TEINTES[0]);
    }
  }

  /** Les cristaux qui scintillent : une petite croix qui s'ouvre et se referme ; puis un reflet qui balaie le titre fini. */
  private poserLesEclats(poser: (x: number, y: number, c: number) => void, t: number): void {
    const { w, h: haut } = this.carreau;
    const blanc = TEINTES[ECLAT];
    const tour = Math.floor(t / 0.36);
    for (let n = 0; n < 5; n++) {
      const g = generateur(tour * 5 + n + 77);
      const x = 3 + Math.floor(g() * (w - 6));
      const y = 3 + Math.floor(g() * (haut - 6));
      if (this.h[y * w + x] < 0.8) continue;
      const u = Math.sin(((t / 0.36) % 1) * Math.PI);
      poser(x, y, blanc);
      const bras = Math.round(u * 2.4);
      for (let k = 1; k <= bras; k++) {
        const c = k < 2 ? blanc : TEINTES[ECLAT - 2];
        poser(x - k, y, c);
        poser(x + k, y, c);
        poser(x, y - k, c);
        poser(x, y + k, c);
      }
    }
    const fin = this.traits[this.traits.length - 1].fin;
    const reflet = ((t - fin - 0.1) / 1.1) * (w + 150) - 20;
    if (reflet < -20 || reflet > w + 130) return;
    for (let y = 8; y < 150; y++)
      for (let e = 0; e < 9; e++) {
        const x = Math.round(reflet - y * 0.6) + e;
        if (x >= 0 && x < w && this.h[y * w + x] > 1) poser(x, y, blanc);
      }
  }

  private poserLesGrains(poser: (x: number, y: number, c: number) => void): void {
    const { gx, gy, vie, taille, couleur, tas } = this;
    const { h: haut } = this.carreau;
    for (let x = 0; x < tas.length; x++) {
      const n = Math.round(tas[x]);
      for (let k = 0; k < n; k++) poser(x, haut - 1 - k, TEINTES[k === n - 1 ? ECLAT - 1 : ECLAT - 3 - ((x + k) % 3 === 0 ? 1 : 0)]);
    }
    // Les ombres d'abord, puis les grains : une ombre ne passe jamais sur un autre grain.
    for (let n = 0; n < GRAINS; n++) {
      if (vie[n] <= 0 || taille[n] === 0) continue;
      const [x, y] = [Math.floor(gx[n]) + 1, Math.floor(gy[n]) + 1];
      poser(x, y, OMBRE);
      if (taille[n] >= 2) {
        const cote = taille[n];
        for (let k = 0; k < cote; k++) {
          poser(x + cote - 1, y + k, OMBRE);
          poser(x + k, y + cote - 1, OMBRE);
        }
      }
    }
    for (let n = 0; n < GRAINS; n++) {
      if (vie[n] <= 0) continue;
      const [x, y] = [Math.floor(gx[n]), Math.floor(gy[n])];
      // La poudre s'éteint en scintillant, un pas sur deux.
      if (taille[n] === 0 && vie[n] < 0.25 && ((this.pasFaits >> 1) + n) % 2) continue;
      poser(x, y, couleur[n]);
      if (taille[n] === 2) {
        poser(x + 1, y, couleur[n]);
        poser(x, y + 1, TEINTES[ECLAT - 3]);
        poser(x + 1, y + 1, TEINTES[ECLAT - 4]);
      } else if (taille[n] === 3) {
        // Une motte : ronde, blanche en haut à gauche, bleue en bas à droite.
        poser(x + 1, y, couleur[n]);
        poser(x, y + 1, couleur[n]);
        poser(x + 1, y + 1, TEINTES[ECLAT - 1]);
        poser(x + 2, y + 1, TEINTES[ECLAT - 3]);
        poser(x + 1, y + 2, TEINTES[ECLAT - 3]);
        poser(x + 2, y, TEINTES[ECLAT - 2]);
        poser(x, y + 2, TEINTES[ECLAT - 3]);
        poser(x + 2, y + 2, TEINTES[ECLAT - 5]);
      }
    }
  }
}

const NUIT = enUnMot(rgb('#000022'));

/** La ville derrière le verre mouillé, plus sombre pour que les lettres se lisent ; ses lumières chaudes gardent leur éclat. */
const SOMBRES = new Map<number, number>();
const OCTETS = new Uint8Array(4);
const MOT = new Int32Array(OCTETS.buffer);
function assombrir(mot: number): number {
  let c = SOMBRES.get(mot);
  if (c === undefined) {
    MOT[0] = mot;
    const [r, g, b] = OCTETS;
    // Au dix-septième près : une teinte Amiga reste une teinte Amiga.
    const baisser = (v: number, part: number) => Math.round((v * part) / 17) * 17;
    c = r > b + 60 ? enUnMot([baisser(r, 0.7), baisser(g, 0.5), baisser(b, 0.3)]) : enUnMot([baisser(r, 0.36), baisser(g, 0.38), baisser(b, 0.52)]);
    SOMBRES.set(mot, c);
  }
  return c;
}
