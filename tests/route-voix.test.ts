import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { FONT_CHARS } from '../src/gfx/glyphs';
import { GRAINE_DU_JEU } from '../src/route/code';
import { LONGUEUR_VOITURE } from '../src/route/circulation';
import { traceEnCours } from '../src/route/conduite';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, etatDeDepart } from '../src/route/etat';
import { VUE_H } from '../src/route/projection';
import { RenduDeLaRoute } from '../src/route/rendu';
import { ETAPES, TRONCON } from '../src/route/trace';
import { LIGNES, LUEUR_A, VIRAGE_DUR, VOIX, hacher, parler, texteDeLaVoix, texteEcrit, toutesLesLignes } from '../src/route/voix';
import { LONG } from './couleurs';
import { pilote, rouler } from './route-pilote';

const GRAINES = [GRAINE_DU_JEU, 1, 42, 123456789, 2 ** 39 + 7];

/** Un état en pleine course, la voix muette depuis longtemps. */
function enCourse(etape = 0, z = 1000, graine = GRAINE_DU_JEU): EtatDeLaRoute {
  const e = etatDeDepart(graine, etape);
  e.mode = 'course';
  e.attente = 0;
  e.z = z;
  e.vehicules = [];
  e.silence = 1000;
  return e;
}

/** La ligne en cours, ou rien. */
function ceQueDit(e: EtatDeLaRoute): string {
  return e.voix?.texte ?? '';
}

describe('les lignes de la voix', () => {
  it('tiennent sur une ligne de l’écran, avec les lettres de la police', () => {
    const lettres = new Set(FONT_CHARS);
    for (const l of toutesLesLignes()) {
      expect([...l].length, l).toBeLessThanOrEqual(VOIX.largeur);
      for (const ch of l.toUpperCase()) expect(lettres.has(ch), `« ${ch} » dans « ${l} »`).toBe(true);
    }
  });

  it('disent « tu », sans nom ni marque', () => {
    for (const l of toutesLesLignes()) {
      const bas = l.toLowerCase();
      expect(/\bvous\b|\bvotre\b|\bvos\b/.test(bas), l).toBe(false);
      for (const nom of ['pierre', 'peter', 'mathieu', 'lotus', 'turrican', 'magnetic', 'saarburg']) expect(bas.includes(nom), l).toBe(false);
    }
  });
});

describe('ce que dit la voix', () => {
  it('annonce le temps qui vient', () => {
    const e = enCourse();
    e.suivante = 'verglas';
    expect(parler(e, traceEnCours(e), [])).toBe(true);
    expect(e.voix?.texte).toBe(LIGNES.meteo.verglas);
  });

  it('prévient d’un virage dur, du bon côté', () => {
    let vus = 0;
    for (const g of GRAINES)
      for (let etape = 0; etape < ETAPES.length; etape++) {
        const t = traceEnCours(etatDeDepart(g, etape));
        const v = t.virages.find((x) => Math.abs(x.courbure) >= VIRAGE_DUR);
        if (!v) continue;
        const e = enCourse(etape, v.debut * TRONCON - LONGUEUR_VOITURE - 100, g);
        e.annonces = ['debut'];
        e.passage = 'fini';
        // Un danger de l'étape peut passer avant : on ne regarde que si la voix parle du virage.
        if (!parler(e, t, []) || !e.voix?.texte.startsWith('Ça tourne')) continue;
        expect(e.voix.texte).toBe(v.courbure > 0 ? LIGNES.virage.droite : LIGNES.virage.gauche);
        vus++;
      }
    expect(vus).toBeGreaterThan(10);
  });

  it('ne dit pas deux fois la même annonce dans une étape', () => {
    const e = enCourse();
    e.suivante = 'neige';
    expect(parler(e, traceEnCours(e), [])).toBe(true);
    e.silence = 1000;
    e.voix = null;
    parler(e, traceEnCours(e), []);
    expect(ceQueDit(e)).not.toBe(LIGNES.meteo.neige);
  });

  it('voit la lueur au bout d’une étape, une fois, sauf à la dernière', () => {
    for (let etape = 0; etape < ETAPES.length; etape++) {
      const e = enCourse(etape);
      e.annonces = ['debut'];
      const t = traceEnCours(e);
      e.z = t.longueur - LUEUR_A + 10;
      e.suivante = null;
      parler(e, t, []);
      if (etape < ETAPES.length - 1) expect(ceQueDit(e), `étape ${etape + 1}`).toBe(LIGNES.lueur);
      else expect(ceQueDit(e)).not.toBe(LIGNES.lueur);
      e.voix = null;
      e.silence = 1000;
      parler(e, t, []);
      expect(ceQueDit(e)).not.toBe(LIGNES.lueur);
    }
  });

  it('réagit aux chocs, et dit l’arrivée', () => {
    const e = enCourse();
    e.annonces = ['debut'];
    e.mode = 'choc';
    expect(parler(e, traceEnCours(e), ['choc'])).toBe(true);
    expect(LIGNES.choc).toContain(e.voix?.texte);
    const f = enCourse(ETAPES.length - 1, 3970);
    f.mode = 'arrivee';
    expect(parler(f, traceEnCours(f), [])).toBe(true);
    expect(f.voix?.texte).toBe(LIGNES.arrivee);
  });

  it('s’écrit lettre à lettre, puis se tait', () => {
    const e = enCourse();
    e.suivante = 'vent';
    parler(e, traceEnCours(e), []);
    expect(texteEcrit(e)).toBe(LIGNES.meteo.vent[0]);
    for (let i = 0; i < VOIX.lettre * 5; i++) parler(e, traceEnCours(e), []);
    expect(texteEcrit(e)).toBe([...LIGNES.meteo.vent].slice(0, 6).join(''));
    for (let i = 0; i < VOIX.duree; i++) parler(e, traceEnCours(e), []);
    expect(e.voix).toBeNull();
    expect(texteEcrit(e)).toBe('');
  });

  it('ne parle jamais deux fois en cinq secondes, sur toute la course, et parle souvent', { timeout: LONG }, () => {
    for (const g of GRAINES.slice(0, 3)) {
      const e = etatDeDepart(g, 0);
      const quand: number[] = [];
      const dit = new Set<string>();
      rouler(e, pilote, (x, ev) => {
        if (ev.includes('voix')) {
          quand.push(x.pas);
          dit.add(x.voix?.texte ?? '');
        }
        return x.mode === 'fini' || x.mode === 'defaite';
      }, 50 * 60 * 20);
      expect(e.mode).toBe('fini');
      for (let k = 1; k < quand.length; k++) expect(quand[k] - quand[k - 1]).toBeGreaterThanOrEqual(5 * PAS_PAR_SECONDE);
      // Au moins une ligne toutes les vingt secondes en moyenne ; chaque étape s'ouvre sur sa ligne.
      expect(quand.length).toBeGreaterThan(e.pas / (20 * PAS_PAR_SECONDE));
      for (const l of LIGNES.debut) expect(dit.has(l), `graine ${g} : « ${l} »`).toBe(true);
      expect(dit.has(LIGNES.arrivee)).toBe(true);
    }
  });

  it('s’écrit dans la bande du bas, en blanc', () => {
    const e = enCourse();
    e.voix = { texte: LIGNES.tunnel, pas: VOIX.duree - 1 };
    const rendu = new RenduDeLaRoute();
    const rgba = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(e, 0, rgba);
    let blancs = 0;
    for (let y = VUE_H + 1; y < H; y++)
      for (let x = 0; x < W; x++) {
        const j = (y * W + x) * 4;
        if (rgba[j] > 220 && rgba[j + 1] > 220 && rgba[j + 2] > 220) blancs++;
      }
    expect(blancs).toBeGreaterThan(100);
  });
});

