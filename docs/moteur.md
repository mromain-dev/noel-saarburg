# Le moteur du jeu

Ce jeu a son propre moteur, écrit pour lui. Phaser ne fait que la plomberie. Tout le reste est à nous : l'horloge, le hasard, l'image façon Amiga, les effets, le son, les commandes.

C'était comme ça à l'époque : chaque studio Amiga avait son moteur maison. Ici aussi, parce qu'aucun moteur moderne ne donne tout fait le copper, les cycles de couleurs ou les modules à quatre voies.

Cette page sert à tout agent qui travaille sur le jeu (Claude, Antigravity, Gemini…). Elle dit ce qu'est chaque pièce et où elle se trouve. Les règles du projet sont dans [CLAUDE.md](../CLAUDE.md).

## En bref

- **Phaser** (4.2.1) charge les images, met l'image finale à l'écran, écoute le clavier et le doigt, et passe d'un écran à l'autre. C'est tout. Depuis le 21 décembre 2026, il pose l'image avec son rendu « canvas », sans WebGL (voir « La plomberie », plus bas).
- **Notre moteur** calcule chaque pixel de l'image, fait avancer la logique, joue la musique et lit les commandes.
- **Tout est testé sans Phaser.** Les tests dessinent les images et rejouent les parties dans Node.

## Comment marche un écran

Chaque écran suit le même patron. Exemple le plus simple : `src/scenes/GuruScene.ts`.

1. **La logique vit à part**, sans Phaser, dans son dossier (`src/guru/`, `src/ville/`, `src/route/`…). Elle tient en deux choses : un état (des données simples) et une fonction qui le fait avancer d'un pas.
2. **L'écran Phaser** (`src/scenes/`) crée un canvas de 456 × 256 et le donne à Phaser comme texture (`textures.addCanvas`). Il n'y a qu'une seule image à l'écran.
3. **À chaque image de l'écran**, l'horloge `PasFixe` fait avancer la logique par pas de 1/50 de seconde. Puis le rendu écrit les pixels dans le canvas, **seulement si l'image a changé** : la cadence (`Cadence`, `src/core/cadence.ts`) le décide.
4. **Les commandes** (clavier, manette, doigt) sont lues à chaque pas et ramenées à une liste d'actions. La logique ne voit que ces actions.

La conséquence est importante : **les mêmes entrées donnent toujours la même partie**. Une partie se rejoue dans un test, image par image.

## Les pièces du moteur

### Le cœur (`src/core/`, `src/config.ts`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Taille et rythme | `src/config.ts` | `W` × `H` = 456 × 256 (le 320 × 256 de l'Amiga élargi au 16/9), le pas `PAS` de 1/50 s, `COULEURS_MAX` (256 par ligne), `COULEURS_DECOR` (200). |
| Horloge | `src/core/pasFixe.ts` | Fait avancer la logique par pas fixes, quelle que soit la fréquence de l'écran (60, 120, 144 Hz). |
| Cadence | `src/core/cadence.ts` | Décide s'il faut redessiner. Un écran ne se redessine que si un pas a été joué : sur un écran à 120 Hz, plus d'une image sur deux aurait été la même. Un écran qui glisse entre deux pas (`new Cadence(true)` : la ville, la route, les étangs, la plaine, le vol) se redessine aussi entre deux pas, s'il en a le temps. |
| Hasard | `src/core/hasard.ts` | Un générateur à graine (xorshift 32 bits). La même graine rend la même suite. Jamais `Math.random` dans la logique. |
| Agrandissement | `src/core/cadrage.ts`, `src/core/cadre.ts` | Agrandit l'image par un nombre entier : des pixels nets, tous de la même taille. Quand la manette à l'écran est montrée, la pose dans les bandes de chaque côté de l'image si elles font 100 pixels au moins, sinon dessous (téléphone debout, tablette), sinon par-dessus le jeu ; l'image ne rapetisse jamais, écran couché. Les calculs sont dans `cadre.ts`, testés. |
| Préparation d'avance | `src/core/preparation.ts` | Calcule l'écran suivant pendant l'écran d'avant, dans le temps qui reste à chaque image (voir « Entrer dans un écran sans attendre »). |
| Premier écran | `src/core/depart.ts` | Lit la fin de l'adresse (`#ville`, `#route`, `#guru`…) pour ouvrir un écran directement. |

