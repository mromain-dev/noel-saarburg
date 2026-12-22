import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { COULEURS_CADRE } from '../src/ouverture/cadre';
import { describe, expect, it } from 'vitest';
import { COULEURS_DECOR, COULEURS_MAX, H, W } from '../src/config';
import { estCouleurAmiga } from '../src/gfx/palette';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { CARREAUX, CARREAU_CENTRAL, dansRect } from '../src/ouverture/carreaux';
import { CIEL_COPPER, ZONE_CASCADE, ZONE_SAPIN, copperDeLaFenetre, cyclesDeLaFenetre } from '../src/ouverture/cycles';
import { GivreDuCarreau } from '../src/ouverture/givreDuCarreau';
import { BORD, GIVRE, GIVRE_BLANC, GIVRE_BLEU, GIVRE_CLAIR, SANS, distanceAuCoin, etatGivre, niveauGivre } from '../src/ouverture/givre';
import { Neige, pixelLibre } from '../src/ouverture/neige';
import { HAUTEUR_PORTEUR, LARGEUR_PORTEUR, TRAJET, etatDuPorteur, pixelsDuPorteur } from '../src/ouverture/porteur';
import {
  COUPS,
  EMPREINTE,
  FIN_DEGIVRAGE,
  FIN_INTRO,
  FIN_SEQUENCE,
  REFLET,
  TEMPS,
  coupsSonnes,
  empreinte,
  etoileFilante,
  fonduDEntree,
  givreAuTemps,
  illumination,
  imageDuReflet,
  instantDuCoup,
  ondes,
  presenceDuGarcon,
  presenceDuReflet,
  recouvrement,
  vibration,
} from '../src/ouverture/sequence';
import { fenetresDeLaVille } from '../src/ouverture/cycles';
import { RenduDeLaFenetre, type Calque } from '../src/ouverture/rendu';
import { Gravure } from '../src/ouverture/gravure';
import { tempsDeLaMesure, DEBUTS } from '../src/ouverture/musique';
import { MOTS_DU_TITRE, debutsDesLettres, traitsDuTitre } from '../src/ouverture/titre';
import garcon from '../assets/ouverture/garcon.json';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

const lire = (chemin: string) => PNG.sync.read(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url)));
const couleursDe = (png: PNG) => {
  const out = new Set<string>();
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3]) out.add(hex(png.data[i], png.data[i + 1], png.data[i + 2]));
  return out;
};
const palette = JSON.parse(readFileSync(new URL('../assets/ouverture/saarburg.palette.json', import.meta.url), 'utf8')) as {
  palette: string[];
};

describe('les images de l’ouverture', () => {
  it('ont la résolution Amiga', () => {
    for (const f of ['saarburg-vide.png']) {
      const png = lire(f);
      expect([320, W]).toContain(png.width);
      expect(png.height).toBe(H);
    }
  });

  it('n’utilisent que des couleurs Amiga, 32 au plus pour tout l’écran', () => {
    expect(palette.palette.length).toBeLessThanOrEqual(COULEURS_MAX);
    for (const c of palette.palette) expect(estCouleurAmiga(c)).toBe(true);
  });

  it('partagent la palette du décor (200 couleurs au plus) ; porteur et givre restent sous les 256 registres', () => {
    expect(palette.palette.length).toBeLessThanOrEqual(COULEURS_DECOR);
    const toutes = new Set<string>(palette.palette);
    for (const f of ['saarburg-vide.png', 'garcon.png']) for (const c of couleursDe(lire(f))) expect(palette.palette).toContain(c);
    // Les reflets prennent leur rampe de teintes pâles, à part.
    for (const f of ['reflet-1.png', 'reflet-2.png', 'reflet-3.png', 'reflet-4.png']) for (const c of couleursDe(lire(f))) toutes.add(c);
    for (const pose of ['marche', 'arret', 'regard'] as const) for (const p of pixelsDuPorteur(pose, 1)) toutes.add(p.couleur);
    for (const c of [GIVRE_BLANC, GIVRE_CLAIR, GIVRE_BLEU, ...Object.values(COULEURS_CADRE)]) toutes.add(c);
    expect(toutes.size).toBeLessThanOrEqual(COULEURS_MAX);
  });

  it('placent le garçon dans l’écran, en bas à gauche', () => {
    const g = lire('garcon.png');
    expect(garcon.largeur).toBe(g.width);
    expect(garcon.hauteur).toBe(g.height);
    expect(garcon.x).toBeGreaterThanOrEqual(0);
    expect(garcon.x + garcon.largeur).toBeLessThanOrEqual(W);
    expect(garcon.y + garcon.hauteur).toBeGreaterThanOrEqual(H);
  });
});

