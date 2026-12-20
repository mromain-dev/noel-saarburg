import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { CHOSES, type Chose, FIL, type Halte, RETOURS, chosesEnCouleur } from '../src/jeu/progression';
import { DUREES, avancer, etatDuPassage, inviteDuPassage, planDuPassage, tempsEnCours } from '../src/passage/passage';
import {
  COULEURS_DU_REGARD,
  GRIS,
  MINUTAGE_DU_REGARD,
  aUnRegard,
  imageDeLaChambre,
  partDeLaVague,
  partsDeCouleur,
  planDuRegard,
} from '../src/passage/regard';
import { RenduDuPassage } from '../src/passage/rendu';
import { maxCouleursParLigne } from './couleurs';

/** Comme dans src/scenes/fil.ts, pour Noël : la ville, la route, les étangs, la plaine, l'évasion, la fin. */
const NOEL = (h: Halte) => ['ville', 'etangs', 'plaine', 'evasion', 'fin'].includes(h) || h.startsWith('route-');

const lire = (chemin: string) => PNG.sync.read(readFileSync(chemin));
const chambre = (heure: number) => {
  const couleurs = lire(`assets/chambre/regard-${heure}.png`);
  const carte = lire('assets/chambre/choses.png');
  return imageDeLaChambre(couleurs.width, couleurs.height, couleurs.data, carte.data);
};
const trie = (choses: readonly Chose[]) => [...choses].sort();

describe('les choses de la chambre', () => {
  it('reviennent chacune une fois, et toutes après le parc', () => {
    const revenues = RETOURS.flatMap(([, choses]) => choses);
    expect(new Set(revenues).size).toBe(revenues.length);
    expect(trie(['vue', ...revenues])).toEqual(trie(CHOSES));
    expect(chosesEnCouleur('parc').size).toBe(CHOSES.length);
    expect([...chosesEnCouleur('ville')].sort()).toEqual(['chat', 'vue']);
  });

  it('suivent l’ordre du fil', () => {
    const rangs = RETOURS.map(([h]) => FIL.indexOf(h));
    expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
  });
});

describe('le plan du regard', () => {
  it('n’a lieu que d’une épreuve vers la route', () => {
    expect(aUnRegard('etangs', 'route-4')).toBe(true);
    expect(aUnRegard('route-3', 'etangs')).toBe(false);
    expect(aUnRegard('ville', 'chambre')).toBe(false);
    expect(aUnRegard('evasion', 'parc')).toBe(false);
  });

  it('après les étangs, le premier : tout ce qui est rapporté depuis la ville revient', () => {
    const p = planDuRegard('etangs', NOEL);
    expect(p.heure).toBe(1);
    expect([...p.avant]).toEqual(['vue']);
    // D'abord ce que la route a rapporté (et le chat de la ville), puis les jouets des épreuves, même sautées.
    expect(trie(p.vagues[0])).toEqual(trie(['chat', 'parquet', 'coffre', 'chevets', 'armoire']));
    expect(trie(p.vagues[1])).toEqual(trie(['poste', 'boule', 'litDroit', 'toupie', 'tapis']));
  });

  it('après la plaine : seulement ce qui manque depuis les étangs', () => {
    const p = planDuRegard('plaine', NOEL);
    expect(p.heure).toBe(2);
    expect(trie([...p.avant])).toEqual(trie([...chosesEnCouleur('etangs')]));
    expect(p.vagues).toEqual([['afficheDino'], ['dinosaure', 'lampes']]);
  });

  it('après l’évasion : l’heure de l’aube, le papier, l’affiche et la navette', () => {
    const p = planDuRegard('evasion', NOEL);
    expect(p.heure).toBe(3);
    expect(trie(p.vagues[0])).toEqual(trie(['papier', 'afficheFusee']));
    expect(p.vagues[1]).toEqual(['navette']);
    // La fenêtre et le lit de gauche attendent le parc.
    const parts = partsDeCouleur(p, Infinity);
    expect(parts[CHOSES.indexOf('fenetre')]).toBe(0);
    expect(parts[CHOSES.indexOf('litGauche')]).toBe(0);
    expect(parts[CHOSES.indexOf('navette')]).toBe(1);
  });

  it('fait revenir la route d’abord, puis le jouet, en une seconde chacun, dans les trois secondes', () => {
    const { route, epreuve, fondu } = MINUTAGE_DU_REGARD;
    expect(route).toBeLessThan(epreuve);
    expect(fondu).toBe(50);
    expect(epreuve + fondu).toBeLessThan(DUREES.regard);
    expect(partDeLaVague(route, 0)).toBe(0);
    expect(partDeLaVague(route + fondu, 0)).toBe(1);
    expect(partDeLaVague(epreuve - 1, 1)).toBe(0);
    expect(partDeLaVague(epreuve + fondu / 2, 1)).toBeCloseTo(0.5);
  });
});

