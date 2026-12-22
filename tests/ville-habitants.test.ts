import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { glyphPixels } from '../src/gfx/glyphs';
import { estCouleurAmiga } from '../src/gfx/palette';
import type { Action } from '../src/input/actions';
import { defauts, noeudsAtteints, textes } from '../src/jeu/dialogue';
import { ajouter, possede } from '../src/jeu/inventaire';
import { caseDevant } from '../src/ville/agir';
import { DEPART, DIRECTIONS, HABITANTS, type Habitant, HAUTEUR, LARGEUR, PAS_DE, PLACES_DES_HABITANTS, caseEn, franchissable, habitantEn, lieuEn } from '../src/ville/carte';
import { DUREE_DU_PAS, type Evenement, avancer } from '../src/ville/deplacement';
import { type EtatDeLaVille, VIE_MAX, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage, SAPIN_DE_LA_PLACE } from '../src/ville/facades';
import { DIALOGUES, YEUX, paupieres, yeuxFermes, zoneDeLOeil } from '../src/ville/habitants';
import { GROS_PLAN, LETTRES_PAR_LIGNE, LETTRES_PAR_REPONSE, LIGNES_DE_REPLIQUE, REPONSES, actionDuToucher } from '../src/ville/interface';
import { REGLES } from '../src/ville/objets';
import { RenduDeLaVille, auFormat } from '../src/ville/rendu';
import { RenduDuDialogue, lignesDeLaReplique } from '../src/ville/renduDuDialogue';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lirePng = (chemin: string, sa: readonly string[]): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, sa);
};
const existe = (nom: string) => existsSync(new URL(`../assets/ville/${nom}`, import.meta.url));

/** Les gros plans, chacun avec sa palette ; ceux qui manquent sont dessinés par code. */
const grosPlans: Partial<Record<Habitant, ImageIndexee>> = {};
for (const h of HABITANTS) {
  if (!existe(`gros-plan-${h}.png`)) continue;
  const sa = (JSON.parse(readFileSync(new URL(`../assets/ville/gros-plan-${h}.palette.json`, import.meta.url), 'utf8')) as { palette: string[] }).palette;
  grosPlans[h] = lirePng(`../assets/ville/gros-plan-${h}.png`, sa);
}
const enPied: Partial<Record<Habitant, ImageIndexee>> = {};
for (const h of HABITANTS) if (existe(`en-pied-${h}.png`)) enPied[h] = lirePng(`../assets/ville/en-pied-${h}.png`, palette);
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lirePng(`../assets/marche/${nom}.png`, palette);
for (const nom of IMAGES_DE_LA_VILLE) if (existe(`${nom}.png`)) images[nom] = lirePng(`../assets/ville/${nom}.png`, palette);
/** Les mêmes gros plans, yeux fermés, sur la palette de chacun. */
const yeuxFermesLus: Partial<Record<Habitant, ImageIndexee>> = {};
for (const h of HABITANTS) if (existe(`yeux-fermes-${h}.png`) && grosPlans[h]) yeuxFermesLus[h] = lirePng(`../assets/ville/yeux-fermes-${h}.png`, grosPlans[h]!.palette);
const renduDuDialogue = new RenduDuDialogue(grosPlans, palette, yeuxFermesLus);
// La lumière de la nuit est un effet : les couleurs du pixel art se comptent sans elle (tests/ville-lumiere.test.ts la vérifie).
const rendu = new RenduDeLaVille(new Facades(images, palette), palette, { enPied }, { lumiere: false });

/** La case d'où l'on parle à chaque habitant, et la direction du regard. */
const POUR_PARLER: Readonly<Record<Habitant, { x: number; y: number; direction: EtatDeLaVille['direction'] }>> = {
  marchande: { x: 7, y: 5, direction: 'sud' },
  fondeur: { x: 5, y: 2, direction: 'nord' },
  veilleur: { x: 6, y: 4, direction: 'nord' },
};

