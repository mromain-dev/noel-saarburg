import * as Phaser from 'phaser';
import type { PlaceDeLaManette } from '../core/cadre';
import { CELL_H, CELL_W, glyphPixels } from '../gfx/glyphs';
import {
  BOUTON,
  CLE_DES_REGLAGES,
  type Disposition,
  POIGNEE,
  type Places,
  type Reglage,
  type Reglages,
  TAILLE_MAX,
  TAILLE_MIN,
  appliquerLeReglage,
  reglageDe,
  relireLesReglages,
  TEINTES_DES_BOUTONS,
  type GenreDeCroix,
  type Rect,
  montrerLaManette,
  placerLesCommandes,
  poserLeStick,
  surUneVraieManette,
  tailleDeLaCroix,
  lireLaCroix,
  tenirLeBouton,
  toutLacher,
} from './manetteAEcran';

/**
 * La manette à l'écran, dans la page : la croix et les boutons dessinés en gros pixels dans les bandes noires,
 * les doigts qui les tiennent, et quand elle se montre. La logique est dans src/input/manetteAEcran.ts (testée).
 *
 * Elle se montre quand l'écran est une épreuve (`montrerLaManetteAEcran`) et qu'on joue au doigt :
 * sur un téléphone ou une tablette, dès le départ ; sinon, au premier toucher. Une touche du clavier
 * ou une vraie manette la cachent ; l'image reprend alors toute la place. L'adresse « ?tactile » la montre
 * aussi à la souris, pour l'essayer sur un ordinateur.
 */

/** Les couleurs du dessin : le givre, la nuit, et l'or chaud d'une lumière quand on appuie. */
const GIVRE: readonly [number, number, number] = [0xee, 0xee, 0xff];
const NUIT: readonly [number, number, number] = [0x10, 0x14, 0x3a];
const OR: readonly [number, number, number] = [0xff, 0xc8, 0x5a];

/** Le mot sous un bouton : l'or d'une lampe, qui s'éclaire quand on appuie, cerné de nuit pour se lire sur tout. */
const MOT: readonly [number, number, number] = [0xe3, 0x9b, 0x27];
const MOT_ALLUME: readonly [number, number, number] = [0xff, 0xe6, 0xa0];

// ——— Les images de la manette (assets/manette/, faites par `npm run manette`) ———

/**
 * Les images, écrites dans le code du jeu (des adresses « data: ») : aucune ne se charge à part, même sur un réseau lent.
 * Sans cela, la croix (un peu plus de 4 Ko) se chargeait seule, et la manette attendait qu'elle arrive.
 */
const URLS_DES_IMAGES = import.meta.glob<string>('../../assets/manette/*.png', { eager: true, import: 'default', query: '?inline' });

interface Pixels {
  l: number;
  h: number;
  data: Uint8ClampedArray;
}
/** Les images lues, par nom ; vide tant qu'elles ne sont pas toutes chargées : la manette est alors dessinée par code. */
const images = new Map<string, Pixels>();
let imagesPretes = false;

/** Charge les images une fois ; quand toutes sont là, les commandes se redessinent avec elles. */
function chargerLesImages(): void {
  const entrees = Object.entries(URLS_DES_IMAGES);
  const lues = new Map<string, Pixels>();
  let reste = entrees.length;
  for (const [chemin, url] of entrees) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        lues.set(chemin.replace(/^.*\/(.*)\.png$/, '$1'), { l: img.width, h: img.height, data: ctx.getImageData(0, 0, img.width, img.height).data });
      }
      if (--reste > 0) return;
      for (const [nom, p] of lues) images.set(nom, p);
      imagesPretes = true;
      for (const commande of commandes) commande.dessiner();
    };
    img.onerror = () => {
      reste--;
    };
    img.src = url;
  }
}

/** Le pixel (x, y) d'une image, ou null : hors d'elle, ou transparent. */
function pixelDe(nom: string, x: number, y: number): readonly [readonly [number, number, number], number] | null {
  const p = images.get(nom);
  if (!p || x < 0 || y < 0 || x >= p.l || y >= p.h) return null;
  const i = (y * p.l + x) * 4;
  return p.data[i + 3] ? [[p.data[i], p.data[i + 1], p.data[i + 2]], 255] : null;
}

/** Les branches de la croix que le pouce enfonce : une seule pour la ville, deux pour une diagonale des étangs. */
function branchesTenues(genre: GenreDeCroix): { haut: boolean; droite: boolean; bas: boolean; gauche: boolean } {
  const s = { x: 0, y: 0 };
  if (pouce.pose) lireLaCroix(genre, pouce.x, pouce.y, s);
  const seuil = 0.38;
  return { haut: s.y < -seuil, droite: s.x > seuil, bas: s.y > seuil, gauche: s.x < -seuil };
}

interface Commande {
  toile: HTMLCanvasElement;
  dessiner: () => void;
  /** Un doigt la tient : elle s'éclaire tout à fait. */
  tenue: () => boolean;
  /** Oublie les doigts posés : un doigt dont le navigateur n'a jamais dit qu'il s'était levé ne la tient plus. */
  oublier: () => void;
}

