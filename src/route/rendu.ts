/**
 * L'image de la route, du fond vers l'avant (PLAN_ROUTE.md, « L'image ») :
 * 1. le ciel copper ; 2. le lointain, deux plans qui glissent selon la somme des virages ;
 * 3. la route, tronçon par tronçon, du plus lointain au plus proche (un peintre : ce qui est devant recouvre,
 *    une côte cache donc ce qui est derrière) ; 4. les lutins de chaque tronçon, posés avec lui ;
 * 5. la voiture de Peter ; 8. le brouillard par paliers ; 9. le haut de l'écran et la bande de la voix.
 *
 * Tout se dessine d'abord en indices de palette (avec, pour chaque pixel, son palier de brouillard),
 * puis une passe finale donne les couleurs : le ciel ligne par ligne, le reste par la table de l'heure et du brouillard.
 */

import { H, W } from '../config';
import { type Rgb, melanger } from '../gfx/copper';
import { glyphPixels } from '../gfx/glyphs';
import { rgb } from '../gfx/palette';
import { PAS_PAR_SECONDE, type EtatDeLaRoute } from './etat';
import { traceEnCours } from './conduite';
import { C, type Dessin, type Dessins, LARGEUR_DU_LOINTAIN, PALETTE, VIDE, cretes, dessins } from './dessins';
import { FOCALE, HORIZON, RECUL, RouteProjetee, VUE_H, cameraDerriere, ligneAPlat } from './projection';
import { ETAPES, type PassagePose, TRONCON, type Trace, premierApres } from './trace';

/** Les paliers du brouillard : l'air au loin se fond dans le ciel par marches, comme dans la ville. */
export const PALIERS = 8;

/** La hauteur du tunnel, en mètres, et sa demi-largeur, en demi-largeurs de route. */
const TUNNEL_H = 5.5;
const TUNNEL_L = 1.3;
/** La hauteur de la montagne au-dessus de l'entrée du tunnel, en mètres. */
const MONTAGNE_H = 40;
/** Le portique d'un point de contrôle : sa poutre, en mètres au-dessus de la route. */
const POUTRE = [5.2, 6] as const;

/** Les réglages du rendu, à allumer et éteindre (le banc de la route, étape 3). */
export interface ReglagesDuRendu {
  /** Le brouillard de l'air au loin. */
  brouillard: boolean;
}

/** Le ciel de jour, du haut vers l'horizon (l'étape 3 le fait tourner avec l'horloge). */
const CIEL_DU_JOUR = ['#3a6ec8', '#6a9ae0', '#a8c8f0', '#dce8f8'].map(rgb);

/** Un bruit de 0 à 1, toujours le même pour une case. */
function bruit2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const emballer = (c: Rgb) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];

export class RenduDeLaRoute {
  /** L'indice de palette de chaque pixel. */
  private readonly ib = new Uint8Array(W * H);
  /** Le palier de brouillard de chaque pixel. */
  private readonly palier = new Uint8Array(W * H);
  private readonly route = new RouteProjetee();
  private readonly d: Dessins;
  private readonly palette: readonly Rgb[];
  private readonly ciel = new Uint32Array(H);
  private readonly teintes: Uint32Array[] = Array.from({ length: PALIERS }, () => new Uint32Array(256));
  private readonly cretes = new Map<string, ReturnType<typeof cretes>>();
  private readonly cumuls = new WeakMap<Trace, Float32Array>();
  reglages: ReglagesDuRendu = { brouillard: true };

  constructor(d: Dessins = dessins(), palette: readonly string[] = PALETTE) {
    this.d = d;
    this.palette = palette.map(rgb);
  }

  /** La somme des virages jusqu'à chaque tronçon : de quoi faire glisser le lointain. */
  private cumul(t: Trace): Float32Array {
    let c = this.cumuls.get(t);
    if (!c) {
      c = new Float32Array(t.troncons + 1);
      for (let i = 0; i < t.troncons; i++) c[i + 1] = c[i] + t.courbure[i];
      this.cumuls.set(t, c);
    }
    return c;
  }

