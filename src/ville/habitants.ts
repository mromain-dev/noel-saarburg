/**
 * Les trois habitants de la ville : leur case (carte.ts), leur image en pied dans la rue, leur gros plan, leur dialogue.
 * Sans Phaser. Voir docs/ville.md.
 *
 * Ils n'ont pas de prénom, comme l'enfant : « la marchande », « le fondeur », « le veilleur ».
 * Ils tutoient Peter ; Peter ne dit ni « tu » ni « vous » (le jeu parle au joueur avec « tu »).
 */

import { type Dialogue, type Effet, type Monde } from '../jeu/dialogue';
import { ajouter, possede, retirer } from '../jeu/inventaire';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import type { Habitant } from './carte';
import { type EtatDeLaVille, VIE_MAX } from './etat';
import { registreProche } from './facades';
import { REGLES } from './objets';

export { HABITANTS, type Habitant } from './carte';

/** Le nom de chaque habitant, pour le journal. */
export const NOMS: Readonly<Record<Habitant, string>> = {
  marchande: 'la marchande',
  fondeur: 'le fondeur',
  veilleur: 'le veilleur',
};

/** Ce que dit le journal quand Peter voit un habitant devant lui. */
export const DEVANT: Readonly<Record<Habitant, string>> = {
  marchande: 'La marchande, devant son chalet. Elle te sourit.',
  fondeur: 'Le vieux fondeur, devant sa fonderie.',
  veilleur: 'Le veilleur de nuit, sa lanterne à la main.',
};

// ---------- Les dialogues ----------

/** Les drapeaux posés par les dialogues. */
export const DRAPEAUX = {
  /** La marchande a lu la lettre : elle a montré la grande maison. */
  maisonSituee: 'maisonSituee',
  /** Le fondeur a donné la clé. */
  cleDonnee: 'cleDonnee',
} as const;

/** Montrer la lettre : la même réponse chez ceux à qui elle sert. */
const MONTRER_LA_LETTRE = 'Montrer la lettre.';

