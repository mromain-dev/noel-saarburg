import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { indexer } from '../src/gfx/cycle';
import { lutin } from '../src/gfx/lutin';
import { type PadState } from '../src/input/gamepad';
import { lireLesActions, memoireNeuve } from '../src/input/actions';
import { SEQUENCE_DEMO, sequenceParNom } from '../src/sequence/catalogue';
import { SEQUENCE_ARRIVEE } from '../src/sequence/sequences/arrivee';
import { SEQUENCE_FIN } from '../src/sequence/sequences/fin';
import { RETOUR_ETANGS, RETOUR_EVASION, RETOUR_PLAINE, SEQUENCE_DE_RETOUR } from '../src/sequence/sequences/retours';
import { PARAGRAPHES } from '../src/fin/lettre';
import { GRAINE_DES_ETANGS, etatDeDepart as etatEtangs } from '../src/etangs/etat';
import { RenduDesEtangs } from '../src/etangs/rendu';
import { etatDeDepart as etatPlaine } from '../src/plaine/etat';
import { RenduDeLaPlaine } from '../src/plaine/rendu';
import { AUBE, DEROULE_DE_L_AUBE } from '../src/plaine/veilles';
import { volNeuf } from '../src/evasion/vol/etat';
import { RenduDuVol, SOLEIL } from '../src/evasion/vol/rendu';
import { DUREE as DUREE_VOL } from '../src/evasion/vol/vagues';
import {
  FENETRE_DOUBLE_APPUI,
  GARDE_DEBUT,
  avancer,
  decalageCouche,
  decouperLignes,
  etatDeSequence,
  fonduDuPlan,
  ligneActive,
  poseDuLutin,
} from '../src/sequence/moteur';
import { imageDeRemplacement, imageDepuisCapture, lutinChatDeRemplacement } from '../src/sequence/remplacement';
import { type BanqueDeSequence, RenduDeSequence } from '../src/sequence/rendu';
import { COULEURS_TEXTE, MAX_LETTRES_LIGNE, MAX_LIGNES, type Sequence } from '../src/sequence/types';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const PAD_REPOS: PadState = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  south: false,
  east: false,
  west: false,
  north: false,
  l1: false,
  r1: false,
  r2: false,
  start: false,
  select: false,
};

function jouerAvec(seq: Sequence, declencher: (pas: number) => boolean): { pas: number; plans: string[]; sons: string[] } {
  const etat = etatDeSequence(seq);
  const plans: string[] = [];
  const sons: string[] = [];
  let pas = 0;
  for (; !etat.fini && pas < 10000; pas++) {
    for (const ev of avancer(etat, declencher(pas))) {
      if (ev.type === 'plan') plans.push(ev.nom);
      else if (ev.type === 'son') sons.push(ev.son);
    }
  }
  expect(etat.fini).toBe(true);
  return { pas, plans, sons };
}

