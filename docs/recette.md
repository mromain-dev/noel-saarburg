# La recette

La recette vérifie le jeu entier avant de l'offrir ([PLAN_NOEL.md](../PLAN_NOEL.md), session N11, faite le 20 décembre 2026).

## En bref

- **Le jeu se joue de bout en bout, sans erreur** : de l'écran du studio au générique, puis le retour à l'écran titre. Sur PC et en téléphone, le jeu compilé comme le jeu publié.
- **Le fil de Noël est juste** : la ville, puis une étape de la route avant chaque épreuve, les étangs, la plaine, le vol, et la fin. Les disquettes 2, 3 et 4. Le regard sur la chambre après les étangs et après la plaine.
- **Les couleurs tiennent** : 246 au plus sur une ligne, effets compris (la règle : 256 pour le pixel art).
- **Les deux audits de vitesse du 21 décembre 2026** (plus bas) : sur PC, tous les écrans tiennent 60 images par seconde, à 3,3 ms de calcul au plus en moyenne. En téléphone simulé, tout tient 58 à 60, sauf la tempête de la route (52 à 57). À essayer sur un vrai Android le 23 décembre (session N12).

## Comment la refaire

Deux vérifications, l'une rapide, l'autre longue.

```sh
npm test                       # dont tests/recette.test.ts : le fil de Noël suivi d'un bout à l'autre
npm run build && npm run recette               # le vrai jeu, dans un navigateur sans fenêtre, sur PC puis en téléphone (six minutes)
npm run recette -- --publie                    # la même chose sur le jeu publié
npm run recette -- --appareil pc               # pc, telephone ou tous
npm run recette -- --3d --appareil pc          # les effets de la puce graphique allumés, sur une puce simulée : ils se voient tous, sans erreur (sa vitesse ne dit rien d'un vrai appareil)
npm run recette -- --adresse http://localhost:4199/   # un serveur déjà lancé (npm run preview -- --port 4199)
```

La recette lance son serveur sur le port 4173. Si ce port est pris (un autre dossier du jeu y tourne), elle s'arrête et le dit : avant le 21 décembre, elle mesurait alors, sans le dire, le jeu de l'autre dossier.

Le rapport et une capture de chaque écran vont dans `essais/recette/` (pas gardés dans le dépôt).

**Le test du fil** (`tests/recette.test.ts`) suit le fil comme le jeu le suit. Chaque halte finie fait avancer la partie, qui est gardée. Chaque passage se joue jusqu'au bout. CONTINUER reprendrait au bon endroit. Il vérifie aussi que chaque écran nommé par le fil existe et qu'il est donné au jeu (`src/main.ts`).

**La recette dans le navigateur** (`scripts/recette.ts`) part d'une partie neuve et joue le vrai jeu. Sur chaque écran, elle regarde cinq secondes : le temps de calcul de chaque image, les images par seconde, les couleurs, les erreurs. Chaque notice d'avant une épreuve ([notice.md](notice.md)) se passe d'un appui. Puis elle finit l'écran comme le joueur (un appui), ou, pour une épreuve, en posant son état à la fin : la fin de l'épreuve, son passage et l'écran suivant se jouent alors pour de vrai. Sur la route, elle roule pied au plancher. Dans la bouteille, elle mesure aussi la lettre, trois plans plus loin : c'est le moment le plus long de l'intro.

Qu'une épreuve se finisse en jouant, ce sont ses pilotes de test qui le prouvent (`npm test`) : la ville, la route, les étangs, la plaine, le vol.

## L'audit de vitesse du 21 décembre 2026

Mathieu a joué le jeu entier : « le jeu rame ». L'audit a mesuré chaque écran, cherché les causes, et corrigé les plus lourdes, **sans changer un pixel**. Il a suivi les quatre lots de [audit-fluidite.md](audit-fluidite.md) et confronté chaque point aux mesures.

### En bref