/** Tout lâcher, et oublier les doigts de chaque commande, puis redessiner. */
function toutOublier(): void {
  toutLacher();
  pouce.pose = false;
  for (const c of commandes) {
    c.oublier();
    c.dessiner();
  }
}

let jeu: Phaser.Game | null = null;
let calque: HTMLDivElement | null = null;
let recadrer: (() => void) | null = null;
/** L'écran qui demande la manette, et ce qu'il montre. */
let demandeur: Phaser.Scene | null = null;
let disposition: Disposition | null = null;
/** On joue au doigt. */
let auDoigt = false;
let alaSouris = false;
/** Ce qui est montré en ce moment. */
let montree = false;
let commandes: Commande[] = [];
/** Où le pouce prend la croix : une zone sans dessin, plus large qu'elle. */
let zoneCroix: HTMLDivElement | null = null;
let dessinee: Disposition | null = null;
/** Où est le pouce sur la croix (−1 à 1), pour le dessin. */
const pouce = { x: 0, y: 0, pose: false };
/** Les commandes qui couvrent l'image du jeu, dans l'ordre de `commandes` : à demi transparentes au repos. */
let surLImage: boolean[] = [];
/** Les commandes telles qu'elles sont posées en ce moment. */
let posees: Places | null = null;
/** Le nom de l'épreuve qui montre la manette (la clé de son écran) : le réglage se garde par épreuve. */
let epreuve = '';
/** Les réglages du joueur, relus de la mémoire du navigateur au lancement. */
let reglages: Reglages = {};
/** Le réglage en cours : la manette frémit, le jeu attend. null : on joue. */
let reglage: Reglage | null = null;
/** Le flocon qu'on tient une seconde pour régler la manette. */
let poignee: HTMLCanvasElement | null = null;
/** Le bouton pause, deux barres de givre à côté du flocon : il tient le bouton Start de la manette. */
let boutonPause: HTMLCanvasElement | null = null;
/** Le voile du réglage, qui prend les doigts, et ses deux plaques. */
let voile: HTMLDivElement | null = null;

/** Opacité d'une commande : à demi transparente sur l'image du jeu, sauf sous le doigt. */
function opacite(c: Commande): void {
  const i = commandes.indexOf(c);
  c.toile.style.opacity = surLImage[i] && !c.tenue() && !reglage ? '0.5' : '1';
}

/** Les commandes posées sur cette fenêtre, avec le réglage du joueur s'il y en a un pour cette épreuve et cette façon. */
function lesPlaces(vw: number, vh: number, dpr: number, jeuRect: Rect, d: Disposition): Places | null {
  const base = placerLesCommandes(vw, vh, dpr, jeuRect, d);
  if (!base) return null;
  const r = reglage ?? reglages[epreuve]?.[base.place];
  return r ? appliquerLeReglage(base, r, vw, vh, dpr) : base;
}

function garderLesReglages(): void {
  try {
    localStorage.setItem(CLE_DES_REGLAGES, JSON.stringify(reglages));
  } catch {
    /* mémoire pleine ou refusée : le réglage vaut pour cette fois */
  }
}

/** Le joueur joue-t-il au doigt (ni clavier, ni vraie manette) ? La notice montre alors les touches du doigt (src/notice/). */
export function joueAuDoigt(): boolean {
  return auDoigt;
}

/** La manette doit-elle être montrée ? Lu par le cadrage, qui garde alors de la place autour de l'image. */
function doitEtreMontree(): boolean {
  return disposition !== null && auDoigt;
}

/** Recalcule ce qui est montré ; si cela change, l'image se recadre (et la manette se place après elle). */
function mettreAJour(): void {
  const oui = doitEtreMontree();
  if (!oui && reglage) fermerLeReglage(null);
  if (oui === montree) return;
  montree = oui;
  montrerLaManette(oui);
  toutOublier();
  if (recadrer) recadrer();
  else placer(null);
}

