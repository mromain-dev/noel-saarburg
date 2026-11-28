import * as Phaser from 'phaser';
import { CELL_H, CELL_W, FONT_CHARS, GLYPH_TOP, glyphPixels } from './glyphs';

/**
 * Police en pixels 5 × 7, dessinée par le code, avec les accents du français.
 * Chaque case fait 6 × 12 pixels : 2 lignes pour les accents et 1 d'écart, 7 pour la lettre, 2 pour la cédille.
 */

export const FONT_KEY = 'pixel';
export { CELL_H, CELL_W, FONT_CHARS, GLYPH_TOP };

const CHARS_PER_ROW = 16;
const CHAR_SET = new Set(FONT_CHARS);

/** Dessine une lettre dans sa case de 6 × 12 pixels, dont (ox, oy) est le coin haut gauche. */
function drawGlyph(ctx: CanvasRenderingContext2D, ch: string, ox: number, oy: number): void {
  for (const [x, y] of glyphPixels(ch)) ctx.fillRect(ox + x, oy + y, 1, 1);
}

/**
 * Écrit une ligne en police pixel sur un canevas ordinaire, hors de Phaser (l'image à partager).
 * (x, y) est le haut gauche visible des lettres, comme `PixelText.at`. Ombre portée d'un pixel, comme en jeu.
 */
export function drawPixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, shadow = '#07050f'): void {
  const line = fitText(text).replace(/\n/g, ' ');
  const pass = (fill: string, dx: number) => {
    ctx.fillStyle = fill;
    [...line].forEach((ch, i) => drawGlyph(ctx, ch, x + dx + i * CELL_W, y + dx - GLYPH_TOP));
  };
  pass(shadow, 1);
  pass(color, 0);
}

export function registerPixelFont(scene: Phaser.Scene): void {
  if (scene.cache.bitmapFont.exists(FONT_KEY)) return;
  const chars = [...FONT_CHARS];
  const rows = Math.ceil(chars.length / CHARS_PER_ROW);
  const canvas = document.createElement('canvas');
  canvas.width = CHARS_PER_ROW * CELL_W;
  canvas.height = rows * CELL_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  chars.forEach((ch, i) => drawGlyph(ctx, ch, (i % CHARS_PER_ROW) * CELL_W, Math.floor(i / CHARS_PER_ROW) * CELL_H));
  scene.textures.addCanvas(`${FONT_KEY}-img`, canvas);
  // Décalages et espacements laissés à 0 (valeurs par défaut de Phaser).
  const config = {
    image: `${FONT_KEY}-img`,
    width: CELL_W,
    height: CELL_H,
    chars: FONT_CHARS,
    charsPerRow: CHARS_PER_ROW,
    lineSpacing: 1,
  } as unknown as Phaser.Types.GameObjects.BitmapText.RetroFontConfig;
  const data = Phaser.GameObjects.RetroFont.Parse(scene, config);
  scene.cache.bitmapFont.add(FONT_KEY, data);
}

/** Met un texte au format de la police : majuscules, guillemets simples, rien d'inconnu. */
export function fitText(text: string): string {
  const up = text
    .replace(/[’‘]/g, "'")
    .replace(/[«»“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[  ]/g, ' ')
    .toUpperCase()
    .replace(/Œ/g, 'OE')
    .replace(/Æ/g, 'AE');
  let out = '';
  for (const ch of up) out += ch === '\n' || CHAR_SET.has(ch) ? ch : ' ';
  return out;
}

/** Largeur en pixels d'une ligne de texte. */
export function textWidth(text: string): number {
  const lines = fitText(text).split('\n');
  return Math.max(...lines.map((l) => l.length)) * CELL_W - 1;
}