- **Aucune régression depuis le 20 décembre** dans les écrans qui existaient : le jeu du 20 et celui du 21, mesurés tour à tour sur la même machine, donnent les mêmes temps.
- **Mais la recette ne voyait pas le pire** : elle regardait les cinq premières secondes de chaque écran. La lettre de la bouteille, quarante secondes plus loin, tournait à 30 images par seconde sur PC et à 8 en téléphone simulé.
- **Sept causes**, de la plus lourde à la plus légère, sont corrigées (ci-dessous).
- **Ce qui reste** : en téléphone simulé, la ville pendant un pas (48 ms par image) et la route (15 à 33 ms). Sur PC, tout est sous 7 ms.

### Les causes trouvées, par coût

1. **La lettre de la bouteille** (`lumieresFloues`, `src/bouteille/rendu.ts`). Chaque pixel de l'écran mesurait sa distance aux neuf lumières floues du fond : un million de `Math.hypot` par image. 30 ms par image sur PC, 121 ms en téléphone. Chaque lumière ne parcourt plus que le carré qui l'entoure : 2 ms sur PC, 8 ms en téléphone.
2. **Deux fonctions jamais compilées pour de bon par le navigateur** : la lumière de la ville (`eclairer`) et la passe finale de la route (`couleurs`). Appelées une fois par image avec deux boucles sur tous les pixels, elles étaient reprises en cours de boucle puis quittées (223 et 1 080 fois en neuf secondes, lu avec `--trace-deopt`). La ville jetait **180 Mo de mémoire par seconde**, 35 passages du ramasse-miettes par seconde. Elles se calculent maintenant par une fonction appelée une fois par ligne : 11 Mo par seconde dans la ville, 3 à 4 passages.
3. **La ville refaisait tout à chaque image**, même Peter immobile. Elle garde maintenant sa vue et sa lumière fixe tant que l'œil ne bouge pas ([moteur.md](moteur.md), « Écrire une boucle qui va vite »). Immobile ou en tournant : 13 ms avant, 5 ms. Une image entièrement refaite (pendant un pas) reste à 12 ms.
4. **WebGL pour poser une seule image.** L'image était envoyée à la carte graphique à chaque fois, et les 547 images du jeu au chargement. Dans le navigateur de mesure (sans carte graphique), 4 ms par image sur PC, hors de notre code : le fil principal passait de 16 à 19 % de son temps hors du script, 3 % maintenant. Le chargement est deux fois plus court (0,8 s avant, 0,4 s). Le jeu passe au rendu « canvas » de Phaser ; `?webgl` remet l'ancien, pour comparer. **À vérifier sur un vrai appareil** : avec une vraie carte graphique, le gain peut être plus petit.
5. **Chaque écran se redessinait à chaque image de l'écran**, même sans pas de logique joué : 60 fois par seconde pour 50 pas, 120 ou 144 fois sur un écran rapide. Une cadence (`src/core/cadence.ts`) ne redessine que si un pas a été joué ; les cinq écrans qui glissent entre deux pas gardent leur lissage quand ils en ont le temps.
6. **Les gels à l'entrée d'un écran.** La lecture des images fabriquait une chaîne « #rrggbb » par pixel. La ville : 1,1 s de gel sur PC, 0,3 à 0,45 s maintenant. Une séquence peinte : 0,37 s, 0,03 à 0,06 s. La bouteille : 0,32 s, 0,06 à 0,12 s.
7. **Des boucles écrites pixel par pixel à travers une fonction** : les couches de décor (`EcranAnime`), le ciel de la marche et de la montée, la rivière de la bouteille, le fond du studio, le fond de la seconde lettre. Elles écrivent un pixel d'un coup (`src/gfx/tampon.ts`).

Ce qui n'est **pas** une cause, mesures à l'appui : une fuite d'un écran à l'autre (trois tours du jeu entier : les écouteurs, les écrans actifs, les textures et la mémoire ne montent plus après le premier tour) ; le son (il est calculé hors du fil du jeu) ; la manette à l'écran.

### Avant et après

