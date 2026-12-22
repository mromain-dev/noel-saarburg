import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { ECRANS, premierEcran } from '../src/core/depart';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { cyclesDeLaFenetre, fenetresDeLaVille } from '../src/ouverture/cycles';
import { type Calque, RenduDeLaFenetre } from '../src/ouverture/rendu';
import { FIN_INTRO, FIN_SEQUENCE, TEMPS, recouvrement } from '../src/ouverture/sequence';
import { MOTS_DU_TITRE } from '../src/ouverture/titre';
import { DUREES, QUESTION, REPONSE_SURE, deplacer, invite, largeurTexte, optionSous, optionsDuMenu, pied, reponsesALaQuestion, suiteDuChoix, tientSurUneRangee, yDeLInvite, zonesDesOptions } from '../src/menu/menu';
import { PLAQUE, cyclesDeLEcranTitre } from '../src/menu/places';
import { type EtatDuMenu, type LogoDuMenu, RenduDuMenu, etatDuFondu } from '../src/menu/rendu';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const jsonEcran = <T>(chemin: string) => JSON.parse(readFileSync(new URL(`../assets/ecran-titre/${chemin}`, import.meta.url), 'utf8')) as T;
const pngEcran = (chemin: string) => PNG.sync.read(readFileSync(new URL(`../assets/ecran-titre/${chemin}`, import.meta.url)));
const paletteEcran = jsonEcran<{ palette: string[] }>('ecran.palette.json').palette;
const paletteLogo = jsonEcran<{ palette: string[] }>('logo.palette.json').palette;

const jsonOuv = <T>(chemin: string) => JSON.parse(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url), 'utf8')) as T;
const pngOuv = (chemin: string) => PNG.sync.read(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url)));
const paletteOuv = jsonOuv<{ palette: string[] }>('saarburg.palette.json').palette;

function fenetre(): RenduDeLaFenetre {
  const fond = pngOuv('saarburg-vide.png');
  const image = indexer(fond.data, fond.width, fond.height, paletteOuv);
  const calque = (nom: string): Calque => ({
    ...jsonOuv<{ x: number; y: number; largeur: number; hauteur: number }>(`${nom}.json`),
    pixels: pngOuv(`${nom}.png`).data,
  });
  return new RenduDeLaFenetre(
    new EcranAnime(image, cyclesDeLaFenetre(image)),
    paletteOuv,
    calque('garcon'),
    [1, 2, 3, 4].map((i) => calque(`reflet-${i}`)),
    fenetresDeLaVille(image),
  );
}

function construireRendu(avecFenetre = false): RenduDuMenu {
  const fondPng = pngEcran('ecran.png');
  const image = indexer(fondPng.data, fondPng.width, fondPng.height, paletteEcran);
  const ecran = new EcranAnime(image, cyclesDeLEcranTitre(image));
  const meta = jsonEcran<{
    largeur: number;
    hauteur: number;
    lettres: { lettre: string; x: number; y: number; largeur: number; hauteur: number; fichier: string }[];
  }>('lettres.json');
  const logo: LogoDuMenu = {
    largeur: meta.largeur,
    hauteur: meta.hauteur,
    palette: paletteLogo,
    lettres: meta.lettres.map((l) => {
      const p = pngEcran(l.fichier);
      return { lettre: l.lettre, x: l.x, y: l.y, image: indexer(p.data, p.width, p.height, paletteLogo) };
    }),
  };
  return new RenduDuMenu(ecran, logo, avecFenetre ? fenetre() : undefined);
}

const etat = (e: Partial<EtatDuMenu> = {}): EtatDuMenu => ({
  t: 5,
  options: optionsDuMenu(true, false),
  selection: 0,
  invite: invite('clavier'),
  pied: pied(false),
  sortie: -1,
  duNoir: true,
  ...e,
});

