import type * as Phaser from 'phaser';
import type { Travail } from '../core/preparation';
import { EcranAnime, indexer } from '../gfx/cycle';
import { cyclesDeLaFenetre, fenetresDeLaVille } from '../ouverture/cycles';
import { type Calque, RenduDeLaFenetre, partsDeLaFenetre } from '../ouverture/rendu';
import garcon from '../../assets/ouverture/garcon.json';
import reflet1 from '../../assets/ouverture/reflet-1.json';
import reflet2 from '../../assets/ouverture/reflet-2.json';
import reflet3 from '../../assets/ouverture/reflet-3.json';
import reflet4 from '../../assets/ouverture/reflet-4.json';
import palette from '../../assets/ouverture/saarburg.palette.json';

const REFLETS = [reflet1, reflet2, reflet3, reflet4];

/**
 * Prépare l'image de la fenêtre à partir des images chargées : la même pour la fin de l'intro (OuvertureScene)
 * et pour l'écran titre (MenuScene), qui la prolonge.
 * Faite par morceaux : elle se prépare pendant la montée (src/core/preparation.ts).
 */
export function* construireLaFenetre(scene: Phaser.Scene): Travail<RenduDeLaFenetre> {
  const calque = (cle: string, place: { x: number; y: number; largeur: number; hauteur: number }): Calque => {
    const source = scene.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = place.largeur;
    tampon.height = place.hauteur;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    return { ...place, pixels: tctx.getImageData(0, 0, place.largeur, place.hauteur).data };
  };
  // Le décor, lu une fois et indexé sur la palette de l'écran ; le garçon et ses reflets, lus une fois.
  const source = scene.textures.get('saarburg-vide').getSourceImage() as HTMLImageElement;
  const fond = calque('saarburg-vide', { x: 0, y: 0, largeur: source.width, hauteur: source.height });
  yield;
  const image = indexer(fond.pixels, source.width, source.height, palette.palette, false);
  yield;
  const cycles = cyclesDeLaFenetre(image);
  yield;
  const ecran = new EcranAnime(image, cycles);
  yield;
  const lui = calque('garcon', garcon);
  const reflets = REFLETS.map((r, i) => calque(`reflet-${i}`, r));
  yield;
  const fenetres = fenetresDeLaVille(image);
  yield;
  const parts = yield* partsDeLaFenetre(image, lui, reflets);
  yield;
  return new RenduDeLaFenetre(ecran, palette.palette, lui, reflets, fenetres, parts);
}

/** La fenêtre de l'intro, laissée à l'écran titre qui la prolonge : la même image, la même neige, sans rien recalculer. */
let laissee: RenduDeLaFenetre | null = null;

export function laisserLaFenetre(fenetre: RenduDeLaFenetre): void {
  laissee = fenetre;
}

/** Prend la fenêtre laissée par l'intro, une seule fois ; null s'il n'y en a pas. */
export function reprendreLaFenetre(): RenduDeLaFenetre | null {
  const fenetre = laissee;
  laissee = null;
  return fenetre;
}
