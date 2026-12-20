import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { ECRANS, premierEcran } from '../src/core/depart';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { CARREAU_CENTRAL } from '../src/ouverture/carreaux';
import { cyclesDeLaFenetre, fenetresDeLaVille } from '../src/ouverture/cycles';
import { type Calque, RenduDeLaFenetre } from '../src/ouverture/rendu';
import { FIN_INTRO, FIN_SEQUENCE, TEMPS, ecritureDuTitre, recouvrement } from '../src/ouverture/sequence';
import { BAS_DU_MENU, DUREES, HAUT_DE_L_EMPREINTE, LETTRES_MAX, MISE_EN_PAGE, deplacer, invite, optionSous, optionsDuMenu, pied, zonesDesOptions } from '../src/menu/menu';
import { type EtatDuMenu, RenduDuMenu, pixelsDuTexte } from '../src/menu/rendu';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const json = <T>(chemin: string) => JSON.parse(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url), 'utf8')) as T;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url)));
const palette = json<{ palette: string[] }>('saarburg.palette.json').palette;

function fenetre(): RenduDeLaFenetre {
  const fond = png('saarburg-vide.png');
  const image = indexer(fond.data, fond.width, fond.height, palette);
  const calque = (nom: string): Calque => ({ ...json<{ x: number; y: number; largeur: number; hauteur: number }>(`${nom}.json`), pixels: png(`${nom}.png`).data });
  return new RenduDeLaFenetre(new EcranAnime(image, cyclesDeLaFenetre(image)), palette, calque('garcon'), [1, 2, 3, 4].map((i) => calque(`reflet-${i}`)), fenetresDeLaVille(image));
}

const etat = (e: Partial<EtatDuMenu> = {}): EtatDuMenu => ({
  t: 5,
  options: optionsDuMenu(true, false),
  selection: 0,
  invite: invite('clavier'),
  pied: pied(false),
  sortie: -1,
  duNoir: false,
  ...e,
});

describe('l’ordre des écrans', () => {
  it('commence au studio, sauf si l’adresse nomme un écran', () => {
    expect(ECRANS).toEqual(['titre', 'marche', 'montee', 'ouverture', 'menu', 'bouteille', 'ville', 'route', 'etangs', 'plaine', 'evasion', 'guru', 'passage', 'generique']);
    expect(premierEcran('#generique')).toBe('generique');
    expect(premierEcran('#fin')).toBe('generique');
    expect(premierEcran('#etangs')).toBe('etangs');
    expect(premierEcran('#plaine')).toBe('plaine');
    expect(premierEcran('')).toBe('titre');
    expect(premierEcran('#studio')).toBe('titre');
    expect(premierEcran('#titre')).toBe('menu');
    expect(premierEcran('#menu')).toBe('menu');
    expect(premierEcran('#Bouteille')).toBe('bouteille');
    // Les noms hérités d'un objet JavaScript ne sont pas des écrans.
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
    expect(ecritureDuTitre(FIN_INTRO)).toBe(1);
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
  });

  it('fait le tour des choix, dans les deux sens', () => {
    expect(deplacer(0, 3, 1)).toBe(1);
    expect(deplacer(2, 3, 1)).toBe(0);
    expect(deplacer(0, 3, -1)).toBe(2);
  });

  it('tient dans le grand carreau, entre le titre et l’empreinte de la main', () => {
    const textes = [
      ...optionsDuMenu(true, false, true).map((o) => `> ${o.texte} <`),
      '> FENÊTRE <',
      invite('clavier'),
      invite('tactile'),
      invite('manette', 'CROIX'),
      ...pied(false),
      ...pied(true),
    ];
    for (const texte of textes) {
      expect(texte.length, texte).toBeLessThanOrEqual(LETTRES_MAX);
      for (const p of pixelsDuTexte(texte, MISE_EN_PAGE.haut)) {
        expect(p.x).toBeGreaterThanOrEqual(CARREAU_CENTRAL.x + 2);
        expect(p.x).toBeLessThan(CARREAU_CENTRAL.x + CARREAU_CENTRAL.w - 2);
      }
    }
    // Sous le titre (deux lignes, la seconde finit vers 64), au-dessus de l'empreinte ; le pied sous l'empreinte.
    expect(MISE_EN_PAGE.haut).toBeGreaterThan(70);
    expect(BAS_DU_MENU).toBeLessThan(HAUT_DE_L_EMPREINTE - 10);
    expect(MISE_EN_PAGE.pied).toBeGreaterThan(HAUT_DE_L_EMPREINTE + 15);
    expect(MISE_EN_PAGE.pied + MISE_EN_PAGE.pasDuPied + 7).toBeLessThan(CARREAU_CENTRAL.y + CARREAU_CENTRAL.h);
  });

  it('se touche du doigt : une bande par choix, sans trou ni recouvrement', () => {
    const zones = zonesDesOptions(3);
    for (let i = 0; i < 3; i++) {
      const z = zones[i];
      expect(z.h).toBeGreaterThanOrEqual(16);
      expect(optionSous(z.x + 5, z.y, 3)).toBe(i);
      expect(optionSous(z.x + z.w - 1, z.y + z.h - 1, 3)).toBe(i);
      // Les lettres du choix sont au milieu de sa bande.
      for (const p of pixelsDuTexte('JOUER', MISE_EN_PAGE.haut + i * MISE_EN_PAGE.pas)) expect(optionSous(p.x, p.y, 3)).toBe(i);
    }
    expect(optionSous(10, zones[0].y + 2, 3)).toBe(-1);
    expect(optionSous(160, zones[2].y + zones[2].h, 3)).toBe(-1);
    expect(optionSous(160, MISE_EN_PAGE.invite, 3)).toBe(-1);
    // Avec CONTINUER, quatre choix : le dernier reste au-dessus de l'invite.
    const quatre = zonesDesOptions(4);
    expect(quatre[3].y + quatre[3].h).toBeLessThanOrEqual(MISE_EN_PAGE.invite);
  });

  it('parle au joueur selon ce qu’il a en main', () => {
    expect(invite('clavier')).toContain('ENTRÉE');
    expect(invite('tactile')).toContain('TOUCHE');
    expect(invite('manette', 'CROIX')).toBe('CROIX : CHOISIR');
  });
});

