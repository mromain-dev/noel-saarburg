import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import type { Action } from '../src/input/actions';
import { ajouter, possede, prendreEnMain } from '../src/jeu/inventaire';
import { CASE_DU_CHIEN, DIRECTIONS, PAS_DE, franchissable, lieuEn } from '../src/ville/carte';
import { REPRISE, TEXTES_DU_COMBAT, avancerLeCombat, recevoir, reprendre } from '../src/ville/combat';
import { DUREE_DU_PAS, type Evenement, avancer } from '../src/ville/deplacement';
import { CHIEN, CORBEAU, PERCHOIRS, avancerLesEnnemis, ennemisDeDepart, enDanger, positionDuCorbeau } from '../src/ville/ennemis';
import { type EtatDeLaVille, VIE_MAX, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { POSES, type Pose } from '../src/ville/lutins';
import { REGLES } from '../src/ville/objets';
import { RenduDeLaVille, auFormat } from '../src/ville/rendu';
import { glyphPixels } from '../src/gfx/glyphs';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lirePng = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const existe = (nom: string) => existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url));
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lirePng(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) if (existe(nom)) images[nom] = lirePng(`../assets/ville/${nom}.png`);
const lutins: Partial<Record<Pose, ImageIndexee>> = {};
for (const p of POSES) if (existe(p)) lutins[p] = lirePng(`../assets/ville/${p}.png`);
// La lumière de la nuit est un effet : les couleurs du pixel art se comptent sans elle (tests/ville-lumiere.test.ts la vérifie).
const rendu = new RenduDeLaVille(new Facades(images, palette), palette, { lutins }, { lumiere: false });

/** Laisse passer `n` pas fixes sans rien faire ; vérifie à chaque pas que la vie reste entre 0 et 12. */
function attendre(etat: EtatDeLaVille, n: number, ev: Evenement[] = []): Evenement[] {
  for (let i = 0; i < n; i++) {
    ev.push(...avancer(etat, null));
    expect(etat.vie).toBeGreaterThanOrEqual(0);
    expect(etat.vie).toBeLessThanOrEqual(VIE_MAX);
  }
  return ev;
}

/** Joue une action, puis laisse finir le pas. */
function jouer(etat: EtatDeLaVille, action: Action): Evenement[] {
  return attendre(etat, DUREE_DU_PAS, avancer(etat, action));
}

function etatEn(x: number, y: number, direction: EtatDeLaVille['direction']): EtatDeLaVille {
  return { ...etatDeDepart(), x, y, direction };
}

/** Des boules de neige en main. */
function avecDesBoules(etat: EtatDeLaVille, n: number): EtatDeLaVille {
  ajouter(etat.inventaire, 'boule-de-neige', REGLES, n);
  prendreEnMain(etat.inventaire, etat.inventaire.cases.findIndex((c) => c?.objet === 'boule-de-neige'));
  return etat;
}

/** Lance une boule et attend qu'elle soit retombée. */
function lancerEtAttendre(etat: EtatDeLaVille): Evenement[] {
  const ev = avancer(etat, 'servir');
  return attendre(etat, 40, ev);
}

