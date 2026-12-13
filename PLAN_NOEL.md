# Plan de Noël : un jeu entier pour le 25 décembre 2026

Écrit le 10 décembre 2026, à la demande de Mathieu. **Jusqu'au 25 décembre, ce plan passe avant [PLAN_FIL.md](PLAN_FIL.md).**
Le design de chaque niveau ne change pas : il est dans son document ([docs/progression.md](docs/progression.md) et les six épreuves). Ce plan dit ce qu'on fait d'ici Noël, dans quel ordre, et ce qu'on garde pour après.

## En bref

- **Le 25 décembre, Pierre joue un jeu entier**, de la bouteille à la fin. Il dure environ quarante minutes.
- **Trois épreuves pour Noël**, choisies par Mathieu le 10 décembre : les étangs gelés, la plaine, l'évasion (le vol seul).
- **Avec elles** : le passage entre les niveaux, la route étape par étape, la chambre, et la fin.
- **Après Noël**, en mises à jour : le relais, le chalet, le parc à jouer, la forteresse à pied, et les bonus.
- **Rien ne peut casser le jeu.** Le fil saute une halte qui n'a pas d'écran. Une épreuve pas finie le 20 décembre est retirée du fil : le jeu reste entier.
- **Il faut environ vingt-six sessions** en quinze jours. Elles avancent sur cinq pistes en même temps.

## La maquette complète (13 décembre 2026)

Demandée par Mathieu, sur une branche d'essai : **le jeu se joue d'un bout à l'autre**, tout dessiné par code là où les images manquent.
La ville, la chambre, la route étape par étape, les étangs après l'étape 3, la plaine après l'étape 4, le vol après l'étape 5, puis « À suivre ». Le jeu fini, CONTINUER mène à la chambre au matin, où chaque jouet rouvre sa halte.
Ce qui manque encore à la maquette : la fin (partie 3), les musiques et les sons des épreuves, la voix qui change sur la route, les images.

## 1. Le jeu de Noël

| Rang | Halte | Disquette | Pour Noël | Document |
| --- | --- | --- | --- | --- |
| 1 | La ville | 1 | **faite** | [docs/ville.md](docs/ville.md) |
| 2 | La chambre, l'arrivée | 1 | à faire, version de Noël | [docs/hub.md](docs/hub.md) |
| 3 | La route, étape 1 (2026) | 1 | faite, à brancher | [docs/route.md](docs/route.md) |
| | *Le relais* | | après Noël | [docs/relais.md](docs/relais.md) |
| 4 | La route, étape 2 (2016) | 1 | faite, à brancher | |
| | *Le chalet* | | après Noël | [docs/chalet.md](docs/chalet.md) |
| 5 | La route, étape 3 (2006) | 1 | faite, à brancher | |
| 6 | **Les étangs gelés** | 2 | à faire | [docs/etangs.md](docs/etangs.md) |
| 7 | La route, étape 4 (1996) | 1 | faite, à brancher | |
| 8 | **La plaine** | 3 | à faire | [docs/plaine.md](docs/plaine.md) |
| 9 | La route, étape 5 (1986) | 1 | faite, à brancher | |
| 10 | **L'évasion, le vol** | 4 | à faire | [docs/evasion.md](docs/evasion.md), partie B |
| | *Le parc, à jouer* | | après Noël | [docs/parc.md](docs/parc.md) |
| 11 | **La fin** | | à écrire, puis à faire | partie 3 de ce plan |

Rien ne change dans `FIL` (`src/jeu/progression.ts`). Les épreuves d'après Noël ont `null` dans `SCENES` (`src/scenes/fil.ts`) : le fil les saute.

## 2. Ce qui change pour Noël (proposé, à valider par Mathieu)

Sans réponse le 12 décembre, on fait comme écrit ici.