  /** Dessine l'état `e` dans `rgba` (320 × 256). `fraction` : la part du pas entamée, pour glisser entre deux pas. */
  dessiner(e: EtatDeLaRoute, fraction: number, rgba: Uint8ClampedArray | Uint8Array): void {
    const t = traceEnCours(e);
    const roule = e.mode === 'course' || e.mode === 'arrivee';
    const z = Math.min(t.longueur - 0.01, e.z + (roule ? (e.vitesse * fraction) / PAS_PAR_SECONDE : 0));
    const camera = cameraDerriere(t, z, e.x);
    this.route.projeter(t, camera);

    this.preparerLesTeintes(e);
    this.fond(t, z);
    this.laRoute(t, camera.z);
    this.laVoiture(e);

    const sortie = new Uint32Array(rgba.buffer, rgba.byteOffset, W * H);
    this.couleurs(sortie, e);
    this.leHaut(sortie, e);
  }

  /** Le ciel, ligne par ligne, et les teintes de chaque palier de brouillard. */
  private preparerLesTeintes(_e: EtatDeLaRoute): void {
    for (let y = 0; y < H; y++) {
      const u = (Math.min(HORIZON, Math.max(0, y)) / HORIZON) * (CIEL_DU_JOUR.length - 1);
      const i = Math.min(CIEL_DU_JOUR.length - 2, Math.floor(u));
      this.ciel[y] = emballer(melanger(CIEL_DU_JOUR[i], CIEL_DU_JOUR[i + 1], u - i));
    }
    const brume = CIEL_DU_JOUR[CIEL_DU_JOUR.length - 1];
    const force = this.reglages.brouillard ? 0.6 : 0;
    for (let p = 0; p < PALIERS; p++) {
      const k = (force * p) / (PALIERS - 1);
      const tbl = this.teintes[p];
      for (let i = 0; i < this.palette.length; i++) tbl[i] = emballer(k > 0 ? melanger(this.palette[i], brume, k) : this.palette[i]);
    }
  }

  /** Le palier de brouillard à la profondeur d (en mètres). */
  private palierA(d: number): number {
    const debut = 160;
    const fin = 600;
    if (d <= debut) return 0;
    return Math.min(PALIERS - 1, Math.floor(((d - debut) / (fin - debut)) * PALIERS));
  }

  /** Le ciel, le lointain et la neige à perte de vue sous l'horizon. */
  private fond(t: Trace, z: number): void {
    const { ib, palier } = this;
    ib.fill(C.ciel, 0, HORIZON * W);
    palier.fill(0, 0, HORIZON * W);
    ib.fill(C.neigeLoin, HORIZON * W, VUE_H * W);
    palier.fill(PALIERS - 1, HORIZON * W, VUE_H * W);
    let cr = this.cretes.get(t.reglages.decor);
    if (!cr) {
      cr = cretes(t.reglages.decor);
      this.cretes.set(t.reglages.decor, cr);
    }
    const cumul = this.cumul(t);
    const i = Math.max(0, Math.min(t.troncons, Math.floor(z / TRONCON)));
    const glisse = cumul[i];
    const L = LARGEUR_DU_LOINTAIN;
    const offLoin = Math.round(glisse * 0.6);
    const offPres = Math.round(glisse * 1.4);
    const loin = (x: number) => cr.loin[(((x + offLoin) % L) + L) % L];
    const pres = (x: number) => cr.pres[(((x + offPres) % L) + L) % L];
    for (let x = 0; x < W; x++) {
      // Les montagnes : le versant tourné vers la droite (le soleil) est clair, l'autre à l'ombre ; la neige sur les sommets.
      const hl = loin(x);
      const ligneDeNeige = 22 + 3 * Math.sin((x + offLoin) * 0.21) + 2 * Math.sin((x + offLoin) * 0.53);
      for (let y = Math.max(0, HORIZON - hl); y < HORIZON; y++) {
        const j = y * W + x;
        const altitude = HORIZON - y;
        // À l'ombre si la montagne, vers la droite (le soleil bas), cache le ciel : des ombres en biais, comme des arêtes.
        let ombre = false;
        for (let k = 2; k <= 12 && !ombre; k += 2) if (loin(x + k) > altitude + k * 0.9) ombre = true;
        const neige = altitude > ligneDeNeige;
        ib[j] = neige ? (ombre ? C.neigeOmbre : C.neige) : ombre ? C.montagneOmbre : C.montagne;
        palier[j] = PALIERS - 2;
      }
      // La forêt plus près : une lisière en dents de sapins.
      const u = (((x + offPres) % 5) + 5) % 5;
      const hp = pres(x) + (u === 2 ? 2 : u === 1 || u === 3 ? 1 : 0);
      for (let y = Math.max(0, HORIZON - hp); y < HORIZON; y++) {
        const j = y * W + x;
        ib[j] = y < HORIZON - hp + 2 ? C.foretLoin : C.foretLoinOmbre;
        palier[j] = PALIERS - 4;
      }
    }
  }