/** Pose les commandes autour de l'image, une fois le cadre fait. */
function placer(_place: PlaceDeLaManette | null): void {
  if (!calque || !jeu) return;
  if (!montree || !disposition) {
    if (calque.style.display !== 'none') toutOublier();
    calque.style.display = 'none';
    return;
  }
  if (dessinee !== disposition) construire(disposition);
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const r = jeu.canvas.getBoundingClientRect();
  const jeuRect = { x: r.left, y: r.top, l: r.width, h: r.height };
  const places = lesPlaces(vw, vh, window.devicePixelRatio || 1, jeuRect, disposition);
  posees = places;
  if (!places) {
    // Pas la place : la manette se cache, et rien ne reste tenu.
    if (calque.style.display !== 'none') toutOublier();
    calque.style.display = 'none';
    return;
  }
  calque.style.display = 'block';
  const poser = (c: Commande, p: Rect) => {
    const s = c.toile.style;
    s.left = `${p.x}px`;
    s.top = `${p.y}px`;
    s.width = `${p.l}px`;
    s.height = `${p.h}px`;
  };
  poser(commandes[0], places.croix);
  if (zoneCroix) {
    const z = zoneCroix.style;
    z.left = `${places.zoneCroix.x}px`;
    z.top = `${places.zoneCroix.y}px`;
    z.width = `${places.zoneCroix.l}px`;
    z.height = `${places.zoneCroix.h}px`;
  }
  places.boutons.forEach((p, i) => poser(commandes[i + 1], p));
  if (poignee) {
    const s = poignee.style;
    s.left = `${places.poignee.x}px`;
    s.top = `${places.poignee.y}px`;
    s.width = `${places.poignee.l}px`;
    s.height = `${places.poignee.h}px`;
    // Le flocon se cache pendant le réglage : les plaques OK et COMME AVANT le remplacent.
    s.display = reglage ? 'none' : 'block';
  }
  if (boutonPause) {
    const s = boutonPause.style;
    s.left = `${places.pause.x}px`;
    s.top = `${places.pause.y}px`;
    s.width = `${places.pause.l}px`;
    s.height = `${places.pause.h}px`;
    s.display = reglage ? 'none' : 'block';
  }
  const croise = (a: Rect) => a.x < jeuRect.x + jeuRect.l && jeuRect.x < a.x + a.l && a.y < jeuRect.y + jeuRect.h && jeuRect.y < a.y + a.h;
  surLImage = [places.croix, ...places.boutons].map(croise);
  for (const c of commandes) opacite(c);
  if (voile) placerLesPlaques(places);
}

/** Une toile de `l` × `h` pixels du dessin, agrandie sans lissage. */
function toile(l: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  const s = c.style;
  s.position = 'absolute';
  s.imageRendering = 'pixelated';
  s.pointerEvents = 'auto';
  s.touchAction = 'none';
  s.setProperty('-webkit-touch-callout', 'none');
  c.addEventListener('contextmenu', (e) => e.preventDefault());
  return c;
}

