import { describe, expect, it } from 'vitest';
import { ELEMENTS, RETOURS, enCouleur, retoursDuRegard } from '../src/hub/couleurs';
import { chambre } from '../src/hub/dessins';
import { type ActionDeLaChambre, CHOSES, DUREES_DE_LA_CHAMBRE, LETTRES, RECTS, TEXTES, avancer, choseEn, etatDeLaChambre } from '../src/hub/etat';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { IMAGES_DE_LA_CHAMBRE, type ImageLue, planEnImages } from '../src/hub/images';
import { RenduDeLaChambre, vueDeLaChambre, vueDuRegard } from '../src/hub/rendu';
import { FIL, type Halte } from '../src/jeu/progression';

const TOUT = () => true;
/** Le jeu de Noël : sans le relais, le chalet ni le parc. */
const NOEL = (h: Halte) => !['relais', 'chalet', 'parc'].includes(h);
const a = (halte: Halte) => ({ rang: FIL.indexOf(halte) });

function jouer(e: ReturnType<typeof etatDeLaChambre>, actions: (ActionDeLaChambre | null)[]) {
  return actions.flatMap((action) => avancer(e, action));
}
const attendre = (n: number) => Array.from({ length: n }, () => null);

describe('les couleurs qui reviennent', () => {
  it('chaque chose revient une fois, et tout est en couleur à la fin', () => {
    const rendues = RETOURS.flatMap(([, elements]) => elements);
    expect(new Set(rendues).size).toBe(rendues.length);
    expect([...rendues, 'vue'].sort()).toEqual([...ELEMENTS].sort());
    for (const e of ELEMENTS) expect(enCouleur(a('fin'), e)).toBe(true);
  });

  it('à l’arrivée, seuls la vue et le chat ont leurs couleurs', () => {
    expect(ELEMENTS.filter((e) => enCouleur(a('chambre'), e))).toEqual(['vue', 'chat']);
  });

  it('une halte faite rend ses choses', () => {
    expect(enCouleur(a('route-2'), 'parquet')).toBe(true);
    expect(enCouleur(a('route-2'), 'coffre')).toBe(false);
    expect(enCouleur(a('route-4'), 'toupie')).toBe(true);
    expect(enCouleur(a('route-4'), 'dinosaure')).toBe(false);
  });

  it('le regard montre ce qui est revenu depuis le regard d’avant, haltes sautées comprises', () => {
    expect(retoursDuRegard('etangs', NOEL)).toEqual(['parquet', 'poste', 'coffre', 'chevets', 'litDroit', 'armoire', 'toupie', 'tapis']);
    expect(retoursDuRegard('plaine', NOEL)).toEqual(['afficheDino', 'dinosaure', 'lampes']);
    expect(retoursDuRegard('evasion', NOEL)).toEqual(['papier', 'afficheFusee', 'navette']);
    expect(retoursDuRegard('etangs', TOUT)).toEqual(['armoire', 'toupie', 'tapis']);
  });
});