  /** La route, du plus lointain au plus proche, avec ses lutins. */
  private laRoute(t: Trace, zCamera: number): void {
    const r = this.route;
    const n = r.combien;
    const tunnel = t.passages.find((p) => p.type === 'tunnel');
    for (let k = n - 2; k >= 0; k--) {
      const j = r.troncon[k];
      const zA = j * TRONCON;
      const passage = this.passageDe(t, zA);
      const p = this.reglages.brouillard ? this.palierA(r.d[k]) : 0;
      // L'entrée du tunnel vue du dehors : la montagne, percée.
      if (tunnel && zCamera < tunnel.debut && Math.abs(zA + TRONCON - tunnel.debut) < 0.01) this.montagneDuTunnel(k + 1, p);
      this.sol(k, j, passage, p);
      if (passage?.type === 'tunnel') this.voute(k, j, p);
      // Les points de contrôle : la poutre du portique, en travers.
      for (const c of t.controles) if (c >= zA && c < zA + TRONCON) this.poutre(k, (c - zA) / TRONCON, p);
      this.lutins(t, k, zA, p);
    }
  }

  private passageDe(t: Trace, z: number): PassagePose | undefined {
    for (const p of t.passages) if (z >= p.debut && z < p.fin) return p;
    return undefined;
  }

  /** Le sol d'un tronçon : la neige, le bourrelet, la chaussée, ses lignes. */
  private sol(k: number, j: number, passage: PassagePose | undefined, p: number): void {
    const r = this.route;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    if (ya <= yb) return; // vu de dos, derrière une crête
    const { ib, palier } = this;
    const pair = j % 2 === 0;
    const tiret = j % 4 < 2;
    const bas = Math.min(VUE_H, Math.ceil(ya));
    for (let y = Math.max(0, Math.ceil(yb)); y < bas; y++) {
      const f = (ya - y) / (ya - yb);
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
      const o = y * W;
      const remplir = (a: number, b: number, c: number) => {
        const x0 = Math.max(0, Math.round(cx + a * dm));
        const x1 = Math.min(W, Math.round(cx + b * dm));
        if (x1 > x0) ib.fill(c, o + x0, o + x1);
      };
      // Dehors : la neige ; sous le pont, la rivière. Dans le tunnel, seulement entre les parois (dehors, c'est la montagne).
      if (passage?.type === 'tunnel') {
        const x0 = Math.max(0, Math.round(cx - TUNNEL_L * dm));
        const x1 = Math.min(W, Math.round(cx + TUNNEL_L * dm));
        if (x1 > x0) palier.fill(p, o + x0, o + x1);
      } else {
        ib.fill(passage?.type === 'pont' ? C.eau : C.neige, o, o + W);
        palier.fill(p, o, o + W);
      }
      // Le bourrelet de neige chassée, au bord : ses bandes alternent, c'est lui qui fait la vitesse sur les côtés.
      if (!passage || (passage.type !== 'tunnel' && passage.type !== 'pont')) {
        remplir(-1.35, -1, pair ? C.neigeOmbre : C.neigeCreux);
        remplir(1, 1.35, pair ? C.neigeOmbre : C.neigeCreux);
      } else {
        remplir(-TUNNEL_L, -1, passage.type === 'pont' ? C.metal : C.paroi);
        remplir(1, TUNNEL_L, passage.type === 'pont' ? C.metal : C.paroi);
      }
      remplir(-1, 1, pair ? C.route : C.route2);
      if (dm > 6) {
        remplir(-0.93, -0.88, C.ligne);
        remplir(0.88, 0.93, C.ligne);
        if (tiret) remplir(-0.025, 0.025, C.ligne);
      }
      // Le passage à niveau : deux rails en travers.
      if (passage?.type === 'passage-a-niveau' && (j * TRONCON - passage.debut) % 30 < TRONCON && (j * TRONCON - passage.debut) >= 27 && f > 0.3 && f < 0.6)
        remplir(-1.6, 1.6, C.metalSombre);
    }
  }