Le jeu d'avant l'audit (`b0b048f`) et celui d'après, mesurés tour à tour sur la même machine, cinq secondes par écran, deux secondes après son entrée. Temps de calcul d'une image (la logique et le dessin), en millisecondes : moyenne / 95 % des images / la pire. Le budget : 16,6 ms à 60 images par seconde. « Téléphone » : un Pixel 7 simulé, le processeur ralenti quatre fois.

| Écran | PC avant | PC après | Téléphone avant | Téléphone après | Images par seconde, téléphone |
| --- | ---: | ---: | ---: | ---: | ---: |
| Le studio | 5,9 / 8,7 / 20 | 1,4 / 2,6 / 4 | 22 / 31 / 40 | 7 / 13 / 18 | 36 → 60 |
| La marche | 7,6 / 9,6 / 18 | 1,7 / 2,2 / 3 | 30 / 33 / 36 | 8 / 10 / 12 | 29 → 60 |
| L'écran titre | 2,0 / 3,1 / 4 | 0,7 / 1,0 / 2 | 7 / 9 / 11 | 3 / 4 / 5 | 60 → 60 |
| La bouteille, la rivière | 8,1 / 13 / 35 | 2,9 / 5,6 / 13 | 36 / 58 / 68 | 11 / 30 / 38 | 24 → 51 |
| **La bouteille, la lettre** | **30 / 34 / 46** | **1,9 / 2,6 / 3** | **121 / 126 / 134** | **8 / 11 / 15** | **8 → 60** |
| **La ville**, immobile | **16 / 23 / 36** | **4,7 / 12 / 13** | **60 / 68 / 72** | **20 / 48 / 51** | **15 → 42** |
| La route, étape 1 | 7,6 / 14 / 44 | 5,0 / 6,3 / 21 | 26 / 35 / 43 | 23 / 29 / 81 | 31 → 38 |
| La route, étape 3 | 9,5 / 15 / 47 | 6,5 / 7,5 / 24 | 37 / 43 / 73 | 33 / 38 / 107 | 23 → 28 |
| La route, étape 4 | 5,6 / 9,2 / 33 | 3,4 / 4,3 / 19 | 19 / 25 / 45 | 15 / 22 / 65 | 39 → 53 |
| La route, étape 5 | 5,8 / 9,7 / 29 | 3,4 / 4,5 / 20 | 20 / 26 / 50 | 14 / 20 / 68 | 38 → 56 |
| Les étangs | 0,7 / 0,9 / 1 | 0,4 / 0,5 / 1 | 3 / 4 / 5 | 2 / 2 / 3 | 60 → 60 |
| La plaine | 1,4 / 2,0 / 5 | 0,9 / 1,1 / 2 | 6 / 7 / 13 | 4 / 5 / 6 | 60 → 60 |
| Le vol | 1,9 / 3,3 / 9 | 1,1 / 1,2 / 4 | 6 / 7 / 9 | 4 / 5 / 6 | 60 → 60 |
| Le passage | 1,5 / 2,6 / 9 | 0,9 / 1,6 / 8 | 7 / 10 / 37 | 5 / 8 / 31 | 60 → 60 |
| Une séquence peinte | 1,6 / 1,9 / 5 | 0,4 / 0,6 / 3 | 7 / 9 / 20 | 2 / 4 / 12 | 60 → 60 |
| La seconde lettre | 5,5 / 7,2 / 20 | 1,8 / 2,4 / 4 | 22 / 25 / 62 | 8 / 11 / 14 | 36 → 60 |
| Le générique, la bande | 0,9 / 1,1 / 1 | 0,5 / 0,8 / 1 | 4 / 5 / 8 | 2 / 3 / 4 | 60 → 60 |
| Le générique, le mur | 1,4 / 1,7 / 4 | 0,9 / 1,3 / 5 | 6 / 7 / 8 | 4 / 5 / 8 | 60 → 60 |

Dans la colonne « après », la moyenne compte les images de l'écran où rien n'est redessiné (une sur six à 60 Hz, pour les écrans qui ne glissent pas).

### La preuve que rien ne change à l'image

