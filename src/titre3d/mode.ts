/**
 * Un seul moteur pour deux images : la 3D à la définition de l'écran (titre-3d.html), et la même en gros pixels,
 * à la résolution des jeux du studio, 456 × 256 (titre-pixel.html, et le jeu : src/scenes/titreEnPixels.ts).
 * À la fabrication (scripts/titre-3d.mjs, vite.config.ts), ce choix est écrit en dur : chacun n'emporte que son code.
 */
declare const __PIXEL__: boolean;
export const PIXEL: boolean = import.meta.env.DEV ? !globalThis.location?.pathname.includes('titre-3d') : __PIXEL__;

/**
 * Les shaders portent des morceaux propres à une page, entre `//[pixel` ou `//[lisse` et `//]` :
 * on garde ceux de la page demandée.
 */
export const trier = (code: string, pixel = PIXEL): string => code.replace(/\/\/\[(\w+)\n([^]*?)\/\/\]\n/g, (_, mode, corps) => ((mode === 'pixel') === pixel ? corps : ''));
