import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { CHOIX_DE_LA_LUMIERE, type CarteDeRelief, GENOU, LUMIERE_MAX, PALIERS, adoucir, brilleSeul, carteDeRelief, clarte, colonnesDuRelief, eclat, enPaliers, normalesDe, normalesDuRelief, renvoieUnReflet } from '../src/gfx/lumiere';
import { rgb } from '../src/gfx/palette';
import { DIRECTIONS } from '../src/ville/carte';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { VUE } from '../src/ville/interface';
import { CartesDeLumiere, LAMPES_FIXES, TOUT_ALLUME, TamponDeLumiere, eclairer, hauteursDesMurs, vueDeLaLampe, vueDeLaLune } from '../src/ville/lumiere';
import { RenduDeLaVille } from '../src/ville/rendu';
import { cameraDe } from '../src/ville/vue';
import { LONG, maxCouleursParLigne } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) if (existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url))) images[nom] = lire(`../assets/ville/${nom}.png`);
/** Les cartes de relief dessinées (assets/marche/relief/ et assets/ville/relief/), comme dans le jeu. */
const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
for (const nom of noms) {
  const url = new URL(`../assets/${dossier}/relief/${nom}.png`, import.meta.url);
  if (!existsSync(url)) continue;
  const png = PNG.sync.read(readFileSync(url));
  reliefs[nom] = carteDeRelief(png.data, png.width, png.height);
}
const facades = new Facades(images, palette, reliefs);
const allume = new RenduDeLaVille(facades, palette);
const eteint = new RenduDeLaVille(facades, palette, {}, { lumiere: false });

/** L'image de l'écran depuis (x, y), dans une direction. */
function image(rendu: RenduDeLaVille, etat: Partial<EtatDeLaVille>): Uint8Array {
  const sortie = new Uint8Array(W * H * 4);
  rendu.dessiner({ ...etatDeDepart(), pas: 400, ...etat }, 0, sortie);
  return sortie;
}

/** La clarté moyenne d'un rectangle de la vue. */
function clarteMoyenne(sortie: Uint8Array, x0: number, y0: number, l: number, h: number): number {
  let s = 0;
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + l; x++) {
      const o = ((VUE.y + y) * W + VUE.x + x) * 4;
      s += 0.3 * sortie[o] + 0.59 * sortie[o + 1] + 0.11 * sortie[o + 2];
    }
  return s / (l * h);
}

