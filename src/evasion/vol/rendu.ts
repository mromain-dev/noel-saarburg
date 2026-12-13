/**
 * L'image du vol, dessinée par code (docs/evasion.md, étape 2). Sans Phaser.
 *
 * Du fond vers l'avant : le ciel (une couleur par ligne, comme le copper), ses étoiles, la lune, puis le soleil ;
 * les collines et les ruines ; la ville, ou la forêt, ou la mer de nuages ; la cascade, le sapin suspendu ;
 * la grande maison, coupée comme une maison de poupée, d'où l'on sort ; les toits proches, la rivière, les grands sapins ;
 * la neige ; les jouets, les ombres et leurs chapeaux, les tirs, la navette ; les nuages de devant ; les ailes, en haut à gauche.
 *
 * Le décor suit le chemin fait (`distance`) : chaque plan défile à sa vitesse. D'un temps à l'autre, un plan s'enfonce
 * et le suivant monte : la navette prend de la hauteur, jusqu'au-dessus des nuages.
 * L'heure va de la nuit à l'aube : elle mêle les teintes de nuit et d'aube de chaque plan, une fois par image.
 *
 * La mémoire : tout est fait au départ (les dessins, les lignes du ciel, les tableaux de teintes).
 * Une image ne crée aucun objet : pas de petits gels.
 */

import { H, W } from '../../config';
import { melange, pasDuHasard } from '../../core/hasard';
import { DOSE, Teintes, type Toile, entreDose, mot } from '../../plaine/dessins';
import {
  FAMILLES,
  HAUTS,
  type Image,
  LUMIERES_DU_SAPIN,
  MAISON,
  PARALLAXE,
  TEINTES_DES_LUMIERES,
  aile,
  ballon,
  bouteille,
  chapeaux,
  collines,
  corbeau,
  foret,
  helice,
  maison,
  manteau,
  navette,
  nuages,
  pieces,
  pont,
  riviere,
  sapinSuspendu,
  sapinsProches,
  tir,
  toits,
  ville,
} from './dessins';
import { AILES, type Ennemi, type EtatDuVol } from './etat';
import { DUREE, LES_TEMPS, type Temps } from './vagues';
import { DEFILEMENT, VITESSE } from './vol';

/** Le chemin déjà fait au début de chaque temps, en pixels, et le bout du vol. */
export const DEBUT: Readonly<Record<Temps, number>> = (() => {
  const d = { sortie: 0, sarre: 0, sapins: 0, ciel: 0 };
  let c = 0;
  for (const t of LES_TEMPS) {
    d[t] = c;
    c += DUREE[t] * DEFILEMENT[t];
  }
  return d;
})();
export const BOUT = DEBUT.ciel + DUREE.ciel * DEFILEMENT.ciel;

/** Le chemin fait depuis la fenêtre, en pixels (entre deux pas : un peu plus loin). */
export function cheminDe(e: EtatDuVol, fraction = 0): number {
  return DEBUT[e.temps] + e.distance + (e.mode === 'vol' ? DEFILEMENT[e.temps] * fraction : 0);
}

/** Le ciel, de la nuit au matin : ses trois teintes (le haut, le milieu, le bas) à quelques points du chemin. */
const CLES_DU_CIEL: readonly { chemin: number; haut: number; milieu: number; bas: number }[] = [
  [0, '#04061c', '#14144c', '#4a3272'],
  [DEBUT.sarre, '#080a34', '#1c1c6a', '#6a4a9c'],
  [DEBUT.sapins, '#0c1440', '#303a82', '#a070a8'],
  [DEBUT.sapins + 4500, '#1a1448', '#5a3c88', '#d07a9a'],
  [DEBUT.ciel, '#2a2a70', '#a86098', '#ff9a80'],
  [DEBUT.ciel + 1000, '#3a5ab0', '#e09ab0', '#ffc880'],
  [BOUT, '#3a8ae8', '#90ccff', '#fff0c8'],
].map(([chemin, haut, milieu, bas]) => ({ chemin: chemin as number, haut: mot(haut as string), milieu: mot(milieu as string), bas: mot(bas as string) }));

