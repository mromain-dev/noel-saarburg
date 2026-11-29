import { describe, expect, it } from 'vitest';
import { generateur } from '../src/core/hasard';
import { generateur as generateurDeLaNeige } from '../src/ouverture/neige';
import { G } from '../src/gfx/glyphs';
import {
  CASE_DU_CHIEN,
  DEPART,
  ENTREE_DE_LA_RUELLE,
  GRILLE,
  GRILLE_DES_LIEUX,
  HAUTEUR,
  LARGEUR,
  PAS_DE,
  SIGNES,
  SIGNES_DES_LIEUX,
  caseEn,
  casesDuLieu,
  franchissable,
  lieuEn,
  type Lieu,
  type Point,
} from '../src/ville/carte';
import { etatDeDepart, VIE_MAX, type Drapeaux } from '../src/ville/etat';

const cle = (x: number, y: number): string => `${x},${y}`;

/** Les cases atteintes depuis `depart`, case par case, sans passer par `interdites`. */
function atteintes(drapeaux: Drapeaux, depart: Point, interdites: Point[] = []): Set<string> {
  const etat = { drapeaux };
  const bloquees = new Set(interdites.map((p) => cle(p.x, p.y)));
  const vues = new Set<string>([cle(depart.x, depart.y)]);
  const file: Point[] = [depart];
  while (file.length) {
    const p = file.shift()!;
    for (const { dx, dy } of Object.values(PAS_DE)) {
      const x = p.x + dx;
      const y = p.y + dy;
      const k = cle(x, y);
      if (vues.has(k) || bloquees.has(k) || !franchissable(etat, x, y)) continue;
      vues.add(k);
      file.push({ x, y });
    }
  }
  return vues;
}

const atteint = (vues: Set<string>, lieu: Lieu): boolean => casesDuLieu(lieu).some((p) => vues.has(cle(p.x, p.y)));

describe('la carte de la ville', () => {
  it('fait 16 × 12 cases au plus, lignes de même longueur, aucun signe inconnu', () => {
    expect(LARGEUR).toBeLessThanOrEqual(16);
    expect(HAUTEUR).toBeLessThanOrEqual(12);
    for (const ligne of GRILLE) {
      expect(ligne.length).toBe(LARGEUR);
      for (const signe of ligne) expect(SIGNES[signe], `signe « ${signe} »`).toBeDefined();
    }
    expect(GRILLE_DES_LIEUX.length).toBe(HAUTEUR);
    for (const ligne of GRILLE_DES_LIEUX) {
      expect(ligne.length).toBe(LARGEUR);
      for (const signe of ligne) expect(signe === ' ' || SIGNES_DES_LIEUX[signe] !== undefined, `lieu « ${signe} »`).toBe(true);
    }
  });

  it('est fermée : aucune case où l’on marche ne touche le bord', () => {
    const toutOuvert = { drapeaux: { porteDeLaCourOuverte: true } };
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        const bord = x === 0 || y === 0 || x === LARGEUR - 1 || y === HAUTEUR - 1;
        if (bord) {
          expect(caseEn(x, y) === 'rue', `rue au bord en ${x},${y}`).toBe(false);
          expect(franchissable(toutOuvert, x, y), `passage au bord en ${x},${y}`).toBe(false);
        }
      }
    }
    // Hors de la carte, c'est un mur.
    expect(caseEn(-1, 4)).toBe('facade');
    expect(franchissable(toutOuvert, LARGEUR, 4)).toBe(false);
  });

  it('donne un lieu à chaque case où l’on va ou devant laquelle on agit, et à aucune façade', () => {
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        const type = caseEn(x, y);
        const sansLieu = type === 'facade' || type === 'eau';
        expect(lieuEn(x, y) === null, `${type} en ${x},${y}`).toBe(sansLieu);
      }
    }
  });

  it('place le départ, la ruelle et le chien où il faut', () => {
    expect(lieuEn(DEPART.x, DEPART.y)).toBe('quai');
    expect(caseEn(DEPART.x, DEPART.y)).toBe('rue');
    // Le quai longe la Sarre.
    expect(casesDuLieu('quai').some((p) => caseEn(p.x, p.y + 1) === 'eau')).toBe(true);
    expect(lieuEn(ENTREE_DE_LA_RUELLE.x, ENTREE_DE_LA_RUELLE.y)).toBe('ruelle');
    expect(lieuEn(ENTREE_DE_LA_RUELLE.x, ENTREE_DE_LA_RUELLE.y - 1)).toBe('place');
    expect(lieuEn(CASE_DU_CHIEN.x, CASE_DU_CHIEN.y)).toBe('chien');
    expect(casesDuLieu('chien')).toEqual([CASE_DU_CHIEN]);
    // La grande maison a sa porte condamnée sur le pont, la cascade à côté, et la pièce derrière.
    expect(casesDuLieu('grande-maison').map((p) => caseEn(p.x, p.y))).toEqual(['porte-condamnee']);
    expect(casesDuLieu('piece').map((p) => caseEn(p.x, p.y))).toEqual(['piece']);
    const [piece] = casesDuLieu('piece');
    expect(Object.values(PAS_DE).some(({ dx, dy }) => caseEn(piece.x + dx, piece.y + dy) === 'eau')).toBe(true);
  });

  it('compte les tas de neige et le nid', () => {
    const compte = (t: string): number => GRILLE.join('').split('').filter((s) => SIGNES[s] === t).length;
    expect(compte('tas-de-neige')).toBeGreaterThanOrEqual(2);
    expect(compte('nid')).toBe(1);
    expect(compte('porte')).toBe(1);
    expect(compte('porte-condamnee')).toBe(1);
  });
});

