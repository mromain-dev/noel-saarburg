import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { glyphPixels } from '../src/gfx/glyphs';
import { estCouleurAmiga } from '../src/gfx/palette';
import type { PadState } from '../src/input/gamepad';
import { lireLesActions, memoireNeuve } from '../src/input/actions';
import { DIRECTIONS, PAS_DE, type Point, caseEn, casesDuLieu, franchissable } from '../src/ville/carte';
import { type Evenement, avancer } from '../src/ville/deplacement';
import { type Drapeaux, type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { actionDuToucher } from '../src/ville/interface';
import { FIN, IMAGE_DE_LA_PIECE, TEXTES_DE_LA_PIECE, ZONES, entrerDansLaPiece } from '../src/ville/piece';
import { auFormat } from '../src/ville/rendu';
import { BOUGIE, CASCADE, PLACE_DU_CHAT, RenduDeLaPiece, YEUX_DU_CHAT } from '../src/ville/renduDeLaPiece';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const existe = (nom: string) => existsSync(new URL(`../assets/ville/${nom}`, import.meta.url));
const lirePng = (chemin: string, sa: readonly string[]): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, sa);
};
/** La pièce et le chat, s'ils existent (sinon, ils sont dessinés par code). */
const images: { piece?: ImageIndexee; chat?: ImageIndexee; chatYeuxFermes?: ImageIndexee } = {};
if (existe('piece.png')) {
  const sa = (JSON.parse(readFileSync(new URL('../assets/ville/piece.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
  images.piece = lirePng('../assets/ville/piece.png', sa);
  if (existe('chat.png')) images.chat = lirePng('../assets/ville/chat.png', sa);
  if (existe('chat-yeux-fermes.png')) images.chatYeuxFermes = lirePng('../assets/ville/chat-yeux-fermes.png', sa);
}
const rendu = new RenduDeLaPiece(images, palette);

const REPOS: PadState = { x: 0, y: 0, up: false, down: false, left: false, right: false, south: false, east: false, west: false, north: false, l1: false, r1: false, r2: false, start: false, select: false };

/** Peter dans la pièce. */
function dansLaPiece(): EtatDeLaVille {
  const etat = etatDeDepart();
  entrerDansLaPiece(etat);
  return etat;
}

/** Les cases atteintes depuis le départ, avec ces drapeaux. */
function atteintes(drapeaux: Drapeaux): Set<string> {
  const vues = new Set<string>(['1,4']);
  const file: Point[] = [{ x: 1, y: 4 }];
  while (file.length) {
    const p = file.shift()!;
    for (const d of DIRECTIONS) {
      const q = { x: p.x + PAS_DE[d].dx, y: p.y + PAS_DE[d].dy };
      if (vues.has(`${q.x},${q.y}`) || !franchissable({ drapeaux }, q.x, q.y)) continue;
      vues.add(`${q.x},${q.y}`);
      file.push(q);
    }
  }
  return vues;
}

describe('la pièce de l’enfant', () => {
  it('ne s’atteint qu’avec le chien calmé et la porte ouverte (que seule la clé ouvre)', () => {
    const [porte] = casesDuLieu('cour').filter((p) => caseEn(p.x, p.y) === 'porte');
    const cle = `${porte.x},${porte.y}`;
    expect(atteintes({}).has(cle)).toBe(false);
    expect(atteintes({ chienCalme: true }).has(cle)).toBe(false);
    expect(atteintes({ porteDeLaCourOuverte: true }).has(cle)).toBe(false);
    expect(atteintes({ chienCalme: true, porteDeLaCourOuverte: true }).has(cle)).toBe(true);
  });

  it('franchir la porte ouverte fait entrer dans la pièce : la vue fixe, le journal le dit', () => {
    const etat: EtatDeLaVille = { ...etatDeDepart(), x: 5, y: 9, direction: 'nord' };
    etat.drapeaux.porteDeLaCourOuverte = true;
    etat.drapeaux.chienCalme = true;
    etat.ennemis.chien.etat = 'calme';
    const ev = avancer(etat, 'avancer');
    expect(ev).toContain('entre');
    expect(etat.mode).toBe('piece');
    expect(etat.piece).toEqual({ curseur: 0, fin: null });
    expect(etat.journal.at(-1)).toBe(TEXTES_DE_LA_PIECE.entree);
  });

  it('toucher la fenêtre ou le lit écrit une ligne dans le journal ; seul le chat termine le niveau', () => {
    const etat = dansLaPiece();
    expect(avancer(etat, 'choix-1')).toEqual(['regarde']);
    expect(etat.journal.at(-1)).toBe(TEXTES_DE_LA_PIECE.fenetre);
    expect(avancer(etat, 'choix-2')).toEqual(['regarde']);
    expect(etat.journal.at(-1)).toBe(TEXTES_DE_LA_PIECE.lit);
    for (let i = 0; i < 1000; i++) avancer(etat, null);
    expect(etat.mode).toBe('piece');

    expect(avancer(etat, 'choix-3')).toEqual(['chat']);
    expect(etat.journal.at(-1)).toBe(TEXTES_DE_LA_PIECE.chat);
    // Pendant l'éclat et le fondu, plus rien ne se choisit.
    expect(avancer(etat, 'choix-1')).toEqual([]);
    const ev: Evenement[] = [];
    for (let i = 0; i < FIN.eclat + FIN.fondu; i++) ev.push(...avancer(etat, null));
    expect(ev).toEqual(['fini']);
    expect(etat.mode).toBe('fini');
  });

  it('le chat se choisit au doigt, à la souris, au clavier et à la manette', () => {
    const chat = ZONES.find((z) => z.nom === 'chat')!.rect;
    const milieu = { x: chat.x + Math.floor(chat.largeur / 2), y: chat.y + Math.floor(chat.hauteur / 2) };

    // Au doigt et à la souris : le même toucher, sur le chat (posé sur le lit, il passe avant lui).
    for (const _voie of ['doigt', 'souris']) {
      const etat = dansLaPiece();
      const memoire = memoireNeuve();
      const [action] = lireLesActions(memoire, [], null, actionDuToucher('piece', milieu.x, milieu.y));
      expect(avancer(etat, action)).toEqual(['chat']);
    }

    // Au clavier : flèche droite deux fois, puis Espace.
    const clavier = dansLaPiece();
    const memoire = memoireNeuve();
    const touches = (codes: string[]) => lireLesActions(memoire, codes, null, null)[0] ?? null;
    for (const codes of [['ArrowRight'], [], ['ArrowRight'], [], ['Space']]) avancer(clavier, touches(codes));
    expect(clavier.piece?.fin).toBe(0);

    // À la manette : la croix à droite deux fois, puis le bouton du bas.
    const manette = dansLaPiece();
    const memoirePad = memoireNeuve();
    const pad = (p: Partial<PadState>) => lireLesActions(memoirePad, [], { ...REPOS, ...p }, null)[0] ?? null;
    for (const p of [{ x: 1 }, {}, { x: 1 }, {}, { south: true }]) avancer(manette, pad(p));
    expect(manette.piece?.fin).toBe(0);
  });

  it('le curseur tourne sur les trois choses ; un toucher hors d’elles ne fait rien', () => {
    const etat = dansLaPiece();
    avancer(etat, 'tourner-gauche');
    expect(etat.piece?.curseur).toBe(2);
    avancer(etat, 'pas-droite');
    expect(etat.piece?.curseur).toBe(0);
    expect(actionDuToucher('piece', 318, 2)).toBeNull();
    expect(avancer(etat, 'avancer')).toEqual([]);
    expect(etat.mode).toBe('piece');
  });

  it('les textes tiennent en 53 lettres, avec la police du jeu', () => {
    for (const t of Object.values(TEXTES_DE_LA_PIECE)) {
      expect(t.length).toBeLessThanOrEqual(53);
      for (const ch of auFormat(t)) expect(ch === ' ' || glyphPixels(ch).length > 0, `« ${ch} » dans « ${t} »`).toBe(true);
    }
  });

  it('les trois choses sont dans l’image ; le chat est sur le lit', () => {
    for (const z of ZONES) {
      expect(z.rect.x).toBeGreaterThanOrEqual(0);
      expect(z.rect.y).toBeGreaterThanOrEqual(0);
      expect(z.rect.x + z.rect.largeur).toBeLessThanOrEqual(IMAGE_DE_LA_PIECE.largeur);
      expect(z.rect.y + z.rect.hauteur).toBeLessThanOrEqual(IMAGE_DE_LA_PIECE.hauteur);
    }
    const lit = ZONES.find((z) => z.nom === 'lit')!.rect;
    const chat = ZONES.find((z) => z.nom === 'chat')!.rect;
    expect(chat.x + chat.largeur / 2).toBeGreaterThan(lit.x);
    expect(chat.x + chat.largeur / 2).toBeLessThan(lit.x + lit.largeur);
  });
});

/** Vérifie une image d'écran : 320 × 256, sans pixel vide, 256 couleurs au plus par ligne, toutes des teintes AGA. */
function verifierImage(sortie: Uint8Array): void {
  expect(sortie.length).toBe(W * H * 4);
  for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) throw new Error(`Pixel vide en ${(i - 3) / 4}.`);
  expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
}

describe('l’image de la pièce', () => {
  const image = (etat: EtatDeLaVille) => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(etat, sortie);
    return sortie;
  };

  it('garde 256 couleurs au plus par ligne : à l’entrée, curseur sur chaque chose, pendant l’éclat et le fondu', () => {
    const etats: EtatDeLaVille[] = [];
    for (let k = 0; k < ZONES.length; k++) {
      const e = dansLaPiece();
      e.piece!.curseur = k;
      e.pas = 0;
      etats.push(e);
    }
    for (const fin of [0, 30, 80, FIN.eclat + 10, FIN.eclat + FIN.fondu - 1]) {
      const e = dansLaPiece();
      e.piece!.fin = fin;
      etats.push(e);
    }
    for (const e of etats) verifierImage(image(e));
  });

  it('la cascade tombe derrière les barreaux, la bougie vacille ; rien d’autre ne bouge', () => {
    const fenetre = ZONES[0].rect;
    const dans = (r: { x: number; y: number; largeur: number; hauteur: number }, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.largeur && y < r.y + r.hauteur;
    // La cascade est dans la fenêtre.
    expect(dans(fenetre, CASCADE.rect.x, CASCADE.rect.y) && dans(fenetre, CASCADE.rect.x + CASCADE.rect.largeur - 1, CASCADE.rect.y + CASCADE.rect.hauteur - 1)).toBe(true);
    const compte = { cascade: 0, flamme: 0, halo: 0 };
    // Sur deux secondes, pas à pas où le curseur est éteint (il clignote tous les 15 pas).
    const premiere = (() => {
      const e = dansLaPiece();
      e.pas = 16;
      return image(e);
    })();
    for (const pas of [18, 20, 22, 24, 26, 28]) {
      const e = dansLaPiece();
      e.pas = pas;
      const ib = image(e);
      const ox = rendu.decalageX;
      for (let y = 0; y < IMAGE_DE_LA_PIECE.hauteur; y++) {
        for (let x = 0; x < W; x++) {
          const o = (y * W + x) * 4;
          if (premiere[o] === ib[o] && premiere[o + 1] === ib[o + 1] && premiere[o + 2] === ib[o + 2]) continue;
          const ix = x - ox;
          if (dans(CASCADE.rect, ix, y)) compte.cascade++;
          else if (dans(BOUGIE.flamme, ix, y)) compte.flamme++;
          else if (dans(BOUGIE.halo, ix, y)) compte.halo++;
          else throw new Error(`Un pixel bouge hors de la cascade et de la bougie : ${x},${y}.`);
        }
      }
    }
    expect(compte.cascade).toBeGreaterThan(50);
    // La bougie n'est que dans la vraie image (le dessin de secours n'en a pas).
    if (images.piece) {
      expect(compte.flamme).toBeGreaterThan(0);
      expect(compte.halo).toBeGreaterThan(50);
    }
  });

  it('la pièce et le chat sont les images faites pour elles ; le chat ferme les yeux quand Peter le prend', () => {
    expect(rendu.remplaces).toEqual([]);
    expect([rendu.piece.largeur, rendu.piece.hauteur]).toEqual([IMAGE_DE_LA_PIECE.largeur, IMAGE_DE_LA_PIECE.hauteur]);
    expect(rendu.piece.palette.length).toBeLessThanOrEqual(200);
    expect(rendu.chat.palette).toBe(rendu.piece.palette);
    expect(rendu.chat.registres).not.toEqual(rendu.chatContent.registres);
    // Les deux chats ne diffèrent que par les yeux.
    const { largeur } = rendu.chat;
    rendu.chat.registres.forEach((r, i) => {
      if (r === rendu.chatContent.registres[i]) return;
      const x = i % largeur;
      const y = Math.floor(i / largeur);
      expect(x >= YEUX_DU_CHAT.x && x < YEUX_DU_CHAT.x + YEUX_DU_CHAT.largeur && y >= YEUX_DU_CHAT.y && y < YEUX_DU_CHAT.y + YEUX_DU_CHAT.hauteur).toBe(true);
    });
    // Le chat tient dans sa zone, sur le lit.
    const zone = ZONES.find((z) => z.nom === 'chat')!.rect;
    expect(PLACE_DU_CHAT.x - rendu.chat.largeur / 2).toBeGreaterThanOrEqual(zone.x);
    expect(PLACE_DU_CHAT.x + rendu.chat.largeur / 2).toBeLessThanOrEqual(zone.x + zone.largeur);
    expect(PLACE_DU_CHAT.y - rendu.chat.hauteur).toBeGreaterThanOrEqual(zone.y);
    expect(PLACE_DU_CHAT.y).toBeLessThanOrEqual(zone.y + zone.hauteur);
  });

  it('le chat a des pixels ; l’éclat change l’image', () => {
    expect([...rendu.chat.registres].filter((r) => r !== TRANSPARENT).length).toBeGreaterThan(100);
    const avant = dansLaPiece();
    const apres = dansLaPiece();
    apres.piece!.fin = 40;
    avant.pas = apres.pas = 16;
    expect(image(avant)).not.toEqual(image(apres));
  });
});