/** L'heure le long du chemin : 0, la nuit ; `DOSE`, le matin. */
const CLES_DE_L_HEURE: readonly (readonly [number, number])[] = [
  [0, 0],
  [DEBUT.sarre, 0],
  [DEBUT.sapins, 280],
  [DEBUT.ciel, 720],
  [BOUT, DOSE],
];

/** L'heure au point `chemin`, de 0 (la nuit) à `DOSE` (le matin). */
export function heureDe(chemin: number): number {
  const k = CLES_DE_L_HEURE;
  for (let i = 1; i < k.length; i++) {
    if (chemin <= k[i][0]) return Math.round(k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (chemin - k[i - 1][0])) / (k[i][0] - k[i - 1][0]));
  }
  return DOSE;
}

/** La ligne où le ciel a sa teinte du milieu. */
const MILIEU_DU_CIEL = 110;
/** La ligne où il a sa teinte du bas : l'horizon, derrière les collines. Dessous, elle reste. */
const BAS_DU_CIEL = 200;

/** De 0 à 1, en douceur, quand `v` va de `a` à `b`. */
function part(v: number, a: number, b: number): number {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Ce qu'on croise en chemin, posé dans son plan (en pixels du plan : à l'écran, x = place − chemin × vitesse du plan). */
export const LIEUX = {
  cascade: Math.round(160 + 900 * PARALLAXE.ville),
  pont: Math.round(280 + DEBUT.sarre * PARALLAXE.proche),
  sapin: Math.round(200 + (DEBUT.sarre + 2600) * PARALLAXE.ville),
  bouteille: Math.round(240 + (DEBUT.sarre + 1500) * PARALLAXE.proche),
} as const;

const FIXES = {
  etoile: mot('#eeeeff'),
  lune: mot('#eeeeff'),
  halo: mot('#8a9ae8'),
  soleil: mot('#fff4c8'),
  lueurDuSoleil: mot('#ffe090'),
  neige: mot('#eeeeff'),
  neigeLoin: mot('#8a9ae0'),
  eclair: mot('#ffffff'),
  eclairOmbre: mot('#c8b8ff'),
  barreau: mot('#9a9ab8'),
  barreauClair: mot('#d8d8f0'),
  eau: mot('#eeeeff'),
  eauOmbre: mot('#7aa0f0'),
  roche: mot('#120e32'),
  flamme: mot('#ff8a20'),
  flammeClaire: mot('#ffe060'),
  fil: mot('#5a4a8a'),
  matin: mot('#fff8e0'),
} as const;

const ETOILES = 80;
const FLOCONS = 56;

/** Le fondu vers la lumière, à la fin du ciel : les deux dernières secondes. */
const FONDU = 100;

export class RenduDuVol {
  private readonly plans = {
    collines: collines(),
    ville: ville(),
    toits: toits(),
    riviere: riviere(),
    foret: foret(),
    sapins: sapinsProches(),
    nuagesBas: nuages(61, 512, 40, false),
    merLoin: nuages(67, 512, H - HAUTS.merLoin, true),
    merProche: nuages(71, 384, H - HAUTS.merProche, true),
  };
  private readonly teintes = {
    collines: new Teintes(FAMILLES.collines),
    ville: new Teintes(FAMILLES.ville),
    toits: new Teintes(FAMILLES.toits),
    riviere: new Teintes(FAMILLES.riviere),
    foret: new Teintes(FAMILLES.foret),
    sapins: new Teintes(FAMILLES.sapins),
    nuages: new Teintes(FAMILLES.nuages),
  };
  private readonly navette = navette();
  private readonly ailes = [aile(false), aile(true)];
  private readonly tir = tir();
  private readonly helice = helice();
  private readonly ballon = ballon();
  private readonly pieces = pieces();
  private readonly corbeau = corbeau();
  private readonly manteau = manteau();
  private readonly chapeaux = chapeaux();
  private readonly sapin = sapinSuspendu();
  private readonly bouteille = bouteille();
  private readonly pont = pont();
  private readonly maison = maison();
  private readonly lignesDuCiel = new Int32Array(H);
  private readonly etoiles = { x: new Int16Array(ETOILES), y: new Int16Array(ETOILES), eclat: new Int16Array(ETOILES), phase: new Float32Array(ETOILES) };
  private readonly flocons = { x: new Float32Array(FLOCONS), y: new Float32Array(FLOCONS) };
  /** L'heure de la dernière image, de 0 (la nuit) à 1 (le matin). */
  jour = 0;

