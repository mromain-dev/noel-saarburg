/**
 * L'image de la chambre (docs/hub.md), sans Phaser : le décor dessiné par code, gris tant que les haltes ne sont pas
 * faites, et ce qui bouge par-dessus. Le décor et sa carte des choses sont faits une fois par heure ; chaque image
 * ne fait que mêler le gris et la couleur, puis poser les effets (la neige, les lueurs : libres en couleurs).
 */
import { bayer } from '../gfx/palette';
import { glyphPixels } from '../gfx/glyphs';
import { type Halte, type Progression, estFaite, heure, jeuFini } from '../jeu/progression';
import { ELEMENTS, type Element, enCouleur, numeroDe, retoursDuRegard } from './couleurs';
import { HAUTEUR, HEURES, LARGEUR, type Plan, type Rgb, TEINTES_DE_LA_GUIRLANDE, type Toile, type Traces, hasard, hex, planParCode } from './dessins';
import { CHOSES, DUREES_DE_LA_CHAMBRE, type EtatDeLaChambre } from './etat';
import { type ImagesDeLaChambre, planEnImages } from './images';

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
  eclat?: { depuis: 'fenetre' | 'poste' | 'toupie' | 'dinosaure' | 'navette' | 'chat'; rayon: number; dehors: boolean };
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
  private leplan: Plan | null = null;
  private cle = '';
  /** Le décor en gris, un peu bleu, comme une photo de nuit : 32 clartés. */
  private readonly gris = new Uint8Array(LARGEUR * HAUTEUR * 3);
  private readonly poids = new Float32Array(ELEMENTS.length);
  private px: Uint8ClampedArray | Uint8Array = new Uint8Array(0);

  /** `images` : les images de la chambre (assets/hub/), si elles sont là ; sans elles, la chambre est dessinée par code. */
  constructor(private readonly images: ImagesDeLaChambre | null = null) {}

  /** Le plan montré : ses rectangles servent aussi au toucher. */
  plan(p: Progression): Plan {
    return this.decor(p);
  }

  /** Le décor de cette heure et de ces traces, refait seulement s'il change. */
  private decor(p: Progression): Plan {
    const h = heure(p);
    const traces: Traces = { dinosaureCouche: estFaite(p, 'plaine'), navetteAuRebord: estFaite(p, 'evasion') };
    const cle = `${h}:${traces.dinosaureCouche}:${traces.navetteAuRebord}`;
    if (this.leplan && cle === this.cle) return this.leplan;
    const plan = this.images?.chambre ? planEnImages(this.images, h, traces) : planParCode(h, traces);
    const t = plan.toile;
    for (let i = 0; i < LARGEUR * HAUTEUR; i++) {
      const clarte = Math.round(((0.299 * t.rgb[i * 3] + 0.587 * t.rgb[i * 3 + 1] + 0.114 * t.rgb[i * 3 + 2]) / 255) * 31) / 31;
      this.gris[i * 3] = Math.round(clarte * 226);
      this.gris[i * 3 + 1] = Math.round(clarte * 232);
      this.gris[i * 3 + 2] = Math.round(8 + clarte * 247);
    }
    this.cle = cle;
    return (this.leplan = plan);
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
    if (x < 0 || y < 0 || x >= LARGEUR || y >= HAUTEUR) return;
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
    const plan = this.decor(p);
    const t = plan.toile;
    const VITRES = plan.vitres;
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
    const sombre = hex(dehors.arbre);
    // Au matin, un siège se balance plus fort que l'autre, comme si quelqu'un venait d'en descendre.
    plan.sieges.forEach((siege, n) => {
      const elan = (h === 3 ? [0.08, 0.3] : [0.13, 0.08])[n % 2];
      const angle = Math.sin(temps * siege.rythme + siege.phase) * elan;
      const d = Math.round(Math.sin(angle) * siege.longueur);
      const bas = Math.round(Math.cos(angle) * siege.longueur);
      for (let j = 0; j <= bas; j++) {
        const dx = Math.round((d * j) / Math.max(1, bas));
        this.poserDehors(t, siege.x + dx, siege.y + j, sombre);
        if (siege.ecart) this.poserDehors(t, siege.x + siege.ecart + dx, siege.y + j, sombre);
      }
      for (let i = -2; i <= siege.ecart + 2; i++) {
        this.poserDehors(t, siege.x + d + i, siege.y + bas, [42, 42, 58]);
        this.poserDehors(t, siege.x + d + i, siege.y + bas + 1, [30, 30, 60]);
      }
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
      const taille = plan.tailleDesAmpoules;
      for (const [gx, gy, k] of plan.ampoules) {
        const c = TEINTES_DE_LA_GUIRLANDE[(k + tourne) % 4];
        const fort = (k + tourne) % 2 ? 1 : 0.7;
        for (let j = 0; j < taille; j++) for (let i = 0; i < taille; i++) this.poser(gx + i, gy + j, c, guirlande * fort);
      }
    }

    // Les deux lampes de chevet : un halo doré qui tremble d'un cran, une fois la plaine faite.
    const lampes = poids[numeroDe('lampes')];
    if (lampes > 0) {
      const tremble = (Math.floor(temps * 6) * 7) % 5 === 0 ? 0.9 : 1;
      for (const [lx, ly] of plan.lampes) {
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
      const cadran = plan.cadran;
      if (cadran) {
        for (let i = 0; i < cadran.largeur; i++) for (let j = 0; j < cadran.hauteur; j++) this.poser(cadran.x + i, cadran.y + j, [255, 190, 90], 0.35 + 0.15 * Math.sin(temps * 9 + i));
        const aiguille = cadran.x + Math.floor(cadran.largeur / 2) + Math.round(Math.sin(temps * 13) * 1.2 + Math.sin(temps * 3.1) * 2);
        for (let j = 0; j < cadran.hauteur; j++) this.poser(aiguille, cadran.y + j, [255, 60, 70]);
      }
      const [ox0, oy0] = plan.ondes;
      for (let n = 0; n < 3; n++) {
        const rayon = ((temps * 9 + n * 9) % 27) + 4;
        const force = 1 - rayon / 31;
        for (let a = -1.25; a <= 1.25; a += 0.09) {
          const ox = Math.round(ox0 + Math.sin(a) * rayon * 1.25);
          const oy = Math.round(oy0 - Math.cos(a) * rayon * 0.75);
          if (bayer(ox, oy) < 0.6) this.poser(ox, oy, OR, force * 0.9);
        }
      }
    }

    // Le chat cligne des yeux.
    if (v.pas % 230 < 7) for (const [x, y, c] of plan.paupieres) this.poser(x, y, c);

    // La toupie éveillée tourne encore, tout doucement : un reflet passe sur ses bandes.
    const toupie = poids[numeroDe('toupie')];
    if (toupie > 0) {
      const reflet = Math.round(Math.sin(temps * 5) * 4);
      this.poser(plan.toupie[0] + reflet, plan.toupie[1] - 8, [255, 255, 255], toupie);
      this.poser(plan.toupie[0] + reflet, plan.toupie[1] - 6, [255, 255, 255], toupie * 0.6);
    }

    // Le curseur : quatre coins dorés qui clignotent.
    if (v.curseur !== null && Math.floor(v.pas / 16) % 2 === 0) {
      const r = plan.rects[CHOSES[v.curseur]];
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
      const { rayon, dehors: auDela } = v.eclat;
      const centre = plan.rects[v.eclat.depuis];
      const ex = centre.x + centre.largeur / 2;
      const ey = centre.y + centre.hauteur / 2;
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
    v.eclat = { depuis: 'fenetre', rayon: (e.depuis / DUREES_DE_LA_CHAMBRE.arrivee) ** 1.5 * RAYON, dehors: true };
  } else if ((e.mode === 'depart' || e.mode === 'parti') && e.depart) {
    const part = e.mode === 'parti' ? 1 : e.depuis / DUREES_DE_LA_CHAMBRE.depart;
    v.eclat = { depuis: e.depart.chose as 'poste', rayon: part ** 1.6 * (RAYON + 40), dehors: false };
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
