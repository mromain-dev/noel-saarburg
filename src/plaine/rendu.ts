/**
 * L'image de la plaine, dessinée par code (docs/plaine.md, étape 2). Sans Phaser.
 *
 * Du fond vers l'avant : le ciel (une couleur par ligne, comme le copper) et ses étoiles, la lune ; les montagnes ;
 * les collines et les ruines ; les sapins lointains, la forêt, le chalet ; le sol où l'on marche, en perspective ;
 * les ombres portées ; le bonhomme de neige, le dinosaure et sa bulle, les ombres, Peter, les boules ;
 * le premier plan, qui passe devant tout ; les boules qui restent, en haut à gauche.
 *
 * L'écran suit le dinosaure : il reste au milieu. Chaque plan défile à sa vitesse.
 * L'heure (le ciel du moment) mêle les teintes de nuit et d'aube de chaque famille, une fois par image.
 *
 * La mémoire : tout est fait au départ (les dessins, les lignes du ciel, les tableaux de teintes).
 * Une image ne crée aucun objet : pas de petits gels.
 */

import { BULLE, type PoseEnImage, type PosesEnImages, teinter } from './images';
import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { iconeDessinee } from '../ville/objets';
import palette from '../../assets/marche/marche.palette.json';
import {
  type Bande,
  DINO_TOILE,
  FAMILLES,
  LIGNES,
  PARALLAXE,
  PETER_TOILE,
  type PoseDuDinoDessinee,
  type PosesDesOmbres,
  type PosesDePeter,
  type PosesDuDino,
  RAYON_DE_LA_BULLE,
  SOL,
  Teintes,
  type Toile,
  bonhomme,
  chalet,
  collines,
  DOSE,
  entre,
  entreDose,
  foret,
  hauteurDesCollines,
  montagnes,
  mot,
  posesDesOmbres,
  posesDePeter,
  posesDuDino,
  premierPlan,
  ruines,
  sapinsLointains,
  sol,
  tasDeNeige,
} from './dessins';
import { BOULE, DEFAIRE, DINO, type EtatDeLaPlaine, PETER, type Ombre, SOMMEIL, periodeDuSouffle } from './etat';
import { type Ciel, DEROULE_DE_L_AUBE, MOMENTS } from './veilles';

/** Le milieu de l'écran : le dinosaure y reste. */
export const CENTRE = W / 2;

/** Le passage d'un ciel au suivant, au début de chaque moment : huit secondes. */
export const TRANSITION = 400;

/** Chaque ciel : ses trois teintes (le haut, le milieu, l'horizon), l'heure (0 : la nuit, 1 : l'aube), les étoiles et la lune. */
export const CIELS: Readonly<Record<Ciel, { haut: string; milieu: string; bas: string; jour: number; etoiles: number; lune: number }>> = {
  'nuit-bleu-roi': { haut: '#080a34', milieu: '#16206a', bas: '#34449c', jour: 0, etoiles: 0.6, lune: 0 },
  nuit: { haut: '#04061c', milieu: '#0e164a', bas: '#232e68', jour: 0, etoiles: 1, lune: 0 },
  lune: { haut: '#060a28', milieu: '#14205a', bas: '#2e3c7c', jour: 0.08, etoiles: 0.9, lune: 1 },
  'nuit-claire': { haut: '#0a1240', milieu: '#1c3076', bas: '#46609e', jour: 0.15, etoiles: 0.8, lune: 1 },
  'nuit-pale': { haut: '#0c1440', milieu: '#283c80', bas: '#6a7ab0', jour: 0.3, etoiles: 0.5, lune: 0.8 },
  'violet-rose': { haut: '#1a1448', milieu: '#5a3c88', bas: '#d07a9a', jour: 0.65, etoiles: 0.2, lune: 0.4 },
  'rose-orange': { haut: '#3a4a98', milieu: '#d88aa0', bas: '#ffc078', jour: 1, etoiles: 0, lune: 0 },
};

/** La ligne du milieu du ciel (sa teinte du milieu). */
const MILIEU_DU_CIEL = 100;