  constructor(private readonly etat: EtatDuVol) {
    let h = melange(0x701, 7);
    const tirer = () => (h = pasDuHasard(h)) / 4294967296;
    const s = this.etoiles;
    for (let i = 0; i < ETOILES; i++) {
      s.x[i] = Math.floor(tirer() * W);
      s.y[i] = Math.floor(tirer() * tirer() * 190);
      s.eclat[i] = 300 + Math.floor(tirer() * 724);
      s.phase[i] = tirer() * 6.28;
    }
    for (let i = 0; i < FLOCONS; i++) {
      this.flocons.x[i] = tirer() * W;
      this.flocons.y[i] = tirer() * H;
    }
  }

  /** Dessine l'image entière dans `pixels` (320 × 256, un mot par pixel). `fraction` : où l'on en est entre deux pas, de 0 à 1. */
  dessiner(pixels: Uint32Array, fraction = 0): void {
    const e = this.etat;
    const chemin = cheminDe(e, fraction);
    const heure = heureDe(chemin);
    this.jour = heure / DOSE;
    const tn = this.teintes;
    const p = this.plans;

    this.peindreLeCiel(pixels, chemin, heure);

    // Les collines : là jusqu'au ciel, où elles restent en bas.
    this.plan(pixels, p.collines, HAUTS.collines, chemin * PARALLAXE.collines, tn.collines.teinter(heure), 1 - part(chemin, DEBUT.ciel, DEBUT.ciel + 800));
    // La ville, puis la forêt, puis la mer de nuages.
    const laVille = 1 - part(chemin, DEBUT.sapins - 400, DEBUT.sapins + 200);
    this.plan(pixels, p.ville, HAUTS.ville, chemin * PARALLAXE.ville, tn.ville.teinter(heure), laVille);
    if (laVille > 0) {
      this.dessinerLaCascade(pixels, chemin, Math.round((1 - laVille) * (H - HAUTS.ville)));
      this.dessinerLeSapinSuspendu(pixels, chemin);
    }
    this.plan(pixels, p.foret, HAUTS.foret, chemin * PARALLAXE.ville, tn.foret.teinter(heure), part(chemin, DEBUT.sapins - 100, DEBUT.sapins + 500) * (1 - part(chemin, DEBUT.ciel, DEBUT.ciel + 600)));
    const tnuages = tn.nuages.teinter(heure);
    this.plan(pixels, p.nuagesBas, HAUTS.nuagesBas, chemin * PARALLAXE.nuages, tnuages, part(chemin, DEBUT.sapins + 200, DEBUT.sapins + 700) * (1 - part(chemin, DEBUT.ciel - 200, DEBUT.ciel + 200)));
    this.plan(pixels, p.merLoin, HAUTS.merLoin, chemin * PARALLAXE.ville, tnuages, part(chemin, DEBUT.ciel, DEBUT.ciel + 700));

    if (e.temps === 'sortie') this.dessinerLaMaison(pixels, e.pasDuTemps + fraction);

    // Les plans proches : les toits, la rivière et son pont, les grands sapins.
    this.plan(pixels, p.toits, HAUTS.toits, chemin * PARALLAXE.proche, tn.toits.teinter(heure), 1 - part(chemin, DEBUT.sarre - 250, DEBUT.sarre + 150));
    const laRiviere = part(chemin, DEBUT.sarre - 150, DEBUT.sarre + 250) * (1 - part(chemin, DEBUT.sapins - 400, DEBUT.sapins));
    this.plan(pixels, p.riviere, HAUTS.riviere, chemin * PARALLAXE.proche, tn.riviere.teinter(heure), laRiviere, e.pas);
    if (laRiviere > 0) {
      const bas = Math.round((1 - laRiviere) * (H - HAUTS.riviere));
      const bx = LIEUX.bouteille - Math.floor(chemin * PARALLAXE.proche);
      this.poser(pixels, this.bouteille, bx, HAUTS.riviere + 12 + bas + (((e.pas >> 4) & 1) === 0 ? 0 : 1));
      this.poser(pixels, this.pont, LIEUX.pont - Math.floor(chemin * PARALLAXE.proche), HAUTS.riviere - 22 + bas);
    }
    this.plan(pixels, p.sapins, HAUTS.sapins, chemin * PARALLAXE.proche, tn.sapins.teinter(heure), part(chemin, DEBUT.sapins, DEBUT.sapins + 450) * (1 - part(chemin, DEBUT.ciel - 50, DEBUT.ciel + 400)));

    const laNeige = 1 - part(chemin, DEBUT.ciel - 700, DEBUT.ciel);
    this.dessinerLaNeige(pixels, chemin, laNeige, false);

    const ennemis = e.ennemis;
    for (let i = 0; i < ennemis.length; i++) if (ennemis[i].actif) this.dessinerUnEnnemi(pixels, ennemis[i], i);
    const tirs = e.tirs;
    for (let i = 0; i < tirs.length; i++) if (tirs[i].actif) this.poser(pixels, this.tir, Math.round(tirs[i].x + 5 * fraction) - 4, Math.round(tirs[i].y) - 2);
    this.dessinerLaNavette(pixels, fraction);

    // Devant tout : la mer de nuages la plus proche (la navette peut y tremper), la neige de devant.
    this.plan(pixels, p.merProche, HAUTS.merProche, chemin * PARALLAXE.avant, tnuages, part(chemin, DEBUT.ciel + 100, DEBUT.ciel + 800));
    this.dessinerLaNeige(pixels, chemin, laNeige, true);

    // Les ailes qui restent, en haut à gauche. Dans le ciel, plus rien ne peut arriver : elles s'effacent.
    if (e.temps !== 'ciel') for (let i = 0; i < AILES; i++) this.poser(pixels, this.ailes[i < e.navette.ailes ? 1 : 0], 4 + i * 16, 4);

    // La fin : tout part dans la lumière du matin.
    if (e.mode === 'fini') pixels.fill(FIXES.matin);
    else if (e.temps === 'ciel' && e.pasDuTemps > DUREE.ciel - FONDU) {
      const q = Math.max(0, Math.min(1, (e.pasDuTemps + fraction - (DUREE.ciel - FONDU)) / FONDU));
      const dose = Math.round(q * q * DOSE);
      for (let i = 0; i < pixels.length; i++) pixels[i] = entreDose(pixels[i], FIXES.matin, dose);
    }
  }