  /** Les parois et la voûte du tunnel sur un tronçon, et ses lampes. */
  private voute(k: number, j: number, p: number): void {
    const r = this.route;
    const { ib, palier } = this;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    const ta = ya - TUNNEL_H * r.echelle[k];
    const tb = yb - TUNNEL_H * r.echelle[k + 1];
    for (const cote of [-1, 1]) {
      const xa = r.x[k] + cote * TUNNEL_L * r.demi[k];
      const xb = r.x[k + 1] + cote * TUNNEL_L * r.demi[k + 1];
      const x0 = Math.max(0, Math.ceil(Math.min(xa, xb)));
      const x1 = Math.min(W - 1, Math.floor(Math.max(xa, xb)));
      for (let x = x0; x <= x1; x++) {
        const f = xb === xa ? 0 : (x - xa) / (xb - xa);
        const haut = Math.max(0, Math.ceil(ta + (tb - ta) * f));
        const bas = Math.min(VUE_H, Math.ceil(ya + (yb - ya) * f));
        const c = cote < 0 ? (j % 2 ? C.paroiOmbre : C.voute) : j % 2 ? C.paroi : C.paroiOmbre;
        for (let y = haut; y < bas; y++) {
          ib[y * W + x] = c;
          palier[y * W + x] = p;
        }
      }
    }
    // La voûte.
    const haut = Math.max(0, Math.ceil(ta));
    const bas = Math.min(VUE_H, Math.ceil(tb));
    for (let y = haut; y < bas; y++) {
      const f = (y - ta) / (tb - ta);
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = (r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f) * TUNNEL_L;
      const x0 = Math.max(0, Math.round(cx - dm));
      const x1 = Math.min(W, Math.round(cx + dm));
      const lampe = j % 5 === 0 && f > 0.4;
      for (let x = x0; x < x1; x++) {
        ib[y * W + x] = lampe && Math.abs(x - cx) < dm * 0.12 ? C.lampe : C.voute;
        palier[y * W + x] = p;
      }
    }
  }

  /** La montagne autour de l'entrée du tunnel, vue du dehors, au bord k : une pente enneigée, l'arche de pierre. */
  private montagneDuTunnel(k: number, p: number): void {
    const r = this.route;
    if (k >= r.combien) return;
    const { ib, palier } = this;
    const y = r.y[k];
    const e = r.echelle[k];
    const cx = r.x[k];
    const demi = r.demi[k] * TUNNEL_L;
    const trou = y - TUNNEL_H * e;
    for (let x = 0; x < W; x++) {
      // La pente : haute au-dessus du trou, qui descend vers les côtés (en demi-largeurs de route).
      const u = Math.abs(x - cx) / r.demi[k];
      const h = MONTAGNE_H * Math.max(0, 1 - (u / 22) ** 1.2) + 1.5 * Math.sin(u * 1.3) * (u > 2 ? 1 : 0);
      if (h <= 0.2) continue;
      const haut = Math.max(0, Math.ceil(y - h * e));
      for (let yy = haut; yy < Math.min(VUE_H, Math.ceil(y)); yy++) {
        const dx = Math.abs(x - cx);
        const dansLeTrou = yy >= trou && dx < demi;
        // L'arche : les coins du haut arrondis.
        const coin = yy < trou + demi * 0.35 && dx > demi * (0.65 + (0.35 * (yy - trou)) / (demi * 0.35));
        if (dansLeTrou && !coin) continue;
        const arche = dx < demi * 1.3 && yy > trou - demi * 0.3;
        const ombre = x < cx;
        let c: number;
        if (arche) c = ((x >> 2) + (yy >> 1)) % 3 === 0 ? C.pierreSombre : ((x >> 3) + (yy >> 2)) % 2 ? C.pierre : C.pierreClaire;
        else if (bruit2(x >> 1, yy >> 1) < 0.05 && yy - haut > 4) c = C.pierreSombre;
        else c = ombre ? C.neigeOmbre : C.neige;
        ib[yy * W + x] = c;
        palier[yy * W + x] = p;
      }
    }
  }