- **Dix-huit empreintes** : 60 à 200 images de chaque rendu lourd (la marche, les quatre plans de la bouteille, la ville en promenade, les cinq étapes de la route conduites par le pilote des tests, la seconde lettre, le studio, la montée, la fenêtre, l'écran titre), dessinées par le code d'avant et par celui d'après. Les dix-huit empreintes sont identiques.
- **La ville** : `tests/ville-vue-gardee.test.ts` compare, octet pour octet, la vue gardée à la vue refaite, sur toute la carte, pendant une partie, et quand un réglage du relief change.
- **Sans WebGL** : sur les seize écrans, sur PC et en téléphone, l'image montrée par le navigateur est, pixel pour pixel, celle que le moteur a calculée.

### L'audit de Mathieu, point par point

| Point de [audit-fluidite.md](audit-fluidite.md) | Suite | Pourquoi, avec les chiffres |
| --- | --- | --- |
| T1, le 16/9 : 42 % de pixels en plus | Constat juste | Il pèse sur tout, mais n'explique pas un écran à 30 ms. |
| T2, ne pas redessiner sans pas joué (13 écrans) | Fait | `Cadence` : 50 dessins par seconde au lieu de 60, 120 ou 144. |
| T2, les 5 écrans qui glissent | Fait, autrement | Ils gardent leur lissage à 60 Hz ; sur un écran rapide, ils ne se redessinent entre deux pas que si le dessin coûte moins d'un tiers d'une image de l'écran. Le coût à 120 Hz ne se mesure pas ici (le navigateur de mesure bat à 60) : un test le simule (`tests/cadence.test.ts`). |
| T3, `Phaser.CANVAS` contre `Phaser.AUTO` | Fait : canvas | 4 ms par image de moins sur PC dans le navigateur de mesure, image identique. À confirmer sur un vrai appareil (`?webgl`). |
| Lot 2, `EcranAnime` en 32 bits, sans `cycles.map()` | Fait | La marche : 7,6 ms, 1,7 ms. |
| Lot 2, la banque des séquences | Fait | Gardée pour tout le jeu, et lue par nombres : 0,37 s de gel, 0,03 à 0,06 s. |
| Lot 2, `dessinerRiviere`, `lumieresFloues`, `dansLaTache` | Fait | La lettre : 30 ms, 1,9 ms. `Math.hypot` est gardé (le remplacer pourrait changer un pixel), mais sur les seuls carrés des lumières. |
| Lot 2, `brume.voiler` deux fois par image | Écarté | Les deux appels voilent deux couches différentes (derrière et devant la bouteille). La houle de la brume, elle, est calculée une fois par colonne. La rivière : 8,1 ms, 2,9 ms. |
| Lot 2, `dessinerLogo` du menu | Écarté | L'écran titre est à 0,7 ms sur PC et 3 ms en téléphone après `EcranAnime.rendre` et la cadence : l'objectif (moins de 10 ms en téléphone) est tenu. |
| Lot 2, `src/sequence/rendu.ts` | Fait en partie | Le fond noir et les bandes se remplissent d'un coup. `dessinerEclat`, `dessinerPhares`, `appliquerPalette` : écartés, une séquence est à 0,4 ms sur PC et 2 ms en téléphone. |
| Lot 3, le cache du tampon et du halo | Fait | La vue gardée, la lumière gardée, le halo gardé : 13 ms, 5 ms immobile. |
| Lot 3, plus de fonctions ni d'allocations par image | Fait là où ça coûte | La lumière : de 180 Mo jetés par seconde à 11. Les fonctions de `dessinerLaVue` restent : elles ne tournent plus que pendant un pas. |
| Lot 3, l'écriture en 32 bits | Fait | Dans la lumière, qui écrit toute la vue. |
| Lot 3, l'éclairage un pas sur deux si la ville reste au-dessus de 20 ms en téléphone | **Pas fait : à décider** | Immobile, la ville est à 20 ms de moyenne en téléphone simulé ; pendant un pas, à 48 ms. Un éclairage un pas sur deux changerait l'image (les lampes vacilleraient à 25 images par seconde) et n'aiderait pas pendant un pas, où tout est refait. À décider après l'essai sur le vrai téléphone. |
| Lot 4, la table `PLIEE` dans `couleurs()` | Écarté | Elle change des pixels (à une teinte près) : hors de la règle de cet audit. Son gain n'a pas été mesuré. |
| Lot 4, la racine des normales rondes | Écarté | Petit gain attendu, non mesuré. |
| Lot 4, la sortie anticipée sans lampe | Écarté | Le test existe déjà, lampe par lampe. |
| Lot 4, les petites allocations | Écarté | La route ne jette que 2 Mo par seconde (zéro à deux passages du ramasse-miettes par seconde). |
| Lot 4, l'objectif : la route sous 15 ms en téléphone | **Pas tenu** | 14 à 33 ms selon l'étape. Le gain du lot vient d'ailleurs : `couleurs` par ligne (7,6 ms, 5,0 ms sur PC à l'étape 1). |