  // ---------- Le fond ----------

  /** Le ciel, une teinte par ligne, puis les étoiles, la lune de la nuit, le soleil du matin. */
  private peindreLeCiel(pixels: Uint32Array, chemin: number, heure: number): void {
    const k = CLES_DU_CIEL;
    let i = 1;
    while (i < k.length - 1 && chemin > k[i].chemin) i++;
    const a = k[i - 1];
    const b = k[i];
    const q = Math.round(Math.max(0, Math.min(1, (chemin - a.chemin) / (b.chemin - a.chemin))) * DOSE);
    const haut = entreDose(a.haut, b.haut, q);
    const milieu = entreDose(a.milieu, b.milieu, q);
    const bas = entreDose(a.bas, b.bas, q);
    const lignes = this.lignesDuCiel;
    for (let y = 0; y < H; y++) {
      const c = y < MILIEU_DU_CIEL ? entreDose(haut, milieu, ((y << 10) / MILIEU_DU_CIEL) | 0) : y < BAS_DU_CIEL ? entreDose(milieu, bas, (((y - MILIEU_DU_CIEL) << 10) / (BAS_DU_CIEL - MILIEU_DU_CIEL)) | 0) : bas;
      lignes[y] = c;
      pixels.fill(c, y * W, y * W + W);
    }
    const eclat = Math.max(0, DOSE - ((heure * 5) >> 2));
    if (eclat > 10) {
      const s = this.etoiles;
      const temps = this.etat.pas * 0.05;
      for (let n = 0; n < ETOILES; n++) {
        const y = s.y[n];
        const scintille = 0.75 + 0.25 * Math.sin(temps + s.phase[n]);
        pixels[y * W + s.x[n]] = entreDose(lignes[y], FIXES.etoile, Math.round(((eclat * s.eclat[n]) >> 10) * scintille));
      }
    }
    // La lune : un croissant, qui pâlit quand le jour vient.
    const lune = Math.round((1 - part(chemin, DEBUT.sarre + 4000, DEBUT.sapins + 3500)) * DOSE);
    if (lune > 10) {
      this.lueur(pixels, 268, 34, 30, FIXES.halo, (lune * 3) >> 4);
      for (let y = -10; y <= 10; y++)
        for (let x = -10; x <= 10; x++) {
          if (x * x + y * y > 100 || (x - 5) * (x - 5) + (y + 2) * (y + 2) < 81) continue;
          const j = (34 + y) * W + 268 + x;
          pixels[j] = entreDose(pixels[j], FIXES.lune, lune);
        }
    }
    // Le soleil : il sort de la mer de nuages.
    if (chemin > DEBUT.ciel + 200) {
      const monte = part(chemin, DEBUT.ciel + 200, BOUT);
      const sy = Math.round(236 - monte * 84);
      this.lueur(pixels, 246, sy, 70, FIXES.lueurDuSoleil, Math.round(200 + monte * 500));
      for (let y = -13; y <= 13; y++) {
        const yy = sy + y;
        if (yy < 0 || yy >= H) continue;
        for (let x = -13; x <= 13; x++) if (x * x + y * y <= 169) pixels[yy * W + 246 + x] = FIXES.soleil;
      }
    }
  }