/** Où est le dinosaure au début du moment `rang` (il se lève d'abord, puis avance à sa vitesse). */
export function xDuDinoAuDebut(rang: number): number {
  let pas = 0;
  for (let r = 0; r < rang && r < MOMENTS.length; r++) pas += MOMENTS[r].duree;
  return Math.max(0, pas - DINO.leve) * DINO.vitesse;
}

const rangDe = (nom: string) => MOMENTS.findIndex((m) => m.nom === nom);

/**
 * Ce qu'on voit au loin, posé dans son plan pour arriver au bon moment (docs/plaine.md, le tableau des moments) :
 * les ruines entrent par la droite au premier calme ; la forêt, au second ; le chalet est là à l'aube, à droite du dinosaure couché.
 * En pixels de leur plan : à l'écran, x = place − (caméra × vitesse du plan).
 */
export const LOINTAIN = {
  ruines: Math.round(250 + xDuDinoAuDebut(rangDe('calme-1')) * PARALLAXE.collines),
  foret: Math.round(190 + xDuDinoAuDebut(rangDe('calme-2')) * PARALLAXE.sapins),
  chalet: Math.round(CENTRE + 40 + (xDuDinoAuDebut(rangDe('aube')) + DEROULE_DE_L_AUBE.baille * DINO.vitesse) * PARALLAXE.sapins),
} as const;

/** La perspective du sol : la vitesse de chaque ligne, 1 sous les pieds du dinosaure, plus vite vers le bas. */
export function parallaxeDuSol(y: number): number {
  return 1 + (y - LIGNES.dino) * 0.012;
}

/**
 * Une bande du décor qui se répète, posée à sa vitesse. `decalage` : la caméra (la place du dinosaure) fois la vitesse du plan,
 * en pixels entiers (decalage(camera, vitesse)).
 */
export function poserUneBande(pixels: Uint32Array, b: Bande, o: number, teintes: Int32Array): void {
  const t = b.toile;
  const l = t.l;
  const depart = ((o % l) + l) % l;
  for (let y = 0; y < t.h; y++) {
    const yy = b.haut + y;
    if (yy < 0 || yy >= H) continue;
    const ligne = y * l;
    const base = yy * W;
    let u = depart;
    for (let x = 0; x < W; x++) {
      const k = t.px[ligne + u];
      if (k !== 0) pixels[base + x] = teintes[k];
      if (++u === l) u = 0;
    }
  }
}

/** La caméra en 256es de pixel : un entier, que les fonctions se passent sans l'emballer. */
export function cameraFine(camera: number): number {
  return Math.round(camera * 256);
}

/** Le décalage d'un plan (en pixels entiers) pour la caméra fine `c` et la vitesse `vitesse`. */
export function decalage(c: number, vitesse: number): number {
  return Math.floor((c * vitesse) / 256);
}

/** Le sol en perspective : chaque ligne défile à sa vitesse (parallaxeDuSol). `c` : la caméra fine (cameraFine). */
export function poserLeSol(pixels: Uint32Array, t: Toile, c: number, teintes: Int32Array): void {
  const l = t.l;
  for (let y = 0; y < t.h; y++) {
    const yy = SOL.haut + y;
    // parallaxeDuSol(yy), écrit ici même : la fonction rendrait un nombre à virgule.
    const o = Math.floor((c * (1 + (yy - LIGNES.dino) * 0.012)) / 256);
    const ligne = y * l;
    const base = yy * W;
    let u = ((o % l) + l) % l;
    for (let x = 0; x < W; x++) {
      pixels[base + x] = teintes[t.px[ligne + u]];
      if (++u === l) u = 0;
    }
  }
}

/** Les teintes qui ne changent pas avec l'heure : l'enfant dans la bulle, la neige qui vole. */
const FIXES = {
  peau: mot('#f2c6a0'),
  cheveux: mot('#b08850'),
  oreiller: mot('#eeeeff'),
  couverture: mot('#d23c3c'),
  couvertureOmbre: mot('#9a2a3a'),
  bouche: mot('#5a1a2a'),
  /** La bulle : rouge quand il va se réveiller, bleue quand il dort bien. */
  bulleRouge: mot('#e8506a'),
  bulleBleue: mot('#62b0ff'),
  verre: mot('#0e1638'),
  reflet: mot('#eeeeff'),
  flocon: mot('#eeeeff'),
  lune: mot('#eeeeff'),
  luneOmbre: mot('#b8c2e4'),
  etoile: mot('#ffffff'),
};