describe('les chemins de la ville', () => {
  it('mènent du départ à la place, au pont, à la rue haute, à la fonderie et à l’entrée de la ruelle', () => {
    const vues = atteintes({}, DEPART);
    for (const lieu of ['place', 'pont', 'rue-haute', 'fonderie'] as const) expect(atteint(vues, lieu), lieu).toBe(true);
    expect(vues.has(cle(ENTREE_DE_LA_RUELLE.x, ENTREE_DE_LA_RUELLE.y))).toBe(true);
    // La cour est derrière le chien : on ne l'atteint qu'une fois le chien calmé (étape 5). La pièce, derrière la porte fermée.
    expect(atteint(vues, 'cour')).toBe(false);
    expect(atteint(atteintes({ chienCalme: true }, DEPART), 'cour')).toBe(true);
    expect(atteint(atteintes({ chienCalme: true }, DEPART), 'piece')).toBe(false);
  });

  it('ne laissent atteindre la cour que par la case du chien', () => {
    expect(atteint(atteintes({ porteDeLaCourOuverte: true, chienCalme: true }, DEPART, [CASE_DU_CHIEN]), 'cour')).toBe(false);
    expect(atteint(atteintes({ porteDeLaCourOuverte: true, chienCalme: true }, DEPART, [CASE_DU_CHIEN]), 'piece')).toBe(false);
  });

  it('ne laissent atteindre la pièce que par la porte de la cour', () => {
    expect(atteint(atteintes({}, DEPART), 'piece')).toBe(false);
    expect(atteint(atteintes({ porteDeLaCourOuverte: true }, DEPART), 'piece')).toBe(false); // le chien garde la cour
    expect(atteint(atteintes({ porteDeLaCourOuverte: true, chienCalme: true }, DEPART), 'piece')).toBe(true);
    const portes = casesDuLieu('cour').filter((p) => caseEn(p.x, p.y) === 'porte');
    expect(portes).toHaveLength(1);
    expect(atteint(atteintes({ porteDeLaCourOuverte: true, chienCalme: true }, DEPART, portes), 'piece')).toBe(false);
  });

  it('ne passent ni par l’eau, ni par la porte condamnée, ni par un tas de neige ou le nid', () => {
    const etat = { drapeaux: { porteDeLaCourOuverte: true } };
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        const type = caseEn(x, y);
        if (['eau', 'porte-condamnee', 'tas-de-neige', 'nid', 'facade'].includes(type)) expect(franchissable(etat, x, y)).toBe(false);
      }
    }
  });
});

describe('l’état de la partie', () => {
  it('rend deux états de départ égaux et indépendants', () => {
    const a = etatDeDepart();
    const b = etatDeDepart();
    expect(a).toEqual(b);
    a.journal.push('autre chose');
    a.drapeaux.porteDeLaCourOuverte = true;
    expect(b).toEqual(etatDeDepart());
  });

  it('commence sur le quai, vie pleine, en marche', () => {
    const e = etatDeDepart();
    expect({ x: e.x, y: e.y, direction: e.direction }).toEqual({ ...DEPART });
    expect(e.vie).toBe(VIE_MAX);
    expect(e.mode).toBe('marche');
    expect(e.pas).toBe(0);
    expect(franchissable(e, e.x, e.y)).toBe(true);
  });

  it('écrit un journal que la police sait afficher, en lignes de 53 lettres au plus, sans prénom', () => {
    for (const ligne of etatDeDepart().journal) {
      expect(ligne.length).toBeLessThanOrEqual(53);
      for (const lettre of ligne.toUpperCase()) expect(lettre === ' ' || G[lettre] !== undefined, `« ${lettre} »`).toBe(true);
      expect(ligne).not.toMatch(/Pierre/i);
    }
  });
});

describe('le hasard à graine', () => {
  it('rend la même suite pour la même graine, une autre pour une autre graine', () => {
    const tirer = (g: number): number[] => {
      const h = generateur(g);
      return Array.from({ length: 20 }, h);
    };
    expect(tirer(etatDeDepart().graine)).toEqual(tirer(etatDeDepart().graine));
    expect(tirer(1)).not.toEqual(tirer(2));
    for (const v of tirer(42)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('est le même que celui de la neige de l’ouverture', () => {
    expect(generateurDeLaNeige).toBe(generateur);
    // La neige d'avant le déplacement : les trois premiers tirages de la graine 1225, relevés une fois pour toutes.
    const h = generateur(1225);
    expect([h(), h(), h()].map((v) => Math.round(v * 1e6))).toEqual(SUITE_1225);
  });
});

const SUITE_1225 = [77113, 8081, 204950];