function devant(h: Habitant): EtatDeLaVille {
  return { ...etatDeDepart(), ...POUR_PARLER[h] };
}

/** Joue une action, puis laisse passer un pas. */
function jouer(etat: EtatDeLaVille, action: Action): Evenement[] {
  const ev = avancer(etat, action);
  for (let i = 0; i < DUREE_DU_PAS; i++) ev.push(...avancer(etat, null));
  return ev;
}

/** Finit d'écrire la réplique, puis choisit la réponse n° k (à partir de 1). */
function repondre(etat: EtatDeLaVille, k: number): Evenement[] {
  avancer(etat, 'agir');
  return avancer(etat, `choix-${k}` as Action);
}


describe('les habitants sur la carte', () => {
  it('chacun se tient sur une case de rue, ne se traverse pas, et ne coupe aucun chemin', () => {
    // Toutes les cases où l'on marche restent atteignables depuis le départ, avec la porte de la cour ouverte.
    const etat = { drapeaux: { porteDeLaCourOuverte: true, chienCalme: true } };
    const vues = new Set<string>([`${DEPART.x},${DEPART.y}`]);
    const pile = [{ x: DEPART.x, y: DEPART.y }];
    while (pile.length) {
      const p = pile.pop()!;
      for (const d of DIRECTIONS) {
        const q = { x: p.x + PAS_DE[d].dx, y: p.y + PAS_DE[d].dy };
        if (franchissable(etat, q.x, q.y) && !vues.has(`${q.x},${q.y}`)) {
          vues.add(`${q.x},${q.y}`);
          pile.push(q);
        }
      }
    }
    for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) if (franchissable(etat, x, y)) expect(vues.has(`${x},${y}`), `${x},${y}`).toBe(true);
    for (const h of HABITANTS) {
      const p = PLACES_DES_HABITANTS[h];
      expect(caseEn(p.x, p.y)).toBe('rue');
      expect(habitantEn(p.x, p.y)).toBe(h);
      expect(franchissable(etat, p.x, p.y)).toBe(false);
      expect(caseDevant(POUR_PARLER[h])).toEqual(p);
    }
    expect(lieuEn(7, 6)).toBe('place');
    expect(lieuEn(5, 1)).toBe('fonderie');
    expect(lieuEn(6, 3)).toBe('pont');
    // La marchande ne touche pas le coin du sapin.
    const m = PLACES_DES_HABITANTS.marchande;
    expect(Math.abs(m.x + 0.5 - SAPIN_DE_LA_PLACE.x) > 0.6 || Math.abs(m.y + 0.5 - SAPIN_DE_LA_PLACE.y) > 0.6).toBe(true);
  });

  it('agir devant un habitant ouvre son dialogue ; avancer contre lui, c’est un choc', () => {
    for (const h of HABITANTS) {
      const etat = devant(h);
      expect(jouer(etat, 'avancer')).toEqual(['choc']);
      expect(jouer(etat, 'agir')).toEqual(['parle']);
      expect(etat.mode).toBe('dialogue');
      expect(etat.dialogue?.habitant).toBe(h);
    }
  });
});