  /** La poutre d'un portique de point de contrôle, en travers de la route, à la part f du tronçon k. */
  private poutre(k: number, f: number, p: number): void {
    const r = this.route;
    if (k + 1 >= r.combien) return;
    const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
    const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
    const y = r.y[k] + (r.y[k + 1] - r.y[k]) * f;
    const e = r.echelle[k] + (r.echelle[k + 1] - r.echelle[k]) * f;
    const y0 = Math.max(0, Math.round(y - POUTRE[1] * e));
    const y1 = Math.min(VUE_H, Math.round(y - POUTRE[0] * e));
    const x0 = Math.max(0, Math.round(cx - 1.25 * dm));
    const x1 = Math.min(W, Math.round(cx + 1.25 * dm));
    for (let yy = y0; yy < Math.max(y1, y0 + 1); yy++)
      for (let x = x0; x < x1; x++) {
        const case_ = Math.floor((x - cx) / Math.max(1, dm * 0.12)) + (yy - y0 > (y1 - y0) / 2 ? 1 : 0);
        this.ib[yy * W + x] = yy === y0 ? C.neige : case_ % 2 ? C.or : C.rouge;
        this.palier[yy * W + x] = p;
      }
  }

  /** Les lutins d'un tronçon : les objets du bord, les troncs, les congères. */
  private lutins(t: Trace, k: number, zA: number, p: number): void {
    const r = this.route;
    if (k + 1 >= r.combien) return;
    const poser = (z: number, x: number, d: Dessin) => {
      const f = (z - zA) / TRONCON;
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
      const y = r.y[k] + (r.y[k + 1] - r.y[k]) * f;
      const e = r.echelle[k] + (r.echelle[k + 1] - r.echelle[k]) * f;
      this.dessin(d, cx + x * dm, y, d.metres * e, p);
    };
    for (let i = premierApres(t.dangers, zA - 4); i < t.dangers.length && t.dangers[i].z < zA + TRONCON; i++) {
      const g = t.dangers[i];
      if (g.z < zA) continue;
      if (g.type === 'tronc') poser(g.z, g.x, this.d.tronc);
      else if (g.type === 'congere') poser(g.z, g.x, this.d.congere);
    }
    const fin = premierApres(t.bord, zA + TRONCON);
    // Du plus loin du milieu au plus près : à la même distance, rien ne se cache, mais l'ordre reste stable.
    for (let i = premierApres(t.bord, zA); i < fin; i++) {
      const o = t.bord[i];
      const d = o.type === 'panneau-virage' && o.x > 0 ? this.d.panneauGauche : this.d.bord[o.type];
      poser(o.z, o.x, d);
    }
  }

  /** Pose un dessin, réduit au plus proche pixel : centré en x, posé sur la ligne y, haut de `hauteur` pixels. */
  private dessin(d: Dessin, x: number, y: number, hauteur: number, p: number): void {
    if (hauteur < 1) return;
    const largeur = (hauteur * d.largeur) / d.hauteur;
    const x0 = Math.round(x - largeur / 2);
    const y0 = Math.round(y - hauteur);
    const lp = Math.max(1, Math.round(largeur));
    const hp = Math.max(1, Math.round(hauteur));
    if (x0 >= W || x0 + lp <= 0 || y0 >= VUE_H || y0 + hp <= 0) return;
    const { ib, palier } = this;
    for (let j = Math.max(0, -y0); j < hp && y0 + j < VUE_H; j++) {
      const sy = Math.min(d.hauteur - 1, Math.floor((j * d.hauteur) / hp));
      const ligne = sy * d.largeur;
      const o = (y0 + j) * W;
      for (let i = Math.max(0, -x0); i < lp && x0 + i < W; i++) {
        const c = d.px[ligne + Math.min(d.largeur - 1, Math.floor((i * d.largeur) / lp))];
        if (c === VIDE) continue;
        ib[o + x0 + i] = c;
        palier[o + x0 + i] = p;
      }
    }
  }

