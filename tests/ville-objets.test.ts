import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { CELL_W, G, glyphPixels } from '../src/gfx/glyphs';
import { estCouleurAmiga } from '../src/gfx/palette';
import type { Action } from '../src/input/actions';
import { ajouter, objetEnMain, possede, retirer } from '../src/jeu/inventaire';
import { TEXTES, caseDevant } from '../src/ville/agir';
import { HABITANTS, caseEn, franchissable } from '../src/ville/carte';
import { DUREE_DU_PAS, type Evenement, avancer } from '../src/ville/deplacement';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { CASES, EN_MAIN, actionDuToucher } from '../src/ville/interface';
import { BOULES_MAX, COTE_D_ICONE, FICHES, ICONES, NID, OBJETS, type ObjetDeLaVille, REGLES, TAS_DE_NEIGE, iconeDessinee } from '../src/ville/objets';
import { LETTRE_RELUE, RenduDeLaVille, auFormat, lignesDeLaLettre } from '../src/ville/rendu';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const existe = (nom: string) => existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url));
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) if (existe(nom)) images[nom] = lire(`../assets/ville/${nom}.png`);
/** Les icônes faites avec Canva (celles qui manquent sont dessinées par code). */
const icones: Partial<Record<ObjetDeLaVille, ImageIndexee>> = {};
for (const o of OBJETS) if (existe(`icone-${o}`)) icones[o] = lire(`../assets/ville/icone-${o}.png`);
// La lumière de la nuit est un effet : les couleurs du pixel art se comptent sans elle (tests/ville-lumiere.test.ts la vérifie).
const rendu = new RenduDeLaVille(new Facades(images, palette), palette, { icones }, { lumiere: false });

/** Joue une action, puis attend que le pas soit fini. */
function jouer(etat: EtatDeLaVille, action: Action): Evenement[] {
  const ev = avancer(etat, action);
  for (let i = 0; i < DUREE_DU_PAS; i++) ev.push(...avancer(etat, null));
  return ev;
}

/** Une ville sans danger : les corbeaux partis, le chien calmé. Les ennemis se testent dans ville-ennemis. */
function sansDanger(etat: EtatDeLaVille): EtatDeLaVille {
  for (const c of etat.ennemis.corbeaux) c.etat = 'parti';
  etat.ennemis.chien.etat = 'calme';
  etat.drapeaux.chienCalme = true;
  return etat;
}

function etatEn(x: number, y: number, direction: EtatDeLaVille['direction']): EtatDeLaVille {
  return sansDanger({ ...etatDeDepart(), x, y, direction });
}

const derniere = (etat: EtatDeLaVille) => etat.journal[etat.journal.length - 1];

/** Devant le premier tas de neige : sur le quai, au départ, face au nord. */
const DEVANT_LE_TAS = { x: 1, y: 4, direction: 'nord' } as const;
/** Devant le nid : en haut de la rue haute, face au nord. */
const DEVANT_LE_NID = { x: 13, y: 2, direction: 'nord' } as const;
/** Devant la porte de la cour, depuis la cour, face au nord. */
const DEVANT_LA_PORTE = { x: 5, y: 9, direction: 'nord' } as const;