  /** Une lueur ronde, forte au milieu, qui s'éteint au bord. `force` : de 0 à DOSE. Tout en entiers. */
  private lueur(pixels: Uint32Array, cx: number, cy: number, rayon: number, couleur: number, force: number): void {
    const r2 = rayon * rayon;
    for (let y = -rayon; y <= rayon; y++) {
      const yy = cy + y;
      if (yy < 0 || yy >= H) continue;
      for (let x = -rayon; x <= rayon; x++) {
        const xx = cx + x;
        const d2 = x * x + y * y;
        if (xx < 0 || xx >= W || d2 >= r2) continue;
        const a = (((r2 - d2) << 10) / r2) | 0;
        const i = yy * W + xx;
        pixels[i] = entreDose(pixels[i], couleur, (((a * a) >> 10) * force) >> 10);
      }
    }
  }

  /**
   * Une bande du décor qui se répète, à sa vitesse. `present` : de 0 (enfoncée sous l'écran) à 1 (à sa place).
   * `ondes` : pour l'eau, le pas du vol ; une ligne sur deux glisse d'un pixel.
   */
  private plan(pixels: Uint32Array, t: Toile, haut: number, decalage: number, teintes: Int32Array, present: number, ondes = -1): void {
    if (present <= 0) return;
    const y0 = haut + Math.round((1 - present) * (H - haut));
    const l = t.l;
    const o = Math.floor(decalage);
    for (let y = 0; y < t.h; y++) {
      const yy = y0 + y;
      if (yy >= H) break;
      if (yy < 0) continue;
      let u = o;
      if (ondes >= 0 && y > 6) u += ((ondes >> 3) + y) & 2 ? 1 : 0;
      u = ((u % l) + l) % l;
      const ligne = y * l;
      const base = yy * W;
      for (let x = 0; x < W; x++) {
        const k = t.px[ligne + u];
        if (k !== 0) pixels[base + x] = teintes[k];
        if (++u === l) u = 0;
      }
    }
  }