/** Peint une toile pixel par pixel : `f` rend une couleur et son opacité (0 à 255), ou null pour laisser vide. */
function peindre(c: HTMLCanvasElement, f: (x: number, y: number) => readonly [readonly [number, number, number], number] | null): void {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(c.width, c.height);
  const d = img.data;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const p = f(x, y);
      if (!p) continue;
      const i = (y * c.width + x) * 4;
      d[i] = p[0][0];
      d[i + 1] = p[0][1];
      d[i + 2] = p[0][2];
      d[i + 3] = p[1];
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Les pixels allumés d'un mot, centré sur `cx`, en haut à `y`. */
function lettres(texte: string, cx: number, y: number): Set<number> {
  const allumes = new Set<number>();
  const x0 = Math.round(cx - (texte.length * CELL_W - 1) / 2);
  [...texte].forEach((ch, i) => {
    for (const [gx, gy] of glyphPixels(ch)) allumes.add((y + gy) * 1000 + x0 + i * CELL_W + gx);
  });
  return allumes;
}

/** Une flèche pleine, pointe vers (dx, dy), centrée en (cx, cy), de demi-largeur `t`. */
function dansLaFleche(x: number, y: number, cx: number, cy: number, dx: number, dy: number, t: number): boolean {
  // Le long de la flèche (a, de −t à t) et en travers (b) : un triangle qui s'affine vers la pointe.
  const a = (x - cx) * dx + (y - cy) * dy;
  const b = Math.abs((x - cx) * dy - (y - cy) * dx);
  return a >= -t && a <= t && b <= (t - a) / 2;
}

/** La croix en images : le bois au repos, et par-dessus, chaque branche enfoncée ; pour les courses, deux touches. */
function dessinerLaCroixEnImages(c: HTMLCanvasElement, genre: GenreDeCroix): void {
  const tenues = branchesTenues(genre);
  if (genre === 'horizontale') {
    const { l, h } = tailleDeLaCroix(genre);
    peindre(c, (x, y) => {
      if (x < h) return pixelDe(tenues.gauche ? 'gauche-enfoncee' : 'gauche', x, y);
      if (x >= l - h) return pixelDe(tenues.droite ? 'droite-enfoncee' : 'droite', x - (l - h), y);
      return null;
    });
    return;
  }
  const dessus = (['haut', 'droite', 'bas', 'gauche'] as const).filter((b) => tenues[b]).map((b) => `croix-${b}`);
  peindre(c, (x, y) => {
    for (const nom of dessus) {
      const p = pixelDe(nom, x, y);
      if (p) return p;
    }
    return pixelDe('croix', x, y);
  });
}

function dessinerLaCroix(c: HTMLCanvasElement, genre: GenreDeCroix): void {
  if (imagesPretes) {
    dessinerLaCroixEnImages(c, genre);
    return;
  }
  const { l, h } = tailleDeLaCroix(genre);
  const cx = (l - 1) / 2;
  const cy = (h - 1) / 2;
  if (genre === 'horizontale') {
    // Deux flèches côte à côte ; celle que le pouce tient s'allume.
    const cote = pouce.pose ? Math.sign(Math.round(pouce.x * 4)) : 0;
    peindre(c, (x, y) => {
      const droite = x > cx;
      const bx = droite ? (l * 3) / 4 - 0.5 : l / 4 - 0.5;
      const dx = Math.abs(x - bx);
      const dy = Math.abs(y - cy);
      // Une pastille aux coins arrondis.
      const coin = Math.max(0, dx - 11) ** 2 + Math.max(0, dy - 10) ** 2;
      if (coin > 16) return null;
      const allume = cote !== 0 && droite === cote > 0;
      if (coin > 6) return [GIVRE, allume ? 230 : 150];
      if (dansLaFleche(x, y, bx, cy, droite ? 1 : -1, 0, 7)) return [allume ? OR : GIVRE, allume ? 255 : 190];
      return [allume ? OR : NUIT, allume ? 150 : 120];
    });
    return;
  }
  const rayon = l / 2 - 1;
  if (genre === 'huit') {
    // Un stick : le socle, et la tête qui suit le pouce.
    const tx = cx + (pouce.pose ? pouce.x : 0) * 13;
    const ty = cy + (pouce.pose ? pouce.y : 0) * 13;
    peindre(c, (x, y) => {
      const r = Math.hypot(x - cx, y - cy);
      const t = Math.hypot(x - tx, y - ty);
      if (t <= 10) return t > 8.6 ? [GIVRE, 230] : [pouce.pose ? OR : GIVRE, pouce.pose ? 235 : 150];
      if (r > rayon) return null;
      if (r > rayon - 1.4) return [GIVRE, 150];
      return [NUIT, 110];
    });
    return;
  }
  // Quatre directions : une croix sur un socle rond, le bras tenu s'allume.
  const bras = pouce.pose ? (Math.abs(pouce.x) >= Math.abs(pouce.y) ? (pouce.x > 0.25 ? 'd' : pouce.x < -0.25 ? 'g' : '') : pouce.y > 0.25 ? 'b' : pouce.y < -0.25 ? 'h' : '') : '';
  peindre(c, (x, y) => {
    const r = Math.hypot(x - cx, y - cy);
    if (r > rayon) return null;
    const dx = x - cx;
    const dy = y - cy;
    const dansLaCroix = (Math.abs(dx) <= 7.5 && Math.abs(dy) <= rayon - 3) || (Math.abs(dy) <= 7.5 && Math.abs(dx) <= rayon - 3);
    if (!dansLaCroix) return r > rayon - 1.4 ? [GIVRE, 130] : [NUIT, 90];
    const ici = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'g') : dy > 0 ? 'b' : 'h';
    const allume = bras !== '' && ici === bras && Math.max(Math.abs(dx), Math.abs(dy)) > 7.5;
    const bord = (Math.abs(dx) > 6.5 && Math.abs(dy) > 7.5) || (Math.abs(dy) > 6.5 && Math.abs(dx) > 7.5) || Math.max(Math.abs(dx), Math.abs(dy)) > rayon - 4;
    const o = 15;
    const fleche =
      dansLaFleche(x, y, cx, cy - o, 0, -1, 5) || dansLaFleche(x, y, cx, cy + o, 0, 1, 5) || dansLaFleche(x, y, cx - o, cy, -1, 0, 5) || dansLaFleche(x, y, cx + o, cy, 1, 0, 5);
    if (bord) return [GIVRE, allume ? 240 : 170];
    if (fleche) return [allume ? OR : GIVRE, allume ? 255 : 200];
    return [allume ? OR : NUIT, allume ? 140 : 200];
  });
}

/**
 * Un bouton : en images, le verre serti de laiton sur son socle de bois, enfoncé et allumé quand on le tient ;
 * sinon, un rond dessiné par code. Dessous, ce qu'il fait, en or cerné de nuit.
 */
function dessinerLeBouton(c: HTMLCanvasElement, texte: string, tenu: boolean, rang: number): void {
  const cx = (BOUTON.l - 1) / 2;
  const mot = lettres(texte, cx, BOUTON.socle - 2);
  const cerne = new Set<number>();
  for (const k of mot) for (const v of [k - 1, k + 1, k - 1000, k + 1000]) if (!mot.has(v)) cerne.add(v);
  const x0 = Math.round((BOUTON.l - BOUTON.socle) / 2);
  const image = `bouton-${TEINTES_DES_BOUTONS[Math.min(rang, TEINTES_DES_BOUTONS.length - 1)]}${tenu ? '-enfoncee' : ''}`;
  const rayon = BOUTON.socle / 2 - 1;
  const cy = BOUTON.socle / 2 - 0.5;
  peindre(c, (x, y) => {
    if (mot.has(y * 1000 + x)) return [tenu ? MOT_ALLUME : MOT, 255];
    if (cerne.has(y * 1000 + x)) return [NUIT, 255];
    if (imagesPretes) return pixelDe(image, x - x0, y);
    const r = Math.hypot(x - cx, y - cy);
    if (r > rayon) return null;
    if (r > rayon - 1.4) return [GIVRE, tenu ? 240 : 170];
    return tenu ? [OR, 220] : [NUIT, 120];
  });
}