  /** La voiture de Peter, au milieu, à sa taille (un pixel du dessin pour un pixel de l'écran). */
  private laVoiture(e: EtatDeLaRoute): void {
    const poses = this.d.voitures[e.etape] ?? this.d.voitures[0];
    const pose = e.volant < -0.3 ? poses.gauche : e.volant > 0.3 ? poses.droite : poses['tout-droit'];
    const bas = Math.round(ligneAPlat(RECUL));
    const secoue = (e.hors && e.vitesse > 2 && (e.pas >> 1) % 2 === 0 ? 1 : 0) + (e.mode === 'choc' && e.attente > 80 ? (e.pas % 2) * 2 - 1 : 0);
    const hauteur = Math.round((pose.metres * FOCALE) / RECUL);
    this.dessin(pose, W / 2 + (e.mode === 'choc' ? secoue : 0), bas + (e.mode === 'choc' ? 0 : secoue), hauteur, 0);
  }

  /** La passe finale : chaque indice prend sa couleur, le ciel la sienne ligne par ligne ; l'éclat blanc par-dessus. */
  private couleurs(sortie: Uint32Array, e: EtatDeLaRoute): void {
    const { ib, palier, teintes, ciel } = this;
    for (let y = 0; y < VUE_H; y++) {
      const o = y * W;
      const c = ciel[y];
      for (let x = 0; x < W; x++) {
        const i = ib[o + x];
        sortie[o + x] = i === C.ciel ? c : teintes[palier[o + x]][i];
      }
    }
    // La bande de la voix.
    const bande = emballer(this.palette[C.bande]);
    const bord = emballer(this.palette[C.bordDeBande]);
    sortie.fill(bord, VUE_H * W, (VUE_H + 1) * W);
    sortie.fill(bande, (VUE_H + 1) * W, H * W);
    if (e.eclat > 0) {
      const k = e.eclat / 25;
      const u8 = new Uint8Array(sortie.buffer, sortie.byteOffset, W * VUE_H * 4);
      for (let i = 0; i < u8.length; i += 4) {
        u8[i] += (255 - u8[i]) * k;
        u8[i + 1] += (255 - u8[i + 1]) * k;
        u8[i + 2] += (255 - u8[i + 2]) * k;
      }
    }
  }

  /** Écrit un texte en pixels, avec une ombre, à l'échelle `e`. */
  private texte(sortie: Uint32Array, texte: string, x: number, y: number, couleur: number, e = 1): void {
    const ombre = emballer(this.palette[C.noir]);
    [...texte.toUpperCase()].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch))
        for (let a = 0; a < e; a++)
          for (let b = 0; b < e; b++) {
            const px = x + (i * 6 + gx) * e + a;
            const py = y + gy * e + b;
            if (px + 1 < W && py + 1 < H && px >= 0 && py >= 0) {
              sortie[(py + 1) * W + px + 1] = ombre;
              sortie[py * W + px] = couleur;
            }
          }
    });
  }

  /** Le haut de l'écran : l'année en grand, le temps, les points de contrôle, la vitesse ; le compte à rebours. */
  private leHaut(sortie: Uint32Array, e: EtatDeLaRoute): void {
    const or = emballer(this.palette[C.or]);
    const blanc = emballer(this.palette[C.neige]);
    const rouge = emballer(this.palette[C.rouge]);
    this.texte(sortie, String(e.annee), 6, -2, or, 2);
    const secondes = Math.ceil(e.temps / PAS_PAR_SECONDE);
    this.texte(sortie, `TEMPS ${secondes}`, 76, 2, secondes <= 5 && e.pas % 50 < 25 ? rouge : blanc);
    const total = ETAPES[e.etape].controles;
    this.texte(sortie, '♦'.repeat(e.controles) + '·'.repeat(total - e.controles), 152, 2, or);
    const kmh = Math.round(e.vitesse * 3.6);
    const v = `${kmh} KM/H`;
    this.texte(sortie, v, W - 6 - v.length * 6, 2, blanc);
    if (e.mode === 'depart') {
      const n = String(Math.ceil(e.attente / PAS_PAR_SECONDE));
      this.texte(sortie, n, W / 2 - 12, 70, or, 4);
    }
  }
}