/** Un nombre de 0 à 255 tiré d'un entier, sans rien créer (pour la neige qui se défait). */
function hache(n: number): number {
  return (Math.imul(n ^ (n >>> 13), 0x5bd1e995) >>> 24) & 255;
}

/** L'icône d'une boule de neige, réduite de moitié (celle de la ville fait 24 pixels). */
interface Icone {
  l: number;
  h: number;
  px: Int32Array;
}

function iconeReduite(image: ImageIndexee): Icone {
  const l = Math.ceil(image.largeur / 2);
  const h = Math.ceil(image.hauteur / 2);
  const px = new Int32Array(l * h);
  const teintes = image.palette.map(mot);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      // Le pixel du milieu de chaque carré de quatre, ou un voisin s'il est transparent.
      let r = TRANSPARENT;
      for (const [dx, dy] of [
        [1, 1],
        [0, 0],
        [1, 0],
        [0, 1],
      ] as const) {
        const sx = Math.min(image.largeur - 1, x * 2 + dx);
        const sy = Math.min(image.hauteur - 1, y * 2 + dy);
        r = image.registres[sy * image.largeur + sx];
        if (r !== TRANSPARENT) break;
      }
      px[y * l + x] = r === TRANSPARENT ? 0 : teintes[r];
    }
  return { l, h, px };
}

export class RenduDeLaPlaine {
  private readonly montagnes: Bande = montagnes();
  private readonly collines: Bande = collines();
  private readonly sapins: Bande = sapinsLointains();
  private readonly avant: Bande = premierPlan();
  private readonly sol: Toile = sol();
  private readonly ruines: Toile = ruines();
  private readonly foret: Toile = foret();
  private readonly chalet: Toile = chalet();
  private readonly dino: PosesDuDino = posesDuDino();
  private readonly peter: PosesDePeter = posesDePeter();
  private readonly ombres: PosesDesOmbres = posesDesOmbres();
  private readonly bonhomme: Toile = bonhomme();
  private readonly tas: Toile = tasDeNeige();
  private readonly icone: Icone;

  private readonly teintes = {
    montagnes: new Teintes(FAMILLES.montagnes),
    collines: new Teintes(FAMILLES.collines),
    sapins: new Teintes(FAMILLES.sapins),
    sol: new Teintes(FAMILLES.sol),
    avant: new Teintes(FAMILLES.avant),
    dino: new Teintes(FAMILLES.dino),
    peter: new Teintes(FAMILLES.peter),
    ombres: new Teintes(FAMILLES.ombres),
    bonhomme: new Teintes(FAMILLES.bonhomme),
  };

  /** Les lignes de chaque ciel, faites une fois ; et celles de l'image en cours. */
  private readonly cielsFaits: Record<Ciel, Int32Array>;
  private readonly lignesDuCiel = new Int32Array(H);
  /** Les étoiles : leur place, leur éclat, leur scintillement. */
  private readonly etoiles: { x: Int16Array; y: Int16Array; eclat: Float32Array; phase: Float32Array };
  /** La lune : un disque de 17 × 17 (1 : clair, 2 : les mers). */
  private readonly lune = new Uint8Array(17 * 17);

  /** Le pied des ruines, posées sur les collines. */
  private readonly piedDesRuines = Math.round(hauteurDesCollines(LOINTAIN.ruines + 48)) + 8;

  /** La caméra de la dernière image (la place du dinosaure), et son heure (0 : la nuit, 1 : l'aube). Pour les tests. */
  camera = 0;
  jour = 0;

