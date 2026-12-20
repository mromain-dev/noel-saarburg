# Plan de Noël : un jeu entier pour le 25 décembre 2026

Écrit le 10 décembre 2026, à la demande de Mathieu. **Jusqu'au 25 décembre, ce plan passe avant [PLAN_FIL.md](PLAN_FIL.md).**
Le design de chaque niveau ne change pas : il est dans son document ([docs/progression.md](docs/progression.md) et les six épreuves). Ce plan dit ce qu'on fait d'ici Noël, dans quel ordre, et ce qu'on garde pour après.

## 0. La dernière semaine : finir le jeu (point du 19 décembre)

Écrit le 19 décembre 2026, à la demande de Mathieu (« un plan pour terminer le jeu »).
**Cette partie passe avant les parties 5 et 6.** Le calendrier a glissé d'une semaine : le passage au 16/9 a pris la place des épreuves. Le reste du plan ne change pas.

### Où on en est

Les 689 tests passent. Le jeu publié se joue de la bouteille au chat, puis la route d'une traite, puis « À suivre ».

| Morceau | Fait | Reste pour Noël |
| --- | --- | --- |
| Studio, intro, écran titre, bouteille, ville, défaite | tout, en 16/9 | rien |
| Le passage (la disquette) | tout | rien |
| La route | les cinq étapes, la radio, la voix ; dans le fil, une étape à la fois, la voix hachée à l'étape 1 (N1, 19 déc.) | rien |
| La plaine | tout (logique, écran, images, neige qui tombe, lueurs, musique, défaite, fin mise en scène, pilote complet, dans `SCENES`, N2, 19 déc.) | rien |
| Le vol | tout (logique, écran, toutes les images de Gemini, la lune et l'aube, la neige, la cabine éclairée, musique et looping, la fin dans la lumière, dans `SCENES`, N7, 20 déc.) | rien |
| Les étangs | refaits en losange le 20 déc. (Mathieu : « c'est de l'isométrique en 2D ») : 3 tableaux à plusieurs hauteurs, les chenaux, les 13 étoiles, Peter et sa lanterne, la vue d'ensemble de la fin, les bruitages ; un joueur de test les finit ; le décor, Peter et l'enfant en losange de Gemini (Z2, Z3) ; dans `SCENES` après l'étape 3 (N8, 20 déc.) ; la valse des étangs (N9, 20 déc.) | rien |
| La chambre | trois petites images (les sièges, deux traces) ; l'ébauche de Canva ; en image fixe au regard du passage, ses couleurs qui reviennent (N10, 20 déc.) | la chambre jouable (janvier) |
| La fin | une proposition (partie 3) | le texte de Mathieu, puis tout |

### Le principe : trois paliers

Tout faire en six jours n'est pas sûr. On construit donc par paliers. **Chaque palier est un jeu entier, publié.** Si le temps manque, on s'arrête au palier d'avant : Pierre a quand même un jeu qui se finit.

| Palier | Visé le | Le jeu de Noël, à ce palier |
| --- | --- | --- |
| **1. Le jeu entier, sûr** | lundi 21 | La bouteille, la ville, la route étape par étape, **la plaine** (disquette 2), la dernière étape, **la fin**. |
| **2. Le vol** | mardi 22 | En plus : **le vol**, après la dernière étape (disquette 3). C'est la grande musique du jeu. |
| **3. Les étangs** | mardi 22 au soir | En plus : **les étangs**, après l'étape 3. Les disquettes se recomptent seules : 2, 3, 4. |

Le vol passe avant les étangs : sa logique est faite et testée, sa navette est dessinée, et sa musique est la plus importante du jeu (partie 4). Les étangs ont encore leur carte à inventer.

### La chambre pour Noël : proposée en version courte

La chambre jouable demande quatre sessions (A3 à A6). Elles prendraient la place des étangs.
**Proposé** : pas de chambre jouable à Noël. Au passage d'une épreuve vers la route, le regard de trois secondes montre la chambre en image fixe (l'ébauche de Canva), et les couleurs reviennent par un fondu de palette (partie 4, un seul brouillon). La chambre jouable, ses jouets et son poste viennent en janvier, en premier.

### Les sessions, jour par jour

Une session fait une ligne, et seulement elle. Les lignes d'un même jour avancent en même temps, chacune dans ses dossiers.

