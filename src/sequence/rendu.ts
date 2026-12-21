import { vue32 } from '../gfx/tampon';
import { H, PAS, W } from '../config';
import { generateur } from '../core/hasard';
import { type Mains, RenduDeLaSecondeLettre } from '../fin/rendu';
import type { Rgb } from '../gfx/copper';
import { type Cycle, EcranAnime, type ImageIndexee } from '../gfx/cycle';
import { CELL_H, CELL_W, pointsDuGlyphe } from '../gfx/glyphs';
import { type Lutin, type Poser, poserLutin } from '../gfx/lutin';
import { type Neige, RAMPE_DE_NEIGE, neige } from '../gfx/neige';
import { bayer, rgb } from '../gfx/palette';
import { grisDe } from '../passage/regard';
import { type EtatDeSequence, decalageCouche, decouperLignes, fonduDuPlan, ligneActive, planEnCours, poseDuLutin } from './moteur';
import { imageDeRemplacement, imageDepuisCapture, lutinChatDeRemplacement } from './remplacement';
import { BANDE_DEFAUT, COULEURS_TEXTE, type CycleDePlan, type EffetDePlan, type Plan } from './types';

/** Un pixel noir et opaque, en 32 bits (les octets : rouge, vert, bleu, puis l'opacité). */
const NOIR_OPAQUE = 0xff000000 | 0;

/**
 * Le rendu d'une séquence en pixels (456 × 256), sans Phaser.
 * Réutilise `EcranAnime` (cycles), `poserLutin` (lutins), `neige`, `pointsDuGlyphe` (police),
 * `grisDe` (retour des couleurs) et `RenduDeLaSecondeLettre` (S8 plan 3).
 *
 * Respect des 256 couleurs par ligne :
 * - Tous les fondus et le retour des couleurs passent par la palette (jamais d'alpha).
 * - Les effets superposés (lueur, éclat, phares, ombres-neige) sont tramés en Bayer
 *   avec une toute petite rampe fixe (au plus 6 couleurs), et `paupiere` pioche dans la palette du plan.
 * - Aucune allocation dans les boucles de pixels.
 */

export interface BanqueDeSequence {
  images: Readonly<Record<string, ImageIndexee>>;
  lutins: Readonly<Record<string, Lutin>>;
  /** Dernière image capturée d'une épreuve (pour les retours S4, S5, S6). */
  capture?: { rgba: Uint8ClampedArray | Uint8Array; largeur: number; hauteur: number };
  /** Mains de la bouteille pour `RenduDeLaSecondeLettre` (S8 plan 3). */
  mainsLettre?: Mains | null;
}

export interface OptionsDeRendu {
  sansEffets?: boolean;
}

/** Rampes très courtes : 200 (décor) + 36 (chat) + 6 (effets) = 242 <= 256 couleurs par ligne. */
const OR_SOMBRE = rgb('#ffcc22');
const OR_VIF = rgb('#ffe066');
const OR_BLANC = rgb('#fff4b0');
const NEIGE_CLAIRE = rgb('#eeeeff');
const NOIR: Rgb = [0, 0, 0];

const COULEURS_LOCUTEUR: Record<keyof typeof COULEURS_TEXTE, Rgb> = {
  chat: rgb(COULEURS_TEXTE.chat),
  enfant: rgb(COULEURS_TEXTE.enfant),
  recit: rgb(COULEURS_TEXTE.recit),
};

interface FloconOmbre {
  x: number;
  y: number;
  vx: number;
  vy: number;
  seuil: number;
  coin: number;
}

interface CacheDeNeige {
  effet: Neige;
  pasVu: number;
}

function construireCycle(c: CycleDePlan): Cycle {
  return {
    rampe: c.rampe,
    vitesse: c.vitesse,
    zone: (x, y) => x >= c.zone.x && x < c.zone.x + c.zone.l && y >= c.zone.y && y < c.zone.y + c.zone.h,
    couleurs: (r, g, b) => {
      if (c.couleurs === 'chaudes') {
        if (r > b + 35 && r > 150 && g > 70) return (r + g) % c.rampe.length;
        return undefined;
      }
      if (c.couleurs === 'bleues') {
        if (b > r + 25 && b > 100) return (g + b) % c.rampe.length;
        return undefined;
      }
      if (r > 200 && g > 190 && b > 160) return (r + g + b) % c.rampe.length;
      return undefined;
    },
  };
}

