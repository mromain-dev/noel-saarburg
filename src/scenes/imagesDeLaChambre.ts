import type * as Phaser from 'phaser';
import { IMAGES_DE_LA_CHAMBRE, type ImageLue, type ImagesDeLaChambre } from '../hub/images';

/** Gardées d'un écran à l'autre : les images ne se relisent qu'une fois. */
let lues: ImagesDeLaChambre | null = null;

/**
 * Les images de la chambre (assets/hub/, chargées par BootScene sous « hub-<nom> »), en pixels, pour src/hub/images.ts.
 * « ?dessins » dans l'adresse rend null : la chambre est alors dessinée par code, comme avant les images.
 */
export function imagesDeLaChambre(scene: Phaser.Scene): ImagesDeLaChambre | null {
  if (new URLSearchParams(window.location.search).has('dessins')) return null;
  if (lues) return lues;
  const images: Record<string, ImageLue> = {};
  for (const nom of IMAGES_DE_LA_CHAMBRE) {
    const cle = `hub-${nom}`;
    if (!scene.textures.exists(cle)) continue;
    const source = scene.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const ctx = tampon.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(source, 0, 0);
    images[nom] = { largeur: source.width, hauteur: source.height, rgba: ctx.getImageData(0, 0, source.width, source.height).data };
  }
  return (lues = images);
}
