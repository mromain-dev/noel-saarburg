# La notice (le mode d'emploi avant chaque épreuve)

Demandée par Mathieu le 21 décembre 2026, après avoir joué le jeu entier : « un écran explicatif à chaque type de jeu, qui explique les touches, quoi faire, le but, et qui résume un petit peu l'histoire ».

## En bref

Avant chaque épreuve du fil (la ville, chaque étape de la route, les étangs, la plaine, le vol), un écran de texte. Il se lit en dix secondes :

- **le titre** : le nom du lieu ;
- **l'histoire** : deux ou trois lignes, où en est le joueur ;
- **le but** : une à trois lignes ;
- **les touches** : celles de ce que le joueur tient (clavier, manette ou doigt), la pause en dernier ;
- **en bas**, l'invite : un appui lance l'épreuve.

À gauche, une ou deux images déjà dans le jeu : la grande maison, la voiture de l'époque devant un sapin, l'enfant en patins près d'une lanterne, le dinosaure et Peter, la navette. Derrière, la nuit et la neige qui tombe. Aucune image nouvelle.

## Quand elle se montre

- Par le fil : `lancer(scene, halte)` (`src/scenes/fil.ts`) ouvre la notice d'une halte qui en a une ; la notice lance ensuite l'épreuve (`lancerLEpreuve`), avec les mêmes données. Elle vient donc après le passage (la disquette), après la bouteille pour la ville, et avec CONTINUER.
- La route revient plusieurs fois : sa notice aussi. Les touches sont les mêmes ; l'histoire et la voiture changent avec l'étape.
- Pas de notice pour une épreuve ouverte par son adresse (`#route`…), ni à la reprise après une défaite.
- Seule : `?de=plaine#notice` (`ville`, `route-1` à `route-5`, `etangs`, `plaine`, `evasion`). `&facon=manette` ou `&facon=doigt` montre ces touches-là.

## Les textes

Tous dans `src/notice/textes.ts`, pour les relire et les retoucher d'un coup. Les règles :

- le jeu dit « tu » ; l'enfant n'a pas de nom ; aucun nom de jeu d'autrefois ;
- on dit les faits et les gestes, jamais ce qu'ils veulent dire, jamais la suite ([progression.md](progression.md), « Vécu, jamais dit ») ;
- une ligne tient en 48 lettres ; l'histoire et le but en trois lignes au plus ; les touches en cinq, plus la pause.

Les touches écrites sont celles du code de chaque épreuve (`src/input/actions.ts`, `src/input/conduite.ts`, `src/etangs/commandes.ts`, `src/plaine/commandes.ts`, `src/evasion/vol/commandes.ts`, `src/scenes/pause.ts`). Au doigt, elles nomment les boutons de la manette à l'écran comme elle les écrit (`DISPOSITIONS`, `src/input/manetteAEcran.ts`) : un test le vérifie. Changer une commande dans une épreuve demande de changer sa ligne ici.

## Ce que le joueur tient

À l'ouverture : le doigt si l'on joue au doigt (`joueAuDoigt`, `src/input/manetteAEcranPage.ts`), sinon la manette si elle vient de servir (`padActive`), sinon le clavier. Puis la notice suit la main : une touche montre le clavier, un bouton la manette, un doigt le doigt.

## Le temps

- L'image monte du noir en 0,4 seconde.
- Pendant la première demi-seconde, aucun appui ne compte : celui qui a passé l'écran d'avant ne saute pas la notice. L'invite du bas n'apparaît qu'ensuite.
- Un appui : Entrée ou Espace, le bouton du bas ou Start, un doigt ou un clic, n'importe où sur la page. L'image s'éteint en 0,4 seconde, puis l'épreuve commence.
- La notice attend le joueur aussi longtemps qu'il veut. Elle ne touche pas à la musique : ce qui joue continue, et l'épreuve lance la sienne.

## Le code

| Fichier | Rôle |
| --- | --- |
| `src/notice/textes.ts` | Tous les textes. |
| `src/notice/notice.ts` | Sans Phaser, testé : quelle halte a quelle notice, les images, ce que le joueur tient, la garde, le fondu, la mise en page. |
| `src/notice/rendu.ts` | L'image : la nuit en bandes, la neige, le cadre cerclé d'or, le titre en grand, le petit tableau, le texte. Opaque, peu de teintes : loin des 256 couleurs par ligne. |
| `src/scenes/NoticeScene.ts` | L'écran : il lit les images chargées par `BootScene`, le clavier, la manette et le doigt. |
| `tests/notice.test.ts` | Chaque épreuve jouable a sa notice ; les textes tiennent ; les mots interdits ; les trois façons de jouer ; la garde ; le fondu ; les couleurs. |

La recette (`scripts/recette.ts`) passe chaque notice d'un appui, comme le joueur.