1. **Les disquettes se suivent.** Avec des épreuves sautées, « disquette 4 » juste après la ville ferait croire à une erreur. Le numéro se compte : la ville et la route sont la 1, puis chaque épreuve présente prend le numéro suivant. À Noël : 2, 3, 4. C'est le lot 1 qui le fait (`DISQUETTE` devient une fonction).
2. **La voix devient nette à l'étape 2.** Elle le devenait au relais. Sans lui, elle est hachée pendant l'étape 1 seulement, puis nette (lot 2).
3. **La chambre de Noël a huit choses**, pas dix : les deux lits, la toupie, le dinosaure, le poste, la fenêtre, la navette, le chat, l'armoire. La boule à neige et le micro attendent leurs épreuves.
4. **Les couleurs qui reviennent.** La liste de [docs/hub.md](docs/hub.md) ne change pas. Une halte sautée rend ses couleurs au regard suivant : c'est déjà la règle. Au premier regard (après les étangs), beaucoup de choses reviennent d'un coup. C'est bien : c'est le premier.
5. **La fin passe par le parc, sans le jouer.** Le parc à jouer vient après Noël. Pour Noël, la fin le montre (partie 3).
6. **Le jeu fini.** CONTINUER mène à la chambre au matin, tout en couleur. Les jouets des haltes présentes s'ouvrent et mènent à leur halte. Seulement si le temps le permet : sinon, CONTINUER rejoue la fin.

## 3. La fin de Noël

**C'est à Mathieu de l'écrire** ([docs/histoire.md](docs/histoire.md), « La fin »). Voici une proposition, pour qu'il ait de quoi réagir. Réponse attendue le **17 décembre**.
Aucune ligne de texte. Environ une minute. Elle reprend surtout des images qui existent déjà.

| Plan | Ce qu'on voit | Ce qu'on entend | Images |
| --- | --- | --- | --- |
| 1 | Le ciel du vol, au-dessus des nuages. La navette descend vers un parc sous la neige. | L'air de la route, seul. | celles du vol |
| 2 | La cloche. La chambre au matin, tout en couleur. La guirlande s'allume. La fenêtre s'ouvre. | La cloche, puis la boîte à musique de la chambre. | celles de la chambre |
| 3 | Par la fenêtre, le parc. La navette est posée dans la neige. Deux silhouettes de dos, assises sur la balançoire. Elle bouge. | Le grincement de la balançoire. Deux rires. | le parc ; les deux assis, 48 × 48 (à commander) |
| 4 | Le blanc. Saarburg, le matin du 25 décembre 2026, au bord de la Sarre. Le sapin couché dans la neige. Peter le relève, le met sur l'épaule, et s'en va. | Le vent, des cloches au loin. | celles de la marche et de la bouteille |
| 5 | Le noir. Le générique, s'il y en a un. | « Sapin de Saarburg ». | |

Un écran mince, `src/scenes/FinScene.ts`, et sa logique sans Phaser dans `src/fin/`, comme les autres. Il remplace « À suivre » pour la halte `fin`.

## 4. La version de Noël de chaque morceau

Chaque document garde ses étapes. Ici : lesquelles pour Noël, et quoi couper si l'on prend du retard. On coupe dans cet ordre, du bas de chaque liste vers le haut.

**Le passage (lot 1)** : tout le lot. C'est le chemin critique : rien ne s'enchaîne sans lui.

**La route dans le fil (lot 2)** : s'arrêter au bout de chaque étape, la voix qui change. La station de l'épreuve finie sur le poste : après Noël.

**La chambre (lot 3)**, d'après [PLAN_HUB.md](PLAN_HUB.md) :