function trouverPlusProche(palette: readonly Rgb[], cible: Rgb): Rgb {
  let meilleur = palette[0] ?? NOIR;
  let dMin = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const dr = p[0] - cible[0];
    const dg = p[1] - cible[1];
    const db = p[2] - cible[2];
    const d = dr * dr + dg * dg + db * db;
    if (d < dMin) {
      dMin = d;
      meilleur = p;
    }
  }
  return meilleur;
}

function trouverPlusSombre(palette: readonly Rgb[]): Rgb {
  let meilleur = palette[0] ?? NOIR;
  let lumMin = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const lum = p[0] * 3 + p[1] * 6 + p[2];
    if (lum < lumMin) {
      lumMin = lum;
      meilleur = p;
    }
  }
  return meilleur;
}

function ecrireCouleurFondue(base: Rgb, fonduType: 'coupe' | 'noir' | 'blanc', force: number, out: [number, number, number]): void {
  if (force <= 0 || fonduType === 'coupe') {
    out[0] = base[0];
    out[1] = base[1];
    out[2] = base[2];
  } else if (fonduType === 'noir') {
    const k = 1 - force;
    out[0] = Math.round(base[0] * k);
    out[1] = Math.round(base[1] * k);
    out[2] = Math.round(base[2] * k);
  } else {
    out[0] = Math.round(base[0] + (255 - base[0]) * force);
    out[1] = Math.round(base[1] + (255 - base[1]) * force);
    out[2] = Math.round(base[2] + (255 - base[2]) * force);
  }
}

export class RenduDeSequence {
  private readonly ecrans = new Map<string, EcranAnime>();
  private readonly neiges = new Map<string, CacheDeNeige>();
  private readonly ombres = new Map<string, FloconOmbre[]>();
  private readonly chatSecours: Lutin = lutinChatDeRemplacement();
  private readonly renduLettre: RenduDeLaSecondeLettre;

  /** Tampons pré-alloués pour éviter toute allocation dans les boucles de rendu. */
  private readonly paletteTravail: [number, number, number][] = Array.from({ length: 256 }, () => [0, 0, 0]);
  private readonly paletteLutin: [number, number, number][] = Array.from({ length: 256 }, () => [0, 0, 0]);
  private readonly dec = { x: 0, y: 0 };
  private readonly pose = { pose: '', x: 0, y: 0 };
  private readonly cTmp: [number, number, number] = [0, 0, 0];
  private readonly or1: [number, number, number] = [0, 0, 0];
  private readonly or2: [number, number, number] = [0, 0, 0];
  private readonly or3: [number, number, number] = [0, 0, 0];
  private readonly blancFondu: [number, number, number] = [0, 0, 0];
  private readonly paupiereTmp: [number, number, number] = [0, 0, 0];
  private readonly cilTmp: [number, number, number] = [0, 0, 0];
  private readonly texteTmp: [number, number, number] = [0, 0, 0];
  private readonly bandeCourante: { haut: number; bas: number } = { haut: BANDE_DEFAUT.haut, bas: BANDE_DEFAUT.haut + BANDE_DEFAUT.hauteur };
  private sortieActive: Uint8ClampedArray | Uint8Array | null = null;
  private readonly poserDansBande: Poser = (x, y, c) => {
    const s = this.sortieActive;
    if (!s || x < 0 || x >= W || y < this.bandeCourante.haut || y >= this.bandeCourante.bas) return;
    const o = (y * W + x) * 4;
    s[o] = c[0];
    s[o + 1] = c[1];
    s[o + 2] = c[2];
    s[o + 3] = 255;
  };
  private lutinCourant: Lutin | null = null;
  private lutinDx = 0;
  private lutinDy = 0;