  /** La cascade, entre deux maisons : l'eau blanche qui tombe, l'écume en bas. */
  private dessinerLaCascade(pixels: Uint32Array, chemin: number, bas: number): void {
    const x0 = LIEUX.cascade - Math.floor(chemin * PARALLAXE.ville);
    if (x0 < -20 || x0 >= W) return;
    const temps = this.etat.pas;
    for (let y = HAUTS.ville + 6 + bas; y < H; y++)
      for (let i = -2; i < 16; i++) {
        const x = x0 + i;
        if (x < 0 || x >= W) continue;
        if (i < 0 || i >= 14) pixels[y * W + x] = FIXES.roche;
        else pixels[y * W + x] = ((y - temps * 2 + i * 5) & 7) < 3 || ((i * 7 + y + temps) & 15) === 0 ? FIXES.eau : FIXES.eauOmbre;
      }
  }

  /** Le sapin illuminé, suspendu au-dessus de la rue : ses deux fils montent hors de l'écran, ses lumières clignotent. */
  private dessinerLeSapinSuspendu(pixels: Uint32Array, chemin: number): void {
    const x0 = LIEUX.sapin - Math.floor(chemin * PARALLAXE.ville);
    if (x0 < -80 || x0 >= W + 80) return;
    const y0 = 104;
    const temps = this.etat.pas >> 4;
    for (let d = 0; d < 104; d += 2) {
      const lampe = d % 16 === 8;
      const c = lampe ? TEINTES_DES_LUMIERES[((d >> 4) + temps) & 3] : FIXES.fil;
      this.point(pixels, x0 + 8 - (d >> 1), y0 + 2 - d, c);
      this.point(pixels, x0 + 8 + (d >> 1), y0 + 2 - d, c);
    }
    this.poser(pixels, this.sapin, x0, y0);
    for (let i = 0; i < LUMIERES_DU_SAPIN.length; i++) {
      const c = TEINTES_DES_LUMIERES[(i + temps) & 3];
      this.point(pixels, x0 + LUMIERES_DU_SAPIN[i][0], y0 + LUMIERES_DU_SAPIN[i][1], c);
    }
  }

  /**
   * La grande maison, au départ : elle ne bouge pas tant que les barreaux tiennent, puis elle file derrière.
   * Les barreaux sautent au pas 25 : ils partent en tournant, vers le dehors.
   */
  private dessinerLaMaison(pixels: Uint32Array, t: number): void {
    const depuis = Math.max(0, t - 25);
    const x0 = -Math.round(depuis * 0.4 + depuis * depuis * 0.012);
    if (x0 > -MAISON.l) this.poser(pixels, this.maison, x0, 0);
    const milieu = (MAISON.fenetreHaut + MAISON.fenetreBas) / 2;
    const demi = (MAISON.fenetreBas - MAISON.fenetreHaut) / 2;
    if (depuis > 90) return;
    for (let i = 0; i < 4; i++) {
      const bx = x0 + MAISON.mur + 2 + i * 3 + depuis * (2.2 + i * 0.9) + depuis * depuis * 0.012;
      const by = milieu + depuis * (i - 1.5) * 0.9 + depuis * depuis * 0.02;
      const angle = depuis * 0.11 * (i % 2 === 0 ? 1 : -1.4);
      const dx = Math.sin(angle);
      const dy = Math.cos(angle);
      for (let s = -demi; s <= demi; s++) {
        const x = Math.round(bx + dx * s);
        const y = Math.round(by + dy * s);
        this.point(pixels, x, y, FIXES.barreau);
        this.point(pixels, x + 1, y, FIXES.barreauClair);
      }
    }
  }

  /** La neige : des flocons lointains derrière, de plus gros devant. Elle s'arrête avant le ciel. */
  private dessinerLaNeige(pixels: Uint32Array, chemin: number, present: number, devant: boolean): void {
    if (present <= 0) return;
    const f = this.flocons;
    const temps = this.etat.pas;
    const n = Math.round(FLOCONS * present);
    for (let i = devant ? 0 : 1; i < n; i += 2) {
      const k = devant ? 1.3 : 0.5;
      const x = (((f.x[i] - chemin * k - temps * 0.3) % W) + W) % W | 0;
      const y = ((f.y[i] + temps * (devant ? 0.9 : 0.45)) % H) | 0;
      const j = y * W + x;
      pixels[j] = devant ? FIXES.neige : FIXES.neigeLoin;
      if (devant && (i & 2) === 0 && x + 1 < W) pixels[j + 1] = FIXES.neige;
    }
  }