### L'image façon Amiga (`src/gfx/`)

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Palette | `palette.ts` | Couleurs de l'Amiga 1200 (AGA) : 16 millions de teintes, 256 au plus par ligne pour le pixel art. |
| Copper | `copper.ts` | Change une couleur d'une ligne à l'autre : ciels en dégradé, eau. |
| Cycle de couleurs | `cycle.ts` | Fait tourner quelques couleurs : l'eau coule, les lumières clignotent, sans redessiner l'image. |
| Écrire vite | `tampon.ts` | Un pixel écrit d'un coup (32 bits) au lieu de quatre octets, à l'image près : la vue de l'image par mots (`vue32`), une palette emballée (`emballerLesTeintes`), une teinte emballée (`emballer`). |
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

## La plomberie : de nos pixels à l'écran

Chaque écran calcule son image dans un tableau de pixels (`ImageData`, 456 × 256), la pose dans son canvas (`putImageData`), et Phaser pose ce canvas à l'écran. Le navigateur l'agrandit, sans lissage.

- **Sans WebGL** (`type: Phaser.CANVAS`, `src/main.ts`, depuis le 21 décembre 2026). Avec WebGL, l'image était envoyée à la carte graphique à chaque fois (`texImage2D`), et les 547 images du jeu au chargement. Dans le navigateur de mesure, cela coûtait 4 ms par image sur PC ; sans WebGL, 0,8 ms, et le chargement est deux fois plus court. L'image montrée est, pixel pour pixel, celle que le moteur calcule. `?webgl` dans l'adresse remet l'ancien rendu, pour comparer sur un vrai appareil.
- **Une image par pas, pas par image de l'écran** : la cadence (plus haut).

## Écrire une boucle qui va vite

Trouvé par l'audit du 21 décembre 2026 ([recette.md](recette.md)), en regardant ce que le navigateur fait de notre code (`--js-flags=--trace-opt --trace-deopt`).

- **Une grande boucle se découpe en une fonction par ligne.** Une fonction appelée une seule fois par image, avec deux boucles l'une dans l'autre sur tous les pixels, n'est jamais tout à fait compilée par le navigateur : il la reprend en cours de boucle, puis la quitte à la fin de la boucle, des centaines de fois. Entre-temps, elle tourne sans optimisation et emballe chaque nombre à virgule : la lumière de la ville jetait ainsi 180 Mo par seconde. La même boucle dans une fonction appelée une fois par ligne (`eclairerLaLigne`, `couleursDeLaLigne`) est compilée vite, pour de bon.
- **Lire un pixel de 32 bits avec signe** (`Int32Array`, pas `Uint32Array`) : un pixel opaque lu sans signe dépasse deux milliards, et le navigateur l'emballe tant que la fonction n'est pas tout à fait compilée.
- **Garder ce qui ne change pas.** La ville garde sa vue tant que l'œil ne bouge pas (`RenduDeLaVille`, « la vue gardée ») ; un test compare l'image gardée à l'image refaite, octet pour octet (`tests/ville-vue-gardee.test.ts`).
- **Ne pas parcourir l'écran pour dessiner un disque** : seulement le carré qui l'entoure.
- **Lire une image par nombres**, jamais par chaînes « #rrggbb » fabriquées pour chaque pixel (`indexer`).

### Ce que le deuxième audit a ajouté (21 décembre 2026, le soir)

Les tours des démos Amiga marchent toujours : ne jamais calculer deux fois la même chose, et ne jamais toucher un pixel qui n'en a pas besoin.

