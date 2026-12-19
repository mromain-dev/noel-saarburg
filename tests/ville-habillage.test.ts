import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { DIRECTIONS } from '../src/ville/carte';
import { ECLAIR } from '../src/ville/combat';
import { type EtatDeLaVille, VIE_MAX, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { CARTOUCHES, CASES, EN_MAIN, FLECHES, JOURNAL, type Rect, ROSE, TUBE, VIE, VUE } from '../src/ville/interface';
import { IMAGES_DE_L_HABILLAGE, RenduDeLaVille, habillageDe } from '../src/ville/rendu';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

// L'habillage de l'écran de la ville : le cadre de bois doré, les flèches de glace, la jauge de vie (scripts/interface-ville.ts).

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
const lire = (chemin: string): ImageIndexee => {
  const p = png(chemin);
  return indexer(p.data, p.width, p.height, palette);
};
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) images[nom] = lire(`../assets/ville/${nom}.png`);
const habillage = habillageDe((nom) => lire(`../assets/ville/${nom}.png`));
const rendu = new RenduDeLaVille(new Facades(images, palette), palette, { habillage }, { lumiere: false });
const sansHabillage = new RenduDeLaVille(new Facades(images, palette), palette, {}, { lumiere: false });

const image = (etat: EtatDeLaVille, avec = rendu): Uint8Array => {
  const sortie = new Uint8Array(W * H * 4);
  avec.dessiner(etat, 0, sortie);
  return sortie;
};
const dans = (r: Rect, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.largeur && y < r.y + r.hauteur;
/** Les pixels qui changent entre deux images : combien, et sont-ils tous dans le rectangle ? */
const ecart = (a: Uint8Array, b: Uint8Array, r: Rect, ox = rendu.decalageX) => {
  const rd = { ...r, x: r.x + ox };
  let dedans = 0;
  let dehors = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]) continue;
      if (dans(rd, x, y)) dedans++;
      else dehors++;
    }
  }
  return { dedans, dehors };
};