### Ce qui restait

Les trois premiers points ont été traités le soir même, par le deuxième audit (plus bas).

1. **La ville pendant un pas, en téléphone simulé : 48 ms par image.** Tout y est refait, comme avant. Pistes : l'éclairage un pas sur deux (change l'image), ou passer le calcul de la vue (`dessinerLaVue`) en lignes, comme la lumière.
2. **La route en téléphone simulé : 15 à 33 ms**, avec quelques images isolées à 65-107 ms (une à trois en cinq secondes, sans doute la compilation des nouvelles fonctions, elle aussi ralentie quatre fois). La passe finale coûte encore les deux tiers de l'image.
3. **La fenêtre de l'intro entière** (« REVOIR L'INTRO ») : pendant les cloches, son dessin monte à 20-50 ms dans les essais hors navigateur. L'intro courte, celle du premier lancement, n'y passe que quelques secondes. Non traité.
4. **`Math.hypot`** jette de la mémoire (le studio : 11 Mo par seconde). Le remplacer par une racine pourrait changer un pixel de temps en temps : gardé.

### Ce qui ne se vérifie que sur un vrai appareil

- Le rendu sans WebGL : le gain réel, et la netteté des pixels sur Android et sur Safari. Comparer avec `?webgl`.
- Un écran à 90, 120 ou 144 Hz : la cadence y divise le travail par deux ou plus ; ici, seul un test le simule.
- Le « téléphone » de ces tables est un PC ralenti quatre fois : un vrai Android récent est souvent plus rapide, un ancien plus lent.

### La recette du 21 décembre 2026, après l'audit

Le jeu tel qu'il sera (une étape de route à la fois, la notice avant chaque épreuve), joué de bout en bout par `npm run recette`. Moyenne (95 % des images) en millisecondes ; images par seconde en téléphone simulé. Aucune erreur.

| Écran | PC | Téléphone | Images par seconde, téléphone | Couleurs par ligne |
| --- | ---: | ---: | ---: | ---: |
| Le studio | 1,9 (4,3) | 6,7 (14) | 60 | 82 |
| La marche | 1,9 (3,3) | 8,3 (14) | 60 | 110 |
| L'écran titre | 0,7 (1,1) | 2,7 (5,7) | 60 | 143 |
| La bouteille, la rivière | 3,4 (7,5) | 14 (34) | 48 | 95 |
| La bouteille, la lettre | 2,6 (4,9) | 9,9 (16) | 60 | 24 |
| Une notice | 0,7 à 0,9 | 2,6 à 3,5 | 60 | 21 à 44 |
| **La ville** | **5,3 (9,7)** | **22 (52)** | **39** | 240 |
| La séquence de l'arrivée | 0,5 (1,1) | 2,7 (6,5) | 60 | 129 |
| **La route, étape 1** | 5,7 (9,1) | **23 (32)** | **37** | 92 |
| Les étangs | 0,5 (1,0) | 1,5 (2,4) | 60 | 69 |
| **La route, étape 4** | 7,4 (10) | **31 (40)** | **29** | 102 |
| La plaine | 1,1 (2,1) | 4,4 (7,5) | 60 | 135 |
| La route, étape 5 | 3,7 (5,8) | 14 (19) | 57 | 98 |
| Le vol | 1,3 (2,6) | 5,1 (8,2) | 60 | 163 |
| Un passage (la disquette) | 1,1 à 1,3 | 4,5 à 4,7 | 60 | 3 |
| Le générique | 0,6 (1,0) | 2,3 (4,8) | 60 | 5 |