describe('le moteur de séquences', () => {
  it('joue une séquence jusqu’à la fin de manière déterministe', () => {
    const a = jouerAvec(SEQUENCE_DEMO, () => false);
    const b = jouerAvec(SEQUENCE_DEMO, () => false);
    expect(a).toEqual(b);
    expect(a.plans).toEqual(['apercu-chat', 'apercu-enfant']);
    expect(a.sons).toEqual(['cloche', 'gresille']);
    expect(a.pas).toBe(400);
  });

  it('respecte la garde de début, le simple appui et le double appui rapide', () => {
    const e1 = etatDeSequence(SEQUENCE_DEMO);
    for (let i = 0; i < GARDE_DEBUT; i++) {
      avancer(e1, i === 2);
      expect(e1.rang).toBe(0);
    }
    // Simple appui : passe au plan suivant.
    avancer(e1, true);
    expect(e1.rang).toBe(1);
    expect(e1.fini).toBe(false);

    // Double appui rapide (dans la fenêtre) : saute toute la séquence.
    avancer(e1, false);
    avancer(e1, false);
    avancer(e1, true);
    expect(e1.fini).toBe(true);

    // Deux appuis éloignés : pas un double appui, on attend la fin du plan.
    const e2 = etatDeSequence(SEQUENCE_DEMO);
    for (let i = 0; i < GARDE_DEBUT; i++) avancer(e2, false);
    avancer(e2, true);
    expect(e2.rang).toBe(1);
    for (let i = 0; i < FENETRE_DOUBLE_APPUI + 2; i++) avancer(e2, false);
    avancer(e2, true);
    expect(e2.fini).toBe(true);
  });

  it('la fin ne se saute pas : deux appuis rapides comptent pour un seul, à chaque plan et dans la lettre', () => {
    // Seule la fin est protégée : les autres séquences se sautent toujours.
    expect(SEQUENCE_FIN.sansSaut).toBe(true);
    for (const s of [SEQUENCE_ARRIVEE, RETOUR_ETANGS, RETOUR_PLAINE, RETOUR_EVASION]) expect(s.sansSaut, s.nom).toBeFalsy();

    const lettre = SEQUENCE_FIN.plans.findIndex((p) => p.secondeLettre);
    expect(lettre).toBeGreaterThan(0);
    for (let ecart = 1; ecart <= FENETRE_DOUBLE_APPUI; ecart++) {
      for (let rang = 0; rang < SEQUENCE_FIN.plans.length - 1; rang++) {
        const seul = etatDeSequence(SEQUENCE_FIN);
        const double = etatDeSequence(SEQUENCE_FIN);
        for (const e of [seul, double]) {
          for (let i = 0; i < GARDE_DEBUT; i++) avancer(e, false);
          e.rang = rang;
          e.pas = 60;
        }
        for (let i = 0; i <= ecart; i++) {
          avancer(seul, i === 0);
          avancer(double, i === 0 || i === ecart);
        }
        // Le second appui n'a rien changé : ni la fin de la séquence, ni un plan ou une phrase de plus.
        expect(double.fini, `plan ${rang}, écart ${ecart}`).toBe(false);
        expect([double.rang, double.pas], `plan ${rang}, écart ${ecart}`).toEqual([seul.rang, seul.pas]);
      }
    }

    // Un appui isolé marche encore : il passe au plan suivant.
    const e = etatDeSequence(SEQUENCE_FIN);
    for (let i = 0; i < GARDE_DEBUT; i++) avancer(e, false);
    avancer(e, true);
    expect(e.rang).toBe(1);
    for (let i = 0; i < FENETRE_DOUBLE_APPUI; i++) avancer(e, false);
    avancer(e, true);
    expect(e.rang).toBe(2);
  });

  it('avance au clavier, à la manette et au doigt via src/input/actions.ts', () => {
    const memoire = memoireNeuve();
    const resClavier = jouerAvec(SEQUENCE_DEMO, (pas) => {
      const touches = pas === 20 || pas === 60 ? ['Space'] : [];
      return lireLesActions(memoire, touches, PAD_REPOS, null).includes('agir');
    });
    expect(resClavier.pas).toBeLessThan(100);

    const memoirePad = memoireNeuve();
    const resPad = jouerAvec(SEQUENCE_DEMO, (pas) => {
      const pad = pas === 25 || pas === 80 ? { ...PAD_REPOS, south: true } : PAD_REPOS;
      return lireLesActions(memoirePad, [], pad, null).includes('agir');
    });
    expect(resPad.pas).toBeLessThan(120);

    const memoireTactile = memoireNeuve();
    const resTactile = jouerAvec(SEQUENCE_DEMO, (pas) => {
      const toucher = pas === 30 || pas === 75 ? 'agir' : null;
      return lireLesActions(memoireTactile, [], PAD_REPOS, toucher).includes('agir');
    });
    expect(resTactile.pas).toBeLessThan(120);
  });

  it('calcule fondus, glissements, poses et texte lettre à lettre', () => {
    const plan = SEQUENCE_DEMO.plans[0];
    expect(fonduDuPlan(plan, 0)).toEqual({ type: 'noir', force: 1 });
    expect(fonduDuPlan(plan, 100)).toEqual({ type: 'coupe', force: 0 });
    expect(fonduDuPlan(plan, plan.duree - 1).type).toBe('noir');
    expect(fonduDuPlan(plan, plan.duree - 1).force).toBeGreaterThan(0.9);

    const glisse = decalageCouche({ image: 'x', x: 0, y: 0, glisse: { dx: -144, dy: 0 } }, 50, 101);
    expect(glisse.x).toBe(-72);
    expect(poseDuLutin(plan.lutins![0], 10)?.pose).toBe('chat/assis-face');
    expect(poseDuLutin(plan.lutins![0], 100)?.pose).toBe('chat/tete-gauche');

    const active = ligneActive(plan, 30);
    expect(active?.qui).toBe('chat');
    expect(active?.lettres).toBe(5);
    expect(COULEURS_TEXTE.chat).not.toBe(COULEURS_TEXTE.enfant);

    const coupe = decouperLignes("C'est une phrase un peu longue qui doit être découpée proprement sans dépasser la limite de la bande.");
    expect(coupe.length).toBeLessThanOrEqual(MAX_LIGNES);
    for (const l of coupe) expect(l.length).toBeLessThanOrEqual(MAX_LETTRES_LIGNE);
    expect(sequenceParNom('inexistante')).toBe(SEQUENCE_ARRIVEE);
  });
});

