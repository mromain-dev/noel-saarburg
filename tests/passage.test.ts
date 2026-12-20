import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { FONT_CHARS } from '../src/gfx/glyphs';
import { EPREUVES, FIL, type Halte, finirJusqua, halteEnCours, partieNeuve, sauter, suivante } from '../src/jeu/progression';
import { longueurDesTraits } from '../src/vectoriel/moteur';
import { AU_LECTEUR, A_PLAT, projeter } from '../src/passage/disquette3d';
import { PAPIER, couperLesTraits, etatDuTrace, traitsDeLEtiquette } from '../src/passage/etiquette';
import { MAIN, MANCHE } from '../src/passage/main';
import {
  DESCENTE,
  DUREES,
  RITUEL,
  decalageDeLaMain,
  etatDuDessin,
  momentDeLaDisquette,
  momentDeLaMain,
  partDuTrace,
  poseDeLaDisquette,
  type Evenement,
  avancer,
  disquettePrete,
  etatDuPassage,
  inviteDuPassage,
  planDuPassage,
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
    // Pour Noël, la chambre ne se joue pas, mais on la voit en image fixe.
    expect(planDuPassage('etangs', 'route-4', { existe: (h) => h !== 'chambre', chambreEnImage: true }).temps.map((t) => t.nom)).toEqual(['cloche', 'regard', 'noir']);
    expect(planDuPassage('route-3', 'etangs', { existe: (h) => h !== 'chambre', chambreEnImage: true }).temps.map((t) => t.nom)).not.toContain('regard');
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
    const noms = journal.map(([, ev]) => ev).filter((ev) => ev !== 'crayon' && ev !== 'envol' && ev !== 'pose');
    expect(noms).toEqual(['gresille', 'voix', 'cloche', 'disquette', 'insere', 'fini']);
    expect(e.fini).toBe(true);
    // La disquette est restée là jusqu'à l'appui.
    const pasDeLaDisquette = journal.find(([, ev]) => ev === 'disquette')![0];
    expect(journal.find(([, ev]) => ev === 'insere')![0]).toBe(2000);
    expect(pasDeLaDisquette).toBeLessThan(400);
    // La lecture dure le temps du bruit du lecteur, puis le noir.
    expect(journal.find(([, ev]) => ev === 'fini')![0]).toBe(2000 + DUREES.insere + DUREES.noir);
    // Le crayon gratte pendant le dessin ; la disquette décolle, puis se pose au-dessus du lecteur.
    expect(journal.filter(([, ev]) => ev === 'crayon').length).toBeGreaterThan(10);
    const envol = journal.find(([, ev]) => ev === 'envol')![0];
    expect(envol - pasDeLaDisquette).toBe(RITUEL.envol);
    expect(journal.find(([, ev]) => ev === 'pose')![0] - pasDeLaDisquette).toBe(RITUEL.auLecteur);
  });

  it('ne prend pas un appui avant que la disquette soit au-dessus du lecteur', () => {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    for (let i = 0; i < RITUEL.pret; i++) {
      expect(disquettePrete(e)).toBe(false);
      expect(avancer(e, false)).not.toContain('insere');
    }
    expect(disquettePrete(e)).toBe(true);
    expect(avancer(e, true)).toContain('insere');
  });

  it('un appui trop tôt presse le rituel, sans rien sauter', () => {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    const vus: string[] = [];
    let pas = 0;
    for (; pas < RITUEL.pret && !disquettePrete(e); pas++) vus.push(...avancer(e, pas === 5));
    expect(vus).not.toContain('insere');
    expect(vus).toContain('envol');
    expect(vus).toContain('pose');
    expect(e.pas).toBe(RITUEL.pret);
    expect(pas).toBeLessThan(RITUEL.pret / 2);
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

  it('la main arrive, dessine, repart ; la disquette posée décolle, vole, attend, entre', () => {
    const e = etatDuPassage(planDuPassage('route-3', 'etangs', { existe: TOUT }));
    while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
    const suite: string[] = [];
    while (!disquettePrete(e)) {
      const moment = `${momentDeLaMain(e)}/${momentDeLaDisquette(e)}`;
      if (suite.at(-1) !== moment) suite.push(moment);
      avancer(e, false);
    }
    expect(suite).toEqual(['arrive/posee', 'dessine/posee', 'repart/posee', 'repart/vol', 'partie/vol', 'partie/attend']);
    expect(decalageDeLaMain(e)[0]).toBeLessThan(-150);
    avancer(e, true);
    expect(momentDeLaDisquette(e)).toBe('insere');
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
        for (let i = 0; i < pas; i++) avancer(e, i % 120 === 0);
      });
      expect(d.length).toBe(W * H * 4);
      expect(maxCouleursParLigne(d, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
    }
  });

  it('montre la disquette au-dessus du lecteur, puis finit dans le noir', () => {
    const attente = image((e) => {
      while (tempsEnCours(e).nom !== 'disquette') avancer(e, false);
      while (!disquettePrete(e)) avancer(e, false);
    });
    // Le bleu de la disquette, sur le côté droit de sa face, au-dessus du lecteur.
    const [x, y] = projeter(AU_LECTEUR, 53, 36);
    const o = (Math.round(y) * W + Math.round(x)) * 4;
    expect(attente[o + 2]).toBeGreaterThan(attente[o] + 60);
    const fin = image((e) => {
      for (let i = 0; i < 3000 && !e.fini; i++) avancer(e, disquettePrete(e));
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

  it('posée à plat, on n’en voit que la tranche ; au-dessus du lecteur, elle est de face et plus grande', () => {
    const e = versLaDisquette();
    expect(poseDeLaDisquette(e)).toEqual(A_PLAT);
    const haut = projeter(A_PLAT, 29, 0);
    const bas = projeter(A_PLAT, 29, 62);
    const gauche = projeter(A_PLAT, 0, 31);
    const droite = projeter(A_PLAT, 58, 31);
    // À plat, la face se voit à peine : quelques pixels de haut, pour plus de quarante de large.
    expect(Math.abs(bas[1] - haut[1])).toBeLessThan(4);
    expect(droite[0] - gauche[0]).toBeGreaterThan(40);
    while (!disquettePrete(e)) avancer(e, false);
    const p = poseDeLaDisquette(e);
    expect(p.z).toBe(0);
    expect(p.tangage).toBe(0);
    expect(Math.abs(p.lacet)).toBeLessThanOrEqual(6);
    expect(projeter(p, 58, 31)[0] - projeter(p, 0, 31)[0]).toBeGreaterThan(55);
  });

  it('se redresse en volant, avec un tour sur elle-même, puis descend dans la fente', () => {
    const e = versLaDisquette();
    while (momentDeLaDisquette(e) !== 'vol') avancer(e, false);
    let plusHaut = Infinity;
    while (momentDeLaDisquette(e) === 'vol') {
      plusHaut = Math.min(plusHaut, poseDeLaDisquette(e).y);
      avancer(e, false);
    }
    // Elle monte d'abord, plus haut que là où elle était posée.
    expect(plusHaut).toBeLessThan(A_PLAT.y - 20);
    while (!disquettePrete(e)) avancer(e, false);
    avancer(e, true);
    for (let i = 0; i < 30; i++) avancer(e, false);
    expect(poseDeLaDisquette(e).y).toBeCloseTo(AU_LECTEUR.y + DESCENTE, 5);
  });

  it('l’enfant trace l’étiquette peu à peu, et elle reste entière ensuite', () => {
    const e = versLaDisquette();
    expect(partDuTrace(e)).toBe(0);
    while (e.pas < (RITUEL.dessin + RITUEL.finDuDessin) / 2) avancer(e, false);
    expect(partDuTrace(e)).toBeCloseTo(0.5, 1);
    expect(etatDuDessin(e).traits.length).toBeGreaterThan(0);
    while (!disquettePrete(e)) avancer(e, false);
    expect(partDuTrace(e)).toBe(1);
    avancer(e, true);
    expect(partDuTrace(e)).toBe(1);
  });

  it('le crayon dessine chaque trait, se lève entre deux, et sa pointe suit le trait', () => {
    const traits = traitsDeLEtiquette(4);
    let leve = 0;
    let pose = 0;
    for (let k = 0; k <= 200; k++) {
      const d = etatDuTrace(traits, k / 200);
      if (d.leve) leve++;
      else {
        pose++;
        // Le crayon posé : sa pointe est au bout du dernier trait tracé.
        expect(d.pointe).toEqual(d.traits.at(-1)!.points.at(-1));
        expect(d.couleur).toBe(d.traits.at(-1)!.couleur);
      }
    }
    expect(leve).toBeGreaterThan(2);
    expect(pose).toBeGreaterThan(150);
    expect(etatDuTrace(traits, 1).traits).toEqual(traits);
  });

  it('dessine une main à cinq doigts, aux proportions d’un enfant', () => {
    // Cinq doigts : trois repliés, l'index en deux phalanges, le pouce en deux phalanges, chacun cerné d'un trait.
    const doigts = MAIN.filter((m) => m.contour && m.teinte.startsWith('peau') && m.points.length > 10);
    expect(doigts.length).toBe(7);
    // La main repliée sur le crayon fait environ 40 pixels ; l'avant-bras (18 cm) un peu plus du double, et il est large.
    const xs = MAIN[3].points.map((p) => p[0]);
    const main = -Math.min(...xs);
    const avantBras = Math.hypot(MANCHE.coude[0] - MANCHE.poignet[0], MANCHE.coude[1] - MANCHE.poignet[1]);
    expect(avantBras / main).toBeGreaterThan(1.8);
    expect(avantBras / main).toBeLessThan(2.6);
    expect(MANCHE.avantBras).toBeGreaterThan(20);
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