describe('les corbeaux', () => {
  it('un corbeau perché ne plonge que si Peter est à deux cases au plus', () => {
    const [premier] = PERCHOIRS;
    for (let d = 0; d <= 4; d++) {
      const e = ennemisDeDepart();
      e.corbeaux = [e.corbeaux[0]];
      const peter = { x: premier.x - d, y: premier.y };
      const hasard = { graine: 1 };
      const ev: string[] = [];
      for (let i = 0; i < 300; i++) ev.push(...avancerLesEnnemis(e, peter, hasard).evenements);
      expect(ev.includes('croasse'), `à ${d} cases`).toBe(d <= CORBEAU.portee);
    }
  });

  it('un plongeon finit par un coup de bec d’un point ; Peter qui file l’évite', () => {
    const reste = etatEn(10, 4, 'est');
    const ev = attendre(reste, CORBEAU.plongee + 5);
    expect(ev).toContain('croasse');
    expect(ev).toContain('bec');
    expect(reste.vie).toBe(VIE_MAX - CORBEAU.bec);
    expect(reste.journal.at(-1)).toBe(TEXTES_DU_COMBAT.bec);

    const file = etatEn(10, 4, 'ouest');
    avancer(file, null); // il plonge
    jouer(file, 'avancer');
    jouer(file, 'avancer'); // deux cases plus loin
    attendre(file, CORBEAU.plongee);
    expect(file.vie).toBe(VIE_MAX);
  });

  it('le dernier corbeau chassé en plein vol : le calme revient (la musique de la nuit aussi)', () => {
    const etat = etatEn(10, 4, 'est');
    etat.ennemis.corbeaux = [etat.ennemis.corbeaux[0]];
    const c = etat.ennemis.corbeaux[0];
    c.etat = 'remonte';
    c.ecoule = 5;
    c.touches = CORBEAU.boules - 1;
    expect(enDanger(etat.ennemis)).toBe(true);
    // Une boule qui arrive pile sur lui à ce pas.
    const p = positionDuCorbeau(c);
    etat.boule = { x: p.x, y: p.y, dx: 0, dy: 0, parcouru: 0, eclat: 0 };
    const ev = avancerLeCombat(etat);
    expect(c.etat).toBe('parti');
    expect(ev).toContain('calme');
  });

  it('deux boules de neige le font partir pour de bon', () => {
    const etat = avecDesBoules(etatEn(10, 4, 'est'), 2);
    const premier = etat.ennemis.corbeaux[0];
    expect(lancerEtAttendre(etat)).toContain('touche');
    expect(premier.touches).toBe(1);
    expect(premier.etat).not.toBe('parti');
    attendre(etat, 150); // il revient à son perchoir
    expect(lancerEtAttendre(etat)).toContain('ailes');
    expect(premier.etat).toBe('parti');
    // Il ne revient jamais, et ne plonge plus.
    const ev = attendre(etat, 1000);
    expect(premier.etat).toBe('parti');
    expect(ev).not.toContain('croasse');
  });

  it('les trois corbeaux partis, le nid se fouille et rend la pièce', () => {
    const etat = avecDesBoules(etatEn(11, 4, 'est'), 6);
    // Le premier, au bout de la rue, puis les deux autres, en remontant vers le nid.
    for (let k = 0; k < 2; k++) {
      lancerEtAttendre(etat);
      attendre(etat, 100);
    }
    expect(etat.ennemis.corbeaux[0].etat).toBe('parti');
    etat.x = 13;
    etat.y = 4;
    etat.direction = 'nord';
    for (let k = 0; k < 6 && etat.ennemis.corbeaux.some((c) => c.etat !== 'parti'); k++) {
      lancerEtAttendre(etat);
      attendre(etat, 100);
    }
    expect(etat.ennemis.corbeaux.map((c) => c.etat)).toEqual(['parti', 'parti', 'parti']);
    expect(etat.journal).toContain(TEXTES_DU_COMBAT.dernierCorbeau);
    expect(etat.drapeaux.nidGarde).toBe(false);
    jouer(etat, 'avancer');
    jouer(etat, 'avancer');
    expect([etat.x, etat.y]).toEqual([13, 2]);
    expect(jouer(etat, 'agir')).toContain('prendre');
    expect(possede(etat.inventaire, 'piece')).toBe(1);
  });

  it('tant qu’un corbeau reste, le nid ne se fouille pas', () => {
    const etat = etatEn(13, 2, 'nord');
    etat.ennemis.corbeaux[0].etat = 'parti';
    etat.ennemis.corbeaux[1].etat = 'parti';
    expect(avancer(etat, 'agir')).toContain('refus');
    expect(possede(etat.inventaire, 'piece')).toBe(0);
  });
});

