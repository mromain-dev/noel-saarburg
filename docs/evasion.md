# L'évasion (épreuve 5, la navette)

Conçue le 2 décembre 2026 ([mondes.md](mondes.md)), précisée le 6 décembre 2026 pour le fil ([progression.md](progression.md)).
Deux lots de [PLAN_FIL.md](../PLAN_FIL.md) : le vol (lot 5) d'abord, la partie à pied (lot 8) ensuite. Le vol est fini et dans le fil (20 décembre 2026) ; la forteresse reste à faire.

## En bref

Après l'étape 5 de la route : Peter a suivi la voiture noire jusqu'à la grande maison. C'est la nuit du 24 au 25 décembre 1986, avant le jour.
Deux temps, comme dans le jeu évoqué :

- **A. La forteresse.** Peter entre dans la grande maison de 1986. Ce n'est plus la maison vide de la ville : c'est la forteresse que l'enfant imagine. Peter y porte l'armure du héros de ses jouets. Il monte jusqu'à la pièce aux barreaux.
- **B. Le vol.** L'enfant prend les commandes de la navette. Les barreaux sautent. Ils sortent par la fenêtre, au-dessus de la cascade, et volent jusqu'au matin.

Durée : dix minutes (six à pied, quatre en vol). Jeu évoqué : Turrican 2 (l'élan, l'exploration, le passage en vaisseau, la grande musique ; ni ses niveaux, ni ses armes par leur nom).

**Version courte** : le vol seul. Tant que la partie A n'existe pas, l'épreuve commence dans la pièce aux barreaux.

## Le passage

La ligne de la voix, avant la disquette 6 : « C'est toi, en bas ? Je vois tes phares. Monte ! »

## A. La forteresse (lot 8)

**Ce qu'on fait.** Vue de côté. Peter court, saute, tire devant lui. Le décor est fait de cases de 16 pixels ; il défile dans les deux sens.

- **L'armure** est celle d'un bonhomme de jouet : gros gants, casque rond. Elle tire des boules de lumière, pas des balles.
- **Les ennemis sont des jouets de la forteresse** : des robots à ressort qui marchent, des toupies qui foncent, des canons à bouchon au plafond. Touchés, ils tombent en pièces de jouet (un ressort, une roue, une vis). Jamais de sang.
- **La vie** : trois cœurs de l'armure. Un jouet qui touche en retire un. Des piles, cachées, en rendent.
- **Trois étages**, vers le haut :

| Étage | Le lieu | Ce qu'on y apprend |
| --- | --- | --- |
| 1. La cave et la cour | Des caisses, des tuyaux, la cascade qu'on entend. | Courir, sauter, tirer. |
| 2. Les escaliers | Un grand escalier qui tourne, des paliers, des portes. Un ascenseur de jouet. | Les plates-formes qui bougent, les canons. |
| 3. Le grenier | Des poutres, des malles, la lucarne. Au bout, la porte de la pièce. | Tout, et le gardien. |

- **Le gardien** : devant la porte, un grand robot de fer-blanc, les trois chapeaux des ombres peints sur le torse. Il n'attaque pas : il barre. On vise la clé qui tourne dans son dos. Elle saute, il s'arrête, les bras ballants. La porte est derrière.
- **Des coins cachés** : chaque étage a un détour, avec une pile et un petit jouet à regarder. On est récompensé de fouiller.
- **Les points de passage** : le début de chaque étage. Après la défaite, on y reprend.

**Les commandes.**

| | Courir | Sauter | Tirer |
| --- | --- | --- | --- |
| Clavier | flèches gauche et droite | flèche haut, ou X | Espace |
| Manette | croix ou stick | bouton du bas | bouton de gauche |
| Doigt | deux flèches en bas à gauche | un bouton en bas à droite | un autre, à côté ; le tir peut rester continu |

**Ce qu'on reprend.** Peu : c'est le plus gros morceau neuf. La carte en texte (`src/ville/carte.ts`, le modèle), les lutins, la lumière. Le décor en cases et son défilement sont à écrire.

## B. Le vol (lot 5)

**Ce qu'on fait.** Défilement vers la droite, sur quatre plans. La navette de la chambre, blanche, vue de côté. **C'est l'enfant qui pilote** : c'est lui qu'on joue.

- **Voler** : huit directions, dans tout l'écran.
- **Tirer** : des boules de lumière orange, devant. Le tir est continu si on garde le bouton.
- **Trois temps** :

| Temps | Durée | Le décor | Ce qui vient |
| --- | --- | --- | --- |
| La sortie | 30 s | La pièce, les barreaux qui sautent, la cascade, le pont. | Rien : on apprend à voler entre les maisons. |
| La Sarre | 80 s | La rivière, les toits de Saarburg sous la neige, le sapin illuminé suspendu. | Une centaine de bonbons qui volent : des papillotes en files qui ondulent, en deux files, en pointe de flèche, de grosses sucettes lentes. Calme au début, dense à la fin. Touchés, ils éclatent en paillettes, en sucre et en bolduc. |
| Les sapins | 80 s | La forêt, les collines, des nuages bas. | Dix silhouettes à chapeau, portées par de grands corbeaux, parfois deux ensemble. Trois fois, la grande ombre, portée par deux corbeaux ; la dernière vers la fin. Elles ne tirent pas : elles tentent d'attraper. |
| Le ciel | 40 s | Au-dessus des nuages. Le jour se lève. | Plus rien. On vole. |

- **Les ombres ne meurent pas.** Touchées trois fois chacune, elles perdent leur chapeau, qui tombe en tournant ; dessous, rien : elles se défont en neige. La grande ombre prend six coups : elle se défait en neige, bien plus de flocons, et ses deux corbeaux s'en vont, libres.
- **La vie** : trois chocs. Un choc fait tomber une aile en panne un instant (la navette penche), pas d'explosion. Au troisième : Guru Meditation, puis on reprend au début du temps en cours. Au milieu de la Sarre (quarante secondes), les ailes perdues reviennent, une à une, avec deux notes douces (22 décembre 2026 ; `rendreLesAiles`, `vol.ts`).
- **Le ciel** : plus aucun ennemi, plus de tir. Quarante secondes à voler dans la lumière. Les commandes marchent toujours : on fait ce qu'on veut.

**Les commandes.**

| | Voler | Tirer |
| --- | --- | --- |
| Clavier | les quatre flèches | Espace |
| Manette | croix ou stick | bouton du bas |
| Doigt | la navette suit le doigt, un peu en avant de lui | elle tire toute seule |

**Ce qu'on reprend.**