  constructor(
    private readonly banque: BanqueDeSequence,
    private readonly options: OptionsDeRendu = {},
  ) {
    // Dans S8, la lettre vient après la chambre en pleine lumière et le plan des mains nues : sans les mains gantées
    // de la bouteille, et sur un matin déjà levé (src/fin/rendu.ts).
    this.renduLettre = new RenduDeLaSecondeLettre(null, { jour: 0.7 });
  }

  private ecranDe(plan: Plan, indexCouche: number): EcranAnime {
    const cle = `${plan.nom}#${indexCouche}`;
    let ecran = this.ecrans.get(cle);
    if (ecran) return ecran;

    const couche = plan.couches[indexCouche];
    const bande = plan.bande ?? BANDE_DEFAUT;
    let img: ImageIndexee | undefined;
    if (couche.capture && this.banque.capture) {
      img = imageDepuisCapture(this.banque.capture.rgba, this.banque.capture.largeur, this.banque.capture.hauteur, bande.haut, bande.hauteur);
    } else {
      img = this.banque.images[couche.image];
    }
    if (!img) {
      img = imageDeRemplacement(plan.nom, W, bande.hauteur, plan.fond ?? '#141c38');
    }

    const cycles: Cycle[] = [];
    if (plan.cycles && !this.options.sansEffets) {
      for (let i = 0; i < plan.cycles.length; i++) {
        if ((plan.cycles[i].couche ?? 0) === indexCouche) cycles.push(construireCycle(plan.cycles[i]));
      }
    }
    ecran = new EcranAnime(img, cycles);
    this.ecrans.set(cle, ecran);
    return ecran;
  }

  private lutinDe(pose: string): Lutin {
    const trouve = this.banque.lutins[pose];
    if (trouve) return trouve;
    if (pose.startsWith('chat/')) return this.chatSecours;
    return this.chatSecours;
  }

  private neigeDe(cle: string, e: Extract<EffetDePlan, { type: 'neige' }>, pas: number): Neige {
    let cache = this.neiges.get(cle);
    if (!cache || pas < cache.pasVu) {
      const effet = neige({
        zone: e.zone ?? { x: 0, y: 0, l: W, h: BANDE_DEFAUT.hauteur },
        densite: e.densite ?? 0.6,
        vent: e.vent ?? 5,
        souffle: e.souffle ?? 5,
        tient: e.tient ?? false,
        rampe: RAMPE_DE_NEIGE,
        graine: e.graine ?? 1225,
      });
      cache = { effet, pasVu: 0 };
      this.neiges.set(cle, cache);
    }
    while (cache.pasVu < pas) {
      cache.effet.pas();
      cache.pasVu++;
    }
    return cache.effet;
  }

  private floconsOmbreDe(cle: string, graine: number): FloconOmbre[] {
    let liste = this.ombres.get(cle);
    if (liste) return liste;
    const hasard = generateur(graine);
    liste = [];
    for (let i = 0; i < 96; i++) {
      const coin = i % 4;
      const x = coin % 2 === 0 ? hasard() * 96 : W - 96 + hasard() * 96;
      const y = coin < 2 ? hasard() * 68 : BANDE_DEFAUT.hauteur - 68 + hasard() * 68;
      liste.push({
        x,
        y,
        vx: (coin % 2 === 0 ? 1 : -1) * (0.05 + hasard() * 0.14),
        vy: -0.06 - hasard() * 0.18,
        seuil: hasard() * 0.7,
        coin,
      });
    }
    this.ombres.set(cle, liste);
    return liste;
  }