## Le deuxième audit du 21 décembre 2026, le soir

Mathieu a demandé un deuxième tour, « avec le talent d'un codeur des années 80 », et les moyens de 2026. Il part du jeu laissé par le premier audit (`3b652c0`), et garde la même règle : **pas un pixel ne change**, sauf une nuance sur dix mille points dans la lumière de la ville.

### En bref

- **En téléphone simulé, tout le jeu tient 58 à 60 images par seconde, sauf un écran** : l'étape 4 de la route, la tempête, à 52-57. Avant : 39 pour la ville, 29 à 57 pour la route, 48 pour la rivière.
- **Sur PC, 60 partout** : la moyenne la plus lourde est à 3,3 ms par image, pour 16,7 permises.
- **On entre dans chaque écran sans attendre.** La ville gelait le jeu 1,7 seconde ; elle s'ouvre en 0,17.
- **La méthode** : ne jamais calculer deux fois la même chose, ne jamais toucher un pixel qui n'en a pas besoin, et travailler pendant les temps morts. Tout est décrit dans [moteur.md](moteur.md).

### Ce qui a été fait, lot par lot

1. **La route, deux fois plus vite** : la palette d'une ligne se garde quand la suivante a la même, les lignes d'un seul tenant vont au plus court, plus aucune mémoire jetée par image.
2. **La ville pendant un pas** : une table dit, colonne par colonne, ce qui est déjà couvert ; ce qui est caché n'est plus calculé.
3. **La lumière de la ville, la brume et la route par des noyaux WebAssembly** : les boucles les plus chaudes, en C, quatre nombres à la fois. `?sansnoyau` les éteint.
4. **La rivière, les deux lettres, la fenêtre** : on ne repeint que ce qui bouge ; le givre est mis en tables.
5. **Les entrées d'écran** : l'épreuve se prépare pendant que le joueur lit la notice, dans ce qui reste de chaque image.
6. **La palette tourne, pas l'image** : l'eau qui coule et les lumières qui scintillent se lisent en une fois par pixel, comme sur l'Amiga. La brume aussi. La rivière de la bouteille passe de 12,4 à 8,8 ms par image en téléphone simulé.

### Avant et après

Dans Node, sur la même machine, une image en millisecondes, du début du tour à sa fin.

| Image | Avant | Après |
| --- | ---: | ---: |
| La route, étapes 1 à 5 | 4,9 à 7,5 | 1,3 à 1,9 |
| La ville, vue entièrement refaite | 10,6 | 3,5 (6,1 sans noyau) |
| La rivière de la bouteille | 7,1 | 2,9 |
| La main dans l'eau | 6,6 | 2,7 |
| La lettre de la bouteille | 3,5 | 1,3 |
| La seconde lettre | 3,5 | 1,2 |
| La fenêtre de l'intro | 8,6 | 1,4 |

Le gel à l'entrée d'un écran, en téléphone simulé, en venant de l'écran qui le précède dans le jeu, en millisecondes.

| Entrée | Avant | Après |
| --- | ---: | ---: |
| La marche | 309 | 66 |
| La montée | 149 | 16 |
| La fenêtre | 470 | 53 |
| L'écran titre | 505 | 19 |
| **La ville** | **1 658** | **170** |
| La route, étape 1 | 622 | 113 |
| Les étangs | 628 | 28 |
| La plaine | 442 | 69 |
| Le vol | 459 | 63 |

Le prix : une à trois images de la notice durent 50 à 67 ms au lieu de 17, pendant que l'épreuve se prépare. Seule la neige de la notice bouge à ce moment-là.