export const DIALOGUES: Readonly<Record<Habitant, Dialogue>> = {
  veilleur: {
    departs: [{ vers: 'accueil' }],
    noeuds: {
      accueil: {
        replique: 'Halte ! Ah, un voyageur. Je veille sur la ville, la nuit. Il est tard pour se promener, tu sais.',
        reponses: [
          { texte: 'Je cherche une grande maison, devant la cascade.', vers: 'maisons' },
          { texte: 'Quels dangers, la nuit ?', vers: 'dangers' },
          { texte: 'Bonne nuit.', vers: null },
        ],
      },
      maisons: {
        replique: 'Devant la cascade ? Il y en a plusieurs. La marchande, sur la place, connaît tout le monde. Va la voir.',
        reponses: [
          { texte: 'Et la ruelle, derrière la place ?', vers: 'ruelle' },
          { texte: 'Autre chose.', vers: 'accueil' },
          { texte: 'Merci.', vers: null },
        ],
      },
      dangers: {
        replique: 'Les corbeaux, dans la rue haute. Ils volent tout ce qui brille. Une boule de neige les fait fuir.',
        reponses: [
          { texte: 'Et quoi d’autre ?', vers: 'chien' },
          { texte: 'Merci.', vers: null },
        ],
      },
      ruelle: {
        replique: 'Elle part de la place, vers le sud. Elle mène à la cour, derrière la grande maison. Mais il y a le chien.',
        reponses: [
          { texte: 'Le chien ?', vers: 'chien' },
          { texte: 'Merci.', vers: null },
        ],
      },
      chien: {
        replique: 'Au fond de la ruelle, un chien garde la cour. Il mord fort. On ne passe pas sans l’amadouer.',
        reponses: [
          { texte: 'Comment l’amadouer ?', vers: 'saucisse' },
          { texte: 'Merci.', vers: null },
        ],
      },
      saucisse: {
        replique: 'Un chien qui a faim, ça se calme avec à manger. Une saucisse, par exemple. La marchande en vend.',
        reponses: [
          { texte: 'Autre chose.', vers: 'accueil' },
          { texte: 'Merci, bonne nuit.', vers: null },
        ],
      },
    },
  },

  marchande: {
    departs: [{ vers: 'accueil' }],
    noeuds: {
      accueil: {
        replique: 'Bonsoir ! Les chalets sont fermés, mais il me reste du chocolat chaud et quelques saucisses. Tu as froid ?',
        reponses: [
          { texte: 'Un chocolat chaud, merci.', vers: 'chocolat', effets: [{ type: 'vie' }] },
          { texte: 'Une saucisse, merci.', vers: 'saucisse', si: { manque: 'saucisse' } },
          { texte: MONTRER_LA_LETTRE, vers: 'lettre', montre: 'lettre', si: { possede: 'lettre', sansDrapeau: DRAPEAUX.maisonSituee }, effets: [{ type: 'drapeau', nom: DRAPEAUX.maisonSituee }] },
          { texte: 'Au revoir.', vers: null },
        ],
      },
      chocolat: {
        replique: 'Tiens, bien chaud. Bois doucement : ça réchauffe jusqu’aux orteils.',
        reponses: [
          { texte: 'Merci.', vers: 'accueil' },
          { texte: 'Au revoir.', vers: null },
        ],
      },
      saucisse: {
        replique: 'Une saucisse, c’est une pièce. Même à Noël, il faut que je vive.',
        reponses: [
          { texte: 'Voici une pièce.', vers: 'vendue', si: { possede: 'piece' }, effets: [{ type: 'prendre', objet: 'piece' }, { type: 'donner', objet: 'saucisse' }] },
          { texte: 'Je n’ai pas de pièce.', vers: 'pasDePiece', si: { manque: 'piece' } },
          { texte: 'Tant pis.', vers: 'accueil' },
        ],
      },
      vendue: {
        replique: 'Voilà, encore tiède. Merci pour la pièce ! Elle brille, dis donc.',
        reponses: [{ texte: 'Merci.', vers: 'accueil' }],
      },
      pasDePiece: {
        replique: 'Pas de pièce, pas de saucisse. Les corbeaux de la rue haute en cachent, paraît-il, dans leur nid.',
        reponses: [{ texte: 'Tant pis.', vers: 'accueil' }],
      },
      lettre: {
        replique: 'Fais voir... 1986 ? L’écriture d’un enfant. La grande maison devant la cascade, c’est celle aux volets clos.',
        reponses: [
          { texte: 'Elle est à qui ?', vers: 'personne' },
          { texte: 'Merci.', vers: 'cour' },
        ],
      },
      // Peter remercie sans rien demander : elle lui dit quand même pour la clé. Personne d'autre ne le dit.
      cour: {
        replique: 'Attends ! On entre par la cour, mais il faut la clé. Le fondeur les a toutes.',
        reponses: [{ texte: 'Merci.', vers: 'accueil' }],
      },
      personne: {
        replique: 'À personne. Ses volets sont clos depuis des années. On entre par la cour, mais il faut la clé. Le fondeur les a toutes.',
        reponses: [{ texte: 'Merci.', vers: 'accueil' }],
      },
    },
  },

  fondeur: {
    departs: [{ vers: 'apres', si: { drapeau: DRAPEAUX.cleDonnee } }, { vers: 'accueil' }],
    noeuds: {
      accueil: {
        replique: 'Hm ? Un visiteur, à cette heure ? Je coule des cloches depuis cinquante ans. Que veux-tu ?',
        reponses: [
          { texte: MONTRER_LA_LETTRE, vers: 'lettre', montre: 'lettre', si: { possede: 'lettre', sansDrapeau: DRAPEAUX.cleDonnee } },
          { texte: 'Et ces cloches ?', vers: 'cloches' },
          { texte: 'Rien, merci.', vers: null },
        ],
      },
      cloches: {
        replique: 'Chaque cloche a sa voix. Celle de minuit, à Noël, c’est moi qui l’ai coulée. Il y a longtemps.',
        reponses: [
          { texte: 'Autre chose.', vers: 'accueil' },
          { texte: 'Au revoir.', vers: null },
        ],
      },
      lettre: {
        replique: 'Le 25 décembre 1986... Cet hiver-là, j’ai vu des ombres porter un enfant dans la grande maison. Je n’ai rien dit.',
        reponses: [
          { texte: 'Il faut entrer.', vers: 'cle', effets: [{ type: 'donner', objet: 'cle' }, { type: 'drapeau', nom: DRAPEAUX.cleDonnee }] },
          { texte: 'Pourquoi rien dit ?', vers: 'peur' },
        ],
      },
      peur: {
        replique: 'J’avais peur. Ils étaient plusieurs. Et puis on oublie, ou on fait semblant. Quarante ans...',
        reponses: [{ texte: 'Il faut entrer.', vers: 'cle', effets: [{ type: 'donner', objet: 'cle' }, { type: 'drapeau', nom: DRAPEAUX.cleDonnee }] }],
      },
      cle: {
        replique: 'Prends cette clé. Elle ouvre la porte de la cour, derrière la maison. Fais ce que je n’ai pas fait.',
        reponses: [{ texte: 'Merci.', vers: null }],
      },
      apres: {
        replique: 'La clé ouvre la cour. Fais attention au chien, au fond de la ruelle.',
        reponses: [
          { texte: 'Et ces cloches ?', vers: 'cloches' },
          { texte: 'Au revoir.', vers: null },
        ],
      },
    },
  },
};

// ---------- Le monde vu par les dialogues ----------

