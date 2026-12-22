# Les effets et la façon Amiga

Ce guide dit comment faire ce qui bouge par le calcul : neige, pluie, étincelles, fumée, brume, lueurs.
Il dit aussi ce qui est fixe dans notre imitation de l'Amiga 1200, et ce qui reste libre.

Écrit le 1er décembre 2026, après la lecture du site Sprite Fusion (Hugo Duprez) : deux articles, une scène animée faite par code, et une bibliothèque de 25 effets libres (licence MIT). Sources en bas de page.

## Ce qui est fixe, ce qui est libre

On imite l'Amiga AGA pour retrouver une sensation, pas pour passer un examen. Quatre règles tiennent tout ; le reste se juge à l'œil.

**Fixe** (les tests le vérifient) :

- 456 × 256 (le 320 × 256 de l'Amiga élargi au 16/9), agrandi par un nombre entier ;
- 256 couleurs au plus par ligne pour le pixel art (les effets calculés n'ont pas de limite, depuis le 4 décembre 2026) ;
- la logique par pas de 1/50 de seconde ;
- le hasard à graine.

**Libre** (des habitudes, pas des lois) :

- **Le nombre de choses à l'écran.** Un vrai Amiga peinait au-delà de quelques dizaines d'objets. Nous, non : trois cents flocons sont permis s'ils sont beaux.
- **Images ou calcul.** Les décors et les personnages sont des images. Le code a le droit de faire des images quand il s'y prête mieux (précisé par Mathieu le 1er décembre 2026) : les effets spéciaux, les flammes, l'eau qui coule, les effets de matière (givre, brume, reflets, braises), et ce qui est petit et nombreux. C'étaient déjà des points et de petits « bobs » sur l'Amiga.
- **Les teintes d'un effet.** Depuis le 4 décembre 2026, un effet calculé prend les teintes qu'il veut, sans compte : un vrai dégradé, une vraie transparence, comme le mode HAM8 de l'AGA. Prendre la palette de l'écran ou une rampe de quatre à huit teintes reste un style, souvent plus Amiga : on compare sur les brouillons.
- **La lumière.** Voir plus bas : les façons Amiga, et la lumière calculée, libre de couleurs depuis le 4 décembre 2026.
- **La façon de faire.** Si un effet est beau et tient les quatre règles, il est bon, même si aucun Amiga n'aurait pu le faire.

## Les huit habitudes d'un bon effet

1. **Trois profondeurs.** Au fond, beaucoup de points lents et pâles. Au milieu, moins, plus vifs. Devant, quelques gros, rapides. L'œil lit la distance sans parallaxe.
2. **Derrière et devant.** Un effet se dessine en deux couches. Le personnage se glisse entre les deux : la neige l'entoure au lieu de le recouvrir.
3. **La trame, des paliers, ou le vrai mélange.** Trois façons de faire fondre ou s'effacer une chose. La trame de Bayer (`poserTrame`) n'ajoute aucune teinte, mais elle se voit sur une grande surface. Les paliers mêlent les teintes par marches, comme le brouillard de la ville (huit marches vers la teinte du brouillard), ou par une table de correspondance, comme la brume de la Sarre (voir « Les voiles », plus bas). Le vrai mélange (transparence, dégradé lisse) est permis depuis le 4 décembre 2026, sans compte de couleurs. Ce n'est plus une règle, c'est un style : on compare les trois sur les brouillons.
4. **Le sol est une fonction.** `sol(x)` rend la hauteur du sol à chaque colonne. Un flocon s'y pose, une goutte y éclate. Un toit, un rebord, un parapluie : c'est le même sol, plus haut.
5. **Le vent respire.** Une valeur de base, plus un bruit lent (`vent`). Chaque grain ajoute son propre balancement. Rien ne tombe droit, rien ne tombe pareil.
6. **Des rampes nommées.** Les teintes vont par familles, du sombre au clair : quatre bleus pour la neige, six oranges pour le feu. On choisit un rang dans la rampe, jamais une teinte au hasard.
7. **Le fixe se peint une fois.** Ce qui ne bouge pas se calcule au départ. Chaque image ne redessine que ce qui change.
8. **Pas de boucle visible.** Des rythmes qui ne tombent jamais ensemble (plusieurs sinus de périodes différentes) et des événements rares, tirés au hasard à graine : une étoile filante, une fenêtre qui s'éteint.

Deux conseils de mouvement, pour les personnages comme pour les effets : **exagérer** un peu plus que ce qui semble juste, et **préparer** un geste par un petit élan contraire.

## La lumière

Depuis le 4 décembre 2026, une lumière calculée n'a plus de limite de couleurs : un dégradé lisse, une lueur, un relief éclairé par une lampe qui bouge sont permis. Avant, une lueur lisse sortait des 256 couleurs : le jeu a donc d'abord pris les façons Amiga ci-dessous. Elles restent bonnes, souvent plus belles en pixel art. On les compare toujours au dégradé lisse, sur les brouillons :

1. **Le cycle de couleurs** : la fenêtre qui s'allume, le feu qui bat (`src/gfx/cycle.ts`).
2. **Le copper** : un ciel, un reflet, une lueur qui monte ligne par ligne (`src/gfx/copper.ts`).
3. **La rampe et la trame** : un halo en trois ou quatre anneaux d'une rampe chaude, aux bords tramés.
4. **La teinte selon la lumière** : un grain qui passe près d'une lampe prend la teinte chaude de sa rampe. C'est ce qui fait croire à la lumière, bien plus qu'un halo.

5. **La lumière calculée, par paliers** (voulue par Mathieu le 3 décembre 2026, pour la nuit de la route). Le code calcule la lumière reçue par chaque pixel, puis la ramène à six paliers plats ; la trame ne joue que sur le liseré entre deux paliers. Le mouvement est fluide, et la ligne garde peu de teintes. L'essai : `node scripts/essai-nuit-route.mjs` ; le détail : [route.md](route.md).

6. **La lumière qui simule le relief** (4 décembre 2026, choisie le 5 décembre). Chaque pixel du décor reçoit une petite flèche : la direction vers laquelle sa surface regarde (la *normal map*). Elle se tire d'une carte des hauteurs, une image en gris où le blanc avance. Plus la flèche pointe vers la lampe, plus le pixel s'éclaire : quand la lampe bouge, le relief apparaît. Le calcul se fait sur le processeur, dans le tampon de l'écran, comme le reste : il se teste sans carte graphique. La carte des hauteurs ne passe pas par la conversion des images (ni éclat ni palette). Pour un personnage animé, un dôme tiré de sa silhouette sert à toutes les poses.

   Les brouillons (4 décembre 2026) : `npm run brouillons -- lumiere` (`scripts/brouillons-lumiere.ts`). La grande maison, le mur de la ruelle et le veilleur, la nuit ; une lanterne passe en huit devant eux. Neuf façons : lisse, paliers, trame, le bump des démos, reflets, ombres du relief, sans relief (le repère), la lune et la lanterne du veilleur, halo. Le relief vient de la clarté de l'image ; une carte des hauteurs faite par Gemini reste à essayer. Ce qui brille seul (fenêtres, lanternes) garde sa couleur. L'image animée pèse environ 47 Mo ; une vidéo se fait avec `ffmpeg -i essais/brouillons-lumiere.png -pix_fmt yuv420p essais/brouillons-lumiere.mp4`. Mathieu choisit à l'œil.

   Le 5 décembre 2026, Mathieu penche pour les reflets et les ombres, sans être sûr. Pour trancher en jouant : le banc de la lumière (`node --no-warnings scripts/banc-lumiere.ts`, qui écrit `essais/banc-lumiere.html`). La même scène, éclairée en direct dans le navigateur : la lanterne suit le doigt, chaque effet s'allume à part, un bouton tenu montre la lumière simple, et la page affiche le temps de calcul (environ 5 ms par image sur la machine de travail, avec le relief, les reflets et les ombres).

   **Le choix de Mathieu (5 décembre 2026)** : le relief, les reflets, les ombres, la lune et la lanterne du veilleur ; pas de halo. Le rendu par paliers. La lanterne à 18 px de haut, une force de 1,9, une nuit à 0,30. Ce sont les réglages de départ du banc.

   Le coût. Avec ce choix, deux lampes ont leurs ombres : 9,7 ms par image chez Mathieu, 9,0 ms sur la machine de travail. Les lumières qui ne bougent pas (la lune, le veilleur, leurs ombres) se calculent donc une fois, puis se relisent ; seule la lanterne qui se promène se refait à chaque image. Le banc tombe à 3,9 ms ici, environ 9,6 ms pour l'écran entier (320 × 256, deux fois et demie la scène du banc). La page affiche les deux temps. Une lumière fixe ne se recalcule que si le décor bouge sous elle.

   **Dans le premier niveau (5 décembre 2026)**, à la demande de Mathieu : la ville, la nuit ([ville.md](ville.md), « La lumière de la nuit »). La lanterne qui bouge devient celle de Peter ; la lune ombre les rues étroites ; le veilleur, la forge et le réchaud sont les lampes fixes, avec leurs ombres calculées une fois. Les outils communs (les normales tirées de la clarté, ce qui brille seul, les paliers, l'éclat des reflets) sont dans `src/gfx/lumiere.ts`, pour les écrans suivants.

   **Après l'essai (le même soir)** : l'éclairage brûlait les images près des lanternes. Deux règles, à garder pour tous les écrans éclairés : la lumière se plie au-dessus d'un seuil et ne dépasse jamais la couleur du dessin (`adoucir`) ; ce qui brille seul a un petit halo, un anneau de quatre pixels au plus qui ne voile pas le dessin des fenêtres (`HALO`). Une image peut aussi avoir une carte de relief dessinée (en gris, faite avec Gemini à partir de l'image) : la lumière la lit à la place de la clarté (`normalesDuRelief`). Premier essai : le mur de ruelle, puis toutes les maisons des rues, la fonderie, la grande maison, les deux portes, le garde-corps et le sol : toutes les faces de la ville.

7. **Le relief au-delà de la lumière** (5 décembre 2026, tous les quatre gardés par Mathieu le même jour, `RELIEF_DU_JEU`). La carte de relief dessinée sert à quatre autres effets, tous dans `src/gfx/relief.ts` :
   - **les creux** : le fond des joints, des fenêtres et des portes reçoit moins de lumière (une *occlusion ambiante* : la part du ciel qu'un pixel voit, calculée une fois par carte) ;
   - **la parallaxe** : en marchant, ce qui est en retrait glisse derrière ce qui avance ; une vitre s'enfonce derrière son volet quand la face est vue de biais (la *parallax mapping* des cartes graphiques, en trois pas) ;
   - **la neige qui tient** : la neige s'entasse sur ce qui avance et se tourne vers le ciel (appuis, linteaux, poutres, corniches), en tas de quatre pixels au plus, qui montent en deux minutes ; pas derrière une vitrine (le rebord doit être au niveau du mur ou en avant) ;
   - **les ombres du relief** : ce qui avance cache la lanterne et les lampes à ce qui est derrière (un rayon suivi dans la carte, pixel par pixel). La lanterne de Peter étant près de l'œil, elles se voient surtout sous les lampes fixes.

   Pour juger : le banc du relief, dans le vrai jeu, à l'adresse terminée par `?banc#ville`. Un panneau allume chaque effet, règle la profondeur, la force des creux et la neige tombée, affiche le temps de l'image et copie les réglages pour les renvoyer. Coût mesuré (Chromium sans fenêtre, la moyenne de quatre places) : 9,2 ms sans rien, 9,3 avec les creux, 10,7 avec la parallaxe, 9,4 avec la neige, 11,3 avec les ombres, 13,4 avec les quatre. Mathieu trouve 13,4 ms acceptable et garde les quatre. Le banc reste là pour régler la profondeur, la force des creux ou éteindre un effet, pour comparer.

   **Les ombres du relief quittent la ville (20 décembre 2026)**, à la demande de Mathieu (épurer la lumière et le relief de la ville, trop lente en téléphone). Mesurées sur six places : elles changeaient 1 à 4 % des pixels, d'un écart moyen de 0,4 à 1,6 sur 255, des points isolés au bord des pierres ; côte à côte, les deux images sont pareilles. Elles coûtaient jusqu'à 5 ms par image, plus que tout autre effet du relief. Leur fonction (`ombreDuRelief`) reste dans `src/gfx/relief.ts`, testée, pour une lampe rasante, comme celles du tunnel de la route. Les autres effets ont été mesurés de même et gardés, car ils se voient : les reflets (les pavés mouillés sous la lanterne), le halo, les paliers, les creux, la parallaxe, la neige des rebords. Le banc n'a plus que trois interrupteurs.

## Le contrat d'un effet

Tous les effets ont la même forme (`src/gfx/effets.ts`) :

```ts
const chute = neige({ sol: (x) => hauteurDuSol(x), vent: 7 });
chute.pas();                        // un pas de 1/50 de seconde
chute.dessiner(poser, 'derriere');  // avant les personnages
chute.dessiner(poser, 'devant');    // après eux
chute.arreter();                    // ne produit plus rien
if (chute.fini) retirer(chute);     // tout est retombé
```

Les outils communs : `hachage` et `bruit` (du hasard sans mémoire, toujours le même), `vent`, `poserTrame`, `teinteDeRampe`.

**Premier effet posé dans le jeu** : la neige et le vent de la ville (`src/ville/neige.ts`). Le vent souffle par rafales et vient toujours de l'ouest : la neige change de sens quand Peter se tourne, et file en traits dans la rafale. Le bruit du vent (`audio.vent`) suit le même calcul : la rafale qu'on entend est celle qu'on voit. Cette neige se calcule d'après le temps seul, sans mémoire, car la vue se redessine entière à chaque image.

**L'effet modèle** est la neige en profondeur (`src/gfx/neige.ts`) : trois plans, le vent, des flocons qui tiennent au sol puis fondent. Un nouvel effet part de celui-là. Elle ne remplace pas les neiges déjà en place (la fenêtre, le logo, l'écran de défaite), réglées pour leur écran.

## Les voiles : la table, pas le damier

Depuis le 1er décembre 2026. Un grand voile (brume, fumée, fondu) posé en trame fait un damier sur toute sa surface. À la place :

1. **Des paliers plats.** L'épaisseur du voile est coupée en trois paliers francs. La trame ne joue que sur leur bord, sur un liseré fin.
2. **Une table de correspondance.** Chaque teinte de l'écran a sa teinte voilée : la plus proche parmi la palette de l'écran et quelques teintes réservées au voile (huit pour la brume). Le décor se voit à travers, et aucune autre teinte n'entre dans la ligne.
3. **Une crête claire.** Un pixel de lumière là où un palier dense touche un voile plus fin.

Le modèle est la brume (`src/gfx/brume.ts`), posée sur la Sarre dans la séquence de la bouteille :

```ts
const voile = brume({ palette: teintesDeLEcran, zone: eau, densite: 0.8, nappes: 0.5 });
voile.aLInstant(t);                // ou voile.pas(), un pas de 1/50 de seconde
voile.voiler(image, 'derriere');   // avant les personnages
voile.voiler(image, 'devant');     // après eux
```

Un voile lit l'image déjà dessinée : il prend donc l'image de l'écran, pas un `poser`. Il se refait un pas sur deux, une couche à la fois : la brume est lente, et le calcul reste léger (environ 2,5 ms par image).

Elle a été choisie parmi sept brouillons (`npm run brouillons -- brume`) : la trame partout, des bandes pleines, la table seule, la table au bord tramé, la table et ses huit teintes (gardée), les nappes (gardées, en petite dose), et le vrai mélange, hors règle, en repère. Sur une ligne : 67 teintes pour la variante gardée, 158 pour le vrai mélange.

La forme du banc est reprise du brouillard de pixelfx (<https://github.com/patch-gg/pixelfx>, MIT), lui-même adapté de Sprite Fusion.

## La méthode : des brouillons, puis l'œil

Un bon effet ne sort pas du premier coup. On ne règle pas un seul essai pendant des heures : on en compare plusieurs.

1. Décrire l'effet en une phrase, avec l'ambiance voulue.
2. Écrire **cinq à dix variantes franchement différentes** dans `scripts/brouillons.ts`.
3. `npm run brouillons -- neige` : les variantes bougent côte à côte dans `essais/brouillons-neige.png` (à ouvrir dans un navigateur). Un personnage en ombre montre ce qui passe derrière et devant.
4. Mathieu choisit à l'œil. On garde une direction, on jette le reste.
5. On affine la variante gardée, un détail à la fois, jusqu'à ce que le mouvement soit juste.
6. On la pose dans l'écran, on capture l'écran, on vérifie le compte des couleurs du pixel art.

La même méthode vaut pour une image : plusieurs versions côte à côte, **jugées à la taille du jeu**, à côté du reste de l'écran, jamais en grand et seules.

## Pour les images : la réduction par vote

Les images de Gemini et de Canva imitent le pixel art, mais leurs gros pixels ne tombent pas sur une grille. Notre conversion fait la moyenne de chaque bloc : deux teintes voisines donnent une troisième, plus grise. L'éclat rattrape la couleur, pas la netteté.

Une autre réduction existe depuis le 1er décembre 2026 : **le vote**. Chaque pixel prend la teinte qui gagne dans son bloc.

```sh
npm run images -- assets/sources/x.jpg assets/ouverture/x --vote 1
```

Dans un fichier de couches : `"vote": true`.

Essai sur deux images du jeu (la fenêtre, la maison bleue) : le vote donne des bords plus nets et plus de contraste, mais aussi plus de grain, et des traits fins parfois coupés. Ce n'est donc pas le réglage par défaut : on convertit des deux façons et on compare à l'œil. Le même jour, le vote est passé de 16 à 8 niveaux par canal (moins de grain dans les aplats, des fenêtres plus propres), et Mathieu a fait reprendre par vote les décors de la marche et les façades de la ville. Trois réductions, de la plus douce à la plus dure : la moyenne, le vote, `plusProche` (couches seulement).

Si une image a besoin de mieux, l'outil complet est libre : Pixel Snapper retrouve la grille cachée du dessin, puis fait voter chaque case. Il n'est pas installé ici.

## Un exemple lu le 3 décembre 2026 : une neige en trois couches

Mathieu a trouvé une page de démonstration : une neige en pixel art, sur un canevas, avec des réglages. Ce qu'on en retient, et ce qu'on laisse.

**Ce qui est bon, et qu'on a repris dans l'essai de la route** (`scripts/essai-nuit-route.mjs`) :

- **Trois couches qui ne se ressemblent pas** : au fond, un point pâle et lent ; au milieu, un carré de deux pixels ; devant, une forme plus grosse et plus vive. Chaque couche a sa teinte, sa vitesse, sa taille.
- **Un poids par couche** : le vent pousse peu les flocons du fond, beaucoup ceux de devant (0,35, 0,7 et 1,15 dans l'exemple). C'est simple et ça donne de la profondeur.
- **Un balancement propre à chaque flocon** : son ampleur et son rythme sont tirés une fois.
- **Une rafale faite de plusieurs rythmes** qui ne tombent jamais ensemble.

**Ce qui est bon, et qu'on a déjà** (`src/gfx/neige.ts`) : les trois plans, le vent qui respire, la neige qui tient au sol.

**Ce qui serait à prendre plus tard** : la neige qui s'entasse colonne par colonne, puis glisse vers la colonne voisine quand elle la dépasse de plus d'un pixel. Des congères se forment toutes seules. À essayer sur le rebord de la fenêtre de la chambre, ou au bord de la route.

**Ce qu'on laisse** :

- `Math.random` et le temps réel de l'écran : notre hasard est à graine, notre temps va par pas de 1/50 de seconde. Sinon, une partie ne se rejoue pas.
- Les halos à demi transparents de la lune : ils sortaient du compte des couleurs. Permis depuis le 4 décembre 2026 ; à comparer aux lueurs par paliers.
- Le code lui-même : la page n'a pas de licence. On en garde les idées, on réécrit.

**Ce que la route ajoute** : les flocons sont placés dans l'espace, en mètres ; tout près, ils deviennent des traits, tant la voiture va vite ; ils s'allument dans les faisceaux. Derrière les roues, une gerbe de poudreuse ; sur la chaussée, les traces de pneus des autres.

## Un effet qui change la matière : le doigt dans la neige

Le titre de l'intro s'écrit au doigt dans le givre (`src/ouverture/gravure.ts`, 22 décembre 2026). Ce qui le rend crédible :

- **Une matière, pas des pixels.** Le givre est une carte de hauteurs (`cristaux.ts`). Le doigt la creuse et la relève ; la lumière se recalcule, seulement là où il est passé.
- **Rien ne disparaît.** La neige ôtée va quelque part : en bourrelet, en tas au bout du trait, en grains qui tombent et s'entassent.
- **Du blanc sur du blanc ne se voit pas.** Il a fallu foncer le fond et donner une ombre d'un pixel à chaque grain.
- **Un fond calme là où ça bouge.** Quatre matières ont été comparées, à la taille du jeu : les grandes fougères de cristal cachaient les grains. Elles restent au bord, comme un cadre.

## Ce qu'on ne reprend pas

- Le service payant de Sprite Fusion (images et animations par IA) : nos images viennent de Gemini et de Canva.
- Le code de la scène animée de l'article : il n'a pas de licence. On en garde les idées.
- `Math.random`, que cette scène emploie : notre hasard est à graine.
- Les effets de combat de la bibliothèque (sang, tirs) : hors du ton du jeu.

## Sources

- La scène animée : <https://www.spritefusion.com/blog/opus-5-5-for-pixel-art-scenes>
- La méthode des brouillons : <https://www.spritefusion.com/blog/how-to-make-good-pixel-art-effects-with-claude>
- Trois règles pour un jeu soigné : <https://www.spritefusion.com/blog/how-to-make-a-polished-game-with-ai>
- La bibliothèque d'effets (MIT) : <https://www.spritefusion.com/pixel-art-vfx>
- Pixel Snapper (MIT) : <https://www.spritefusion.com/pixel-snapper/how-to-fix-ai-pixel-art>
