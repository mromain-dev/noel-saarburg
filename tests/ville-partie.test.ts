import { describe, expect, it } from 'vitest';
import type { Action } from '../src/input/actions';
import { reponsesVisibles } from '../src/jeu/dialogue';
import { possede } from '../src/jeu/inventaire';
import { CASE_DU_CHIEN, DIRECTIONS, type Direction, PAS_DE, type Point, franchissable } from '../src/ville/carte';
import { DUREE_DU_PAS, avancer, tourner } from '../src/ville/deplacement';
import { type EtatDeLaVille, VIE_MAX, etatDeDepart } from '../src/ville/etat';
import { DIALOGUES, type Habitant, mondeDeLaVille } from '../src/ville/habitants';
import { FIN } from '../src/ville/piece';

/**
 * Un joueur qui joue la ville d'un bout à l'autre, et note chaque action, pas fixe par pas fixe.
 * Il trouve son chemin case par case ; il parle aux habitants en choisissant ses réponses par leur texte.
 */
class Joueur {
  readonly etat = etatDeDepart();
  /** L'action de chaque pas fixe (null : rien). */
  readonly actions: (Action | null)[] = [];
  /** Le plus petit nombre de points de vie vu, et les défaites. */
  vieMin = VIE_MAX;
  defaites = 0;

  pas(action: Action | null): void {
    this.actions.push(action);
    const avant = this.etat.mode;
    avancer(this.etat, action);
    if (this.etat.mode === 'defaite' && avant !== 'defaite') this.defaites++;
    this.vieMin = Math.min(this.vieMin, this.etat.vie);
  }

  attendre(n: number): void {
    for (let i = 0; i < n; i++) this.pas(null);
  }

  /** Une action, puis le temps qu'elle finisse. */
  faire(action: Action): void {
    this.pas(action);
    this.attendre(DUREE_DU_PAS);
  }

  /** Se tourner vers une direction, par des quarts de tour. */
  regarder(direction: Direction): void {
    while (this.etat.direction !== direction) this.faire(tourner(this.etat.direction, 1) === direction ? 'tourner-droite' : 'tourner-gauche');
  }

  /** Aller à la case (x, y) par le plus court chemin, puis regarder vers `direction`. Rend false s'il n'y a pas de chemin. */
  allerA(x: number, y: number, direction: Direction): boolean {
    const chemin = cheminVers(this.etat, { x, y });
    if (!chemin) return false;
    for (const d of chemin) {
      if (this.etat.mode !== 'marche') return false;
      this.regarder(d);
      this.faire('avancer');
    }
    if (this.etat.x !== x || this.etat.y !== y) return false;
    this.regarder(direction);
    return true;
  }

  /** Parler à un habitant (il est devant) : chaque réponse, choisie par son texte. */
  parler(...reponses: string[]): void {
    this.faire('agir');
    for (const texte of reponses) {
      const d = this.etat.dialogue!;
      this.pas('agir'); // finir d'écrire la réplique
      const visibles = reponsesVisibles(DIALOGUES[d.habitant], d.noeud, mondeDeLaVille(this.etat)).map((r) => r.texte);
      const k = visibles.indexOf(texte);
      expect(k, `« ${texte} » parmi ${visibles.join(' / ')}`).toBeGreaterThanOrEqual(0);
      this.pas(`choix-${k + 1}` as Action);
    }
    expect(this.etat.mode, 'le dialogue est fini').toBe('marche');
  }

  /** Prendre en main la case de cet objet. */
  enMain(objet: string): void {
    const k = this.etat.inventaire.cases.findIndex((c) => c?.objet === objet);
    if (k >= 0) this.faire(`choix-${k + 1}` as Action);
  }

  /** Lancer des boules tant qu'il reste des corbeaux à chasser parmi `lesquels`. */
  chasser(lesquels: number[]): void {
    this.enMain('boule-de-neige');
    for (let essai = 0; essai < 12 && lesquels.some((k) => this.etat.ennemis.corbeaux[k].etat !== 'parti'); essai++) {
      this.pas('servir');
      this.attendre(70);
    }
  }
}

/** Le plus court chemin vers une case, en directions, ou null. */
function cheminVers(etat: EtatDeLaVille, but: Point): Direction[] | null {
  const cle = (p: Point) => `${p.x},${p.y}`;
  const venu = new Map<string, { de: string; d: Direction } | null>([[cle(etat), null]]);
  const file: Point[] = [{ x: etat.x, y: etat.y }];
  while (file.length) {
    const p = file.shift()!;
    if (p.x === but.x && p.y === but.y) {
      const chemin: Direction[] = [];
      for (let k = cle(p); venu.get(k); k = venu.get(k)!.de) chemin.unshift(venu.get(k)!.d);
      return chemin;
    }
    for (const d of DIRECTIONS) {
      const q = { x: p.x + PAS_DE[d].dx, y: p.y + PAS_DE[d].dy };
      if (venu.has(cle(q)) || !franchissable(etat, q.x, q.y)) continue;
      venu.set(cle(q), { de: cle(p), d });
      file.push(q);
    }
  }
  return null;
}