describe('le givre', () => {
  const c = CARREAU_CENTRAL;

  it('couvre tout le carreau au début et rien à la fin', () => {
    expect(etatGivre(c, c.x + 40, c.y + 60, 1)).toBe(GIVRE);
    expect(etatGivre(c, c.x, c.y, 0)).toBe(SANS);
  });

  it('tient plus longtemps dans les coins qu’au centre', () => {
    const centre = { x: c.x + Math.floor(c.w / 2), y: c.y + Math.floor(c.h / 2) };
    expect(distanceAuCoin(c, c.x, c.y)).toBeLessThan(0.05);
    expect(distanceAuCoin(c, centre.x, centre.y)).toBeGreaterThan(0.95);
    expect(etatGivre(c, centre.x, centre.y, 0.5)).toBe(SANS);
    expect([GIVRE, BORD]).toContain(etatGivre(c, c.x + 1, c.y + 1, 0.5));
  });

  it('se pose d’après ses tables, à la règle : rien sur le verre dégagé, une frange toujours pleine, un givre qui laisse voir', () => {
    for (const c of [CARREAUX[0], CARREAUX[8]]) {
      const givre = new GivreDuCarreau(c);
      for (const niveau of [0, 0.2, 0.5, 0.85, 1]) {
        const image = new Int32Array(320 * H);
        givre.poser(image, 320, niveau, { t: 3, force: 0 }, null);
        let translucides = 0;
        let givres = 0;
        // Les écarts se comptent, et se vérifient à la fin : un `expect` par pixel prendrait sept secondes.
        let horsDuVerre = 0;
        let trousDansLaFrange = 0;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < 320; x++) {
            const pose = image[y * 320 + x] !== 0;
            const etat = dansRect(c, x, y) ? etatGivre(c, x, y, niveau) : SANS;
            if (etat === SANS) horsDuVerre += pose ? 1 : 0;
            else if (etat === BORD) trousDansLaFrange += pose ? 0 : 1;
            else {
              givres++;
              if (!pose) translucides++;
            }
          }
        expect([horsDuVerre, trousDansLaFrange]).toEqual([0, 0]);
        if (niveau >= 0.5) expect(givres).toBeGreaterThan(200);
        if (niveau === 0.5) expect(translucides / givres).toBeGreaterThan(0.1);
      }
    }
  });

  it('quitte les carreaux dans leur ordre', () => {
    expect(niveauGivre(0, 3)).toBeLessThan(niveauGivre(2, 3));
    expect(niveauGivre(0, 0)).toBe(1);
    expect(niveauGivre(3, 20)).toBe(0);
  });

  it('suit des carreaux qui restent dans l’image', () => {
    for (const k of CARREAUX) {
      expect(k.x).toBeGreaterThanOrEqual(0);
      expect(k.y).toBeGreaterThanOrEqual(0);
      expect(k.x + k.w).toBeLessThanOrEqual(W);
      expect(k.y + k.h).toBeLessThanOrEqual(H);
    }
  });
});

describe('la neige', () => {
  it('ne tombe pas sur les montants', () => {
    expect(pixelLibre(36, 40)).toBe(false); // montant entre deux carreaux
    expect(pixelLibre(300, 40)).toBe(true);
  });

  it('est toujours la même pour une même graine', () => {
    const a = new Neige(20, 7);
    const b = new Neige(20, 7);
    for (let i = 0; i < 500; i++) {
      a.pas();
      b.pas();
    }
    expect(a.flocons).toEqual(b.flocons);
  });
});