describe('les dialogues', () => {
  it('chaque dialogue a une sortie ; aucun nœud n’est hors d’atteinte ; aucune réponse ne mène à un nœud absent', () => {
    for (const h of HABITANTS) {
      expect(defauts(DIALOGUES[h]), h).toEqual([]);
      expect(noeudsAtteints(DIALOGUES[h]).size).toBe(Object.keys(DIALOGUES[h].noeuds).length);
    }
  });

  it('chaque réplique tient en trois lignes de 53 lettres ; quatre réponses au plus ; tous les signes sont dans la police', () => {
    expect(LETTRES_PAR_LIGNE).toBe(53);
    for (const h of HABITANTS) {
      for (const [nom, n] of Object.entries(DIALOGUES[h].noeuds)) {
        const lignes = lignesDeLaReplique(n.replique);
        expect(lignes.length, `${h}.${nom}`).toBeLessThanOrEqual(LIGNES_DE_REPLIQUE);
        for (const l of lignes) {
          expect(l.length).toBeLessThanOrEqual(53);
          expect(l, `${h}.${nom} : un signe seul en début de ligne`).not.toMatch(/^[?!:]/);
        }
        expect(n.reponses.length, `${h}.${nom}`).toBeLessThanOrEqual(REPONSES.length);
        expect(n.reponses.length).toBeGreaterThan(0);
        for (const r of n.reponses) expect(r.texte.length, r.texte).toBeLessThanOrEqual(LETTRES_PAR_REPONSE);
      }
      for (const t of textes(DIALOGUES[h])) for (const ch of auFormat(t)) expect(ch === ' ' || glyphPixels(ch).length > 0, `« ${ch} » dans « ${t} »`).toBe(true);
    }
  });

  it('aucun texte ne donne de prénom à l’enfant, ni « Pierre » ; les habitants disent « tu »', () => {
    // Un mot à majuscule au milieu d'une phrase serait un nom : seuls ceux-ci sont permis.
    const NOMS_PERMIS = new Set(['Noël', 'Saarburg', 'Sarre']);
    for (const h of HABITANTS) {
      for (const t of textes(DIALOGUES[h])) {
        expect(t).not.toMatch(/Pierre|Peter/i);
        expect(t).not.toMatch(/\bvous\b/i);
        const mots = t.split(/\s+/);
        mots.forEach((mot, i) => {
          const debutDePhrase = i === 0 || /[.!?:]$/.test(mots[i - 1]);
          if (!debutDePhrase && /^[A-ZÀ-Ý]/.test(mot)) expect(NOMS_PERMIS.has(mot.replace(/[^\p{L}]/gu, '')), `« ${mot} » dans « ${t} »`).toBe(true);
        });
      }
    }
    // Ils tutoient Peter : au moins une réplique de chacun le dit.
    for (const h of HABITANTS) expect(Object.values(DIALOGUES[h].noeuds).some((n) => /\b(tu|te|t’|ta|ton|tes)\b/i.test(n.replique)), h).toBe(true);
  });

  it('« montrer la lettre » n’apparaît que chez qui elle sert, et une seule fois', () => {
    for (const h of HABITANTS) {
      const montrer = Object.values(DIALOGUES[h].noeuds).flatMap((n) => n.reponses.filter((r) => r.montre === 'lettre'));
      if (h === 'veilleur') {
        expect(montrer).toEqual([]);
        continue;
      }
      // Chez la marchande et le fondeur : elle pose un drapeau (ou mène à qui le pose), et ce drapeau la cache ensuite.
      expect(montrer.length).toBe(1);
      const drapeau = montrer[0].si?.sansDrapeau;
      expect(drapeau).toBeDefined();
      const effets = Object.values(DIALOGUES[h].noeuds).flatMap((n) => n.reponses.flatMap((r) => r.effets ?? []));
      expect(effets).toContainEqual({ type: 'drapeau', nom: drapeau });
    }
  });

  it('la marchande dit toujours que le fondeur a la clé, quoi que Peter réponde à la lettre', () => {
    const nombre = DIALOGUES.marchande.noeuds.lettre.reponses.length;
    expect(nombre).toBe(2);
    for (let choix = 1; choix <= nombre; choix++) {
      const etat = devant('marchande');
      jouer(etat, 'agir');
      const montrer = DIALOGUES.marchande.noeuds.accueil.reponses.filter((r) => !r.si?.possede || r.montre).findIndex((r) => r.montre === 'lettre');
      repondre(etat, montrer + 1); // Montrer la lettre.
      expect(etat.dialogue?.noeud).toBe('lettre');
      repondre(etat, choix);
      // La lettre ne se montre qu'une fois : l'indice vient donc avant le retour à l'accueil.
      expect(DIALOGUES.marchande.noeuds[etat.dialogue!.noeud].replique, `réponse ${choix}`).toMatch(/la clé\. Le fondeur/);
      expect(etat.drapeaux.maisonSituee).toBe(true);
    }
  });

  it('le fondeur ne donne la clé qu’une fois, à qui lui montre la lettre', () => {
    const etat = devant('fondeur');
    jouer(etat, 'agir');
    expect(etat.dialogue?.noeud).toBe('accueil');
    repondre(etat, 1); // Montrer la lettre.
    expect(etat.dialogue?.noeud).toBe('lettre');
    const ev = repondre(etat, 1); // Il faut entrer.
    expect(ev).toContain('prendre');
    expect(possede(etat.inventaire, 'cle')).toBe(1);
    expect(etat.drapeaux.cleDonnee).toBe(true);
    repondre(etat, 1); // Merci.
    expect(etat.mode).toBe('marche');
    // La seconde fois, il parle du chien ; montrer la lettre n'est plus proposé, la clé n'est pas donnée deux fois.
    jouer(etat, 'agir');
    expect(etat.dialogue?.noeud).toBe('apres');
    repondre(etat, 1); // Et ces cloches ?
    repondre(etat, 1); // Autre chose.
    expect(etat.dialogue?.noeud).toBe('accueil');
    avancer(etat, 'agir');
    const texte = DIALOGUES.fondeur.noeuds.accueil.reponses.map((r) => r.texte);
    avancer(etat, 'choix-1');
    expect(etat.dialogue?.noeud).toBe('cloches'); // le choix 1 est maintenant « Et ces cloches ? »
    expect(texte[0]).toBe('Montrer la lettre.');
    expect(possede(etat.inventaire, 'cle')).toBe(1);
  });

  it('les poches pleines, le fondeur garde sa clé pour plus tard : on ne la croit jamais donnée sans l’avoir', () => {
    const etat = devant('fondeur');
    for (let i = 0; etat.inventaire.cases.includes(null); i++) ajouter(etat.inventaire, `bibelot-${i}`, REGLES);
    jouer(etat, 'agir');
    repondre(etat, 1); // Montrer la lettre.
    repondre(etat, 1); // Il faut entrer.
    expect(possede(etat.inventaire, 'cle')).toBe(0);
    expect(etat.drapeaux.cleDonnee).not.toBe(true);
  });

  it('sans pièce, pas de saucisse ; avec, la pièce disparaît quand la saucisse arrive', () => {
    const etat = devant('marchande');
    jouer(etat, 'agir');
    repondre(etat, 2); // Une saucisse, merci.
    expect(etat.dialogue?.noeud).toBe('saucisse');
    repondre(etat, 1); // la seule réponse visible avant « Tant pis » : « Je n'ai pas de pièce. »
    expect(etat.dialogue?.noeud).toBe('pasDePiece');
    expect(possede(etat.inventaire, 'saucisse')).toBe(0);
    repondre(etat, 1); // Tant pis.

    ajouter(etat.inventaire, 'piece', REGLES);
    repondre(etat, 2); // Une saucisse, merci.
    repondre(etat, 1); // Voici une pièce.
    expect(etat.dialogue?.noeud).toBe('vendue');
    expect(possede(etat.inventaire, 'piece')).toBe(0);
    expect(possede(etat.inventaire, 'saucisse')).toBe(1);
    expect(etat.journal.slice(-2)).toEqual(['Tu donnes la pièce.', 'La marchande te donne une saucisse.']);
    // Une saucisse en poche : elle n'en propose plus.
    repondre(etat, 1); // Merci.
    expect(etat.dialogue?.noeud).toBe('accueil');
    avancer(etat, 'agir');
    avancer(etat, 'choix-2');
    expect(etat.dialogue?.noeud).toBe('lettre'); // le choix 2 est maintenant « Montrer la lettre. »
  });

  it('le chocolat chaud de la marchande rend toute la vie', () => {
    const etat = devant('marchande');
    etat.vie = 3;
    jouer(etat, 'agir');
    expect(repondre(etat, 1)).toContain('vie');
    expect(etat.vie).toBe(VIE_MAX);
  });

  it('pendant un dialogue, Peter ne bouge pas et le temps du monde s’arrête', () => {
    const etat = devant('veilleur');
    for (let i = 0; i < 30; i++) avancer(etat, null);
    expect(etat.temps).toBe(30);
    jouer(etat, 'agir');
    const temps = etat.temps;
    const place = [etat.x, etat.y, etat.direction];
    for (const a of ['avancer', 'reculer', 'tourner-gauche', 'pas-droite', 'avancer', 'reculer'] as Action[]) jouer(etat, a);
    for (let i = 0; i < 200; i++) avancer(etat, null);
    expect(etat.mode).toBe('dialogue');
    expect(etat.temps).toBe(temps);
    expect([etat.x, etat.y, etat.direction]).toEqual(place);
    expect(etat.mouvement).toBeNull();
    // Haut et bas ne répondent pas.
    expect(etat.dialogue?.noeud).toBe('accueil');
  });

  it('la réplique s’écrit lettre à lettre ; « agir » la finit, puis répond ; le curseur tourne sur les réponses', () => {
    const etat = devant('veilleur');
    jouer(etat, 'agir');
    const d = etat.dialogue!;
    expect(d.ecoule).toBeLessThan(DIALOGUES.veilleur.noeuds.accueil.replique.length);
    avancer(etat, 'agir');
    expect(d.ecoule).toBeGreaterThanOrEqual(DIALOGUES.veilleur.noeuds.accueil.replique.length);
    expect(etat.dialogue?.noeud).toBe('accueil');
    avancer(etat, 'avancer'); // haut : de la première à la dernière
    expect(d.choix).toBe(2);
    avancer(etat, 'reculer'); // bas : retour à la première
    expect(d.choix).toBe(0);
    avancer(etat, 'reculer');
    avancer(etat, 'agir'); // « Quels dangers, la nuit ? »
    expect(etat.dialogue?.noeud).toBe('dangers');
    // Au doigt : une ligne de réponse la choisit ; ailleurs, « agir ».
    expect(actionDuToucher('dialogue', 100, REPONSES[1].y + 3)).toBe('choix-2');
    expect(actionDuToucher('dialogue', 100, 50)).toBe('agir');
  });

  it('une même suite d’actions donne la même partie, deux fois de suite', () => {
    const suite: Action[] = ['agir', 'agir', 'choix-1', 'agir', 'choix-1', 'agir', 'choix-1'];
    const jouerTout = () => {
      const etat = devant('fondeur');
      for (const a of suite) jouer(etat, a);
      return etat;
    };
    const a = jouerTout();
    expect(possede(a.inventaire, 'cle')).toBe(1);
    expect(a.mode).toBe('marche');
    expect(a).toEqual(jouerTout());
  });
});

