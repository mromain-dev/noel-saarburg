/**
 * La caméra de la route, en nombres seuls (sans le tracé) : ce que la projection (`projection.ts`) et les effets
 * (`effets.ts`) partagent. Les imports portent leur extension : les brouillons (`npm run brouillons -- route-neige`)
 * lisent ce fichier sans Vite.
 */

/** La hauteur de la vue : en dessous, la bande de la voix. */
export const VUE_H = 232;
/** La ligne de l'horizon dans la vue (la route à plat, à l'infini). */
export const HORIZON = 96;
/** La focale, en pixels : la taille à l'écran d'un mètre à un mètre de distance. */
export const FOCALE = 150;
/** La hauteur de la caméra au-dessus de la route, en mètres. */
export const CAMERA_H = 3;
/** La caméra est à cette distance derrière la voiture, en mètres : la voiture fait ainsi 64 pixels de large. */
export const RECUL = 4.2;