describe('le porteur de sapin', () => {
  it('reste dans sa case de 18 × 18', () => {
    for (const pose of ['marche', 'arret', 'regard'] as const) {
      for (let i = 0; i < 4; i++) {
        for (const p of pixelsDuPorteur(pose, i)) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThan(LARGEUR_PORTEUR);
          expect(p.y).toBeGreaterThanOrEqual(-1);
          expect(p.y).toBeLessThan(HAUTEUR_PORTEUR);
        }
      }
    }
  });

  it('traverse le pont puis s’arrête et lève la tête', () => {
    expect(etatDuPorteur(TEMPS.porteur, TEMPS.porteur, TEMPS.regard).x).toBe(TRAJET.depart);
    const milieu = etatDuPorteur(TEMPS.porteur + 3, TEMPS.porteur, TEMPS.regard);
    expect(milieu.pose).toBe('marche');
    expect(milieu.x).toBeLessThan(TRAJET.depart);
    expect(etatDuPorteur(TEMPS.garconApparait, TEMPS.porteur, TEMPS.regard)).toEqual({ x: TRAJET.arrivee, pose: 'arret', image: 0 });
    expect(etatDuPorteur(TEMPS.regard + 0.1, TEMPS.porteur, TEMPS.regard).pose).toBe('regard');
  });

  it('change d’image en marchant', () => {
    const a = JSON.stringify(pixelsDuPorteur('marche', 0));
    const b = JSON.stringify(pixelsDuPorteur('marche', 1));
    expect(a).not.toBe(b);
  });
});

describe('le minutage de la séquence', () => {
  it('dégivre, montre le garçon, puis regivre tout', () => {
    expect(givreAuTemps(0, 0)).toBe(1);
    expect(givreAuTemps(0, FIN_DEGIVRAGE)).toBe(0);
    expect(presenceDuGarcon(TEMPS.garconApparait - 0.1)).toBe(0);
    expect(presenceDuGarcon(TEMPS.minuit)).toBe(1);
    expect(presenceDuGarcon(TEMPS.garconParti)).toBe(0);
    for (let o = 0; o <= 3; o++) expect(givreAuTemps(o, FIN_SEQUENCE)).toBe(1);
  });

  it('fait arriver le porteur avant le garçon', () => {
    const arrivee = TEMPS.porteur + (TRAJET.depart - TRAJET.arrivee) / TRAJET.vitesse;
    expect(arrivee).toBeLessThanOrEqual(TEMPS.garconApparait);
  });
});

describe('le reflet du garçon dans la vitre', () => {
  it('ferme les yeux à l’étoile filante, puis les rouvre en souriant au premier coup', () => {
    expect(imageDuReflet(REFLET.apparait - 0.1)).toBe(-1);
    expect(imageDuReflet(REFLET.apparait + 0.1)).toBe(0);
    expect(imageDuReflet(REFLET.miClos + 0.1)).toBe(1);
    expect(REFLET.fermes).toBeGreaterThan(TEMPS.etoile);
    expect(REFLET.sourire).toBeGreaterThanOrEqual(TEMPS.minuit);
    expect(imageDuReflet(REFLET.fermes + 0.1)).toBe(2);
    expect(imageDuReflet(REFLET.sourire + 0.1)).toBe(3);
    expect(imageDuReflet(TEMPS.garconParti)).toBe(-1);
  });

  it('reste pâle, et s’efface avec le garçon', () => {
    for (let t = 0; t < FIN_SEQUENCE; t += 0.1) expect(presenceDuReflet(t)).toBeLessThanOrEqual(REFLET.intensite);
    expect(presenceDuReflet(TEMPS.garconParti - 0.01)).toBeLessThan(0.05);
  });

  it('apparaît en même temps que le garçon, au même rythme : c’est son reflet', () => {
    expect(REFLET.apparait).toBe(TEMPS.garconApparait);
    for (let t = 0; t < FIN_SEQUENCE; t += 0.05) {
      expect(presenceDuReflet(t) > 0).toBe(presenceDuGarcon(t) > 0);
      expect(presenceDuReflet(t)).toBeCloseTo(REFLET.intensite * presenceDuGarcon(t), 6);
    }
  });

  it('se pose dans le grand carreau du centre, sans toucher le garçon de trop', () => {
    const centre = CARREAU_CENTRAL;
    for (let i = 1; i <= 4; i++) {
      const r = JSON.parse(readFileSync(new URL(`../assets/ouverture/reflet-${i}.json`, import.meta.url), 'utf8'));
      expect(r.x).toBeGreaterThanOrEqual(centre.x);
      expect(r.x + r.largeur).toBeLessThanOrEqual(centre.x + centre.w);
      expect(r.y).toBeGreaterThanOrEqual(centre.y);
    }
  });
});

