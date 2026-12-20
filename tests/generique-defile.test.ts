import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import {
  FONDU,
  IMAGES_DU_DEFILE,
  PASSANTS,
  PREMIER_DEPART,
  SOL,
  bercement,
  defileAuPas,
  dureeDuPassage,
  entree,
  imageDeLaPiece,
  largeur,
} from '../src/generique/defile';
import { ECLAT, etatDuGenerique, hautDeLaBande } from '../src/generique/generique';
import { miseEnPage } from '../src/generique/mise';
import { BAS_DU_MUR_RECULE, DUREE_DU_RECUL, RECUL, placesDuMur, recule, reculDuMur } from '../src/generique/mur';
import { type ImageDuGenerique, RenduDuGenerique, bandeDuGenerique, dessinerLeDefile, dessinerLeMur, dessinerLeSol } from '../src/generique/rendu';
import { LONG, maxCouleursParLigne } from './couleurs';

/** Une image du jeu, par sa clé de BootScene : « plaine-peter-marche-1 » est assets/plaine/peter-marche-1.png. */
function lirePng(cle: string): ImageDuGenerique {
  const i = cle.indexOf('-');
  const p = PNG.sync.read(readFileSync(`assets/${cle.slice(0, i)}/${cle.slice(i + 1)}.png`));
  return { l: p.width, h: p.height, rgba: new Uint8ClampedArray(p.data) };
}
const IMAGES = new Map(IMAGES_DU_DEFILE.map((cle) => [cle, lirePng(cle)]));
const lire = (cle: string) => IMAGES.get(cle) ?? null;

const GENERIQUE = new Map(
  ['mur'].map((cle) => {
    const p = PNG.sync.read(readFileSync(`assets/generique/${cle}.png`));
    return [cle, { l: p.width, h: p.height, rgba: new Uint8ClampedArray(p.data) }];
  }),
);

describe('le générique : le recul de la caméra', () => {
  it('fait rapetisser le mur après l’éclat, en deux secondes, et laisse la place du défilé en bas', () => {
    expect(reculDuMur(ECLAT)).toBe(1);
    expect(reculDuMur(ECLAT + DUREE_DU_RECUL)).toBeCloseTo(RECUL, 9);
    expect(reculDuMur(ECLAT + 50)).toBeGreaterThan(RECUL);
    expect(reculDuMur(ECLAT + 50)).toBeLessThan(1);
    expect(BAS_DU_MUR_RECULE).toBeLessThan(SOL - 40);
    // Chaque vignette reculée est au-dessus de cette ligne.
    for (const p of placesDuMur()) expect(recule(p.cx, p.cy + 17 * p.echelle + 3, RECUL).y).toBeLessThanOrEqual(BAS_DU_MUR_RECULE);
  });
});