/** Fabrique les commandes d'une disposition, avec leurs doigts. */
function construire(d: Disposition): void {
  if (!calque) return;
  calque.replaceChildren();
  commandes = [];
  dessinee = d;

  // La croix : un seul pouce, suivi même s'il glisse hors d'elle.
  const t = tailleDeLaCroix(d.croix);
  const croix = toile(t.l, t.h);
  // Le pouce se prend dans une zone plus large que la croix ; la croix, elle, ne fait que se dessiner.
  croix.style.pointerEvents = 'none';
  const zone = document.createElement('div');
  zone.style.position = 'absolute';
  zone.style.pointerEvents = 'auto';
  zone.style.touchAction = 'none';
  zone.style.setProperty('-webkit-touch-callout', 'none');
  zone.style.setProperty('user-select', 'none');
  zoneCroix = zone;
  let doigt: number | null = null;
  const lire = (e: PointerEvent) => {
    const r = croix.getBoundingClientRect();
    const rayon = r.width / 2;
    pouce.x = (e.clientX - (r.left + r.width / 2)) / rayon;
    pouce.y = (e.clientY - (r.top + r.height / 2)) / (d.croix === 'horizontale' ? r.height / 2 : rayon);
    pouce.pose = true;
    poserLeStick(d.croix, pouce.x, pouce.y);
    dessinerLaCroix(croix, d.croix);
  };
  const lever = (e: PointerEvent) => {
    if (e.pointerId !== doigt) return;
    doigt = null;
    pouce.pose = false;
    poserLeStick(d.croix, null);
    dessinerLaCroix(croix, d.croix);
  };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    // Un seul pouce sur la croix : un second doigt n'y prend rien.
    if (doigt !== null) return;
    doigt = e.pointerId;
    try {
      zone.setPointerCapture?.(e.pointerId);
    } catch {
      /* le doigt est déjà parti */
    }
    lire(e);
    vibrer();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === doigt) lire(e);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(ev, lever);
  const laCroix: Commande = {
    toile: croix,
    dessiner: () => {
      dessinerLaCroix(croix, d.croix);
      opacite(laCroix);
    },
    tenue: () => doigt !== null,
    oublier: () => {
      doigt = null;
    },
  };
  commandes.push(laCroix);

  // Les boutons : tenus tant qu'un doigt est dessus.
  d.boutons.forEach((b, rang) => {
    const c = toile(BOUTON.l, BOUTON.h);
    const doigts = new Set<number>();
    const commande: Commande = {
      toile: c,
      dessiner: () => {
        dessinerLeBouton(c, b.texte, doigts.size > 0, rang);
        opacite(commande);
      },
      tenue: () => doigts.size > 0,
      oublier: () => doigts.clear(),
    };
    const dessiner = commande.dessiner;
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      doigts.add(e.pointerId);
      try {
        c.setPointerCapture?.(e.pointerId);
      } catch {
        /* le doigt est déjà parti */
      }
      tenirLeBouton(b.touche, true);
      dessiner();
      vibrer();
    });
    const lacher = (e: PointerEvent) => {
      if (!doigts.delete(e.pointerId)) return;
      if (doigts.size === 0) tenirLeBouton(b.touche, false);
      dessiner();
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) c.addEventListener(ev, lacher);
    commandes.push(commande);
  });
  calque.appendChild(zone);
  for (const c of commandes) {
    calque.appendChild(c.toile);
    c.dessiner();
  }
  // Le flocon du réglage : tenu une seconde, il ouvre le réglage.
  poignee = toile(POIGNEE, POIGNEE);
  const flocon = poignee;
  let minuterie = 0;
  const dessinerLeFlocon = (allume: boolean) => peindre(flocon, (x, y) => (dansLeFlocon(x, y) ? [allume ? OR : GIVRE, allume ? 255 : 150] : null));
  const lacherLeFlocon = () => {
    window.clearTimeout(minuterie);
    minuterie = 0;
    dessinerLeFlocon(false);
  };
  flocon.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (reglage) return;
    dessinerLeFlocon(true);
    window.clearTimeout(minuterie);
    minuterie = window.setTimeout(() => {
      minuterie = 0;
      dessinerLeFlocon(false);
      vibrer();
      ouvrirLeReglage();
    }, 1000);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) flocon.addEventListener(ev, lacherLeFlocon);
  dessinerLeFlocon(false);
  calque.appendChild(flocon);

  // Le bouton pause : tenu, il tient le bouton Start de la manette, que l'épreuve lit (src/scenes/pause.ts).
  boutonPause = toile(POIGNEE, POIGNEE);
  const pause = boutonPause;
  const dessinerLaPause = (allume: boolean) => peindre(pause, (x, y) => (dansLaPause(x, y) ? [allume ? OR : GIVRE, allume ? 255 : 150] : null));
  // Un toucher très bref (posé et levé dans la même image) doit compter : le bouton reste tenu un dixième de seconde au moins.
  let poseA = 0;
  let relache = 0;
  pause.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (reglage) return;
    window.clearTimeout(relache);
    poseA = performance.now();
    dessinerLaPause(true);
    tenirLeBouton('start', true);
    vibrer();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const)
    pause.addEventListener(ev, () => {
      window.clearTimeout(relache);
      relache = window.setTimeout(() => {
        tenirLeBouton('start', false);
        dessinerLaPause(false);
      }, Math.max(0, 100 - (performance.now() - poseA)));
    });
  dessinerLaPause(false);
  calque.appendChild(pause);
}

