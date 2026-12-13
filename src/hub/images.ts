/**
 * La chambre en images (assets/hub/, docs/hub.md, « L'ébauche ») : le décor de Canva, le parc derrière ses vitres,
 * les jouets et le chat découpés des planches (scripts/chambre-images.ts). Sans Phaser.
 * Rend le même plan que la chambre dessinée par code (src/hub/dessins.ts) : l'image de l'écran ne voit pas la différence.
 */
import type { Element } from './couleurs';
import { HAUTEUR, LARGEUR, type Plan, type Rgb, type Siege, Toile, type Traces, ciel, dessinerLaToupie } from './dessins';
import type { Chose, Rect } from './etat';

/** Une image lue : sa taille et ses pixels (RGBA). */
export interface ImageLue {
  largeur: number;
  hauteur: number;
  rgba: Uint8ClampedArray | Uint8Array;
}

/** Les images de la chambre, par leur nom de fichier sans extension. Celles qui manquent sont dessinées par code. */
export type ImagesDeLaChambre = Readonly<Partial<Record<string, ImageLue>>>;

/** Les noms des images de assets/hub/ que la chambre sait montrer. */
export const IMAGES_DE_LA_CHAMBRE = ['chambre', 'parc', 'poste', 'dinosaure', 'navette', 'chat-0', 'chat-1', 'trace-dinosaure'] as const;

type Forme = { poly: readonly (readonly [number, number])[] } | { ellipse: readonly [number, number, number, number] };

/**
 * Les meubles sur l'image de la chambre (relevés à l'œil dans scripts/maquette-chambre.ts ; à refaire si l'image change).
 * La première forme qui contient un pixel le prend. Ce qui reste est le parquet (sous la plinthe) ou le papier peint.
 */
const MEUBLES: readonly (readonly [Element, readonly Forme[]])[] = [
  ['armoire', [{ poly: [[290, 26], [300, 21], [320, 17], [320, 212], [290, 192]] }]],
  ['fenetre', [{ poly: [[100, 0], [209, 0], [209, 104], [190, 104], [190, 90], [118, 90], [118, 104], [100, 104]] }]],
  ['lampes', [
    { poly: [[76, 77], [89, 77], [92, 91], [74, 91]] },
    { poly: [[77, 91], [89, 91], [89, 104], [77, 104]] },
    { poly: [[212, 77], [225, 77], [228, 91], [210, 91]] },
    { poly: [[213, 91], [225, 91], [225, 104], [213, 104]] },
  ]],
  ['litGauche', [{ poly: [[0, 108], [11, 100], [11, 82], [18, 82], [18, 86], [64, 86], [64, 82], [71, 82], [72, 100], [77, 110], [77, 146], [73, 163], [60, 166], [60, 187], [51, 187], [51, 175], [0, 175]] }]],
  ['litDroit', [{ poly: [[229, 82], [236, 82], [236, 86], [282, 86], [282, 82], [290, 82], [290, 178], [247, 178], [247, 187], [239, 187], [239, 172], [226, 170], [223, 150], [224, 120], [229, 105]] }]],
  ['chevets', [{ poly: [[71, 100], [97, 100], [97, 135], [71, 135]] }, { poly: [[205, 100], [231, 100], [231, 135], [205, 135]] }]],
  ['coffre', [{ poly: [[115, 97], [193, 97], [193, 135], [115, 135]] }]],
  ['afficheFusee', [{ poly: [[36, 18], [74, 18], [74, 69], [36, 69]] }]],
  ['afficheDino', [{ poly: [[228, 18], [271, 18], [271, 69], [228, 69]] }]],
  ['tapis', [{ ellipse: [152, 185, 70, 32] }]],
];
/** La plinthe : en dessous, le parquet. */
const PLINTHE = 133;

function dansLaForme(f: Forme, x: number, y: number): boolean {
  if ('ellipse' in f) {
    const [cx, cy, rx, ry] = f.ellipse;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  }
  let dedans = false;
  f.poly.forEach((a, i) => {
    const b = f.poly[(i + 1) % f.poly.length];
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) dedans = !dedans;
  });
  return dedans;
}

function meubleEn(x: number, y: number): Element {
  for (const [e, formes] of MEUBLES) if (formes.some((f) => dansLaForme(f, x + 0.5, y + 0.5))) return e;
  return y >= PLINTHE ? 'parquet' : 'papier';
}

/** Le magenta des vitres, à peu près : la conversion peut l'avoir bougé d'un cran. */
const estMagenta = (r: number, g: number, b: number) => r > 180 && b > 180 && g < 110;

/** La teinte du parc (dessiné de jour) à chaque heure : la nuit, la nuit claire, l'aube, le matin tel quel. Une table par teinte. */
const TEINTES: readonly ((r: number, g: number, b: number) => Rgb)[] = [
  (r, g, b) => [Math.round(r * 0.4 + 10), Math.round(g * 0.48 + 18), Math.round(b * 0.62 + 60)],
  (r, g, b) => [Math.round(r * 0.46 + 8), Math.round(g * 0.54 + 16), Math.round(b * 0.68 + 66)],
  (r, g, b) => [Math.round(r * 0.64 + 52), Math.round(g * 0.5 + 22), Math.round(b * 0.56 + 62)],
  (r, g, b) => [r, g, b],
];

