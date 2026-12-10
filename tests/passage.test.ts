import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { FONT_CHARS } from '../src/gfx/glyphs';
import { EPREUVES, FIL, type Halte, finirJusqua, halteEnCours, partieNeuve, sauter, suivante } from '../src/jeu/progression';
import { longueurDesTraits } from '../src/vectoriel/moteur';
import { PAPIER, couperLesTraits, traitsDeLEtiquette } from '../src/passage/etiquette';
import {
  DUREES,
  angleDeLaDisquette,
  partDuTrace,
  type Evenement,
  avancer,
  disquettePrete,
  etatDuPassage,
  inviteDuPassage,
  planDuPassage,
  poseDeLaMain,
  tempsEnCours,
  texteDeLaDisquette,
  voixEcrite,
} from '../src/passage/passage';
import { RenduDuPassage } from '../src/passage/rendu';
import { LETTRES_DE_LA_VOIX, VOIX_DU_PASSAGE } from '../src/passage/textes';
import { maxCouleursParLigne } from './couleurs';

/** Comme dans src/scenes/fil.ts : la ville, la route et « À suivre » ; aucune épreuve, pas de chambre. */
const SANS_EPREUVE = (h: Halte) => h === 'ville' || h.startsWith('route-') || h === 'fin';
const TOUT = (_h: Halte) => true;

/** Joue un passage jusqu'au bout. `appuis` : les pas où le joueur appuie. Rend les événements, avec leur pas. */
function jouer(de: Halte, vers: Halte, appuis: number[], existe = TOUT) {
  const e = etatDuPassage(planDuPassage(de, vers, { existe }));
  const journal: [number, Evenement][] = [];
  for (let pas = 0; pas < 5000 && !e.fini; pas++) for (const ev of avancer(e, appuis.includes(pas))) journal.push([pas, ev]);
  return { e, journal };
}

describe('le plan d’un passage', () => {
  it('de la route vers une épreuve : le grésillement, la voix, la cloche, la disquette, le noir', () => {
    const plan = planDuPassage('route-3', 'etangs', { existe: TOUT });
    expect(plan.temps.map((t) => t.nom)).toEqual(['gresille', 'voix', 'cloche', 'disquette', 'insere', 'noir']);
    expect(plan.voix).toBe(VOIX_DU_PASSAGE.etangs);
    expect(plan.disquette).toBe(4);
  });

  it('compte la disquette d’après les épreuves présentes : à Noël, les étangs ont la 2', () => {
    const noel = (h: Halte) => !['relais', 'chalet', 'parc'].includes(h);
    expect(planDuPassage('route-3', 'etangs', { existe: noel }).disquette).toBe(2);
    expect(planDuPassage('route-4', 'plaine', { existe: noel }).disquette).toBe(3);
    expect(planDuPassage('route-5', 'evasion', { existe: noel }).disquette).toBe(4);
  });

  it('d’une épreuve vers la route : la cloche, le regard sur la chambre s’il y en a une, le noir', () => {
    expect(planDuPassage('etangs', 'route-4', { existe: TOUT }).temps.map((t) => t.nom)).toEqual(['cloche', 'regard', 'noir']);
    expect(planDuPassage('etangs', 'route-4', { existe: (h) => h !== 'chambre' }).temps.map((t) => t.nom)).toEqual(['cloche', 'noir']);
    expect(planDuPassage('etangs', 'route-4', { existe: TOUT }).temps[1].duree).toBe(150);
  });

  it('sinon, un fondu au noir, sans disquette', () => {
    const plan = planDuPassage('ville', 'route-1', { existe: SANS_EPREUVE });
    expect(plan.temps.map((t) => t.nom)).toEqual(['noir']);
    expect(plan.disquette).toBeNull();
    expect(planDuPassage('route-5', 'fin', { existe: SANS_EPREUVE }).disquette).toBeNull();
  });

  it('avant le parc, pas de poste : la ligne du journal, la cloche, la disquette', () => {
    expect(planDuPassage('evasion', 'parc', { existe: TOUT }).temps.map((t) => t.nom)).toEqual(['voix', 'cloche', 'disquette', 'insere', 'noir']);
  });
});

