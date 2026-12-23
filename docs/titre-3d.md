# La séquence titre en trois dimensions

La séquence « Infinite Mega Stars » refaite en vraie 3D, en temps réel, dans une seule page de moins de 100 ko.
Demandée par Mathieu le 22 décembre 2026 : impressionnante, fluide sur iPhone 16, avec les techniques 3D les plus récentes.

**C'est une page à part** : elle ne suit ni la résolution, ni les 256 couleurs, ni le pas fixe de l'Amiga. Sa version en gros pixels, plus bas, ouvre le jeu depuis le 22 décembre 2026 ([titre.md](titre.md), « Dans le jeu »).

## Ce qu'on voit

| Instant | Image |
| --- | --- |
| Avant l'appui | Les étoiles dérivent dans la nébuleuse. « Appuie pour lancer » |
| 0 à 2,3 s | Le saut : les étoiles s'étirent, la caméra s'enfonce |
| 2,3 à 10 s | Seize lettres de chrome sortent du soleil et frappent la barrière, une par coup de la musique. La maille de triangles s'allume, ondule et déforme ce qui est derrière |
| 11,4 s | Le dernier S : la barrière éclate en sept mille triangles, une onde de lumière traverse la nébuleuse |
| Ensuite | Le logo tourne doucement, la neige tombe et se pose sur les lettres, le thème continue |

Un appui rejoue. Le doigt qui glisse tourne autour du logo.
Le minutage vient de la séquence d'origine (`src/titre/minutage.ts`) et la musique est la même, note pour note.

## La version en gros pixels

`titre-pixel.html` : la même séquence, la même musique, à la résolution des jeux du studio, 456 × 256.
Demandée par Mathieu le 22 décembre 2026, avec une précision : seule la résolution compte, pas de limite de couleurs.

- Tout est calculé en 456 × 256, puis chaque pixel devient un carré d'un nombre entier de pixels de l'écran, comme dans le jeu. Sur un iPhone 16 couché : des carrés de 4 × 4. Debout : 2 × 2, donc une image plus petite. Mieux vaut le tenir couché.
- Les bords restent francs : aucun lissage.
- Les lettres ont le contour bleu nuit puis violet du logo peint, et un chrome plus proche du sien : bleu, blanc, orange.
- Les étincelles et les flocons sont des carrés posés sur la grille, avec une traînée d'un pixel. Il y en a cinq fois moins par choc : à cette taille, davantage brouillerait l'image.
- Les lignes de la barrière font un pixel. Ce qu'elle déforme glisse de pixel en pixel.
- Des croix brillent aux coins des lettres, comme sur les vieux logos.
- « APPUIE POUR LANCER » et l'aide sont dans les lettres du jeu, dans l'image.

**Dans le jeu.** C'est elle qui ouvre le jeu, depuis le 22 décembre 2026 (Mathieu : « Tu peux l'intégrer dans l'intro du jeu »). Comment, et ce qui joue sur un appareil sans WebGPU : [titre.md](titre.md), « Dans le jeu ».
La page à part, elle, avance au rythme de l'écran et tourne sur le thème entier.
Dans le jeu, le traîneau du père Noël traverse la scène ([titre.md](titre.md), « Le décor de chaque jeu »). Pas sur les pages à part : il ne tiendrait pas dans les 100 ko.

## Les commandes de la page

- `titre-3d.html#mesure` : affiche les images par seconde, le temps de la puce et la définition de la scène.
- `titre-3d.html#sdr` : sans les blancs plus clairs que le blanc (HDR), pour comparer.
- `titre-3d.html?test` : la page ne démarre pas seule ; `window.__m` (le moteur) avance instant par instant, pour les captures.

## La fabriquer

```sh
npm run dev                 # puis ouvrir /titre-3d.html ou /titre-pixel.html
node scripts/titre-3d.mjs   # dist/titre-3d.html et dist/titre-pixel.html, chacune en un fichier ; s'arrête au-delà de 100 000 octets
node --no-warnings scripts/titre-3d-musique.ts   # après une retouche de src/music/studio.ts
```

`npm run build` les fabrique aussi. Un test vérifie le poids de chacune, un autre que la musique rangée est bien celle du studio.

## Ce qu'il faut

WebGPU (l'accès direct du navigateur à la puce graphique) : Safari d'iOS 26 ou plus récent, Chrome et Edge récents.
Sans lui, la page propose la séquence d'origine.

## Détails techniques

Aucune bibliothèque. Tout est calculé à l'ouverture ou à chaque image : pas une seule image enregistrée.

- **Lettres** (`glyphes.ts`) : dix contours dessinés d'après le logo peint, biseautés et extrudés, 26 568 triangles. Un champ de distance (pour chaque point, la distance à la lettre la plus proche) sert aux reflets, aux étincelles et à la neige.
- **Chrome** (`objets.wgsl`) : un ciel et un sol calculés, la nébuleuse vivante dans une petite carte de reflets, et sur les biseaux un rayon lancé vers la lettre voisine.
- **Nébuleuse** (`espace.wgsl`) : un volume de gaz traversé rayon par rayon, éclairé par le soleil, en petit, puis lissé avec l'image d'avant.
- **Calculs sur la puce** (`calcul.wgsl`) : les vagues de la barrière, 36 864 grains (étincelles, traînées, flocons) qui rebondissent sur les lettres, et le bruit en 3D.
- **Image** (`image.wgsl`) : la lueur, les rayons du soleil entre les lettres, la réfraction de la barrière, le flou de vitesse, les blancs HDR si l'écran les montre.
- **Fluidité** (`qualite.ts`, `moteur.ts`) : l'image finale est à la taille de l'écran (3,3 millions de pixels au plus), la scène à 72 % au départ. Avant l'appui, la page dessine en cachette le moment le plus lourd : les shaders sont prêts, et la définition descend si la puce ne suit pas. Elle peut encore descendre pendant la séquence, jamais remonter. Les images à quatre échantillons restent dans la mémoire de la puce quand le navigateur le permet.
- **Son** (`son.ts`, `compacte.ts`) : les sons du thème en quatre bits (cuivre et guitare en huit), la partition compressée, une salle calculée, et des bruitages calculés placés de gauche à droite. La musique mène l'image.
- **Gros pixels** (`mode.ts`, `ecriteaux.ts`) : un seul moteur pour les deux pages et pour le jeu. Les morceaux de shader propres à l'une des deux images sont entre `//[pixel` ou `//[lisse` et `//]`. À la fabrication, chaque page ne garde que les siens, et le jeu ceux des gros pixels (`shadersSerres`, appelé aussi par `vite.config.ts`). La toile a tous les pixels de l'écran, et l'image s'y pose à un pixel entier (`placeDeLImage`) : à cheval sur deux, elle serait floue.
- **Poids** (`scripts/titre-3d.mjs`) : à la fabrication, les noms des shaders deviennent courts, et la page en pixels n'emporte que les lettres qu'elle écrit.
- **Animations réduites** : avec ce réglage du téléphone, plus de secousse ni de flou, et un éclair presque éteint.

## Ce qui n'est pas vérifié

- La cadence sur un vrai iPhone 16 : les deux pages n'ont tourné que sur une puce simulée, très lente. `#mesure` donne le vrai chiffre.
- Le HDR, absent de la puce simulée.
- Le son a été mesuré (aucune saturation, des graves présents), pas écouté.