describe('la voix hachée de l’étape 1, nette ensuite (PLAN_ROUTE.md étape 11)', () => {
  /** Les mots d'une ligne, avec leur place en lettres. */
  function mots(l: string): { mot: string; debut: number }[] {
    return [...l.matchAll(/\p{L}+/gu)].map((m) => ({ mot: m[0], debut: [...l.slice(0, m.index)].length }));
  }
  /** Les mots qui peuvent se hacher : trois lettres et plus, ni « gauche » ni « droite ». */
  function hachables(l: string) {
    return mots(l).filter(({ mot }) => [...mot].length >= 3 && !['gauche', 'droite'].includes(mot.toLowerCase()));
  }

  it('remplace des mots par des points, lettre pour lettre, sans changer la longueur ni le reste', () => {
    for (const l of toutesLesLignes()) {
      const h = hacher(l);
      expect([...h].length, l).toBe([...l].length);
      const a = [...l];
      [...h].forEach((c, i) => {
        if (c !== a[i]) expect(c, l).toBe('.');
      });
    }
  });

  it('hache au moins un mot, jamais plus de la moitié, et toujours les mêmes', () => {
    for (const l of toutesLesLignes()) {
      const h = [...hacher(l)];
      const peut = hachables(l);
      const haches = mots(l).filter(({ mot, debut }) => h.slice(debut, debut + [...mot].length).every((c) => c === '.'));
      if (peut.length < 2) {
        // « Aïe ! » : un seul mot, la ligne passe entière, sinon on ne la comprendrait plus.
        expect(haches, l).toHaveLength(0);
        continue;
      }
      expect(haches.length, l).toBeGreaterThanOrEqual(1);
      expect(haches.length, l).toBeLessThanOrEqual(Math.floor(peut.length / 2));
      expect(hacher(l), l).toBe(hacher(l));
    }
  });

  it('ne hache jamais les mots qui disent où aller', () => {
    expect(hacher(LIGNES.virage.gauche)).toMatch(/gauche/);
    expect(hacher(LIGNES.virage.droite)).toMatch(/droite/);
  });

  it('passe hachée à l’étape 1, nette dès l’étape 2', () => {
    for (let etape = 0; etape < ETAPES.length; etape++) {
      const e = etatDeDepart(GRAINE_DU_JEU, etape);
      e.voix = { texte: LIGNES.debut[0], pas: 10_000 };
      const attendu = etape === 0 ? hacher(LIGNES.debut[0]) : LIGNES.debut[0];
      expect(texteDeLaVoix(e), `étape ${etape + 1}`).toBe(attendu);
      expect(texteEcrit(e), `étape ${etape + 1}`).toBe(attendu);
    }
    expect(hacher(LIGNES.debut[0])).not.toBe(LIGNES.debut[0]);
  });
});