/** Les cases d'où l'on parle à chaque habitant. */
const DEVANT: Readonly<Record<Habitant, [number, number, Direction]>> = {
  marchande: [7, 5, 'sud'],
  fondeur: [5, 2, 'nord'],
  veilleur: [6, 4, 'nord'],
};

/**
 * La partie entière, du quai au chat : la lettre montrée, la clé reçue, les corbeaux chassés, la pièce, la saucisse,
 * le chien, la cour, la pièce de l'enfant, le chat. `oublier` saute une étape : la saucisse ou la clé.
 */
function jouerLaPartie(oublier: 'rien' | 'saucisse' | 'cle' = 'rien'): Joueur {
  const j = new Joueur();
  const aller = (h: Habitant) => {
    const [x, y, d] = DEVANT[h];
    expect(j.allerA(x, y, d), `aller chez ${h}`).toBe(true);
  };

  // La marchande : la lettre montrée, la maison aux volets clos.
  aller('marchande');
  j.parler('Montrer la lettre.', 'Elle est à qui ?', 'Merci.', 'Au revoir.');
  expect(j.etat.drapeaux.maisonSituee).toBe(true);

  // Le fondeur : la lettre, la clé.
  if (oublier !== 'cle') {
    aller('fondeur');
    j.parler('Montrer la lettre.', 'Il faut entrer.', 'Merci.');
    expect(possede(j.etat.inventaire, 'cle')).toBe(1);
  }

  // Six boules de neige, au tas de la place.
  expect(j.allerA(11, 4, 'sud')).toBe(true);
  for (let k = 0; k < 6; k++) j.faire('agir');
  expect(possede(j.etat.inventaire, 'boule-de-neige')).toBe(6);

  // Les corbeaux : le premier, au bout de la rue ; les deux autres, en remontant vers le nid.
  j.regarder('est');
  j.chasser([0]);
  if (possede(j.etat.inventaire, 'boule-de-neige') < 4) {
    j.regarder('sud');
    while (possede(j.etat.inventaire, 'boule-de-neige') < 6) j.faire('agir');
  }
  expect(j.allerA(13, 4, 'nord')).toBe(true);
  j.chasser([1, 2]);
  expect(j.etat.ennemis.corbeaux.map((c) => c.etat)).toEqual(['parti', 'parti', 'parti']);

  // Le nid : la pièce.
  expect(j.allerA(13, 2, 'nord')).toBe(true);
  j.faire('agir');
  expect(possede(j.etat.inventaire, 'piece')).toBe(1);

  // La marchande : un chocolat chaud, et la saucisse contre la pièce.
  aller('marchande');
  j.parler('Un chocolat chaud, merci.', 'Merci.', ...(oublier === 'saucisse' ? [] : ['Une saucisse, merci.', 'Voici une pièce.', 'Merci.']), 'Au revoir.');
  expect(j.etat.vie).toBe(VIE_MAX);

  // Le chien : la saucisse, s'il y en a une.
  expect(j.allerA(CASE_DU_CHIEN.x + 1, CASE_DU_CHIEN.y, 'ouest')).toBe(true);
  j.faire('agir');

  // La cour, la porte, la pièce de l'enfant.
  if (!j.allerA(5, 9, 'nord')) {
    // Sans saucisse, le chien barre le passage : on reste devant lui, jusqu'à la défaite.
    j.attendre(500);
    return j;
  }
  j.faire('agir');
  j.faire('avancer');
  if (j.etat.mode !== 'piece') return j;

  // Le chat : le curseur passe la fenêtre et le lit, puis Peter le touche.
  j.faire('tourner-droite');
  j.faire('agir');
  j.faire('tourner-droite');
  j.faire('agir');
  j.attendre(FIN.eclat + FIN.fondu + 5);
  return j;
}

describe('la partie entière', () => {
  const partie = jouerLaPartie();

  it('va du quai au chat et finit en mode « fini », sans défaite', () => {
    expect(partie.etat.mode).toBe('fini');
    expect(partie.defaites).toBe(0);
    expect(partie.vieMin).toBeGreaterThan(0);
    expect(partie.etat.drapeaux).toMatchObject({ maisonSituee: true, cleDonnee: true, nidFouille: true, chienCalme: true, porteDeLaCourOuverte: true });
    // Moins de cinq minutes de jeu, à ce rythme de joueur pressé.
    expect(partie.actions.length).toBeLessThan(5 * 60 * 50);
  });

  it('rejouée, la même suite d’actions donne le même état', () => {
    const etat = etatDeDepart();
    for (const a of partie.actions) avancer(etat, a);
    expect(etat).toEqual(partie.etat);
  });

  it('une partie qui oublie la saucisse ne peut pas finir : le chien garde la cour', () => {
    const sans = jouerLaPartie('saucisse');
    expect(sans.etat.mode).not.toBe('fini');
    expect(sans.etat.piece).toBeNull();
    expect(sans.defaites).toBeGreaterThan(0);
  });

  it('une partie qui oublie la clé ne peut pas finir : la porte reste fermée', () => {
    const sans = jouerLaPartie('cle');
    expect(sans.etat.mode).not.toBe('fini');
    expect(sans.etat.piece).toBeNull();
    expect(sans.etat.drapeaux.porteDeLaCourOuverte).toBeUndefined();
  });
});
