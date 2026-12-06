/**
 * L'image de la route, du fond vers l'avant (PLAN_ROUTE.md, « L'image ») :
 * 1. le ciel copper, à l'heure de l'horloge ; 2. le lointain, deux plans qui glissent selon la somme des virages ;
 * 3. la route, tronçon par tronçon, du plus lointain au plus proche (un peintre : ce qui est devant recouvre,
 *    une côte cache donc ce qui est derrière) ; 4. les lutins de chaque tronçon, posés avec lui ;
 * 5. la voiture de Peter ; 7. la lumière ; 8. le brouillard par paliers ; 9. le haut de l'écran et la bande de la voix.
 *
 * Tout se dessine d'abord en indices de palette, avec, pour chaque pixel, son palier de brouillard, sa sorte
 * (le sol, ce qui est debout, les parois du tunnel), sa profondeur en mètres et, pour ce qui est rond, le côté où il regarde.
 * Puis une passe finale donne les couleurs : le ciel ligne par ligne ; le reste par la table de l'heure (l'ambiance),
 * à laquelle s'ajoutent, là où ils portent, le soleil, les phares et les lampes (src/route/lumiere.ts).
 * Tout éteint, l'image est exactement celle des tables.
 */

import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { glyphPixels } from '../gfx/glyphs';
import { enPaliers } from '../gfx/lumiere';
import { rgb } from '../gfx/palette';
import { ETOILES, ambiance, couleurDuCiel, nuit, plier, soleil } from './ciel';
import { traceEnCours } from './conduite';
import { C, type Dessin, type Dessins, LARGEUR_DU_LOINTAIN, PALETTE, VIDE, cretes, dessins } from './dessins';
import { PAS_PAR_SECONDE, type EtatDeLaRoute } from './etat';
import { AMBIANCE_DU_TUNNEL, GENRE, LAMPADAIRE, LAMPE_DU_TUNNEL, couleurDesPhares, phares } from './lumiere';
import { CAMERA_H, type Camera, FOCALE, HORIZON, RECUL, RouteProjetee, VUE_H, cameraDerriere, ligneAPlat } from './projection';
import { DEMI_ROUTE, ETAPES, type PassagePose, TRONCON, type Trace, premierApres } from './trace';

/** Les paliers du brouillard : l'air au loin se fond dans le ciel par marches, comme dans la ville. */
export const PALIERS = 8;

/** La hauteur du tunnel, en mètres, et sa demi-largeur, en demi-largeurs de route. */
const TUNNEL_H = 5.5;
const TUNNEL_L = 1.3;
/** La hauteur de la montagne au-dessus de l'entrée du tunnel, en mètres. */
const MONTAGNE_H = 40;
/** Le portique d'un point de contrôle : sa poutre, en mètres au-dessus de la route. */
const POUTRE = [5.2, 6] as const;
/** La profondeur donnée au lointain (les montagnes, la neige à perte de vue) : aucune lampe n'y porte. */
const LOIN = 5000;
/** Au-delà, en mètres, ni les phares ni les lampes n'éclairent plus rien (leur palier tombe à zéro). */
export const PORTEE_DES_LUMIERES = 160;
/** Le plus grand rayon d'une lampe, en mètres. */
const RAYON_MAX = Math.max(LAMPE_DU_TUNNEL.rayon, LAMPADAIRE.rayon);
/** La force du soleil sur ce qui est debout, et l'ombre la plus sombre qu'il laisse (une part de l'ambiance). */
const SOLEIL = { force: 0.7, seuil: 0.2, ombre: 0.65 } as const;

/** Les réglages du rendu, à allumer et éteindre (le banc de la route, « ?banc#route »). */
export interface ReglagesDuRendu {
  /** Le brouillard de l'air au loin. */
  brouillard: boolean;
  /** Le soleil (ou la lune) sur ce qui est debout. */
  soleil: boolean;
  /** Les phares de Peter, la nuit et dans le tunnel. */
  phares: boolean;
  /** Les lampes du tunnel et les lampadaires des villages. */
  lampes: boolean;
  /** Une heure imposée (de 0 à 1,5), ou null : celle de la course. */
  heure: number | null;
}

export const REGLAGES_DU_JEU: Readonly<ReglagesDuRendu> = { brouillard: true, soleil: true, phares: true, lampes: true, heure: null };

