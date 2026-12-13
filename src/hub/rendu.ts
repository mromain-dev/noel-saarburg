/**
 * L'image de la chambre (docs/hub.md), sans Phaser : le décor dessiné par code, gris tant que les haltes ne sont pas
 * faites, et ce qui bouge par-dessus. Le décor et sa carte des choses sont faits une fois par heure ; chaque image
 * ne fait que mêler le gris et la couleur, puis poser les effets (la neige, les lueurs : libres en couleurs).
 */
import { bayer } from '../gfx/palette';
import { glyphPixels } from '../gfx/glyphs';
import { type Halte, type Progression, estFaite, heure, jeuFini } from '../jeu/progression';
import { ELEMENTS, type Element, enCouleur, numeroDe, retoursDuRegard } from './couleurs';
import { BALANCOIRE, CHAT, GUIRLANDE, HAUTEUR, HEURES, LAMPES, LARGEUR, POSTE, type Rgb, TEINTES_DE_LA_GUIRLANDE, TOUPIE, type Toile, VITRES, chambre, hasard, hex } from './dessins';
import { CHOSES, DUREES_DE_LA_CHAMBRE, type EtatDeLaChambre, RECTS } from './etat';

const W = 320;
const H = 256;

/** Ce que l'image montre. L'écran de la chambre et le regard du passage la remplissent chacun à sa façon. */
export interface VueDeLaChambre {
  progression: Progression;
  /** Les pas depuis le début : tout ce qui bouge en vient. */
  pas: number;
  /** Le rang de la chose sous le curseur, ou null : pas de curseur. */
  curseur: number | null;
  journal: readonly string[];
  /** Ces choses sont en train de reprendre leurs couleurs : `part` va de 0 (grises) à 1 (en couleur). */
  retours?: { elements: readonly Element[]; part: number };
  /** L'éclat blanc autour d'un point : au-delà du rayon (`dehors`) ou en deçà, tout est blanc. */
  eclat?: { x: number; y: number; rayon: number; dehors: boolean };
  /** Le noir qui tombe, de 0 à 1. */
  noir?: number;
}

const OR = hex('#ffcc44');
const BLANC = hex('#eeeeff');
const NUIT = hex('#0a0820');

/** Les points d'une lettre, gardés : la police ne se relit pas à chaque image. */
const LETTRES_GARDEES = new Map<string, readonly (readonly [number, number])[]>();
function lettre(ch: string): readonly (readonly [number, number])[] {
  let points = LETTRES_GARDEES.get(ch);
  if (!points) LETTRES_GARDEES.set(ch, (points = glyphPixels(ch)));
  return points;
}

export class RenduDeLaChambre {
  private toile: Toile | null = null;
  private cle = '';
  /** Le décor en gris, un peu bleu, comme une photo de nuit : 32 clartés. */
  private readonly gris = new Uint8Array(LARGEUR * HAUTEUR * 3);
  private readonly poids = new Float32Array(ELEMENTS.length);
  private px: Uint8ClampedArray | Uint8Array = new Uint8Array(0);

  /** Le décor de cette heure et de ces traces, refait seulement s'il change. */
  private decor(p: Progression): Toile {
    const h = heure(p);
    const traces = { dinosaureCouche: estFaite(p, 'plaine'), navetteAuRebord: estFaite(p, 'evasion') };
    const cle = `${h}:${traces.dinosaureCouche}:${traces.navetteAuRebord}`;
    if (this.toile && cle === this.cle) return this.toile;
    const t = chambre(h, traces);
    for (let i = 0; i < LARGEUR * HAUTEUR; i++) {
      const clarte = Math.round(((0.299 * t.rgb[i * 3] + 0.587 * t.rgb[i * 3 + 1] + 0.114 * t.rgb[i * 3 + 2]) / 255) * 31) / 31;
      this.gris[i * 3] = Math.round(clarte * 226);
      this.gris[i * 3 + 1] = Math.round(clarte * 232);
      this.gris[i * 3 + 2] = Math.round(8 + clarte * 247);
    }
    this.cle = cle;
    return (this.toile = t);
  }

