import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { FONT_CHARS } from '../src/gfx/glyphs';
import { DISPOSITIONS } from '../src/input/manetteAEcran';
import { FIL, type Halte, etapeDeLaRoute } from '../src/jeu/progression';
import {
  CADRE,
  COLONNE_IMAGE,
  COLONNE_TEXTE,
  DUREES_DE_LA_NOTICE,
  ECHELLE_DU_TITRE,
  LETTRES,
  LIGNES_MAX,
  Y_DU_TITRE,
  avancerLaNotice,
  clarte,
  cleDe,
  faconDe,
  gardeFinie,
  jeuDe,
  largeurDuTexte,
  largeurDuTitre,
  miseEnPage,
  noticeDe,
  noticeFinie,
  noticeNeuve,
  touchesDe,
} from '../src/notice/notice';
import { type ImageDeNotice, RenduDeLaNotice } from '../src/notice/rendu';
import { type Facon, HISTOIRES_DE_LA_ROUTE, INVITE, type Jeu, NOTICES, PAUSE, RUBRIQUES } from '../src/notice/textes';
import { SCENES } from '../src/scenes/fil';
import { maxCouleursParLigne } from './couleurs';

const FACONS: readonly Facon[] = ['clavier', 'manette', 'doigt'];
const JEUX: readonly Jeu[] = ['ville', 'route', 'etangs', 'plaine', 'evasion'];
/** Les haltes qui ont une notice. */
const HALTES = FIL.filter((h) => jeuDe(h) !== null);

/** Tous les textes d'une notice, pour une façon de jouer. */
function textesDe(halte: Halte, facon: Facon): string[] {
  const n = noticeDe(halte)!;
  return [n.titre, ...n.histoire, ...n.but, ...touchesDe(n, facon).flatMap((t) => [t.touche, t.fait]), INVITE[facon], ...Object.values(RUBRIQUES)];
}

/** Les images des vignettes d'une halte, lues dans assets/. */
function imagesDe(halte: Halte): Map<string, ImageDeNotice> {
  const images = new Map<string, ImageDeNotice>();
  for (const v of noticeDe(halte)!.vignettes) {
    const png = PNG.sync.read(readFileSync(`assets/${v.dossier}/${v.nom}.png`));
    images.set(cleDe(v), { l: png.width, h: png.height, rgba: png.data });
  }
  return images;
}

describe('la notice : quelle halte, quelle notice', () => {
  it('chaque épreuve jouable du fil a sa notice ; la chambre et la fin n’en ont pas', () => {
    expect(HALTES).toEqual(['ville', 'route-1', 'route-2', 'route-3', 'etangs', 'route-4', 'plaine', 'route-5', 'evasion']);
    for (const h of FIL) {
      const ecran = SCENES[h];
      const jouable = ecran !== null && ecran !== 'sequence';
      expect(jeuDe(h) !== null, h).toBe(jouable);
      expect(noticeDe(h) !== null, h).toBe(jouable);
    }
  });

  it('la route garde ses touches d’une étape à l’autre, mais change d’histoire et de voiture', () => {
    const routes = HALTES.filter((h) => etapeDeLaRoute(h) !== null).map((h) => noticeDe(h)!);
    expect(routes).toHaveLength(HISTOIRES_DE_LA_ROUTE.length);
    expect(new Set(routes.map((n) => n.histoire.join(' '))).size).toBe(routes.length);
    expect(new Set(routes.map((n) => n.vignettes.map(cleDe).join(' '))).size).toBe(routes.length);
    for (const n of routes) expect(n.touches).toBe(NOTICES.route.touches);
    // Chaque étape dit son année, sauf la première : c'est aujourd'hui.
    [2016, 2006, 1996, 1986].forEach((annee, i) => expect(HISTOIRES_DE_LA_ROUTE[i + 1].join(' ')).toContain(String(annee)));
  });
});