/** Le milieu du bas de chaque jouet sur l'image de la chambre, et le coin bas gauche du chat (relevés à l'œil). */
const PIEDS = { poste: [172, 100], dinosaure: [118, 198], navette: [192, 206], toupie: [150, 214] } as const;
const PLACE_DU_CHAT = [246, 138] as const;
/** Les crochets des deux sièges sur l'image du parc d'origine (2000 × 2000), et la longueur de leurs chaînes. */
const SIEGES = [[770, 890, 1.4, 0], [1125, 890, 1.1, 1.7]] as const;
const COTE_DU_PARC = 2000;
const CHAINES = 290;

/** Pose une image par son coin haut gauche ; `pas` : 2 pour la voir deux fois plus petite (un pixel sur deux). Rend son rectangle. */
function poserImage(im: Toile, image: ImageLue, gauche: number, haut: number, pas = 1, teinte: (r: number, g: number, b: number) => Rgb = (r, g, b) => [r, g, b], cadre?: Rect): Rect {
  for (let j = 0; j < image.hauteur; j += pas)
    for (let i = 0; i < image.largeur; i += pas) {
      const o = (j * image.largeur + i) * 4;
      if (image.rgba[o + 3] < 128) continue;
      im.poser(gauche + i / pas, haut + j / pas, teinte(image.rgba[o], image.rgba[o + 1], image.rgba[o + 2]), cadre);
    }
  return { x: gauche, y: haut, largeur: Math.ceil(image.largeur / pas), hauteur: Math.ceil(image.hauteur / pas) };
}