describe('la chambre', () => {
  it('chaque chose a son rectangle dans l’image, et se touche du doigt', () => {
    for (const c of CHOSES) {
      const r = RECTS[c];
      expect(r.x >= 0 && r.y >= 0 && r.x + r.largeur <= 320 && r.y + r.hauteur <= 224, c).toBe(true);
    }
    expect(choseEn(160, 110)).toBe('poste');
    expect(choseEn(236, 140)).toBe('chat');
    expect(choseEn(300, 100)).toBe('armoire');
    expect(choseEn(160, 240)).toBeNull();
  });

  it('les lignes du journal tiennent dans l’écran', () => {
    for (const ligne of Object.values(TEXTES)) expect([...ligne].length, ligne).toBeLessThanOrEqual(LETTRES);
  });

  it('à l’arrivée : la cloche, deux lignes, puis le curseur sur le poste', () => {
    const e = etatDeLaChambre(a('chambre'), NOEL, true);
    const ev = jouer(e, attendre(DUREES_DE_LA_CHAMBRE.arrivee));
    expect(ev).toEqual(['cloche']);
    expect(e.journal).toEqual([TEXTES.arrivee, TEXTES.arriveeEnsuite]);
    expect(e.mode).toBe('chambre');
    expect(CHOSES[e.curseur]).toBe('poste');
  });

  it('une action pendant l’arrivée ne fait rien', () => {
    const e = etatDeLaChambre(a('chambre'), NOEL, true);
    jouer(e, ['agir', 'agir', 'droite']);
    expect(e.mode).toBe('arrivee');
    expect(e.depart).toBeNull();
  });

  it('le poste : la voix d’abord, puis on part pour la halte en cours', () => {
    const e = etatDeLaChambre(a('chambre'), NOEL);
    expect(jouer(e, ['agir'])).toEqual(['voix']);
    expect(e.journal.at(-1)).toBe(TEXTES.voixHachee);
    expect(jouer(e, ['agir'])).toEqual(['depart', 'cloche']);
    expect(e.depart).toEqual({ chose: 'poste', halte: 'chambre' });
    expect(jouer(e, attendre(DUREES_DE_LA_CHAMBRE.depart))).toEqual(['parti']);
    expect(e.mode).toBe('parti');
  });

  it('la voix est nette une fois la première étape courue', () => {
    const e = etatDeLaChambre(a('route-2'), NOEL);
    jouer(e, ['agir', 'agir']);
    expect(e.journal).toEqual([TEXTES.voix, TEXTES.tourner]);
    expect(e.depart?.halte).toBe('route-2');
  });

  it('un jouet endormi ne fait pas partir ; éveillé non plus', () => {
    const e = etatDeLaChambre(a('route-4'), NOEL);
    jouer(e, [{ toucher: 'dinosaure' }, { toucher: 'toupie' }, { toucher: 'navette' }, { toucher: 'armoire' }, { toucher: 'fenetre' }]);
    expect(e.mode).toBe('chambre');
    // Le chalet, sauté, compte comme fait : la nuit est déjà claire.
    expect(e.journal).toEqual([TEXTES.armoire, TEXTES.fenetreNuitClaire]);
    jouer(e, [{ toucher: 'toupie' }]);
    expect(e.journal.at(-1)).toBe(TEXTES.toupieEveillee);
  });

  it('le curseur fait le tour des neuf choses', () => {
    const e = etatDeLaChambre(a('route-1'), NOEL);
    const vues = new Set<string>();
    for (let k = 0; k < CHOSES.length; k++) {
      jouer(e, ['droite']);
      vues.add(CHOSES[e.curseur]);
    }
    expect(vues.size).toBe(CHOSES.length);
    jouer(e, ['gauche']);
    expect(CHOSES[e.curseur]).toBe('dinosaure');
  });

  it('le chat : une fois, on le regarde ; deux fois, on rentre', () => {
    const e = etatDeLaChambre(a('route-3'), NOEL);
    expect(jouer(e, [{ toucher: 'chat' }])).toEqual(['regarde']);
    expect(jouer(e, [{ toucher: 'chat' }])).toEqual(['retour']);
    expect(jouer(e, attendre(DUREES_DE_LA_CHAMBRE.retour))).toEqual(['quitte']);
  });

  it('le jeu fini, chaque jouet mène à sa halte, si elle a son écran', () => {
    const versOu = (chose: (typeof CHOSES)[number]) => {
      const e = etatDeLaChambre(a('fin'), NOEL);
      jouer(e, [{ toucher: chose }, { toucher: chose }]);
      return e.depart?.halte ?? null;
    };
    expect(versOu('toupie')).toBe('etangs');
    expect(versOu('dinosaure')).toBe('plaine');
    expect(versOu('navette')).toBe('evasion');
    expect(versOu('poste')).toBe('route-1');
    expect(versOu('chat')).toBe('ville');
    expect(versOu('armoire')).toBeNull();
    expect(versOu('fenetre')).toBeNull();
  });

  it('les mêmes actions rejouent la même visite', () => {
    const visite = () => {
      const e = etatDeLaChambre(a('chambre'), NOEL, true);
      jouer(e, [...attendre(160), 'gauche', 'agir', 'droite', 'agir', ...attendre(10)]);
      return JSON.stringify({ ...e, existe: null });
    };
    expect(visite()).toBe(visite());
  });
});