/** Deux barres dans un rond, comme sur un magnétophone, dans un carré de POIGNEE. */
function dansLaPause(x: number, y: number): boolean {
  const c = (POIGNEE - 1) / 2;
  const r = Math.hypot(x - c, y - c);
  // Le rond, d'un pixel.
  if (r > c - 0.6 && r < c + 0.4) return true;
  return y >= 3 && y <= POIGNEE - 4 && (x === 3 || x === 4 || x === POIGNEE - 5 || x === POIGNEE - 4);
}

/** Un flocon à six branches, en pixels, dans un carré de POIGNEE. */
function dansLeFlocon(x: number, y: number): boolean {
  const c = (POIGNEE - 1) / 2;
  const dx = x - c;
  const dy = y - c;
  const r = Math.hypot(dx, dy);
  if (r > c + 0.2) return false;
  if (r < 1.3) return true;
  // Les trois traits du flocon, et les petites branches au bout de chacun.
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const le = dx * ux + dy * uy;
    const tr = Math.abs(-dx * uy + dy * ux);
    if (tr < 0.6) return true;
    if (Math.abs(Math.abs(le) - c * 0.62) < 0.6 && tr < 2.2) return true;
  }
  return false;
}

// ——— Le réglage : la manette frémit, un doigt la déplace, deux doigts changent sa taille ———

const STYLE_DU_REGLAGE = `
@keyframes manette-fremit { 0% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } 100% { transform: rotate(-1.6deg); } }
.manette-fremit { animation: manette-fremit 0.3s ease-in-out infinite; }
`;

/** Une plaque de bois et d'or : un mot qu'on touche (OK, COMME AVANT), en gros pixels. */
function plaque(texte: string): HTMLCanvasElement {
  const l = texte.length * CELL_W + 9;
  const h = CELL_H + 4;
  const c = toile(l, h);
  const mot = lettres(texte, (l - 1) / 2, 1);
  peindre(c, (x, y) => {
    if (x === 0 || y === 0 || x === l - 1 || y === h - 1) return (x === 0 || x === l - 1) && (y === 0 || y === h - 1) ? null : [GIVRE, 220];
    if (mot.has(y * 1000 + x)) return [MOT_ALLUME, 255];
    return [NUIT, 235];
  });
  return c;
}

let plaqueOk: HTMLCanvasElement | null = null;
let plaqueAvant: HTMLCanvasElement | null = null;

/** Les deux plaques, en haut au milieu de la fenêtre, à l'écart des commandes autant que possible. */
function placerLesPlaques(p: Places): void {
  if (!plaqueOk || !plaqueAvant) return;
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const s = Math.max(2, Math.min(4, Math.floor(vw / 160)));
  const lo = plaqueOk.width * s;
  const la = plaqueAvant.width * s;
  const h = plaqueOk.height * s;
  const ecart = 3 * s;
  const x0 = (vw - lo - la - ecart) / 2;
  // En haut, en bas ou au milieu : la première hauteur où aucune commande ne gêne ; sinon en haut.
  const libre = (y: number) => ![p.croix, ...p.boutons].some((r) => r.y < y + h + 8 && r.y + r.h > y - 8 && r.x < x0 + lo + la + ecart && r.x + r.l > x0);
  const haut = [8, vh - h - 8, (vh - h) / 2, vh * 0.25, vh * 0.7].find(libre) ?? 8;
  for (const [c, x, l] of [
    [plaqueOk, x0, lo],
    [plaqueAvant, x0 + lo + ecart, la],
  ] as const) {
    c.style.left = `${x}px`;
    c.style.top = `${haut}px`;
    c.style.width = `${l}px`;
    c.style.height = `${h}px`;
  }
}

