# Le bois de la fenêtre et l'écran titre refait

> **État au 21 décembre 2026** : à faire. Brief écrit à la demande de Mathieu, pour Antigravity.

Le brief du chantier, pour l'agent qui le mène (Antigravity).

Pour lancer l'agent : « Lis PLAN_FENETRE.md dans le dépôt mromain-dev/noel-saarburg et mène le chantier, lot par lot. »

## Avant tout

Tu travailles sur le dépôt GitHub `mromain-dev/noel-saarburg` : « This Old Dream », un jeu hommage aux jeux Amiga, en TypeScript avec Phaser 4. L'écran est en 456 × 256.

Lis dans cet ordre : [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [docs/moteur.md](docs/moteur.md), [docs/effets.md](docs/effets.md), [docs/ecran-titre.md](docs/ecran-titre.md), [docs/ouverture.md](docs/ouverture.md), [docs/prompts-gemini.md](docs/prompts-gemini.md) (parties R et AA), [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md). Regarde aussi [docs/ville-habillage.png](docs/ville-habillage.png) : c'est le style visé.

Les règles de CLAUDE.md s'appliquent toutes. Une passe avant les autres : le jeu console l'enfant. Rien de ce que tu ajoutes ne doit faire peur, punir ou humilier.

Tout s'écrit en français : code, commentaires, documents, messages de commit. Phrases courtes.

Pour ce chantier seulement, tu génères les images, tu les convertis et tu touches au code. La règle de COMMANDES_IMAGES.md (« l'agent ne convertit pas, ne code pas ») ne s'applique pas ici.

## Ce que veut Mathieu

Trois choses, sur l'écran titre (`MenuScene`) :

1. **Le bois de la fenêtre** dans le style du cadre de l'écran de la ville : un bois chaud sculpté, des moulures d'or, du houx, de petites étoiles dorées. Il remplace le bois actuel, calculé par le code (`src/ouverture/cadre.ts`).
2. **La ville dans la nuit derrière la vitre**, et de la buée seulement au coin des carreaux. Aujourd'hui, à l'écran titre, le givre couvre toute la vitre.
3. **Un menu refait**, qui se lit bien sur la ville éclairée.

Ce que l'enfant reçoit ici : une pièce chaude, un bois doré autour de la nuit froide. La buée dit qu'il fait bon dedans. Dehors, la ville veille, toutes fenêtres allumées. Rien ne se dit : cela se voit.

## Ce qui ne bouge pas

- **Les carreaux**, au pixel près : `CARREAUX` et `carreauxDesCotes` (`src/ouverture/carreaux.ts`). Le givre, le titre, l'empreinte de la main, le reflet et le garçon en dépendent. Les 33 carreaux restent, ceux des côtés aussi : la ville et le château se voient sur toute la largeur. Le bois se refait dans l'espace qu'il occupe déjà.
- **La vue** (`assets/ouverture/saarburg-vide.png`) et sa palette, le garçon, les reflets, le porteur.
- **L'intro** : son minutage, sa musique, son givre, le titre écrit au doigt. Elle ne change que de bois, puisque c'est la même fenêtre.
- **Les textes du menu** (`src/menu/menu.ts`), ses commandes, ses durées, la veille d'une minute.
- **Les quatre règles fixes** : 456 × 256, 256 couleurs au plus par ligne pour le pixel art, le pas de 1/50 de seconde, le hasard à graine.

Les places du bois, en pixels de l'écran (456 de large) :

| Quoi | Où |
| --- | --- |
| Les colonnes de carreaux | x : 2-31, 35-62, 69-101, 107-143, **158-298** (le grand carreau), 313-349, 355-388, 394-421, 427-454 |
| Les rangées des carreaux de côté | y : 8-46, 52-92, 98-200, 207-248 ; le grand carreau : 8-248 |
| Les petits bois | 4 à 7 pixels de large |
| Les deux grands montants | x 143-158 et 298-313 (15 pixels) |
| La traverse du haut, l'appui du bas | y 0-8 et 248-256 (8 pixels) |

## Git

- Crée la branche `fenetre-bois` depuis `main` à jour. Un commit par sujet, avec un message qui dit ce qui change pour le joueur. Pousse la branche après chaque lot.
- **Ne fusionne jamais dans `main`** : `main` est publié automatiquement. Mathieu décide de la fusion.
- D'autres sessions travaillent sur `main`. Avant chaque lot, fusionne `main` dans ta branche et règle les conflits.
- **Le calendrier.** Le jeu est offert le 25 décembre, et gelé dès le 24 ([PLAN_NOEL.md](PLAN_NOEL.md)). Pour être dans le cadeau, le chantier doit être fini et vérifié le 23 décembre au matin. Sinon, il attendra après Noël. Rien ne presse au point de casser le jeu.

## Lot 1 : les images

Les commandes 25 et 26 de [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md), prompts de la partie AA de [docs/prompts-gemini.md](docs/prompts-gemini.md).

1. AA1, la fenêtre entière : `assets/sources/fenetre-bois-gemini.jpg`. Joindre `assets/sources/ville-interface-cadre-gemini-16x9.jpg`.
2. AA2, les ornements à part, seulement si ceux de AA1 se perdent une fois réduits à la taille du jeu : `assets/sources/fenetre-ornements-gemini.jpg`. Joindre AA1.

Copier le prompt en entier. Vérifier avec la liste « À vérifier ». Trois essais au plus. Ranger l'image sans la retoucher. Un commit par image.

## Lot 2 : le bois dans le jeu

**Le script.** `scripts/bois-fenetre.ts`, lancé par `npm run fenetre`, sur le modèle de `scripts/interface-ville.ts`. Il lit AA1 (et AA2 si elle est là), vérifie sa taille, et écrit `assets/ouverture/bois.png` : 456 × 256, transparent sur les 33 carreaux, opaque partout ailleurs.

**La recomposition.** Gemini ne tombe jamais pile sur les carreaux du jeu : on prend des morceaux de son image et on les pose aux places du tableau plus haut.

- **Les petits bois** (4 à 7 pixels) : trop fins pour une image réduite telle quelle. Leur profil, d'un bord à l'autre, reprend celui de AA1 : la moulure dorée, le bois et son fil, l'ombre. Les teintes et le fil du bois sont pris sur AA1. La lumière reste celle d'aujourd'hui : un filet clair en haut et à gauche de chaque carreau, un filet sombre en bas et à droite. `couleurDuCadre` (`src/ouverture/cadre.ts`) sait déjà de quel côté touche un carreau : reprends cette logique.
- **Les croisements** : l'étoile dorée de AA1 (ou de AA2), réduite à 5 à 7 pixels.
- **Les deux grands montants** (15 pixels) : la guirlande sculptée de AA1, réduite à 15 de large et répétée de haut en bas. Prise en deux moitiés, depuis ses deux bouts, qui se rejoignent au milieu, comme les moulures de la ville. Un brin de houx en haut de chacun, si la place le permet.
- **La traverse du haut et l'appui du bas** (8 pixels) : pris sur AA1.
- **Les deux bords de l'écran** (2 pixels) : du bois sombre.

Un ornement reste sur le bois : il ne déborde jamais sur le verre. La neige, les ondes de minuit et le givre ne sont dessinés que sur le verre (`pixelLibre`, `src/ouverture/neige.ts`).

**Les couleurs.** Le bois se convertit sur la palette de la fenêtre (`assets/ouverture/saarburg.palette.json`) : elle a déjà les bruns et les ors de la ville. Il est avivé à moitié (`eclat` 0,5), comme le cadre de la ville : à plein, le bois tire sur l'orange et prend le pas sur la vue. Le houx peut ajouter douze teintes au plus, écrites dans `assets/ouverture/bois.palette.json`. Toujours 256 couleurs au plus par ligne : les tests le vérifient.

**Le code.**

- `BootScene` charge `bois.png` ; `construireLaFenetre` (`src/scenes/fenetre.ts`) le passe à `RenduDeLaFenetre` (`src/ouverture/rendu.ts`), qui le pose à la place de `cadreDeLaFenetre()`, au centre (`cadre`) comme sur les côtés (`cadreGrand`).
- Garde `cadreDeLaFenetre()`, le bois fait par le code, pour le cas où l'image manque.
- Les tests lisent `bois.png` comme ils lisent déjà `saarburg-vide.png`. Celui de `tests/ouverture.test.ts` qui permet `COULEURS_CADRE` permet désormais les couleurs du bois.

**Captures** : l'intro (`#fenetre`, à 4 s, 20 s et 58 s) et l'écran titre (`#titre`), avant et après.

## Lot 3 : la buée au coin des carreaux

Sur l'écran titre seulement. L'intro ne change pas.

**Ce qu'on voit.**

- L'intro finit comme avant : le givre plein, le titre écrit au doigt.
- Quand le menu apparaît, le givre fond en une seconde et demie et se retire dans les coins de chaque carreau. Il ne reste que de la buée : dense dans le coin, elle s'efface vers le milieu. Derrière, la ville dans la nuit : les fenêtres allumées, la cascade, le sapin, la neige qui tombe.
- En haut du grand carreau, la buée reste en bande derrière le titre. Les lettres restent lisibles : on voit la nuit et le sapin à travers, comme aujourd'hui. Le bas de la bande s'efface doucement.
- L'empreinte de la main redevient de la buée sur le verre clair, comme à 26 s de l'intro (`empreinte() === 'buee'`).
- La buée respire à peine, sur plusieurs secondes. Jamais de clignotement.
- À la sortie (JOUER, REVOIR L'INTRO), la buée regagne tout le carreau, puis le givre couvre tout, dans le temps d'aujourd'hui (`DUREES.sortie`). La suite ne change pas.

**D'abord, les brouillons.** Lis [docs/effets.md](docs/effets.md). Ajoute `buee` à `npm run brouillons` : cinq variantes côte à côte, qui bougent, posées sur la vraie fenêtre (le bois neuf, la ville) :

1. la forme du givre actuel, arrêtée dans les coins (`etatGivre` à un niveau fixe, vers 0,35), en trame, dans les trois blancs du givre ;
2. un voile par table de correspondance, comme la brume (`src/gfx/brume.ts`) : chaque teinte de la ville a sa teinte embuée, avec quelques teintes réservées ;
3. la 2, avec la frange cristalline du givre au bord (`BORD`) ;
4. la 2, avec une goutte qui glisse de temps en temps ;
5. le vrai mélange (une transparence lisse), en repère.

Garde par défaut celle qui se lit le mieux. Mets une capture de chacune dans le rapport : Mathieu tranchera à l'œil.

**Le code.**

- `src/ouverture/buee.ts`, testé. La buée suit le contrat des effets (`src/gfx/effets.ts`) : le pas de 1/50 de seconde, le hasard à graine, jamais `Math.random`.
- `dessiner()` (`src/ouverture/rendu.ts`) prend un réglage de plus : la part de givre qui reste, de 1 (le givre plein) à la buée des coins. L'écran titre le fait varier (`src/menu/rendu.ts`). L'intro passe 1 : rien ne change pour elle.
- Les teintes réservées de la buée comptent dans la ligne. Toujours 256 au plus.
- Le test « n'écrit que dans le grand carreau » (`tests/menu.test.ts`) compare le menu à la fenêtre de l'écran titre : sa fenêtre de référence est désormais celle avec la buée.
- Le temps de calcul : l'écran titre ne doit pas coûter plus de 2 ms de plus par image. Mesure-le avec la recette, en téléphone.

## Lot 4 : le menu, lisible sur la ville

Aujourd'hui, le menu écrit des lettres bleu nuit sur le givre blanc, et le choix en cours bat entre deux rouges. Sur la ville éclairée et la cascade, il ne se lira plus. Il se refait dans l'esprit de la ville, toujours dans le grand carreau.

Deux variantes, à comparer à l'œil par l'adresse : `?menu=cartouches#titre` et `?menu=buee#titre`.

- **A, les cartouches** (par défaut). Chaque choix dans son cartouche, comme ceux de la boussole de la ville : fond bleu nuit (`#0b053a`, `#21164d`), filet doré d'un pixel (`#e29e19`), bouts arrondis, lettres `#eeeeff`. Le choix en cours s'allume comme un bouton enfoncé de la ville : lettres d'or (`#fec71b`), une lueur chaude au cœur du cartouche, les deux marques `>` et `<`. Il respire doucement au lieu de clignoter. Entre deux cartouches, on voit la cascade.
- **B, la buée épaisse.** La buée s'épaissit derrière le menu, comme une haleine sur la vitre, aux bords tramés. Lettres bleu nuit ; le choix en cours en rouge et or.

Pour les deux :

- L'invite (« ENTRÉE : CHOISIR »…) et le pied (« INFINITE MEGA STARS », ou les deux lignes de l'iPhone) se lisent aussi : un cartouche plus fin, ou un liseré sombre d'un pixel autour des lettres. L'invite clignote encore, sans disparaître.
- Le titre ne bouge pas.
- Toutes les teintes viennent de la palette de la fenêtre (`plusProche`, `src/menu/rendu.ts`) : un test le vérifie.
- Les zones à toucher suivent les choix dessinés (`zonesDesOptions`, à recaler si l'écart change). Le survol à la souris, la manette, le clavier et le doigt marchent comme avant.
- Avec une partie gardée, il y a quatre choix (CONTINUER en premier) : tout tient au-dessus de l'empreinte (`BAS_DU_MENU < HAUT_DE_L_EMPREINTE`).

## Vérifier, à chaque lot

- `npm run typecheck`, `npm test`, `npm run build`.
- Les captures, dans un navigateur sans fenêtre, adresse terminée par `?test` (912 × 512, l'écran agrandi deux fois) : `#titre` avec trois choix puis quatre (une partie gardée) ; `#fenetre` à 4 s, 20 s et 58 s ; `?tactile#titre` ; un téléphone en paysage.
- `npm run build && npm run recette -- --appareil tous` : l'écran titre, sans erreur, et sa mesure.
- Les deux questions de CLAUDE.md : qu'est-ce que l'enfant reçoit ici ? Le joueur le ressent-il, sans qu'on le lui dise ?

## À la fin

- Mets à jour : [docs/ecran-titre.md](docs/ecran-titre.md) (« L'écran titre », « Couleurs », « Fichiers »), [docs/ouverture.md](docs/ouverture.md) (« Images » : le bois), la partie AA de [docs/prompts-gemini.md](docs/prompts-gemini.md) (ce qui a été reçu, la conversion), [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md) (l'état), [CLAUDE.md](CLAUDE.md) (la commande `npm run fenetre` ; `assets/ouverture/bois.png` et `src/ouverture/buee.ts` dans « Où sont les choses »), et l'état en tête de ce fichier.
- Pousse la branche `fenetre-bois`. Ne fusionne pas.
- Le rapport à Mathieu : ce qui est fait ; les captures avant et après ; les cinq brouillons de la buée ; les deux menus ; ce qui reste à trancher.