- **Un masque plutôt qu'une distance par pixel.** La ville peint ses façades de la plus proche à la plus lointaine. Une table dit, colonne par colonne, quelles lignes sont déjà couvertes : ce qui est caché n'est jamais calculé (`mesurerLesFaces`, comme les jeux de 1993).
- **La palette de la ligne se garde.** Sur la route, le Copper change les teintes d'une ligne à l'autre. Quand la ligne suivante a les mêmes, on ne les recalcule pas.
- **C'est la palette qui tourne, pas l'image.** Un pixel qui coule ou qui scintille reçoit une fois sa case dans la table des couleurs, après les 256 registres. À chaque image, on tourne seulement ces cases (`EcranAnime`, « tourner ») : chaque pixel se lit en une fois, sans demander s'il appartient à un cycle.
- **Une table au lieu de trois.** Sous la brume, la teinte d'un pixel et les voiles qui le couvrent donnent directement le pixel à écrire (`voilerLaLigne`, `src/gfx/brume.ts`).
- **Restaurer sous les bobs.** On ne repeint pas le ciel pour deux cents étoiles et flocons : on remet le fond là où ils étaient.
- **Une interface gardée.** On note en nombres ce qu'elle montre. Si rien n'a changé, l'image d'avant ressert.
- **Mesurer le code du jeu, pas celui des tests.** Vitest ajoute des étapes à chaque appel et ralentit une boucle de deux fois : il fausse les comparaisons. Mesurer le code empaqueté par esbuild, dans Node, puis dans le navigateur.
- **Une fonction qui change de forme est recompilée** : un champ qui passe d'un entier à un nombre à virgule, un tableau qui change de type, une fonction recréée à chaque image. Le navigateur jette alors son code rapide (`--trace-deopt`).

## Entrer dans un écran sans attendre

Entrer dans un écran demande du calcul : lire ses images, tirer leur relief, peindre ses fonds. Fait d'un bloc, ce calcul gelait le jeu : 1,8 seconde à l'entrée de la ville, sur un téléphone simulé.

Sur l'Amiga, on travaillait pendant que le faisceau de l'écran remontait. Ici, on travaille dans ce qui reste de chaque image d'un écran calme : la notice, le passage, la montée, l'écran titre. **Pendant que le joueur lit la notice, l'épreuve se prépare.** Le résultat est le même, calculé plus tôt.

**Pour y brancher un écran** (exemple court : `src/scenes/MonteeScene.ts`) :

1. L'écran range son calcul dans une fonction `*preparer()`. Elle fait un morceau, puis `yield`, puis un autre, et rend son résultat à la fin. Un morceau dure deux ou trois millisecondes sur PC.
2. Son `create()` récolte : `preparation.recolter('montee', () => this.preparer())`. Si tout est prêt, c'est immédiat. S'il en manque, il finit. Si rien n'était annoncé (adresse `#montee`), il fait tout, comme avant.
3. L'écran d'avant l'annonce : `annoncerLEcran(this, 'montee')` (`src/scenes/preparer.ts`).

Quatre règles.

- **Récolter d'abord, annoncer ensuite** : une seule annonce à la fois. La dernière remplace l'autre, et la mémoire est rendue.
- **`preparer()` ne touche à rien d'autre** : ni le son, ni l'état d'un écran en cours. Il lit des images chargées et rend des objets neufs.
- **Seul un écran calme annonce.** Une épreuve garde tout son temps pour elle.
- **Le jeu passe avant.** `src/main.ts` fait avancer la préparation après le dessin, jusqu'à dix millisecondes après le début de l'image. Une image déjà longue ne prépare rien.

## Les noyaux

**Un noyau est une boucle du jeu écrite en C, compilée en WebAssembly** (le langage machine des navigateurs), qui calcule quatre nombres à la fois. C'est l'assembleur d'aujourd'hui : tout le jeu en TypeScript, et la boucle la plus chaude au plus près du processeur.

Le jeu en a trois, mesurés dans Node sur la même machine :

- **la lumière de la ville** (`src/noyaux/ville.c`) : une vue entièrement refaite passe de 6,1 à 3,5 ms ;
- **la brume sur la rivière** (`src/noyaux/brume.c`) : un pas de brume passe de 1,5 à 1,05 ms ;
- **la route** (`src/noyaux/route.c`), ses cinq boucles : le panorama, la neige sur la chaussée, la pose des dessins, la couleur de chaque pixel, les faisceaux dans le brouillard. Une image passe de 2,5 à 1,6 ms.

Trois règles.

- **Un noyau n'est qu'un raccourci.** Le même calcul reste en TypeScript : c'est la référence, et le secours si le navigateur ne sait pas (Safari avant 16.4). Rien à faire : `ouvrirLeNoyau` rend `null` et le jeu calcule autrement.
- **Il ne change pas l'image.** La brume et la route comptent en 64 bits, dans le même ordre que le TypeScript : elles sont les mêmes au bit près. La ville compte en 32 bits, pour aller deux fois plus vite : une valeur sur dix mille diffère d'une nuance ou deux. Le test `tests/noyaux.test.ts` compare les deux calculs et refuse davantage.
- **On n'en écrit un qu'après la mesure**, quand la boucle TypeScript est déjà au plus court. Le masque, le tri et les tables ont rapporté plus que lui.

