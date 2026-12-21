# Le moteur du jeu

Ce jeu a son propre moteur, écrit pour lui. Phaser ne fait que la plomberie. Tout le reste est à nous : l'horloge, le hasard, l'image façon Amiga, les effets, le son, les commandes.

C'était comme ça à l'époque : chaque studio Amiga avait son moteur maison. Ici aussi, parce qu'aucun moteur moderne ne donne tout fait le copper, les cycles de couleurs ou les modules à quatre voies.

Cette page sert à tout agent qui travaille sur le jeu (Claude, Antigravity, Gemini…). Elle dit ce qu'est chaque pièce et où elle se trouve. Les règles du projet sont dans [CLAUDE.md](../CLAUDE.md).

## En bref

- **Phaser** (4.2.1) charge les images, met l'image finale à l'écran, écoute le clavier et le doigt, et passe d'un écran à l'autre. C'est tout.
- **Notre moteur** calcule chaque pixel de l'image, fait avancer la logique, joue la musique et lit les commandes.
- **Tout est testé sans Phaser.** Les tests dessinent les images et rejouent les parties dans Node.

## Comment marche un écran

Chaque écran suit le même patron. Exemple le plus simple : `src/scenes/GuruScene.ts`.

1. **La logique vit à part**, sans Phaser, dans son dossier (`src/guru/`, `src/ville/`, `src/route/`…). Elle tient en deux choses : un état (des données simples) et une fonction qui le fait avancer d'un pas.
2. **L'écran Phaser** (`src/scenes/`) crée un canvas de 456 × 256 et le donne à Phaser comme texture (`textures.addCanvas`). Il n'y a qu'une seule image à l'écran.
3. **À chaque image de l'écran**, l'horloge `PasFixe` fait avancer la logique par pas de 1/50 de seconde. Puis le rendu écrit les pixels dans le canvas.
4. **Les commandes** (clavier, manette, doigt) sont lues à chaque pas et ramenées à une liste d'actions. La logique ne voit que ces actions.

La conséquence est importante : **les mêmes entrées donnent toujours la même partie**. Une partie se rejoue dans un test, image par image.

## Les pièces du moteur

### Le cœur (`src/core/`, `src/config.ts`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Taille et rythme | `src/config.ts` | `W` × `H` = 456 × 256 (le 320 × 256 de l'Amiga élargi au 16/9), le pas `PAS` de 1/50 s, `COULEURS_MAX` (256 par ligne), `COULEURS_DECOR` (200). |
| Horloge | `src/core/pasFixe.ts` | Fait avancer la logique par pas fixes, quelle que soit la fréquence de l'écran (60, 120, 144 Hz). |
| Hasard | `src/core/hasard.ts` | Un générateur à graine (xorshift 32 bits). La même graine rend la même suite. Jamais `Math.random` dans la logique. |
| Agrandissement | `src/core/cadrage.ts`, `src/core/cadre.ts` | Agrandit l'image par un nombre entier : des pixels nets, tous de la même taille. Quand la manette à l'écran est montrée, la pose dans les bandes de chaque côté de l'image si elles font 100 pixels au moins, sinon dessous (téléphone debout, tablette), sinon par-dessus le jeu ; l'image ne rapetisse jamais, écran couché. Les calculs sont dans `cadre.ts`, testés. |
| Premier écran | `src/core/depart.ts` | Lit la fin de l'adresse (`#ville`, `#route`, `#guru`…) pour ouvrir un écran directement. |

### L'image façon Amiga (`src/gfx/`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Palette | `palette.ts` | Couleurs de l'Amiga 1200 (AGA) : 16 millions de teintes, 256 au plus par ligne pour le pixel art. |
| Copper | `copper.ts` | Change une couleur d'une ligne à l'autre : ciels en dégradé, eau. |
| Cycle de couleurs | `cycle.ts` | Fait tourner quelques couleurs : l'eau coule, les lumières clignotent, sans redessiner l'image. |
| Lutins | `lutin.ts` | Les images qui bougent (personnages, objets), posées par leurs points nommés (les pieds, la main, le goulot). |
| Police | `font.ts`, `glyphs.ts` | Une police en pixels 5 × 7, avec les accents du français. |
| Contrat des effets | `effets.ts` | Tout effet calculé se dessine en deux couches (derrière et devant les personnages), avec un hasard à graine. |
| Neige | `neige.ts` | L'effet modèle : trois plans de flocons et un vent qui respire. |
| Brume | `brume.ts` | Un voile en paliers, sans damier. |
| Lumière | `lumiere.ts` | Simule le relief : chaque pixel reçoit une direction, la lampe l'éclaire plus ou moins. |
| Relief | `relief.ts` | Les creux, la parallaxe, la neige qui tient sur les rebords, les ombres. |