describe('le générique : le défilé', () => {
  it('a ses images dans le dépôt, à la taille écrite ; rien qui fasse peur', () => {
    for (const p of PASSANTS)
      for (const q of p.pieces) {
        expect(Math.max(...q.images.map((c) => lire(c)!.l)), `${p.nom} : ${q.images[0]}`).toBe(q.l);
        expect(Math.max(...q.images.map((c) => lire(c)!.h)), `${p.nom} : ${q.images[0]}`).toBe(q.h);
        if (q.ordre) for (const i of q.ordre) expect(q.images[i]).toBeDefined();
      }
    for (const cle of IMAGES_DU_DEFILE) expect(cle).not.toMatch(/ombre|corbeau|mord|grogne|plonge/);
    expect(PASSANTS.filter((p) => p.sorte === 'traverse').length).toBeGreaterThanOrEqual(5);
    expect(PASSANTS.filter((p) => p.sorte === 'apparait').length).toBeGreaterThanOrEqual(4);
  });

  it('commence par l’enfant et Peter, quand la caméra a reculé ; puis au hasard, toujours le même : chacun une fois par tour, sans revenir trop tôt', () => {
    expect(PREMIER_DEPART).toBe(ECLAT + DUREE_DU_RECUL);
    expect(defileAuPas(PREMIER_DEPART - 1)).toEqual([]);
    expect(entree(0)).toEqual({ depart: PREMIER_DEPART, passant: 0, x: 0 });
    const vus = new Set<number>();
    for (let i = 1; i < 300; i++) {
      const e = entree(i);
      vus.add(e.passant);
      expect(e.depart).toBeGreaterThan(entree(i - 1).depart);
      const famille = (j: number) => PASSANTS[j].famille ?? PASSANTS[j].nom;
      for (let d = 1; d <= Math.min(3, i); d++) expect(famille(e.passant), `entrée ${i}`).not.toBe(famille(entree(i - d).passant));
      const p = PASSANTS[e.passant];
      if (p.sorte === 'apparait') {
        expect(e.x).toBeGreaterThanOrEqual(12);
        expect(e.x + largeur(p)).toBeLessThanOrEqual(W - 12);
      }
    }
    expect(vus.size).toBe(PASSANTS.length);
    // Chaque tour montre chacun une fois.
    const N = PASSANTS.length;
    for (let tour = 0; tour < 20; tour++) expect(new Set(Array.from({ length: N }, (_, j) => entree(tour * N + j).passant)).size).toBe(N);
    // Un passant de plus toutes les trois à dix secondes, à peu près.
    const moyenne = (entree(299).depart - entree(0).depart) / 299;
    expect(moyenne).toBeGreaterThan(150);
    expect(moyenne).toBeLessThan(500);
  });

  it('fait passer chacun de droite à gauche, de hors de l’écran à hors de l’écran', () => {
    const p = PASSANTS[0];
    const au = (pas: number) => defileAuPas(pas).find((v) => v.passant === p);
    expect(au(PREMIER_DEPART)!.x).toBeGreaterThanOrEqual(W);
    let avant = W + 10;
    for (let pas = PREMIER_DEPART; pas < PREMIER_DEPART + dureeDuPassage(p); pas += 25) {
      const v = au(pas)!;
      expect(v.x).toBeLessThanOrEqual(avant);
      expect(v.alpha).toBe(1);
      avant = v.x;
    }
    expect(avant + largeur(p)).toBeLessThan(25);
    expect(au(PREMIER_DEPART + dureeDuPassage(p))).toBeUndefined();
  });

  it('fait apparaître les autres en fondu, puis les efface en fondu', () => {
    let i = 1;
    while (PASSANTS[entree(i).passant].sorte !== 'apparait') i++;
    const e = entree(i);
    const p = PASSANTS[e.passant];
    const au = (pas: number) => defileAuPas(pas).find((v) => v.passant === p && v.x === e.x);
    expect(au(e.depart)!.alpha).toBe(0);
    expect(au(e.depart + FONDU / 2)!.alpha).toBeCloseTo(0.5, 9);
    expect(au(e.depart + FONDU)!.alpha).toBe(1);
    expect(au(e.depart + FONDU + p.duree)!.alpha).toBe(1);
    expect(au(e.depart + 2 * FONDU + p.duree - 10)!.alpha).toBeCloseTo(10 / FONDU, 9);
    expect(au(e.depart + 2 * FONDU + p.duree)).toBeUndefined();
  });

  it('garde tout le défilé sous le mur et dans l’écran, bercements compris', () => {
    for (let pas = PREMIER_DEPART; pas < PREMIER_DEPART + 50 * 600; pas += 13)
      for (const v of defileAuPas(pas))
        for (const q of v.passant.pieces) {
          const h = Math.round(q.h * q.echelle);
          const haut = v.passant.bas - q.dy - bercement(q, v.t) - h;
          expect(haut, v.passant.nom).toBeGreaterThan(BAS_DU_MUR_RECULE);
          expect(v.passant.bas - q.dy - bercement(q, v.t), v.passant.nom).toBeLessThanOrEqual(H);
          expect(q.images[imageDeLaPiece(q, v.t)], v.passant.nom).toBeDefined();
        }
  });

  it(
    'garde le pixel art sous 256 couleurs par ligne : le mur reculé et ses cubes, le mot de la fin, le sol et le défilé',
    () => {
      const planche = GENERIQUE.get('mur')!;
      const places = placesDuMur();
      const mise = miseEnPage(() => null);
      const bande = bandeDuGenerique(mise, () => null);
      const sortie = new Uint8ClampedArray(W * H * 4);
      let pire = 0;
      for (let pas = PREMIER_DEPART; pas < PREMIER_DEPART + 50 * 300; pas += 47) {
        sortie.fill(0);
        // Les faces des cubes qui tournent comptées sans leur ombrage : c'est un effet de lumière.
        dessinerLeMur(sortie, planche, places, pas, false);
        dessinerLeSol(sortie, pas);
        // Ceux qui apparaissent sont comptés entiers : le fondu est un effet.
        dessinerLeDefile(sortie, defileAuPas(pas), lire, false);
        const e = etatDuGenerique();
        e.pas = pas;
        const haut = hautDeLaBande(e, mise.milieuDuStudio) + Math.round(H / 2 - recule(W / 2, H / 2, reculDuMur(pas)).y);
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const s = ((haut + y) * W + x) * 4;
            if (haut + y >= 0 && haut + y < bande.hauteur && bande.rgba[s + 3]) sortie.set([bande.rgba[s], bande.rgba[s + 1], bande.rgba[s + 2], 255], (y * W + x) * 4);
          }
        pire = Math.max(pire, maxCouleursParLigne(sortie, W, H));
      }
      expect(pire).toBeLessThanOrEqual(COULEURS_MAX);
    },
    LONG,
  );

  it('se dessine dans le générique : le sol en bas, l’enfant et Peter qui passent, le nom du studio monté avec le mur', () => {
    const mise = miseEnPage(() => null);
    const rendu = new RenduDuGenerique(bandeDuGenerique(mise, () => null), mise.milieuDuStudio, GENERIQUE.get('mur')!, lire);
    const e = etatDuGenerique();
    e.pas = PREMIER_DEPART + 300;
    const sortie = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(e, sortie);
    // Le sol : la ligne claire en haut du tapis de neige.
    let neige = 0;
    for (let x = 0; x < W; x++) if (sortie[(SOL * W + x) * 4] === 238) neige++;
    expect(neige).toBeGreaterThan(W / 2);
    // L'enfant et Peter, au-dessus du sol, là où le défilé les met.
    const v = defileAuPas(e.pas).find((vu) => vu.passant === PASSANTS[0])!;
    let personnage = 0;
    for (let y = SOL - 40; y < SOL; y++)
      for (let x = Math.max(0, v.x); x < Math.min(W, v.x + largeur(PASSANTS[0])); x++) {
        const o = (y * W + x) * 4;
        if (sortie[o] + sortie[o + 1] + sortie[o + 2] > 150) personnage++;
      }
    expect(personnage).toBeGreaterThan(100);
    // Le nom du studio, au milieu du mur reculé.
    const milieu = Math.round(recule(W / 2, H / 2, RECUL).y);
    let claires = 0;
    for (let y = milieu - 6; y < milieu + 6; y++)
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        if (sortie[o] + sortie[o + 1] + sortie[o + 2] > 400) claires++;
      }
    expect(claires).toBeGreaterThan(100);
  });
});