  private appliquerPalette(
    base: readonly Rgb[],
    sortie: [number, number, number][],
    fonduType: 'coupe' | 'noir' | 'blanc',
    fonduForce: number,
    partCouleur: number,
    garderChaudes: boolean,
  ): void {
    for (let i = 0; i < base.length; i++) {
      const c = base[i];
      let r = c[0];
      let g = c[1];
      let b = c[2];
      if (partCouleur < 1) {
        const chaude = garderChaudes && r > b + 30 && r > 120;
        if (!chaude) {
          const gris = grisDe(r, g, b);
          r = gris + Math.round((r - gris) * partCouleur);
          g = gris + Math.round((g - gris) * partCouleur);
          b = gris + Math.round((b - gris) * partCouleur);
        }
      }
      const out = sortie[i];
      if (fonduForce <= 0 || fonduType === 'coupe') {
        out[0] = r;
        out[1] = g;
        out[2] = b;
      } else if (fonduType === 'noir') {
        const k = 1 - fonduForce;
        out[0] = Math.round(r * k);
        out[1] = Math.round(g * k);
        out[2] = Math.round(b * k);
      } else {
        out[0] = Math.round(r + (255 - r) * fonduForce);
        out[1] = Math.round(g + (255 - g) * fonduForce);
        out[2] = Math.round(b + (255 - b) * fonduForce);
      }
    }
  }

  private calculerCouleursEffets(fonduType: 'coupe' | 'noir' | 'blanc', fonduForce: number): void {
    ecrireCouleurFondue(OR_SOMBRE, fonduType, fonduForce, this.or1);
    ecrireCouleurFondue(OR_VIF, fonduType, fonduForce, this.or2);
    ecrireCouleurFondue(OR_BLANC, fonduType, fonduForce, this.or3);
    ecrireCouleurFondue(NEIGE_CLAIRE, fonduType, fonduForce, this.blancFondu);
  }