  constructor(
    private readonly etat: EtatDeLaPlaine,
    icone?: ImageIndexee,
    /** Le dinosaure en images (src/plaine/images.ts) ; sans elles, il est dessiné par code. */
    private readonly dinoEnImages: PosesEnImages | null = null,
  ) {
    this.icone = iconeReduite(icone ?? iconeDessinee('boule-de-neige', palette.palette));
    this.cielsFaits = {} as Record<Ciel, Int32Array>;
    for (const nom of Object.keys(CIELS) as Ciel[]) {
      const c = CIELS[nom];
      const haut = mot(c.haut);
      const milieu = mot(c.milieu);
      const bas = mot(c.bas);
      const lignes = new Int32Array(H);
      for (let y = 0; y < H; y++) {
        lignes[y] = y < MILIEU_DU_CIEL ? entre(haut, milieu, y / MILIEU_DU_CIEL) : entre(milieu, bas, Math.min(1, (y - MILIEU_DU_CIEL) / (LIGNES.horizon - MILIEU_DU_CIEL)));
      }
      this.cielsFaits[nom] = lignes;
    }
    // Les étoiles, tirées d'une graine fixe : toujours le même ciel.
    const n = 70;
    this.etoiles = { x: new Int16Array(n), y: new Int16Array(n), eclat: new Float32Array(n), phase: new Float32Array(n) };
    let h = melange(1986, 12, 25);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    for (let i = 0; i < n; i++) {
      this.etoiles.x[i] = Math.floor(t() * W);
      this.etoiles.y[i] = Math.floor(t() * t() * 150);
      this.etoiles.eclat[i] = 0.35 + t() * 0.65;
      this.etoiles.phase[i] = t() * Math.PI * 2;
    }
    for (let y = 0; y < 17; y++)
      for (let x = 0; x < 17; x++) {
        const dx = x - 8;
        const dy = y - 8;
        if (dx * dx + dy * dy > 66) continue;
        const mer = (dx + 3) * (dx + 3) + (dy + 1) * (dy + 1) < 7 || (dx - 2) * (dx - 2) + (dy - 3) * (dy - 3) < 5;
        this.lune[y * 17 + x] = mer ? 2 : 1;
      }
  }

  /**
   * Dessine l'image dans `pixels` (mots de 32 bits RGBA, 320 × 256).
   * `fraction` : la part du pas entamée, pour placer ce qui marche entre deux pas.
   *
   * La mémoire : les nombres à virgule de l'image (la caméra, l'heure) vivent dans des champs ou deviennent des entiers
   * avant d'être passés à une fonction ; le moteur JavaScript emballerait sinon chacun d'eux, à chaque image.
   */
  dessiner(pixels: Uint32Array, fraction = 0): void {
    const e = this.etat;
    const camera = e.dino.x + e.dino.avance * fraction;
    this.camera = camera;
    const c = cameraFine(camera);

    // L'heure : le ciel du moment, mêlé à celui d'avant pendant la transition.
    const m = MOMENTS[e.moment];
    const avant = MOMENTS[Math.max(0, e.moment - 1)];
    const q = e.moment === 0 ? 1 : Math.min(1, e.dansLeMoment / TRANSITION);
    const ca = CIELS[avant.ciel];
    const cm = CIELS[m.ciel];
    this.jour = ca.jour + (cm.jour - ca.jour) * q;
    const heure = Math.round(this.jour * DOSE);
    this.peindreLeCiel(
      pixels,
      this.cielsFaits[avant.ciel],
      this.cielsFaits[m.ciel],
      Math.round(q * DOSE),
      Math.round((ca.etoiles + (cm.etoiles - ca.etoiles) * q) * DOSE),
      Math.round((ca.lune + (cm.lune - ca.lune) * q) * DOSE),
    );
    poserUneBande(pixels, this.montagnes, decalage(c, PARALLAXE.montagnes), this.teintes.montagnes.teinter(heure));
    const tc = this.teintes.collines.teinter(heure);
    const oc = decalage(c, PARALLAXE.collines);
    poserUneBande(pixels, this.collines, oc, tc);
    this.poser(pixels, this.ruines, tc, LOINTAIN.ruines - oc, this.piedDesRuines - this.ruines.h, false);
    const ts = this.teintes.sapins.teinter(heure);
    const os = decalage(c, PARALLAXE.sapins);
    poserUneBande(pixels, this.sapins, os, ts);
    this.poser(pixels, this.foret, ts, LOINTAIN.foret - os, LIGNES.sapins - this.foret.h, false);
    this.poser(pixels, this.chalet, ts, LOINTAIN.chalet - os, LIGNES.sapins + 2 - this.chalet.h, false);
    const tsol = this.teintes.sol.teinter(heure);
    poserLeSol(pixels, this.sol, c, tsol);

    // Les ombres au sol, sous ce qui marche.
    const ombreAuSol = tsol[6];
    this.ombreAuSol(pixels, CENTRE, LIGNES.dino, 44, 3, ombreAuSol);
    // Peter, entre deux pas : s'il marche, un peu plus loin.
    const p = e.peter;
    const xp = Math.round((p.pose === 'marche' ? p.x + p.regard * PETER.vitesse * fraction : p.x) - camera) + CENTRE;
    this.ombreAuSol(pixels, xp, LIGNES.peter, 8, 2, ombreAuSol);
    const ombres = e.ombres;
    for (let i = 0; i < ombres.length; i++) {
      const o = ombres[i];
      if (o.etat === 'absente' || o.etat === 'defaite') continue;
      const ox = Math.round(o.x - camera) + CENTRE;
      if (o.sorte === 'corbeau') this.ombreAuSol(pixels, ox, LIGNES.ombres, 6, 1, ombreAuSol);
      else this.ombreAuSol(pixels, ox, LIGNES.ombres, o.sorte === 'grand' ? 18 : 9, 2, ombreAuSol);
    }

    // Le bonhomme de neige du départ.
    const tb = this.teintes.bonhomme.teinter(heure);
    const bh = e.bonhomme;
    const bx = Math.round(bh.x - camera) + CENTRE - 8;
    const by = LIGNES.ombres - 39;
    if (bh.etat === 'debout') this.poser(pixels, this.bonhomme, tb, bx, by, false);
    else {
      this.poser(pixels, this.tas, tb, bx, by, false);
      if (bh.ecoule < DEFAIRE) this.poserEnNeige(pixels, this.bonhomme, tb, bx, by, false, Math.floor((bh.ecoule * 256) / DEFAIRE), 3);
    }

    this.dessinerLeDino(pixels, heure);

    // Les ombres.
    const to = this.teintes.ombres.teinter(heure);
    for (let i = 0; i < ombres.length; i++) this.dessinerUneOmbre(pixels, ombres[i], to);

    this.dessinerPeter(pixels, xp, heure);
    this.dessinerLesBoules(pixels, tb);

    // Le premier plan, devant tout.
    poserUneBande(pixels, this.avant, decalage(c, PARALLAXE.avant), this.teintes.avant.teinter(heure));

    // Les boules qui restent, en haut à gauche.
    const ic = this.icone;
    for (let n = 0; n < p.boules; n++) this.poserIcone(pixels, ic, 4 + n * (ic.l + 1), 4);
  }

