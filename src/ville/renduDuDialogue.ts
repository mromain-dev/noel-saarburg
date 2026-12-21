/**
 * L'écran de dialogue, sans Phaser : en haut, le gros plan de l'habitant (320 × 160, avec sa palette à lui), qui cligne des yeux ;
 * en bas, sa réplique qui s'écrit lettre à lettre, puis les réponses de Peter et le curseur.
 *
 * Le clignement : une seconde image des yeux, paupières baissées (`paupieres`, habitants.ts, tirée du gros plan yeux fermés),
 * posée par-dessus quelques pas fixes.
 * Le feu et l'eau du décor bougent par cycle de couleurs (`cyclesDuGrosPlan`, cyclesDesGrosPlans.ts).
 * Le bas de l'écran prend les couleurs de l'interface de la ville (palette de la marche).
 */

import { H, PAS, W } from '../config';
import { couper } from '../bouteille/lettre';
import type { Rgb } from '../gfx/copper';
import { type Travail, dUnTrait } from '../core/preparation';
import { EcranAnime, type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { rgb } from '../gfx/palette';
import { reponsesVisibles } from '../jeu/dialogue';
import { lettresEcrites } from './agir';
import { cyclesDuGrosPlan } from './cyclesDesGrosPlans';
import type { EtatDeLaVille } from './etat';
import { registreProche } from './facades';
import { DIALOGUES, HABITANTS, type Habitant, NOMS, YEUX, grosPlanDessine, mondeDeLaVille, paupieres, yeuxFermes } from './habitants';
import { GROS_PLAN, LETTRES_PAR_LIGNE, REPLIQUE, REPONSES } from './interface';
import { auFormat } from './rendu';

const TEINTES = { fond: '#0c0818', panneau: '#221a3c', clair: '#6a5aa6', sombre: '#06040c', texte: '#eeeeff', pale: '#8a86b6', or: '#ffcc44' } as const;

interface Portrait {
  /** Le gros plan et ses cycles de couleurs (le feu, l'eau). */
  ecran: EcranAnime;
  teintes: readonly Rgb[];
  fermes: ImageIndexee;
}

/**
 * La réplique coupée en lignes de 53 lettres, comme elle s'écrit.
 * Un « ? », un « ! » ou un « : » reste attaché au mot d'avant : jamais seul en début de ligne.
 */
export function lignesDeLaReplique(replique: string): string[] {
  return couper(replique.replace(/ ([?!:])/g, '\u00a0$1'), LETTRES_PAR_LIGNE).map((l) => l.replace(/\u00a0/g, ' '));
}

export class RenduDuDialogue {
  private readonly portraits = {} as Record<Habitant, Portrait>;
  private readonly c: Record<keyof typeof TEINTES, Rgb>;
  /** Les gros plans dessinés par code, faute d'image. */
  readonly remplaces: Habitant[] = [];

  /** Les gros plans dont les paupières sont faites par code, faute d'image des yeux fermés. */
  readonly paupieresRemplacees: Habitant[] = [];

  /**
   * `grosPlans` : les gros plans lus (assets/ville/gros-plan-*.png), chacun indexé sur sa palette ;
   * `yeuxFermes` : les mêmes, yeux fermés (assets/ville/yeux-fermes-*.png), sur la même palette.
   * Ce qui manque est dessiné par code. `palette` : celle de la marche, pour le bas de l'écran.
   * `toutDeSuite` : faux pour `parMorceaux` seulement, qui peint les portraits lui-même.
   */
  constructor(grosPlans: Partial<Record<Habitant, ImageIndexee>>, palette: readonly string[], yeuxFermes: Partial<Record<Habitant, ImageIndexee>> = {}, toutDeSuite = true) {
    this.c = Object.fromEntries(Object.entries(TEINTES).map(([k, hex]) => [k, rgb(palette[registreProche(palette, hex)])])) as unknown as Record<keyof typeof TEINTES, Rgb>;
    if (toutDeSuite) dUnTrait(this.peindreLesPortraits(grosPlans, palette, yeuxFermes));
  }

  /** L'écran de dialogue, fait par morceaux (un habitant à la fois) : la ville se prépare pendant la notice (src/core/preparation.ts). */
  static *parMorceaux(grosPlans: Partial<Record<Habitant, ImageIndexee>>, palette: readonly string[], yeuxFermes: Partial<Record<Habitant, ImageIndexee>> = {}): Travail<RenduDuDialogue> {
    const rendu = new RenduDuDialogue(grosPlans, palette, yeuxFermes, false);
    yield* rendu.peindreLesPortraits(grosPlans, palette, yeuxFermes);
    return rendu;
  }

  private *peindreLesPortraits(grosPlans: Partial<Record<Habitant, ImageIndexee>>, palette: readonly string[], yeuxFermes: Partial<Record<Habitant, ImageIndexee>>): Travail<void> {
    for (const h of HABITANTS) {
      let image = grosPlans[h];
      if (!image) {
        image = grosPlanDessine(h, palette);
        this.remplaces.push(h);
      }
      const fermes = grosPlans[h] ? yeuxFermes[h] : undefined;
      if (!fermes) this.paupieresRemplacees.push(h);
      yield;
      // Les zones du feu et de l'eau sont relevées sur les images : un gros plan dessiné par code ne bouge pas.
      const cycles = grosPlans[h] ? cyclesDuGrosPlan(h, image) : [];
      yield;
      const ecran = new EcranAnime(image, cycles);
      yield;
      this.portraits[h] = { ecran, teintes: ecran.teintesDeBase, fermes: paupieres(image, YEUX[h], fermes) };
    }
  }

  /** Décalage horizontal pour centrer le dialogue 320px dans `W`. */
  readonly decalageX = Math.floor((W - 320) / 2);

  /** Dessine l'écran de dialogue dans `sortie` (RGBA, `W` × `H`). */
  dessiner(etat: EtatDeLaVille, sortie: Uint8ClampedArray | Uint8Array): void {
    const ox = this.decalageX;
    const poserEcran = (x: number, y: number, c: Rgb) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
    const poser = (x: number, y: number, c: Rgb) => poserEcran(ox + x, y, c);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poserEcran(x, y, this.c.panneau);
    const d = etat.dialogue;
    if (!d) return;

    // Le gros plan, son feu et son eau qui bougent, et les paupières baissées quand il cligne.
    const p = this.portraits[d.habitant];
    const fermes = yeuxFermes(d.habitant, etat.pas);
    const t = etat.pas * PAS;
    const iw = p.ecran.image.largeur;
    const imgOx = Math.floor((W - iw) / 2);
    for (let y = 0; y < p.ecran.image.hauteur; y++) {
      for (let x = 0; x < iw; x++) {
        const i = y * p.fermes.largeur + x;
        const r = fermes && p.fermes.registres[i] !== TRANSPARENT ? p.fermes.registres[i] : p.ecran.registre(x, y, t);
        if (r !== TRANSPARENT) poserEcran(imgOx + x, GROS_PLAN.y + y, p.teintes[r]);
      }
    }
    // Son nom, dans un cartouche en haut à gauche.
    const nom = auFormat(NOMS[d.habitant]);
    const cartouche = { x: 4, y: 4, largeur: nom.length * 6 + 6, hauteur: 13 };
    for (let y = cartouche.y; y < cartouche.y + cartouche.hauteur; y++) for (let x = cartouche.x; x < cartouche.x + cartouche.largeur; x++) poser(x, y, this.c.sombre);
    this.texte(poser, nom, cartouche.x + 3, cartouche.y + 1, this.c.or);

    // Le bord entre le gros plan et le bas.
    for (let x = 0; x < W; x++) {
      poserEcran(x, GROS_PLAN.hauteur, this.c.clair);
      poserEcran(x, GROS_PLAN.hauteur + 1, this.c.sombre);
    }

    // La réplique, lettre à lettre.
    const dialogue = DIALOGUES[d.habitant];
    const replique = dialogue.noeuds[d.noeud].replique;
    let reste = lettresEcrites(d, replique);
    lignesDeLaReplique(replique).forEach((ligne, k) => {
      if (reste <= 0) return;
      this.texte(poser, ligne.slice(0, reste), REPLIQUE.x, REPLIQUE.y + k * 12, this.c.texte);
      reste -= ligne.length + 1;
    });
    if (lettresEcrites(d, replique) < replique.length) return;

    // Les réponses : la choisie en or, avec le curseur qui clignote.
    for (let x = 0; x < W; x++) poserEcran(x, REPONSES[0].y - 3, this.c.clair);
    reponsesVisibles(dialogue, d.noeud, mondeDeLaVille(etat)).forEach((r, k) => {
      const choisie = k === d.choix;
      const y = REPONSES[k].y;
      if (choisie && Math.floor(etat.pas / 12) % 2 === 0) this.texte(poser, '>', REPONSES[k].x, y, this.c.or);
      this.texte(poser, `${k + 1}. ${r.texte}`, REPONSES[k].x + 6, y, choisie ? this.c.or : this.c.pale);
    });
  }

  private texte(poser: (x: number, y: number, c: Rgb) => void, texte: string, x: number, y: number, c: Rgb): void {
    [...auFormat(texte)].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch)) poser(x + i * 6 + gx, y + gy, c);
    });
  }
}