describe('le passage, pas à pas', () => {
  it('joue les temps dans l’ordre, et la disquette attend un appui', () => {
    const { e, journal } = jouer('route-1', 'relais', [2000]);
    const noms = journal.map(([, ev]) => ev);
    expect(noms).toEqual(['gresille', 'voix', 'cloche', 'disquette', 'insere', 'fini']);
    expect(e.fini).toBe(true);
    // La disquette est restée là jusqu'à l'appui.
    const pasDeLaDisquette = journal.find(([, ev]) => ev === 'disquette')![0];
    expect(journal.find(([, ev]) => ev === 'insere')![0]).toBe(2000);
    expect(pasDeLaDisquette).toBeLessThan(400);
    // La lecture dure le temps du bruit du lecteur, puis le noir.
    expect(journal.find(([, ev]) => ev === 'fini')![0]).toBe(2000 + DUREES.insere + DUREES.noir);
  });

  it('ne prend pas un appui avant une seconde de disquette', () => {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    for (let i = 0; i < DUREES.garde; i++) {
      expect(disquettePrete(e)).toBe(false);
      expect(avancer(e, true)).not.toContain('insere');
    }
    expect(disquettePrete(e)).toBe(true);
    expect(avancer(e, true)).toContain('insere');
  });

  it('rejoué, donne les mêmes événements aux mêmes pas', () => {
    expect(jouer('route-4', 'plaine', [900]).journal).toEqual(jouer('route-4', 'plaine', [900]).journal);
    expect(jouer('ville', 'route-1', [], SANS_EPREUVE).journal).toEqual([[DUREES.noir - 1, 'fini']]);
  });

  it('écrit la voix lettre à lettre, puis la garde entière', () => {
    const e = etatDuPassage(planDuPassage('route-3', 'etangs', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'voix') avancer(e, false);
    expect(voixEcrite(e)).toBe('');
    for (let i = 0; i < 10; i++) avancer(e, false);
    expect(voixEcrite(e)).toBe(VOIX_DU_PASSAGE.etangs.slice(0, 5));
    while (tempsEnCours(e).nom === 'voix') avancer(e, false);
    expect(voixEcrite(e)).toBe(VOIX_DU_PASSAGE.etangs);
  });

  it('montre la main qui arrive, qui tend, qui lâche', () => {
    const e = etatDuPassage(planDuPassage('route-3', 'etangs', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    expect(poseDeLaMain(e)).toBe('arrive');
    for (let i = 0; i < DUREES.garde; i++) avancer(e, false);
    expect(poseDeLaMain(e)).toBe('tend');
    avancer(e, true);
    expect(poseDeLaMain(e)).toBe('lache');
  });
});

describe('les lignes de la voix', () => {
  it('une par épreuve, 53 lettres au plus, que la police sait écrire', () => {
    for (const epreuve of EPREUVES) {
      const ligne = VOIX_DU_PASSAGE[epreuve];
      expect([...ligne].length, ligne).toBeLessThanOrEqual(LETTRES_DE_LA_VOIX);
      for (const ch of ligne.toUpperCase()) expect(FONT_CHARS, ch).toContain(ch);
    }
  });

  it('dit « tu », ne porte aucun prénom ni aucun mot interdit', () => {
    const interdits = /\b(vous|votre|vos|pierre|peter|mathieu|blessure|guérir|réparer|enfance|souvenir)/i;
    for (const ligne of Object.values(VOIX_DU_PASSAGE)) expect(ligne).not.toMatch(interdits);
    for (const n of [2, 3, 4]) expect(texteDeLaDisquette(n)).not.toMatch(interdits);
    expect(inviteDuPassage('tactile')).toBe('TOUCHE POUR INSÉRER');
  });
});

describe('l’écran de la disquette', () => {
  const rendu = new RenduDuPassage();
  const image = (avant: (e: ReturnType<typeof etatDuPassage>) => void) => {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: TOUT }));
    avant(e);
    const d = new Uint8Array(W * H * 4);
    rendu.dessiner(e, d, inviteDuPassage('clavier'));
    return d;
  };

  it('fait 320 × 256, 256 couleurs au plus par ligne, à chaque temps', () => {
    for (let pas = 0; pas < 700; pas += 9) {
      const d = image((e) => {
        for (let i = 0; i < pas; i++) avancer(e, i === 500);
      });
      expect(d.length).toBe(W * H * 4);
      expect(maxCouleursParLigne(d, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
    }
  });

  it('montre la disquette et le lecteur, puis finit dans le noir', () => {
    const attente = image((e) => {
      while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
      for (let i = 0; i < 80; i++) avancer(e, false);
    });
    // Le bleu de la disquette, au milieu de l'écran.
    const o = (100 * W + 185) * 4;
    expect(attente[o + 2]).toBeGreaterThan(attente[o]);
    const fin = image((e) => {
      for (let i = 0; i < 2000 && !e.fini; i++) avancer(e, i === 400);
    });
    let allumes = 0;
    for (let i = 0; i < W * H; i++) if (fin[i * 4] + fin[i * 4 + 1] + fin[i * 4 + 2] > 0) allumes++;
    expect(allumes).toBe(0);
  });
});

describe('le fil, sans épreuve', () => {
  it('va du chat à « À suivre » sans voir de disquette', () => {
    let p = partieNeuve();
    const vus: Halte[] = [];
    let halte: Halte = 'ville';
    let disquettes = 0;
    while (halte !== 'fin') {
      vus.push(halte);
      // La route est courue d'une traite (lot 1) : elle finit à la cinquième étape.
      const finie: Halte = halte === 'route-1' ? 'route-5' : halte;
      p = finirJusqua(p, finie, SANS_EPREUVE);
      const vers = suivante(finie, SANS_EPREUVE);
      if (planDuPassage(finie, vers, { existe: SANS_EPREUVE }).disquette !== null) disquettes++;
      expect(halteEnCours(p)).toBe(vers);
      halte = vers;
    }
    expect(vus).toEqual(['ville', 'route-1']);
    expect(disquettes).toBe(0);
    expect(halteEnCours(sauter(p, SANS_EPREUVE))).toBe('fin');
    expect(FIL.at(-1)).toBe('fin');
  });

  it('s’ouvre seul par l’adresse « #passage »', () => {
    expect(premierEcran('#passage')).toBe('passage');
  });
});

describe('la disquette en polygones et son étiquette', () => {
  const versLaDisquette = () => {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    return e;
  };

  it('arrive de profil, se tourne vers nous, balance un peu, puis entre de face', () => {
    const e = versLaDisquette();
    expect(angleDeLaDisquette(e)).toBe(85);
    for (let i = 0; i < 45; i++) avancer(e, false);
    expect(Math.abs(angleDeLaDisquette(e))).toBeLessThan(1);
    let plusGrand = 0;
    for (let i = 0; i < 200; i++) {
      avancer(e, false);
      plusGrand = Math.max(plusGrand, Math.abs(angleDeLaDisquette(e)));
    }
    expect(plusGrand).toBeGreaterThan(3);
    expect(plusGrand).toBeLessThanOrEqual(7);
    avancer(e, true);
    expect(angleDeLaDisquette(e)).toBe(0);
  });

  it('l’enfant trace l’étiquette peu à peu, et elle reste entière une fois la disquette lâchée', () => {
    const e = versLaDisquette();
    expect(partDuTrace(e)).toBe(0);
    for (let i = 0; i < DUREES.debutDuTrace + DUREES.trace / 2; i++) avancer(e, false);
    expect(partDuTrace(e)).toBeGreaterThan(0.3);
    expect(partDuTrace(e)).toBeLessThan(0.7);
    avancer(e, true);
    expect(partDuTrace(e)).toBe(1);
  });

  it('trace le numéro et l’étoile dans le papier, pour chaque numéro de disquette', () => {
    for (let n = 2; n <= 12; n++) {
      const traits = traitsDeLEtiquette(n);
      expect(traits.length).toBeGreaterThan(2);
      for (const t of traits)
        for (const [x, y] of t.points) {
          expect(x).toBeGreaterThanOrEqual(PAPIER.x);
          expect(x).toBeLessThanOrEqual(PAPIER.x + PAPIER.w);
          expect(y).toBeGreaterThanOrEqual(PAPIER.y);
          expect(y).toBeLessThanOrEqual(PAPIER.y + PAPIER.h);
        }
    }
  });

  it('coupe les traits à la part voulue de leur longueur', () => {
    const traits = traitsDeLEtiquette(3);
    const total = longueurDesTraits(traits);
    expect(longueurDesTraits(couperLesTraits(traits, 0))).toBe(0);
    expect(longueurDesTraits(couperLesTraits(traits, 0.5))).toBeCloseTo(total / 2, 3);
    expect(longueurDesTraits(couperLesTraits(traits, 1))).toBeCloseTo(total, 6);
  });
});