/** Vérifie une image d'écran : 320 × 256, sans pixel vide, 256 couleurs au plus par ligne, toutes des teintes AGA. */
function verifierImage(sortie: Uint8Array): void {
  expect(sortie.length).toBe(W * H * 4);
  for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) throw new Error(`Pixel vide en ${(i - 3) / 4}.`);
  expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
}

describe('l’image des habitants', () => {
  it('l’écran de dialogue garde 256 couleurs au plus par ligne, pour chaque nœud, yeux ouverts et fermés', () => {
    for (const h of HABITANTS) {
      for (const noeud of Object.keys(DIALOGUES[h].noeuds)) {
        for (const pas of [10, CLIGNE[h]]) {
          const etat: EtatDeLaVille = { ...devant(h), mode: 'dialogue', pas, dialogue: { habitant: h, noeud, ecoule: 999, choix: 1 } };
          const sortie = new Uint8Array(W * H * 4);
          renduDuDialogue.dessiner(etat, sortie);
          verifierImage(sortie);
        }
      }
    }
  });

  it('les gros plans font 456 × 160 avec 200 couleurs au plus ; ils clignent des yeux, et seulement des yeux', () => {
    for (const h of HABITANTS) {
      const image = grosPlans[h];
      expect(image, `gros plan de ${h}`).toBeDefined();
      expect(image!.largeur).toBe(W);
      expect(image!.hauteur).toBe(160);
      expect(image!.palette.length).toBeLessThanOrEqual(200);
      expect(yeuxFermes(h, 10)).toBe(false);
      expect(yeuxFermes(h, CLIGNE[h])).toBe(true);
      const lw = image!.largeur;
      // Les paupières ne touchent que la zone des yeux, et la changent vraiment (images Gemini, puis remplacement par code).
      for (const fermes of [paupieres(image!, YEUX[h], yeuxFermesLus[h]), paupieres(image!, YEUX[h])]) {
        let changes = 0;
        for (let y = 0; y < 160; y++) {
          for (let x = 0; x < lw; x++) {
            if (fermes.registres[y * lw + x] === TRANSPARENT) continue;
            changes++;
            expect(YEUX[h].map(zoneDeLOeil).some((o) => x >= o.x && x < o.x + o.largeur && y >= o.y && y < o.y + o.hauteur)).toBe(true);
          }
        }
        expect(changes, h).toBeGreaterThan(YEUX[h].reduce((n, o) => n + o.largeur * o.hauteur, 0) / 3);
      }
      // Les deux images diffèrent bien dans les yeux (ailleurs, le feu et l'eau bougent aussi : on ne regarde que les yeux).
      const ouvert = new Uint8Array(W * H * 4);
      const ferme = new Uint8Array(W * H * 4);
      const etat = (pas: number): EtatDeLaVille => ({ ...devant(h), mode: 'dialogue', pas, dialogue: { habitant: h, noeud: Object.keys(DIALOGUES[h].noeuds)[0], ecoule: 999, choix: 0 } });
      renduDuDialogue.dessiner(etat(10), ouvert);
      renduDuDialogue.dessiner(etat(CLIGNE[h]), ferme);
      const imgOx = Math.floor((W - lw) / 2);
      const yeux = (sortie: Uint8Array) =>
        YEUX[h].map(zoneDeLOeil).flatMap((o) => {
          const pixels: number[] = [];
          for (let y = o.y; y < o.y + o.hauteur; y++) for (let x = o.x; x < o.x + o.largeur; x++) pixels.push(...sortie.subarray(((GROS_PLAN.y + y) * W + imgOx + x) * 4, ((GROS_PLAN.y + y) * W + imgOx + x) * 4 + 3));
          return pixels;
        });
      expect(yeux(ouvert)).not.toEqual(yeux(ferme));
    }
    expect(renduDuDialogue.remplaces).toEqual([]);
    expect(renduDuDialogue.paupieresRemplacees).toEqual([]);
  });

  it('les habitants debout se voient dans la rue, avec les couleurs de la palette de la marche', () => {
    expect(rendu.enPiedRemplaces).toEqual([]);
    for (const h of HABITANTS) {
      for (const r of rendu.enPied[h].registres) if (r !== TRANSPARENT) expect(r).toBeLessThan(palette.length);
      const p = POUR_PARLER[h];
      const avec = new Uint8Array(W * H * 4);
      rendu.dessiner({ ...etatDeDepart(), ...p }, 0, avec);
      verifierImage(avec);
    }
  });
});

/** Un pas fixe où chaque habitant a les yeux fermés. */
const CLIGNE: Readonly<Record<Habitant, number>> = Object.fromEntries(
  HABITANTS.map((h) => {
    let pas = 0;
    while (!yeuxFermes(h, pas)) pas++;
    return [h, pas];
  }),
) as Record<Habitant, number>;