  private poser(x: number, y: number, c: Rgb, part = 1): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    const px = this.px;
    px[o] += (c[0] - px[o]) * part;
    px[o + 1] += (c[1] - px[o + 1]) * part;
    px[o + 2] += (c[2] - px[o + 2]) * part;
  }

  /** Pose un point seulement sur la vue par la fenêtre : rien ne passe devant la croisée. */
  private poserDehors(t: Toile, x: number, y: number, c: Rgb, part = 1): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < VITRES.x || y < VITRES.y || x >= VITRES.x + VITRES.largeur || y >= VITRES.y + VITRES.hauteur) return;
    if (t.proprio[y * LARGEUR + x] !== 0) return;
    this.poser(x, y, c, part);
  }

  private ecrire(texte: string, x: number, y: number, c: Rgb): void {
    let i = 0;
    for (const ch of texte.replace(/[’‘]/g, "'").toUpperCase()) {
      for (const [gx, gy] of lettre(ch)) {
        this.poser(x + i * 6 + gx + 1, y + gy + 1, NUIT);
        this.poser(x + i * 6 + gx, y + gy, c);
      }
      i++;
    }
  }

  /** Dessine la chambre dans `rgba` (320 × 256 × 4). */
  dessiner(v: VueDeLaChambre, rgba: Uint8ClampedArray | Uint8Array): void {
    this.px = rgba;
    const p = v.progression;
    const t = this.decor(p);
    const h = heure(p);
    const temps = v.pas / 50;
    // Le poids de la couleur pour chaque chose : 0, grise ; 1, en couleur ; entre les deux, elle revient.
    const poids = this.poids;
    for (let k = 0; k < ELEMENTS.length; k++) poids[k] = enCouleur(p, ELEMENTS[k]) ? 1 : 0;
    if (v.retours) for (const e of v.retours.elements) poids[numeroDe(e)] = Math.max(0, Math.min(1, v.retours.part));
    const gris = this.gris;
    for (let i = 0; i < LARGEUR * HAUTEUR; i++) {
      const w = poids[t.proprio[i]];
      const o = i * 4;
      const s = i * 3;
      rgba[o] = gris[s] + (t.rgb[s] - gris[s]) * w;
      rgba[o + 1] = gris[s + 1] + (t.rgb[s + 1] - gris[s + 1]) * w;
      rgba[o + 2] = gris[s + 2] + (t.rgb[s + 2] - gris[s + 2]) * w;
      rgba[o + 3] = 255;
    }

    // Dehors : la neige qui tombe, les sièges de la balançoire, parfois une étoile filante.
    const dehors = HEURES[h];
    const { x: bx, y: by } = BALANCOIRE;
    const sombre = hex(dehors.arbre);
    // Au matin, un siège se balance plus fort que l'autre, comme si quelqu'un venait d'en descendre.
    const elans = h === 3 ? [1.2, 4.5] : [2, 1.2];
    [12, 24].forEach((k, n) => {
      const d = Math.round(Math.sin(temps * (n ? 1.1 : 1.4) + n * 1.7) * elans[n]);
      for (let j = 0; j <= 17; j++) {
        const dx = Math.round((d * j) / 17);
        this.poserDehors(t, bx + k + dx, by - 25 + j, sombre);
        this.poserDehors(t, bx + k + 4 + dx, by - 25 + j, sombre);
      }
      for (let i = -1; i < 6; i++) for (let j = 0; j < 2; j++) this.poserDehors(t, bx + k + d + i, by - 8 + j, [42, 42, 58]);
    });
    if (dehors.neige) {
      for (let k = 0; k < 54; k++) {
        const vitesse = 9 + hasard(k + 400) * 14;
        const x = VITRES.x + ((hasard(k + 200) * VITRES.largeur + Math.sin(temps * 0.8 + k) * 3 + VITRES.largeur) % VITRES.largeur);
        const y = VITRES.y + ((hasard(k + 300) * VITRES.hauteur + temps * vitesse) % VITRES.hauteur);
        this.poserDehors(t, x, y, BLANC, 0.55 + hasard(k) * 0.45);
      }
    }
    if (h < 2) {
      // Rare : une étoile filante, une demi-seconde toutes les quarante secondes environ.
      const tour = v.pas % 2000;
      if (tour >= 1500 && tour < 1525) {
        const u = (tour - 1500) / 25;
        for (let q = 0; q < 7; q++) this.poserDehors(t, VITRES.x + 20 + u * 46 - q * 2, VITRES.y + 6 + u * 14 - q * 0.6, BLANC, (1 - q / 7) * (1 - u * 0.5));
      }
    }

    // La guirlande : quatre teintes qui tournent, une fois la fenêtre revenue. Avant, elle est éteinte et grise.
    const guirlande = poids[numeroDe('fenetre')];
    if (guirlande > 0) {
      const tourne = Math.floor(temps * 2);
      GUIRLANDE.forEach(([gx, gy], k) => {
        const c = TEINTES_DE_LA_GUIRLANDE[(k + tourne) % 4];
        const fort = (k + tourne) % 2 ? 1 : 0.7;
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) this.poser(gx + i, gy + j, c, guirlande * fort);
      });
    }

    // Les deux lampes de chevet : un halo doré qui tremble d'un cran, une fois la plaine faite.
    const lampes = poids[numeroDe('lampes')];
    if (lampes > 0) {
      const tremble = (Math.floor(temps * 6) * 7) % 5 === 0 ? 0.9 : 1;
      for (const [lx, ly] of LAMPES) {
        for (let dy = -30; dy <= 30; dy++)
          for (let dx = -34; dx <= 34; dx++) {
            const d = Math.hypot(dx, dy * 1.15) / 34;
            if (d >= 1) continue;
            this.poser(lx + dx, ly + 2 + dy, [255, 214, 120], (1 - d) ** 2 * 0.5 * lampes * tremble);
          }
      }
    }

    // Tant que les lampes sont éteintes, quelques flocons tombent dans la chambre, très lentement. Personne ne s'en étonne.
    const froid = jeuFini(p) ? 0 : 1 - lampes;
    if (froid > 0) {
      for (let k = 0; k < 18; k++) {
        const x = Math.floor((hasard(k + 600) * LARGEUR + Math.sin(temps * 0.5 + k * 2.1) * 5 + LARGEUR) % LARGEUR);
        const y = Math.floor((hasard(k + 700) * 200 + temps * (5 + hasard(k + 800) * 5)) % 200);
        if (t.proprio[y * LARGEUR + x] === 0) continue;
        // Chacun fond avant de toucher le parquet.
        this.poser(x, y, BLANC, 0.5 * froid * Math.min(1, (200 - y) / 40));
      }
    }

    // Le poste qui appelle : son cadran s'allume, son aiguille tremble, des ondes dorées montent. C'est la seule
    // lumière de la chambre grise : elle mène au poste.
    if (!jeuFini(p)) {
      const { x: px0, y: py0 } = POSTE;
      for (let i = 0; i < 18; i++) for (let j = 0; j < 5; j++) this.poser(px0 + 5 + i, py0 + 14 + j, [255, 190, 90], 0.35 + 0.15 * Math.sin(temps * 9 + i));
      const aiguille = px0 + 13 + Math.round(Math.sin(temps * 13) * 1.2 + Math.sin(temps * 3.1) * 2);
      for (let j = 0; j < 5; j++) this.poser(aiguille, py0 + 14 + j, [255, 60, 70]);
      for (let n = 0; n < 3; n++) {
        const rayon = ((temps * 9 + n * 9) % 27) + 4;
        const force = 1 - rayon / 31;
        for (let a = -1.25; a <= 1.25; a += 0.09) {
          const ox = Math.round(px0 + 14 + Math.sin(a) * rayon * 1.25);
          const oy = Math.round(py0 - 1 - Math.cos(a) * rayon * 0.75);
          if (bayer(ox, oy) < 0.6) this.poser(ox, oy, OR, force * 0.9);
        }
      }
    }

    // Le chat cligne des yeux.
    if (v.pas % 230 < 7) for (const dx of [-8, -1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) this.poser(CHAT.x + dx + i, CHAT.y - 24 + j, j === 2 ? [20, 20, 28] : [74, 74, 90]);

    // La toupie éveillée tourne encore, tout doucement : un reflet passe sur ses bandes.
    const toupie = poids[numeroDe('toupie')];
    if (toupie > 0) {
      const reflet = Math.round(Math.sin(temps * 5) * 4);
      this.poser(TOUPIE.x + reflet, TOUPIE.y - 8, [255, 255, 255], toupie);
      this.poser(TOUPIE.x + reflet, TOUPIE.y - 6, [255, 255, 255], toupie * 0.6);
    }

    // Le curseur : quatre coins dorés qui clignotent.
    if (v.curseur !== null && Math.floor(v.pas / 16) % 2 === 0) {
      const r = RECTS[CHOSES[v.curseur]];
      const x1 = r.x + r.largeur - 1;
      const y1 = Math.min(HAUTEUR - 1, r.y + r.hauteur - 1);
      for (let k = 0; k < 6; k++) {
        for (const [cx, cy, sx, sy] of [[r.x, r.y, 1, 1], [x1, r.y, -1, 1], [r.x, y1, 1, -1], [x1, y1, -1, -1]] as const) {
          this.poser(cx + k * sx, cy, OR);
          this.poser(cx, cy + k * sy, OR);
        }
      }
    }

    // L'éclat blanc : la chambre sort du blanc depuis la fenêtre, ou y retourne depuis le poste. En tramage.
    if (v.eclat) {
      const { x: ex, y: ey, rayon, dehors: auDela } = v.eclat;
      for (let y = 0; y < HAUTEUR; y++)
        for (let x = 0; x < LARGEUR; x++) {
          const d = Math.hypot(x - ex, y - ey) + (bayer(x, y) - 0.5) * 36;
          if (auDela ? d > rayon : d < rayon) {
            const o = (y * W + x) * 4;
            rgba[o] = rgba[o + 1] = rgba[o + 2] = 255;
          }
        }
    }

    // La bande du journal : deux lignes, la dernière en or.
    for (let y = HAUTEUR; y < H; y++)
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const c = y === HAUTEUR ? OR : NUIT;
        rgba[o] = c[0];
        rgba[o + 1] = c[1];
        rgba[o + 2] = c[2];
        rgba[o + 3] = 255;
      }
    v.journal.slice(-2).forEach((ligne, k, lignes) => this.ecrire(ligne, 1, HAUTEUR + 5 + k * 13, k === lignes.length - 1 ? OR : BLANC));

    if (v.noir) {
      const garde = 1 - Math.max(0, Math.min(1, v.noir));
      for (let o = 0; o < W * H * 4; o += 4) {
        rgba[o] *= garde;
        rgba[o + 1] *= garde;
        rgba[o + 2] *= garde;
      }
    }
  }
}