La recette entière, jouée par `npm run recette` à la fin des deux audits. Moyenne (95 % des images) en millisecondes. Aucune erreur.

| Écran | PC | Téléphone, avant | Téléphone, après | Images par seconde, téléphone |
| --- | ---: | ---: | ---: | ---: |
| Le studio | 1,6 (3,3) | 6,7 (14) | 7,0 (13) | 60 |
| La marche | 1,9 (3,3) | 8,3 (14) | 7,5 (13) | 60 |
| L'écran titre | 0,5 (0,8) | 2,7 (5,7) | 2,0 (3,6) | 60 |
| **La bouteille, la rivière** | 2,0 (3,4) | 14 (34) | **8,4 (15)** | 48 → **60** |
| La bouteille, la lettre | 0,8 (1,4) | 9,9 (16) | 3,2 (5,8) | 60 |
| Une notice | 0,6 à 0,9 | 2,6 à 3,5 | 2,5 à 3,7 | 60 |
| **La ville** | 3,2 (5,9) | 22 (52) | **12 (19)** | 39 → **58** |
| La séquence de l'arrivée | 0,6 (1,0) | 2,7 (6,5) | 2,6 (5,4) | 60 |
| **La route, étape 1** | 2,1 (3,6) | 23 (32) | **7,9 (14)** | 37 → **60** |
| Les étangs | 0,4 (0,6) | 1,5 (2,4) | 1,8 (3,2) | 60 |
| **La route, étape 4** | 3,3 (6,1) | 31 (40) | **15 (21)** | 29 → **52** |
| La plaine | 1,2 (2,1) | 4,4 (7,5) | 4,7 (7,5) | 60 |
| **La route, étape 5** | 1,4 (2,4) | 14 (19) | **6,2 (10)** | 57 → **60** |
| Le vol | 1,2 (1,7) | 5,1 (8,2) | 5,1 (9,0) | 60 |
| Un passage (la disquette) | 1,1 à 1,3 | 4,5 à 4,7 | 4,6 à 5,2 | 60 |
| Le générique | 0,6 (0,9) | 2,3 (4,8) | 2,1 (3,5) | 60 |

D'une recette à l'autre, la ville a donné 51 puis 58 images par seconde, et l'étape 4 de la route 57 puis 52 : la machine de mesure compte pour quelques images.

### La preuve que rien ne change à l'image

- **Dans le navigateur** : 2 143 images de tous les écrans, avancées pas à pas, avant et après les deux derniers lots. Toutes identiques, avec et sans `?dessins`.
- **Hors du navigateur** : les empreintes de la marche, de la bouteille, de la ville, de la route, des lettres, du studio et de la fenêtre, lot après lot.
- **La route** : 12 687 images de courses entières, par tous les temps, le noyau comparé au TypeScript. Aucun pixel faux.
- **De la fenêtre à l'écran titre** : zéro pixel d'écart d'une image à l'autre. L'écran titre reprend la fenêtre de l'intro, et la neige continue.

### Ce que 2026 propose, et qu'on n'a pas pris

- **WebGPU, le dessin dans un fil à part, la mémoire partagée** : chacun oblige à réécrire la moitié du moteur, ou à perdre des appareils. Le jeu tient déjà son rythme sans eux.
- **Une bibliothèque de plus** : aucune. Les noyaux sont rangés dans le code, sans dépendance.

### Essayé, puis écarté

- **Un tour de chauffe** : dessiner trente images de la ville pour personne pendant la notice, pour que le navigateur compile le code avant l'entrée. La première image de la ville tombe de 200 à 90 ms. Mais la notice saccade deux fois plus (55 images en retard au lieu de 27), et un joueur qui passe la notice attend davantage. Pas gardé.

### Ce qui reste

1. **L'essai sur un vrai Android** (session N12). Le « téléphone » de ces tables est un PC ralenti quatre fois. À comparer là-bas : `?webgl`, `?sansnoyau`.
2. **La première image de la route et de la ville** coûte encore 100 à 170 ms en téléphone simulé : le navigateur y compile le code pour la première fois. Elle tombe au changement d'écran, où elle se voit peu.
3. **L'étape 4 de la route, la tempête** : 52 à 57 images par seconde en téléphone simulé, et la ville pendant ses deux premières secondes, le temps que son code soit compilé.