describe('l’image de la chambre', () => {
  it('existe à chaque heure, de la taille de sa carte, en 96 couleurs au plus', () => {
    const carte = lire('assets/chambre/choses.png');
    for (const heure of [0, 1, 2, 3]) {
      const png = lire(`assets/chambre/regard-${heure}.png`);
      expect([png.width, png.height]).toEqual([carte.width, carte.height]);
      expect(png.width).toBeLessThanOrEqual(W);
      expect(png.height).toBeLessThanOrEqual(H);
      const couleurs = new Set<number>();
      for (let i = 0; i < png.data.length; i += 4) couleurs.add((png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2]);
      expect(couleurs.size).toBeLessThanOrEqual(COULEURS_DU_REGARD);
    }
  });

  it('a une carte qui nomme une chose à chaque pixel, et chaque chose y est', () => {
    const image = chambre(0);
    const vues = new Set(image.choses);
    for (let n = 0; n < CHOSES.length; n++) expect(vues.has(n), CHOSES[n]).toBe(true);
  });

  it('tient dans 256 couleurs par ligne pendant tout le regard, puis finit dans le noir', () => {
    expect(COULEURS_DU_REGARD * 2 + GRIS).toBeLessThanOrEqual(COULEURS_MAX);
    const plan = planDuRegard('etangs', NOEL);
    const rendu = new RenduDuPassage();
    rendu.regard = { image: chambre(plan.heure), plan };
    const e = etatDuPassage(planDuPassage('etangs', 'route-4', { existe: NOEL, chambreEnImage: true }));
    const d = new Uint8Array(W * H * 4);
    let regards = 0;
    for (let pas = 0; !e.fini && pas < 1000; pas++) {
      if (pas % 7 === 0) {
        rendu.dessiner(e, d, inviteDuPassage('clavier'));
        expect(maxCouleursParLigne(d, W, H), `pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
        if (tempsEnCours(e).nom === 'regard') regards++;
      }
      avancer(e, false);
    }
    expect(regards).toBeGreaterThan(15);
    rendu.dessiner(e, d, inviteDuPassage('clavier'));
    for (let i = 0; i < d.length; i += 4) expect(d[i] | d[i + 1] | d[i + 2]).toBe(0);
  });

  it('montre la chambre en gris, puis le jouet des étangs en couleur', () => {
    const plan = planDuRegard('etangs', NOEL);
    const image = chambre(plan.heure);
    const rendu = new RenduDuPassage();
    rendu.regard = { image, plan };
    const e = etatDuPassage(planDuPassage('etangs', 'route-4', { existe: NOEL, chambreEnImage: true }));
    while (tempsEnCours(e).nom !== 'regard') avancer(e, false);
    const saturation = (pas: number, chose: Chose) => {
      while (e.pas < pas) avancer(e, false);
      const d = new Uint8Array(W * H * 4);
      rendu.dessiner(e, d, inviteDuPassage('clavier'));
      const x0 = (W - image.l) >> 1;
      const y0 = (H - image.h) >> 1;
      let somme = 0;
      let n = 0;
      for (let i = 0; i < image.choses.length; i++) {
        if (CHOSES[image.choses[i]] !== chose) continue;
        const o = ((y0 + Math.floor(i / image.l)) * W + x0 + (i % image.l)) * 4;
        somme += Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]);
        n++;
      }
      return somme / n;
    };
    const avant = saturation(MINUTAGE_DU_REGARD.apparition, 'tapis');
    const apres = saturation(MINUTAGE_DU_REGARD.epreuve + MINUTAGE_DU_REGARD.fondu, 'tapis');
    expect(avant).toBeLessThan(2);
    expect(apres).toBeGreaterThan(10);
    // La fenêtre attend le parc : grise jusqu'au bout.
    expect(saturation(DUREES.regard - 1, 'fenetre')).toBeLessThan(2);
  });
});