  // ---------- Ce qui vole ----------

  private dessinerLaNavette(pixels: Uint32Array, fraction: number): void {
    const e = this.etat;
    const n = e.navette;
    const img = this.navette;
    if (n.looping >= 0) {
      this.poserTourne(pixels, img, Math.round(n.x), Math.round(n.y), n.angle);
      return;
    }
    // Après un choc, elle clignote le temps de la garde : rien ne peut la toucher.
    if (n.garde > 0 && n.panne === 0 && ((e.pas >> 2) & 1) === 0) return;
    const x = Math.round(Math.max(24, Math.min(W - 24, n.x + n.vx * fraction)));
    const y = Math.round(Math.max(12, Math.min(H - 12, n.y + n.vy * fraction)));
    // Elle lève le nez quand elle monte, le baisse quand elle descend ; une aile en panne, elle penche et tangue.
    const pente = n.panne > 0 ? 0.3 + 0.08 * Math.sin(e.pas * 0.5) : Math.max(-1, Math.min(1, n.vy / VITESSE)) * 0.2;
    const x0 = x - (img.l >> 1);
    const y0 = y - (img.h >> 1);
    for (let u = 0; u < img.l; u++) {
      const xx = x0 + u;
      if (xx < 0 || xx >= W) continue;
      const dy = Math.round((u - img.l / 2) * pente);
      for (let v = 0; v < img.h; v++) {
        const c = img.px[v * img.l + u];
        if (c === 0) continue;
        const yy = y0 + v + dy;
        if (yy >= 0 && yy < H) pixels[yy * W + xx] = c;
      }
    }
    // La flamme du moteur.
    if (e.mode === 'vol' && n.panne === 0) {
      const longueur = 4 + ((e.pas >> 1) & 3);
      const fy = y + Math.round(-24 * pente);
      for (let i = 0; i < longueur; i++) {
        const c = i < longueur >> 1 ? FIXES.flammeClaire : FIXES.flamme;
        this.point(pixels, x0 - i, fy, c);
        if (i < longueur - 2) {
          this.point(pixels, x0 - i, fy - 1, FIXES.flamme);
          this.point(pixels, x0 - i, fy + 1, FIXES.flamme);
        }
      }
    }
  }

  private dessinerUnEnnemi(pixels: Uint32Array, en: Ennemi, rang: number): void {
    const x = Math.round(en.x);
    const y = Math.round(en.y);
    const temps = this.etat.pas;
    if (en.sorte !== 'ombre') {
      if (en.phase === 'tombe') {
        // Le jouet tombe en pièces : un ressort, une roue, une vis, un bout de tôle. Elles s'écartent en tombant.
        const c = en.compte;
        for (let k = 0; k < 4; k++) {
          const img = this.pieces[k === 3 && en.sorte === 'ballon' ? 4 : k];
          this.poser(pixels, img, x + Math.round((k - 1.5) * c * 0.45) - 2, y + Math.round((k & 1 ? -1 : 1) * c * 0.25) + k * 3 - 6);
        }
        return;
      }
      const img = en.sorte === 'helice' ? this.helice[(temps >> 1) & 1] : this.ballon;
      const x0 = x - (img.l >> 1);
      const y0 = y - (img.h >> 1) + (en.sorte === 'ballon' ? 2 : 0);
      if (en.touche > 6) this.poserUni(pixels, img, x0, y0, FIXES.eclair);
      else this.poser(pixels, img, x0, y0);
      return;
    }

    // L'ombre : le corbeau la porte ; sous le chapeau, un manteau vide.
    const oiseau = this.corbeau[(en.age >> 3) & 1];
    const chapeau = this.chapeaux[rang % 3];
    const robe = this.manteau[en.phase === 'fond' ? 1 : 0];
    if (en.phase === 'defaite') {
      // Le manteau se défait en neige, le chapeau tombe en tournant, le corbeau s'en va, libre.
      const c = en.compte;
      this.poserEnNeige(pixels, robe, x - 10, y - 4, c * 5);
      this.poserTourne(pixels, chapeau, Math.round(en.chapeauX), Math.round(en.chapeauY) + 4, en.chapeauAngle);
      this.poser(pixels, this.corbeau[(en.age >> 2) & 1], x - 16 + Math.round(c * 1.7), y - 27 - Math.round(c * 1.1 + c * c * 0.006));
      return;
    }
    if (en.touche > 6) {
      this.poserUni(pixels, robe, x - 10, y - 4, FIXES.eclairOmbre);
      this.poserUni(pixels, chapeau, x - 9, y - 13, FIXES.eclairOmbre);
    } else {
      this.poser(pixels, robe, x - 10, y - 4);
      this.poser(pixels, chapeau, x - 9, y - 13);
    }
    this.poser(pixels, oiseau, x - 16, y - 27);
  }