describe('les objets de la ville', () => {
  it('la lettre est dans l’inventaire au départ, en main, et ne peut pas en sortir', () => {
    const etat = etatDeDepart();
    expect(possede(etat.inventaire, 'lettre')).toBe(1);
    expect(objetEnMain(etat.inventaire)).toBe('lettre');
    expect(retirer(etat.inventaire, 'lettre', REGLES)).toBe(false);
    expect(possede(etat.inventaire, 'lettre')).toBe(1);
  });

  it('les tas de neige et le nid sont ceux de la carte, et chacun a une case de rue devant lui', () => {
    expect(TAS_DE_NEIGE).toHaveLength(3);
    for (const t of TAS_DE_NEIGE) expect(caseEn(t.x, t.y)).toBe('tas-de-neige');
    expect(caseEn(NID.x, NID.y)).toBe('nid');
    for (const p of [DEVANT_LE_TAS, DEVANT_LE_NID, DEVANT_LA_PORTE]) expect(franchissable({ drapeaux: { porteDeLaCourOuverte: true } }, p.x, p.y)).toBe(true);
    expect(caseDevant(DEVANT_LE_TAS)).toEqual({ x: 1, y: 3 });
    expect(caseDevant(DEVANT_LE_NID)).toEqual(NID);
  });

  it('les boules de neige s’empilent jusqu’à six ; la septième est refusée, avec un mot dans le journal', () => {
    const etat = etatEn(DEVANT_LE_TAS.x, DEVANT_LE_TAS.y, DEVANT_LE_TAS.direction);
    for (let n = 1; n <= BOULES_MAX; n++) {
      expect(jouer(etat, 'agir')).toEqual(['prendre']);
      expect(possede(etat.inventaire, 'boule-de-neige')).toBe(n);
      expect(derniere(etat)).toBe(TEXTES.boule(n));
    }
    expect(jouer(etat, 'agir')).toEqual(['refus']);
    expect(possede(etat.inventaire, 'boule-de-neige')).toBe(6);
    expect(derniere(etat)).toBe(TEXTES.poches);
    // Une seule case pour les six boules.
    expect(etat.inventaire.cases.filter((c) => c?.objet === 'boule-de-neige')).toHaveLength(1);
  });

  it('une neuvième sorte d’objet est refusée sans rien perdre', () => {
    const etat = etatEn(DEVANT_LE_NID.x, DEVANT_LE_NID.y, DEVANT_LE_NID.direction);
    // La lettre, plus sept autres sortes : l'inventaire est plein.
    for (let i = 0; i < 7; i++) expect(ajouter(etat.inventaire, `autre-${i}`, REGLES)).toBe('ajoute');
    const avant = structuredClone(etat.inventaire);
    expect(jouer(etat, 'agir')).toEqual(['refus']);
    expect(etat.inventaire).toEqual(avant);
    expect(etat.drapeaux.nidFouille).toBeUndefined();
    expect(derniere(etat)).toBe(TEXTES.pleines);
  });

  it('la porte de la cour reste fermée sans la clé, s’ouvre avec, et le reste', () => {
    const etat = etatEn(DEVANT_LA_PORTE.x, DEVANT_LA_PORTE.y, DEVANT_LA_PORTE.direction);
    expect(jouer(etat, 'agir')).toEqual(['refus']);
    expect(derniere(etat)).toBe(TEXTES.porteFermee);
    expect(jouer(etat, 'avancer')).toEqual(['choc']);
    expect(etat.drapeaux.porteDeLaCourOuverte).toBeUndefined();

    // La marchande a parlé du fondeur : la porte le rappelle.
    etat.drapeaux.maisonSituee = true;
    expect(jouer(etat, 'agir')).toEqual(['refus']);
    expect(derniere(etat)).toBe(TEXTES.porteFermeeFondeur);
    expect(TEXTES.porteFermeeFondeur).toMatch(/fondeur/);
    expect(TEXTES.porteFermeeFondeur.length).toBeLessThanOrEqual(53);

    ajouter(etat.inventaire, 'cle', REGLES);
    expect(jouer(etat, 'agir')).toEqual(['cle', 'porte']);
    expect(etat.drapeaux.porteDeLaCourOuverte).toBe(true);
    expect(derniere(etat)).toBe(TEXTES.porteOuvre);
    // Elle le reste : agir de nouveau le dit ; puis on la franchit, et l'on entre dans la pièce (étape 6).
    expect(jouer(etat, 'agir')).toEqual([]);
    expect(derniere(etat)).toBe(TEXTES.porteOuverte);
    expect(etat.drapeaux.porteDeLaCourOuverte).toBe(true);
    expect(jouer(etat, 'avancer')).toEqual(['pas-dans-la-neige', 'entre']);
    expect([etat.x, etat.y]).toEqual([5, 8]);
    expect(etat.mode).toBe('piece');
  });

  it('la clé en main ouvre aussi la porte (« se servir »)', () => {
    const etat = etatEn(DEVANT_LA_PORTE.x, DEVANT_LA_PORTE.y, DEVANT_LA_PORTE.direction);
    ajouter(etat.inventaire, 'cle', REGLES);
    expect(jouer(etat, 'choix-2')).toEqual(['en-main']);
    expect(objetEnMain(etat.inventaire)).toBe('cle');
    expect(jouer(etat, 'servir')).toEqual(['cle', 'porte']);
    expect(etat.drapeaux.porteDeLaCourOuverte).toBe(true);
  });

  it('le nid ne se fouille pas tant qu’un corbeau le garde ; ensuite, il rend la pièce, une seule fois', () => {
    // Les trois corbeaux sont là, comme au début de la partie.
    const etat: EtatDeLaVille = { ...etatDeDepart(), ...DEVANT_LE_NID };
    expect(avancer(etat, 'agir')).toContain('refus');
    expect(possede(etat.inventaire, 'piece')).toBe(0);
    expect(derniere(etat)).toBe(TEXTES.nidGarde);

    expect(etat.drapeaux.nidGarde).toBe(true);
    // Les trois corbeaux partis, le nid se fouille.
    sansDanger(etat);
    expect(jouer(etat, 'agir')).toEqual(['prendre']);
    expect(possede(etat.inventaire, 'piece')).toBe(1);
    expect(etat.drapeaux.nidFouille).toBe(true);
    expect(jouer(etat, 'agir')).toEqual([]);
    expect(possede(etat.inventaire, 'piece')).toBe(1);
    expect(derniere(etat)).toBe(TEXTES.nidVide);
  });

  it('la lettre se relit en plein écran, et se referme d’un appui', () => {
    const etat = etatDeDepart();
    // Au départ, face au pont, rien devant : agir avec la lettre en main la relit.
    expect(jouer(etat, 'agir')).toEqual(['papier']);
    expect(etat.mode).toBe('lettre');
    // Pendant la lecture, Peter ne bouge pas ; n'importe quelle action referme la lettre.
    expect(jouer(etat, 'avancer')).toEqual(['papier']);
    expect(etat.mode).toBe('marche');
    expect([etat.x, etat.y]).toEqual([1, 4]);
    // « Se servir » de la lettre la relit aussi ; au doigt, toucher n'importe où la referme.
    expect(jouer(etat, 'servir')).toEqual(['papier']);
    expect(actionDuToucher('lettre', 3, 3)).toBe('agir');
    expect(actionDuToucher('marche', CASES[0].x + 2, CASES[0].y + 2)).toBe('choix-1');
    expect(actionDuToucher('marche', EN_MAIN.x + 2, EN_MAIN.y + 2)).toBe('servir');
  });

  it('un objet se prend en main au clavier (1 à 8), au doigt (la case) et à la manette (bouton du haut, croix, bouton du bas)', () => {
    const etat = etatDeDepart();
    ajouter(etat.inventaire, 'piece', REGLES);
    ajouter(etat.inventaire, 'cle', REGLES);
    expect(jouer(etat, 'choix-3')).toEqual(['en-main']);
    expect(objetEnMain(etat.inventaire)).toBe('cle');
    expect(derniere(etat)).toBe(FICHES.cle.description);
    // Une case vide ne change rien.
    expect(jouer(etat, 'choix-7')).toEqual([]);
    expect(objetEnMain(etat.inventaire)).toBe('cle');
    // À la manette : le curseur part de l'objet en main ; la croix le déplace, sans déplacer Peter.
    expect(jouer(etat, 'choisir')).toEqual(['en-main']);
    expect(etat.curseur).toBe(2);
    jouer(etat, 'tourner-gauche');
    expect(etat.curseur).toBe(1);
    expect(etat.direction).toBe('est');
    jouer(etat, 'tourner-gauche');
    jouer(etat, 'tourner-gauche');
    expect(etat.curseur).toBe(7);
    jouer(etat, 'tourner-droite');
    jouer(etat, 'tourner-droite');
    expect(etat.curseur).toBe(1);
    expect(jouer(etat, 'agir')).toEqual(['en-main']);
    expect(objetEnMain(etat.inventaire)).toBe('piece');
    expect(etat.curseur).toBeNull();
    // Reculer referme le curseur sans rien changer.
    jouer(etat, 'choisir');
    jouer(etat, 'reculer');
    expect(etat.curseur).toBeNull();
    expect([etat.x, etat.y]).toEqual([1, 4]);
  });

  it('agir ne fait pas sauter le glissement : un pas commencé finit à l’heure', () => {
    const etat = etatDeDepart();
    avancer(etat, 'avancer');
    avancer(etat, 'choix-1');
    for (let i = 0; i < DUREE_DU_PAS - 2; i++) avancer(etat, null);
    expect(etat.mouvement).not.toBeNull();
    avancer(etat, null);
    expect(etat.mouvement).toBeNull();
  });

  it('une même suite d’actions donne le même inventaire, deux fois de suite', () => {
    const suite: Action[] = ['tourner-gauche', 'agir', 'agir', 'agir', 'choix-2', 'servir', 'choisir', 'tourner-droite', 'agir', 'tourner-droite', 'avancer'];
    const jouerTout = () => {
      const etat = etatDeDepart();
      for (const a of suite) jouer(etat, a);
      return etat;
    };
    const a = jouerTout();
    // Trois boules faites, une lancée (« se servir », étape 5).
    expect(possede(a.inventaire, 'boule-de-neige')).toBe(2);
    expect(a).toEqual(jouerTout());
  });

  it('chaque ligne du journal tient en 53 lettres et s’écrit avec la police du jeu', () => {
    const { boule, donne, prend, ...fixes } = TEXTES;
    const lignes = [
      ...Object.values(fixes),
      boule(1),
      boule(BOULES_MAX),
      ...HABITANTS.flatMap((h) => OBJETS.map((o) => donne(h, o))),
      ...OBJETS.map((o) => prend(o)),
      ...Object.values(FICHES).map((f) => f.description),
    ];
    for (const l of lignes) {
      expect(l.length, l).toBeLessThanOrEqual(53);
      for (const ch of auFormat(l)) expect(ch === ' ' || glyphPixels(ch).length > 0, `« ${ch} » dans « ${l} »`).toBe(true);
    }
  });
});