  /** Dessine une image complète (456 × 256 RGBA) pour l'état courant. */
  dessiner(etat: EtatDeSequence, sortie: Uint8ClampedArray | Uint8Array): void {
    const plan = planEnCours(etat);
    const fondu = fonduDuPlan(plan, etat.pas);

    // Cas spécial S8 plan 3 : le moteur vectoriel existant de src/fin/rendu.ts.
    if (plan.secondeLettre) {
      this.renduLettre.dessiner(etat.pas * PAS, sortie);
      if (fondu.force > 0 && fondu.type !== 'coupe') {
        for (let i = 0; i < W * H * 4; i += 4) {
          this.cTmp[0] = sortie[i];
          this.cTmp[1] = sortie[i + 1];
          this.cTmp[2] = sortie[i + 2];
          ecrireCouleurFondue(this.cTmp, fondu.type, fondu.force, this.cTmp);
          sortie[i] = this.cTmp[0];
          sortie[i + 1] = this.cTmp[1];
          sortie[i + 2] = this.cTmp[2];
        }
      }
      return;
    }

    const bande = plan.bande ?? BANDE_DEFAUT;
    this.bandeCourante.haut = bande.haut;
    this.bandeCourante.bas = bande.haut + bande.hauteur;
    this.sortieActive = sortie;

    // 1. Fond noir opaque partout (et couleur de la bande si aucune couche).
    const s32 = vue32(sortie);
    if (s32) s32.fill(NOIR_OPAQUE);
    else {
      sortie.fill(0);
      for (let i = 3; i < sortie.length; i += 4) sortie[i] = 255;
    }
    if (plan.couches.length === 0 && plan.fond) {
      ecrireCouleurFondue(rgb(plan.fond), fondu.type, fondu.force, this.cTmp);
      for (let y = this.bandeCourante.haut; y < this.bandeCourante.bas; y++) {
        let o = y * W * 4;
        for (let x = 0; x < W; x++) {
          sortie[o] = this.cTmp[0];
          sortie[o + 1] = this.cTmp[1];
          sortie[o + 2] = this.cTmp[2];
          o += 4;
        }
      }
    }

    // Paramètres éventuels de retour des couleurs (S4, S5, S6).
    let partCouleur = 1;
    let garderChaudes = false;
    if (plan.effets && !this.options.sansEffets) {
      for (let i = 0; i < plan.effets.length; i++) {
        const ef = plan.effets[i];
        if (ef.type === 'couleurs') {
          const u = Math.max(0, Math.min(1, (etat.pas - ef.debut) / Math.max(1, ef.duree)));
          partCouleur = u * u * (3 - 2 * u);
          garderChaudes = ef.garderChaudes ?? true;
        }
      }
    }

    this.calculerCouleursEffets(fondu.type, fondu.force);

    // 2. Couches du fond vers l'avant.
    const t = etat.pas * PAS;
    let paletteBase0: readonly Rgb[] | null = null;
    for (let i = 0; i < plan.couches.length; i++) {
      const couche = plan.couches[i];
      const ecran = this.ecranDe(plan, i);
      if (i === 0) paletteBase0 = ecran.teintesDeBase;
      decalageCouche(couche, etat.pas, plan.duree, this.dec);
      this.appliquerPalette(ecran.teintesDeBase, this.paletteTravail, fondu.type, fondu.force, partCouleur, garderChaudes);
      ecran.poser(t, sortie, W, H, this.dec.x, bande.haut + this.dec.y, this.paletteTravail);
    }

    // 3. Effets derrière les lutins.
    if (plan.effets && !this.options.sansEffets) {
      this.dessinerEffets(plan, etat.pas, 'derriere', paletteBase0, fondu.type, fondu.force);
    }

    // 4. Lutins (chat, etc.) posés par code.
    if (plan.lutins) {
      for (let i = 0; i < plan.lutins.length; i++) {
        const l = plan.lutins[i];
        const p = poseDuLutin(l, etat.pas, this.pose);
        if (!p) continue;
        const lut = this.lutinDe(p.pose);
        let dx = 0;
        let dy = 0;
        if (l.couche !== undefined && plan.couches[l.couche]) {
          decalageCouche(plan.couches[l.couche], etat.pas, plan.duree, this.dec);
          dx = this.dec.x;
          dy = this.dec.y;
        }
        this.appliquerPalette(lut.teintes, this.paletteLutin, fondu.type, fondu.force, 1, false);
        this.lutinCourant = lut;
        this.lutinDx = dx;
        this.lutinDy = dy;
        this.poserLutinTeinte(lut, this.paletteLutin, l.ancre ?? 'pieds', p.x + this.lutinDx, bande.haut + p.y + this.lutinDy);
      }
      this.lutinCourant = null;
    }

    // 5. Effets devant les lutins.
    if (plan.effets && !this.options.sansEffets) {
      this.dessinerEffets(plan, etat.pas, 'devant', paletteBase0, fondu.type, fondu.force);
    }

    // 6. Nettoyage strict des bandes noires.
    if (s32) {
      s32.fill(NOIR_OPAQUE, 0, Math.max(0, this.bandeCourante.haut) * W);
      s32.fill(NOIR_OPAQUE, Math.min(H, this.bandeCourante.bas) * W, H * W);
    } else {
      for (let y = 0; y < this.bandeCourante.haut; y++) sortie.fill(0, y * W * 4, (y + 1) * W * 4);
      for (let y = this.bandeCourante.bas; y < H; y++) sortie.fill(0, y * W * 4, (y + 1) * W * 4);
      for (let i = 3; i < sortie.length; i += 4) sortie[i] = 255;
    }

    // 7. Texte en bas, dans le noir (une couleur propre au chat, une à l'enfant).
    const active = ligneActive(plan, etat.pas);
    if (active && active.lettres > 0) {
      const lignes = decouperLignes(active.texte);
      const base = COULEURS_LOCUTEUR[active.qui];
      // Le texte reste noir au fondu noir, et lisible sur la bande noire pendant un fondu blanc.
      ecrireCouleurFondue(base, fondu.type === 'noir' ? 'noir' : 'coupe', fondu.type === 'noir' ? fondu.force : 0, this.texteTmp);
      const yDepart = lignes.length === 1 ? this.bandeCourante.bas + 14 : this.bandeCourante.bas + 6;
      let restant = active.lettres;
      for (let r = 0; r < lignes.length && restant > 0; r++) {
        const ligne = lignes[r];
        const aEcrire = Math.min(ligne.length, restant);
        const x0 = Math.floor((W - ligne.length * CELL_W) / 2);
        const y0 = yDepart + r * (CELL_H + 3);
        for (let i = 0; i < aEcrire; i++) {
          const pts = pointsDuGlyphe(ligne.charCodeAt(i));
          for (let k = 0; k < pts.length; k += 2) {
            const px = x0 + i * CELL_W + pts[k];
            const py = y0 + pts[k + 1];
            if (px >= 0 && px < W && py >= 0 && py < H) {
              const o = (py * W + px) * 4;
              sortie[o] = this.texteTmp[0];
              sortie[o + 1] = this.texteTmp[1];
              sortie[o + 2] = this.texteTmp[2];
              sortie[o + 3] = 255;
            }
          }
        }
        restant -= ligne.length + 1;
      }
    }

    this.sortieActive = null;
  }