describe('la fenêtre animée (cycle de couleurs et copper)', () => {
  const png = lire('saarburg-vide.png');
  const image = indexer(png.data, png.width, png.height, palette.palette);
  const cycles = cyclesDeLaFenetre(image);
  const ecran = new EcranAnime(image, cycles);
  const copper = copperDeLaFenetre(palette.palette);
  const rendu = (t: number) => {
    const sortie = new Uint8Array(W * H * 4);
    ecran.rendre(t, sortie, copper);
    return sortie;
  };

  it('garde au plus 32 couleurs par ligne, toutes Amiga', () => {
    for (const t of [0, 0.37, 3.7, 12.3, 20]) {
      const s = rendu(t);
      expect(maxCouleursParLigne(s, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(s, W, H)) expect(estCouleurAmiga(c)).toBe(true);
    }
  }, LONG);

  it('fait couler la cascade, et seulement elle', () => {
    const a = rendu(0);
    const b = rendu(0.2);
    const lw = ecran.image.largeur;
    const ox = lw > 320 ? Math.floor((lw - 320) / 2) : 0;
    let change = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < lw; x++) {
        const i = (y * lw + x) * 4;
        const differe = a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2];
        if (!differe) continue;
        // Hors de la cascade, du sapin et des étoiles, rien ne bouge (le copper ne dépend pas du temps).
        expect(ecran.cycleDuPixel[y * lw + x]).toBeGreaterThanOrEqual(0);
        if (dansRect(ZONE_CASCADE, x - ox, y)) change++;
      }
    }
    expect(change).toBeGreaterThan(500);
  }, LONG);

  it('trouve des lumières dans le sapin et des étoiles dans le ciel', () => {
    const lw = ecran.image.largeur;
    const ox = lw > 320 ? Math.floor((lw - 320) / 2) : 0;
    const compter = (k: number) => [...ecran.cycleDuPixel].filter((c) => c === k).length;
    expect(compter(1)).toBeGreaterThan(60);
    expect(compter(2)).toBeGreaterThan(5);
    for (let i = 0; i < lw * H; i++) if (ecran.cycleDuPixel[i] === 1) expect(dansRect(ZONE_SAPIN, (i % lw) - ox, Math.floor(i / lw))).toBe(true);
  });

  it('fonce le ciel par le copper, en haut seulement', () => {
    expect(copper(CIEL_COPPER.haut)?.size).toBeGreaterThan(0);
    expect(copper(CIEL_COPPER.bas + 1)).toBeUndefined();
    expect(copper(0)).toBeUndefined();
  });
});