describe('le chien', () => {
  it('ne sort jamais de la ruelle : il n’a pas d’autre case que la sienne, au fond de la ruelle', () => {
    expect(lieuEn(CASE_DU_CHIEN.x, CASE_DU_CHIEN.y)).toBe('chien');
    const chien = ennemisDeDepart().chien;
    expect(Object.keys(chien).sort()).toEqual(['avantMorsure', 'ecoule', 'etat']);
    // Les cases d'où il mord : seulement la ruelle et la cour, ses voisines.
    for (const d of DIRECTIONS) {
      const voisine = { x: CASE_DU_CHIEN.x + PAS_DE[d].dx, y: CASE_DU_CHIEN.y + PAS_DE[d].dy };
      const lieu = lieuEn(voisine.x, voisine.y);
      if (lieu) expect(['ruelle', 'cour']).toContain(lieu);
    }
  });

  it('il mord à une case, pas à deux', () => {
    const loin = etatEn(CASE_DU_CHIEN.x + 2, CASE_DU_CHIEN.y, 'ouest');
    const ev = attendre(loin, 500);
    expect(ev).toContain('grogne');
    expect(ev).not.toContain('morsure');
    expect(loin.vie).toBe(VIE_MAX);

    const pres = etatEn(CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y, 'ouest');
    const ev2 = attendre(pres, CHIEN.premiere + 5);
    expect(ev2).toContain('morsure');
    expect(pres.vie).toBe(VIE_MAX - CHIEN.morsure);
    // Puis une morsure toutes les 1,2 seconde.
    const ev3 = attendre(pres, CHIEN.intervalle);
    expect(ev3.filter((e) => e === 'morsure')).toHaveLength(1);
  });

  it('une boule de neige le fait reculer un instant, sans plus', () => {
    const etat = avecDesBoules(etatEn(CASE_DU_CHIEN.x + 2, CASE_DU_CHIEN.y, 'ouest'), 1);
    attendre(etat, 5);
    expect(etat.ennemis.chien.etat).toBe('grogne');
    const ev = avancer(etat, 'servir');
    ev.push(...attendre(etat, 12));
    expect(ev).toContain('recule');
    expect(etat.ennemis.chien.etat).toBe('recule');
    attendre(etat, CHIEN.recul);
    expect(etat.ennemis.chien.etat).toBe('grogne');
  });

  it('sans saucisse, sa case ne se franchit pas ; avec, il se couche et ne mord plus', () => {
    const etat = etatEn(CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y, 'ouest');
    expect(franchissable(etat, CASE_DU_CHIEN.x, CASE_DU_CHIEN.y)).toBe(false);
    expect(jouer(etat, 'avancer')).toContain('choc');
    jouer(etat, 'agir');
    expect(etat.journal).toContain(TEXTES_DU_COMBAT.chienGronde);
    expect(etat.ennemis.chien.etat).not.toBe('calme');

    const calme = etatEn(CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y, 'ouest');
    ajouter(calme.inventaire, 'saucisse', REGLES);
    expect(jouer(calme, 'agir')).toContain('chien-calme');
    expect(possede(calme.inventaire, 'saucisse')).toBe(0);
    expect(calme.ennemis.chien.etat).toBe('calme');
    expect(attendre(calme, 600)).not.toContain('morsure');
    expect(calme.vie).toBe(VIE_MAX);
    // Le passage est libre : on traverse sa case, jusqu'à la cour.
    expect(jouer(calme, 'avancer')).toContain('pas-dans-la-neige');
    expect(jouer(calme, 'avancer')).toContain('pas-dans-la-neige');
    expect(lieuEn(calme.x, calme.y)).toBe('cour');
  });

  it('la saucisse en main se donne aussi (« se servir »)', () => {
    const etat = etatEn(CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y, 'ouest');
    ajouter(etat.inventaire, 'saucisse', REGLES);
    jouer(etat, 'choix-2');
    expect(jouer(etat, 'servir')).toContain('chien-calme');
  });
});