/** Les teintes qui brillent seules : la lumière ne les change pas. */
export const BRILLE: ReadonlySet<number> = new Set([C.fenetre, C.feu, C.lampe, C.phare]);

/**
 * Ce qui s'allume : la nuit, les vitres des maisons deviennent des fenêtres allumées ; la nuit ou dans le tunnel,
 * les feux de la voiture s'allument. Rend, pour chaque indice, celui qui le remplace.
 */
export function allumees(n: number, voitureAuTunnel: boolean): Uint8Array {
  const r = new Uint8Array(256);
  for (let i = 0; i < 256; i++) r[i] = i;
  if (n > 0.4) r[C.vitre] = C.fenetre;
  if (n > 0.4 || voitureAuTunnel) r[C.feuEteint] = C.feu;
  return r;
}

/** Un bruit de 0 à 1, toujours le même pour une case. */
function bruit2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const emballer = (c: Rgb) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
const emballer3 = (r: number, g: number, b: number) =>
  (255 << 24) | (Math.min(255, Math.max(0, Math.round(b))) << 16) | (Math.min(255, Math.max(0, Math.round(g))) << 8) | Math.min(255, Math.max(0, Math.round(r)));

/** Une lampe de l'image : où elle est, vue de la caméra, et sa sorte (0 : le tunnel, 1 : un lampadaire). */
interface LampeVue {
  X: number;
  Y: number;
  Z: number;
  sorte: 0 | 1;
}

export class RenduDeLaRoute {
  /** L'indice de palette de chaque pixel. */
  private readonly ib = new Uint8Array(W * H);
  /** Le palier de brouillard de chaque pixel. */
  private readonly palier = new Uint8Array(W * H);
  /** La sorte de chaque pixel, pour la lumière (GENRE). */
  private readonly genre = new Uint8Array(W * H);
  /** La profondeur de chaque pixel, en mètres devant la caméra. */
  private readonly prof = new Float32Array(W * H);
  /** Pour ce qui est rond : de −127 (son bord gauche) à 127 (son bord droit). */
  private readonly cote = new Int8Array(W * H);
  private readonly route = new RouteProjetee();
  private readonly d: Dessins;
  private readonly palette: readonly Rgb[];
  private readonly ciel = new Uint32Array(H);
  private readonly teintes: Uint32Array[] = Array.from({ length: PALIERS }, () => new Uint32Array(256));
  private readonly teintesDuTunnel: Uint32Array[] = Array.from({ length: PALIERS }, () => new Uint32Array(256));
  private readonly estBrille = new Uint8Array(256);
  private remap = allumees(0, false);
  private readonly cretes = new Map<string, ReturnType<typeof cretes>>();
  private readonly cumuls = new WeakMap<Trace, Float32Array>();
  private camera: Camera = { z: 0, x: 0, y: CAMERA_H };
  /** Le glissement du ciel (les étoiles, la lune) dans les virages, en pixels. */
  private glisseDuCiel = 0;
  private readonly lampes: LampeVue[] = [];
  /** Pour chaque mètre de profondeur (décalé de RAYON_MAX), la première lampe qui peut y porter. */
  private readonly premiereLampe = new Int16Array(PORTEE_DES_LUMIERES + 2 * RAYON_MAX + 4);
  reglages: ReglagesDuRendu = { ...REGLAGES_DU_JEU };

  constructor(d: Dessins = dessins(), palette: readonly string[] = PALETTE) {
    this.d = d;
    this.palette = palette.map(rgb);
    for (const i of BRILLE) this.estBrille[i] = 1;
  }

  /** Les indices de palette de la dernière image (pour les tests). */
  get indices(): Uint8Array {
    return this.ib;
  }

  /** La sorte de chaque pixel de la dernière image (pour les tests). */
  get genres(): Uint8Array {
    return this.genre;
  }

  /** Le côté où regarde chaque pixel rond de la dernière image, de −127 à 127 (pour les tests). */
  get cotes(): Int8Array {
    return this.cote;
  }

  /** La profondeur de chaque pixel de la dernière image, en mètres (pour les tests). */
  get profondeurs(): Float32Array {
    return this.prof;
  }

  /** Ce qui s'allume dans la dernière image (pour les tests). */
  get remplacements(): Uint8Array {
    return this.remap;
  }