describe('le rendu des séquences et les remplacements', () => {
  it('fabrique un dessin de remplacement, un chat de secours et une capture indexée', () => {
    const remp = imageDeRemplacement('oeil');
    expect(remp.largeur).toBe(W);
    expect(remp.hauteur).toBe(168);
    expect(remp.palette.length).toBeLessThanOrEqual(4);

    const chat = lutinChatDeRemplacement();
    expect(chat.image.largeur).toBe(32);
    expect(chat.image.hauteur).toBe(44);
    expect(chat.image.palette.length).toBeLessThanOrEqual(6);

    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 120;
      rgba[i + 1] = 160;
      rgba[i + 2] = 220;
      rgba[i + 3] = 255;
    }
    const cap = imageDepuisCapture(rgba, W, H);
    expect(cap.largeur).toBe(W);
    expect(cap.hauteur).toBe(168);
    expect(cap.palette.length).toBeLessThanOrEqual(200);
  });

  it('dessine la séquence démo sans dépasser 256 couleurs par ligne', () => {
    const rendu = new RenduDeSequence({ images: {}, lutins: {} });
    const etat = etatDeSequence(SEQUENCE_DEMO);
    const pixels = new Uint8ClampedArray(W * H * 4);

    for (const pas of [0, 12, 80, 150, 195]) {
      etat.rang = 0;
      etat.pas = pas;
      rendu.dessiner(etat, pixels);
      expect(maxCouleursParLigne(pixels, W, H), `plan 0 pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
    }
    // À t=0, fondu noir complet.
    etat.rang = 0;
    etat.pas = 0;
    rendu.dessiner(etat, pixels);
    expect(toutesLesCouleurs(pixels, W, H).size).toBe(1);

    // Plan 1 : la couleur du texte de l'enfant diffère de celle du chat.
    etat.rang = 0;
    etat.pas = 120;
    rendu.dessiner(etat, pixels);
    const couleursChat = toutesLesCouleurs(pixels, W, H);
    expect(couleursChat.has(COULEURS_TEXTE.chat)).toBe(true);

    etat.rang = 1;
    etat.pas = 120;
    rendu.dessiner(etat, pixels);
    const couleursEnfant = toutesLesCouleurs(pixels, W, H);
    expect(couleursEnfant.has(COULEURS_TEXTE.enfant)).toBe(true);
    expect(maxCouleursParLigne(pixels, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  });
});

function chargerBanque(imagesCles: readonly string[], lutinsCles: readonly string[]): BanqueDeSequence {
  const images: Record<string, ReturnType<typeof indexer>> = {};
  for (const cle of imagesCles) {
    const png = PNG.sync.read(readFileSync(`assets/sequences/${cle}.png`));
    const pal = JSON.parse(readFileSync(`assets/sequences/${cle}.palette.json`, 'utf8')).palette as string[];
    images[cle] = indexer(png.data, png.width, png.height, pal, false);
  }
  const lutins: Record<string, ReturnType<typeof lutin>> = {};
  const palChat = JSON.parse(readFileSync('assets/sequences/chat/chat.palette.json', 'utf8')).palette as string[];
  for (const cle of lutinsCles) {
    const png = PNG.sync.read(readFileSync(`assets/sequences/${cle}.png`));
    const img = indexer(png.data, png.width, png.height, palChat, false);
    lutins[cle] = lutin(img, {
      pieds: [Math.round(png.width / 2), png.height],
      centre: [Math.round(png.width / 2), Math.round(png.height / 2)],
      coeur: [Math.round(png.width / 2), Math.round(png.height * 0.56)],
    });
  }
  return { images, lutins };
}

const MOTS_INTERDITS = ['ombre', 'fragment', 'blessure', 'papa', 'maman', 'minou'];

function verifierTextesSequence(seq: Sequence, attendus: readonly string[]): void {
  const lignes = seq.plans.flatMap((p) => (p.lignes ?? []).map((l) => l.texte.replace(/[’‘]/g, "'").toUpperCase()));
  expect(lignes).toEqual(attendus);
  for (const l of lignes) {
    expect(l.length, l).toBeLessThanOrEqual(MAX_LETTRES_LIGNE);
    for (const d of decouperLignes(l)) expect(d.length, d).toBeLessThanOrEqual(MAX_LETTRES_LIGNE);
    if (!seq.autoriseRevelation) {
      const bas = l.toLowerCase();
      for (const interdit of MOTS_INTERDITS) expect(bas, `${l} contient ${interdit}`).not.toContain(interdit);
    }
  }
}

describe('S1 : l’arrivée (arrivee.ts)', () => {
  it('se joue jusqu’au bout automatiquement, au clavier, à la manette et au doigt', () => {
    const auto = jouerAvec(SEQUENCE_ARRIVEE, () => false);
    expect(auto.plans).toEqual(['oeil', 'chambre', 'poste', 'phares']);
    expect(auto.pas).toBe(1250);
    expect(auto.sons).toEqual(['cloche', 'gresille']);

    const memClavier = memoireNeuve();
    const clavier = jouerAvec(SEQUENCE_ARRIVEE, (pas) =>
      lireLesActions(memClavier, pas % 40 === 15 ? ['Enter'] : [], PAD_REPOS, null).includes('agir'),
    );
    expect(clavier.pas).toBeLessThan(200);

    const memPad = memoireNeuve();
    const pad = jouerAvec(SEQUENCE_ARRIVEE, (pas) =>
      lireLesActions(memPad, [], pas % 40 === 15 ? { ...PAD_REPOS, south: true } : PAD_REPOS, null).includes('agir'),
    );
    expect(pad.pas).toBeLessThan(200);

    const memDoigt = memoireNeuve();
    const doigt = jouerAvec(SEQUENCE_ARRIVEE, (pas) =>
      lireLesActions(memDoigt, [], PAD_REPOS, pas % 40 === 15 ? 'agir' : null).includes('agir'),
    );
    expect(doigt.pas).toBeLessThan(200);
  });

  it('garde exactement les lignes du chat sans mot interdit', () => {
    verifierTextesSequence(SEQUENCE_ARRIVEE, ['TU EN AS MIS, DU TEMPS.', "ÉCOUTE. IL T'APPELLE."]);
  });

  it('reste sous 256 couleurs par ligne avec les vraies images et en remplacement', () => {
    const banque = chargerBanque(['arrivee/oeil', 'arrivee/chambre', 'arrivee/poste'], ['chat/assis-face', 'chat/tete-gauche', 'chat/assis-fermes']);
    const renduVrai = new RenduDeSequence(banque);
    const renduVide = new RenduDeSequence({ images: {}, lutins: {} });
    const pixels = new Uint8ClampedArray(W * H * 4);
    const e = etatDeSequence(SEQUENCE_ARRIVEE);
    const echantillons: [number, number][] = [
      [0, 60],
      [0, 180],
      [1, 160],
      [1, 320],
      [2, 120],
      [2, 240],
      [3, 75],
    ];
    for (const [rang, pas] of echantillons) {
      e.rang = rang;
      e.pas = pas;
      renduVrai.dessiner(e, pixels);
      expect(maxCouleursParLigne(pixels, W, H), `vrai plan ${rang} pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
      renduVide.dessiner(e, pixels);
      expect(maxCouleursParLigne(pixels, W, H), `vide plan ${rang} pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
    }
  });
});

describe('S4, S5 et S6 : les retours (retours.ts)', () => {
  const retours: [Sequence, string, string, string][] = [
    [RETOUR_ETANGS, 'retours/etangs', 'IL A RI. TU AS ENTENDU ?', 'chat/coeur-demi'],
    [RETOUR_PLAINE, 'retours/plaine', 'IL DORT. PARLE BAS.', 'chat/couche'],
    [RETOUR_EVASION, 'retours/evasion', 'ENCORE UN PEU. JE GARDE LA PLACE.', 'chat/dos'],
  ];

  it('associe chaque épreuve de Noël à sa séquence de retour', () => {
    expect(SEQUENCE_DE_RETOUR).toEqual({
      etangs: 'retour-etangs',
      plaine: 'retour-plaine',
      evasion: 'retour-evasion',
    });
  });

  it('joue S4, S5 et S6 jusqu’au bout avec les bonnes commandes et leurs lignes exactes', () => {
    for (const [seq, , ligne] of retours) {
      const auto = jouerAvec(seq, () => false);
      expect(auto.plans).toEqual(['fragment', 'chambre', 'regard']);
      expect(auto.pas).toBe(700);
      expect(auto.sons).toEqual(['cloche']);
      verifierTextesSequence(seq, [ligne]);

      const memClavier = memoireNeuve();
      expect(
        jouerAvec(seq, (pas) => lireLesActions(memClavier, pas % 40 === 15 ? ['Space'] : [], PAD_REPOS, null).includes('agir')).pas,
      ).toBeLessThan(180);
      const memPad = memoireNeuve();
      expect(
        jouerAvec(seq, (pas) => lireLesActions(memPad, [], pas % 40 === 15 ? { ...PAD_REPOS, south: true } : PAD_REPOS, null).includes('agir')).pas,
      ).toBeLessThan(180);
      const memDoigt = memoireNeuve();
      expect(jouerAvec(seq, (pas) => lireLesActions(memDoigt, [], PAD_REPOS, pas % 40 === 15 ? 'agir' : null).includes('agir')).pas).toBeLessThan(180);
    }
  });

  it('reste sous 256 couleurs par ligne avec vraies images, capture factice et remplacement', () => {
    const captureRgba = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        captureRgba[o] = (x * 2) % 256;
        captureRgba[o + 1] = (y * 3) % 256;
        captureRgba[o + 2] = 180;
        captureRgba[o + 3] = 255;
      }
    }
    const pixels = new Uint8ClampedArray(W * H * 4);
    for (const [seq, img, , pose] of retours) {
      const banque = chargerBanque([img], [pose, 'chat/trois-quarts', 'chat/tete-gauche']);
      const renduVrai = new RenduDeSequence({ ...banque, capture: { rgba: captureRgba, largeur: W, hauteur: H } });
      const renduVide = new RenduDeSequence({ images: {}, lutins: {} });
      const e = etatDeSequence(seq);
      for (const [rang, pas] of [
        [0, 100],
        [1, 80],
        [1, 240],
        [2, 45],
      ] as const) {
        e.rang = rang;
        e.pas = pas;
        renduVrai.dessiner(e, pixels);
        expect(maxCouleursParLigne(pixels, W, H), `${seq.nom} vrai ${rang}:${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
        renduVide.dessiner(e, pixels);
        expect(maxCouleursParLigne(pixels, W, H), `${seq.nom} vide ${rang}:${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
      }
    }
  });
});

describe('S8 : la fin (fin.ts) et les fragments des épreuves', () => {
  it('se joue jusqu’au bout en cinq plans, au clavier, à la manette et au doigt', () => {
    const auto = jouerAvec(SEQUENCE_FIN, () => false);
    expect(auto.plans).toEqual(['coeur', 'chambre-lumiere', 'mains', 'lettre', 'saarburg']);
    expect(auto.sons).toContain('papier');
    expect(auto.sons).toContain('crayon');

    const memClavier = memoireNeuve();
    expect(
      jouerAvec(SEQUENCE_FIN, (pas) => lireLesActions(memClavier, pas % 35 === 15 ? ['Enter'] : [], PAD_REPOS, null).includes('agir')).pas,
    ).toBeLessThan(800);
    const memPad = memoireNeuve();
    expect(
      jouerAvec(SEQUENCE_FIN, (pas) => lireLesActions(memPad, [], pas % 35 === 15 ? { ...PAD_REPOS, south: true } : PAD_REPOS, null).includes('agir')).pas,
    ).toBeLessThan(800);
    const memDoigt = memoireNeuve();
    expect(jouerAvec(SEQUENCE_FIN, (pas) => lireLesActions(memDoigt, [], PAD_REPOS, pas % 35 === 15 ? 'agir' : null).includes('agir')).pas).toBeLessThan(800);
  });

  it('garde les deux lignes du chat, autorise la révélation et reprend la seconde lettre intacte', () => {
    expect(SEQUENCE_FIN.autoriseRevelation).toBe(true);
    verifierTextesSequence(SEQUENCE_FIN, ['POSE-LA LÀ. DOUCEMENT.', 'JE SAVAIS QUE TU VIENDRAIS.']);
    expect(PARAGRAPHES.map((p) => p.texte).join(' ')).toContain('Coucou Minou,');
    expect(PARAGRAPHES.map((p) => p.texte).join(' ')).toContain('je crois que ça va aller mieux maintenant.');
  });

  it('reste sous 256 couleurs par ligne sur les plans peints et trace la seconde lettre en vectoriel', () => {
    const banque = chargerBanque(['fin/coeur', 'fin/chambre-lumiere', 'fin/mains', 'fin/saarburg'], []);
    const renduVrai = new RenduDeSequence(banque);
    const renduVide = new RenduDeSequence({ images: {}, lutins: {} });
    const pixels = new Uint8ClampedArray(W * H * 4);
    const e = etatDeSequence(SEQUENCE_FIN);
    for (const [rang, pas] of [
      [0, 280],
      [1, 260],
      [2, 100],
      [4, 225],
    ] as const) {
      e.rang = rang;
      e.pas = pas;
      renduVrai.dessiner(e, pixels);
      expect(maxCouleursParLigne(pixels, W, H), `fin vrai ${rang}:${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
      renduVide.dessiner(e, pixels);
      expect(maxCouleursParLigne(pixels, W, H), `fin vide ${rang}:${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
    }

    // Plan 3 : la seconde lettre réutilise RenduDeLaSecondeLettre (papier #f3ecd6, encre #26348a).
    e.rang = 3;
    e.pas = 950;
    renduVrai.dessiner(e, pixels);
    const teintes = toutesLesCouleurs(pixels, W, H);
    expect(teintes.has('#f3ecd6')).toBe(true);
    expect(teintes.has('#26348a')).toBe(true);
  });

  it('montre le fragment dans la dernière image des étangs, de la plaine et de l’évasion', () => {
    // 1. Étangs : les treize étoiles fusionnent en une étoile rayonnante en (W/2, 38).
    const eEtangs = etatEtangs(GRAINE_DES_ETANGS);
    eEtangs.fini = true;
    for (const s of eEtangs.etoiles) s.ramassee = true;
    eEtangs.pasDeLaFin = 260;
    const rEtangs = new RenduDesEtangs(eEtangs);
    rEtangs.preparerLesFonds();
    const mEtangs = new Uint32Array(W * H);
    rEtangs.dessiner(mEtangs);
    const octEtangs = new Uint8Array(mEtangs.buffer);
    expect(maxCouleursParLigne(octEtangs, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
    let clairsEtangs = 0;
    for (let y = 26; y <= 50; y++) {
      for (let x = (W >> 1) - 12; x <= (W >> 1) + 12; x++) {
        const o = (y * W + x) * 4;
        if (octEtangs[o] > 220 && octEtangs[o + 1] > 200) clairsEtangs++;
      }
    }
    expect(clairsEtangs).toBeGreaterThan(25);

    // 2. Plaine : premier rayon de l'aube vers la bulle, toujours sous 256 couleurs par ligne.
    const ePlaine = etatPlaine(1);
    ePlaine.moment = AUBE;
    ePlaine.dino.pose = 'couche';
    ePlaine.dansLeMoment = DEROULE_DE_L_AUBE.ronfle + 80;
    const rPlaine = new RenduDeLaPlaine(ePlaine);
    const mPlaine = new Uint32Array(W * H);
    rPlaine.dessiner(mPlaine);
    const octPlaine = new Uint8Array(mPlaine.buffer);
    expect(maxCouleursParLigne(octPlaine, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
    let clairsPlaine = 0;
    for (let y = 20; y <= 90; y++) {
      for (let x = 220; x <= 340; x++) {
        const o = (y * W + x) * 4;
        if (octPlaine[o] > 235 && octPlaine[o + 1] > 220) clairsPlaine++;
      }
    }
    expect(clairsPlaine).toBeGreaterThan(15);

    // 3. Évasion : l'éclat solaire doré s'allume quand mode === 'fini'.
    const eAvant = volNeuf(1, 'ciel');
    eAvant.pasDuTemps = DUREE_VOL.ciel;
    const eFin = volNeuf(1, 'ciel');
    eFin.mode = 'fini';
    eFin.pasDuTemps = DUREE_VOL.ciel + 40;
    const rAvant = new RenduDuVol(eAvant);
    const rFin = new RenduDuVol(eFin);
    const mAvant = new Uint32Array(W * H);
    const mFin = new Uint32Array(W * H);
    rAvant.dessiner(mAvant);
    rFin.dessiner(mFin);
    const oSol = (SOLEIL.arrivee * W + SOLEIL.x) * 4;
    const octAvant = new Uint8Array(mAvant.buffer);
    const octFin = new Uint8Array(mFin.buffer);
    expect(octFin[oSol] + octFin[oSol + 1]).toBeGreaterThan(octAvant[oSol] + octAvant[oSol + 1]);
  });
});