/**
 * La ville, telle que les dialogues la voient : l'inventaire de Peter, les drapeaux de la partie, sa vie.
 * `effets` reçoit chaque effet appliqué (l'écran en fait des sons).
 */
export function mondeDeLaVille(etat: EtatDeLaVille, effets: Effet[] = []): Monde {
  const drapeaux = etat.drapeaux as Record<string, boolean | undefined>;
  // Un objet qui n'a pas pu passer de main (poches pleines) : la suite de la réponse (son drapeau) n'a pas lieu,
  // et l'habitant pourra le redonner plus tard.
  let rate = false;
  return {
    possede: (objet) => possede(etat.inventaire, objet) > 0,
    drapeau: (nom) => drapeaux[nom] === true,
    appliquer: (effet) => {
      switch (effet.type) {
        case 'donner':
          if (ajouter(etat.inventaire, effet.objet, REGLES) !== 'ajoute') {
            rate = true;
            return;
          }
          break;
        case 'prendre':
          if (!retirer(etat.inventaire, effet.objet, REGLES)) {
            rate = true;
            return;
          }
          break;
        case 'drapeau':
          if (rate) return;
          drapeaux[effet.nom] = true;
          break;
        case 'vie':
          etat.vie = VIE_MAX;
          break;
      }
      effets.push(effet);
    },
  };
}

// ---------- Les images ----------