describe('la notice : les textes', () => {
  it('tiennent dans leur colonne, en peu de lignes', () => {
    for (const h of HALTES) {
      const n = noticeDe(h)!;
      expect(n.histoire.length, h).toBeGreaterThanOrEqual(2);
      expect(n.histoire.length, h).toBeLessThanOrEqual(LIGNES_MAX.histoire);
      expect(n.but.length, h).toBeGreaterThanOrEqual(1);
      expect(n.but.length, h).toBeLessThanOrEqual(LIGNES_MAX.but);
      for (const t of [...n.histoire, ...n.but]) expect(t.length, t).toBeLessThanOrEqual(LETTRES);
      for (const f of FACONS) {
        const touches = touchesDe(n, f);
        expect(touches.length, `${h} ${f}`).toBeLessThanOrEqual(LIGNES_MAX.touches);
        const large = Math.max(...touches.map((t) => t.touche.length));
        for (const t of touches) expect(large + 2 + t.fait.length, `${t.touche} : ${t.fait}`).toBeLessThanOrEqual(LETTRES);
      }
    }
  });

  it('ne s’écrivent qu’avec les lettres de la police du jeu', () => {
    for (const h of HALTES) for (const f of FACONS) for (const t of textesDe(h, f)) for (const c of t.toUpperCase()) expect(FONT_CHARS, `« ${c} » dans « ${t} »`).toContain(c);
  });

  it('ne disent pas « vous », ne nomment ni l’enfant ni Peter, ni un jeu d’autrefois, et n’expliquent rien', () => {
    // docs/progression.md, « Vécu, jamais dit », règle 6 ; CLAUDE.md, « Droits » et « Écriture ».
    const interdits = ['blessure', 'guéri', 'répar', 'enfance', 'souvenir', 'consol', 'peter', 'pierre', 'turrican', 'lotus', 'dynablaster', 'beast', 'spindizzy', 'dune', 'vous '];
    for (const h of HALTES) {
      const texte = textesDe(h, 'clavier').join(' ').toLowerCase();
      for (const mot of interdits) expect(texte, `${h} : « ${mot} »`).not.toContain(mot);
    }
  });
});

describe('la notice : les touches', () => {
  it('a des touches pour les trois façons de jouer, et la pause à la fin', () => {
    for (const h of HALTES) {
      const n = noticeDe(h)!;
      for (const f of FACONS) {
        expect(n.touches[f].length, `${h} ${f}`).toBeGreaterThanOrEqual(2);
        expect(touchesDe(n, f).at(-1)).toBe(PAUSE[f]);
      }
    }
    expect(PAUSE.clavier.touche).toMatch(/Échap/);
    expect(PAUSE.manette.touche).toBe('Start');
  });

  it('au doigt, nomme les boutons de la manette à l’écran comme elle les écrit', () => {
    // La ville : son cadre de bois sert de manette (flèches, vue et cases à toucher) ; ses boutons disent la même chose.
    for (const j of ['route', 'etangs', 'plaine', 'evasion'] as const) {
      const touches = NOTICES[j].touches.doigt.map((t) => t.touche);
      for (const b of DISPOSITIONS[j].boutons) expect(touches, `${j} : ${b.texte}`).toContain(b.texte);
    }
  });

  it('au clavier, parle de touches ; à la manette, de boutons, de croix ou de stick', () => {
    for (const j of JEUX) {
      expect(NOTICES[j].touches.clavier.map((t) => t.touche).join(' ')).toMatch(/Flèche/);
      expect(NOTICES[j].touches.clavier.map((t) => t.touche).join(' ')).toMatch(/Espace/);
      const manette = NOTICES[j].touches.manette.map((t) => t.touche).join(' ');
      expect(manette).toMatch(/Bouton du bas/);
      expect(manette).toMatch(/stick/i);
      expect(manette).not.toMatch(/Flèche|Espace/);
    }
  });

  it('choisit le doigt d’abord, puis la manette, sinon le clavier', () => {
    expect(faconDe(true, true)).toBe('doigt');
    expect(faconDe(false, true)).toBe('manette');
    expect(faconDe(false, false)).toBe('clavier');
  });
});

describe('la notice : le temps', () => {
  it('ne prend aucun appui pendant sa première demi-seconde', () => {
    expect(DUREES_DE_LA_NOTICE.garde).toBe(25);
    const e = noticeNeuve();
    for (let i = 0; i < DUREES_DE_LA_NOTICE.garde; i++) {
      expect(avancerLaNotice(e, true)).toBe(false);
      expect(gardeFinie(e) && i < DUREES_DE_LA_NOTICE.garde - 1).toBe(false);
    }
    expect(e.parti).toBe(false);
    expect(gardeFinie(e)).toBe(false);
    expect(avancerLaNotice(e, false)).toBe(false);
    expect(gardeFinie(e)).toBe(true);
    expect(avancerLaNotice(e, true)).toBe(true);
    expect(e.parti).toBe(true);
  });

  it('attend le joueur aussi longtemps qu’il veut', () => {
    const e = noticeNeuve();
    for (let i = 0; i < 50 * 120; i++) avancerLaNotice(e, false);
    expect(e.parti).toBe(false);
    expect(noticeFinie(e)).toBe(false);
    expect(clarte(e)).toBe(1);
  });

  it('monte du noir, puis s’y éteint après l’appui, et finit une seule fois', () => {
    const e = noticeNeuve();
    expect(clarte(e)).toBe(0);
    avancerLaNotice(e, false);
    expect(clarte(e)).toBeGreaterThan(0);
    expect(clarte(e)).toBeLessThan(1);
    for (let i = 0; i < DUREES_DE_LA_NOTICE.garde; i++) avancerLaNotice(e, false);
    expect(clarte(e)).toBe(1);
    avancerLaNotice(e, true);
    // Un second appui ne change rien.
    expect(avancerLaNotice(e, true)).toBe(false);
    let avant = clarte(e);
    for (let i = 1; i < DUREES_DE_LA_NOTICE.sortie; i++) {
      expect(noticeFinie(e)).toBe(false);
      avancerLaNotice(e, false);
      expect(clarte(e)).toBeLessThan(avant);
      avant = clarte(e);
    }
    expect(noticeFinie(e)).toBe(true);
    expect(clarte(e)).toBe(0);
  });
});