  // ---------- Le fond ----------

  /** Le ciel, une teinte par ligne. `q` : le passage d'un ciel à l'autre ; `etoiles`, `lune` : leur éclat (tous de 0 à DOSE). */
  private peindreLeCiel(pixels: Uint32Array, avant: Int32Array, apres: Int32Array, q: number, etoiles: number, lune: number): void {
    const lignes = this.lignesDuCiel;
    const fin = LIGNES.horizon + 4;
    for (let y = 0; y < fin; y++) {
      const c = q >= DOSE ? apres[y] : entreDose(avant[y], apres[y], q);
      lignes[y] = c;
      pixels.fill(c, y * W, y * W + W);
    }
    if (etoiles > 10) {
      const s = this.etoiles;
      const temps = this.etat.pas * 0.05;
      for (let i = 0; i < s.x.length; i++) {
        const y = s.y[i];
        const scintille = 0.75 + 0.25 * Math.sin(temps + s.phase[i]);
        pixels[y * W + s.x[i]] = entreDose(lignes[y], FIXES.etoile, Math.round(etoiles * s.eclat[i] * scintille));
      }
    }
    if (lune > 10) {
      const lx = 250;
      const ly = 30;
      for (let y = 0; y < 17; y++)
        for (let x = 0; x < 17; x++) {
          const k = this.lune[y * 17 + x];
          if (k === 0) continue;
          const yy = ly + y;
          pixels[yy * W + lx + x] = entreDose(lignes[yy], k === 1 ? FIXES.lune : FIXES.luneOmbre, lune);
        }
    }
  }

