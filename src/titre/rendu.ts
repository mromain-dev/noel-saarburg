import { emballer, emballerLesTeintes, vue32 } from '../gfx/tampon';
import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import { poseur } from '../vectoriel/moteur';
import { NOMBRE_D_ETOILES, etoile, teinteDEtoile, vitesse } from './etoiles';
import { type NeigeQuiTient, pixelsDePresente } from './neige';
import { Polygones } from './polygones';
import type { DecorDuJeu } from '../titre3d/decor';
import { type PlaceDeLettre, eclair, etatDeLettre, onde, origineDuLogo, reflet, tempsDImpact, tremblement } from './lettres';

/** Les seuils de la trame de Bayer, ligne par ligne (les mêmes nombres que `bayer`). */
const TRAME = [0, 1, 2, 3].map((y) => Float64Array.from([0, 1, 2, 3], (x) => bayer(x, y)));
/** Les trois directions de la maille de l'onde : 0, 60 et 120 degrés. */
const COS_DE_LA_MAILLE = Float64Array.from([0, 60, 120], (a) => Math.cos((a * Math.PI) / 180));
const SIN_DE_LA_MAILLE = Float64Array.from([0, 60, 120], (a) => Math.sin((a * Math.PI) / 180));

/**
 * L'image de la séquence titre du studio au temps t (secondes depuis le début de la musique), sans Phaser.
 * Du fond vers l'avant : le noir, la nébuleuse peinte (2D, elle dérive et apparaît quand on ralentit),
 * les étoiles en 3D (traînées pendant le vol rapide), les lettres en vol puis en place, les ondes des chocs
 * sur la barrière invisible, l'éclair du dernier S, le reflet qui balaie le logo.
 * Le décor du jeu, en polygones, passe derrière les lettres, puis devant (polygones.ts).
 * À la fin : la neige qui tombe et tient sur les lettres, et « PRÉSENTE » qui s'écrit sous le logo (neige.ts).
 */

export interface LettreDuLogo {
  place: PlaceDeLettre;
  image: ImageIndexee;
}

/** Le logo peint, dans l'unité de la version en 3D (`PLACES`, src/titre3d/glyphes.ts). */
const PIXELS_PAR_UNITE = 46;

const FOND = rgb('#02030c');
const ONDE = rgb('#88eeff');
const MAILLE = rgb('#66bbff');
const BLANC = rgb('#ffffff');
const REFLET = rgb('#ccddff');
const TEXTE = rgb('#aabbee');
const NEIGE = rgb('#eeeeff');
const NEIGE_LOIN = rgb('#8899cc');

export class RenduDuTitre {
  private readonly teintesNebuleuse: Rgb[];
  private readonly teintesLettres: Rgb[][];
  private readonly logo: { x: number; y: number; largeur: number; hauteur: number };
  private readonly polygones: Polygones | null;

  /** `decor` : ce que le jeu fait passer autour du logo (rien sur la page à part). */
  constructor(
    readonly nebuleuse: ImageIndexee,
    readonly lettres: readonly LettreDuLogo[],
    decor: DecorDuJeu | null = null,
  ) {
    // La nébuleuse, un peu assombrie : le logo doit ressortir devant elle.
    this.teintesNebuleuse = nebuleuse.palette.map((c) => rgb(c).map((v) => Math.round(v * 0.8)) as unknown as Rgb);
    this.teintesLettres = lettres.map((l) => l.image.palette.map(rgb));
    const largeur = Math.max(...lettres.map((l) => l.place.x + l.place.largeur));
    const hauteur = Math.max(...lettres.map((l) => l.place.y + l.place.hauteur));
    this.logo = { ...origineDuLogo(largeur, hauteur), largeur, hauteur };
    this.polygones = decor && new Polygones(decor, W, H, this.logo.x + largeur / 2, this.logo.y + hauteur / 2, PIXELS_PAR_UNITE);
  }

  /** Vrai si le pixel de l'écran est sur une lettre du logo en place : la neige s'y pose. */
  estLettre(x: number, y: number): boolean {
    const lx = x - this.logo.x;
    const ly = y - this.logo.y;
    for (const { place, image } of this.lettres) {
      const ix = lx - place.x;
      const iy = ly - place.y;
      if (ix < 0 || iy < 0 || ix >= image.largeur || iy >= image.hauteur) continue;
      if (image.registres[iy * image.largeur + ix] !== TRANSPARENT) return true;
    }
    return false;
  }

  /** Le centre d'une lettre une fois en place, à l'écran. */
  centre(i: number): { x: number; y: number } {
    const p = this.lettres[i].place;
    return { x: this.logo.x + p.x + p.largeur / 2, y: this.logo.y + p.y + p.hauteur / 2 };
  }