export interface Rectangle {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

/** Les yeux de chaque gros plan (456 × 160), relevés sur les images converties : ils se ferment pour cligner. */
export const YEUX: Readonly<Record<Habitant, readonly Rectangle[]>> = {
  marchande: [
    { x: 205, y: 46, largeur: 16, hauteur: 8 },
    { x: 233, y: 46, largeur: 16, hauteur: 8 },
  ],
  fondeur: [
    { x: 203, y: 43, largeur: 18, hauteur: 9 },
    { x: 237, y: 43, largeur: 17, hauteur: 9 },
  ],
  veilleur: [
    { x: 209, y: 61, largeur: 12, hauteur: 7 },
    { x: 231, y: 61, largeur: 13, hauteur: 7 },
  ],
};

/** Le clignement : les yeux se ferment `FERMES` pas fixes, une fois par période (différente pour chacun). */
export const CLIGNEMENT = { periodes: { marchande: 170, fondeur: 230, veilleur: 200 } as Readonly<Record<Habitant, number>>, fermes: 7 };

/** Les yeux sont-ils fermés à ce pas du dialogue ? */
export function yeuxFermes(habitant: Habitant, pas: number): boolean {
  const periode = CLIGNEMENT.periodes[habitant];
  return pas % periode >= periode - CLIGNEMENT.fermes;
}

/** Autour de chaque œil, ce que prend la seconde image : les paupières dépassent un peu de l'œil ouvert. */
export const MARGE_DES_PAUPIERES = { cotes: 3, haut: 3, bas: 2 } as const;

/** La zone d'un œil, paupières comprises, dans le gros plan. */
export function zoneDeLOeil(o: Rectangle): Rectangle {
  const m = MARGE_DES_PAUPIERES;
  return { x: o.x - m.cotes, y: o.y - m.haut, largeur: o.largeur + 2 * m.cotes, hauteur: o.hauteur + m.haut + m.bas };
}

/**
 * La seconde image des yeux : les paupières baissées. Rend une image de la taille du gros plan, transparente hors des yeux.
 *
 * Avec `fermes` (le même gros plan, les yeux fermés, fait avec Gemini et converti sur la même palette) : dans la zone de chaque œil,
 * on prend ses pixels là où ils diffèrent nettement du gros plan ouvert. Le reste de l'image ne sert pas : un léger décalage
 * ailleurs dans le visage ne se voit donc pas.
 * Sans elle, un remplacement fait par code : une seule couleur de peau, la plus fréquente juste sous l'œil, et une ligne de cils courbe.
 */
export function paupieres(grosPlan: ImageIndexee, yeux: readonly Rectangle[], fermes?: ImageIndexee): ImageIndexee {
  const { largeur, hauteur, registres, palette } = grosPlan;
  const sortie = new Uint8Array(largeur * hauteur).fill(TRANSPARENT);
  const teinte = (reg: number) => {
    const n = parseInt(palette[reg].slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const clarte = (reg: number) => teinte(reg).reduce((a, b) => a + b);
  if (fermes) {
    for (const o of yeux) {
      const z = zoneDeLOeil(o);
      for (let y = Math.max(0, z.y); y < Math.min(hauteur, z.y + z.hauteur); y++) {
        for (let x = Math.max(0, z.x); x < Math.min(largeur, z.x + z.largeur); x++) {
          const i = y * largeur + x;
          const [a, b] = [teinte(registres[i]), teinte(fermes.registres[i])];
          if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 60) sortie[i] = fermes.registres[i];
        }
      }
    }
    return { largeur, hauteur, registres: sortie, palette };
  }
  for (const o of yeux) {
    let cils = registres[o.y * largeur + o.x];
    for (let y = o.y; y < o.y + o.hauteur; y++) for (let x = o.x; x < o.x + o.largeur; x++) if (clarte(registres[y * largeur + x]) < clarte(cils)) cils = registres[y * largeur + x];
    const compte = new Map<number, number>();
    for (let x = o.x; x < o.x + o.largeur; x++) {
      const r = registres[Math.min(hauteur - 1, o.y + o.hauteur) * largeur + x];
      compte.set(r, (compte.get(r) ?? 0) + 1);
    }
    const peau = [...compte.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    const ligne = o.y + Math.round((o.hauteur * 2) / 3);
    for (let x = o.x; x < o.x + o.largeur; x++) {
      const bord = Math.min(x - o.x, o.x + o.largeur - 1 - x);
      const yCils = bord < 2 ? ligne - 1 : ligne;
      for (let y = o.y; y < o.y + o.hauteur; y++) sortie[y * largeur + x] = y === yCils ? cils : peau;
    }
  }
  return { largeur, hauteur, registres: sortie, palette };
}

/** La taille d'un habitant debout dans la vue, en cases : un peu plus que l'œil de Peter (0,42), à l'échelle des portes. */
export const TAILLE_EN_PIED = 0.5;

/** Les teintes de chaque habitant, pour les remplacements dessinés par code. */
const TEINTES: Readonly<Record<Habitant, { habit: string; tete: string; chapeau: string }>> = {
  marchande: { habit: '#2a8a44', tete: '#ffbb99', chapeau: '#cc2233' },
  fondeur: { habit: '#7a4a24', tete: '#ffbb99', chapeau: '#ddddee' },
  veilleur: { habit: '#1a1a2a', tete: '#ffbb99', chapeau: '#111122' },
};

/** Un habitant en pied, dessiné par code, si son image manque (24 × 64, palette de la marche). */
export function enPiedDessine(habitant: Habitant, palette: readonly string[]): ImageIndexee {
  const t = TEINTES[habitant];
  const reg = (hex: string) => registreProche(palette, hex);
  const [habit, tete, chapeau, sombre] = [reg(t.habit), reg(t.tete), reg(t.chapeau), reg('#06040c')];
  const largeur = 24;
  const hauteur = 64;
  const registres = new Uint8Array(largeur * hauteur).fill(TRANSPARENT);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const dx = x - 11.5;
      let r = TRANSPARENT;
      if (y < 6 && Math.abs(dx) < (y < 4 ? 5 : 8)) r = chapeau;
      else if (y >= 6 && y < 15 && Math.abs(dx) < 4.5) r = tete;
      else if (y >= 15 && y < 58 && Math.abs(dx) < 6 + (y - 15) / 8) r = habit;
      else if (y >= 58 && (Math.abs(dx + 4) < 2.5 || Math.abs(dx - 4) < 2.5)) r = sombre;
      registres[y * largeur + x] = r;
    }
  }
  return { largeur, hauteur, registres, palette };
}

/** Un gros plan dessiné par code, si son image manque (320 × 160, palette de la marche) : le visage, les yeux là où `YEUX` les attend. */
export function grosPlanDessine(habitant: Habitant, palette: readonly string[]): ImageIndexee {
  const t = TEINTES[habitant];
  const reg = (hex: string) => registreProche(palette, hex);
  const [habit, tete, chapeau, fond, blanc, noir] = [reg(t.habit), reg(t.tete), reg(t.chapeau), reg('#141a4a'), reg('#eeeeff'), reg('#06040c')];
  const largeur = 320;
  const hauteur = 160;
  const registres = new Uint8Array(largeur * hauteur).fill(fond);
  const yeux = YEUX[habitant];
  const cx = (yeux[0].x + yeux[1].x + yeux[1].largeur) / 2;
  const cy = yeux[0].y + 10;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const dans = (rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
      if (y > cy + 38 && Math.abs(x - cx) < 70 + (y - cy - 38)) registres[y * largeur + x] = habit;
      else if (dans(36, 44)) registres[y * largeur + x] = tete;
      else if (y < cy - 26 && Math.abs(x - cx) < 44) registres[y * largeur + x] = chapeau;
    }
  }
  for (const o of yeux) {
    for (let y = o.y; y < o.y + o.hauteur; y++) {
      for (let x = o.x; x < o.x + o.largeur; x++) {
        const centre = Math.abs(x - (o.x + o.largeur / 2)) < 2.5;
        registres[y * largeur + x] = centre ? noir : blanc;
      }
    }
  }
  return { largeur, hauteur, registres, palette };
}