| Étape | Pour Noël |
| --- | --- |
| 1. La logique, sans image | oui |
| 2. L'écran, dessiné par code, avec le gris | oui |
| 5. Arriver, partir par le poste, le regard de trois secondes | oui |
| 3. Les images (l'ébauche de Canva, si Mathieu la garde) | oui |
| 4. La fenêtre vivante : les quatre heures, la neige, la balançoire | oui, sans les choses rares |
| 6. Le poste, de près : la voix | **simplifié** : trois répliques de l'enfant et « Tourner le bouton ». Le juke-box : après Noël. |
| Le retour d'une couleur, en brouillons | un seul brouillon : le fondu de palette, une seconde |

**Les étangs gelés (lot 7)** : les étapes 1 à 6.

- À couper si besoin : le téléphone penché (déjà en bonus) ; puis la brume ; puis deux étangs (on garde le petit, le grand et celui de la lune, et treize étoiles).
- À garder toujours : les traits des patins et la vue d'ensemble de la fin. C'est le sourire de l'épreuve.

**La plaine (lot 4)** : les étapes 1 à 6.

- À couper si besoin : le grand qui vient par l'arrière ; puis la deuxième pause calme ; puis une veille (deux au lieu de trois).
- À garder toujours : le sommeil dans la bulle, l'aube, le dinosaure qui se couche en rond.

**L'évasion, le vol (lot 5)** : les étapes 1 à 5. Elle commence dans la pièce aux barreaux (la version courte, déjà prévue).

- À couper si besoin : les ballons à pointes ; puis le pont dans la sortie.
- À garder toujours : l'enfant qui pilote, les chapeaux qui tombent, « Le ciel » sans ennemi, le looping. Et sa musique : c'est le morceau le plus important du jeu.

**La fin** : partie 3.

## 5. Les pistes et les sessions

Cinq pistes avancent en même temps, chacune dans ses dossiers ([PLAN_FIL.md](PLAN_FIL.md), « Les fichiers communs »). Une session fait une ligne de ce tableau, et seulement elle.

| Session | Piste | Ce qu'elle fait | Dépend de | Visée | État |
| --- | --- | --- | --- | --- | --- |
| A1 | Le fil | Lot 1 : le passage, la disquette, `fil.ts`, CONTINUER | | 11 déc. | **faite** (10 déc.) |
| A2 | Le fil | Lot 2 : la route étape par étape, la voix | A1 | 12 déc. | **en partie** (13 déc.) : la route s'arrête à chaque étape ; la voix qui change reste à faire |
| A3 | Le fil | Chambre, étapes 1 et 2 | | 13 déc. | **faite** (13 déc., en maquette) |
| A4 | Le fil | Chambre, étape 5 : arriver, partir, le regard | A1, A3 | 15 déc. | **faite** (13 déc., en maquette) |
| A5 | Le fil | Chambre, étapes 3 et 4 : les images, la fenêtre | A3 | 17 déc. | **en partie** (13 déc.) : les images de Canva sont dans le jeu, la fenêtre suit les quatre heures ; reste à les juger et à relever la carte des choses |
| A6 | Le fil | Chambre, étape 6 simplifiée : la voix du poste | A4 | 18 déc. | à faire |
| A7 | Le fil | La fin (`FinScene`) | A5 ; le texte de Mathieu | 21 déc. | à faire |
| B1 | La plaine | Étape 1 : la logique | | 11 déc. | **faite** (10 déc.) |
| B2 | La plaine | Étape 2 : l'écran dessiné par code, `#plaine` | B1 | 13 déc. | **faite** (10 déc.) |
| B3 | La plaine | Étape 3 : le ciel, la lumière, la neige ; écrire ses prompts d'images | B2 | 15 déc. | à faire |
| B4 | La plaine | Étapes 4 et 6 : les images, la fin | B3 ; les images | 18 déc. | à faire |
| C1 | Le vol | Étape 1 : la logique | | 11 déc. | faite |
| C2 | Le vol | Étape 2 : l'écran dessiné par code, `#evasion` ; écrire ses prompts | C1 | 13 déc. | **faite** (13 déc.), sauf les prompts |
| C3 | Le vol | Étape 3 : le ciel, l'aube, la neige | C2 | 15 déc. | à faire |
| C4 | Le vol | Étapes 4 et 5 : les images, le looping, la fin | C3 ; les images | 18 déc. | à faire |
| D1 | Les étangs | Étape 1 : la glisse, et un écran d'essai à régler avec Mathieu | | 12 déc. | **faite** (10 déc.) |
| D2 | Les étangs | Étape 2 : les étangs, les étoiles, la glace mince | D1 | 14 déc. | **version courte** (13 déc.) : trois étangs, treize étoiles ; sans chenaux ni glace mince |
| D3 | Les étangs | Étape 3 : l'écran complet, les traits, la vue d'ensemble ; écrire ses prompts | D2 | 16 déc. | **version courte** (13 déc.) : la vue d'ensemble ; sans les prompts |
| D4 | Les étangs | Étapes 4 à 6 : la lumière, les images, la fin | D3 ; les images | 19 déc. | à faire |
| E1 | La musique | Le vol : la grande musique | | 15 déc. | à faire |
| E2 | La musique | La plaine | | 16 déc. | à faire |
| E3 | La musique | Les étangs | | 17 déc. | à faire |
| E4 | La musique | La chambre | | 18 déc. | à faire |
| E5 | La musique | Les retouches après l'écoute | E1 à E4 | 20 déc. | à faire |
| F1 | La recette | Le jeu entier par le pilote de test ; la mesure de chaque écran sur PC et sur téléphone | tout | 21 déc. | à faire |
| F2 | La recette | Les corrections des retours de Mathieu | F1 | 23 déc. | à faire |

La musique de chaque épreuve a sa propre piste : composer demande des écoutes, qui ne doivent pas bloquer l'image. La musique n'entre dans l'épreuve qu'à sa dernière session (B4, C4, D4) ou à E5.

## 6. Le calendrier

| Date | Jalon | Ce qui doit marcher |
| --- | --- | --- |
| 13 déc. | **Le fil branché** | De la ville à « À suivre » : la route s'arrête au bout de chaque étape, sans épreuve. CONTINUER reprend la partie. |
| 17 déc. | **Les épreuves jouables** | Les trois épreuves se jouent du début à la fin, dessinées par code, et s'enchaînent avec leurs disquettes. La chambre accueille et fait partir. |
| 20 déc. | **La coupe** | Images et musiques en place. Une épreuve qui ne se finit pas encore passe à `null` dans `SCENES` : le fil la saute. |
| 22 déc. | **Le jeu entier** | La fin est là. Le pilote de test joue tout le fil sans erreur. |
| 23 déc. | **La recette** | Mathieu joue tout, sur PC et sur Android. On corrige. |
| 24 déc. | **Le gel** | Plus rien ne se fusionne dans `main`, sauf une correction qui bloque le jeu. |
| 25 déc. | **Noël** | Pierre joue. |

## 7. Ce qu'on attend de Mathieu

| Pour le | Quoi |
| --- | --- |
| 12 déc. | Valider la partie 2 (ou la corriger). Valider les trois lignes de la voix des passages ([docs/etangs.md](docs/etangs.md), [docs/plaine.md](docs/plaine.md), [docs/evasion.md](docs/evasion.md), « Le passage »). |
| 12 déc. | Regarder l'ébauche de la chambre ([docs/hub.md](docs/hub.md), « L'ébauche ») : on la garde, ou on la refait ? |
| 13 et 14 déc. | Essayer la glisse des étangs (D1) et la plaine dessinée par code (B2). Dire si c'est agréable. |
| 14 au 18 déc. | Faire les images avec Gemini ou Canva, d'après les prompts écrits par B3, C2 et D3. L'ordre de la partie 8. |
| 17 déc. | **La fin** : la proposition de la partie 3, corrigée ou réécrite. Et le générique : y en a-t-il un, que dit-il ? |
| 19 et 20 déc. | Faire écouter les musiques à Gemini, comme pour la route ([docs/composer.md](docs/composer.md)). |
| 23 déc. | Jouer le jeu entier, sur PC et sur Android. Noter tout ce qui gêne. |