describe('l’habillage de l’écran de la ville', () => {
  it('a toutes ses images, à leur taille, dans la palette de la marche', () => {
    expect(habillage).not.toBeNull();
    expect(IMAGES_DE_L_HABILLAGE).toHaveLength(14);
    for (const nom of IMAGES_DE_L_HABILLAGE) {
      const p = png(`../assets/ville/${nom}.png`);
      for (const c of toutesLesCouleurs(p.data, p.width, p.height)) expect(palette).toContain(c);
    }
    expect([320, W]).toContain(habillage!.cadre.largeur);
    expect(habillage!.cadre.hauteur).toBe(H);
    expect([habillage!.vie.largeur, habillage!.vie.hauteur]).toEqual([VIE.largeur, VIE.hauteur]);
    for (const f of FLECHES) for (const i of Object.values(habillage!.fleches[f.action])) expect([i.largeur, i.hauteur]).toEqual([24, 24]);
  });

  it('sans une de ses images, l’écran reste dessiné par code', () => {
    expect(habillageDe((nom) => (nom === 'interface-vie' ? undefined : lire(`../assets/ville/${nom}.png`)))).toBeNull();
    // Une flèche qui n'a pas sa taille : pas d'habillage non plus.
    expect(habillageDe((nom) => lire(`../assets/ville/${nom === 'interface-fleche-avancer' ? 'interface-vie' : nom}.png`))).toBeNull();
    const etat = etatDeDepart();
    const parCode = new RenduDeLaVille(new Facades(images, palette), palette, { habillage: null }, { lumiere: false });
    expect(image(etat, parCode)).toEqual(image(etat, sansHabillage));
    expect(image(etat, parCode)).not.toEqual(image(etat));
  });

  it('range tout dans l’écran, sans que rien se chevauche', () => {
    const rects = [VUE, ROSE, ...CARTOUCHES, ...FLECHES.map((f) => f.rect), VIE, EN_MAIN, ...CASES, JOURNAL];
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.largeur).toBeLessThanOrEqual(W);
      expect(r.y + r.hauteur).toBeLessThanOrEqual(H);
    }
    for (let a = 0; a < rects.length; a++) {
      for (let b = a + 1; b < rects.length; b++) {
        const [r, s] = [rects[a], rects[b]];
        expect(r.x + r.largeur <= s.x || s.x + s.largeur <= r.x || r.y + r.hauteur <= s.y || s.y + s.hauteur <= r.y).toBe(true);
      }
    }
    expect(dans(VIE, TUBE.x, TUBE.y) && dans(VIE, TUBE.x + TUBE.largeur - 1, TUBE.y + TUBE.hauteur - 1)).toBe(true);
  });

  it('ne touche pas à la vue : elle est la même avec et sans habillage', () => {
    const etat = etatDeDepart();
    const a = image(etat);
    const b = image(etat, sansHabillage);
    const ox = rendu.decalageX;
    for (let y = VUE.y; y < VUE.y + VUE.hauteur; y++) for (let x = ox + VUE.x; x < ox + VUE.x + VUE.largeur; x++) for (let k = 0; k < 3; k++) expect(a[(y * W + x) * 4 + k]).toBe(b[(y * W + x) * 4 + k]);
  });

  it(
    'garde 256 couleurs au plus par ligne : dans les quatre directions, la vie pleine ou entamée, chaque flèche tenue, sous l’éclair d’un coup',
    () => {
      let pire = 0;
      try {
        for (const direction of DIRECTIONS) {
          for (const vie of [VIE_MAX, 5]) {
            for (const tenue of [null, ...FLECHES.map((f) => f.action)]) {
              rendu.flecheTenue = tenue;
              pire = Math.max(pire, maxCouleursParLigne(image({ ...etatDeDepart(), direction, vie, eclair: tenue ? ECLAIR : 0 }), W, H));
            }
          }
        }
      } finally {
        rendu.flecheTenue = null;
      }
      expect(pire).toBeLessThanOrEqual(COULEURS_MAX);
    },
    LONG,
  );

  it('enfonce le bouton de la flèche tenue, et lui seul', () => {
    const etat = etatDeDepart();
    const repos = image(etat);
    try {
      for (const f of FLECHES) {
        rendu.flecheTenue = f.action;
        const e = ecart(repos, image(etat), f.rect);
        expect(e.dedans).toBeGreaterThan(20);
        expect(e.dehors).toBe(0);
      }
    } finally {
      rendu.flecheTenue = null;
    }
    expect(image(etat)).toEqual(repos);
  });

  it('vide la jauge de droite à gauche, sans sortir de son rectangle : rien ne change à gauche de ce qui reste', () => {
    const pleine = image(etatDeDepart());
    let avant = 0;
    for (let vie = VIE_MAX - 1; vie >= 0; vie--) {
      const e = ecart(pleine, image({ ...etatDeDepart(), vie }), TUBE);
      expect(e.dedans).toBeGreaterThan(avant);
      avant = e.dedans;
      // Tout ce qui change est dans la jauge, à droite de la lumière qui reste (le tube, et son bout droit).
      const reste = Math.round((TUBE.largeur * vie) / VIE_MAX);
      const eteint = { x: TUBE.x + reste, y: VIE.y, largeur: VIE.x + VIE.largeur - TUBE.x - reste, hauteur: VIE.hauteur };
      expect(ecart(pleine, image({ ...etatDeDepart(), vie }), vie === 0 ? VIE : eteint).dehors).toBe(0);
    }
  });

  it('écrit la direction du regard sur la rose, et ses voisines dans les cartouches', () => {
    const nord = image({ ...etatDeDepart(), direction: 'nord' });
    const sud = image({ ...etatDeDepart(), direction: 'sud' });
    for (const r of [ROSE, ...CARTOUCHES]) expect(ecart(nord, sud, r).dedans).toBeGreaterThan(4);
  });
});