| Brique | Où |
| --- | --- |
| La parallaxe | `src/marche/rue.ts` |
| Les maisons, le pont, la rivière de Saarburg | `assets/marche/`, `src/marche/quai.ts` (vus d'en haut : de nouvelles images, la même palette) |
| Le ciel copper, l'aube | `src/gfx/copper.ts` |
| Les lutins, la neige | `src/gfx/lutin.ts`, `neige.ts` |
| Les étoiles en profondeur (le ciel de la fin) | `src/titre/` |

## Le geste et le sourire (entre nous)

- **Le geste** : ouvrir le chemin, puis lâcher les commandes. À pied, on joue Peter. En vol, on joue l'enfant. Le joueur change de mains sans qu'on lui dise.
- **Ce qu'on voit** : dans la navette, deux silhouettes derrière la verrière. La petite est devant.
- **Le gardien** n'est pas vaincu : on l'arrête. Il reste debout, comme un jouet dont le ressort est fini.
- **Le sourire** : dans le ciel, sans ennemi, la première chose que fait la navette toute seule (si le joueur ne touche à rien pendant deux secondes) : un looping.
- La bouteille est déjà partie dans la rivière : dans « La Sarre », on peut la voir flotter, en bas. Rien ne la montre.

## L'écran

- 456 × 256 (le 16/9). En haut à gauche : les cœurs (A) ou les ailes (B). Rien d'autre.
- A : le décor en cases, deux plans (les murs du fond, les cases où l'on marche), la lumière des lampes et des tirs.
- B : quatre plans ; le ciel copper passe de la nuit au rose, puis au bleu clair.

## Le son

- **La musique** : `src/music/evasion.ts`, deux morceaux. A : tendue, en marche, une basse qui pousse. B : la grande musique du jeu, large, en majeur, l'air de la route enfin entier et triomphant. C'est le morceau le plus important du jeu : lire [composer.md](composer.md), mesurer, faire écouter. Le morceau B, « Le vol », est fait (20 décembre 2026, ci-dessous) ; le morceau A attend la forteresse.
- Dans « Le ciel », la musique s'allège : l'air seul, puis presque rien.
- **Les bruitages**, calculés : le tir, les bonbons qui éclatent et les pièces de jouet qui tombent (des tintements), le ressort du gardien, les barreaux qui sautent, le moteur de la navette.

## Les images

| Image | Lot | Taille à l'écran |
| --- | --- | --- |
| La navette de côté, à plat : cinq poses de roulis, la panne, le looping en huit poses | 5 | 48 × 20 à 48 × 30 |
| Les quatre plans du vol, en bandes : les toits de Saarburg, la rivière, la forêt, les nuages | 5 | 640 × 64 à 640 × 128 |
| Le premier plan, douze objets qui passent devant la navette, et douze choses étranges et douces, vues une fois | 5 | 20 × 32 à 200 × 40 |
| Les bonbons volants (papillotes, sucettes), les trois silhouettes sur leurs corbeaux, les chapeaux | 5 | 15 × 7 à 32 × 32 |
| La pièce aux barreaux, vue de côté, et la fenêtre qui s'ouvre | 5 | 320 × 256 |
| Planche de Peter en armure : courir (six poses), sauter, tirer, touché | 8 | 24 × 32 |
| Les cases de la forteresse, trois jeux (cave, escaliers, grenier) | 8 | 16 × 16 |
| Les jouets ennemis, leurs pièces ; le gardien | 8 | 16 × 16 à 64 × 96 |

Aucun jouet ne ressemble à un jouet de marque. Aucune lettre, aucun logo.

## Les étapes du vol (lot 5)

1. **La logique, sans image.** `src/evasion/vol/etat.ts`, `vol.ts` (`avancer(etat, actions)`), `vagues.ts` (ce qui vient, quand, tiré de la graine), `tests/evasion-vol.test.ts`.
   - Un joueur de test qui esquive et tire finit le vol ; un joueur immobile perd dans « La Sarre ».
   - Dans « Le ciel », rien ne peut toucher la navette.
   - La navette ne sort jamais de l'écran. La même graine et les mêmes actions donnent le même vol.
2. **L'écran, dessiné par code.** `src/evasion/vol/rendu.ts`, `src/scenes/EvasionScene.ts`, l'adresse `#evasion` (et `#vol`). **Faite** (session N3, 19 décembre 2026).
3. **Le ciel, l'aube, la neige.** **Faite** (session N7, 20 décembre 2026).
4. **Les images.** **Faite** (session N7, 20 décembre 2026).
5. **Le son, la musique, le looping, la fin** : `halteFinie(this, 'evasion')`. **Faite** (session N7, 20 décembre 2026).

## Les étapes de la forteresse (lot 8)

1. **Le héros dans un décor en cases, sans image.** `src/evasion/forteresse/carte.ts`, `corps.ts` (courir, sauter, tomber, se cogner), `tests/evasion-forteresse.test.ts`. Et tout de suite un écran d'essai (`#forteresse`) : le saut se règle à la main, avec Mathieu.
2. **Le tir, les jouets, la vie.**
3. **Les trois étages** : les cartes, les plates-formes, les coins cachés, les points de passage. Un joueur de test finit chaque étage.
4. **Le gardien, la porte**, puis l'enchaînement avec le vol.
5. **Les images, le son.**

## Questions pour Mathieu

- **L'armure** : celle d'un bonhomme précis de vos jouets ? Décris-la, sans la marque.
- **Les trois chapeaux** : les méchants restent des silhouettes jusqu'au bout. D'accord ?
- **La partie à pied** : si le temps manque, on garde le vol seul.

## Où en est la programmation

**Le vol, étape 1 : faite** (session C1, 10 décembre 2026). La logique, sans image et sans Phaser, dans `src/evasion/vol/` :

- `etat.ts` : l'état du vol, en nombres simples. Les ennemis, les tirs et les événements vivent dans des listes de taille fixe, faites une fois. La pose de la navette pour l'image (`poseDe` : droite, monte, descend, penche, looping).
- `vagues.ts` : ce qui vient dans chaque temps, tiré de la graine. Rien dans la sortie ni dans le ciel. Dans la Sarre, des files d'hélices qui ondulent, des hélices qui entrent à la hauteur de la navette, des ballons lents (devenus des bonbons le 20 décembre 2026 : des papillotes et des sucettes). Dans les sapins, les trois ombres, l'une après l'autre.
- `vol.ts` : `avancer(etat, commandes)`, un pas de 1/50 s, et `reprendre(etat)` après la défaite. Les commandes : une direction de −1 à 1 (flèches, croix, stick), le tir tenu, ou le doigt (la navette se tient 28 pixels devant lui et tire toute seule).

Ce qui est réglé, et qu'on pourra retoucher à l'écran :

- La navette : 2,4 pixels par pas, avec un peu d'élan. Un tir toutes les 8 pas. Sa boîte de choc est plus petite que son image : elle pardonne.
- Un choc : une aile en panne une seconde (la navette penche, ralentit, s'enfonce un peu), puis deux secondes de garde. Le jouet qui l'a touchée tombe en pièces (depuis le 20 décembre : le bonbon éclate) ; l'ombre remonte guetter, les mains vides.
- Une ombre guette à droite une à trois secondes, en suivant la navette des yeux, puis fond sur elle. Trois coups : elle perd son chapeau, qui saute et tombe en tournant ; elle se défait en neige ; son corbeau s'en va. Au bout de trente secondes, elle s'en va d'elle-même.
- Le ciel : plus de tir, et ce qui restait s'en va sans rien toucher. Deux secondes sans toucher aux commandes : un looping de deux secondes, sur un cercle de 30 pixels, vers l'avant et par-dessus. Trop près d'un bord, la navette glisse d'abord vers le milieu. Une commande l'arrête net.
- Le décor défile de 1 à 1,5 pixel par pas (`distance`, pour la parallaxe de l'étape 2).
- Les événements de chaque pas, pour le son et l'image : `barreaux`, `tir`, `touche`, `pieces` (devenu `eclat`), `chapeau`, `choc`, `defaite`, `temps`, `looping`, `fin`.

Les tests (`tests/evasion-vol.test.ts`) : un pilote de test qui esquive et tire finit le vol sans défaite, pour cinq graines, et défait au moins deux ombres ; un joueur immobile perd dans « La Sarre » ; un bonbon touché éclate sur place, dérive un peu et s'efface ; rien ne touche dans le ciel, même une ombre posée sur la navette ; la navette ne sort jamais de l'écran, sous des commandes au hasard, le doigt hors de l'écran, la panne et le looping ; la même graine et les mêmes commandes donnent le même vol ; un pas ne crée rien.

**La mesure** : un pas prend environ 0,2 µs sur PC et ne jette presque rien (moins d'un octet par pas, seulement quand un ennemi entre). Deux pièges évités, à retenir pour la suite : une petite fonction qui rend un nombre à virgule (`borne`) et un `? :` qui mêle un entier et un nombre à virgule font jeter de la mémoire à chaque appel. Dans le code d'un pas, on écrit `Math.max(a, Math.min(b, v))`.

**Le vol, étape 2 : faite** (session N3, 19 décembre 2026). L'écran, le décor dessiné par code, les poses de la navette en images. On l'ouvre par l'adresse terminée par `#evasion` (ou `#vol`). Il n'était pas encore dans le fil : il y est depuis la session N7.

- `dessins.ts` : le décor dessiné par code, en bandes qui se répètent, chacune avec sa vitesse, sa teinte et ses cycles de couleurs, et les lutins.
  - La sortie : le mur de la forteresse, la fenêtre aux quatre barreaux, la cascade qui coule par cycle (ôtée le 20 décembre 2026, ci-dessous), le pont et ses lanternes. Une bande qui ne se répète pas.
  - La Sarre : les nuages de la nuit, les collines et le château, les toits de Saarburg aux fenêtres allumées, la rivière et ses reflets qui tremblent (deux cycles).
  - Les sapins : les montagnes, les nuages bas, la forêt, les grands sapins chargés de neige.
  - Le ciel : les nuées du matin et la mer de nuages sur trois plans.
  - Les lutins : la navette de secours, les hélices, les ballons (devenus les papillotes et les sucettes), les corbeaux, l'ombre avec et sans chapeau, le chapeau en huit angles, les pièces, les barreaux, les ailes, une bouteille qui flotte et un sapin suspendu, guirlandes allumées.
- `images.ts` : les poses de la navette, tirées des planches (`assets/evasion/`), et le looping en huit images. S'il en manque une, l'écran garde la navette dessinée par code.
- `rendu.ts` : l'image, du fond vers l'avant.
  - Le ciel copper, une teinte par ligne, qui passe de la ville à la forêt, puis du violet au rose et au clair dans « Le ciel ».
  - Les étoiles et les flocons, par la lumière ajoutée, sans limite de couleurs.
  - La parallaxe : la sortie et la Sarre partagent leurs bandes ; entre la Sarre et les sapins, puis entre les sapins et le ciel, un voile passe et tout le décor change d'un coup derrière lui (voir « Retouche du 20 décembre 2026, après l'essai sur iPad »). Avant, un nouveau décor entrait par la droite, plan par plan : les plans lointains gardaient l'ancien près d'une minute.
  - Les tirs et leur halo, les ennemis, la navette et la lueur de sa tuyère, les barreaux qui sautent, les ailes en haut à gauche.
  - Un jouet touché se défait en trois pièces (depuis le 20 décembre : le bonbon éclate en paillettes) ; une ombre défaite donne des flocons et un chapeau qui tourne, et son corbeau s'envole.
- `commandes.ts` : le clavier (les flèches, Espace), la manette (stick, croix, A ou R2) et le doigt, ramenés aux commandes du vol. Au doigt, la manette à l'écran : la croix en huit directions et TIRER (`DISPOSITIONS.evasion`).
- `textes.ts` : le récit de la défaite, sur l'écran « Guru Meditation » : « LA NAVETTE SE POSE DANS LA NEIGE. UN PEU DE REPOS, ET ON REPART. » **Proposé à Mathieu.** Un appui, et le vol reprend au début du temps en cours.
- `EvasionScene` : `?graine=` pour un autre vol, `?temps=sarre|sapins|ciel` pour commencer plus loin, `?dessins` pour tout voir dessiné par code. Des bruitages déjà faits en attendant le son : le tir, la cloche des barreaux, le choc. Pas de musique : la session N4 la compose. À la fin, l'écran « À suivre ».
- Une ombre guette maintenant plus à droite (`GUET_X`, dans `vagues.ts` depuis le 21 décembre ; à 70 pixels du bord), pour l'écran plus large.

**Retouche du 19 décembre 2026, après le premier essai de Mathieu** (« maniabilité lourde, sprite pas esthétique ») :

- **La maniabilité** : la navette va plus vite (3 pixels par pas au lieu de 2,4) et répond tout de suite : deux pas pour partir, deux pour s'arrêter (`VITESSE`, `ELAN`, `vol.ts`). Au doigt, elle suit plus vite. Entre deux pas, l'image la fait glisser (`avantX`, `avantY`) : plus de saccade quand l'écran tourne plus vite que la logique.
- **Le roulis** : comme dans les jeux de tir de l'époque, elle reste à plat et roule sur elle-même. Cinq poses : en montant, on voit son ventre ; en descendant, le dessus de ses ailes (inversé le 20 décembre 2026, après l'essai sur iPad). Un dixième de seconde d'une pose à l'autre, et elle revient à plat quand on lâche (`roulis`, `rangDuRoulis`).
- **La navette calculée** (`navette3d.ts`) : en attendant la nouvelle planche de Gemini, le jeu la calcule une fois au lancement, à partir d'un petit modèle en trois dimensions (la navette de la chambre : la coque blanche, les ailes en delta, le nez gris, la verrière, les deux canons orange, trois tuyères). Chaque pose est rendue en pixels nets, ombrée par paliers, cernée de sombre. Cinq poses de roulis, seize de looping, la panne. Trente millisecondes au lancement, rien pendant le jeu.
- **La flamme** de la tuyère s'allonge quand la navette file vers l'avant.
- **La planche à demander** : [prompts-gemini.md](prompts-gemini.md), partie X, X4, avec un guide des poses fait par le code (`assets/evasion/guides/navette-guide.png`, `node --no-warnings scripts/guide-navette.ts`). L'ancienne planche (T2) n'est plus convertie : ses images penchaient la navette de trente degrés.
- **La planche est arrivée** le soir même (`vol-navette-roulis-gemini.jpg`, au premier essai) et elle est dans le jeu : 48 pixels de long à plat, réduite par la moyenne. La navette calculée reste là si la planche manque, ou avec `?dessins` pour comparer.
- **La pose à plat** (20 décembre 2026, Mathieu) : la deuxième de la planche, de profil. En montant, la navette passe à la première (son ventre) ; en descendant, aux trois d'après, jusqu'au dessus des ailes (`aPlat`, `imageDeLaPose`, `images.ts`). La navette calculée garde la sienne au milieu.

**Les bonbons** (20 décembre 2026, Mathieu : « ce sont des bonbons qui volent et explosent en lâchant des petits objets, paillettes, morceaux de sucre, bolduc ») :

- Les jouets volants de la Sarre deviennent des bonbons. Les hélices sont des **papillotes** : un bonbon rond et rayé, entre deux bouts de papier tortillés qui battent comme des ailes, en quatre couleurs (rouge dans un papier rose, vert dans un papier doré, or dans un papier d'argent, violet dans un papier bleu ciel). Les ballons sont de **grosses sucettes** à spirale, sur leur bâton, avec un nœud de bolduc, en trois couleurs ; leur spirale tourne. Les vagues ne changent pas : les mêmes files, les mêmes vitesses, les mêmes boîtes de choc (`papillote`, `sucette`, `vagues.ts`).
- **Touché, un bonbon éclate** (la phase `eclate`, l'événement `eclat`, et les mêmes tintements) : un petit éclair, un anneau qui s'ouvre, puis ce qu'il gardait part tout autour et retombe doucement en se balançant : vingt-six paillettes de six couleurs, qui tournent en tombant et scintillent par moments, dix grains de sucre, plus lourds, et quatre brins de bolduc frisés, rouge, or ou vert, qui tournent sur eux-mêmes. L'éclat reste en l'air, dérive un peu avec le vent, clignote et s'efface au bout d'une seconde et demie (`DUREE_DE_L_ECLAT`, `vol.ts`).
- L'éclat est un effet, calculé à l'image d'après une graine et le temps (`eclat`, `rendu.ts`) : rien ne se garde d'une image à l'autre, aucune mémoire jetée. Il n'est pas sur la planche de Gemini.
- La planche à demander pour les bonbons et les ombres : [prompts-gemini.md](prompts-gemini.md), partie X, X3. En attendant, le jeu les dessine par code.
- Ce que l'enfant reçoit : rien ne meurt et rien ne se casse. Chaque tir réussi ouvre une friandise, comme on ouvre une papillote à Noël, et le ciel se remplit de paillettes. C'est une fête, pas une bataille.

**Les décors** (20 décembre 2026, Mathieu : « des effets de parallaxe entre les plans et des objets devant ; pour les décors, ce mélange de mystère, de mélancolie et d'étrangeté douce ») :

- **Des plans plus nombreux.** Chaque temps se compose de plans qui vont chacun à sa vitesse (la navette va à 1). Du fond vers l'avant :

| Temps | Les plans, et leur vitesse | Le premier plan |
| --- | --- | --- |
| La sortie | les nuages hauts (0,05), les collines et le château (0,12), les toits (0,3), le quai (0,55), la Sarre (0,6), le mur et la fenêtre (1) | le lampadaire, les lampions, la branche (1,6) |
| La Sarre | les nuages hauts (0,05), les collines et le château (0,12), les toits (0,3), le quai (0,55), la Sarre (0,6) | le lampadaire, les lampions, la branche (1,6) |
| Les sapins | les montagnes (0,1), les nuages bas (0,2), la forêt (0,3), les grands sapins (0,6) | le rameau de sapin, la cime, la lanterne pendue (1,6) |
| Le ciel | les nuées du matin (0,05), la mer de nuages sur trois plans (0,15, 0,35, 0,7) | rien encore |

- **Le quai**, nouveau plan entre les toits et la Sarre : un garde-corps de fer sous la neige, des tilleuls taillés, un banc où personne ne s'assoit, de vieux lampadaires allumés ; un sur quatre est éteint. Chaque lampe allumée pose un petit halo chaud, calculé (`lueurs`, `quai`, `dessins.ts` ; `poserAvecSesLueurs`, `rendu.ts`).
- **Le premier plan** : de temps en temps, une fois toutes les quatre ou cinq secondes, un objet passe **devant** la navette, plus vite que tout le décor (1,6). Il entre par le haut ou par le bas de l'écran et n'en couvre que le bord : le milieu, où l'on joue, reste libre. Presque en ombre chinoise, un liseré de lune sur les bords, de la neige dessus ; seules ses lumières sont vives, avec leur halo. Dans la ville : le haut d'un lampadaire, une guirlande de lampions dont deux sont éteints (la fête est finie), une grosse branche nue aux glaçons. Dans les sapins : un rameau qui pend, la cime d'un sapin, une lanterne pendue à une ficelle, allumée par on ne sait qui. Leur suite se tire de la graine, case par case, sans rien garder en mémoire ; d'un temps à l'autre, ceux du temps d'avant finissent de passer (`premierPlanDuVol`, `dessins.ts` ; `dessinerLePremierPlan`, `rendu.ts`). Rien dans le ciel : au-dessus des nuages, on vole sans rien devant.
- **Les halos** se notent pendant qu'on pose le décor et se dessinent ensuite, d'un coup : ainsi l'image ne jette toujours aucune mémoire.
- **Le ton**, pour les images à venir : du mystère (des lumières dont on ne sait pas qui les a allumées), de la mélancolie (des choses laissées là sous la neige), une étrangeté douce (des choses un peu à côté du réel, jamais inquiétantes). Aucun visage, aucune personne. Les bandes qui se répètent restent sobres ; les choses étranges ne passent **qu'une fois** chacune, sinon leur étrangeté s'use. Les prompts : [prompts-gemini.md](prompts-gemini.md), partie X : X1 (la Sarre en trois plans, avec le quai), X2 (les sapins en trois plans), X5 (les nuages), X6 (douze objets du premier plan), X7 (douze choses étranges et douces : une lune trop grande, une grande roue arrêtée où une seule nacelle est allumée, une porte toute seule dans la forêt, un escalier qui monte dans les nuages…), avec la place de chacune dans le vol.
- Ce que l'enfant reçoit : partout où il passe, quelqu'un a laissé une lumière allumée. Il ne sait pas qui ; il sait qu'on l'attendait. La ville dort, mais elle n'est pas vide pour lui.

Les tests (`tests/evasion-rendu.test.ts`) : chaque temps, avec et sans images, remplit l'écran et tient en 256 couleurs pour le pixel art ; les plans du fond vont moins vite que ceux de devant ; le premier plan passe devant la navette, plus vite que tout le décor, et rien dans le ciel ; la sortie et la Sarre se raccordent ; d'un temps à l'autre, le voile couvre tout et le décor change d'un coup ; les poses et le looping ; le décor attend que les barreaux sautent ; les commandes ; l'adresse ; la manette à l'écran ; le texte de la défaite.

**La mesure** : une image prend 0,4 ms en moyenne dans le navigateur, 2,8 ms au plus (moins de 6 ms dans le test), et ne jette aucune mémoire (moins de 8 octets par image, mesuré).

**Les images** : les prompts des sept planches (la Sarre et les sapins par plans, les bonbons et les ombres, la navette refaite, les nuages et le ciel, le premier plan, les choses étranges et douces) sont dans [prompts-gemini.md](prompts-gemini.md), partie X (la « partie S » du plan de Noël : la lettre S y était prise). Toutes reçues le 20 décembre 2026, et dans le jeu (ci-dessous, « étapes 3 à 5 »).

### La musique du vol

Faite le 20 décembre 2026 (session N4 du plan de Noël). Le détail, temps par temps : [music/README.md](../music/README.md), « Le vol ».

- **Un seul morceau**, `music/evasion-vol.mod` (`evasionVol`, `src/music/evasion.ts`), qui a la durée exacte du vol : la sortie 30 s, la Sarre 80 s, les sapins 80 s, le ciel 40 s, au pas près (144 noires par minute, un motif de trois mesures dure 5 s). Les passages d'un temps à l'autre sont écrits dans la musique : un roulement, un silence, le coup de cymbale. Au bout, il tourne sur le « presque rien » du ciel.
- **L'air de la route**, en entier et en la majeur : dans la Sarre, d'abord une octave plus bas, comme un cor, puis à sa hauteur ; dans les sapins, tel qu'il était sur la route, en la mineur, puis en majeur ; au bout des sapins, fa, sol, la : il se pose enfin. Dans le ciel, la boîte à musique le chante seule, puis la flûte, puis presque rien.
- **Le looping** : un bruitage, la musique continue. Une volée de harpe qui monte et redescend avec la navette, et la boîte à musique en bas, en haut, puis quand elle se pose ; seulement la, si et mi, qui vont avec tout le ciel (`assets/bruitages/looping.wav`, rendu par `npm run musique`).

**Pour l'écran (session N7)**, tout est dans `src/evasion/musique.ts`, testé (`tests/evasion-musique.test.ts`) :

```ts
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { LOOPING, MORCEAU, type ConsigneDuVol, avancerLaMusique, demarrerLaMusique, musiqueNeuve, reprendreLaMusique } from '../evasion/musique';

const appliquer = (c: ConsigneDuVol | null) => {
  if (!c) return;
  if (c.genre === 'jouer') musique.jouer(MORCEAU, c.fondu, true, c.ordre, c.temps);
  else if (c.genre === 'sauter') musique.sauterA(c.ordre, c.temps, c.fondu);
  else musique.arreter(c.fondu);
};
// À la création : this.son = musiqueNeuve(); this.ecoute = { contient: (e) => aSignale(this.vol, e) }; appliquer(demarrerLaMusique(this.son, this.vol)).
// À chaque pas fixe, après avancer(vol, commandes) :
appliquer(avancerLaMusique(this.son, this.vol, this.ecoute, musique.positionDe(MORCEAU)));
if (aSignale(this.vol, 'looping')) audio.son(LOOPING.nom, 1, LOOPING.volume);
// Après l'écran de défaite, avec reprendre(vol) : appliquer(reprendreLaMusique(this.son, this.vol)).
```

- Au départ, et avec `?temps=`, la musique part au début du temps où commence le vol. Si le son n'est pas encore débloqué (pas encore de geste), elle est redemandée au motif suivant.
- Au début de chaque motif, si la musique et le vol se sont écartés de plus de 0,4 s (un onglet caché), elle saute au motif où en est le vol, en 0,12 s.
- À la défaite, elle s'efface en 1,2 s (le piano de « Guru Meditation » prend la suite) ; à la reprise, elle repart au début du temps, comme le vol. Au bout du ciel (`fin`), elle s'éteint en 2,5 s avec l'image.
- Les barreaux sautent à 0,5 s (`barreaux`) ; la cymbale tombe à 0,42 s : le son part un peu après l'image, ils se rejoignent.

**Écouter** : `npm run ecoute -- music/evasion-vol.mod --vol` écrit `ecoute/evasion-vol-loopings.mp3` (le vol entier, et quatre loopings dans le ciel, à 196, 208, 216,5 et 224 s). Le prompt pour Gemini, avec ce MP3 :

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (Chris Hülsbeck, David Whittaker, Tim Wright). Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod). J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR (c'est l'étalon de ton jugement)
La grande musique d'un jeu offert à Noël, dans l'esprit de Turrican 2 : un enfant s'évade en navette, la nuit de Noël. C'est le morceau le plus important du jeu. Il doit donner une impression de liberté et de joie, jamais de peur. Il cite un air entendu plus tôt dans le jeu (la radio de la route, en la mineur, qui finissait toujours en suspens) : ici, l'air est en la majeur, en entier, et il se pose enfin sur la. Le son doit rester celui d'un Amiga de 1990 : 4 voies, 8 bits, du grave et du corps.

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; voies 1 et 4 à gauche, 2 et 3 à droite ; 144 noires par minute, 4/4, vitesse 6.
CE QUE FAIT CHAQUE VOIE : 1. basse au galop ou basse profonde tenue · 2. batterie, timbales, taikos ; dans le ciel, une nappe en quinte · 3. le chant aux cuivres, les coups de cuivres, une boîte à musique au pont ; dans le ciel, l'écho · 4. guitare saturée en accords de puissance, ou chœur ; dans le ciel, boîte à musique et flûte de Pan.
HARMONIE : la majeur ; l'air A sur la, fa, do, sol, la, fa, sol, mi ; l'air B sur fa, sol, mi m, la, fa, sol, la, mi. En la majeur, seul le do devient do dièse sur l'accord de la.
PLAN ET MINUTAGES :
0 à 30 s, la sortie : roulement de timbales, coup de cymbale à 0,4 s (des barreaux sautent), appel des cuivres au ralenti, batterie à demi-vitesse puis en entier, montée, silence vers 29,5 s.
30 à 110 s, la Sarre : entrée en coups de cuivres ; l'air A (36,7 s) et l'air B (50 s) une octave plus bas ; l'air A à sa hauteur avec le chœur (63,3 s) ; le pont à la boîte à musique (76,7 s) ; l'air B (83,3 s) ; une fanfare (96,7 s) ; deux mesures de mi, silence vers 109,5 s.
110 à 190 s, les sapins : taikos et toms ; l'air en la mineur, en bas (116,7 s) ; une montée (143,3 s) ; l'air en la majeur, en entier, avec timbales et chœur (156,7 s) ; fa, sol, la : l'air se pose sur la (183,3 s).
190 à 230 s, le ciel : l'air seul à la boîte à musique sur une nappe ; l'air B à la flûte de Pan et son écho (203,3 s) ; presque rien (220 s). Quatre loopings : une volée de harpe de 2 s, à 196, 208, 216,5 et 224 s.
MESURES DÉJÀ FAITES : sur la sortie, la Sarre et les sapins, −15,8 dB, crête 0,87, graves (< 150 Hz) 19 %, corps (150 à 500 Hz) 30 %, médium 37 %, aigus (> 2 kHz) 14 %. Le ciel −21 à −29 dB. Shadow of the Beast : graves 10 à 27 %, corps 32 à 47 %, aigus 5 à 12 %.
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; marque « incertain » tout avis sur les très hauts aigus ou les clics.

CE QUE JE VEUX SAVOIR
1. Impression générale : est-ce que ça sonne Amiga de 1990 ? Qu'est-ce qui trahit le « fait par ordinateur » ?
2. L'air : reconnaissable d'une partie à l'autre ? chantable ? Sa résolution sur la, à 186,7 s, se sent-elle comme une arrivée ?
3. Fausses notes ou frottements, avec minutage (surtout le majeur sur les accords de mi m et de sol).
4. Mélange : qui masque qui ? les cuivres une octave plus bas (36,7 à 63,3 s) sont-ils clairs ou boueux ? la guitare ?
5. Les passages à 30, 110 et 190 s : naturels ? trop brusques ?
6. Le ciel : l'allègement est-il beau, ou trop vide ? Les loopings vont-ils avec la musique, à leur volume ?
7. Défauts de son : boucles audibles, saturation, crépitement.
8. Écart avec la demande : liberté, joie, jamais de peur : tenu, à moitié, manqué, avec minutage.

FORME DE LA RÉPONSE
A. Tableau des problèmes : minutage, voie, ce que tu entends, gravité.
B. Les cinq corrections les plus utiles, en termes de tracker (note, octave, Cxx, effet, instrument).
C. Ce qui fonctionne déjà, en trois lignes au plus.
Pas de compliments généraux. « Incertain » si tu ne peux pas trancher.
```

### Le vol, étapes 3 à 5 : faites

Session N7 du plan de Noël, 20 décembre 2026. **Le vol est fini, et il est dans le fil** : après la cinquième étape de la route, le passage mène au vol ; au bout du ciel, `halteFinie(this, 'evasion')`, puis le passage (`SCENES.evasion = 'evasion'`, `src/scenes/fil.ts`). Le parc n'existe pas encore : après le vol, l'écran « À suivre ».

- **Les images de Gemini** à la place des dessins (planches X1 à X7, [prompts-gemini.md](prompts-gemini.md), partie X) :
  - Les décors en bandes : les collines et le château, les toits, le quai, les montagnes, la forêt, les grands sapins, les nuages hauts et bas, la mer de nuages sur trois plans (`assets/evasion/decor-couches.json`, palette `vol.palette.json`). La sortie, la Sarre et les nuées du matin restent dessinées par code : l'eau coule par cycles de couleurs.
  - Les bonbons, les corbeaux, les ombres et leurs chapeaux (`bonbons-couches.json`, sur leur palette).
  - Le premier plan : neuf objets sur douze (`objets-couches.json`). La sortie : les glaçons, le linge, les lampions. La Sarre : le lampadaire, les lampions, la branche, le toit. Les sapins : le rameau, la cime, la lanterne (l'enseigne et le cerf-volant ôtés le soir même, ci-dessous). Le jeu trouve seul leurs lampes dans l'image et leur pose un halo (`lampesDe`, `images.ts`). Toujours rien devant dans le ciel : la mèche de nuage avait un bord coupé droit.
  - Les choses étranges, chacune **une seule fois**, glissent derrière une bande du décor, leurs fenêtres allumées (`PASSAGES_ETRANGES`, `rendu.ts`). Dans la Sarre : la grande roue arrêtée, la barque, le manège. Dans les sapins : la roulotte, la porte toute seule, le cheval de bois, le bonhomme de neige. Dans le ciel : le clocher, le phare et l'escalier posés sur la mer de nuages, et la montgolfière qui monte (le code la rogne de son nuage).
  - `?dessins` garde tout dessiné par code, pour comparer.
- **La lune** (X7), trop grande, suit l'enfant toute la nuit, presque immobile, dans un voile de brume. Au matin, elle se couche derrière la mer de nuages (`LUNE`, `rendu.ts`).
- **L'aube** : dans le ciel, le soleil sort de la mer de nuages et monte, dans une grande lueur douce (`SOLEIL`, un effet calculé).
- **La neige** tombe sur trois plans : cent vingt flocons au loin, cinquante-six au milieu, quatorze petits cristaux devant la navette. Chaque plan glisse avec le décor, à sa vitesse. Elle est plus clairsemée à la sortie et cesse en cinq secondes au-dessus des nuages (`NEIGE`, `rendu.ts`).
- **La cabine** : la verrière de la navette s'allume d'une lumière chaude, et on y voit deux têtes, une grande et une petite devant (`peuplerLaVerriere`, `images.ts`). Aucun visage : deux ombres, côte à côte.
- **La musique** (faite en N4) est branchée comme prévu ci-dessus. Elle part avec le vol, se recale à chaque motif, s'efface à la défaite et repart à la reprise. Chaque looping joue son petit air.
- **La fin** : au bout du ciel, plus rien ne vient. La navette finit son looping, se remet à plat et file vers le soleil (`envolee`, `vol.ts`). L'image devient lumière en deux secondes et demie (`FIN_EN_BLANC`), reste blanche une demi-seconde (`APRES_LA_FIN`), puis le passage.

Les tests ajoutés : le premier plan en images et ses lampes ; chaque chose étrange passe une fois ; la lune couchée au bout du ciel ; la verrière, ses deux têtes, la petite devant ; le soleil et la neige ; la fin qui devient lumière ; `envolee` (la navette va vers le soleil, le looping se finit, plus aucun événement, le décor continue de défiler). L'écran entier, avec toutes les images, tient toujours en 256 couleurs par ligne pour le pixel art.

**La mesure** : une image prend 1,15 ms dans la sortie et la Sarre, 1 ms dans les sapins, 0,8 ms dans le ciel (navigateur sans fenêtre), et ne jette pas de mémoire (environ 2 octets par image, sous les 8 du test). Le piège de la session : un nombre à virgule passé d'une fonction à l'autre dans le dessin fait jeter de la mémoire ; on le range dans un champ (`this.d`, `this.fraction`) ou on passe un entier (`d256`).

**Ce que l'enfant reçoit** : il n'est plus seul dans la cabine ; quelqu'un est assis à côté de lui. Partout, des lumières restées allumées. La lune l'accompagne toute la nuit. Et au bout, il vole droit dans le lever du soleil : la nuit est finie, et il n'a pas eu peur.

À essayer par Mathieu : la fin en lumière (trop longue, trop courte ?), la place des choses étranges, la taille des deux têtes dans la verrière.

**Retouche du 20 décembre 2026, après l'essai de Mathieu sur iPhone** (« soucis d'affichage des décors ; la maniabilité du vaisseau avec les flèches est trop lourde, surtout vers le haut ; le vaisseau doit avoir un déplacement fluide et réactif ») :

- **La croix à l'écran** : sur son image, les flèches sont tout près du centre (de 0,31 à 0,65 du rayon ; la flèche du haut, la plus proche). La croix à huit directions n'allait à fond qu'à 0,85 du rayon : le pouce posé sur la flèche du haut ne donnait qu'un quart de la vitesse, sur celle du bas moins de la moitié. Elle va maintenant à fond dès la pointe des flèches (`A_FOND_HUIT`, 0,3 du rayon ; centre mort de 0,14 ; `lireLaCroix`, `src/input/manetteAEcran.ts`). Un test lit chaque pixel des flèches de l'image et vérifie qu'il donne la pleine vitesse. Sur un iPhone simulé, le pouce tenu 0,4 s sur chaque flèche fait monter, descendre, reculer ou avancer la navette de 68 pixels : les quatre pareils. Les étangs, qui ont la même croix, en profitent.
- **La navette** va un peu plus vite : 3,5 pixels par pas au lieu de 3 (la hauteur de l'écran en une seconde et demie), toujours deux pas pour partir et deux pour s'arrêter (`VITESSE`, `ELAN`, `vol.ts`).
- **Le premier plan sans coupe** : sur la planche, plusieurs objets entraient par un bord de leur case et y étaient coupés droit. Le premier plan défilant de côté, ces coupes se voyaient : la branche flottait en plein ciel, son tronc scié. Le jeu trouve maintenant ces coupes seul (`coupeDe`, `images.ts`) et les cache derrière le bord de l'écran : l'objet entre par le bord le plus proche de la coupe, et les rangées coupées sont ôtées (`sansSaCoupe`). La branche monte d'en bas ; du toit, on voit le faîte, la cheminée et la girouette ; des rameaux et de la lanterne, ce qui pend ; des glaçons, les glaçons seuls. L'enseigne (son support collé au bord) et le cerf-volant (pris dans une branche coupée) ne passent plus : rien ne pouvait cacher leur coupe. Un test vérifie qu'aucun objet du premier plan ne montre une coupe d'au moins six pixels (`COUPE_MIN`).
- **La cascade de la sortie** est ôtée : dessinée par code, à côté de la ville peinte, elle faisait une masse sombre au bord déchiqueté, comme une erreur d'affichage. Le mur de la grande maison, sa fenêtre et le pont restent.

**Retouche du 20 décembre 2026, après l'essai sur iPad** (« j'ai l'impression que les mouvements sont inversés par rapport à l'animation du sprite ; quand je mets vers le haut, l'animation du vaisseau me paraît surprenante ; problème de raccords entre les décors ») :

- **Le roulis inversé** : en montant, la navette montre maintenant son ventre (la première pose) ; en descendant, le dessus de ses ailes (les trois d'après). Comme un avion qui passe au-dessus de nous, puis plonge sous nos yeux (`vise`, `piloter`, `vol.ts`). La navette calculée suit : son nez baisse un peu quand elle descend (`navette3d.ts`). Deux tests le gardent.
- **Le voile entre deux temps** (`voile.ts`) : chaque plan du décor changeait à sa vitesse. Les plans lointains (0,1 pixel par pas) gardaient la Sarre près d'une minute en pleine forêt, coupés net, avec des trous de ciel entre les deux décors. À la place, un voile passe. Après la Sarre, une **bourrasque de neige** : des bancs qui filent vers la gauche, des traits de neige couchés par le vent ; elle monte en deux secondes, pendant les deux mesures de mi de la musique, et couvre tout pendant son silence. Avant le ciel, la navette **traverse les nuages** : des bancs roses et mauves qui descendent (elle monte), sur la cadence fa, sol, la ; ils couvrent tout sur la cymbale. Sous le voile, tout le décor change d'un coup (`VOILE` : 100 pas pour monter, 18 de part et d'autre du changement, 125 pour se lever). Puis le voile se lève sur le nouveau décor, entier, d'un bord à l'autre. La navette, les tirs et les ennemis passent devant lui ; les objets du premier plan s'y fondent, leurs lampes pâlissent. C'est un effet calculé : un vrai mélange, sans limite de couleurs, avec un léger relief qui bouge même quand il couvre tout. La sortie et la Sarre partagent leurs bandes : entre elles, pas de voile. Après une reprise, le temps recommence sans voile. Les colonnes où une bande pouvait s'arrêter (`coupes`) et le bord effrangé ne servent plus : ôtés.

**Ce que l'enfant reçoit** : la neige qui l'enveloppe, puis les nuages qui s'ouvrent sur le ciel. Rien ne se déchire sous ses yeux : le monde change comme dans un rêve, doucement.

## Le soleil (22 décembre 2026)

Si l'appareil a une puce graphique assez rapide, elle ajoute au ciel la lumière du matin (`src/gpu/vol/`, [PLAN_3D.md](../PLAN_3D.md)). Sinon, l'image peinte reste celle d'avant, au pixel près.

**Ce que le joueur voit.**

- **Pendant qu'il vole**, la lumière monte avec le soleil. Elle part de rien, cinq secondes après l'entrée dans le ciel : on ne la voit pas arriver. L'air devient rose, puis miel, autour du soleil. Des rayons larges passent entre les nuages et autour de la montgolfière. La mer de nuages s'allume par le dessus, une brume rose glisse entre ses plans. Quelques poussières d'or brillent dans la lumière.
- **À la fin**, la navette s'en va pour de bon : elle s'élance un peu, tourne le nez vers le soleil, et devient de plus en plus petite et de plus en plus claire. Un fil de lumière reste derrière elle. On la suit des yeux jusqu'au bout.
- **Le blanc** naît du soleil et gagne toute l'image, au même pas qu'avant (`FIN_EN_BLANC`), dans le même blanc chaud (`#fff8ec`). Il ne fait que monter : pas d'éclair.

**Comment c'est fait.**

- Le processeur peint l'image, comme toujours. Il note en plus la sorte de chaque pixel dans son opacité : le ciel, les nuées, les trois plans de la mer de nuages, la navette (`SORTES`, `rendu.ts`). Cela ne coûte rien : ce sont les teintes qui la portent.
- La puce s'en sert pour savoir ce qui cache le soleil et ce qui est devant (`soleil.wgsl`). Les ailes et la neige du premier plan ne sont jamais touchées.
- La logique ne change pas d'un pas (`vol.ts`). La place de la navette en perspective, le fil, le blanc et la montée de la lumière sont calculés dans `cadre.ts`, testé (`tests/gpu-vol.test.ts`).
- Si l'effet n'est prêt qu'en route, il entre en deux secondes. S'il s'arrête au milieu, l'image peinte reprend tout de suite.
- Si l'appareil demande moins de mouvement, rien ne scintille.
- L'image gardée pour la séquence qui suit reste l'image peinte : rien n'est relu sur la puce. Quand l'effet a joué, elle est tramée d'avance (`capturePourLaSuite`), car ce plan n'a que 192 teintes et montrerait de grands paliers.

**La mesure** : le processeur met 1,3 ms par image avec l'effet, 1 ms sans (navigateur sans fenêtre). La puce fait trois petites passes à demi-taille et une à l'écran : une quinzaine de lectures par pixel au plus. Budget : 8 ms.

**Pour comparer** : `?temps=ciel#evasion`, avec `?3d=oui` ou `?3d=non`.

**Ce que l'enfant reçoit** : il n'est plus enfermé, et il fait chaud. Le jour l'attendait.

## Plus de défi (21 décembre 2026)

Mathieu a joué le jeu entier : « un peu plus d'ennemis, il faut du challenge ; la partie shoot 'em up est un peu ennuyeuse ; mettre aussi la grosse ombre, portée par les corbeaux ».

- **La Sarre** : de 67 bonbons en moyenne à 112 (de 52 à 77 selon la graine, maintenant de 100 à 120). La montée est douce : une quinzaine dans les vingt premières secondes, une trentaine et plus dans chacun des trois quarts suivants. Les vagues se suivent de plus de trois secondes au début à une seconde et demie à la fin, et grossissent d'un bonbon passé le milieu. Deux formations de plus (`vaguesDeLaSarre`, `vagues.ts`) : **deux files**, une en haut, une en bas, qui laissent le milieu libre ; **la pointe de flèche**, cinq papillotes, celle du milieu devant. Les papillotes qui visent viennent jusqu'à trois.
- **Les sapins** : de 3 ombres à 13. Dix petites, à leurs heures (`PETITES`, à deux secondes près selon la graine), dont deux fois deux ensemble, l'une en haut, l'autre en bas. Chacune guette à sa place (six places, `PLACES_DE_GUET` : un écart en large, une hauteur au-dessus ou au-dessous de la navette) : deux ombres ne se cachent jamais l'une l'autre. Une petite ombre reste 24 secondes au plus (30 avant).
- **La grande ombre** (la sorte `grande`) : trois venues (`GRANDES`, vers 23 s, 47 s et 63 s), la dernière comme un petit « boss » doux, dix-sept secondes avant le ciel. Elle reprend les quatre images du grand de la plaine (`assets/plaine/ombre-grand-1.png` à `-4.png`, lues par `EvasionScene`, `grandeEnImages`) ; sans elles, ou avec `?dessins`, l'ombre à chapeau dessinée en grand. Deux corbeaux la portent, qui battent des ailes à contretemps.
  - Plus grosse : 51 × 54, une boîte de 34 × 42 (`BOITE_X`, `BOITE_Y`), qui pardonne comme les autres.
  - Plus lente : elle arrive à 1 pixel par pas (1,5 pour les petites), guette une demi-seconde de plus, fond à 1,7 pixel par pas (2,6 pour les petites ; la navette va à 3,5). On la voit venir. Elle guette plus à gauche que les petites (`GUET_DE_LA_GRANDE`).
  - Six coups (`VIE.grande`). Elle reste 22 secondes au plus, puis s'en va d'elle-même.
  - Défaite (l'événement `grande`, trois cloches graves) : pas de chapeau, elle n'en porte pas ; elle se défait en neige, 96 flocons sur toute sa taille, pendant 2,6 secondes ; ses deux corbeaux s'en vont, libres, chacun de son côté du ciel.
  - Celle qui reste quand le ciel commence s'en va sans rien toucher, comme les autres : ne pas la défaire ne coûte rien.
- **Les places** : `PLACES_ENNEMIS` passe de 24 à 48. Sans tirer, la fin de la Sarre montre jusqu'à 26 bonbons à la fois ; un test vérifie qu'aucun ne manque de place.
- **Les tests** : le pilote de test finit encore le vol sans défaite, pour cinq graines, et défait au moins huit petites ombres ; il défait les trois grandes. Les coups, la boîte, la lenteur, le choc, la fuite de la grande ombre ; la montée de la Sarre ; les places de guet.
- **La mesure** : une image prend toujours environ 1 ms, avec cinq ombres et la grande à l'écran comme avec quarante papillotes ; un pas, moins de 10 µs.
- **Ce que l'enfant reçoit** : rien ne meurt. La grande ombre devient de la neige, et ses corbeaux retrouvent le ciel. Plus on tire juste, plus il y a de paillettes et de flocons : la fête grandit avec le défi.
- **À régler en jouant** : un joueur simulé, qui ne décide que toutes les 0,4 seconde, finit les deux temps sans choc. Un vrai joueur en prendra : si c'est trop, espacer `PETITES`, ou rendre une aile quand une grande ombre se défait.