describe('l’ordre des écrans', () => {
  it('commence au studio, sauf si l’adresse nomme un écran', () => {
    expect(ECRANS).toEqual(['titre', 'marche', 'montee', 'ouverture', 'menu', 'bouteille', 'ville', 'route', 'etangs', 'plaine', 'evasion', 'guru', 'passage', 'notice', 'sequence', 'lettre', 'generique']);
    expect(premierEcran('#generique')).toBe('generique');
    expect(premierEcran('#fin')).toBe('sequence');
    expect(premierEcran('#sequence')).toBe('sequence');
    expect(premierEcran('#lettre')).toBe('lettre');
    expect(premierEcran('#etangs')).toBe('etangs');
    expect(premierEcran('#plaine')).toBe('plaine');
    expect(premierEcran('')).toBe('titre');
    expect(premierEcran('#studio')).toBe('titre');
    expect(premierEcran('#titre')).toBe('menu');
    expect(premierEcran('#menu')).toBe('menu');
    expect(premierEcran('#Bouteille')).toBe('bouteille');
    expect(premierEcran('#constructor')).toBe('titre');
    expect(premierEcran('#__proto__')).toBe('titre');
    expect(premierEcran('#tostring')).toBe('titre');
    expect(premierEcran('#ville')).toBe('ville');
    expect(premierEcran('#route')).toBe('route');
    expect(premierEcran('#nimporte-quoi')).toBe('titre');
  });

  it('arrête l’intro quand le titre est écrit, avant que le givre le recouvre', () => {
    expect(FIN_INTRO).toBeGreaterThan(TEMPS.titreEcrit);
    expect(FIN_INTRO).toBeLessThan(TEMPS.regivrage);
    expect(MOTS_DU_TITRE.at(-1)!.fin).toBe(TEMPS.titreEcrit);
    expect(recouvrement(FIN_INTRO)).toBe(0);
    expect(DUREES.sortie).toBeCloseTo(FIN_SEQUENCE - TEMPS.regivrage);
  });
});