  /** Une ombre ronde sur la neige. */
  private ombreAuSol(pixels: Uint32Array, cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let y = -ry; y <= ry; y++) {
      const yy = cy + y;
      if (yy < LIGNES.horizon || yy >= H) continue;
      const d = Math.floor(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
      for (let x = -d; x <= d; x++) {
        const xx = cx + x;
        if (xx >= 0 && xx < W) pixels[yy * W + xx] = c;
      }
    }
  }

  // ---------- Ce qui bouge ----------

  /** Pose une toile, retournée au besoin. */
  private poser(pixels: Uint32Array, t: Toile, teintes: Int32Array, x0: number, y0: number, miroir: boolean): void {
    if (x0 >= W || x0 + t.l <= 0 || y0 >= H || y0 + t.h <= 0) return;
    for (let y = 0; y < t.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      const ligne = y * t.l;
      const base = yy * W;
      for (let x = 0; x < t.l; x++) {
        const xx = x0 + x;
        if (xx < 0 || xx >= W) continue;
        const k = t.px[ligne + (miroir ? t.l - 1 - x : x)];
        if (k !== 0) pixels[base + xx] = teintes[k];
      }
    }
  }

  /** Pose une image en couleurs, déjà teintée pour l'heure (0 : rien). */
  private poserEnCouleurs(pixels: Uint32Array, pose: PoseEnImage, teintes: Int32Array, x0: number, y0: number): void {
    for (let y = 0; y < pose.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      for (let x = 0; x < pose.l; x++) {
        const xx = x0 + x;
        if (xx < 0 || xx >= W) continue;
        const c = teintes[y * pose.l + x];
        if (c !== 0) pixels[yy * W + xx] = c;
      }
    }
  }

  /** Repeint la bulle de l'image : son bord et son verre à la couleur du sommeil, son reflet blanc. */
  private poserLaBulle(pixels: Uint32Array, pose: PoseEnImage, x0: number, y0: number, bord: number, dedans: number): void {
    for (let y = 0; y < pose.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      for (let x = 0; x < pose.l; x++) {
        const k = pose.bulle[y * pose.l + x];
        const xx = x0 + x;
        if (k === BULLE.rien || xx < 0 || xx >= W) continue;
        pixels[yy * W + xx] = k === BULLE.bord ? bord : k === BULLE.reflet ? FIXES.reflet : dedans;
      }
    }
  }