describe('la notice : la mise en page', () => {
  it('pose tout dans le cadre, sans que rien se chevauche', () => {
    for (const h of HALTES) {
      const n = noticeDe(h)!;
      for (const f of FACONS) {
        const p = miseEnPage(n, f);
        const droite = COLONNE_TEXTE.x + COLONNE_TEXTE.l;
        for (const e of p.ecrits) {
          expect(e.x, e.texte).toBeGreaterThanOrEqual(COLONNE_TEXTE.x);
          expect(e.x + largeurDuTexte(e.texte), e.texte).toBeLessThanOrEqual(droite);
          // Trois lignes au-dessus pour les accents, neuf dessous pour la lettre et la cédille.
          expect(e.y - 3, e.texte).toBeGreaterThanOrEqual(COLONNE_TEXTE.y);
          expect(e.y + 9, e.texte).toBeLessThanOrEqual(COLONNE_TEXTE.y + COLONNE_TEXTE.h);
        }
        // Deux textes de la même ligne ne se touchent pas ; d'une ligne à l'autre, on descend.
        const parLigne = new Map<number, typeof p.ecrits>();
        for (const e of p.ecrits) parLigne.set(e.y, [...(parLigne.get(e.y) ?? []), e]);
        for (const ligne of parLigne.values()) for (let i = 1; i < ligne.length; i++) expect(ligne[i].x, ligne[i].texte).toBeGreaterThan(ligne[i - 1].x + largeurDuTexte(ligne[i - 1].texte) + 6);
        const ys = [...parLigne.keys()];
        for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(11);
        for (const [e, l] of [[p.titre, largeurDuTitre(p.titre.texte)], [p.invite, largeurDuTexte(p.invite.texte)]] as const) {
          // Le titre a un flocon de chaque côté.
          expect(e.x - 20, e.texte).toBeGreaterThan(CADRE.x);
          expect(e.x + l + 20, e.texte).toBeLessThan(CADRE.x + CADRE.l);
          // Au milieu de l'écran.
          expect(Math.abs(e.x * 2 + l - W)).toBeLessThanOrEqual(1);
        }
        expect(p.titre.y).toBe(Y_DU_TITRE);
        // Les accents du titre restent dans le cadre ; son filet, au-dessus du texte.
        expect(p.titre.y - 3 * ECHELLE_DU_TITRE).toBeGreaterThan(CADRE.y + 3);
        expect(p.titre.y + 21).toBeLessThan(COLONNE_TEXTE.y - 3);
        expect(p.invite.y - 3).toBeGreaterThan(COLONNE_TEXTE.y + COLONNE_TEXTE.h);
        expect(p.invite.y + 9).toBeLessThan(CADRE.y + CADRE.h - 3);
        for (const v of p.vignettes) {
          expect(v.x, v.cle).toBeGreaterThanOrEqual(COLONNE_IMAGE.x);
          expect(v.x + v.l * v.echelle, v.cle).toBeLessThanOrEqual(COLONNE_IMAGE.x + COLONNE_IMAGE.l);
          expect(v.y, v.cle).toBeGreaterThanOrEqual(COLONNE_IMAGE.y);
          expect(v.y + v.h * v.echelle, v.cle).toBeLessThanOrEqual(COLONNE_IMAGE.y + COLONNE_IMAGE.h);
        }
      }
    }
    expect(CADRE.x + CADRE.l).toBeLessThanOrEqual(W);
    expect(CADRE.y + CADRE.h).toBeLessThanOrEqual(H);
  });

  it('ne montre que des images déjà dans le jeu, à leur vraie taille', () => {
    for (const h of HALTES) {
      for (const v of noticeDe(h)!.vignettes) {
        const fichier = `assets/${v.dossier}/${v.nom}.png`;
        expect(existsSync(fichier), fichier).toBe(true);
        const png = PNG.sync.read(readFileSync(fichier));
        expect([png.width, png.height], fichier).toEqual([v.l, v.h]);
        expect(Number.isInteger(v.echelle) && v.echelle >= 1, fichier).toBe(true);
      }
    }
  });
});

