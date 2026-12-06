// Les brouillons de la neige de la route (npm run brouillons -- route-neige) : la neige qui file vers nous,
// six façons côte à côte, sur une route droite, à 90 km/h. Les flocons sont ceux du jeu (src/route/effets.ts),
// avec d'autres réglages ; chacun se fond dans le fond selon sa présence, comme dans le jeu.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { W } from '../src/config.ts';
import type { Couche, Effet } from '../src/gfx/effets.ts';
import type { Poser } from '../src/gfx/lutin.ts';
import { HORIZON, VUE_H } from '../src/route/camera.ts';
import { type CielDesFlocons, type FaconDesFlocons, NeigeQuiFile } from '../src/route/effets.ts';

type Rgb = readonly [number, number, number];

/** Une case : la vue entière de la route. */
export const CASE_DE_LA_ROUTE = { l: W, h: VUE_H, personnage: false };

interface Facon {
  nom: string;
  ciel: Omit<CielDesFlocons, 'vitesse'>;
  facon?: Partial<FaconDesFlocons>;
}

/** Six façons franchement différentes. La troisième est celle du jeu par grosse neige. */
export const VARIANTES_DE_LA_ROUTE: Facon[] = [
  { nom: '1 POINTS', ciel: { densite: 1, traits: 0, vent: 0 } },
  { nom: '2 NEIGE DU JEU', ciel: { densite: 1, traits: 0.2, vent: 0.1 } },
  { nom: '3 GROSSE NEIGE DU JEU', ciel: { densite: 2.6, traits: 1, vent: 0.3 } },
  { nom: '4 TRAITS LONGS', ciel: { densite: 2.6, traits: 1, vent: 0.3 }, facon: { duree: [0.02, 0.07], traitMax: 26 } },
  { nom: '5 GROS FLOCONS LENTS', ciel: { densite: 0.8, traits: 0, vent: 0 }, facon: { gros: 8, chute: [0.5, 1], danse: 1.4 } },
  { nom: '6 VENT DE TRAVERS', ciel: { densite: 1.2, traits: 0.5, vent: 1 } },
];

/** Le fond : un ciel gris d'hiver, la neige des champs, la route qui file vers l'horizon. */
export function fondDeLaRoute(x: number, y: number): Rgb {
  if (y < HORIZON) {
    const t = y / HORIZON;
    return [Math.round(70 + 90 * t), Math.round(80 + 90 * t), Math.round(110 + 80 * t)];
  }
  const d = (y - HORIZON + 1) / (VUE_H - HORIZON);
  const demi = 4 + 150 * d;
  if (Math.abs(x - W / 2) < demi) return y % 4 < 2 ? [92, 94, 108] : [84, 86, 100];
  return [214, 220, 236];
}

/** Une façon, au contrat des effets : tout se dessine devant (il n'y a pas de personnage ici). */
export function neigeDeLaRoute(f: Facon, lire: (x: number, y: number) => Rgb): Effet {
  const n = new NeigeQuiFile(1986, f.facon);
  n.regler({ vitesse: 25, ...f.ciel });
  return {
    pas: () => n.pas(),
    dessiner(poser: Poser, couche: Couche) {
      if (couche !== 'devant') return;
      n.dessinerEnProfondeur((x, y, _z, p) => {
        if (x < 0 || y < 0 || x >= W - 1 || y >= VUE_H - 1) return;
        const c = lire(x, y);
        poser(x, y, [c[0] + (238 - c[0]) * p, c[1] + (238 - c[1]) * p, c[2] + (255 - c[2]) * p]);
      });
    },
    arreter: () => n.arreter(),
    get fini() {
      return n.fini;
    },
  };
}