  private poserLutinTeinte(lut: Lutin, teintes: readonly Rgb[], ancre: string, x: number, y: number): void {
    // Réutilise `poserLutin` de src/gfx/lutin.ts avec la palette fondue du moment.
    const copie = this.lutinCourant === lut ? { image: lut.image, teintes, points: lut.points } : lut;
    poserLutin(copie, this.poserDansBande, ancre, x, y);
  }

  private dessinerEffets(
    plan: Plan,
    pas: number,
    passe: 'derriere' | 'devant',
    paletteBase0: readonly Rgb[] | null,
    fonduType: 'coupe' | 'noir' | 'blanc',
    fonduForce: number,
  ): void {
    const effets = plan.effets;
    if (!effets) return;
    const bande = plan.bande ?? BANDE_DEFAUT;
    for (let i = 0; i < effets.length; i++) {
      const ef = effets[i];
      let ox = 0;
      let oy = 0;
      if ('couche' in ef && ef.couche !== undefined && plan.couches[ef.couche]) {
        decalageCouche(plan.couches[ef.couche], pas, plan.duree, this.dec);
        ox = this.dec.x;
        oy = this.dec.y;
      }

      if (ef.type === 'neige') {
        const n = this.neigeDe(`${plan.nom}#neige#${i}`, ef, pas);
        const poserDecale: Poser = (x, y, c) => {
          ecrireCouleurFondue(c, fonduType, fonduForce, this.cTmp);
          this.poserDansBande(x + ox, bande.haut + y + oy, this.cTmp);
        };
        n.dessiner(poserDecale, passe);
      } else if (ef.type === 'lueur') {
        const estDerriere = ef.derriere ?? false;
        if ((passe === 'derriere') !== estDerriere) continue;
        this.dessinerLueur(ef, pas, ox, bande.haut + oy);
      } else if (passe === 'devant') {
        if (ef.type === 'eclat') this.dessinerEclat(ef, pas, ox, bande.haut + oy);
        else if (ef.type === 'phares') this.dessinerPhares(ef, pas, bande.haut);
        else if (ef.type === 'paupiere') this.dessinerPaupiere(ef, pas, ox, bande.haut + oy, paletteBase0, fonduType, fonduForce);
        else if (ef.type === 'ombres-neige') this.dessinerOmbresNeige(`${plan.nom}#ombres#${i}`, ef, pas, bande.haut);
      }
    }
  }

  private dessinerLueur(ef: Extract<EffetDePlan, { type: 'lueur' }>, pas: number, ox: number, oy: number): void {
    const debut = ef.debut ?? 0;
    const fin = ef.fin ?? Infinity;
    if (pas < debut) return;
    const u = Number.isFinite(fin) && fin > debut ? Math.max(0, Math.min(1, (pas - debut) / (fin - debut))) : 0;
    const lisse = u * u * (3 - 2 * u);
    const cx = (ef.xFin !== undefined ? ef.x + (ef.xFin - ef.x) * lisse : ef.x) + ox;
    const cy = (ef.yFin !== undefined ? ef.y + (ef.yFin - ef.y) * lisse : ef.y) + oy;
    const resp = ef.respiration ? 1 + ef.respiration * Math.sin(pas * 0.08) : 1;
    const r = (ef.rayonFin !== undefined ? ef.rayon + (ef.rayonFin - ef.rayon) * lisse : ef.rayon) * resp;
    const force = (ef.force ?? 0.9) * (Number.isFinite(fin) && pas <= debut + 15 ? (pas - debut) / 15 : 1);
    const r2 = r * r;
    const y0 = Math.max(this.bandeCourante.haut, Math.floor(cy - r));
    const y1 = Math.min(this.bandeCourante.bas - 1, Math.ceil(cy + r));
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(W - 1, Math.ceil(cx + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        const d = Math.sqrt(d2) / r;
        const p = (1 - d) * (1 - d) * force;
        if (p <= bayer(x, y)) continue;
        const c = d < 0.28 ? this.or3 : d < 0.6 ? this.or2 : this.or1;
        this.poserDansBande(x, y, c);
      }
    }
  }