describe('l’image de la chambre', () => {
  /** Le plus de couleurs sur une ligne, dans le décor seul (sans les effets, libres en couleurs). */
  function couleursParLigne(rgb: Uint8Array, l: number, h: number): number {
    let pire = 0;
    for (let y = 0; y < h; y++) {
      const vues = new Set<number>();
      for (let x = 0; x < l; x++) {
        const o = (y * l + x) * 3;
        vues.add((rgb[o] << 16) | (rgb[o + 1] << 8) | rgb[o + 2]);
      }
      pire = Math.max(pire, vues.size);
    }
    return pire;
  }

  it('le décor tient sous 256 couleurs par ligne, aux quatre heures, gris compris', () => {
    for (const heure of [0, 1, 2, 3]) {
      const t = chambre(heure, { dinosaureCouche: heure >= 2, navetteAuRebord: heure === 3 });
      // 32 gris au plus s'ajoutent aux teintes de la ligne.
      expect(couleursParLigne(t.rgb, t.l, t.h) + 32).toBeLessThanOrEqual(256);
    }
  });

  it('chaque élément a des pixels à lui dans la carte des choses', () => {
    const t = chambre(0, { dinosaureCouche: false, navetteAuRebord: false });
    const vus = new Set(t.proprio);
    ELEMENTS.forEach((e, k) => expect(vus.has(k), e).toBe(true));
  });

  const gris = (px: Uint8ClampedArray, x: number, y: number) => {
    const o = (y * 320 + x) * 4;
    return Math.abs(px[o] - px[o + 1]) < 12 && px[o + 2] >= px[o];
  };

  it('à l’arrivée, la chambre est grise et la fenêtre en couleur', () => {
    const px = new Uint8ClampedArray(320 * 256 * 4);
    new RenduDeLaChambre().dessiner(vueDeLaChambre(etatDeLaChambre(a('route-1'), NOEL)), px);
    // La couette rouge du lit de droite, le parquet : gris. Le ciel bleu roi : en couleur.
    expect(gris(px, 250, 185)).toBe(true);
    expect(gris(px, 20, 215)).toBe(true);
    const ciel = (25 * 320 + 120) * 4;
    expect(px[ciel + 2]).toBeGreaterThan(px[ciel] + 30);
  });

  it('le jeu fini, tout a repris ses couleurs', () => {
    const px = new Uint8ClampedArray(320 * 256 * 4);
    new RenduDeLaChambre().dessiner(vueDeLaChambre(etatDeLaChambre(a('fin'), NOEL)), px);
    expect(gris(px, 250, 185)).toBe(false);
    expect(gris(px, 20, 215)).toBe(false);
  });

  it('pendant le regard, ce qui revient passe du gris à la couleur', () => {
    const rendu = new RenduDeLaChambre();
    const debut = new Uint8ClampedArray(320 * 256 * 4);
    const fin = new Uint8ClampedArray(320 * 256 * 4);
    rendu.dessiner(vueDuRegard(a('route-4'), 'etangs', NOEL, 30), debut);
    rendu.dessiner(vueDuRegard(a('route-4'), 'etangs', NOEL, 140), fin);
    // Le tapis turquoise, au bord gauche, loin des jouets.
    expect(gris(debut, 100, 190)).toBe(true);
    expect(gris(fin, 100, 190)).toBe(false);
    // Le dinosaure dort encore : il reste gris.
    expect(gris(fin, 124, 186)).toBe(true);
  });

  it('la même vue donne la même image', () => {
    const une = new Uint8ClampedArray(320 * 256 * 4);
    const autre = new Uint8ClampedArray(320 * 256 * 4);
    const e = etatDeLaChambre(a('route-2'), NOEL);
    for (let k = 0; k < 77; k++) avancer(e, null);
    new RenduDeLaChambre().dessiner(vueDeLaChambre(e), une);
    new RenduDeLaChambre().dessiner(vueDeLaChambre(e), autre);
    expect(Buffer.from(une).equals(Buffer.from(autre))).toBe(true);
  });
});