Les questions des documents d'épreuve qui ne bloquent pas Noël attendent janvier. Celles qui comptent pour Noël, avec le choix fait sans réponse :

| Question | Sans réponse, on fait |
| --- | --- |
| Des patins, ou des bottes, aux étangs ? | Des patins. |
| Le chalet au bout de la plaine : le même que celui de la lettre ? | Oui. |
| Les ruines au loin, dans la plaine : le château de Saarburg ? | Oui. |
| Les méchants restent des silhouettes à chapeau jusqu'au bout ? | Oui. |
| La toupie dans la chambre ? | Oui, sur le tapis. |

## 8. Les images, dans l'ordre

Une image manquante ne bloque rien : chaque épreuve a ses dessins faits par code. Mais les images font le cadeau. On les demande dans l'ordre de ce qu'on voit le plus longtemps.

1. **Le dinosaure** (plaine) : la marche en six poses, le bâillement, couché. On le voit cinq minutes.
2. **La navette** (vol) : droite, monte, descend, penche, le looping.
3. **L'enfant en patins** (étangs) : huit directions, la pirouette.
4. **Les décors de la plaine**, en bandes.
5. **Les décors du vol**, en bandes.
6. **Les cinq étangs**, vus de dessus.
7. **La chambre** : la toupie, les traces (si l'ébauche est gardée, le reste est fait).
8. **Les ombres** de la plaine, **les jouets volants** du vol.
9. **Les deux sur la balançoire, de dos** (la fin).

Chaque session qui écrit des prompts les met dans [docs/prompts-gemini.md](docs/prompts-gemini.md), une partie par épreuve (R : la plaine ; S : le vol ; T : les étangs ; U : la fin).

## 9. Les règles de ces deux semaines

Avant toutes les autres : **la règle la plus importante** ([CLAUDE.md](CLAUDE.md)). En filigrane, le jeu console l'enfant, et à travers lui l'adulte qui joue ; il lui apporte ce qu'il aurait dû recevoir. Chaque session dit, à la fin, ce que l'enfant reçoit dans ce qu'elle a fait.

Puis celles de [PLAN_FIL.md](PLAN_FIL.md), « Pour la session qui arrive », plus quatre :

1. **`main` marche toujours.** Chaque session fusionne un jeu jouable. Une épreuve pas finie n'est pas dans `SCENES`.
2. **Mesurer chaque écran.** Le temps de calcul d'une image reste sous 6 ms sur PC. Aucune fonction appelée pour chaque pixel ne doit jeter de la mémoire. La route faisait des petits gels pour cette raison (corrigé le 9 décembre 2026). La mesure se fait comme pour la route : le temps de chaque image et la mémoire jetée, dans le navigateur sans fenêtre.
3. **Pas de design nouveau sans Mathieu.** On fait ce qui est écrit. Une idée nouvelle va dans « Après Noël ».
4. **Le 24 décembre, on ne touche plus à rien**, sauf pour réparer.

## 10. Après Noël

Dans cet ordre, sauf avis de Mathieu :

1. **Le parc, à jouer** : la partie à deux sur la balançoire ([docs/parc.md](docs/parc.md)). La fin y gagne une vraie partie avant la balançoire.
2. **Le relais** ([docs/relais.md](docs/relais.md)). La voix redevient nette grâce à lui, et non plus à l'étape 2.
3. **La forteresse, à pied** ([docs/evasion.md](docs/evasion.md), partie A).
4. **Le chalet** ([docs/chalet.md](docs/chalet.md)), s'il est amusant après deux réglages.
5. **Les bonus** : le juke-box du poste, les jouets ouverts, la route à deux, le téléphone penché, les mots de passe entre frères, la station de l'épreuve finie sur le poste de la voiture.

Une épreuve ajoutée après Noël prend sa place dans le fil. Une partie gardée retombe juste : la sauvegarde garde le nom de la halte, pas son rang.

## 11. Le message pour ouvrir une session

À coller tel quel, en changeant le nom de la session :

> Lis `CLAUDE.md`, puis `PLAN_NOEL.md`, `PLAN_FIL.md` et `docs/progression.md`. Tu fais la **session B2** de `PLAN_NOEL.md`, et seulement elle. Lis le document de son épreuve. Avant de coder, dis-moi en cinq lignes ce que tu vas faire et ce que tu attends de moi. Garde en tête la règle la plus importante de `CLAUDE.md`. À la fin, dis ce que l'enfant reçoit dans ce que tu as fait, mesure l'écran, note « faite » dans la colonne « État » de la partie 5 de `PLAN_NOEL.md`, mets à jour le document de l'épreuve et fusionne dans `main`.