describe('minuit et le titre dans le givre', () => {
  it('sonne douze coups, une mesure entre deux, le dernier avant le calme', () => {
    expect(coupsSonnes(TEMPS.minuit - 0.01)).toBe(0);
    expect(coupsSonnes(TEMPS.minuit)).toBe(1);
    expect(coupsSonnes(instantDuCoup(COUPS))).toBe(COUPS);
    expect(coupsSonnes(FIN_SEQUENCE)).toBe(COUPS);
    expect(instantDuCoup(COUPS)).toBe(TEMPS.dernierCoup);
    expect(TEMPS.dernierCoup).toBeLessThan(TEMPS.finDuCalme);
  });

  it('fait repousser le givre au cinquième coup, des bords vers le centre, et couvre tout au douzième', () => {
    expect(givreAuTemps(3, TEMPS.illumination - 0.1)).toBe(0);
    expect(givreAuTemps(3, TEMPS.illumination + 3)).toBeGreaterThan(givreAuTemps(0, TEMPS.illumination + 3));
    for (let o = 0; o <= 3; o++) expect(givreAuTemps(o, TEMPS.dernierCoup)).toBe(1);
  });

  it('allume les couleurs du givre entre le cinquième coup et le calme', () => {
    expect(illumination(TEMPS.illumination - 0.1)).toBe(0);
    expect(illumination(TEMPS.illumination + 2)).toBe(1);
    expect(illumination(TEMPS.finDuCalme)).toBe(0);
  });

  it('fait vibrer l’écran à chaque coup, puis tout se calme', () => {
    for (let k = 1; k <= COUPS; k++) {
      let secousse = 0;
      for (let d = 0; d < 0.3; d += 0.02) {
        const v = vibration(instantDuCoup(k) + d);
        secousse = Math.max(secousse, Math.abs(v.x) + Math.abs(v.y));
      }
      expect(secousse).toBeGreaterThanOrEqual(2);
    }
    expect(vibration(TEMPS.minuit - 0.1)).toEqual({ x: 0, y: 0 });
    expect(vibration(instantDuCoup(3) + 1)).toEqual({ x: 0, y: 0 });
    expect(ondes(instantDuCoup(2) + 0.5)).toBeGreaterThan(1);
    expect(ondes(TEMPS.finDuCalme + 0.1)).toBe(0);
  });

  it('passe l’étoile filante avant que le garçon ferme les yeux', () => {
    expect(etoileFilante(TEMPS.etoile - 0.1)).toBe(-1);
    expect(etoileFilante(TEMPS.etoile + 0.6)).toBeGreaterThan(0);
    expect(etoileFilante(REFLET.fermes + 1)).toBe(-1);
  });

  it('laisse l’empreinte en buée, puis nette dans le givre qui repousse', () => {
    expect(empreinte(TEMPS.garconSefface - 0.1)).toBe('aucune');
    expect(empreinte(TEMPS.garconSefface + 0.1)).toBe('buee');
    expect(empreinte(TEMPS.illumination + 0.1)).toBe('nette');
    expect(EMPREINTE.x).toBeGreaterThanOrEqual(CARREAU_CENTRAL.x);
  });

  it('écrit le titre dans le grand carreau, au-dessus de l’empreinte, puis le recouvre', () => {
    const traits = traitsDuTitre();
    // La largeur du doigt et son bourrelet tiennent aussi dans le carreau.
    const [xs, ys] = [0, 1].map((n) => traits.flatMap((t) => t.points.map((p) => p[n])));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(CARREAU_CENTRAL.x + 4);
    expect(Math.max(...xs)).toBeLessThan(CARREAU_CENTRAL.x + CARREAU_CENTRAL.w - 4);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(CARREAU_CENTRAL.y + 4);
    expect(Math.max(...ys)).toBeLessThan(EMPREINTE.y - 20);
    expect(recouvrement(TEMPS.regivrage)).toBe(0);
    expect(recouvrement(FIN_SEQUENCE)).toBe(1);
  });

  it('écrit d’un seul doigt : un trait après l’autre, douze lettres, chaque mot dans sa mesure', () => {
    const traits = traitsDuTitre();
    expect(traits[0].debut).toBe(TEMPS.titre);
    expect(traits.at(-1)!.fin).toBeCloseTo(TEMPS.titreEcrit, 6);
    for (let i = 1; i < traits.length; i++) expect(traits[i].debut).toBeGreaterThan(traits[i - 1].fin);
    // Un point par pixel de chemin, ou presque : le doigt ne saute jamais.
    for (const t of traits) for (let i = 1; i < t.points.length; i++) expect(Math.hypot(t.points[i][0] - t.points[i - 1][0], t.points[i][1] - t.points[i - 1][1])).toBeLessThan(3);
    expect(debutsDesLettres()).toHaveLength(MOTS_DU_TITRE.map((m) => m.mot).join('').length);
    expect(DEBUTS.fenetre + MOTS_DU_TITRE[1].debut).toBeCloseTo(tempsDeLaMesure(46), 6);
    expect(DEBUTS.fenetre + MOTS_DU_TITRE[2].debut).toBeCloseTo(tempsDeLaMesure(47), 6);
  });

  it('commence par la fenêtre vue du dehors, qui laisse place à la pièce', () => {
    expect(fonduDEntree(0)).toBe(0);
    expect(fonduDEntree(TEMPS.fondu)).toBe(1);
  });
});

