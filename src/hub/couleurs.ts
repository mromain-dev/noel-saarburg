/**
 * Les couleurs qui reviennent dans la chambre (docs/hub.md, « Les couleurs qui reviennent »). Sans Phaser.
 * La chambre est en noir et blanc à l'arrivée. Chaque halte finie rend ses couleurs à une ou deux choses.
 */
import { EPREUVES, FIL, type Halte, type Progression, estFaite, jeuFini } from '../jeu/progression';

/**
 * Les éléments de l'image : chaque pixel appartient à l'un d'eux. Le premier, la vue par la fenêtre,
 * est toujours en couleur. Le chat aussi : il est la porte entre les deux époques.
 */
export const ELEMENTS = [
  'vue',
  'chat',
  'parquet',
  'poste',
  'coffre',
  'chevets',
  'litDroit',
  'armoire',
  'toupie',
  'tapis',
  'afficheDino',
  'dinosaure',
  'lampes',
  'papier',
  'afficheFusee',
  'navette',
  'fenetre',
  'litGauche',
] as const;
export type Element = (typeof ELEMENTS)[number];

/** Le numéro d'un élément dans la carte des choses. */
export function numeroDe(element: Element): number {
  return ELEMENTS.indexOf(element);
}

/**
 * Ce qui reprend ses couleurs quand chaque halte est finie, dans l'ordre du fil. La route colore le cadre de la
 * chambre, du sol vers les murs ; chaque épreuve, son jouet et une chose qui va avec.
 */
export const RETOURS: readonly (readonly [Halte, readonly Element[]])[] = [
  ['ville', ['chat']],
  ['route-1', ['parquet']],
  ['relais', ['poste']],
  ['route-2', ['coffre', 'chevets']],
  ['chalet', ['litDroit']],
  ['route-3', ['armoire']],
  ['etangs', ['toupie', 'tapis']],
  ['route-4', ['afficheDino']],
  ['plaine', ['dinosaure', 'lampes']],
  ['route-5', ['papier', 'afficheFusee']],
  ['evasion', ['navette']],
  ['parc', ['fenetre', 'litGauche']],
];

/** Un élément est-il en couleur ? La vue et le chat, toujours ; les autres, une fois leur halte faite. */
export function enCouleur(progression: Progression, element: Element): boolean {
  if (element === 'vue' || element === 'chat' || jeuFini(progression)) return true;
  const retour = RETOURS.find(([, elements]) => elements.includes(element));
  return retour !== undefined && estFaite(progression, retour[0]);
}

/**
 * Ce qui revient pendant le regard qui suit l'épreuve `de` : les choses de toutes les haltes finies depuis le regard
 * d'avant (l'épreuve présente d'avant, ou l'arrivée dans la chambre), dans l'ordre. Une halte sautée rend ainsi ses
 * couleurs au regard suivant.
 */
export function retoursDuRegard(de: Halte, existe: (halte: Halte) => boolean): Element[] {
  const fin = FIL.indexOf(de);
  let debut = fin - 1;
  while (debut > FIL.indexOf('chambre') && !((EPREUVES as readonly string[]).includes(FIL[debut]) && existe(FIL[debut]))) debut--;
  const haltes = FIL.slice(debut + 1, fin + 1) as readonly Halte[];
  return RETOURS.filter(([h]) => haltes.includes(h)).flatMap(([, elements]) => [...elements]);
}