describe('la chambre en images', () => {
  const lire = (nom: string): ImageLue => {
    const png = PNG.sync.read(readFileSync(new URL(`../assets/hub/${nom}.png`, import.meta.url)));
    return { largeur: png.width, hauteur: png.height, rgba: png.data };
  };
  const images = Object.fromEntries(IMAGES_DE_LA_CHAMBRE.map((nom) => [nom, lire(nom)]));

  it('le décor fait 320 × 224 et ses vitres sont en magenta', () => {
    expect([images.chambre.largeur, images.chambre.hauteur]).toEqual([320, 224]);
    const plan = planEnImages(images, 0, { dinosaureCouche: false, navetteAuRebord: false });
    expect(plan.vitres.largeur).toBeGreaterThan(60);
    expect(plan.vitres.hauteur).toBeGreaterThan(60);
    // Plus aucun magenta à l'écran : le parc et le ciel ont pris sa place.
    const t = plan.toile;
    for (let i = 0; i < t.l * t.h; i++) expect(t.rgb[i * 3] > 240 && t.rgb[i * 3 + 1] < 20 && t.rgb[i * 3 + 2] > 240).toBe(false);
  });

  it('aux quatre heures, avec ou sans traces : chaque chose se touche, les couleurs tiennent par ligne', () => {
    for (const heure of [0, 1, 2, 3]) {
      const plan = planEnImages(images, heure, { dinosaureCouche: heure >= 2, navetteAuRebord: heure === 3 });
      for (const c of CHOSES) {
        const r = plan.rects[c];
        expect(r.largeur > 8 && r.hauteur > 8 && r.x >= 0 && r.y >= 0 && r.x + r.largeur <= 320 && r.y + r.hauteur <= 224, `${c} à l'heure ${heure}`).toBe(true);
      }
      let pire = 0;
      for (let y = 0; y < plan.toile.h; y++) {
        const vues = new Set<number>();
        for (let x = 0; x < 320; x++) {
          const o = (y * 320 + x) * 3;
          vues.add((plan.toile.rgb[o] << 16) | (plan.toile.rgb[o + 1] << 8) | plan.toile.rgb[o + 2]);
        }
        pire = Math.max(pire, vues.size);
      }
      // 32 gris au plus s'ajoutent aux teintes de la ligne.
      expect(pire + 32, `heure ${heure}`).toBeLessThanOrEqual(256);
    }
  });

  it('le chat cligne des yeux, les sièges sont derrière les vitres, la guirlande a ses ampoules', () => {
    const plan = planEnImages(images, 0, { dinosaureCouche: false, navetteAuRebord: false });
    expect(plan.paupieres.length).toBeGreaterThan(2);
    expect(plan.paupieres.length).toBeLessThan(40);
    expect(plan.ampoules.length).toBeGreaterThan(10);
    for (const s of plan.sieges) expect(s.x > plan.vitres.x && s.x < plan.vitres.x + plan.vitres.largeur && s.y > plan.vitres.y).toBe(true);
  });

  it('grise à l’arrivée, en couleur à la fin', () => {
    const rendu = new RenduDeLaChambre(images);
    const px = new Uint8ClampedArray(320 * 256 * 4);
    rendu.dessiner(vueDeLaChambre(etatDeLaChambre(a('route-1'), NOEL)), px);
    // La couette rouge du lit de droite.
    const o = (150 * 320 + 270) * 4;
    expect(Math.abs(px[o] - px[o + 1])).toBeLessThan(12);
    rendu.dessiner(vueDeLaChambre(etatDeLaChambre(a('fin'), NOEL)), px);
    expect(px[o] - px[o + 1]).toBeGreaterThan(40);
  });
});