/** Vérifie une image d'écran : 320 × 256, sans pixel vide, 256 couleurs au plus par ligne, toutes des teintes AGA. */
function verifierImage(sortie: Uint8Array): void {
  expect(sortie.length).toBe(W * H * 4);
  for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) throw new Error(`Pixel vide en ${(i - 3) / 4}.`);
  expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
}

/** Un inventaire plein : les cinq objets, six boules, et trois autres cases avec des copies (pour remplir l'écran). */
function inventairePlein(): EtatDeLaVille {
  const etat = etatEn(DEVANT_LE_NID.x, DEVANT_LE_NID.y + 1, 'nord');
  ajouter(etat.inventaire, 'boule-de-neige', REGLES, BOULES_MAX);
  for (const o of ['piece', 'saucisse', 'cle'] as const) ajouter(etat.inventaire, o, REGLES);
  etat.inventaire.cases[5] = { objet: 'boule-de-neige', nombre: 2 };
  etat.inventaire.cases[6] = { objet: 'piece', nombre: 1 };
  etat.inventaire.cases[7] = { objet: 'cle', nombre: 1 };
  etat.inventaire.enMain = 3;
  etat.curseur = 4;
  return etat;
}

describe('l’image des objets', () => {
  it('chaque icône tient dans 24 × 24, avec les couleurs de la palette, et ne touche pas tous les bords', () => {
    for (const o of OBJETS) {
      for (const image of [rendu.icones[o].image, iconeDessinee(o, palette)]) {
        expect(image.largeur).toBeLessThanOrEqual(COTE_D_ICONE);
        expect(image.hauteur).toBeLessThanOrEqual(COTE_D_ICONE);
        const pleins = [...image.registres].filter((r) => r !== TRANSPARENT);
        expect(pleins.length, o).toBeGreaterThan(40);
        for (const r of pleins) expect(r).toBeLessThan(palette.length);
      }
    }
    expect(ICONES).toEqual(['icone-lettre', 'icone-boule-de-neige', 'icone-piece', 'icone-saucisse', 'icone-cle']);
  });

  it('l’écran garde 256 couleurs au plus par ligne, inventaire plein, devant le nid et devant un tas', () => {
    const plein = inventairePlein();
    for (const etat of [plein, { ...plein, drapeaux: { nidFouille: true } }, { ...plein, x: 1, y: 4, direction: 'nord' as const }]) {
      for (const pas of [0, 7]) {
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner({ ...etat, pas }, 0, sortie);
        verifierImage(sortie);
      }
    }
  });

  it('les icônes se voient dans leurs cases et en main ; le nid change une fois fouillé', () => {
    const image = (etat: EtatDeLaVille) => {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(etat, 0, sortie);
      return sortie;
    };
    const vide = etatDeDepart();
    vide.inventaire.cases[0] = null;
    vide.inventaire.enMain = null;
    const avecLettre = etatDeDepart();
    const ox = rendu.decalageX;
    const diffDans = (a: Uint8Array, b: Uint8Array, r: { x: number; y: number; largeur: number; hauteur: number }) => {
      let n = 0;
      for (let y = r.y; y < r.y + r.hauteur; y++) for (let x = ox + r.x; x < ox + r.x + r.largeur; x++) if (a[(y * W + x) * 4] !== b[(y * W + x) * 4]) n++;
      return n;
    };
    expect(diffDans(image(vide), image(avecLettre), CASES[0])).toBeGreaterThan(40);
    expect(diffDans(image(vide), image(avecLettre), EN_MAIN)).toBeGreaterThan(40);
    const devantLeNid = etatEn(13, 3, 'nord');
    expect(image(devantLeNid)).not.toEqual(image({ ...devantLeNid, drapeaux: { nidFouille: true } }));
  });

  it('la lettre relue tient sur l’écran, avec le texte de la bouteille, et garde 256 couleurs au plus par ligne', () => {
    const lignes = lignesDeLaLettre();
    expect(lignes[0].texte).toBe('Jeudi 25 décembre 1986');
    expect(lignes.map((l) => l.texte).join(' ')).toContain('Je ne sais plus où je suis.');
    for (const l of lignes) {
      expect(l.texte.length * CELL_W).toBeLessThanOrEqual(LETTRE_RELUE.largeur - 24);
      expect(l.y).toBeGreaterThanOrEqual(LETTRE_RELUE.y);
      expect(l.y + 12 + 20).toBeLessThanOrEqual(LETTRE_RELUE.y + LETTRE_RELUE.hauteur);
      for (const ch of auFormat(l.texte)) expect(ch === ' ' || G[ch] !== undefined || glyphPixels(ch).length > 0).toBe(true);
    }
    const etat = { ...etatDeDepart(), mode: 'lettre' as const };
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(etat, 0, sortie);
    verifierImage(sortie);
  });
});
