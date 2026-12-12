import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { BOUTON, DISPOSITIONS, TEINTES_DES_BOUTONS, tailleDeLaCroix } from '../src/input/manetteAEcran';
import { toutesLesCouleurs } from './couleurs';

// Les images de la manette à l'écran (scripts/manette.ts) : la croix de bois, ses branches enfoncées, les boutons de verre.

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (nom: string) => PNG.sync.read(readFileSync(new URL(`../assets/manette/${nom}.png`, import.meta.url)));
const BRANCHES = ['haut', 'droite', 'bas', 'gauche'] as const;

describe('les images de la manette à l’écran', () => {
  it('ont la taille de leur commande, dans la palette de la marche', () => {
    const croix = tailleDeLaCroix('quatre');
    const touche = tailleDeLaCroix('horizontale');
    const attendues: [string, number, number][] = [
      ['croix', croix.l, croix.h],
      ...BRANCHES.map((b): [string, number, number] => [`croix-${b}`, croix.l, croix.h]),
      ...['gauche', 'gauche-enfoncee', 'droite', 'droite-enfoncee'].map((n): [string, number, number] => [n, touche.h, touche.h]),
      ...TEINTES_DES_BOUTONS.flatMap((t) => [`bouton-${t}`, `bouton-${t}-enfoncee`]).map((n): [string, number, number] => [n, BOUTON.socle, BOUTON.socle]),
    ];
    for (const [nom, l, h] of attendues) {
      const p = lire(nom);
      expect([nom, p.width, p.height]).toEqual([nom, l, h]);
      for (const c of toutesLesCouleurs(p.data, p.width, p.height)) expect(palette).toContain(c);
    }
    // Les deux touches de la course tiennent côte à côte dans la croix horizontale.
    expect(2 * touche.h).toBeLessThanOrEqual(touche.l);
  });

  it('a assez de teintes de boutons pour chaque épreuve', () => {
    for (const d of Object.values(DISPOSITIONS)) expect(d.boutons.length).toBeLessThanOrEqual(TEINTES_DES_BOUTONS.length);
  });

  it('n’allume que sa branche quand une branche est enfoncée', () => {
    const { l } = tailleDeLaCroix('quatre');
    const c = (l - 1) / 2;
    for (const b of BRANCHES) {
      const p = lire(`croix-${b}`);
      let n = 0;
      for (let y = 0; y < p.height; y++) {
        for (let x = 0; x < p.width; x++) {
          if (!p.data[(y * p.width + x) * 4 + 3]) continue;
          n++;
          const [dx, dy] = [x - c, y - c];
          const versLaBranche = { haut: -dy, droite: dx, bas: dy, gauche: -dx }[b];
          expect(versLaBranche).toBeGreaterThan(0);
        }
      }
      expect(n).toBeGreaterThan(20);
    }
  });

  it('montre un bouton enfoncé différent du bouton au repos', () => {
    for (const t of TEINTES_DES_BOUTONS) expect(lire(`bouton-${t}-enfoncee`).data).not.toEqual(lire(`bouton-${t}`).data);
  });
});