  /**
   * Pose une toile qui se défait en neige (`seuil` de 0 à 256) : ses pixels s'en vont un à un, et des flocons tombent
   * en s'écartant. Personne n'est blessé : il ne reste que de la neige.
   */
  private poserEnNeige(pixels: Uint32Array, t: Toile, teintes: Int32Array, x0: number, y0: number, miroir: boolean, seuil: number, graine: number): void {
    const u = seuil / 256;
    const chute = u * 26;
    for (let y = 0; y < t.h; y++)
      for (let x = 0; x < t.l; x++) {
        const k = t.px[y * t.l + (miroir ? t.l - 1 - x : x)];
        if (k === 0) continue;
        const n = hache(y * 977 + x * 131 + graine);
        let xx = x0 + x;
        let yy = y0 + y;
        let c = teintes[k];
        if (n < seuil) {
          // Ce pixel est devenu un flocon (un sur trois se voit), qui tombe et dérive.
          if (n % 3 !== 0) continue;
          xx += Math.round(Math.sin(n + u * 6) * 4 * u);
          yy += Math.round(chute * (0.4 + (n & 7) / 10));
          c = FIXES.flocon;
        }
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) pixels[yy * W + xx] = c;
      }
  }

  private poseDuDino<P>(p: { marche: P[]; leve: P[]; baille: P[]; assis: P; couche: P }): P {
    const d = this.etat.dino;
    switch (d.pose) {
      case 'leve':
        return p.leve[Math.min(p.leve.length - 1, Math.floor(d.ecoule / 25))];
      case 'marche':
        return p.marche[Math.floor((d.ecoule % (DINO.pas * 2)) / 15) % p.marche.length];
      case 'baille': {
        // La bouche s'ouvre, reste grande ouverte, se referme.
        const t = d.ecoule;
        const f = t < 20 ? 0 : t < 40 ? 1 : t < 110 ? 2 : t < 130 ? 1 : 0;
        return p.baille[f];
      }
      case 'assis':
        return p.assis;
      case 'couche':
        return p.couche;
    }
  }

  private dessinerLeDino(pixels: Uint32Array, heure: number): void {
    const e = this.etat;
    // La bulle de verre et l'enfant qui dort dedans. Elle tremble quand il frémit.
    const en = e.enfant;
    const tremble = en.fremit > 0 ? ((e.pas >> 1) & 1 ? 1 : -1) : 0;
    // bleuDeLaBulle (etat.ts), écrit ici en entiers : le cran qui revient doucement, de 0 (rouge) à DOSE (bleu).
    const vers = en.sommeil < SOMMEIL.max ? Math.min(SOMMEIL.reparation, en.calme) : 0;
    const bleu = Math.max(0, Math.min(DOSE, Math.round((en.sommeil * DOSE + (vers * DOSE) / (2 * SOMMEIL.reparation)) / SOMMEIL.max)));
    const bord = entreDose(FIXES.bulleRouge, FIXES.bulleBleue, bleu);
    const dedans = entreDose(FIXES.verre, bord, 307);
    let cx: number;
    let cy: number;
    if (this.dinoEnImages) {
      // L'image : la bulle au milieu de l'écran, les pieds sur la ligne du sol.
      const pose = this.poseDuDino<PoseEnImage>(this.dinoEnImages);
      const x0 = CENTRE - pose.bulleX;
      const y0 = LIGNES.dino - (pose.h - 1);
      this.poserEnCouleurs(pixels, pose, teinter(pose, heure), x0, y0);
      this.poserLaBulle(pixels, pose, x0 + tremble, y0, bord, dedans);
      cx = x0 + pose.bulleX + tremble;
      cy = y0 + pose.bulleY;
    } else {
      const pose = this.poseDuDino<PoseDuDinoDessinee>(this.dino);
      const x0 = CENTRE - DINO_TOILE.x;
      const y0 = LIGNES.dino - (DINO_TOILE.h - 1);
      this.poser(pixels, pose.toile, this.teintes.dino.teinter(heure), x0, y0, false);
      cx = x0 + pose.bulleX + tremble;
      cy = y0 + pose.bulleY;
      const r = RAYON_DE_LA_BULLE;
      for (let y = -r; y <= 0; y++)
        for (let x = -r; x <= r; x++) {
          const d = x * x + y * y;
          if (d > r * r) continue;
          const yy = cy + y;
          const xx = cx + x;
          if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue;
          let c = d > (r - 1.2) * (r - 1.2) ? bord : dedans;
          // Le reflet, en haut à gauche.
          if (d < (r - 2.5) * (r - 2.5) && d > (r - 4) * (r - 4) && x < -1 && y < -2 && x + y < -6) c = FIXES.reflet;
          pixels[yy * W + xx] = c;
        }
    }
    // L'enfant : l'oreiller, la tête, la couverture qui se soulève avec son souffle. Réveillé, il s'assoit.
    const reveille = e.mode === 'reveil' || e.mode === 'defaite';
    const periode = periodeDuSouffle(en);
    const souffle = Math.sin(((en.souffle % periode) / periode) * Math.PI * 2) > 0.3 ? 1 : 0;
    const assis = reveille ? 3 : 0;
    this.rect(pixels, cx - 7, cy - 4, 4, 3, FIXES.oreiller);
    this.rect(pixels, cx - 5, cy - 6 - assis, 4, 4, FIXES.peau);
    this.rect(pixels, cx - 6, cy - 7 - assis, 4, 2, FIXES.cheveux);
    if (reveille) {
      this.rect(pixels, cx - 4, cy - 5 - assis, 1, 1, FIXES.bouche);
      this.rect(pixels, cx - 2, cy - 5 - assis, 1, 1, FIXES.bouche);
      this.rect(pixels, cx - 3, cy - 3 - assis, 1, 1, FIXES.bouche);
    } else this.rect(pixels, cx - 3, cy - 4, 2, 1, FIXES.cheveux);
    this.rect(pixels, cx - 2, cy - 3 - souffle - assis, 9, 2 + souffle, FIXES.couverture);
    this.rect(pixels, cx - 2, cy - 1, 9, 1, FIXES.couvertureOmbre);
  }

  private rect(pixels: Uint32Array, x: number, y: number, l: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) {
      const yy = y + j;
      if (yy < 0 || yy >= H) continue;
      for (let i = 0; i < l; i++) {
        const xx = x + i;
        if (xx >= 0 && xx < W) pixels[yy * W + xx] = c;
      }
    }
  }

  private dessinerUneOmbre(pixels: Uint32Array, o: Ombre, teintes: Int32Array): void {
    if (o.etat === 'absente') return;
    const p = this.ombres;
    let t: Toile;
    if (o.sorte === 'marcheur') t = p.marcheur[Math.floor(o.ecoule / 10) % 4];
    else if (o.sorte === 'grand') t = p.grand[Math.floor(o.ecoule / 14) % 4];
    else t = o.etat === 'pique' ? p.corbeau.pique : o.etat === 'rase' ? p.corbeau.rase : p.corbeau.vol[Math.floor(o.ecoule / 6) % 2];
    if (o.etat === 'defaite') {
      if (o.sorte === 'marcheur') t = p.marcheur[1];
      else if (o.sorte === 'grand') t = p.grand[1];
      else t = p.corbeau.rase;
    }
    const sx = Math.round(o.x - this.camera) + CENTRE;
    const x0 = sx - (t.l >> 1);
    const y0 = o.sorte === 'corbeau' ? LIGNES.ombres - Math.round(o.z) - (t.h >> 1) : LIGNES.ombres - t.h + 1;
    // Elles regardent vers le dinosaure : celles de gauche sont retournées.
    const miroir = o.cote === -1;
    if (o.etat === 'defaite') this.poserEnNeige(pixels, t, teintes, x0, y0, miroir, Math.min(256, Math.floor((o.ecoule * 256) / DEFAIRE)), Math.round(o.depuisX) + 7);
    else this.poser(pixels, t, teintes, x0, y0, miroir);
  }

  /** Peter, `xEcran` : le milieu de ses pieds à l'écran (un entier). */
  private dessinerPeter(pixels: Uint32Array, xEcran: number, heure: number): void {
    const p = this.etat.peter;
    const poses = this.peter;
    let t: Toile;
    switch (p.pose) {
      case 'debout':
        t = poses.debout;
        break;
      case 'marche':
        t = poses.marche[Math.floor(p.ecoule / 8) % 4];
        break;
      case 'lance':
        t = poses.lance[Math.min(2, Math.floor(p.ecoule / 5))];
        break;
      case 'baisse':
        t = poses.baisse;
        break;
    }
    const x0 = xEcran - PETER_TOILE.x;
    const y0 = LIGNES.peter - (PETER_TOILE.h - 1);
    this.poser(pixels, t, this.teintes.peter.teinter(heure), x0, y0, p.regard === -1);
  }

  private dessinerLesBoules(pixels: Uint32Array, teintes: Int32Array): void {
    const camera = this.camera;
    const balles = this.etat.balles;
    const blanc = teintes[1];
    const ombre = teintes[2];
    for (let i = 0; i < balles.length; i++) {
      const b = balles[i];
      if (!b.active) continue;
      const x = Math.round(b.x - camera + CENTRE);
      const y = LIGNES.ombres - Math.round(b.z);
      if (b.eclat > 0) {
        // L'éclat : six grains de neige qui s'écartent.
        const r = 1 + (BOULE.eclat - b.eclat) * 0.6;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.4;
          const xx = Math.round(x + Math.cos(a) * r);
          const yy = Math.round(y + Math.sin(a) * r * 0.7);
          if (xx >= 0 && xx < W && yy >= 0 && yy < H) pixels[yy * W + xx] = blanc;
        }
        continue;
      }
      this.rect(pixels, x - 1, y - 2, 3, 5, blanc);
      this.rect(pixels, x - 2, y - 1, 5, 3, blanc);
      this.rect(pixels, x + 1, y + 1, 1, 1, ombre);
      this.rect(pixels, x, y + 2, 1, 1, ombre);
    }
  }

  private poserIcone(pixels: Uint32Array, ic: Icone, x0: number, y0: number): void {
    for (let y = 0; y < ic.h; y++)
      for (let x = 0; x < ic.l; x++) {
        const c = ic.px[y * ic.l + x];
        if (c !== 0) pixels[(y0 + y) * W + x0 + x] = c;
      }
  }
}