| Session | Jour | Ce qu'elle fait | Dépend de | État |
| --- | --- | --- | --- | --- |
| N1 | sam. 19 – dim. 20 | **La route dans le fil** (lot 2, PLAN_ROUTE.md étape 11) : `uneSeule`, l'étape finie rend `etape-finie`, `halteFinie(this, 'route-N')` ; la voix hachée à l'étape 1, nette ensuite. | | **faite** (19 déc.) |
| N2 | sam. 19 – dim. 20 | **La plaine finie** : la fin mise en scène (étape 6 : le dinosaure se couche en rond, le chalet, le sourire) ; la neige qui tombe ; la lueur de la lanterne si le temps le permet ; un pilote de test qui finit la plaine ; sa ligne dans `SCENES`. | | **faite** (19 déc.) |
| N3 | sam. 19 – dim. 20 | **Le vol à l'écran** (C2) : `EvasionScene`, `#evasion`, le décor dessiné par code en bandes, les poses de la navette en images ; les prompts du décor (partie S, écrite en partie X de `docs/prompts-gemini.md`). | | **faite** (19 déc.) |
| N4 | sam. 19 – lun. 21 | **La musique du vol** (E1) : la Sarre, les sapins, le ciel, le looping ; elle cite l'air de la route. | | **faite** (20 déc.) |
| N5 | dim. 20 – lun. 21 | **Les étangs, la carte** (D2, réduite) : trois étangs (le petit, le grand, celui de la lune), treize étoiles, les chenaux ; un joueur de test les ramasse toutes. | | **faite** (20 déc.) |
| N6 | lun. 21 | **La fin** (A7, courte) : `FinScene` et `src/fin/` ; elle remplace « À suivre ». Elle finit par **le générique** : les captures des jeux de l'époque, une à une, chacune créditée (partie 3, plan 5). **Fin du palier 1.** | N1, N2 ; la réponse de Mathieu | **en partie** (20 déc.) : le générique est fait (`GeneriqueScene`, `src/generique/`) et joue la halte « fin » ; restent `FinScene` et ses plans 1, 3 et 4, puis le générique au bout |
| N7 | lun. 21 – mar. 22 | **Le vol fini** (étapes 3 à 5, sessions C3 et C4) : le ciel et l'aube, la neige, le looping, la musique, la fin, `halteFinie(this, 'evasion')`, sa ligne dans `SCENES`. **Palier 2.** | N3, N4 | **faite** (20 déc.) |
| N8 | lun. 21 – mar. 22 | **Les étangs finis** (étapes 3 à 6, réduites, sessions D3 et D4) : l'écran complet, les traits des patins, l'enfant en images, la vue d'ensemble de la fin, le son, sa ligne dans `SCENES`. **Palier 3.** | N5 | **faite** (20 déc.) : tout l'écran refait en losange, les images de Gemini (Z0 à Z3), sa ligne dans `SCENES` |
| N9 | lun. 21 | **La musique des étangs** (E3). | | **faite** (20 déc.) : « La valse des étangs », en do majeur, dans l'esprit de Martin Walker (Spindizzy Worlds), elle cite l'air de la route en majeur ; pas encore écoutée par Gemini |
| N10 | mar. 22 | **Le regard sur la chambre** : l'image fixe et le fondu de palette dans le passage (si Mathieu dit oui). | | faite (20 déc.) : `src/passage/regard.ts`, `assets/chambre/` |
| N11 | mar. 22 au soir | **La recette** (F1) : un test qui joue tout le fil, de la ville à la fin, sans erreur ; la mesure de chaque écran sur PC et en téléphone ; les 256 couleurs par ligne ; le jeu publié vérifié. | tout | **faite** (20 déc.) : [docs/recette.md](docs/recette.md) ; le jeu se joue en entier sans erreur, compilé et publié ; la ville en téléphone (13 images par seconde), allégée le même jour : 21 images par seconde ([docs/ville.md](docs/ville.md), « La ville allégée ») |
| N12 | mer. 23 | **Les corrections** (F2) des retours de Mathieu. D'abord, si elle saccade encore sur son Android : la ville en téléphone, déjà allégée le 20 décembre ([docs/recette.md](docs/recette.md), « Ce que la recette a trouvé »). | N11 | à faire |

### Le calendrier serré

| Date | Jalon |
| --- | --- |
| dim. 20 au soir | La route s'arrête au bout de chaque étape. La plaine se finit et entre dans le fil. Le vol se voit à l'écran. |
| lun. 21 au soir | **Palier 1** publié : le jeu entier, de la bouteille à la fin, avec la plaine. |
| mar. 22 à 20 h | **La coupe.** Une épreuve qui ne se finit pas encore repasse à `null` dans `SCENES`. Le jeu reste entier. |
| mar. 22 au soir | La recette par le test du fil entier. |
| mer. 23 | Mathieu joue tout, sur PC et sur Android. On corrige. |
| jeu. 24 | **Le gel.** Plus rien dans `main`, sauf une correction qui bloque le jeu. |
| ven. 25 | Pierre joue. |