**La ruse du doute** (la route) : aller vite sans se tromper. Quatre pixels se calculent d'un coup en nombres de 32 bits, un peu courts. Presque toujours, l'arrondi final donne quand même le bon entier. Quand une couleur tombe à un cheveu de changer d'entier (à moins de 1/256), le pixel est marqué, et refait en 64 bits. Un à trois pixels debout sur cent repassent ; l'image est exacte. Vérifié sur 12 687 images de courses entières, par tous les temps : aucun pixel faux.

`?sansnoyau` au bout de l'adresse les éteint, pour comparer sur un vrai appareil.

Après une retouche du C : `npm run noyaux` (demande `clang` et `lld`, présents dans les distributions Linux). Le résultat est rangé en texte dans `src/noyaux/<nom>.wasm.ts` : aucun fichier de plus à charger, aucune dépendance. Un test vérifie que le noyau rangé vient bien de sa source.

**Écartés, et pourquoi** : le dessin dans un fil à part (`Worker` et `OffscreenCanvas`), la mémoire partagée entre fils (`SharedArrayBuffer`, qui demande des en-têtes que GitHub Pages n'envoie pas), et WebGPU pour le jeu entier. Chacun oblige à réécrire la moitié du moteur ou à perdre des appareils, pour un gain que les tables donnent déjà. WebGPU sert seulement à des effets dont on peut se passer (ci-dessous).

## La puce graphique, pour les effets

Depuis le 22 décembre 2026 ([PLAN_3D.md](../PLAN_3D.md)). La puce graphique est la partie de l'appareil faite pour la 3D ; WebGPU est la façon dont le navigateur la laisse travailler.

**La règle : on peut toujours s'en passer.** Le processeur sait peindre chaque écran en entier. La puce ajoute de la lumière, de la neige, du volume. Si elle manque, l'image peinte est là.

`effet3d(nom, fabriquer, budget)` (`src/gpu/puce.ts`) ouvre un effet, une seule fois pour tout le jeu. Il rend `null`, et l'image peinte reste, dans sept cas :

1. le navigateur n'a pas WebGPU, ou la puce est simulée par le processeur ;
2. un shader (un petit programme de la puce) ne se compile pas : cet effet-là seulement s'éteint ;
3. une image de l'effet dépasse son budget, mesuré à l'ouverture : 5 ms quand on joue, 8 ms pour une scène qui se regarde ;
4. la puce signale une erreur pendant le jeu : tous les effets s'arrêtent jusqu'à la fin de la partie ;
5. le navigateur reprend la puce (le jeu en arrière-plan) : l'effet revient à l'écran suivant ;
6. les images traînent pendant qu'il joue (`Garde`, deux fenêtres de soixante images) : il s'éteint jusqu'à la fin de la partie ;
7. il lève une exception : l'écran repeint son image tout de suite, et l'effet s'éteint jusqu'à la fin de la partie. Un écran dessine donc toujours son effet par `Devant3D.poser`, jamais seul : Phaser ne redemande l'image suivante qu'après `update`, et une seule exception figerait le jeu pour de bon.

**Les pièces.** `Atelier` : la toile de 456 × 256 d'un effet et les gestes courants. `Lueur` : ce qui brille déborde autour. `socle.wgsl` : le hasard, le bruit, la lumière pliée. `Devant3D` (`src/scenes/devant3d.ts`) : l'image de l'effet, posée par-dessus celle de l'écran. `src/scenes/effets3d.ts` : la liste des effets, ouverts pendant l'écran calme d'avant.

**Écrire un effet.** Aucune logique dans la puce : ni déroulé, ni collision, ni son. Ce qui se calcule en TypeScript est pur et testé. Rien ne se crée d'une image à l'autre. L'habillage de l'écran n'est jamais touché. Dans un shader, `pow` ne prend jamais un nombre négatif, et `normalize` jamais un vecteur nul : certains appareils en rendent n'importe quoi, d'autres non, et ici rien ne se verrait.

**Essayer** : `?3d=oui` force les effets et coupe la garde ; `?3d=non` les coupe.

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