/** La partie qui va au chien sans rien : depuis l'entrée de la ruelle, trois pas, et l'on reste là. */
const AU_CHIEN_SANS_RIEN: Action[] = ['avancer', 'avancer', 'tourner-droite', 'avancer'];

describe('la vie et la défaite', () => {
  it('aller au chien sans rien, sans reculer, mène à la défaite en moins de dix secondes', () => {
    const etat = etatEn(9, 7, 'sud');
    ajouter(etat.inventaire, 'cle', REGLES);
    const inventaire = structuredClone(etat.inventaire);
    let pas = 0;
    for (const a of AU_CHIEN_SANS_RIEN) {
      jouer(etat, a);
      pas += DUREE_DU_PAS + 1;
    }
    expect([etat.x, etat.y]).toEqual([CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y]);
    while (etat.mode !== 'defaite' && pas < 10 * 50) {
      attendre(etat, 1);
      pas++;
    }
    expect(etat.mode).toBe('defaite');
    expect(pas).toBeLessThan(10 * 50);
    expect(etat.vie).toBe(0);

    expect(etat.defaites).toBe(1);

    // Pendant la défaite, la ville attend : l'écran « Guru Meditation » est devant (tests/guru.test.ts).
    // Quand le joueur le quitte, Peter reprend sur la place.
    expect(avancer(etat, 'agir')).toEqual([]);
    expect(etat.mode).toBe('defaite');
    const ev = reprendre(etat);
    expect(ev).toContain('reprise');
    expect(etat.mode).toBe('marche');
    expect([etat.x, etat.y, etat.direction]).toEqual([REPRISE.x, REPRISE.y, REPRISE.direction]);
    expect(lieuEn(etat.x, etat.y)).toBe('place');
    expect(etat.vie).toBe(VIE_MAX);
    expect(etat.inventaire).toEqual(inventaire);
    expect(etat.ennemis.chien.etat).toBe('dort');
  });

  it('pendant la défaite, rien ne bouge, même sans appui ; chaque défaite se compte', () => {
    const etat = etatEn(9, 7, 'sud');
    recevoir(etat, VIE_MAX);
    expect(etat.mode).toBe('defaite');
    const avant = structuredClone(etat.ennemis);
    attendre(etat, 50 * 60);
    expect(etat.mode).toBe('defaite');
    expect(etat.ennemis).toEqual(avant);
    reprendre(etat);
    recevoir(etat, VIE_MAX);
    expect(etat.defaites).toBe(2);
  });

  it('la vie ne passe jamais sous zéro ni au-dessus de douze', () => {
    const etat = etatDeDepart();
    recevoir(etat, 3);
    expect(etat.vie).toBe(9);
    recevoir(etat, -50);
    expect(etat.vie).toBe(9);
    recevoir(etat, 100);
    expect(etat.vie).toBe(0);
  });

  it('la même graine et les mêmes actions donnent le même combat, coup pour coup', () => {
    const partie = (graine: number) => {
      const etat = avecDesBoules({ ...etatDeDepart(graine), x: 11, y: 4, direction: 'est' }, 6);
      /** Chaque événement, avec le pas fixe où il arrive. */
      const ev: string[] = [];
      const suite: (Action | null)[] = ['servir', ...Array(60).fill(null), 'tourner-gauche', ...Array(200).fill(null), 'servir', ...Array(40).fill(null), 'tourner-droite', 'servir', ...Array(300).fill(null)];
      suite.forEach((a, i) => ev.push(...avancer(etat, a).map((e) => `${i}:${e}`)));
      return { etat, ev };
    };
    const a = partie(7);
    const b = partie(7);
    expect(a.ev).toEqual(b.ev);
    expect(a.etat).toEqual(b.etat);
    expect(a.ev.some((e) => e.endsWith(':bec'))).toBe(true);
    // Une autre graine change le repos des corbeaux, donc le combat.
    expect(partie(8).ev).not.toEqual(a.ev);
  });

  it('pendant un dialogue, les ennemis attendent', () => {
    const etat = etatEn(10, 4, 'est');
    attendre(etat, 5); // le corbeau plonge
    const corbeau = structuredClone(etat.ennemis.corbeaux[0]);
    expect(corbeau.etat).toBe('plonge');
    etat.mode = 'dialogue';
    etat.dialogue = { habitant: 'veilleur', noeud: 'accueil', ecoule: 0, choix: 0 };
    attendre(etat, 500);
    expect(etat.ennemis.corbeaux[0]).toEqual(corbeau);
    expect(etat.vie).toBe(VIE_MAX);
  });
});