describe('l’image de l’écran titre', () => {
  const rendu = new RenduDuMenu(fenetre());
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
    'garde au plus 256 couleurs par ligne, toutes dans la palette de la fenêtre, du début à la sortie',
    () => {
      // Le menu n'ajoute aucune teinte : la palette de la fenêtre, et ce que la fenêtre dessine elle-même (bois, givre, porteur).
      const permises = new Set(palette);
      for (const [t, tDecor] of [[TEMPS.ecranTitre, 63], [TEMPS.regivrage + 0.3, 72], [TEMPS.regivrage + 1.2, 73], [FIN_SEQUENCE, 74]]) {
        const nu = new Uint8Array(W * H * 4);
        rendu.fenetre.dessiner(t, nu, tDecor);
        for (const c of toutesLesCouleurs(nu, W, H)) permises.add(c);
      }
      const etats: Partial<EtatDuMenu>[] = [
        { t: 0.1, duNoir: true },
        { t: 0.4 },
        { t: 3, selection: 1 },
        { t: 3.3, selection: 2, invite: invite('manette', 'CROIX') },
        { t: 9, options: optionsDuMenu(false, false), pied: pied(true), invite: invite('tactile') },
        { t: 12, sortie: 0.3 },
        { t: 13, sortie: 1.2 },
        { t: 14, sortie: DUREES.sortie },
      ];
      for (const e of etats) {
        const d = dessiner(e);
        expect(maxCouleursParLigne(d, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
        for (const c of toutesLesCouleurs(d, W, H)) expect(permises.has(c), c).toBe(true);
      }
    },
    LONG,
  );

  it('n’écrit que dans le grand carreau : la fenêtre autour est celle de l’intro, arrêtée sur le titre', () => {
    const nu = new Uint8Array(W * H * 4);
    rendu.fenetre.dessiner(TEMPS.ecranTitre, nu, TEMPS.ecranTitre + 5);
    const menu = dessiner();
    const ox = rendu.fenetre.decalageX;
    const dedans = (x: number, y: number) => x >= ox + CARREAU_CENTRAL.x && x < ox + CARREAU_CENTRAL.x + CARREAU_CENTRAL.w && y >= MISE_EN_PAGE.haut - 4 && y < CARREAU_CENTRAL.y + CARREAU_CENTRAL.h;
    expect(differents(menu, nu, (x, y) => !dedans(x, y))).toBe(0);
    expect(differents(menu, nu, dedans)).toBeGreaterThan(400);
  });

  it('montre le choix en cours : il change d’aspect, et il bat', () => {
    const bande = (i: number) => (x: number, y: number) => optionSous(x, y, 3) === i;
    const a = dessiner({ selection: 0 });
    const b = dessiner({ selection: 1 });
    expect(differents(a, b, bande(0))).toBeGreaterThan(20);
    expect(differents(a, b, bande(1))).toBeGreaterThan(20);
    expect(differents(a, b, bande(2))).toBe(0);
    expect(differents(dessiner({ t: 5 }), dessiner({ t: 5.2 }), bande(0))).toBeGreaterThan(20);
  });

  it('apparaît en tramage, et sort du noir quand on ne vient pas de la fenêtre', () => {
    const zone = (x: number, y: number) => optionSous(x, y, 3) >= 0;
    const nu = new Uint8Array(W * H * 4);
    rendu.fenetre.dessiner(TEMPS.ecranTitre, nu, TEMPS.ecranTitre);
    expect(differents(dessiner({ t: 0 }), nu)).toBe(0);
    const peu = new Uint8Array(W * H * 4);
    rendu.fenetre.dessiner(TEMPS.ecranTitre, peu, TEMPS.ecranTitre + 0.3);
    const debut = differents(dessiner({ t: 0.3 }), peu, zone);
    expect(debut).toBeGreaterThan(0);
    const noir = dessiner({ t: 0, duNoir: true });
    expect(toutesLesCouleurs(noir, W, H).size).toBe(1);
    expect(toutesLesCouleurs(dessiner({ t: 0.3, duNoir: true }), W, H).size).toBeGreaterThan(10);
  });

  it('s’efface à la sortie : le givre recouvre le menu, le titre et l’empreinte', () => {
    const fin = dessiner({ t: 20, sortie: DUREES.sortie });
    const couvert = new Uint8Array(W * H * 4);
    rendu.fenetre.dessiner(FIN_SEQUENCE, couvert, TEMPS.ecranTitre + 20);
    expect(differents(fin, couvert)).toBe(0);
  });
});