describe('le doigt dans le givre (gravure.ts)', () => {
  const NUIT = 255 << 24;
  /** L'image du grand carreau à l'instant `t`, sur une nuit toute noire. */
  const photo = (g: Gravure, t: number, recouvre = 0): Int32Array => {
    const image = new Int32Array(320 * H).fill(NUIT);
    g.aLInstant(t);
    g.poser(image, 320, t, null, recouvre);
    return image;
  };
  /** Les pixels où l'on voit la nuit, dans le carreau. */
  const verre = (image: Int32Array): number => {
    let n = 0;
    for (let y = CARREAU_CENTRAL.y; y < CARREAU_CENTRAL.y + CARREAU_CENTRAL.h; y++)
      for (let x = CARREAU_CENTRAL.x; x < CARREAU_CENTRAL.x + CARREAU_CENTRAL.w; x++) if (image[y * 320 + x] === NUIT) n++;
    return n;
  };

  it('part d’une neige sans un trou, et la creuse jusqu’au verre, lettre après lettre', () => {
    const g = new Gravure();
    expect(verre(photo(g, TEMPS.finDuCalme))).toBe(0);
    let avant = 0;
    for (const { fin } of MOTS_DU_TITRE) {
      const n = verre(photo(g, fin));
      expect(n).toBeGreaterThan(avant + 200);
      avant = n;
    }
  });

  it('fait tomber des grains, qui s’entassent en bas, puis tout se calme', () => {
    const g = new Gravure();
    const bouge = (t: number) => {
      const a = photo(g, t);
      const b = photo(g, t + 0.1);
      let n = 0;
      // Sous le titre, là où le doigt ne va pas : ce qui change, ce sont les grains (et quelques éclats).
      for (let o = 175 * 320; o < a.length; o++) if (a[o] !== b[o]) n++;
      return n;
    };
    expect(bouge(TEMPS.titre - 0.2)).toBeLessThan(60);
    expect(bouge(57.5)).toBeGreaterThan(150);
    const [avant, apres] = [photo(g, TEMPS.titre), photo(g, FIN_INTRO)];
    const bas = (CARREAU_CENTRAL.y + CARREAU_CENTRAL.h - 1) * 320;
    let neige = 0;
    for (let x = CARREAU_CENTRAL.x; x < CARREAU_CENTRAL.x + CARREAU_CENTRAL.w; x++) if (avant[bas + x] !== apres[bas + x]) neige++;
    expect(neige).toBeGreaterThan(40);
  });

  it('donne la même image pour la même seconde : pas à pas, d’un bond, ou en revenant en arrière', () => {
    const pasAPas = new Gravure();
    for (let t = 50; t < 56.5; t += 0.02) pasAPas.aLInstant(t);
    const bond = new Gravure();
    const attendue = photo(pasAPas, 56.5);
    expect(photo(bond, 56.5)).toEqual(attendue);
    photo(bond, FIN_INTRO);
    expect(photo(bond, 56.5)).toEqual(attendue);
  });

  it('se laisse recouvrir par le givre à la toute fin', () => {
    expect(verre(photo(new Gravure(), FIN_SEQUENCE, 1))).toBe(0);
  });
});

describe('l’image complète de la fenêtre', () => {
  const png = lire('saarburg-vide.png');
  const image = indexer(png.data, png.width, png.height, palette.palette);
  const calque = (nom: string, place: { x: number; y: number; largeur: number; hauteur: number }): Calque => ({ ...place, pixels: lire(`${nom}.png`).data });
  const reflets = [1, 2, 3, 4].map((i) => calque(`reflet-${i}`, JSON.parse(readFileSync(new URL(`../assets/ouverture/reflet-${i}.json`, import.meta.url), 'utf8'))));
  const rendu = new RenduDeLaFenetre(new EcranAnime(image, cyclesDeLaFenetre(image)), palette.palette, calque('garcon', garcon), reflets, fenetresDeLaVille(image));

  it('garde au plus 32 couleurs par ligne, toutes Amiga, à chaque moment de la séquence', () => {
    const instants = [0.3, 0.9, 2.5, 6, 9, 13.5, 17.5, 19.6, 20.5, 23.5, 24.5, 26.6, 27.4, 30, 33.5, 36.2, 40, 45, 48.9, 50, 53, 56.4, 59, 62];
    for (const t of instants) {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(t, sortie);
      expect(maxCouleursParLigne(sortie, W, H), `à ${t} s`).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
    }
  }, LONG);

  it('éteint des fenêtres de la ville au début, et les allume toutes avant l’arrivée du garçon', () => {
    const f = fenetresDeLaVille(image);
    expect(f.pixels.length).toBeGreaterThan(100);
    expect(Math.max(...f.allumage)).toBeLessThan(TEMPS.garconApparait);
  });
});