La méthode pour faire un nouvel effet est dans [effets.md](effets.md).

### Le moteur vectoriel (`src/vectoriel/`)

Des polygones et des traits recalculés à chaque image, des clés d'animation et un montage de plans. Depuis le 11 décembre 2026, il a sa place partout où il est plus juste qu'une image, ou quand Mathieu le demande. Il sert à la lettre de l'enfant (l'écriture, les dessins au crayon), au numéro et à l'étoile que l'enfant trace sur l'étiquette de la disquette (`src/passage/etiquette.ts`), à la disquette en trois dimensions et à la main de l'enfant qui dessine, en polygones (`src/passage/disquette3d.ts`, `src/passage/main.ts`), et à quelques effets, comme les ronds dans l'eau.

### Le son (`src/audio/`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Format des modules | `mod/format.ts` | Lit et écrit les `.mod` de ProTracker : 4 voies, échantillons 8 bits. Ils s'ouvrent dans OpenMPT ou MilkyTracker. |
| Lecteur | `mod/replayer.ts`, `mod/player.ts` | Joue les modules comme la puce Paula de l'Amiga, dans un AudioWorklet (le son est calculé à part du jeu). |
| Compositeur | `mod/builder.ts` | Un petit langage pour écrire la musique par code, comme dans un tracker. |
| Instruments | `mod/instruments.ts`, `mod/echantillons.ts`, `mod/disquettes.ts`, `mod/sotb.ts` | Sons calculés, enregistrements libres (CC0), disquettes ST, instruments de Shadow of the Beast (avec autorisation). |
| Sortie et musique | `audio.ts`, `music.ts` | La sortie commune, les bruitages, les fondus enchaînés entre deux morceaux. |

Les partitions sont dans `src/music/`. `npm run musique` les écrit en `.mod` dans `music/`. Le jeu charge les `.mod` tout faits. Méthode : [composer.md](composer.md).

### Les commandes (`src/input/`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Actions | `actions.ts` | Clavier, manette et doigt ramenés à une seule liste d'actions. Le clavier se lit par place de touche : AZERTY et QWERTY jouent pareil. |
| Conduite | `conduite.ts` | Ce qui est tenu (volant, accélérateur, frein), pour la route. |
| Manettes | `gamepad.ts` | Xbox, PlayStation, Switch Pro, MFi et les autres. `pollPads()` y ajoute la manette à l'écran. |
| Manette à l'écran | `manetteAEcran.ts`, `manetteAEcranPage.ts` | Pour jouer au doigt sans clavier ni manette : une croix et des boutons dessinés en gros pixels dans les bandes noires, à côté de l'image. Chaque épreuve dit ce qu'elle montre (`DISPOSITIONS`) et l'appelle au début de son `create()` (`montrerLaManetteAEcran`). Elle se lit comme une vraie manette : la logique ne change pas. Elle se montre sur téléphone et tablette, ou au premier toucher ; une touche du clavier ou une vraie manette la cachent. Les doigts posés sur elle ne vont pas au jeu. `?tactile` dans l'adresse la montre à la souris, pour l'essayer sur ordinateur. Depuis le 12 décembre 2026, elle est faite d'images (`assets/manette/`, `npm run manette`, voir [prompts-gemini.md](prompts-gemini.md), partie S) : une croix de bois dans un anneau de laiton, aux flèches de glace, dont la branche tenue s'enfonce et s'éclaire (deux à la fois pour une diagonale) ; pour les courses, les deux touches gauche et droite de l'interface de la ville ; des boutons de verre sertis de laiton, rubis pour le principal, puis saphir, sapin, givre, qui s'enfoncent et s'allument par-dessous. Les mots, en or cerné de nuit, restent écrits par le code. Tant que les images ne sont pas chargées, elle est dessinée par code. |
| Plein écran | `fullscreen.ts` | Sur ordinateur, Android et iPad. |
| Pause | `src/scenes/pause.ts`, `src/scenes/PauseScene.ts`, `src/pause/` | Chaque épreuve appelle `brancherLaPause` dans son `create()`. Échap ou P, Start sur la manette, le bouton pause de la manette à l'écran (deux barres à côté du flocon, qui tient le bouton Start), ou la page qui se cache mettent l'épreuve en pause : l'écran de la pause passe devant, avec CONTINUER et ÉCRAN TITRE. Le son est figé (`audio.mettreEnPause`, le contexte audio suspendu) : la musique reprend au même endroit. Le jeu ne reprend que les mains libres : un bouton encore tenu ne part pas dans le jeu. |