/** Le rectangle qui entoure les formes d'un meuble. */
function boiteDe(element: Element): Rect {
  let [x0, y0, x1, y1] = [LARGEUR, HAUTEUR, 0, 0];
  for (const f of MEUBLES.find(([e]) => e === element)?.[1] ?? []) {
    const points = 'poly' in f ? f.poly : [[f.ellipse[0] - f.ellipse[2], f.ellipse[1] - f.ellipse[3]], [f.ellipse[0] + f.ellipse[2], f.ellipse[1] + f.ellipse[3]]];
    for (const [x, y] of points) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return { x: x0, y: y0, largeur: Math.min(LARGEUR, x1) - x0, hauteur: Math.min(HAUTEUR, y1) - y0 };
}

/** Un peu d'air autour d'un petit objet : le curseur ne colle pas au dessin, le doigt le trouve. */
function elargi(r: Rect, marge = 3): Rect {
  const x = Math.max(0, r.x - marge);
  const y = Math.max(0, r.y - marge);
  return { x, y, largeur: Math.min(LARGEUR, r.x + r.largeur + marge) - x, hauteur: Math.min(HAUTEUR, r.y + r.hauteur + marge) - y };
}

/** Le plan de la chambre en images. `images.chambre` doit être là ; les autres, si elles manquent, laissent un vide. */
export function planEnImages(images: ImagesDeLaChambre, heure: number, traces: Traces): Plan {
  const decor = images.chambre!;
  const im = new Toile();
  // Les vitres : la boîte qui entoure le magenta.
  let [x0, y0, x1, y1] = [LARGEUR, HAUTEUR, 0, 0];
  const vitre = new Uint8Array(LARGEUR * HAUTEUR);
  for (let y = 0; y < Math.min(HAUTEUR, decor.hauteur); y++)
    for (let x = 0; x < Math.min(LARGEUR, decor.largeur); x++) {
      const o = (y * decor.largeur + x) * 4;
      if (!estMagenta(decor.rgba[o], decor.rgba[o + 1], decor.rgba[o + 2])) continue;
      vitre[y * LARGEUR + x] = 1;
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  const vitres: Rect = { x: x0, y: y0, largeur: x1 - x0 + 1, hauteur: y1 - y0 + 1 };
  // Dehors : le ciel copper, puis le parc, teinté à son heure, centré derrière les vitres.
  const dehors = new Toile();
  dehors.de('vue');
  ciel(dehors, vitres, heure);
  const parc = images.parc;
  const gaucheDuParc = Math.round(vitres.x + vitres.largeur / 2 - (parc?.largeur ?? vitres.hauteur) / 2);
  if (parc) poserImage(dehors, parc, gaucheDuParc, vitres.y, 1, TEINTES[heure], vitres);
  // Le décor ; par les vitres, le dehors. Les ampoules de la guirlande : les rouges vifs autour de la fenêtre.
  const ampoules: [number, number, number][] = [];
  for (let y = 0; y < HAUTEUR; y++)
    for (let x = 0; x < LARGEUR; x++) {
      const i = y * LARGEUR + x;
      if (vitre[i]) {
        im.de('vue');
        im.poser(x, y, [dehors.rgb[i * 3], dehors.rgb[i * 3 + 1], dehors.rgb[i * 3 + 2]]);
        continue;
      }
      const o = (y * decor.largeur + x) * 4;
      const [r, g, b] = [decor.rgba[o], decor.rgba[o + 1], decor.rgba[o + 2]];
      im.de(meubleEn(x, y));
      im.poser(x, y, [r, g, b]);
      if (r > 170 && g < 80 && b < 80 && y < y1 + 30 && x > x0 - 30 && x < x1 + 30 && !(y > y1 + 3 && x > x0 - 6 && x < x1 + 6)) ampoules.push([x, y, Math.floor(x / 5) * 3 + Math.floor(y / 5)]);
    }
  // Les jouets et le chat, chacun à sa place, chacun sa chose.
  const vide: Rect = { x: 0, y: 0, largeur: 0, hauteur: 0 };
  const poserParLeBas = (nom: string, element: Element, pied: readonly [number, number], pas = 1): Rect => {
    const image = images[nom];
    if (!image) return vide;
    im.de(element);
    return poserImage(im, image, pied[0] - Math.floor(image.largeur / pas / 2), pied[1] - Math.ceil(image.hauteur / pas), pas);
  };
  const poste = poserParLeBas('poste', 'poste', PIEDS.poste);
  const couche = traces.dinosaureCouche && images['trace-dinosaure'] ? 'trace-dinosaure' : 'dinosaure';
  const dinosaure = poserParLeBas(couche, 'dinosaure', PIEDS.dinosaure);
  // L'évasion faite : la navette est sur le rebord de la fenêtre, le nez vers le parc, deux fois plus petite.
  const navette = traces.navetteAuRebord ? poserParLeBas('navette', 'navette', [vitres.x + 22, y1 + 5], 2) : poserParLeBas('navette', 'navette', PIEDS.navette);
  dessinerLaToupie(im, PIEDS.toupie[0], PIEDS.toupie[1]);
  const toupie: Rect = { x: PIEDS.toupie[0] - 7, y: PIEDS.toupie[1] - 16, largeur: 14, hauteur: 17 };
  im.de('chat');
  const chatOuvert = images['chat-0'];
  const chat = chatOuvert ? poserImage(im, chatOuvert, PLACE_DU_CHAT[0], PLACE_DU_CHAT[1] - chatOuvert.hauteur) : vide;
  // Le clignement : les yeux du chat, pris sur sa pose aux yeux fermés.
  const paupieres: [number, number, Rgb][] = [];
  const ferme = images['chat-1'];
  if (chatOuvert && ferme) {
    for (let j = 0; j < Math.min(chatOuvert.hauteur, ferme.hauteur) * 0.5; j++)
      for (let i = 0; i < Math.min(chatOuvert.largeur, ferme.largeur); i++) {
        const a = (j * chatOuvert.largeur + i) * 4;
        const b = (j * ferme.largeur + i) * 4;
        if (ferme.rgba[b + 3] < 128 || chatOuvert.rgba[a + 3] < 128) continue;
        // Seulement les yeux : le jaune, là où le chat aux yeux fermés n'en a plus.
        const jaune = (o: number, px: ImageLue['rgba']) => px[o] > 170 && px[o + 1] > 130 && px[o + 2] < 120;
        if (jaune(a, chatOuvert.rgba) && !jaune(b, ferme.rgba))
          paupieres.push([chat.x + i, chat.y + j, [ferme.rgba[b], ferme.rgba[b + 1], ferme.rgba[b + 2]]]);
      }
  }
  // Les sièges de la balançoire, tracés par code : leurs crochets, relevés sur l'image du parc.
  const e = COTE_DU_PARC / (parc?.hauteur ?? vitres.hauteur);
  const sieges: Siege[] = SIEGES.map(([sx, sy, rythme, phase]) => ({ x: Math.round(gaucheDuParc + sx / e), y: Math.round(vitres.y + sy / e), longueur: Math.round(CHAINES / e), ecart: 0, rythme, phase }));

  const lampes = (MEUBLES.find(([el]) => el === 'lampes')?.[1] ?? []).filter((_, k) => k % 2 === 0).map((f) => ('poly' in f ? ([Math.round((f.poly[0][0] + f.poly[1][0]) / 2), f.poly[0][1] + 6] as const) : ([0, 0] as const)));
  const rects: Record<Chose, Rect> = {
    litGauche: boiteDe('litGauche'),
    toupie: elargi(toupie),
    dinosaure: elargi(dinosaure),
    poste: elargi(poste, 5),
    fenetre: elargi(vitres, 4),
    navette: elargi(navette),
    litDroit: boiteDe('litDroit'),
    chat: elargi(chat),
    armoire: boiteDe('armoire'),
  };
  return { toile: im, rects, vitres, sieges, ampoules, tailleDesAmpoules: 1, lampes, cadran: null, ondes: [poste.x + Math.floor(poste.largeur / 2), poste.y - 1], toupie: [PIEDS.toupie[0], PIEDS.toupie[1]], paupieres };
}