  /**
   * Dessine l'instant t. `attente` : avant le lancement, les étoiles dérivent lentement, la nébuleuse est voilée
   * et une invite clignote. `neige` : la neige de la fin, si elle a commencé. `presente` : la ligne de partition où « PRÉSENTE »
   * commence à s'écrire sous le logo (dans un jeu ; null sur la page à part, où la séquence tourne sans fin).
   * `invite` : montrer l'invite pendant l'attente.
   */
  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array, attente = false, neige: NeigeQuiTient | null = null, presente: number | null = null, invite = true): void {
    const poser = poseur(sortie, W, H);
    const choc = attente ? { x: 0, y: 0 } : tremblement(t);

    // Le fond, puis la nébuleuse : elle dérive doucement et sort du noir, en tramage, quand le vol ralentit.
    const visible = attente ? 0.3 : Math.min(1, Math.max(0, (t - 1.2) / 2.5));
    const neb = this.nebuleuse;
    const decalage = Math.round((neb.largeur - W) / 2 + Math.sin(t * 0.06) * 40);
    const s32 = vue32(sortie);
    if (s32) {
      // Le chemin rapide : un pixel écrit d'un coup (src/gfx/tampon.ts), ligne par ligne, à l'image près.
      const fond = emballer(FOND, sortie);
      const t32 = emballerLesTeintes(this.teintesNebuleuse, sortie);
      for (let y = 0; y < H; y++) this.fondDeLaLigne(s32, t32, fond, y, y - choc.y, decalage - choc.x, visible);
    }
    for (let y = s32 ? H : 0; y < H; y++) {
      const sy = y - choc.y;
      for (let x = 0; x < W; x++) {
        const sx = x + decalage - choc.x;
        let c: Rgb = FOND;
        if (sy >= 0 && sy < neb.hauteur && sx >= 0 && sx < neb.largeur && bayer(x, y) < visible) c = this.teintesNebuleuse[neb.registres[sy * neb.largeur + sx]];
        poser(x, y, c);
      }
    }

    // Les étoiles en 3D : plus proches, plus claires et plus grosses ; en vol rapide, des traînées.
    const cx = W / 2 + choc.x;
    const cy = H / 2 + choc.y;
    const v = attente ? 0.09 : vitesse(t);
    for (let i = 0; i < NOMBRE_D_ETOILES; i++) {
      const e = etoile(i, t, cx, cy);
      if (!e || e.x < -40 || e.x > W + 40 || e.y < -40 || e.y > H + 40) continue;
      const c = teinteDEtoile(i, e.z);
      const trainee = Math.min(0.9, e.z + Math.abs(v) * 0.045);
      if (Math.abs(v) > 0.5) {
        const k = e.z / trainee;
        const x2 = cx + (e.x - cx) * k;
        const y2 = cy + (e.y - cy) * k;
        const n = Math.ceil(Math.hypot(e.x - x2, e.y - y2));
        for (let s = 0; s <= n; s++) poser(Math.round(x2 + ((e.x - x2) * s) / Math.max(1, n)), Math.round(y2 + ((e.y - y2) * s) / Math.max(1, n)), teinteDEtoile(i, e.z + (trainee - e.z) * (1 - s / Math.max(1, n))));
      }
      const xi = Math.round(e.x);
      const yi = Math.round(e.y);
      poser(xi, yi, c);
      if (e.z < 0.3) {
        poser(xi + 1, yi, c);
        poser(xi, yi + 1, c);
        poser(xi + 1, yi + 1, c);
      }
    }

    if (attente) {
      if (invite) this.invite(t, poser);
      return;
    }

    this.polygones?.plateau.placer(t);
    this.polygones?.dessiner(sortie, false, choc.x, choc.y);

    // Les lettres : les plus lointaines d'abord, celles en place à la fin.
    const etats = this.lettres
      .map((_, i) => {
        const c = this.centre(i);
        return { i, e: etatDeLettre(i, t, c.x + choc.x, c.y + choc.y) };
      })
      .filter((l) => l.e)
      .sort((a, b) => b.e!.z - a.e!.z);
    const r = reflet(t, this.logo.largeur);
    for (const { i, e } of etats) this.lettre(i, e!, r, poser);

    // Les ondes des chocs : un anneau de lumière qui s'élargit, et dans son sillage la maille de la barrière.
    this.lettres.forEach((_, i) => {
      const grande = i === this.lettres.length - 1;
      const { rayon, force } = onde(t - tempsDImpact(i), grande);
      if (force <= 0) return;
      const c = this.centre(i);
      this.anneau(c.x + choc.x, c.y + choc.y, rayon, force, poser);
    });

    // La neige : les flocons qui tombent, puis celle qui tient sur le dessus des lettres.
    if (neige) {
      for (const f of neige.flocons) {
        const p = neige.position(f);
        if (p.y >= 0) poser(p.x + choc.x, p.y + choc.y, neige.proche(f) ? NEIGE : NEIGE_LOIN);
      }
      for (let i = 0; i < W * H; i++) if (neige.posee[i]) poser((i % W) + choc.x, Math.floor(i / W) + choc.y, NEIGE);
    }
    this.polygones?.dessiner(sortie, true, choc.x, choc.y);
    // « PRÉSENTE », lettre par lettre.
    if (presente !== null) for (const p of pixelsDePresente(t, presente)) if (bayer(p.x, p.y) < p.presence) poser(p.x, p.y, NEIGE);

    // L'éclair blanc du dernier S.
    const e = eclair(t);
    if (e > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < e * 0.85) poser(x, y, BLANC);
  }

  /**
   * Une ligne du fond : la nébuleuse en tramage sur la nuit. `sy` : la ligne de la nébuleuse ; `dx` : son décalage.
   * Une fonction appelée par ligne : le navigateur la compile vite et bien (une grande boucle dans `dessiner`, appelée une
   * fois par image, tournait sans optimisation et jetait ses nombres).
   */
  private fondDeLaLigne(s32: Int32Array, t32: Int32Array, fond: number, y: number, sy: number, dx: number, visible: number): void {
    const { registres, largeur: nl, hauteur: nh } = this.nebuleuse;
    const o = y * W;
    if (sy < 0 || sy >= nh || visible <= 0) {
      s32.fill(fond, o, o + W);
      return;
    }
    const ligne = sy * nl + dx;
    const trame = TRAME[y & 3];
    for (let x = 0; x < W; x++) {
      const sx = x + dx;
      s32[o + x] = sx >= 0 && sx < nl && trame[x & 3] < visible ? t32[registres[ligne + x]] : fond;
    }
  }

  /** Une lettre, agrandie ou écrasée pixel par pixel (sans lissage), et le reflet qui la balaie. */
  private lettre(i: number, e: NonNullable<ReturnType<typeof etatDeLettre>>, r: number | null, poser: ReturnType<typeof poseur>): void {
    const { image, place } = this.lettres[i];
    const teintes = this.teintesLettres[i];
    const l = image.largeur * e.ex;
    const h = image.hauteur * e.ey;
    const x0 = Math.round(e.x - l / 2);
    const y0 = Math.round(e.y - h / 2);
    const x1 = Math.round(e.x + l / 2);
    const y1 = Math.round(e.y + h / 2);
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
      const sy = Math.min(image.hauteur - 1, Math.floor(((y - y0) / (y1 - y0)) * image.hauteur));
      for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
        const sx = Math.min(image.largeur - 1, Math.floor(((x - x0) / (x1 - x0)) * image.largeur));
        const reg = image.registres[sy * image.largeur + sx];
        if (reg === TRANSPARENT) continue;
        let c: Rgb = teintes[reg];
        if (r !== null && e.z === 1) {
          // Le reflet : une bande en diagonale, dans les coordonnées du logo.
          const d = place.x + sx + (place.y + sy) * 0.6 - r;
          if (d >= 0 && d < 3) c = BLANC;
          else if (d >= 3 && d < 7) c = REFLET;
        }
        poser(x, y, c);
      }
    }
  }

  /** L'onde d'un choc : l'anneau, et la maille de la barrière (un réseau de triangles) juste derrière lui. */
  private anneau(cx: number, cy: number, rayon: number, force: number, poser: ReturnType<typeof poseur>): void {
    const ext = rayon + 2;
    const int = Math.max(0, rayon - 26);
    for (let y = Math.max(0, Math.floor(cy - ext)); y < Math.min(H, Math.ceil(cy + ext)); y++) {
      for (let x = Math.max(0, Math.floor(cx - ext)); x < Math.min(W, Math.ceil(cx + ext)); x++) {
        const d = Math.hypot(x - cx, (y - cy) * 1.15);
        if (d > ext || d < int) continue;
        if (d >= rayon - 1.5) {
          if (bayer(x, y) < force) poser(x, y, ONDE);
          continue;
        }
        // La maille : trois directions (0, 60 et 120 degrés). Écrit sans tableau ni fonction : c'est chaque pixel de l'onde.
        let maille = false;
        for (let k = 0; k < 3 && !maille; k++) {
          const p = x * COS_DE_LA_MAILLE[k] + y * SIN_DE_LA_MAILLE[k];
          maille = ((p % 9) + 9) % 9 < 1;
        }
        const sillage = (d - int) / (rayon - int);
        if (maille && bayer(x, y) < force * (0.35 + 0.65 * sillage)) poser(x, y, MAILLE);
      }
    }
  }

  /** L'invite d'avant le lancement, qui clignote en bas de l'écran. */
  private invite(t: number, poser: ReturnType<typeof poseur>): void {
    if (Math.floor(t * 1.6) % 2 === 1) return;
    const texte = 'APPUIE POUR LANCER';
    const x0 = Math.round((W - texte.length * 6) / 2);
    [...texte].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch)) poser(x0 + i * 6 + gx, 214 + gy, TEXTE);
    });
  }
}