  private dessinerEclat(ef: Extract<EffetDePlan, { type: 'eclat' }>, pas: number, ox: number, oy: number): void {
    if (pas < ef.debut) return;
    const u = Math.max(0, Math.min(1, (pas - ef.debut) / Math.max(1, ef.duree)));
    const cx = ef.x + ox;
    const cy = ef.y + oy;
    const r = u * 520;
    const r2 = r * r;
    // L'onde s'étale puis laisse la chambre apparaître doucement.
    const intensite = u < 0.45 ? 1 : Math.max(0, 1 - (u - 0.45) / 0.55);
    if (intensite <= 0) return;
    for (let y = this.bandeCourante.haut; y < this.bandeCourante.bas; y++) {
      const dy = y - cy;
      for (let x = 0; x < W; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const d = Math.sqrt(d2);
        const bord = Math.max(0, 1 - (r - d) / 48);
        const p = (0.28 + 0.72 * bord) * intensite;
        if (p > bayer(x, y)) {
          this.poserDansBande(x, y, bord > 0.55 ? this.blancFondu : this.or3);
        }
      }
    }
  }

  private dessinerPhares(ef: Extract<EffetDePlan, { type: 'phares' }>, pas: number, hautBande: number): void {
    const u = Math.max(0, Math.min(1, (pas - ef.debut) / Math.max(1, ef.duree)));
    const lisse = u * u * (3 - 2 * u);
    const ecart = 18 + lisse * 78;
    const cx = (ef.x1 + ef.x2) * 0.5;
    const y = hautBande + ef.y;
    const r = 6 + lisse * 125;
    const r2 = r * r;
    for (let py = this.bandeCourante.haut; py < this.bandeCourante.bas; py++) {
      const dy = py - y;
      for (let px = 0; px < W; px++) {
        const dx1 = px - (cx - ecart);
        const dx2 = px - (cx + ecart);
        const d2 = Math.min(dx1 * dx1 + dy * dy, dx2 * dx2 + dy * dy);
        if (d2 >= r2) continue;
        const d = Math.sqrt(d2) / r;
        const p = Math.min(1, (1 - d * d) * (0.65 + lisse * 0.85));
        if (p > bayer(px, py)) {
          this.poserDansBande(px, py, d < 0.45 ? this.blancFondu : d < 0.75 ? this.or3 : this.or2);
        }
      }
    }
  }