/** Ouvre le réglage : le jeu attend, la manette frémit. */
function ouvrirLeReglage(): void {
  if (!calque || !posees || reglage || !disposition) return;
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  toutOublier();
  reglage = reglageDe(posees, vw, vh, reglages[epreuve]?.[posees.place]?.taille ?? 1);
  // Le jeu attend pendant le réglage (la manette reste montrée : voir `rendre`).
  if (demandeur?.scene.isActive()) demandeur.scene.pause();
  if (!document.getElementById('style-reglage-manette')) {
    const st = document.createElement('style');
    st.id = 'style-reglage-manette';
    st.textContent = STYLE_DU_REGLAGE;
    document.head.appendChild(st);
  }
  commandes.forEach((c, i) => {
    c.toile.classList.add('manette-fremit');
    c.toile.style.animationDelay = `${-i * 0.11}s`;
  });

  const v = document.createElement('div');
  voile = v;
  const st = v.style;
  st.position = 'absolute';
  st.inset = '0';
  st.pointerEvents = 'auto';
  st.touchAction = 'none';
  st.background = 'rgba(16, 20, 58, 0.45)';
  st.zIndex = '1';
  // Les commandes passent au-dessus du voile, pour se voir ; les doigts, eux, sont pris par le voile.
  for (const c of commandes) {
    c.toile.style.zIndex = '2';
    c.toile.style.pointerEvents = 'none';
  }
  if (zoneCroix) zoneCroix.style.pointerEvents = 'none';

  plaqueOk = plaque('OK');
  plaqueAvant = plaque('COMME AVANT');
  for (const c of [plaqueOk, plaqueAvant]) c.style.zIndex = '3';
  plaqueOk.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    fermerLeReglage('garder');
  });
  plaqueAvant.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    fermerLeReglage('oublier');
  });

  // Les doigts posés sur le voile : un doigt déplace la commande qu'il a prise, deux doigts changent la taille.
  const doigts = new Map<number, { x: number; y: number }>();
  let prise: { i: number; dx: number; dy: number } | null = null;
  let pince: { d0: number; t0: number } | null = null;
  const ecartDesDoigts = () => {
    const [a, b] = [...doigts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  v.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!reglage || !posees) return;
    try {
      v.setPointerCapture?.(e.pointerId);
    } catch {
      /* le doigt est déjà parti */
    }
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size === 2) {
      prise = null;
      pince = { d0: Math.max(1, ecartDesDoigts()), t0: posees.taille ?? reglage.taille };
      return;
    }
    if (doigts.size > 2) return;
    // La commande sous le doigt, avec un peu de marge pour un doigt qui tombe à côté.
    const rects = [posees.croix, ...posees.boutons];
    const i = rects.findIndex((r) => e.clientX >= r.x - 12 && e.clientX <= r.x + r.l + 12 && e.clientY >= r.y - 12 && e.clientY <= r.y + r.h + 12);
    if (i >= 0) prise = { i, dx: rects[i].x + rects[i].l / 2 - e.clientX, dy: rects[i].y + rects[i].h / 2 - e.clientY };
  });
  v.addEventListener('pointermove', (e) => {
    if (!reglage || !doigts.has(e.pointerId)) return;
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const vw2 = window.visualViewport?.width ?? window.innerWidth;
    const vh2 = window.visualViewport?.height ?? window.innerHeight;
    if (pince && doigts.size >= 2) {
      reglage.taille = Math.max(TAILLE_MIN, Math.min(TAILLE_MAX, (pince.t0 * ecartDesDoigts()) / pince.d0));
    } else if (prise) {
      reglage.centres[prise.i] = { x: (e.clientX + prise.dx) / vw2, y: (e.clientY + prise.dy) / vh2 };
    } else return;
    placer(null);
  });
  const lever = (e: PointerEvent) => {
    if (!doigts.delete(e.pointerId)) return;
    // Les commandes reprennent la place qu'elles ont vraiment prise (ramenées dans la fenêtre, écartées).
    if (reglage && posees) {
      const vw2 = window.visualViewport?.width ?? window.innerWidth;
      const vh2 = window.visualViewport?.height ?? window.innerHeight;
      reglage = reglageDe(posees, vw2, vh2, posees.taille ?? reglage.taille);
    }
    if (doigts.size < 2) pince = null;
    if (doigts.size === 0) prise = null;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) v.addEventListener(ev, lever);

  calque.appendChild(v);
  calque.appendChild(plaqueOk);
  calque.appendChild(plaqueAvant);
  placer(null);
}

/** Ferme le réglage : « garder » l'écrit dans la mémoire, « oublier » remet la manette comme avant, null ne garde rien. */
function fermerLeReglage(fin: 'garder' | 'oublier' | null): void {
  if (!reglage) return;
  const place = posees?.place;
  if (place && fin === 'garder' && posees) {
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    (reglages[epreuve] ??= {})[place] = reglageDe(posees, vw, vh, posees.taille ?? reglage.taille);
    garderLesReglages();
  } else if (place && fin === 'oublier') {
    if (reglages[epreuve]) delete reglages[epreuve][place];
    garderLesReglages();
  }
  reglage = null;
  voile?.remove();
  plaqueOk?.remove();
  plaqueAvant?.remove();
  voile = plaqueOk = plaqueAvant = null;
  for (const c of commandes) {
    c.toile.classList.remove('manette-fremit');
    c.toile.style.zIndex = '';
    c.toile.style.pointerEvents = 'auto';
  }
  if (zoneCroix) zoneCroix.style.pointerEvents = 'auto';
  // Les boutons, la croix : rien ne reste tenu d'avant le réglage.
  toutOublier();
  if (demandeur?.scene.isPaused()) demandeur.scene.resume();
  placer(null);
}

/** Un tout petit tic sous le doigt, là où le téléphone sait le faire. */
function vibrer(): void {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* pas de vibreur */
  }
}

/**
 * Installe la manette à l'écran dans la page (une fois, au lancement). Rend ce que le cadrage doit savoir :
 * si elle est montrée, et quoi faire une fois l'image posée.
 */