  // ---------- Poser une image ----------

  private point(pixels: Uint32Array, x: number, y: number, c: number): void {
    if (x >= 0 && x < W && y >= 0 && y < H) pixels[y * W + x] = c;
  }

  /** Pose une image, son coin en haut à gauche en (x, y). */
  private poser(pixels: Uint32Array, img: Image, x: number, y: number): void {
    if (x >= W || y >= H || x + img.l <= 0 || y + img.h <= 0) return;
    for (let v = 0; v < img.h; v++) {
      const yy = y + v;
      if (yy < 0 || yy >= H) continue;
      for (let u = 0; u < img.l; u++) {
        const c = img.px[v * img.l + u];
        const xx = x + u;
        if (c !== 0 && xx >= 0 && xx < W) pixels[yy * W + xx] = c;
      }
    }
  }

  /** Pose la silhouette d'une image, d'une seule couleur : l'éclair d'un coup reçu. */
  private poserUni(pixels: Uint32Array, img: Image, x: number, y: number, couleur: number): void {
    for (let v = 0; v < img.h; v++) {
      const yy = y + v;
      if (yy < 0 || yy >= H) continue;
      for (let u = 0; u < img.l; u++) {
        const xx = x + u;
        if (img.px[v * img.l + u] !== 0 && xx >= 0 && xx < W) pixels[yy * W + xx] = couleur;
      }
    }
  }

  /** Pose une image qui se défait en neige : `seuil` monte de 0 à 256 et plus ; chaque pixel part à son tour, blanc, et tombe. */
  private poserEnNeige(pixels: Uint32Array, img: Image, x: number, y: number, seuil: number): void {
    for (let v = 0; v < img.h; v++)
      for (let u = 0; u < img.l; u++) {
        const c = img.px[v * img.l + u];
        if (c === 0) continue;
        const h = ((u * 73 + v * 151 + ((u * v) ^ 0x5b)) * 37) & 255;
        if (h >= seuil) this.point(pixels, x + u, y + v, c);
        else if (seuil - h < 120) {
          // Un flocon : il descend doucement et dérive un peu.
          const age = seuil - h;
          this.point(pixels, x + u - (age >> 4) + ((h & 3) - 1), y + v + (age >> 2), FIXES.neige);
        }
      }
  }

  /** Pose une image tournée autour de son milieu, posé en (cx, cy). `angle` : en radians, 0 : droite. */
  private poserTourne(pixels: Uint32Array, img: Image, cx: number, cy: number, angle: number): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rayon = Math.ceil(Math.sqrt(img.l * img.l + img.h * img.h) / 2);
    const mx = img.l / 2;
    const my = img.h / 2;
    for (let dy = -rayon; dy <= rayon; dy++) {
      const yy = cy + dy;
      if (yy < 0 || yy >= H) continue;
      for (let dx = -rayon; dx <= rayon; dx++) {
        const xx = cx + dx;
        if (xx < 0 || xx >= W) continue;
        const u = Math.floor(dx * cos + dy * sin + mx);
        const v = Math.floor(-dx * sin + dy * cos + my);
        if (u < 0 || u >= img.l || v < 0 || v >= img.h) continue;
        const c = img.px[v * img.l + u];
        if (c !== 0) pixels[yy * W + xx] = c;
      }
    }
  }
}