### Les outils de jeu (`src/jeu/`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Dialogues | `dialogue.ts` | Un graphe de répliques et de réponses, avec conditions et effets. |
| Inventaire | `inventaire.ts` | Les huit cases de Peter, gardées d'un monde à l'autre. |
| Progression | `progression.ts` | L'ordre des haltes et où en est le joueur. |
| Sauvegarde | `sauvegarde.ts` | La partie gardée dans le navigateur. Le jeu marche aussi sans stockage. |

### La chaîne d'images (`scripts/`)

Les images de départ (Gemini, Canva) passent par nos scripts. Ils les réduisent en 320 × 256 ou 456 × 256, choisissent la palette, avivent les couleurs, détourent le fond magenta, relèvent les points des lutins et calent les cartes de relief. Les commandes sont listées dans [CLAUDE.md](../CLAUDE.md).

## Les quatre règles que le moteur garantit

Elles sont fixes et vérifiées par les tests (`tests/`) :

1. **La résolution** : 456 × 256 (le 320 × 256 de l'Amiga, élargi au 16/9), agrandie par un nombre entier.
2. **Les couleurs** : 256 au plus par ligne pour le pixel art. Les effets calculés n'ont pas de limite.
3. **Le rythme** : la logique avance par pas de 1/50 de seconde, jamais dans le temps réel de l'écran.
4. **Le hasard** : toujours à graine.

Le reste imite l'Amiga sans s'y enfermer.

## Ce qu'un agent doit savoir avant de toucher au code

- **Ne pas mettre de logique dans `src/scenes/`.** Un écran Phaser lit les commandes, appelle la logique, affiche l'image et joue les sons. La logique va dans son dossier, sans Phaser, avec ses tests.
- **Ne pas utiliser les outils de Phaser** pour ce que le moteur fait déjà : pas de physique Phaser, pas de caméras, pas d'animations (tweens), pas de son Phaser. On dessine les pixels nous-mêmes.
- **Ne pas utiliser `Math.random`** dans la logique : passer par `src/core/hasard.ts`.
- **Ne pas lire l'heure** (`Date.now`, `performance.now`) dans la logique : compter les pas.
- **Ne rien jeter dans ce qui tourne à chaque image.** Le ramasse-miettes du navigateur fait de petits gels. Ce qui jette de la mémoire : une fonction créée dans une boucle (`(x) => …`, `.find`, `.filter`, `.map`, `for … of` sur une liste), un tableau ou un objet rendu (`[x, y]`, `{ … }`), une chaîne (`${…}`, `String(n)`), `Math.hypot`. Et un nombre à virgule passé à une fonction, ou rendu par elle, quand le moteur JavaScript ne la recopie pas dans celle qui l'appelle (une longue fonction, ou une boucle qui en appelle beaucoup) : il est alors emballé, donc jeté. Pour chaque pixel, écrire le calcul sur place ; sinon, passer par un tableau typé gardé (`Float64Array`). Le rendu de la route le fait partout ([PLAN_ROUTE.md](../PLAN_ROUTE.md), « Mémoire de la route »).
- **Vérifier après chaque changement** : `npm run typecheck`, `npm test`, `npm run build`. Tout changement visible se vérifie aussi à l'œil, par une capture (adresse terminée par `?test`).

## Pourquoi on garde Phaser, et pourquoi on ne passe pas à Godot

Question posée le 9 décembre 2026.

- **Godot** : il faudrait tout réécrire (environ 26 000 lignes, le lecteur de modules, le moteur vectoriel, les tests). On perdrait la publication web légère, qui marche sur Android et iPhone. Le joueur n'y gagnerait presque rien. Ce ne serait utile que pour Steam, une console ou beaucoup de 3D.
- **Retirer Phaser** : possible, environ 300 lignes à réécrire (chargement, affichage, commandes). Le jeu serait plus léger. Rien ne presse : Phaser ne gêne pas.
- **Une vraie application** : si on en veut une, on emballe le jeu web tel qu'il est (Capacitor pour Android, Tauri pour PC).
