import * as Phaser from 'phaser';
import type { PlaceDeLaManette } from '../core/cadre';
import { CELL_W, glyphPixels } from '../gfx/glyphs';
import {
  BOUTON,
  type Disposition,
  type GenreDeCroix,
  type Rect,
  montrerLaManette,
  placerLesCommandes,
  poserLeStick,
  surUneVraieManette,
  tailleDeLaCroix,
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

interface Commande {
  toile: HTMLCanvasElement;
  dessiner: () => void;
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
let dessinee: Disposition | null = null;
/** Où est le pouce sur la croix (−1 à 1), pour le dessin. */
const pouce = { x: 0, y: 0, pose: false };

/** La manette doit-elle être montrée ? Lu par le cadrage, qui garde alors de la place autour de l'image. */
function doitEtreMontree(): boolean {
  return disposition !== null && auDoigt;
}

/** Recalcule ce qui est montré ; si cela change, l'image se recadre (et la manette se place après elle). */
function mettreAJour(): void {
  const oui = doitEtreMontree();
  if (oui === montree) return;
  montree = oui;
  montrerLaManette(oui);
  pouce.pose = false;
  if (recadrer) recadrer();
  else placer(null);
}

/** Pose les commandes autour de l'image, une fois le cadre fait. */
function placer(_place: PlaceDeLaManette | null): void {
  if (!calque || !jeu) return;
  if (!montree || !disposition) {
    calque.style.display = 'none';
    return;
  }
  if (dessinee !== disposition) construire(disposition);
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const r = jeu.canvas.getBoundingClientRect();
  const places = placerLesCommandes(vw, vh, window.devicePixelRatio || 1, { x: r.left, y: r.top, l: r.width, h: r.height }, disposition);
  if (!places) {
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
  places.boutons.forEach((p, i) => poser(commandes[i + 1], p));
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

function dessinerLaCroix(c: HTMLCanvasElement, genre: GenreDeCroix): void {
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

function dessinerLeBouton(c: HTMLCanvasElement, texte: string, tenu: boolean): void {
  const cx = (BOUTON.l - 1) / 2;
  const cy = BOUTON.rayon - 0.5;
  const mot = lettres(texte, cx, BOUTON.rayon * 2 + 1 - 3);
  peindre(c, (x, y) => {
    if (mot.has(y * 1000 + x)) return [tenu ? OR : GIVRE, tenu ? 255 : 210];
    const r = Math.hypot(x - cx, y - cy);
    if (r > BOUTON.rayon) return null;
    if (r > BOUTON.rayon - 1.4) return [GIVRE, tenu ? 240 : 170];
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
  croix.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    doigt = e.pointerId;
    croix.setPointerCapture?.(e.pointerId);
    lire(e);
    vibrer();
  });
  croix.addEventListener('pointermove', (e) => {
    if (e.pointerId === doigt) lire(e);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) croix.addEventListener(ev, lever);
  const laCroix = { toile: croix, dessiner: () => dessinerLaCroix(croix, d.croix) };
  commandes.push(laCroix);

  // Les boutons : tenus tant qu'un doigt est dessus.
  for (const b of d.boutons) {
    const c = toile(BOUTON.l, BOUTON.h);
    const doigts = new Set<number>();
    const dessiner = () => dessinerLeBouton(c, b.texte, doigts.size > 0);
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      doigts.add(e.pointerId);
      c.setPointerCapture?.(e.pointerId);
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
    commandes.push({ toile: c, dessiner });
  }
  for (const c of commandes) {
    calque.appendChild(c.toile);
    c.dessiner();
  }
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
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mousemove', 'mouseup', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) {
    calque.addEventListener(
      ev,
      (e) => {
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
  const toutLacherIci = () => {
    toutLacher();
    pouce.pose = false;
    for (const c of commandes) c.dessiner();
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
    mettreAJour();
    placer(null);
  };
  const rendre = () => {
    if (demandeur !== scene) return;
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