export function installerLaManetteAEcran(game: Phaser.Game): { montree: () => boolean; apres: (place: PlaceDeLaManette | null) => void; brancher: (recadrer: () => void) => void } {
  jeu = game;
  chargerLesImages();
  try {
    reglages = relireLesReglages(localStorage.getItem(CLE_DES_REGLAGES));
  } catch {
    reglages = {};
  }
  calque = document.createElement('div');
  const s = calque.style;
  s.position = 'fixed';
  s.inset = '0';
  s.pointerEvents = 'none';
  s.display = 'none';
  s.zIndex = '2';
  document.body.appendChild(calque);
  // Les doigts posés sur la manette ne regardent qu'elle : Phaser lit aussi les touchers hors de l'image
  // (il les verrait comme des doigts sur l'écran de jeu). On les arrête ici, après les commandes et après
  // les écouteurs de la page qui écoutent avant tout le monde (le son, le plein écran).
  // Un doigt ou un clic qui finit sur la manette sans y avoir commencé (parti de l'image) doit arriver jusqu'à Phaser :
  // sinon il le croirait toujours posé. Les fins (« up », « end », « cancel ») ne s'arrêtent donc que pour ce qui a
  // commencé sur la manette ; on le note à la descente, avant tout le monde (phase de capture).
  const pointeurs = new Set<number>();
  const touchers = new Set<number>();
  let souris = false;
  calque.addEventListener('pointerdown', (e) => pointeurs.add(e.pointerId), { capture: true });
  calque.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) touchers.add(t.identifier);
  }, { capture: true });
  calque.addEventListener('mousedown', () => {
    souris = true;
  }, { capture: true });
  /** Cette fin appartient-elle à un geste commencé sur la manette ? On l'oublie au passage. */
  const finDeLaManette = (e: Event): boolean => {
    if (e.type === 'mouseup') {
      const oui = souris;
      souris = false;
      return oui;
    }
    if (e.type.startsWith('touch')) {
      let oui = true;
      for (const t of (e as TouchEvent).changedTouches) oui = touchers.delete(t.identifier) && oui;
      return oui;
    }
    return pointeurs.delete((e as PointerEvent).pointerId);
  };
  // Un clic commencé sur la manette et lâché ailleurs : la souris est libre.
  window.addEventListener('mouseup', () => {
    souris = false;
  });
  const fins = new Set(['touchend', 'touchcancel', 'mouseup', 'pointerup', 'pointercancel']);
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mousemove', 'mouseup', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) {
    calque.addEventListener(
      ev,
      (e) => {
        if (fins.has(ev) && !finDeLaManette(e)) return;
        e.stopPropagation();
        if (ev.startsWith('touch') && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  }

  const params = new URLSearchParams(window.location.search);
  alaSouris = params.has('tactile');
  auDoigt = alaSouris || window.matchMedia?.('(pointer: coarse)').matches === true;

  // Le clavier ou une vraie manette cachent la manette à l'écran ; le doigt la ramène.
  window.addEventListener(
    'keydown',
    () => {
      if (!auDoigt || alaSouris) return;
      auDoigt = false;
      mettreAJour();
    },
    { capture: true },
  );
  surUneVraieManette(() => {
    if (!auDoigt) return;
    auDoigt = false;
    mettreAJour();
  });
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (auDoigt || e.pointerType !== 'touch') return;
      auDoigt = true;
      mettreAJour();
    },
    { capture: true },
  );
  // La page perd la main (un appel, une autre appli) : on lâche tout.
  // Le navigateur peut ne jamais dire qu'un doigt s'est levé : les doigts posés sont oubliés aussi.
  const toutLacherIci = () => {
    toutOublier();
    pointeurs.clear();
    touchers.clear();
    souris = false;
  };
  window.addEventListener('blur', toutLacherIci);
  document.addEventListener('visibilitychange', toutLacherIci);

  return {
    montree: () => montree,
    apres: placer,
    brancher: (f) => {
      recadrer = f;
    },
  };
}

/**
 * Un écran de jeu montre la manette à l'écran tant qu'il tourne. Elle se cache quand il s'arrête ou se met
 * en pause (l'écran « Guru Meditation » passe par-dessus), et revient quand il reprend.
 */
export function montrerLaManetteAEcran(scene: Phaser.Scene, d: Disposition): void {
  const prendre = () => {
    demandeur = scene;
    disposition = d;
    epreuve = scene.scene.key;
    mettreAJour();
    placer(null);
  };
  const rendre = () => {
    if (demandeur !== scene) return;
    // Le réglage met le jeu en pause : la manette, elle, reste là.
    if (reglage && scene.scene.isPaused()) return;
    demandeur = null;
    disposition = null;
    mettreAJour();
  };
  prendre();
  const E = Phaser.Scenes.Events;
  scene.events.on(E.PAUSE, rendre);
  scene.events.on(E.SLEEP, rendre);
  scene.events.on(E.RESUME, prendre);
  scene.events.on(E.WAKE, prendre);
  scene.events.once(E.SHUTDOWN, () => {
    rendre();
    scene.events.off(E.PAUSE, rendre);
    scene.events.off(E.SLEEP, rendre);
    scene.events.off(E.RESUME, prendre);
    scene.events.off(E.WAKE, prendre);
  });
}