describe('les outils de la lumière (src/gfx/lumiere.ts)', () => {
  const pal = ['#000000', '#404040', '#808080', '#c0c0c0', '#ffffff'];
  const fabriquer = (largeur: number, hauteur: number, registre: (x: number, y: number) => number): ImageIndexee => {
    const registres = new Uint8Array(largeur * hauteur);
    for (let y = 0; y < hauteur; y++) for (let x = 0; x < largeur; x++) registres[y * largeur + x] = registre(x, y);
    return { largeur, hauteur, registres, palette: pal };
  };

  it('tire des normales droites d’une image unie, penchées vers le sombre d’une pente', () => {
    const unie = normalesDe(fabriquer(8, 8, () => 2));
    for (let i = 0; i < 64; i++) expect([Math.abs(unie.nx[i]), Math.abs(unie.ny[i]), unie.nz[i]]).toEqual([0, 0, 1]);
    // De plus en plus clair vers la droite : la surface monte vers la droite, sa flèche penche vers la gauche.
    const pente = normalesDe(fabriquer(10, 6, (x) => Math.min(4, Math.floor(x / 2))));
    const i = 3 * 10 + 4;
    expect(pente.nx[i]).toBeLessThan(-0.05);
    expect(Math.abs(pente.ny[i])).toBeLessThan(1e-6);
    expect(Math.hypot(pente.nx[i], pente.ny[i], pente.nz[i])).toBeCloseTo(1, 5);
  });

  it('ne fait pas plonger le bord d’un objet dans le vide', () => {
    const tache = normalesDe(fabriquer(9, 9, (x, y) => (Math.abs(x - 4) <= 2 && Math.abs(y - 4) <= 2 ? 3 : TRANSPARENT)));
    // Le bord gauche de la tache, entouré de vide : sa flèche reste droite.
    expect(tache.nz[4 * 9 + 2]).toBeCloseTo(1, 5);
  });

  it('reconnaît ce qui brille seul (fenêtres) et ce qui renvoie un reflet (neige)', () => {
    expect(brilleSeul(rgb('#ffcc33'))).toBe(true);
    expect(brilleSeul(rgb('#ff9922'))).toBe(true);
    expect(brilleSeul(rgb('#eeeeff'))).toBe(false);
    expect(brilleSeul(rgb('#d8b088'))).toBe(false); // l'enduit beige, la peau
    expect(renvoieUnReflet(rgb('#eeeeff'))).toBe(true);
    expect(renvoieUnReflet(rgb('#ffcc33'))).toBe(false);
  });

  it('ramène la lumière à six paliers, la trame seulement sur le liseré', () => {
    const vues = new Set<number>();
    for (let s = 0; s <= 2; s += 0.01) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) vues.add(enPaliers(s, x, y));
    expect(vues.size).toBe(PALIERS + 1);
    expect(Math.max(...vues)).toBeCloseTo(LUMIERE_MAX);
    // Au milieu d'un palier, pas de trame : les seize places donnent la même valeur.
    const milieu = new Set<number>();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) milieu.add(enPaliers((2.1 / PALIERS) * LUMIERE_MAX, x, y));
    expect(milieu.size).toBe(1);
  });

  it('calcule l’éclat d’un reflet sans Math.pow', () => {
    expect(eclat(0.9)).toBeCloseTo(0.9 ** 24, 10);
    expect(eclat(-0.5)).toBe(0);
  });

  it('plie la lumière forte : jamais plus claire que le dessin', () => {
    expect(adoucir(0.3)).toBe(0.3);
    expect(adoucir(GENOU)).toBe(GENOU);
    let avant = 0;
    for (const l of [0.7, 1, 1.5, 2, 3, 5, 20]) {
      const a = adoucir(l);
      expect(a).toBeGreaterThan(avant);
      expect(a).toBeLessThan(1);
      avant = a;
    }
    // La montée reste douce au genou : pas de cassure.
    expect(adoucir(GENOU + 0.001) - GENOU).toBeCloseTo(0.001, 4);
  });

  it('tire les normales d’une carte de relief dessinée : une bosse regarde vers l’extérieur', () => {
    // Une bosse ronde au milieu d'une carte plate de 9 × 9.
    const rgba = new Uint8Array(9 * 9 * 4);
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 9; x++) {
        const d = Math.hypot(x - 4, y - 4);
        rgba[(y * 9 + x) * 4] = Math.round(Math.max(0, 1 - d / 4) * 255);
        rgba[(y * 9 + x) * 4 + 3] = 255;
      }
    const carte = carteDeRelief(rgba, 9, 9);
    const n = normalesDuRelief(carte);
    expect(n.nx[4 * 9 + 2]).toBeLessThan(-0.2);
    expect(n.nx[4 * 9 + 6]).toBeGreaterThan(0.2);
    expect(n.ny[2 * 9 + 4]).toBeLessThan(-0.2);
    expect(Math.abs(n.nx[4 * 9 + 4])).toBeLessThan(0.05);
    // Gardées : le même calcul ne se refait pas.
    expect(normalesDuRelief(carte)).toBe(n);
    // Recadrée sur des colonnes, comme une façade sur son mur.
    const coupee = colonnesDuRelief(carte, 2, 5);
    expect(coupee.largeur).toBe(5);
    expect(coupee.hauteurs[4 * 5 + 2]).toBe(carte.hauteurs[4 * 9 + 4]);
  });

  it('garde le choix de Mathieu', () => {
    expect(CHOIX_DE_LA_LUMIERE).toMatchObject({ relief: true, reflets: true, ombres: true, lune: true, halo: true, rendu: 'paliers', force: 1.9, nuit: 0.3 });
  });
});