/** Le plus grand rayon de l'éclat : il couvre tout l'écran. */
const RAYON = 300;

/** Ce que l'écran de la chambre montre, d'après son état. */
export function vueDeLaChambre(e: EtatDeLaChambre): VueDeLaChambre {
  const v: VueDeLaChambre = { progression: e.progression, pas: e.pas, curseur: e.mode === 'chambre' ? e.curseur : null, journal: e.journal };
  if (e.mode === 'arrivee') {
    // De la fenêtre vers les bords.
    v.eclat = { x: VITRES.x + VITRES.largeur / 2, y: VITRES.y + VITRES.hauteur / 2, rayon: (e.depuis / DUREES_DE_LA_CHAMBRE.arrivee) ** 1.5 * RAYON, dehors: true };
  } else if ((e.mode === 'depart' || e.mode === 'parti') && e.depart) {
    const r = RECTS[e.depart.chose];
    const part = e.mode === 'parti' ? 1 : e.depuis / DUREES_DE_LA_CHAMBRE.depart;
    v.eclat = { x: r.x + r.largeur / 2, y: r.y + r.hauteur / 2, rayon: part ** 1.6 * (RAYON + 40), dehors: false };
  } else if (e.mode === 'retour' || e.mode === 'quitte') {
    v.noir = e.mode === 'quitte' ? 1 : e.depuis / DUREES_DE_LA_CHAMBRE.retour;
  }
  return v;
}

/**
 * Le regard de trois secondes après une épreuve (docs/hub.md) : la chambre sans commandes, et ce que les haltes
 * finies ont rendu reprend ses couleurs, en fondu. `pas` : les pas depuis le début du regard.
 */
export function vueDuRegard(progression: Progression, de: Halte, existe: (halte: Halte) => boolean, pas: number): VueDeLaChambre {
  return {
    progression,
    pas: pas + 4000,
    curseur: null,
    journal: [],
    retours: { elements: retoursDuRegard(de, existe), part: (pas - 35) / 60 },
    noir: Math.max(0, 1 - pas / 12),
  };
}