describe('le menu de l’écran titre', () => {
  it('propose de jouer d’abord, puis l’intro, puis le plein écran là où il existe', () => {
    expect(optionsDuMenu(true, false).map((o) => o.choix)).toEqual(['jouer', 'intro', 'plein-ecran']);
    expect(optionsDuMenu(false, false).map((o) => o.choix)).toEqual(['jouer', 'intro']);
    expect(optionsDuMenu(true, false)[2].texte).toBe('PLEIN ÉCRAN');
    expect(optionsDuMenu(true, true)[2].texte).toBe('FENÊTRE');
  });

  it('propose CONTINUER en premier, seulement avec une partie gardée', () => {
    expect(optionsDuMenu(true, false, false).map((o) => o.choix)).toEqual(['jouer', 'intro', 'plein-ecran']);
    expect(optionsDuMenu(true, false, true).map((o) => o.choix)).toEqual(['continuer', 'jouer', 'intro', 'plein-ecran']);
    expect(optionsDuMenu(true, false, true)[0].texte).toBe('CONTINUER');
    // À côté de CONTINUER, JOUER dit ce qu'il fait.
    expect(optionsDuMenu(true, false, false)[0].texte).toBe('JOUER');
    expect(optionsDuMenu(true, false, true)[1].texte).toBe('NOUVELLE PARTIE');
  });

  it('n’efface jamais une partie gardée d’un seul appui : la question d’abord, et « garder » en cours', () => {
    // Aucun choix du menu n'efface la partie, quel que soit le doigt : NOUVELLE PARTIE pose la question.
    for (const o of [...optionsDuMenu(true, false, true), ...optionsDuMenu(false, false, true)]) {
      const suite = suiteDuChoix(o.choix, true);
      expect(suite.type === 'partir' && suite.efface, o.texte).toBe(false);
    }
    expect(suiteDuChoix('jouer', true)).toEqual({ type: 'question' });
    // Les deux réponses : une seule efface ; celle en cours à l'arrivée garde la partie et ramène au menu.
    const reponses = reponsesALaQuestion();
    expect(reponses.map((r) => r.choix)).toEqual(['effacer', 'garder']);
    expect(suiteDuChoix('effacer', true)).toEqual({ type: 'partir', vers: 'bouteille', efface: true });
    expect(suiteDuChoix(reponses[REPONSE_SURE].choix, true)).toEqual({ type: 'menu' });
    // Sans partie gardée, rien à perdre : JOUER part tout de suite.
    expect(suiteDuChoix('jouer', false)).toEqual({ type: 'partir', vers: 'bouteille', efface: true });
    expect(suiteDuChoix('continuer', true)).toEqual({ type: 'partir', vers: 'continuer', efface: false });
  });

  it('pose la question au-dessus de ses réponses ; un second appui au même endroit ne touche pas « OUI, EFFACER »', () => {
    const reponses = reponsesALaQuestion();
    const zones = zonesDesOptions(reponses);
    const y = yDeLInvite(reponses);
    expect(largeurTexte(QUESTION)).toBeLessThanOrEqual(PLAQUE.w);
    expect(y).toBeGreaterThanOrEqual(PLAQUE.y);
    for (const z of zones) expect(y + 7).toBeLessThan(z.y);
    // Partout sur NOUVELLE PARTIE, avec trois ou quatre choix : la réponse qui efface n'est pas dessous.
    for (const opts of [optionsDuMenu(true, false, true), optionsDuMenu(false, false, true)]) {
      const nouvelle = zonesDesOptions(opts)[opts.findIndex((o) => o.choix === 'jouer')];
      for (let py = nouvelle.y; py < nouvelle.y + nouvelle.h; py++)
        for (let px = nouvelle.x; px < nouvelle.x + nouvelle.w; px++) {
          const i = optionSous(px, py, reponses);
          expect(i < 0 || reponses[i].choix === 'garder', `${px}, ${py}`).toBe(true);
        }
    }
  });

  it('fait le tour des choix, dans les deux sens', () => {
    expect(deplacer(0, 3, 1)).toBe(1);
    expect(deplacer(2, 3, 1)).toBe(0);
    expect(deplacer(0, 3, -1)).toBe(2);
  });

  it('centre les cartouches dans la plaque, avec deux, trois ou quatre choix, sans recouvrement', () => {
    const centrePlaque = PLAQUE.x + PLAQUE.w / 2;
    for (const opts of [optionsDuMenu(false, false, false), optionsDuMenu(true, false, false), optionsDuMenu(false, false, true), optionsDuMenu(true, false, true), optionsDuMenu(true, true, true), reponsesALaQuestion()]) {
      const zones = zonesDesOptions(opts);
      expect(zones.length).toBe(opts.length);
      for (const z of zones) {
        expect(z.x).toBeGreaterThanOrEqual(PLAQUE.x);
        expect(z.x + z.w).toBeLessThanOrEqual(PLAQUE.x + PLAQUE.w);
        expect(z.y).toBeGreaterThanOrEqual(PLAQUE.y);
        expect(z.y + z.h).toBeLessThanOrEqual(PLAQUE.y + PLAQUE.h);
      }
      // Aucun recouvrement entre deux cartouches.
      for (let i = 0; i < zones.length; i++) {
        for (let j = i + 1; j < zones.length; j++) {
          const a = zones[i];
          const b = zones[j];
          const chevauche = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          expect(chevauche).toBe(false);
        }
      }
      // Chaque rangée est centrée horizontalement dans la plaque.
      const parLigne = new Map<number, typeof zones>();
      for (const z of zones) parLigne.set(z.y, [...(parLigne.get(z.y) ?? []), z]);
      for (const ligne of parLigne.values()) {
        const gauche = Math.min(...ligne.map((z) => z.x));
        const droite = Math.max(...ligne.map((z) => z.x + z.w));
        expect(Math.abs((gauche + droite) / 2 - centrePlaque)).toBeLessThanOrEqual(1);
      }
    }
    expect(tientSurUneRangee(optionsDuMenu(true, false, false))).toBe(true);
    expect(tientSurUneRangee(optionsDuMenu(true, false, true))).toBe(false);
  });

  it('se touche du doigt : chaque cartouche répond sous ses pixels, et rien à côté', () => {
    for (const opts of [optionsDuMenu(true, false, false), optionsDuMenu(true, false, true), reponsesALaQuestion()]) {
      const zones = zonesDesOptions(opts);
      zones.forEach((z, i) => {
        expect(optionSous(z.x, z.y, opts)).toBe(i);
        expect(optionSous(z.x + Math.floor(z.w / 2), z.y + Math.floor(z.h / 2), opts)).toBe(i);
        expect(optionSous(z.x + z.w - 1, z.y + z.h - 1, opts)).toBe(i);
      });
      expect(optionSous(10, 10, opts)).toBe(-1);
      expect(optionSous(PLAQUE.x - 5, PLAQUE.y + 5, opts)).toBe(-1);
    }
  });

  it('parle au joueur selon ce qu’il a en main', () => {
    expect(invite('clavier')).toContain('ENTRÉE');
    expect(invite('tactile')).toContain('TOUCHE');
    expect(invite('manette', 'CROIX')).toBe('CROIX : CHOISIR');
  });
});