describe('la notice : l’image', () => {
  it('reste sous 256 couleurs par ligne, pour chaque notice et chaque façon de jouer, du début à la fin', () => {
    const rendu = new RenduDeLaNotice();
    const d = new Uint8ClampedArray(W * H * 4);
    for (const h of HALTES) {
      const images = imagesDe(h);
      for (const f of FACONS) {
        const page = miseEnPage(noticeDe(h)!, f);
        const e = noticeNeuve();
        for (let pas = 0; pas < 90; pas++) {
          avancerLaNotice(e, pas === 60);
          if (pas % 7 !== 0) continue;
          rendu.dessiner(e, page, images, d);
          expect(maxCouleursParLigne(d, W, H), `${h} ${f} pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
        }
        expect(noticeFinie(e)).toBe(true);
      }
    }
  });

  it('écrit le titre et le texte, montre les images, et finit dans le noir', () => {
    const rendu = new RenduDeLaNotice();
    const d = new Uint8ClampedArray(W * H * 4);
    const page = miseEnPage(noticeDe('plaine')!, 'clavier');
    const images = imagesDe('plaine');
    const e = noticeNeuve();
    for (let i = 0; i < 40; i++) avancerLaNotice(e, false);
    rendu.dessiner(e, page, images, d);
    const pixel = (x: number, y: number) => [d[(y * W + x) * 4], d[(y * W + x) * 4 + 1], d[(y * W + x) * 4 + 2]];
    const compte = (x0: number, y0: number, l: number, h: number, c: readonly number[]) => {
      let n = 0;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) if (pixel(x, y).every((v, k) => v === c[k])) n++;
      return n;
    };
    // Le titre en givre, les rubriques en or, l'invite en or.
    expect(compte(page.titre.x, page.titre.y, largeurDuTitre(page.titre.texte), 14, [0xee, 0xee, 0xff])).toBeGreaterThan(160);
    const rubrique = page.ecrits[0];
    expect(compte(rubrique.x, rubrique.y, largeurDuTexte(rubrique.texte), 7, [0xe3, 0x9b, 0x27])).toBeGreaterThan(40);
    // Le dinosaure : son image est là, pixel pour pixel.
    const v = page.vignettes[0];
    const im = images.get(v.cle)!;
    let pareils = 0;
    let pleins = 0;
    for (let y = 0; y < im.h; y++) {
      for (let x = 0; x < im.l; x++) {
        const s = (y * im.l + x) * 4;
        if (im.rgba[s + 3] < 128) continue;
        pleins++;
        if (pixel(v.x + x, v.y + y).every((c, k) => c === im.rgba[s + k])) pareils++;
      }
    }
    expect(pleins).toBeGreaterThan(1000);
    // Peter passe devant sa queue : presque tout le dinosaure se voit.
    expect(pareils / pleins).toBeGreaterThan(0.97);
    // Tout est opaque.
    for (let o = 3; o < d.length; o += 4) expect(d[o]).toBe(255);
    // L'appui : le noir.
    avancerLaNotice(e, true);
    for (let i = 0; i < DUREES_DE_LA_NOTICE.sortie; i++) avancerLaNotice(e, false);
    rendu.dessiner(e, page, images, d);
    for (let o = 0; o < d.length; o += 4) expect(d[o] + d[o + 1] + d[o + 2]).toBe(0);
  });

  it('ne montre l’invite qu’une fois la garde passée', () => {
    const rendu = new RenduDeLaNotice();
    const d = new Uint8ClampedArray(W * H * 4);
    const page = miseEnPage(noticeDe('ville')!, 'doigt');
    const images = new Map<string, ImageDeNotice>();
    const ors = () => {
      let n = 0;
      for (let y = page.invite.y; y < page.invite.y + 7; y++) for (let x = page.invite.x; x < page.invite.x + largeurDuTexte(page.invite.texte); x++) if (d[(y * W + x) * 4] >= 0xe3 && d[(y * W + x) * 4 + 2] <= 0xa0) n++;
      return n;
    };
    const e = noticeNeuve();
    for (let i = 0; i < DUREES_DE_LA_NOTICE.garde; i++) avancerLaNotice(e, false);
    rendu.dessiner(e, page, images, d);
    expect(ors()).toBe(0);
    avancerLaNotice(e, false);
    rendu.dessiner(e, page, images, d);
    expect(ors()).toBeGreaterThan(60);
  });
});