  /** L'heure que montre l'image : celle de la course, ou celle du banc. */
  heureDe(e: EtatDeLaRoute): number {
    return this.reglages.heure ?? e.heure;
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
    this.camera = cameraDerriere(t, z, e.x);
    this.route.projeter(t, this.camera);
    const heure = this.heureDe(e);
    const tunnel = t.passages.find((p) => p.type === 'tunnel');
    const voitureAuTunnel = !!tunnel && e.z >= tunnel.debut && e.z < tunnel.fin;
    this.remap = allumees(nuit(heure), voitureAuTunnel);

    this.preparerLesTeintes(heure);
    this.fond(t, z, heure);
    this.laRoute(t, this.camera.z);
    this.laVoiture(e);

    const sortie = new Uint32Array(rgba.buffer, rgba.byteOffset, W * H);
    this.couleurs(sortie, e, t, heure, voitureAuTunnel);
    this.leCiel(sortie, e, heure);
    this.laBande(sortie, e);
    this.leHaut(sortie, e);
  }

  /** Le ciel, ligne par ligne, et les teintes de chaque palier de brouillard, sous l'ambiance de l'heure et sous celle du tunnel. */
  private preparerLesTeintes(heure: number): void {
    for (let y = 0; y < H; y++) this.ciel[y] = emballer(couleurDuCiel(heure, y));
    const brume = couleurDuCiel(heure, HORIZON);
    const force = this.reglages.brouillard ? 0.6 : 0;
    const amb = ambiance(heure);
    const ambiances = [amb, AMBIANCE_DU_TUNNEL].map((a) => [plier(a[0]), plier(a[1]), plier(a[2])]);
    for (let p = 0; p < PALIERS; p++) {
      const k = (force * p) / (PALIERS - 1);
      for (let s = 0; s < 2; s++) {
        const tbl = (s === 0 ? this.teintes : this.teintesDuTunnel)[p];
        const l = ambiances[s];
        for (let i = 0; i < this.palette.length; i++) {
          const c = this.palette[i];
          const b = this.estBrille[i];
          let r = b ? c[0] : Math.round(c[0] * l[0]);
          let g = b ? c[1] : Math.round(c[1] * l[1]);
          let bl = b ? c[2] : Math.round(c[2] * l[2]);
          if (k > 0) {
            r += (brume[0] - r) * k;
            g += (brume[1] - g) * k;
            bl += (brume[2] - bl) * k;
          }
          tbl[i] = emballer3(r, g, bl);
        }
      }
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
  private fond(t: Trace, z: number, heure: number): void {
    const { ib, palier, genre, prof } = this;
    ib.fill(C.ciel, 0, HORIZON * W);
    palier.fill(0, 0, HORIZON * W);
    genre.fill(GENRE.ciel, 0, HORIZON * W);
    ib.fill(C.neigeLoin, HORIZON * W, VUE_H * W);
    palier.fill(PALIERS - 1, HORIZON * W, VUE_H * W);
    genre.fill(GENRE.sol, HORIZON * W, H * W);
    prof.fill(LOIN, 0, H * W);
    this.cote.fill(0);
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
    this.glisseDuCiel = Math.round(glisse * 0.3);
    const loin = (x: number) => cr.loin[(((x + offLoin) % L) + L) % L];
    const pres = (x: number) => cr.pres[(((x + offPres) % L) + L) % L];
    // Les ombres des montagnes tombent à l'opposé du soleil (ou de la lune).
    const sens = soleil(heure).vers[0] >= 0 ? 1 : -1;
    for (let x = 0; x < W; x++) {
      // Les montagnes : le versant tourné vers le soleil est clair, l'autre à l'ombre ; la neige sur les sommets.
      const hl = loin(x);
      const ligneDeNeige = 22 + 3 * Math.sin((x + offLoin) * 0.21) + 2 * Math.sin((x + offLoin) * 0.53);
      for (let y = Math.max(0, HORIZON - hl); y < HORIZON; y++) {
        const j = y * W + x;
        const altitude = HORIZON - y;
        // À l'ombre si la montagne, du côté du soleil bas, cache le ciel : des ombres en biais, comme des arêtes.
        let ombre = false;
        for (let k = 2; k <= 12 && !ombre; k += 2) if (loin(x + sens * k) > altitude + k * 0.9) ombre = true;
        const neige = altitude > ligneDeNeige;
        ib[j] = neige ? (ombre ? C.neigeOmbre : C.neige) : ombre ? C.montagneOmbre : C.montagne;
        palier[j] = PALIERS - 2;
        genre[j] = GENRE.sol;
      }
      // La forêt plus près : une lisière en dents de sapins.
      const u = (((x + offPres) % 5) + 5) % 5;
      const hp = pres(x) + (u === 2 ? 2 : u === 1 || u === 3 ? 1 : 0);
      for (let y = Math.max(0, HORIZON - hp); y < HORIZON; y++) {
        const j = y * W + x;
        ib[j] = y < HORIZON - hp + 2 ? C.foretLoin : C.foretLoinOmbre;
        palier[j] = PALIERS - 4;
        genre[j] = GENRE.sol;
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
      // Dans le tunnel, pas d'air au loin : rien ne se fond dans le ciel.
      const p = this.reglages.brouillard && passage?.type !== 'tunnel' ? this.palierA(r.d[k]) : 0;
      // L'entrée du tunnel vue du dehors : la montagne, percée.
      if (tunnel && zCamera < tunnel.debut && Math.abs(zA + TRONCON - tunnel.debut) < 0.01) this.montagneDuTunnel(k + 1, p);
      this.sol(k, j, passage, p);
      if (passage?.type === 'tunnel') this.voute(k, j, p);
      // Les points de contrôle : la poutre du portique, en travers.
      for (const c of t.controles) if (c >= zA && c < zA + TRONCON) this.poutre(k, (c - zA) / TRONCON, p);
      this.lutins(t, k, zA, zCamera, p);
    }
  }

  private passageDe(t: Trace, z: number): PassagePose | undefined {
    for (const p of t.passages) if (z >= p.debut && z < p.fin) return p;
    return undefined;
  }

  /** La profondeur à la part f entre deux bords de profondeurs da et db (à l'écran, c'est l'inverse de la profondeur qui varie en ligne droite). */
  private static entre(da: number, db: number, f: number): number {
    return 1 / (1 / da + (1 / db - 1 / da) * f);
  }

  /** Le sol d'un tronçon : la neige, le bourrelet, la chaussée, ses lignes. */
  private sol(k: number, j: number, passage: PassagePose | undefined, p: number): void {
    const r = this.route;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    if (ya <= yb) return; // vu de dos, derrière une crête
    const { ib, palier, genre, prof } = this;
    const pair = j % 2 === 0;
    const tiret = j % 4 < 2;
    const bas = Math.min(VUE_H, Math.ceil(ya));
    for (let y = Math.max(0, Math.ceil(yb)); y < bas; y++) {
      const f = (ya - y) / (ya - yb);
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
      const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], f);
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
        if (x1 > x0) {
          palier.fill(p, o + x0, o + x1);
          genre.fill(GENRE.sol, o + x0, o + x1);
          prof.fill(d, o + x0, o + x1);
        }
      } else {
        ib.fill(passage?.type === 'pont' ? C.eau : C.neige, o, o + W);
        palier.fill(p, o, o + W);
        genre.fill(GENRE.sol, o, o + W);
        prof.fill(d, o, o + W);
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
    const { ib, palier, genre, prof } = this;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    const ta = ya - TUNNEL_H * r.echelle[k];
    const tb = yb - TUNNEL_H * r.echelle[k + 1];
    for (const cote of [-1, 1]) {
      const xa = r.x[k] + cote * TUNNEL_L * r.demi[k];
      const xb = r.x[k + 1] + cote * TUNNEL_L * r.demi[k + 1];
      const x0 = Math.max(0, Math.ceil(Math.min(xa, xb)));
      const x1 = Math.min(W - 1, Math.floor(Math.max(xa, xb)));
      const g = cote < 0 ? GENRE.paroiGauche : GENRE.paroiDroite;
      for (let x = x0; x <= x1; x++) {
        const f = xb === xa ? 0 : (x - xa) / (xb - xa);
        const haut = Math.max(0, Math.ceil(ta + (tb - ta) * f));
        const bas = Math.min(VUE_H, Math.ceil(ya + (yb - ya) * f));
        const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], Math.max(0, Math.min(1, f)));
        const c = cote < 0 ? (j % 2 ? C.paroiOmbre : C.voute) : j % 2 ? C.paroi : C.paroiOmbre;
        for (let y = haut; y < bas; y++) {
          const i = y * W + x;
          ib[i] = c;
          palier[i] = p;
          genre[i] = g;
          prof[i] = d;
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
      const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], Math.max(0, Math.min(1, f)));
      const x0 = Math.max(0, Math.round(cx - dm));
      const x1 = Math.min(W, Math.round(cx + dm));
      const lampe = j % 5 === 0 && f > 0.4;
      for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        ib[i] = lampe && Math.abs(x - cx) < dm * 0.12 ? C.lampe : C.voute;
        palier[i] = p;
        genre[i] = GENRE.voute;
        prof[i] = d;
      }
    }
  }

  /** La montagne autour de l'entrée du tunnel, vue du dehors, au bord k : une pente enneigée, l'arche de pierre. */
  private montagneDuTunnel(k: number, p: number): void {
    const r = this.route;
    if (k >= r.combien) return;
    const { ib, palier, genre, prof } = this;
    const y = r.y[k];
    const e = r.echelle[k];
    const cx = r.x[k];
    const demi = r.demi[k] * TUNNEL_L;
    const trou = y - TUNNEL_H * e;
    // Juste devant l'entrée : la montagne est dehors, à la lumière du jour.
    const d = r.d[k] - 0.05;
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
        const i = yy * W + x;
        ib[i] = c;
        palier[i] = p;
        genre[i] = GENRE.plat;
        prof[i] = d;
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
    const d = r.d[k] + (r.d[k + 1] - r.d[k]) * f;
    const y0 = Math.max(0, Math.round(y - POUTRE[1] * e));
    const y1 = Math.min(VUE_H, Math.round(y - POUTRE[0] * e));
    const x0 = Math.max(0, Math.round(cx - 1.25 * dm));
    const x1 = Math.min(W, Math.round(cx + 1.25 * dm));
    for (let yy = y0; yy < Math.max(y1, y0 + 1); yy++)
      for (let x = x0; x < x1; x++) {
        const case_ = Math.floor((x - cx) / Math.max(1, dm * 0.12)) + (yy - y0 > (y1 - y0) / 2 ? 1 : 0);
        const i = yy * W + x;
        this.ib[i] = yy === y0 ? C.neige : case_ % 2 ? C.or : C.rouge;
        this.palier[i] = p;
        this.genre[i] = GENRE.plat;
        this.prof[i] = d;
      }
  }

  /** Les lutins d'un tronçon : les objets du bord, les troncs, les congères. */
  private lutins(t: Trace, k: number, zA: number, zCamera: number, p: number): void {
    const r = this.route;
    if (k + 1 >= r.combien) return;
    const poser = (z: number, x: number, d: Dessin) => {
      const f = (z - zA) / TRONCON;
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
      const y = r.y[k] + (r.y[k + 1] - r.y[k]) * f;
      const e = r.echelle[k] + (r.echelle[k + 1] - r.echelle[k]) * f;
      this.dessin(d, cx + x * dm, y, d.metres * e, p, z - zCamera);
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

  /**
   * Pose un dessin, réduit au plus proche pixel : centré en x, posé sur la ligne y, haut de `hauteur` pixels,
   * à la profondeur `profondeur` (en mètres), avec sa forme pour la lumière.
   */
  private dessin(d: Dessin, x: number, y: number, hauteur: number, p: number, profondeur: number): void {
    if (hauteur < 1) return;
    const largeur = (hauteur * d.largeur) / d.hauteur;
    const x0 = Math.round(x - largeur / 2);
    const y0 = Math.round(y - hauteur);
    const lp = Math.max(1, Math.round(largeur));
    const hp = Math.max(1, Math.round(hauteur));
    if (x0 >= W || x0 + lp <= 0 || y0 >= VUE_H || y0 + hp <= 0) return;
    const { ib, palier, genre, prof, cote } = this;
    const rond = d.forme === 'rond';
    const g = rond ? GENRE.rond : GENRE.plat;
    const colonne = (i: number) => Math.min(d.largeur - 1, Math.floor((i * d.largeur) / lp));
    for (let j = Math.max(0, -y0); j < hp && y0 + j < VUE_H; j++) {
      const sy = Math.min(d.hauteur - 1, Math.floor((j * d.hauteur) / hp));
      const ligne = sy * d.largeur;
      const o = (y0 + j) * W;
      // Ce qui est rond l'est ligne par ligne, d'un bord à l'autre de sa silhouette (un sapin est un cône, pas un cylindre).
      let a = 0;
      let b = lp - 1;
      if (rond) {
        while (a < b && d.px[ligne + colonne(a)] === VIDE) a++;
        while (b > a && d.px[ligne + colonne(b)] === VIDE) b--;
      }
      for (let i = Math.max(0, -x0); i < lp && x0 + i < W; i++) {
        const c = d.px[ligne + colonne(i)];
        if (c === VIDE) continue;
        const q = o + x0 + i;
        ib[q] = c;
        palier[q] = p;
        genre[q] = g;
        prof[q] = profondeur;
        cote[q] = rond ? Math.round((((i - a + 0.5) / (b - a + 1)) * 2 - 1) * 127) : 0;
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
    this.dessin(pose, W / 2 + (e.mode === 'choc' ? secoue : 0), bas + (e.mode === 'choc' ? 0 : secoue), hauteur, 0, RECUL);
  }

  /** Le milieu de la route (X) et le sol (Y), en mètres vus de la caméra, à la distance z du départ de l'étape. */
  private ouEstLaRoute(z: number): [number, number] {
    const r = this.route;
    const jj = z / TRONCON;
    const k = Math.floor(jj) - r.troncon[0];
    const a = Math.max(0, Math.min(r.combien - 1, k));
    const b = Math.max(0, Math.min(r.combien - 1, k + 1));
    const f = k < 0 ? 0 : jj - Math.floor(jj);
    const xm = r.xMonde[a] + (r.xMonde[b] - r.xMonde[a]) * f;
    const ym = r.yMonde[a] + (r.yMonde[b] - r.yMonde[a]) * f;
    return [xm - this.camera.x, ym - (this.camera.y - CAMERA_H)];
  }

  /** Les lampes allumées près de la caméra : celles du tunnel, et la nuit les lampadaires ; rangées par profondeur. */
  private poserLesLampes(t: Trace, n: number): void {
    const L = this.lampes;
    L.length = 0;
    if (!this.reglages.lampes) return;
    const camZ = this.camera.z;
    const fin = camZ + PORTEE_DES_LUMIERES + RAYON_MAX;
    const tunnel = t.passages.find((p) => p.type === 'tunnel');
    if (tunnel) {
      // Une lampe tous les cinq tronçons, comme sous la voûte dessinée (aux deux tiers du tronçon).
      let j = Math.ceil(Math.max(tunnel.debut, camZ - RAYON_MAX - TRONCON) / TRONCON / 5) * 5;
      for (; j * TRONCON < Math.min(tunnel.fin, fin); j += 5) {
        const z = j * TRONCON + 0.7 * TRONCON;
        const [X, Y] = this.ouEstLaRoute(z);
        L.push({ X, Y: Y + LAMPE_DU_TUNNEL.hauteur, Z: z - camZ, sorte: 0 });
      }
    }
    if (n > 0.4)
      for (let i = premierApres(t.bord, camZ - RAYON_MAX); i < t.bord.length && t.bord[i].z < fin; i++) {
        const o = t.bord[i];
        if (o.type !== 'lampadaire') continue;
        const [X, Y] = this.ouEstLaRoute(o.z);
        L.push({ X: X + o.x * DEMI_ROUTE + 0.5, Y: Y + LAMPADAIRE.hauteur, Z: o.z - camZ, sorte: 1 });
      }
    L.sort((a, b) => a.Z - b.Z);
    // Pour chaque mètre de profondeur m (décalé de RAYON_MAX), la première lampe dont le rayon peut l'atteindre.
    const T = this.premiereLampe;
    let i = 0;
    for (let m = 0; m < T.length; m++) {
      const z = m - RAYON_MAX;
      while (i < L.length && L[i].Z < z - RAYON_MAX) i++;
      T[m] = i;
    }
  }

  /**
   * La passe finale : chaque pixel prend sa couleur. Le ciel, ligne par ligne ; ce qui brille seul, sa couleur ;
   * le reste, sa couleur sous l'ambiance (la table de l'heure), plus le soleil, les phares et les lampes là où ils portent,
   * la lumière pliée (jamais plus que la couleur du dessin), puis le brouillard par paliers.
   */
  private couleurs(sortie: Uint32Array, e: EtatDeLaRoute, t: Trace, heure: number, voitureAuTunnel: boolean): void {
    const { ib, palier, genre, prof, cote, ciel, remap, estBrille, teintes, teintesDuTunnel, palette, lampes, premiereLampe } = this;
    const reg = this.reglages;
    const n = nuit(heure);
    const amb = ambiance(heure);
    const astre = soleil(heure);
    const [vx, vy, vz] = astre.vers;
    const sc = astre.couleur;
    const sf = astre.force * SOLEIL.force;
    const tunnel = t.passages.find((p) => p.type === 'tunnel');
    const tDebut = tunnel ? tunnel.debut : Number.POSITIVE_INFINITY;
    const tFin = tunnel ? tunnel.fin : Number.NEGATIVE_INFINITY;
    const camZ = this.camera.z;
    const allumerPhares = reg.phares && (n > 0.25 || voitureAuTunnel);
    const pc = couleurDesPhares(e.annee);
    const lt = LAMPE_DU_TUNNEL;
    const ll = LAMPADAIRE;
    this.poserLesLampes(t, n);
    const nbLampes = lampes.length;
    const brume = couleurDuCiel(heure, HORIZON);
    const force = reg.brouillard ? 0.6 : 0;
    for (let y = 0; y < VUE_H; y++) {
      const o = y * W;
      const cy = (y + 0.5 - HORIZON) / FOCALE;
      for (let x = 0; x < W; x++) {
        const j = o + x;
        const g = genre[j];
        if (g === GENRE.ciel) {
          sortie[j] = ciel[y];
          continue;
        }
        const i = remap[ib[j]];
        const p = palier[j];
        if (estBrille[i]) {
          sortie[j] = teintes[p][i];
          continue;
        }
        const d = prof[j];
        const zAbs = camZ + d;
        const dansLeTunnel = (g >= GENRE.paroiGauche && g <= GENRE.voute) || (zAbs >= tDebut && zAbs < tFin);
        // La normale du pixel (voir `normale` dans src/route/lumiere.ts).
        let nx = 0;
        let ny = 0;
        let nz = -1;
        if (g === GENRE.sol) {
          ny = 1;
          nz = 0;
        } else if (g === GENRE.rond) {
          nx = cote[j] / 127;
          nz = -Math.sqrt(Math.max(0, 1 - nx * nx));
        } else if (g === GENRE.paroiGauche) {
          nx = 1;
          nz = 0;
        } else if (g === GENRE.paroiDroite) {
          nx = -1;
          nz = 0;
        } else if (g === GENRE.voute) {
          ny = -1;
          nz = 0;
        }
        let lr = 0;
        let lg = 0;
        let lb = 0;
        let ombre = 1;
        // Le soleil, ou la lune, sur ce qui est debout : le côté tourné vers lui s'éclaire de sa couleur, l'autre passe à l'ombre.
        if (reg.soleil && !dansLeTunnel && (g === GENRE.rond || g === GENRE.plat)) {
          const terme = sf * (nx * vx + ny * vy + nz * vz - SOLEIL.seuil);
          if (terme > 0) {
            lr += sc[0] * terme;
            lg += sc[1] * terme;
            lb += sc[2] * terme;
          } else ombre = Math.max(SOLEIL.ombre, 1 + terme);
        }
        if (d < PORTEE_DES_LUMIERES) {
          const X = ((x + 0.5 - W / 2) * d) / FOCALE;
          const Y = CAMERA_H - cy * d;
          if (allumerPhares) {
            const v = phares(X, Y, d, nx, ny, nz);
            if (v > 0) {
              const q = enPaliers(v, x, y);
              lr += pc[0] * q;
              lg += pc[1] * q;
              lb += pc[2] * q;
            }
          }
          if (nbLampes > 0) {
            let vt = 0;
            let vl = 0;
            const fin = d + RAYON_MAX;
            for (let k = premiereLampe[Math.floor(d) + RAYON_MAX]; k < nbLampes && lampes[k].Z < fin; k++) {
              const l = lampes[k];
              const dx = l.X - X;
              const dy = l.Y - Y;
              const dz = l.Z - d;
              const d2 = dx * dx + dy * dy + dz * dz;
              const rayon = l.sorte === 0 ? lt.rayon : ll.rayon;
              if (d2 >= rayon * rayon) continue;
              const a = 1 - d2 / (rayon * rayon);
              const cos = (dx * nx + dy * ny + dz * nz) / (Math.sqrt(d2) || 1);
              if (cos <= 0) continue;
              if (l.sorte === 0) vt += lt.force * a * a * cos;
              else vl += ll.force * a * a * cos;
            }
            if (vt > 0) {
              const q = enPaliers(vt, x, y);
              lr += lt.couleur[0] * q;
              lg += lt.couleur[1] * q;
              lb += lt.couleur[2] * q;
            }
            if (vl > 0) {
              const q = enPaliers(vl, x, y);
              lr += ll.couleur[0] * q;
              lg += ll.couleur[1] * q;
              lb += ll.couleur[2] * q;
            }
          }
        }
        if (lr === 0 && lg === 0 && lb === 0 && ombre === 1) {
          sortie[j] = (dansLeTunnel ? teintesDuTunnel : teintes)[p][i];
          continue;
        }
        const base = dansLeTunnel ? AMBIANCE_DU_TUNNEL : amb;
        const c = palette[i];
        let r = c[0] * plier(base[0] * ombre + lr);
        let v = c[1] * plier(base[1] * ombre + lg);
        let b = c[2] * plier(base[2] * ombre + lb);
        if (p > 0 && force > 0) {
          const k = (force * p) / (PALIERS - 1);
          r += (brume[0] - r) * k;
          v += (brume[1] - v) * k;
          b += (brume[2] - b) * k;
        }
        sortie[j] = emballer3(r, v, b);
      }
    }
  }

  /** La nuit : les étoiles et la lune, dans le ciel seulement (devant, les montagnes les cachent). */
  private leCiel(sortie: Uint32Array, e: EtatDeLaRoute, heure: number): void {
    const n = nuit(heure);
    if (n <= 0.3) return;
    const { ib, genre } = this;
    const etoile: Rgb = [238, 238, 255];
    const g = this.glisseDuCiel;
    const melerAu = (j: number, c: Rgb, k: number) => {
      const s = sortie[j];
      const r = s & 255;
      const v = (s >> 8) & 255;
      const b = (s >> 16) & 255;
      sortie[j] = emballer3(r + (c[0] - r) * k, v + (c[1] - v) * k, b + (c[2] - b) * k);
    };
    ETOILES.forEach((s, i) => {
      if (n <= s.seuil) return;
      const x = (((s.x - g) % W) + W) % W;
      const j = s.y * W + x;
      if (genre[j] !== GENRE.ciel || ib[j] !== C.ciel) return;
      // Elles scintillent, chacune à son rythme (le pas de la course : rien au hasard).
      const scintille = 0.7 + 0.3 * bruit2(i, e.pas >> 3);
      melerAu(j, etoile, Math.min(1, ((n - s.seuil) / (1 - s.seuil)) * s.clarte * scintille * 1.6));
    });
    // La lune, pleine, avec un halo ; elle glisse dans les virages comme les étoiles.
    if (n > 0.5) {
      const k = Math.min(1, (n - 0.5) * 2.5);
      const lune: Rgb = [244, 240, 220];
      const mx = ((((236 - g) % (W + 60)) + W + 60) % (W + 60)) - 30;
      const my = 24;
      for (let y = my - 10; y <= my + 10; y++)
        for (let x = mx - 10; x <= mx + 10; x++) {
          if (x < 0 || x >= W || y < 0) continue;
          const j = y * W + x;
          if (genre[j] !== GENRE.ciel) continue;
          const r2 = (x - mx) ** 2 + (y - my) ** 2;
          if (r2 <= 36) melerAu(j, (x - mx + 2) ** 2 + (y - my - 1) ** 2 < 5 ? [214, 210, 196] : lune, k);
          else if (r2 <= 100) melerAu(j, lune, k * 0.12);
        }
    }
  }

  /** La bande de la voix, en bas, et l'éclat blanc par-dessus la vue. */
  private laBande(sortie: Uint32Array, e: EtatDeLaRoute): void {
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