## Les mesures du 20 décembre 2026 (avant l'audit)

Le jeu compilé, dans une machine de Claude. « Téléphone » : l'écran et le doigt d'un Pixel 7, le processeur ralenti quatre fois (un Android moyen). Ce n'est pas un vrai téléphone : le vrai test reste celui de Mathieu.

Temps de calcul d'une image, en millisecondes (la logique et le dessin). Le budget : 20 ms, un pas de 1/50 de seconde.

| Écran | PC | Téléphone | Images par seconde, téléphone | Couleurs par ligne |
| --- | ---: | ---: | ---: | ---: |
| Le studio | 3 | 13 | 55 | 82 |
| La marche | 4 | 18 | 43 | 106 |
| L'écran titre | 7 | 35 | 25 | 60 |
| La bouteille | 5 | 31 | 28 | 97 |
| **La ville** | **15**, puis **10** | **72**, puis **41** | **13**, puis **21** | 244 |
| La route, étapes 1 à 3 | 5 | 19 à 21 | 39 à 43 | 58 à 94 |
| La route, étape 4 | 6 | 23 | 37 | 101 |
| La route, étape 5 | 3 | 11 | 59 | 100 |
| Les étangs | 1 | 2 | 60 | 71 |
| La plaine | 1 | 4 | 60 | 137 |
| Le vol | 1 | 4 | 60 | 159 |
| Le passage, avec le regard | 3 | 10 | 59 | 54 |
| Le passage, avec la disquette | 1 | 5 | 60 | 5 |
| Le générique | 1 | 3 | 60 | 8 |

Le jeu publié donne les mêmes chiffres, à une ou deux millisecondes près. Aucune erreur, aucun fichier manquant, ni dans le jeu compilé ni dans le jeu publié.

## Ce que la recette a trouvé

1. **La ville en téléphone : 13 images par seconde.** Elle recalcule, à chaque image, la lumière de la nuit et le relief, pixel par pixel (`dessinerLaVue`, `eclairer`, `poserImage`, les ombres du relief). La logique n'en souffre pas : `PasFixe` joue jusqu'à cinq pas par image et garde le rythme.

   **Allégée le même jour** ([ville.md](ville.md), « La ville allégée ») : des gains exacts, qui ne changent aucun pixel, et les ombres du relief retirées, invisibles à l'œil. La ville passe à **21 images par seconde** en téléphone (41 ms par image, contre 72) et à 10 ms sur PC (contre 15). Elle rejoint l'écran titre et la bouteille (25 à 28). Si Mathieu sent encore la saccade sur son Android : calculer la lumière une image sur deux. C'est pour N12.
2. **L'écran titre et la bouteille en téléphone : 25 à 28 images par seconde.** Ce sont des écrans lents et doux : la saccade se voit peu.
3. **La route en téléphone : 37 à 43 images par seconde.** C'est jouable. L'étape 5 est la plus légère.
4. **Après le vol, pas de regard sur la chambre.** Le fil mène du vol à la fin, pas à la route : la navette ne reprend pas ses couleurs dans le jeu de Noël. C'est prévu : la chambre de la fin vient en janvier.
5. **Les épreuves sont légères** : les étangs, la plaine et le vol tiennent leurs 60 images par seconde, même en téléphone.

## La règle la plus importante, épreuve par épreuve

À vérifier en jouant, le 23 décembre. Qu'est-ce que l'enfant reçoit ici ?

- **Les étangs** : le droit de jouer. On ne peut pas y perdre.
- **La plaine** : une nuit sans peur. L'enfant dort ; les ombres se défont en neige.
- **Le vol** : être libre, et piloter. La fin file vers le soleil.
- **La fin** : ne plus être seul. Pour Noël, le générique ; la fin entière viendra (N6).