  private dessinerPaupiere(
    ef: Extract<EffetDePlan, { type: 'paupiere' }>,
    pas: number,
    ox: number,
    oy: number,
    paletteBase0: readonly Rgb[] | null,
    fonduType: 'coupe' | 'noir' | 'blanc',
    fonduForce: number,
  ): void {
    // Choisit la couleur de pelage et de cil directement dans la palette du plan (0 couleur ajoutée).
    const pelage = paletteBase0 ? trouverPlusProche(paletteBase0, rgb(ef.couleurPeau ?? '#555b6a')) : rgb('#555b6a');
    const cil = paletteBase0 ? trouverPlusSombre(paletteBase0) : NOIR;
    ecrireCouleurFondue(pelage, fonduType, fonduForce, this.paupiereTmp);
    ecrireCouleurFondue(cil, fonduType, fonduForce, this.cilTmp);

    for (let k = 0; k < ef.yeux.length; k++) {
      const oeil = ef.yeux[k];
      const retard = ef.decale && k === 1 ? Math.round(ef.duree * 0.35) : 0;
      const local = pas - (ef.debut + retard);
      let fermeture = 0;
      if (ef.sens === 'ouvre') {
        if (local <= 0) fermeture = 1;
        else if (local >= ef.duree) fermeture = 0;
        else {
          const u = local / ef.duree;
          fermeture = 1 - u * u * (3 - 2 * u);
        }
      } else if (ef.sens === 'ferme') {
        if (local <= 0) fermeture = 0;
        else if (local >= ef.duree) fermeture = 1;
        else {
          const u = local / ef.duree;
          fermeture = u * u * (3 - 2 * u);
        }
      } else {
        // cligne : ferme puis rouvre en douceur.
        if (local > 0 && local < ef.duree) {
          const u = local / ef.duree;
          fermeture = Math.sin(u * Math.PI);
        }
      }
      if (fermeture <= 0.02) continue;
      const cx = oeil.x + ox;
      const cy = oeil.y + oy;
      const rx = oeil.rx;
      const ry = oeil.ry;
      const basPaupiere = cy - ry + fermeture * ry * 2;
      // Un grand œil qui se ferme sourit : le cil ne descend pas jusqu'en bas, il s'arrête en arc, comme un chat
      // qui ronronne. Sans cet arc, l'œil fermé est un disque vide, qui inquiète. Un œil minuscule garde le cil droit.
      const sourit = ry >= 4;
      const arc = (x: number) => {
        const dx = (x - cx) / rx;
        return cy + ry * 0.3 - (1 - Math.min(1, dx * dx)) * ry * 0.45;
      };
      const epais = sourit ? Math.max(1.2, ry * 0.16) : 1.2;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const dy = (y - cy) / ry;
        if (y > basPaupiere) continue;
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x - cx) / rx;
          if (dx * dx + dy * dy > 1) continue;
          const yCil = sourit ? Math.min(basPaupiere, arc(x)) : basPaupiere;
          const estCil = fermeture > 0.12 && y >= yCil - epais && y <= yCil && (!sourit || Math.abs(dx) < 0.82);
          this.poserDansBande(x, y, estCil ? this.cilTmp : this.paupiereTmp);
        }
      }
    }
  }

  private dessinerOmbresNeige(cle: string, ef: Extract<EffetDePlan, { type: 'ombres-neige' }>, pas: number, hautBande: number): void {
    const u = Math.max(0, Math.min(1, (pas - ef.debut) / Math.max(1, ef.duree)));
    const flocons = this.floconsOmbreDe(cle, ef.graine ?? 1986);
    // Des coins sombres qui s'éclaircissent en flocons de neige blanche.
    const resteOmbre = Math.max(0, 1 - u * 1.15);
    if (resteOmbre > 0.02) {
      for (let y = this.bandeCourante.haut; y < this.bandeCourante.bas; y++) {
        const ly = y - hautBande;
        const dy = Math.min(ly, BANDE_DEFAUT.hauteur - 1 - ly);
        if (dy > 58) continue;
        for (let x = 0; x < W; x++) {
          const dx = Math.min(x, W - 1 - x);
          if (dx > 88) continue;
          const coin = (1 - dx / 88) * (1 - dy / 58);
          const p = coin * resteOmbre * 0.85;
          if (p > bayer(x, y)) this.poserDansBande(x, y, NOIR);
        }
      }
    }
    if (u > 0.05 && u < 0.98) {
      const avance = pas - ef.debut;
      for (let i = 0; i < flocons.length; i++) {
        const f = flocons[i];
        if (u < f.seuil) continue;
        const age = avance - f.seuil * ef.duree;
        const x = Math.round(f.x + f.vx * age + Math.sin(age * 0.08 + i) * 3);
        const y = hautBande + Math.round(f.y + f.vy * age);
        const vie = 1 - Math.min(1, age / (ef.duree * 0.7));
        if (vie > 0.15 && vie > bayer(x, y)) {
          this.poserDansBande(x, y, this.blancFondu);
          if (vie > 0.55) this.poserDansBande(x + 1, y, this.or3);
        }
      }
    }
  }
}
