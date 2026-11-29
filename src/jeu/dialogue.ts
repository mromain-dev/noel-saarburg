/**
 * Le moteur des dialogues, commun à tout le jeu. Sans Phaser.
 *
 * Un dialogue est un graphe de nœuds. Chaque nœud a une réplique (ce que dit l'habitant) et des réponses (ce que Peter peut dire).
 * Une réponse mène à un autre nœud, ou termine le dialogue (`vers: null`).
 * Les réponses et les départs ont des conditions (un objet possédé ou non, un drapeau posé ou non) ;
 * une réponse a des effets (donner un objet à Peter, lui en prendre un, poser un drapeau, lui rendre la vie).
 *
 * Le moteur ne connaît pas l'état d'un niveau : il passe par un `Monde`, que chaque niveau fournit.
 */

/** Ce qu'il faut pour qu'une réponse (ou un départ) se montre. Tout doit être vrai. */
export interface Condition {
  /** Peter a cet objet. */
  possede?: string;
  /** Peter n'a pas cet objet. */
  manque?: string;
  /** Ce drapeau est posé. */
  drapeau?: string;
  /** Ce drapeau n'est pas posé. */
  sansDrapeau?: string;
}

export type Effet =
  /** L'habitant donne un objet à Peter. */
  | { type: 'donner'; objet: string }
  /** L'habitant prend un objet à Peter. */
  | { type: 'prendre'; objet: string }
  /** Quelque chose a eu lieu. */
  | { type: 'drapeau'; nom: string }
  /** Peter retrouve toute sa vie. */
  | { type: 'vie' };

export interface Reponse {
  texte: string;
  /** Le nœud suivant, ou null : le dialogue se termine. */
  vers: string | null;
  si?: Condition;
  effets?: readonly Effet[];
  /** L'objet que Peter montre en disant cette réponse (la lettre). */
  montre?: string;
}

export interface Noeud {
  replique: string;
  reponses: readonly Reponse[];
}

export interface Dialogue {
  /** Le premier nœud : le premier départ dont la condition tient. Le dernier départ n'a pas de condition. */
  departs: readonly { vers: string; si?: Condition }[];
  noeuds: Readonly<Record<string, Noeud>>;
}

/** Ce que le moteur demande au niveau. */
export interface Monde {
  possede(objet: string): boolean;
  drapeau(nom: string): boolean;
  /** Applique un effet. */
  appliquer(effet: Effet): void;
}

/** La condition tient-elle dans ce monde ? Pas de condition : oui. */
export function tient(si: Condition | undefined, monde: Monde): boolean {
  if (!si) return true;
  if (si.possede !== undefined && !monde.possede(si.possede)) return false;
  if (si.manque !== undefined && monde.possede(si.manque)) return false;
  if (si.drapeau !== undefined && !monde.drapeau(si.drapeau)) return false;
  if (si.sansDrapeau !== undefined && monde.drapeau(si.sansDrapeau)) return false;
  return true;
}

/** Le nœud où commence le dialogue, selon le monde. */
export function depart(dialogue: Dialogue, monde: Monde): string {
  return (dialogue.departs.find((d) => tient(d.si, monde)) ?? dialogue.departs[dialogue.departs.length - 1]).vers;
}

/** Les réponses qui se montrent, dans l'ordre. */
export function reponsesVisibles(dialogue: Dialogue, noeud: string, monde: Monde): Reponse[] {
  return dialogue.noeuds[noeud].reponses.filter((r) => tient(r.si, monde));
}

/**
 * Peter choisit la réponse visible n° `index` (à partir de 0) : ses effets s'appliquent, dans l'ordre.
 * Rend le nœud suivant (null : fin), ou undefined si le choix n'existe pas (rien ne change).
 */
export function repondre(dialogue: Dialogue, noeud: string, index: number, monde: Monde): string | null | undefined {
  const r = reponsesVisibles(dialogue, noeud, monde)[index];
  if (!r) return undefined;
  for (const e of r.effets ?? []) monde.appliquer(e);
  return r.vers;
}

/** Toutes les répliques et réponses d'un dialogue, pour les vérifier. */
export function textes(dialogue: Dialogue): string[] {
  return Object.values(dialogue.noeuds).flatMap((n) => [n.replique, ...n.reponses.map((r) => r.texte)]);
}

/** Les nœuds atteints depuis les départs, en suivant toutes les réponses (sans regarder les conditions). */
export function noeudsAtteints(dialogue: Dialogue): Set<string> {
  const vus = new Set<string>();
  const pile = dialogue.departs.map((d) => d.vers);
  while (pile.length) {
    const n = pile.pop()!;
    if (vus.has(n) || !dialogue.noeuds[n]) continue;
    vus.add(n);
    for (const r of dialogue.noeuds[n].reponses) if (r.vers !== null) pile.push(r.vers);
  }
  return vus;
}

/**
 * Les défauts d'un dialogue (vide : aucun) : une réponse ou un départ qui mène à un nœud absent,
 * un nœud hors d'atteinte, un nœud sans réponse toujours visible (on y resterait bloqué), un nœud d'où l'on ne peut pas sortir.
 */
export function defauts(dialogue: Dialogue): string[] {
  const d: string[] = [];
  const noms = Object.keys(dialogue.noeuds);
  for (const dep of dialogue.departs) if (!dialogue.noeuds[dep.vers]) d.push(`départ vers un nœud absent : ${dep.vers}`);
  if (dialogue.departs.length === 0 || dialogue.departs[dialogue.departs.length - 1].si) d.push('le dernier départ a une condition');
  for (const [nom, n] of Object.entries(dialogue.noeuds)) {
    for (const r of n.reponses) if (r.vers !== null && !dialogue.noeuds[r.vers]) d.push(`${nom} : réponse vers un nœud absent : ${r.vers}`);
    if (!n.reponses.some((r) => !r.si)) d.push(`${nom} : aucune réponse toujours visible`);
  }
  const atteints = noeudsAtteints(dialogue);
  for (const nom of noms) if (!atteints.has(nom)) d.push(`nœud hors d'atteinte : ${nom}`);
  // Une sortie depuis chaque nœud : en remontant depuis les réponses qui terminent.
  const sortants = new Set<string>(noms.filter((nom) => dialogue.noeuds[nom].reponses.some((r) => r.vers === null)));
  for (let change = true; change; ) {
    change = false;
    for (const nom of noms) {
      if (sortants.has(nom)) continue;
      if (dialogue.noeuds[nom].reponses.some((r) => r.vers !== null && sortants.has(r.vers))) {
        sortants.add(nom);
        change = true;
      }
    }
  }
  for (const nom of noms) if (!sortants.has(nom)) d.push(`${nom} : aucune sortie`);
  return d;
}