describe('la lumière de la ville (src/ville/lumiere.ts)', () => {
  const murs = hauteursDesMurs(facades);
  const hautMax = Math.max(...murs);

  it('laisse la lune sur la place, et la cache dans la rue étroite de la fonderie', () => {
    expect(vueDeLaLune(murs, hautMax, 9.5, 5.5, 0)).toBe(1);
    expect(vueDeLaLune(murs, hautMax, 5.5, 2.5, 0)).toBe(0);
    // En haut d'une façade, la lune passe au-dessus des toits d'en face.
    expect(vueDeLaLune(murs, hautMax, 5.5, 2.5, hautMax)).toBe(1);
  });

  it('arrête la lumière d’une lampe aux murs', () => {
    const veilleur = LAMPES_FIXES[0];
    // Sur le pont, à côté de lui : il éclaire.
    expect(vueDeLaLampe(murs, veilleur, 5.5, 3.5, 0)).toBe(1);
    // Au bas de la rue de la fonderie, il éclaire encore ; plus haut, derrière l'angle de la maison, un mur les sépare.
    expect(vueDeLaLampe(murs, veilleur, 5.5, 2.9, 0)).toBe(1);
    expect(vueDeLaLampe(murs, veilleur, 5.2, 1.5, 0)).toBe(0);
    // Trop loin : rien.
    expect(vueDeLaLampe(murs, veilleur, 12.5, 4.5, 0)).toBe(0);
  });

  it('calcule les ombres une fois, et les relit lissées', () => {
    const cartes = new CartesDeLumiere(facades);
    expect(cartes.surLeSol(0, 9.5, 5.5)).toBeCloseTo(1);
    expect(cartes.surLeSol(0, 5.5, 2.5)).toBeCloseTo(0);
    expect(cartes.indiceDeLaFace(5, 0, 'sud')).toBeGreaterThanOrEqual(0);
    expect(cartes.indiceDeLaFace(5, 2, 'nord')).toBe(-1);
  });

  it('garde la couleur de ce qui brille seul, éclaire la nuit, et ajoute le brouillard', () => {
    const tampon = new TamponDeLumiere();
    tampon.commencer();
    const cartes = new CartesDeLumiere(facades);
    const cam = cameraDe(9, 5, 'nord');
    // Trois pixels de sol, à la même place : une fenêtre (brille seule), de la neige dans la nuit, de la neige voilée.
    tampon.surface(10, 140, 1, [255, 204, 51], 1, 0, 0, 1, 0, 1);
    tampon.surface(11, 140, 1, [238, 238, 255], 1, 0, 0, 1, 0, 2);
    tampon.surface(12, 140, 1, [238, 238, 255], 1, 0, 0, 1, 1, 2);
    const vue = new Uint8Array(VUE.largeur * VUE.hauteur * 4);
    eclairer(tampon, cartes, cam, 0, [44, 58, 120], vue, VUE.largeur, 0, 0, { lune: false, lanterne: false, lampes: false, reflets: false, paliers: true, halo: false });
    const poses = new Map<number, number[]>();
    for (const x of [10, 11, 12]) poses.set(x, [...vue.subarray((140 * VUE.largeur + x) * 4, (140 * VUE.largeur + x) * 4 + 3)]);
    expect(poses.get(10)).toEqual([255, 204, 51]);
    const nuit = poses.get(11)!;
    expect(nuit[0]).toBeLessThan(100);
    expect(nuit[2]).toBeGreaterThan(nuit[0]);
    expect(poses.get(12)).toEqual([44, 58, 120]);
  });

  it('ne brûle pas le dessin, même sous deux lanternes à la fois', () => {
    // Sur le pont, face au nord (la capture de Mathieu) : la lanterne de Peter et celle du veilleur s'additionnent.
    const cam = cameraDe(5, 3, 'nord');
    const cartes = new CartesDeLumiere(facades);
    const tampon = new TamponDeLumiere();
    tampon.commencer();
    // Un mur juste devant Peter, qui le regarde (vers le sud) ; un pixel par profondeur, de tout près à un peu plus loin.
    const base: [number, number, number] = [200, 150, 90];
    for (let k = 0; k < 8; k++) tampon.surface(100 + k, 100, 2, base, 0.4 + 0.1 * k, 0, 1, 0, 0, 0);
    const vue = new Uint8Array(VUE.largeur * VUE.hauteur * 4);
    eclairer(tampon, cartes, cam, 0, [44, 58, 120], vue, VUE.largeur, 0, 0, { ...TOUT_ALLUME, reflets: false, halo: false });
    let eclaire = false;
    for (let k = 0; k < 8; k++) {
      const o = (100 * VUE.largeur + 100 + k) * 4;
      for (let c = 0; c < 3; c++) expect(vue[o + c]).toBeLessThanOrEqual(base[c]);
      // La lanterne l'éclaire bien : plus clair que la nuit seule (le rouge dépasse la moitié du dessin).
      if (vue[o] > base[0] * 0.6) eclaire = true;
    }
    expect(eclaire).toBe(true);
  });

  it('met un petit halo autour de ce qui brille seul : un anneau de quatre pixels au plus, qui laisse la fenêtre intacte', () => {
    const cam = cameraDe(9, 5, 'nord');
    const cartes = new CartesDeLumiere(facades);
    const tampon = new TamponDeLumiere();
    tampon.commencer();
    // Un mur sombre, et au milieu une fenêtre de 8 × 8 pixels qui brille seule, avec un croisillon sombre au centre.
    for (let y = 80; y < 120; y++)
      for (let x = 80; x < 120; x++) {
        const fenetre = x >= 96 && x < 104 && y >= 96 && y < 104;
        const croisillon = fenetre && (x === 99 || y === 99);
        tampon.surface(x, y, 2, fenetre && !croisillon ? [255, 204, 51] : [60, 50, 70], 1, 0, 1, 0, 0, fenetre && !croisillon ? 1 : 0);
      }
    const sans = new Uint8Array(VUE.largeur * VUE.hauteur * 4);
    const avec = new Uint8Array(VUE.largeur * VUE.hauteur * 4);
    const eteintes = { lune: false, lanterne: false, lampes: false, reflets: false, paliers: false };
    eclairer(tampon, cartes, cam, 0, [44, 58, 120], sans, VUE.largeur, 0, 0, { ...eteintes, halo: false });
    eclairer(tampon, cartes, cam, 0, [44, 58, 120], avec, VUE.largeur, 0, 0, { ...eteintes, halo: true });
    const rouge = (img: Uint8Array, x: number, y: number) => img[(y * VUE.largeur + x) * 4];
    // La fenêtre garde sa couleur ; à un ou deux pixels du bord, le mur s'éclaire ; à cinq, plus rien.
    expect(rouge(avec, 97, 97)).toBe(rouge(sans, 97, 97));
    expect(rouge(avec, 94, 100)).toBeGreaterThan(rouge(sans, 94, 100) + 20);
    expect(rouge(avec, 95, 100)).toBeGreaterThan(rouge(sans, 95, 100) + 20);
    expect(rouge(avec, 91, 100)).toBe(rouge(sans, 91, 100));
    expect(rouge(avec, 100, 108)).toBe(rouge(sans, 100, 108));
    // Le croisillon, au milieu de la fenêtre, garde presque son dessin : le halo est un anneau autour, pas un voile dessus.
    expect(rouge(avec, 99, 101) - rouge(sans, 99, 101)).toBeLessThan(rouge(avec, 95, 100) - rouge(sans, 95, 100));
  });

  it('lit le relief dessiné du mur de ruelle : le tuyau avance, au lieu de rester au niveau du mur', () => {
    const carte = reliefs['mur-ruelle'];
    expect(carte).toBeDefined();
    const image = images['mur-ruelle']!;
    expect([carte!.largeur, carte!.hauteur]).toEqual([image.largeur, image.hauteur]);
    expect(facades.reliefsIgnores).toEqual([]);
    expect(facades.texture('mur-ruelle').normales).toBeDefined();
    // Sur une bande du milieu du mur, la colonne la plus haute est celle du tuyau.
    const L = carte!.largeur;
    const enColonne = (f: (i: number) => number, x: number) => {
      let s = 0;
      for (let y = 40; y < 80; y++) s += f(y * L + x);
      return s / 40;
    };
    const hauteur = (x: number) => enColonne((i) => carte!.hauteurs[i], x);
    let tuyau = 10;
    for (let x = 10; x < 32; x++) if (hauteur(x) > hauteur(tuyau)) tuyau = x;
    let mur = 0;
    for (let x = 40; x < 80; x++) mur += hauteur(x) / 40;
    expect(hauteur(tuyau)).toBeGreaterThan(mur + 0.25);
    // La clarté, elle, le laissait presque au niveau du mur : le tuyau est bleu sombre, avec un reflet clair.
    const clartes = image.palette.map((hex) => clarte(rgb(hex)));
    const clair = (x: number) => enColonne((i) => clartes[image.registres[i]], x);
    let clarteDuMur = 0;
    for (let x = 40; x < 80; x++) clarteDuMur += clair(x) / 40;
    expect((clair(tuyau - 1) + clair(tuyau) + clair(tuyau + 1)) / 3).toBeLessThan(clarteDuMur + 0.1);
    // Le relief dessiné le fait rond et en avant : son flanc gauche regarde à gauche, son flanc droit à droite.
    const n = normalesDuRelief(carte!);
    expect(enColonne((i) => n.nx[i], tuyau - 2)).toBeLessThan(-0.3);
    expect(enColonne((i) => n.nx[i], tuyau + 1)).toBeGreaterThan(0.3);
  });

  it('lit le relief dessiné des portes et du garde-corps : la porte de la cour en retrait du mur, les planches clouées devant la porte condamnée', () => {
    for (const nom of ['porte-cour', 'porte-condamnee', 'garde-corps'] as const) {
      const carte = reliefs[nom];
      expect(carte).toBeDefined();
      expect([carte!.largeur, carte!.hauteur]).toEqual([images[nom]!.largeur, images[nom]!.hauteur]);
      expect(facades.texture(nom).normales).toBeDefined();
    }
    expect(facades.reliefsIgnores).toEqual([]);
    const moyenne = (nom: 'porte-cour' | 'porte-condamnee', x0: number, x1: number, y0: number, y1: number) => {
      const c = reliefs[nom]!;
      let t = 0;
      let n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (c.pleins[y * c.largeur + x]) (t += c.hauteurs[y * c.largeur + x]), n++;
      return t / n;
    };
    // La porte de la cour (le milieu, sous l'arc) est plus basse que les pierres du mur, à gauche et à droite.
    expect(moyenne('porte-cour', 36, 60, 28, 62)).toBeLessThan((moyenne('porte-cour', 0, 14, 20, 66) + moyenne('porte-cour', 82, 96, 20, 66)) / 2 - 0.1);
    // Les planches en croix de la porte condamnée avancent : la ligne du milieu de la croix est plus haute que la porte au-dessus d'elle.
    expect(moyenne('porte-condamnee', 44, 52, 140, 148)).toBeGreaterThan(moyenne('porte-condamnee', 40, 44, 126, 132) + 0.2);
  });

  it.each(['maison-colombages', 'maison-ocre', 'maison-bleue', 'boulangerie', 'fonderie', 'grande-maison'] as const)('lit le relief dessiné de %s : les vitres allumées en retrait, et le même relief dans le miroir', (maison) => {
    const carte = reliefs[maison]!;
    expect(carte).toBeDefined();
    expect(facades.texture(maison).normales).toBeDefined();
    expect(facades.reliefsIgnores).toEqual([]);
    // Les vitres jaunes vif (pas l'enduit ocre) sont le plus clair de l'image : la clarté les mettait en avant ; le relief dessiné les enfonce.
    const image = images[maison]!;
    const couleurs = image.palette.map(rgb);
    let vitres = 0;
    let nVitres = 0;
    let toutes = 0;
    let n = 0;
    for (let i = 0; i < image.registres.length; i++) {
      if (!carte.pleins[i] || image.registres[i] === TRANSPARENT) continue;
      const [r, g, b] = couleurs[image.registres[i]];
      toutes += carte.hauteurs[i];
      n++;
      if (r > 220 && g > 190 && b < 120) {
        vitres += carte.hauteurs[i];
        nVitres++;
      }
    }
    expect(nVitres).toBeGreaterThan(100);
    expect(vitres / nVitres).toBeLessThan(toutes / n - 0.1);
    // La maison retournée, quand elle existe, a la carte retournée.
    const retournee = `${maison}-miroir`;
    if (!(IMAGES_DE_LA_MARCHE as readonly string[]).includes(retournee)) return;
    expect(facades.texture(retournee as NomDImage).normales).toBeDefined();
    const miroir = reliefs[retournee as NomDImage]!;
    const L = carte.largeur;
    for (const [x, y] of [[10, 60], [40, 100], [80, 150]]) expect(miroir.hauteurs[y * L + L - 1 - x]).toBe(carte.hauteurs[y * L + x]);
  });

  it('lit le relief dessiné du sol : la neige au-dessus des pavés, avec le relief doux du sol', () => {
    const texture = facades.texture('sol');
    const carte = texture.relief!;
    expect(carte).toBeDefined();
    expect([carte.largeur, carte.hauteur]).toEqual([texture.image.largeur, texture.image.hauteur]);
    // La neige est le plus clair du sol, les pavés le plus sombre : la carte met l'une au-dessus des autres.
    const clartes = texture.image.palette.map((hex) => clarte(rgb(hex)));
    let neige = 0;
    let nNeige = 0;
    let paves = 0;
    let nPaves = 0;
    for (let i = 0; i < texture.image.registres.length; i++) {
      const c = clartes[texture.image.registres[i]];
      if (c > 0.6) {
        neige += carte.hauteurs[i];
        nNeige++;
      } else if (c < 0.3) {
        paves += carte.hauteurs[i];
        nPaves++;
      }
    }
    expect(nNeige).toBeGreaterThan(100);
    expect(nPaves).toBeGreaterThan(100);
    expect(neige / nNeige).toBeGreaterThan(paves / nPaves + 0.2);
  });

  it('laisse de côté une carte de relief qui n’a pas la taille de son image', () => {
    const fausse = carteDeRelief(new Uint8Array(10 * 10 * 4), 10, 10);
    const avecFausse = new Facades(images, palette, { 'mur-ruelle': fausse });
    expect(avecFausse.reliefsIgnores).toEqual(['mur-ruelle']);
    expect(avecFausse.texture('mur-ruelle').normales).toBeUndefined();
  });

  it('assombrit la ville la nuit, sauf les fenêtres allumées', () => {
    // Au bas de la rue de la fonderie, face au nord.
    // Sans la parallaxe, qui fait glisser les vitres en retrait : on compare ici la couleur, pixel à pixel.
    const sansParallaxe = new RenduDeLaVille(facades, palette);
    sansParallaxe.reglagesDuRelief.parallaxe = false;
    const avec = image(sansParallaxe, { x: 5, y: 4, direction: 'nord' });
    const sans = image(eteint, { x: 5, y: 4, direction: 'nord' });
    expect(clarteMoyenne(avec, 0, 0, VUE.largeur, VUE.hauteur)).toBeLessThan(clarteMoyenne(sans, 0, 0, VUE.largeur, VUE.hauteur) * 0.8);
    // Les pixels jaunes vifs (les fenêtres) de la face la plus proche gardent leur couleur.
    let fenetres = 0;
    let gardees = 0;
    const ox = eteint.decalageX;
    for (let y = VUE.y; y < VUE.y + VUE.hauteur; y++)
      for (let x = ox + VUE.x; x < ox + VUE.x + 40; x++) {
        const o = (y * W + x) * 4;
        if (!brilleSeul([sans[o], sans[o + 1], sans[o + 2]])) continue;
        fenetres++;
        if (avec[o] === sans[o] && avec[o + 1] === sans[o + 1] && avec[o + 2] === sans[o + 2]) gardees++;
      }
    expect(fenetres).toBeGreaterThan(20);
    expect(gardees / fenetres).toBeGreaterThan(0.9);
  });

  it('montre la lanterne de Peter : la face juste devant lui est plus claire au milieu qu’au loin', () => {
    // Face au mur de la ruelle, tout près : la lanterne l'éclaire.
    const etat = { x: 9, y: 8, direction: 'est' as const };
    const sortie = image(allume, etat);
    const pres = clarteMoyenne(sortie, 90, 60, 40, 30);
    const sans = image(eteint, etat);
    expect(pres).toBeGreaterThan(clarteMoyenne(sans, 90, 60, 40, 30) * 0.6);
  });

  it('donne la même image pour le même état, et une lumière qui vacille avec le temps', () => {
    const a = image(allume, { x: 6, y: 4, direction: 'nord', pas: 900 });
    const b = image(allume, { x: 6, y: 4, direction: 'nord', pas: 900 });
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const c = image(allume, { x: 6, y: 4, direction: 'nord', pas: 937 });
    expect(Buffer.from(a).equals(Buffer.from(c))).toBe(false);
  });

  it('laisse le pixel art compter ses 256 couleurs par ligne sans la lumière, partout', () => {
    let pire = 0;
    for (const [x, y] of [[1, 4], [5, 2], [8, 5], [9, 8], [13, 2], [7, 9]])
      for (const direction of DIRECTIONS) pire = Math.max(pire, maxCouleursParLigne(image(eteint, { x, y, direction }), W, H));
    expect(pire).toBeLessThanOrEqual(COULEURS_MAX);
  }, LONG);
});