### Ce qu'on attend de Mathieu, et ce qu'on fait sans réponse

| Pour le | Question | Sans réponse, on fait |
| --- | --- | --- |
| dim. 20, midi | Les trois paliers, et le vol avant les étangs ? | Oui. |
| dim. 20, midi | La chambre : en image fixe au regard, et jouable en janvier ? | Oui. |
| dim. 20, soir | **La fin** : la proposition de la partie 3, ou une autre ? | La partie 3, raccourcie : plan 1 (le ciel du vol, ou l'aube de la plaine si le vol n'est pas prêt), plan 3 (le parc et la balançoire, d'après `hub-parc-canva.png` et `hub-balancoire-gemini.jpg`), plan 4 (Saarburg, le sapin), plan 5 (le générique, sur la musique de l'intro, « O Tannenbaum » : son fichier s'appelle `sapin-de-saarburg.mod`). Le plan 2 attend la chambre. |
| dim. 20 | Un générique ? | **Décidé par Mathieu le 20 décembre** : oui, avec plein de captures des jeux de l'époque. |
| lun. 21, midi | Les captures et les photos du générique, dans `assets/sources/generique/`, et le tableau des lignes (voir [assets/generique/README.md](assets/generique/README.md)). | Le générique défile avec des cadres vides à la place des images manquantes. |
| lun. 21 | Essayer la plaine finie et le vol à l'écran. Dire si c'est agréable. | On garde les réglages. |
| lun. 21 | Les images du décor du vol (partie S) et des étangs vus de dessus (partie T), si elles arrivent. | Les dessins faits par code. |
| mar. 22 | Écouter la musique du vol, la faire écouter à Gemini. | On la garde telle quelle. |
| mer. 23 | Jouer tout le jeu, sur PC et sur Android. Noter ce qui gêne. | |

### Ce qui part en janvier, en plus de la partie 10

- La chambre jouable (A3 à A6), son juke-box, le jeu fini qui ouvre les jouets (partie 2, point 6).
- Ce qui serait coupé à la coupe du 22 : les étangs, ou le vol.
- Dans la plaine : le grand qui vient par l'arrière, si N2 manque de temps.
- Aux étangs : les deux étangs et les étoiles retirés, la brume.

### Les règles de cette semaine

En plus de la partie 9 :

1. **Une épreuve n'entre dans `SCENES` que si elle se finit** : un pilote de test la joue jusqu'à `halteFinie`, et elle se joue au clavier, à la manette et au doigt.
2. **Fusionner le jour même.** Avant de pousser, fusionner `main` dans sa branche : plusieurs sessions touchent `fil.ts`, `BootScene.ts`, `main.ts` et `depart.ts`. Garder les deux ajouts.
3. **Rien de neuf.** Pas de nouvel effet, pas de nouvelle mécanique. On finit ce qui est écrit.
4. **La règle la plus importante** ([CLAUDE.md](CLAUDE.md)) se vérifie à la recette, épreuve par épreuve : qu'est-ce que l'enfant reçoit ici ? La plaine : une nuit sans peur. Le vol : être libre, et piloter. Les étangs : le droit de jouer (on ne peut pas y perdre). La fin : ne plus être seul.

Pour ouvrir une de ces sessions : le message de la partie 11, en écrivant « la **session N3** de la partie 0 de `PLAN_NOEL.md` ».

## En bref

- **Le 19 décembre, la partie 0 fixe la dernière semaine** : trois paliers, chacun un jeu entier.
- **Le 25 décembre, Pierre joue un jeu entier**, de la bouteille à la fin. Il dure environ quarante minutes.
- **Trois épreuves pour Noël**, choisies par Mathieu le 10 décembre : les étangs gelés, la plaine, l'évasion (le vol seul).
- **Avec elles** : le passage entre les niveaux, la route étape par étape, la chambre, et la fin.
- **Après Noël**, en mises à jour : le relais, le chalet, le parc à jouer, la forteresse à pied, et les bonus.
- **Rien ne peut casser le jeu.** Le fil saute une halte qui n'a pas d'écran. Une épreuve pas finie le 20 décembre est retirée du fil : le jeu reste entier.
- **Il faut environ vingt-six sessions** en quinze jours. Elles avancent sur cinq pistes en même temps.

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
| 10 | **L'évasion, le vol** | 4 | **faite** (20 déc., N7) | [docs/evasion.md](docs/evasion.md), partie B |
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
| 5 | Le générique (décidé par Mathieu le 20 décembre) : il défile de bas en haut, sur trois colonnes invisibles. À gauche, la capture d'un jeu de l'époque ; au centre, des rôles imaginaires, comme un vrai générique ; à droite, la photo d'un développeur, 30 lignes plus bas que la capture. Le détail : [assets/generique/README.md](assets/generique/README.md). Puis le noir. | La musique de l'intro, « O Tannenbaum » (`sapin-de-saarburg.mod`) : elle revient à la fin. | les captures et les photos de Mathieu, `assets/generique/` |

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

Le 19 décembre, la partie 0 reprend ce tableau en sessions N1 à N12 : c'est elle qui compte désormais.

Cinq pistes avancent en même temps, chacune dans ses dossiers ([PLAN_FIL.md](PLAN_FIL.md), « Les fichiers communs »). Une session fait une ligne de ce tableau, et seulement elle.

| Session | Piste | Ce qu'elle fait | Dépend de | Visée | État |
| --- | --- | --- | --- | --- | --- |
| A1 | Le fil | Lot 1 : le passage, la disquette, `fil.ts`, CONTINUER | | 11 déc. | **faite** (10 déc.) |
| A2 | Le fil | Lot 2 : la route étape par étape, la voix | A1 | 12 déc. | **faite** (19 déc., session N1) |
| A3 | Le fil | Chambre, étapes 1 et 2 | | 13 déc. | à faire |
| A4 | Le fil | Chambre, étape 5 : arriver, partir, le regard | A1, A3 | 15 déc. | à faire |
| A5 | Le fil | Chambre, étapes 3 et 4 : les images, la fenêtre | A3 | 17 déc. | à faire |
| A6 | Le fil | Chambre, étape 6 simplifiée : la voix du poste | A4 | 18 déc. | à faire |
| A7 | Le fil | La fin (`FinScene`) | A5 ; le texte de Mathieu | 21 déc. | à faire |
| B1 | La plaine | Étape 1 : la logique | | 11 déc. | **faite** (10 déc.) |
| B2 | La plaine | Étape 2 : l'écran dessiné par code, `#plaine` | B1 | 13 déc. | **faite** (10 déc.) |
| B3 | La plaine | Étape 3 : le ciel, la lumière, la neige ; écrire ses prompts d'images | B2 | 15 déc. | à faire |
| B4 | La plaine | Étapes 4 et 6 : les images, la fin | B3 ; les images | 18 déc. | images faites (13 déc.) ; la fin : N2 |
| C1 | Le vol | Étape 1 : la logique | | 11 déc. | **faite** (10 déc.) |
| C2 | Le vol | Étape 2 : l'écran dessiné par code, `#evasion` ; écrire ses prompts | C1 | 13 déc. | **faite** (19 déc., session N3) |
| C3 | Le vol | Étape 3 : le ciel, l'aube, la neige | C2 | 15 déc. | **faite** (20 déc., session N7) |
| C4 | Le vol | Étapes 4 et 5 : les images, le looping, la fin | C3 ; les images | 18 déc. | **faite** (20 déc., session N7) |
| D1 | Les étangs | Étape 1 : la glisse, et un écran d'essai à régler avec Mathieu | | 12 déc. | **faite** (10 déc.) |
| D2 | Les étangs | Étape 2 : les étangs, les étoiles, la glace mince | D1 | 14 déc. | à faire |
| D3 | Les étangs | Étape 3 : l'écran complet, les traits, la vue d'ensemble ; écrire ses prompts | D2 | 16 déc. | à faire |
| D4 | Les étangs | Étapes 4 à 6 : la lumière, les images, la fin | D3 ; les images | 19 déc. | à faire |
| E1 | La musique | Le vol : la grande musique | | 15 déc. | **faite** (20 déc., session N4) |
| E2 | La musique | La plaine | | 16 déc. | **faite** (13 déc.) |
| E3 | La musique | Les étangs | | 17 déc. | **faite** (20 déc., N9) |
| E4 | La musique | La chambre | | 18 déc. | à faire |
| E5 | La musique | Les retouches après l'écoute | E1 à E4 | 20 déc. | à faire |
| F1 | La recette | Le jeu entier par le pilote de test ; la mesure de chaque écran sur PC et sur téléphone | tout | 21 déc. | à faire |
| F2 | La recette | Les corrections des retours de Mathieu | F1 | 23 déc. | à faire |

La musique de chaque épreuve a sa propre piste : composer demande des écoutes, qui ne doivent pas bloquer l'image. La musique n'entre dans l'épreuve qu'à sa dernière session (B4, C4, D4) ou à E5.

## 6. Le calendrier

Remplacé le 19 décembre par le calendrier serré de la partie 0.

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
