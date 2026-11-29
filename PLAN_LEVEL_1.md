# Plan du premier niveau : la ville, la nuit

Écrit le 29 novembre 2026, à la demande de Mathieu. Aucun fichier de code n'est modifié par ce plan.

## En bref

Peter vient de lire la lettre. Il cherche dans Saarburg la grande maison où l'enfant était enfermé.
Le niveau se joue en vue subjective, case par case, comme les jeux de rôle Amiga du début des années 90.
Peter a un inventaire. Il parle aux habitants : un gros plan fixe, une question, plusieurs réponses.
Deux dangers : des corbeaux, et un chien au fond d'une ruelle.
Dans la pièce où l'enfant était retenu, un vieux chat en peluche. Peter le touche : il est projeté dans le « hub » du jeu, une chambre d'enfant (à concevoir plus tard).

Durée visée : dix à quinze minutes. Une carte d'environ 16 × 12 cases, trois habitants, cinq objets.

Droits : on reprend le genre et les sensations. Aucun nom, image, musique ou texte d'Ishar ou de Dungeon Master.

## 1. Ce qui existe, ce qui manque

### L'architecture actuelle

Le jeu n'a pour l'instant que des séquences à regarder. La seule commande est « un appui pour passer ».
Chaque écran suit le même modèle, et le niveau le reprend tel quel :

| Brique | Où | Rôle |
| --- | --- | --- |
| Logique sans Phaser, testée | `src/ouverture/`, `src/marche/`, `src/bouteille/`… | Tout le calcul et toute l'image. Un dossier par écran. |
| Écran Phaser, très mince | `src/scenes/*.ts` | Lit les images, lit les commandes, appelle `rendu.dessiner(t, pixels)`, joue les sons. |
| Image | un tampon RGBA de 320 × 256 | Rempli par le code, posé sur un canevas. Pas d'objets Phaser à l'écran. |
| Rythme | `PasFixe` (`src/core/pasFixe.ts`) | 50 pas par seconde. |
| Couleurs | `indexer`, `EcranAnime` (`src/gfx/cycle.ts`), `copper.ts` | Images en registres de palette, cycles, ciel copper. |
| Images qui bougent | `src/gfx/lutin.ts`, `npm run couches` | Les lutins : des poses tirées de planches, avec leurs points nommés. La règle depuis le 29 novembre 2026 : tout ce qui bouge est en images. |
| Vectoriel | `src/vectoriel/moteur.ts` | Réservé à la lettre de l'enfant. Ses clés d'animation (`aCle`) servent partout. |
| Texte | `src/gfx/font.ts`, `glyphs.ts` | Police 5 × 7 dans des cases de 6 × 12 : 53 lettres par ligne. |
| Manette | `pollPads()` (`src/input/gamepad.ts`) | Croix, sticks, boutons, toutes manettes confondues. |
| Son | `audio` (`src/audio/audio.ts`), `musique` (`src/audio/music.ts`) | Bruitages calculés, modules `.mod`, fondus, `attenuer`. |
| Hasard | `generateur(graine)` (`src/ouverture/neige.ts`) | Générateur à graine. |
| Tests | `tests/*.test.ts`, `tests/couleurs.ts` | Logique, et 256 couleurs au plus par ligne sur chaque écran. |

### Ce qui n'existe pas encore

La demande parle des systèmes « joueur, caméra, collisions, UI ». Ils ne sont pas dans le dépôt : ce niveau les crée.
Le plan les range pour qu'ils resservent aux mondes suivants :