/** Vérifie une image d'écran : 320 × 256, sans pixel vide, 256 couleurs au plus par ligne, toutes des teintes AGA. */
function verifierImage(sortie: Uint8Array): void {
  expect(sortie.length).toBe(W * H * 4);
  for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) throw new Error(`Pixel vide en ${(i - 3) / 4}.`);
  expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
}

describe('l’image des ennemis', () => {
  const image = (etat: EtatDeLaVille) => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(etat, 0, sortie);
    return sortie;
  };

  it('les textes du combat tiennent en 53 lettres, avec la police du jeu', () => {
    for (const t of Object.values(TEXTES_DU_COMBAT)) {
      expect(t.length, t).toBeLessThanOrEqual(53);
      for (const ch of auFormat(t)) expect(ch === ' ' || glyphPixels(ch).length > 0, `« ${ch} » dans « ${t} »`).toBe(true);
    }
  });

  it('chaque pose a des pixels, avec les couleurs de la palette de la marche', () => {
    for (const p of POSES) {
      const pleins = [...rendu.lutins[p].registres].filter((r) => r !== TRANSPARENT);
      expect(pleins.length, p).toBeGreaterThan(10);
      for (const r of pleins) expect(r).toBeLessThan(palette.length);
    }
  });

  it('le corbeau qui plonge, le chien qui grogne, le chien couché, l’éclair, la défaite : 256 couleurs au plus par ligne', () => {
    const plonge = etatEn(10, 4, 'est');
    attendre(plonge, 15);
    expect(plonge.ennemis.corbeaux[0].etat).toBe('plonge');
    const grogne = etatEn(9, 9, 'ouest');
    attendre(grogne, 3);
    expect(grogne.ennemis.chien.etat).toBe('grogne');
    const couche = etatEn(9, 9, 'ouest');
    couche.ennemis.chien.etat = 'calme';
    const touche = etatEn(10, 4, 'est');
    attendre(touche, CORBEAU.plongee + 1);
    expect(touche.eclair).toBeGreaterThan(0);
    const defaite = etatEn(9, 9, 'ouest');
    recevoir(defaite, VIE_MAX);
    for (const e of [plonge, grogne, couche, touche, defaite]) verifierImage(image(e));
    // Ils se voient : l'image change avec eux.
    expect(image(grogne)).not.toEqual(image(couche));
    const sansCorbeau = structuredClone(plonge);
    sansCorbeau.ennemis.corbeaux[0].etat = 'parti';
    expect(image(plonge)).not.toEqual(image(sansCorbeau));
  });

  it('la boule de neige se voit en vol', () => {
    const etat = avecDesBoules(etatEn(3, 4, 'est'), 1);
    const avant = structuredClone(etat);
    avancer(etat, 'servir');
    avancer(avant, null);
    avant.inventaire = structuredClone(etat.inventaire);
    expect(etat.boule).not.toBeNull();
    expect(image(etat)).not.toEqual(image(avant));
  });
});