describe('l’image du nouvel écran titre', () => {
  const rendu = construireRendu(true);
  const dessiner = (e: Partial<EtatDuMenu> = {}) => {
    const d = new Uint8Array(W * H * 4);
    rendu.dessiner(etat(e), d);
    return d;
  };
  const differents = (a: Uint8Array, b: Uint8Array, dans?: (x: number, y: number) => boolean) => {
    let n = 0;
    for (let i = 0; i < W * H; i++) {
      if (dans && !dans(i % W, Math.floor(i / W))) continue;
      if (a[i * 4] !== b[i * 4] || a[i * 4 + 1] !== b[i * 4 + 1] || a[i * 4 + 2] !== b[i * 4 + 2]) n++;
    }
    return n;
  };

  it(
    'garde au plus 256 couleurs par ligne, et toutes les teintes dans la palette de l’écran et du logo hors fondu',
    () => {
      const permises = new Set([...paletteEcran, ...paletteLogo]);
      const pleins: Partial<EtatDuMenu>[] = [
        { t: 3, selection: 0 },
        { t: 3.5, selection: 1, options: optionsDuMenu(true, false, true) },
        { t: 4, selection: REPONSE_SURE, options: reponsesALaQuestion(), invite: QUESTION },
        { t: 9.5, selection: 2, invite: invite('manette', 'CROIX') },
        { t: 10.2, options: optionsDuMenu(false, false), pied: pied(true), invite: invite('tactile') },
      ];
      for (const e of pleins) {
        const d = dessiner(e);
        expect(maxCouleursParLigne(d, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
        for (const c of toutesLesCouleurs(d, W, H)) expect(permises.has(c), c).toBe(true);
      }
      // Pendant les fondus par la palette aussi : au plus 256 couleurs par ligne.
      const fondus: Partial<EtatDuMenu>[] = [
        { t: 0.25, duNoir: true },
        { t: 0.75, duNoir: false },
        { t: 1.25, duNoir: false },
        { t: 12, sortie: 0.3 },
        { t: 12, sortie: 1.2 },
        { t: 12, sortie: DUREES.sortie },
      ];
      for (const e of fondus) {
        const d = dessiner(e);
        expect(maxCouleursParLigne(d, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      }
    },
    LONG,
  );

  it('montre le choix en cours sur son cartouche, et il respire doucement', () => {
    const opts = optionsDuMenu(true, false, false);
    const zone = (i: number) => (x: number, y: number) => optionSous(x, y, opts) === i;
    const a = dessiner({ t: 5, selection: 0, options: opts });
    const b = dessiner({ t: 5, selection: 1, options: opts });
    expect(differents(a, b, zone(0))).toBeGreaterThan(20);
    expect(differents(a, b, zone(1))).toBeGreaterThan(20);
    expect(differents(a, b, zone(2))).toBe(0);
    // Respiration douce entre deux instants.
    expect(differents(dessiner({ t: 5, selection: 0, options: opts }), dessiner({ t: 6.2, selection: 0, options: opts }), zone(0))).toBeGreaterThan(10);
  });

  it('enchaîne les fondus par la palette : après l’intro, venu d’ailleurs, et à la sortie', () => {
    // Après l'intro : 0,5 s de maintien sur la fenêtre givrée, 0,5 s de fondu au noir, 0,5 s de sortie du noir.
    expect(etatDuFondu(etat({ t: 0.2, duNoir: false }))).toMatchObject({ surIntro: true, lumiere: 1 });
    expect(etatDuFondu(etat({ t: 0.75, duNoir: false })).surIntro).toBe(true);
    expect(etatDuFondu(etat({ t: 0.75, duNoir: false })).lumiere).toBeLessThan(1);
    expect(etatDuFondu(etat({ t: 1.25, duNoir: false })).surIntro).toBe(false);
    expect(etatDuFondu(etat({ t: 1.25, duNoir: false })).lumiere).toBeGreaterThan(0);
    expect(etatDuFondu(etat({ t: 1.6, duNoir: false }))).toMatchObject({ surIntro: false, lumiere: 1 });

    // Venu d'ailleurs : noir à t=0, plein éclat après DUREES.entree.
    const noir = dessiner({ t: 0, duNoir: true });
    expect(toutesLesCouleurs(noir, W, H).size).toBe(1);
    expect(toutesLesCouleurs(dessiner({ t: 0.3, duNoir: true }), W, H).size).toBeGreaterThan(10);

    // Sortie : tout glisse vers le noir.
    const fin = dessiner({ t: 20, sortie: DUREES.sortie });
    expect(toutesLesCouleurs(fin, W, H).size).toBe(1);
  });
});