- **Commandes de jeu** (clavier, manette, tactile ramenés à une liste d'actions) : `src/input/actions.ts`, commun à tout le jeu.
- **Hasard à graine** : sorti de `src/ouverture/neige.ts` vers `src/core/hasard.ts`, commun.
- **Inventaire** : `src/jeu/inventaire.ts`, commun (Peter le garde d'un monde à l'autre).
- **Joueur, caméra, collisions, interface du niveau** : `src/ville/`, propres à ce niveau.

### Le principe du niveau

Toute la partie tient dans un état (`EtatDeLaVille`) et une fonction : `avancer(etat, action)`, appelée à chaque pas fixe.
Elle rend la liste des événements du pas (« bruit de pas », « le corbeau plonge », « passe à la musique de danger »).
L'écran Phaser joue ces événements. La logique ne connaît ni Phaser, ni le son, ni l'horloge de l'écran.
Une suite d'actions enregistrée rejoue donc toujours la même partie : les tests jouent le niveau du début à la fin.

## 2. Le niveau

### L'histoire jouée

Elle s'appuie sur [docs/histoire.md](docs/histoire.md). Les choix de Mathieu sont dans la partie 6.

1. Peter est sur le quai, la lettre en main. Devant la cascade, plusieurs grandes maisons. Laquelle ?
2. Sur la place, les habitants répondent à ses questions. Montrer la lettre ouvre de nouvelles réponses.
3. La maison est celle de la fenêtre de l'intro (décidé par Mathieu le 29 novembre 2026). Ses volets sont clos. Sa porte sur la rue est condamnée. On entre par la cour, au fond d'une ruelle.
4. Au fond de la ruelle, le chien. Il mord fort. On ne le bat pas : on l'apaise.
5. Les corbeaux harcèlent Peter dans la rue haute. Ils aiment ce qui brille : leur nid garde un objet utile.
6. La cour, la porte, l'escalier, la pièce. Une fenêtre à barreaux, la cascade derrière. Sur le lit, le vieux chat en peluche.
7. Peter touche le chat : noir, puis le hub.

### Les lieux

La grille exacte est le premier travail de l'étape 1. Elle respecte ce schéma :

```
            Rue de la fonderie ── le fondeur de cloches
                   │
 Quai (départ) ── Pont de la cascade ── Place du marché ── Rue haute (corbeaux, nid)
                   │                        │
        la grande maison              la marchande
        (porte condamnée)                   │
                                        Ruelle (chien) ── Cour ── porte ── la pièce
```

La Sarre borde le quai : un garde-corps, on ne passe pas.

### Les objets

| Objet | Où | À quoi il sert |
| --- | --- | --- |
| La lettre | Dans l'inventaire dès le début | Se relit. Se montre aux habitants. |
| Boules de neige | Tas de neige, à volonté, six au plus | Chassent les corbeaux. Font reculer le chien une seconde. |
| Une pièce | Dans le nid des corbeaux | S'échange chez la marchande. |
| Une saucisse | Chez la marchande, contre la pièce | Apaise le chien. |
| Une clé | Donnée par le fondeur, quand il a vu la lettre | Ouvre la porte de la cour. |

### Les habitants

Sans prénom, comme l'enfant : « la marchande », « le fondeur », « le veilleur ».

- **La marchande** (place) : situe la maison aux volets clos. Vend la saucisse. Offre un chocolat chaud, qui rend la vie.
- **Le fondeur de cloches** (rue de la fonderie) : se souvient de l'hiver 1986. Donne la clé à qui lui montre la lettre.
- **Le veilleur** (pont) : met en garde contre le chien et les corbeaux. Explique la ruelle.

### Les ennemis

- **Corbeaux** (trois) : perchés, ils plongent sur Peter quand il passe à deux cases. Un coup de bec : 1 point de vie sur 12. Deux boules de neige, et le corbeau s'envole pour de bon. Le dernier laisse le nid libre.
- **Le chien** : il ne quitte pas la ruelle. Une morsure : 4 points, toutes les 1,2 seconde, à une case. Une boule de neige le fait reculer un instant, sans plus. La saucisse le calme : il se couche, le passage est libre.
- **Défaite** : l'écran rouge « Guru Meditation » prévu par [docs/conception.md](docs/conception.md), puis retour sur la place, vie pleine, inventaire gardé.

### L'écran

```
 ┌──────────────────────────────┬─────────┐
 │                              │ boussole│   vue : 224 × 152, en (8, 8)
 │        la vue de Peter       │ ↰  ↑  ↱ │   colonne de droite : 72 pixels
 │                              │ ←  ↓  → │   six flèches de 24 × 24 (tactile)
 │                              │ vie     │
 │                              │ en main │
 ├──────────────────────────────┴─────────┤
 │ inventaire : huit cases de 24 × 24     │   bas : 88 pixels
 │ journal : quatre lignes de texte       │
 └────────────────────────────────────────┘
```

En dialogue, le gros plan de l'habitant prend le haut (320 × 160). En bas : sa réplique sur trois lignes, puis quatre réponses au plus.

### Les commandes

| Action | Clavier (par place de touche, AZERTY ou QWERTY) | Manette | Tactile |
| --- | --- | --- | --- |
| Avancer, reculer | Flèches haut et bas, ou Z et S | Croix ou stick | Flèches à l'écran |
| Tourner | Flèches gauche et droite, ou A et E | Croix ou stick | Flèches à l'écran |
| Pas de côté | Q et D | L1 et R1 | Flèches à l'écran |
| Agir (parler, prendre, ouvrir) | Espace ou Entrée | Bouton du bas | Toucher la vue |
| Se servir de l'objet en main | F | Bouton de gauche | Toucher la case « en main » |
| Choisir un objet | 1 à 8 | Bouton du haut, puis croix | Toucher une case |
| Choisir une réponse | Haut, bas, Entrée, ou 1 à 4 | Croix, bouton du bas | Toucher la réponse |

### L'image

- **La vue.** Une grille de cases. Peter voit trois cases devant lui, deux de chaque côté. Les façades sont des images, projetées par le code en trapèzes, au plus proche pixel : aucune couleur nouvelle. Pas de plafond : un ciel copper, des étoiles, la neige qui tombe.
- **La palette.** La vue reprend la palette de la marche (`assets/marche/marche.palette.json`, 200 couleurs). Les maisons de `assets/marche/` servent donc tout de suite de façades. Les images nouvelles se convertissent avec `--palette`.
- **Le lointain.** Les façades s'assombrissent par tramage (`bayer`, `src/gfx/palette.ts`) vers un bleu nuit de la palette.
- **Ce qui bouge** est en images, selon la règle du projet : des lutins (`src/gfx/lutin.ts`), pose par pose, tirés de planches (`npm run couches`). Corbeaux, chien, habitants vus dans la rue, boule de neige lancée, icônes des objets. Tous avec la palette de la marche. Plus loin, le lutin est réduit au plus proche pixel.
- **Les gros plans** des habitants et la pièce de l'enfant sont des images fixes, chacune avec sa palette (200 couleurs au plus).
- **Le chat en peluche.** C'est Minou, le chat en peluche du frère de Mathieu quand il était petit. D'après la photo retouchée donnée par Mathieu (`assets/sources/chat-peluche.jpg`) : pelage gris anthracite ; plastron, museau et bout des pattes gris clair ; grands yeux jaunes ; queue dressée. Dans le jeu il est vieux et usé.

### La musique

Deux modules nouveaux, composés par code, dans l'esprit des musiques d'ambiance des jeux de rôle de 1993-1995 : lents, sombres, des nappes graves, peu de mélodie.

- `music/ville-la-nuit.mod` : l'exploration. Nappes et basse profonde (`assets/sotb/`), flûte lointaine, cloche rare.
- `music/ville-danger.mod` : même tonalité, même tempo, percussions sourdes. Il prend le relais en fondu quand un ennemi attaque, et rend la main après.

## 3. Les étapes

Six étapes. Chacune se fusionne seule dans `main` sans casser le jeu publié.
Jusqu'à l'étape 6, on entre dans le niveau par l'adresse terminée par `?ville`. L'intro ne change pas.
À chaque étape : `npm run typecheck`, `npm test`, `npm run build`, puis une capture d'écran regardée à l'œil (`?test&ville`).
Chaque étape tient à jour `docs/ville.md`, `CLAUDE.md` (« Où sont les choses ») et la partie 6 de ce plan.

### Étape 1 : la carte et l'état de la partie

Sans image ni écran. Tout se vérifie par les tests.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/core/hasard.ts` | créer | `generateur(graine)`, sorti de la neige. |
| `src/ouverture/neige.ts` | modifier | Importe `generateur` depuis `src/core/hasard.ts` et le réexporte. |
| `src/ville/carte.ts` | créer | La grille en texte, les types de case (rue, façade, eau, porte, tas de neige, nid), les lieux nommés, `caseEn(x, y)`, `franchissable(etat, x, y)`. |
| `src/ville/etat.ts` | créer | `EtatDeLaVille` (place et direction de Peter, vie, mode, drapeaux, journal, graine, compteur de pas), `etatDeDepart()`. |
| `docs/ville.md` | créer | Le niveau : carte, règles, images, à faire. |
| `tests/ville-carte.test.ts` | créer | Voir les critères. |

Critères de validation :

- La grille fait 16 × 12 cases au plus ; toutes les lignes ont la même longueur ; aucun signe inconnu.
- La carte est fermée : aucune case de rue ne touche le bord.
- Depuis le départ, un parcours atteint la place, le pont, la rue haute, la fonderie et l'entrée de la ruelle.
- La cour n'est atteinte que par la case du chien ; la pièce, que par la porte de la cour.
- `etatDeDepart()` rend deux états égaux ; le même générateur à graine rend la même suite.
- Les tests de l'ouverture passent toujours (la neige n'a pas changé).

### Étape 2 : se déplacer, voir, les commandes

Le premier écran jouable : on se promène dans la ville vide.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/input/actions.ts` | créer | `Action` (avancer, reculer, tourner, pas de côté, agir, se servir, choix 1 à 8…). `lireLesActions(touches, manette, toucher)` : une action par appui, répétition toutes les 0,2 s si on tient. Sans Phaser. |
| `src/ville/deplacement.ts` | créer | `avancer(etat, action)` pour le mode « marche » : un pas dure 0,16 s, collisions avec les façades, l'eau, les portes fermées ; événements « pas dans la neige », « choc ». |
| `src/ville/vue.ts` | créer | La caméra : les cases vues depuis une place et une direction, de la plus lointaine à la plus proche ; le trapèze de chaque face à l'écran. |
| `src/ville/interface.ts` | créer | Les rectangles de l'écran (vue, flèches, cases, journal) et `zoneEn(x, y)` pour le tactile et la souris. |
| `src/ville/rendu.ts` | créer | `RenduDeLaVille.dessiner(etat, fraction, pixels)` : ciel copper, sol, façades projetées, tramage du lointain, neige, cadre, boussole, flèches, journal. |
| `src/ville/facades.ts` | créer | Quelle image pour quel type de façade ; projection mise en mémoire au chargement. |
| `src/scenes/VilleScene.ts` | créer | L'écran mince : tampon, `PasFixe`, lecture des commandes, sons des événements. |
| `src/audio/audio.ts` | modifier | Bruitages calculés : `pasDansLaNeige()`, `choc()`. |
| `src/scenes/BootScene.ts` | modifier | Avec `?ville`, démarre `ville`. |
| `src/main.ts` | modifier | Ajoute `VilleScene` à la liste. |
| `assets/sources/`, `assets/ville/` | créer | Façades manquantes (mur de ruelle, porte, garde-corps du quai), sol. Converties avec la palette de la marche. |
| `docs/prompts-gemini.md` | modifier | Les prompts de ces images. |
| `tests/ville-deplacement.test.ts`, `tests/ville-rendu.test.ts`, `tests/actions.test.ts` | créer | Voir les critères. |

Critères de validation :

- Avancer contre une façade ou l'eau ne déplace pas Peter et rend l'événement « choc ».
- Quatre quarts de tour ramènent à la direction de départ ; avancer puis reculer ramène à la case de départ.
- Une suite d'actions enregistrée mène du quai à la place, deux fois de suite au même état.
- La vue ne liste jamais une case cachée par une façade plus proche.
- L'image fait 320 × 256, sans pixel vide, avec 256 couleurs au plus par ligne (`tests/couleurs.ts`), sur vingt places de la carte.
- Clavier, manette et tactile donnent la même action pour le même geste ; une touche tenue se répète.
- À l'œil : captures depuis le quai, le pont et la place ; essai au clavier, à la manette et au doigt sur un téléphone Android.

### Étape 3 : les objets et l'inventaire

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/jeu/inventaire.ts` | créer | Huit cases, objets empilables (boules de neige), `ajouter`, `retirer`, `possede`, objet en main. Commun à tout le jeu. |
| `src/ville/objets.ts` | créer | La liste des objets du niveau, leur nom, leur icône de 24 × 24 (un lutin), où ils se trouvent. |
| `src/ville/agir.ts` | créer | L'action « agir » selon la case devant Peter : prendre de la neige, fouiller le nid, ouvrir une porte avec la clé, relire la lettre. |
| `src/ville/etat.ts`, `deplacement.ts` | modifier | L'inventaire dans l'état ; une porte ouverte devient franchissable. |
| `src/ville/rendu.ts`, `interface.ts` | modifier | Les huit cases, l'objet en main, les objets visibles dans la vue, la lettre relue en plein écran (texte de `src/bouteille/lettre.ts`). |
| `src/audio/audio.ts` | modifier | Bruitages : prendre un objet, clé dans la serrure, porte. |
| `tests/inventaire.test.ts`, `tests/ville-objets.test.ts` | créer | Voir les critères. |

Critères de validation :

- La lettre est dans l'inventaire au départ et ne peut pas en sortir.
- Les boules de neige s'empilent jusqu'à six ; la septième est refusée, avec un mot dans le journal.
- Une neuvième sorte d'objet est refusée sans rien perdre.
- La porte de la cour reste fermée sans la clé, s'ouvre avec, et le reste.
- Le nid ne se fouille pas tant qu'un corbeau le garde (drapeau posé à la main dans le test, avant l'étape 5).
- Chaque icône tient dans 24 × 24 et l'écran garde 256 couleurs au plus par ligne.
- À l'œil : capture de l'inventaire plein, et de la lettre relue.

### Étape 4 : les habitants et les dialogues

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/jeu/dialogue.ts` | créer | Le moteur : des nœuds (réplique, réponses), des conditions (objet possédé, drapeau), des effets (donner, prendre, poser un drapeau, rendre la vie). Commun à tout le jeu. |
| `src/ville/habitants.ts` | créer | Les trois habitants : leur case, leur lutin dans la rue, leur dialogue. |
| `src/ville/renduDuDialogue.ts` | créer | Le gros plan, la réplique qui s'écrit lettre à lettre, les réponses, le curseur ; un clignement d'yeux (une seconde image des yeux). |
| `src/ville/etat.ts`, `agir.ts`, `rendu.ts` | modifier | Mode « dialogue » ; « agir » devant un habitant l'ouvre ; la silhouette dans la vue. |
| `src/scenes/VilleScene.ts`, `BootScene.ts` | modifier | Chargement des gros plans ; choix au clavier, à la manette, au doigt. |
| `assets/sources/`, `assets/ville/` | créer | Trois gros plans (Canva ou Gemini), convertis en 320 × 160, chacun avec sa palette. |
| `docs/prompts-gemini.md` | modifier | Les prompts des gros plans. |
| `tests/dialogue.test.ts`, `tests/ville-habitants.test.ts` | créer | Voir les critères. |

Critères de validation :

- Chaque dialogue a une sortie ; aucun nœud n'est hors d'atteinte ; aucune réponse ne mène à un nœud absent.
- Chaque réplique tient en trois lignes de 53 lettres ; chaque nœud a quatre réponses au plus ; tous les signes sont dans la police.
- La réponse « montrer la lettre » n'apparaît que chez qui elle sert ; le fondeur ne donne la clé qu'une fois.
- La pièce disparaît quand la saucisse arrive ; sans pièce, pas de saucisse.
- Aucun texte ne contient de prénom pour l'enfant, ni « Pierre » ; le jeu dit « tu ».
- Pendant un dialogue, Peter ne bouge pas et le temps des ennemis s'arrête.
- L'écran de dialogue garde 256 couleurs au plus par ligne.
- À l'œil : capture de chaque gros plan avec sa première réplique.

### Étape 5 : les corbeaux, le chien, la vie

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/ville/ennemis.ts` | créer | Les états d'un corbeau (perché, plonge, remonte, parti) et du chien (dort, grogne, mord, recule, calmé) ; leur minutage en pas fixes ; le hasard par la graine de l'état. |
| `src/ville/combat.ts` | créer | Lancer une boule de neige (ligne droite, trois cases), toucher, perdre de la vie, donner la saucisse, mode « défaite » puis reprise sur la place. |
| `src/ville/lutins.ts` | créer | Les poses du corbeau (perché, plonge, remonte) et du chien (dort, grogne, mord, couché), leur minutage, leur taille à trois distances. |
| `assets/sources/`, `assets/ville/` | créer | Les planches du corbeau et du chien, sur fond magenta, converties par `npm run couches` avec la palette de la marche. |
| `src/ville/etat.ts`, `deplacement.ts`, `agir.ts`, `rendu.ts` | modifier | Ennemis dans l'état ; le chien bloque sa case ; la barre de vie ; l'éclair rouge du coup reçu. Depuis le 29 novembre 2026, la défaite a son propre écran, avec sa musique et sa neige ([docs/defaite.md](docs/defaite.md)). |
| `src/audio/audio.ts` | modifier | Bruitages : croassement, battement d'ailes, grognement, aboiement, boule de neige qui s'écrase. Calculés, ou enregistrements CC0 par `npm run bruitages`. |
| `src/scenes/VilleScene.ts` | modifier | Sons des événements ; vibration de la manette (`rumble`) au coup reçu ; bascule de la musique si elle est là. |
| `tests/ville-ennemis.test.ts` | créer | Voir les critères. |

Critères de validation :

- Un corbeau perché ne plonge que si Peter est à deux cases au plus ; deux boules de neige le font partir pour de bon.
- Les trois corbeaux partis, le nid se fouille et rend la pièce.
- Le chien ne sort jamais de la ruelle ; il mord à une case, pas à deux.
- Sans saucisse, la case du chien ne se franchit pas ; avec, il se couche et ne mord plus.
- Aller au chien sans rien, sans reculer, mène à la défaite en moins de dix secondes ; la reprise se fait sur la place, vie pleine, inventaire gardé.
- La même graine et les mêmes actions donnent le même combat, coup pour coup.
- La vie ne passe jamais sous zéro ni au-dessus de douze.
- À l'œil : captures du corbeau qui plonge, du chien qui grogne, du chien couché, de l'écran de défaite.

### Étape 6 : la pièce, le chat en peluche, la sortie

L'étape qui branche le niveau sur le jeu.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/ville/piece.ts` | créer | Mode « pièce » : une vue fixe, des zones à toucher (la fenêtre à barreaux, le lit, le chat), un curseur pour le clavier et la manette ; le fondu final. |
| `src/ville/renduDeLaPiece.ts` | créer | L'image de la pièce, la cascade derrière les barreaux (cycle de couleurs), le chat, l'éclat quand on le touche. |
| `src/ville/etat.ts`, `deplacement.ts`, `rendu.ts` | modifier | Franchir la porte de la cour mène à la pièce ; mode « fini ». |
| `src/scenes/HubScene.ts` | créer | Un écran d'attente : noir, « À suivre ». La chambre d'enfant viendra plus tard. |
| `src/scenes/VilleScene.ts` | modifier | À la fin : `scene.start('hub')`. |
| `src/scenes/BouteilleScene.ts` | modifier | Après le noir de la lettre : `scene.start('ville')` au lieu du studio. |
| `src/scenes/BootScene.ts`, `src/main.ts` | modifier | Image de la pièce ; `HubScene` dans la liste. |
| `assets/sources/`, `assets/ville/` | créer | La pièce (image fixe, sa palette) ; le chat en peluche, détouré sur fond magenta (`scripts/detourer.mjs`), avec la palette de la pièce. |
| `docs/histoire.md`, `docs/bouteille.md`, `docs/ville.md`, `CLAUDE.md` | modifier | Le fil de l'histoire, la suite de la bouteille, les nouveaux dossiers. |
| `tests/ville-piece.test.ts`, `tests/ville-partie.test.ts` | créer | Voir les critères. |

Critères de validation :

- La pièce ne s'atteint qu'avec la clé, le chien calmé et la porte ouverte.
- Toucher la fenêtre ou le lit écrit une ligne dans le journal ; seul le chat termine le niveau.
- Le chat se choisit au doigt, à la souris, au clavier et à la manette.
- **La partie entière** : une suite d'actions enregistrée va du quai au chat (lettre montrée, clé reçue, corbeaux chassés, pièce, saucisse, chien, cour, pièce, chat) et finit en mode « fini ». Rejouée, elle donne le même état.
- Une partie qui oublie la saucisse ou la clé ne peut pas finir.
- L'écran de la pièce garde 256 couleurs au plus par ligne.
- À l'œil : la séquence complète, de la fin de la lettre au hub, sur PC et sur Android.

## 4. À côté des étapes : la musique

Elle ne dépend d'aucune étape et peut se faire en parallèle. Sans elle, le niveau joue en silence.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/music/ville.ts` | créer | Les deux morceaux, avec `SongBuilder` et les instruments de `assets/sotb/`, `assets/sons/` et des disquettes ST. |
| `scripts/exporter-musique.ts` | modifier | Écrit `music/ville-la-nuit.mod` et `music/ville-danger.mod`. |
| `music/README.md` | modifier | Les deux morceaux, leurs voies, leurs instruments. |
| `src/scenes/VilleScene.ts` | modifier | `musique.jouer(...)` à l'entrée et aux événements de danger. |
| `tests/musique.test.ts` | modifier | Voir les critères. |

Critères de validation :

- Les deux modules se relisent sans perte et produisent du son dans le lecteur.
- Chacun garde au moins 10 % de son énergie sous 150 Hz, comme le test du « Sapin ».
- Même tonalité et même tempo : le passage de l'un à l'autre ne jure pas.
- Aucune mélodie d'un jeu existant. À l'oreille : avis de Mathieu.

## 5. Les images à commander

Avec Canva ou Gemini, puis `npm run images`. Les originaux vont dans `assets/sources/` et n'y sont pas retouchés.

| Image | Étape | Taille à l'écran | Palette |
| --- | --- | --- | --- |
| Mur de ruelle, porte de cour, porte condamnée, garde-corps du quai, sol | 2 | façades d'environ 110 × 180 | celle de la marche — **faites avec Canva et gardées le 29 novembre 2026** |
| Le tas de neige, vu dans la rue (dessiné par code en attendant) | 3 | environ 0,8 case de large | celle de la marche |
| La marchande, le fondeur, le veilleur, en gros plan | 4 | 320 × 160 | une par image |
| La pièce de l'enfant | 6 | 320 × 256 | la sienne |
| Planches sur fond magenta : icônes des cinq objets (étape 3), habitants en pied (étape 4), corbeau et chien (étape 5) | 3, 4, 5 | icônes de 24 × 24, personnages d'environ 60 de haut | celle de la marche |
| Le chat en peluche, d'après `assets/sources/chat-peluche.jpg`, sur fond magenta | 6 | environ 40 × 50 | celle de la pièce |

La photo de Minou est dans le dépôt, avec l'accord de Mathieu : `assets/sources/chat-peluche.jpg`. Elle sert de modèle au chat du jeu.

### Avec le connecteur Canva

La session de développement peut fabriquer elle-même les images, si le connecteur Canva est branché. La méthode est dans `CLAUDE.md` (« Images ») :

1. Écrire le prompt dans `docs/prompts-gemini.md`, avant de générer.
2. Générer l'image, la poser seule sur une page Canva, exporter cette page en PNG. Une page à la fois.
3. Ranger l'original dans `assets/sources/`, sans le retoucher, puis convertir (`npm run images` ou `npm run couches`).
4. Montrer l'image convertie à Mathieu, dans l'écran du jeu. Il juge à l'œil : l'image n'est gardée qu'avec son accord.

Règles pour ce niveau :

- Les personnages et les objets se demandent sur fond magenta uni.
- Chaque prompt reprend le style des images de la marche, pour que la ville reste la même.
- Peter et l'enfant gardent leurs traits (`docs/conception.md`) ; le chat suit la photo de Minou.
- Si le connecteur n'est pas branché, ou si une image ne convient pas : un remplacement dessiné par code, et l'image s'ajoute à la liste à commander. Une étape n'attend jamais une image pour être testée.

## 6. Décidé par Mathieu

Le 29 novembre 2026. Plus aucune question ouverte : le développement peut commencer à l'étape 1.

- **La maison** est celle de la fenêtre de l'intro. La pièce de l'enfant est derrière cette fenêtre.
- **Le chat en peluche** est Minou, celui de son frère quand il était petit. Sa photo retouchée est dans le dépôt.
- **Le nom de Minou** n'apparaît pas dans le jeu, comme le nom de l'enfant. Le chat se reconnaît à l'œil.
- **L'époque.** La ville est celle de 2026. La pièce est restée comme en 1986.
- **Les habitants** : la marchande, le fondeur de cloches, le veilleur.
- **Le chien** s'apaise avec une saucisse. On ne le bat pas, on ne le blesse pas.
- **Les corbeaux** s'envolent pour de bon après deux boules de neige. Personne n'est tué.
- **Le déplacement** se fait case par case, avec un glissement court (0,16 s).
- **La défaite** : écran « Guru Meditation », puis reprise sur la place, vie pleine, inventaire gardé.
- **Les images de l'étape 2** (29 novembre 2026) : les cinq images faites avec Canva (mur de ruelle, porte de la cour, porte condamnée, garde-corps, sol) sont gardées.
- **Recycler les images déjà faites** (29 novembre 2026) : dans la vue, le château et les collines au loin, les toits de la vieille ville au loin, la façade à la grande fenêtre de l'intro pour la grande maison, le grand sapin de la marche sur la place.
- **Pas de fente entre les bâtiments** (29 novembre 2026) : on ne doit pas voir le décor entre deux maisons voisines.
- **Les images de l'étape 3** (29 novembre 2026) : gardées. Les icônes de la boule de neige, de la pièce, de la saucisse et de la clé (Canva), l'icône de la lettre, le tas de neige et le nid avec sa pièce puis vide (Gemini).
- **Les images de l'étape 4** (29 novembre 2026) : gardées. Les gros plans de la marchande (Canva), du fondeur et du veilleur (Gemini), les mêmes yeux fermés pour le clignement (Gemini), les trois habitants en pied (Gemini).
- **Les images de l'étape 5** (29 novembre 2026) : gardées. Les planches du corbeau, du chien et de la boule de neige (Gemini).
- **Les images de l'étape 6** (29 novembre 2026) : gardées. La pièce de l'enfant et Minou, les yeux ouverts et fermés (Gemini). La séquence entière a été essayée sur iPhone : elle fonctionne.
