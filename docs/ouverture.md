# L'intro

Ce document décrit l'intro actuelle, courte (environ 30 secondes). Une version 2, plus longue et plus colorée, est décidée : voir [storyboard.md](storyboard.md). Elle reprend l'ouverture ci-dessous en la prolongeant.

L'intro enchaîne trois écrans, puis reprend en boucle, comme celles des jeux de l'époque :

1. **« Insère la disquette 1 »** (`DisquetteScene`) : le geste du joueur débloque le son.
2. **Le studio** (`StudioScene`, 9 secondes) : « Infinite Mega Stars présente ». Le logo chrome apparaît en tramage, un éclat de lumière le balaie deux fois, la neige tombe et tient sur les lettres. La musique démarre.
3. **L'ouverture à Saarburg** (`OuvertureScene`, environ 22 secondes), décrite plus bas.

Un appui passe à l'écran suivant. Musique : « Sapin de Saarburg » (`src/music/noel.ts`, `music/sapin-de-saarburg.mod`), l'air traditionnel « O Tannenbaum » arrangé façon Whittaker et Tim Wright.

## L'ouverture

Elle reprend les quatre leviers de l'écran d'ouverture des Voyageurs du Temps :
un quadrillage de vitre sur tout l'écran, un héros minuscule dans un grand décor, une palette presque réduite à deux teintes, un geste banal avant l'extraordinaire.

Le garçon, vu de dos, n'est pas un reflet : il est dans la pièce. Il apparaît peu à peu, comme une présence venue du passé.
Minutage : `src/ouverture/sequence.ts`.

1. Tous les carreaux sont blancs de givre. Le givre recule, carreau par carreau, et découvre la ville. **Fait.**
2. La neige tombe derrière la vitre. **Fait.** La cascade qui coule et les lumières qui scintillent restent à faire (cycle de couleurs).
3. Le porteur de sapin sort de derrière le montant, traverse le pont et s'arrête au pied de la cascade. **Fait.**
4. Le garçon apparaît peu à peu devant la fenêtre, de dos, la main sur la vitre. **Fait.**
5. Le porteur lève la tête. Une cloche sonne au loin. Dans la vitre, le reflet du visage du garçon ferme les yeux, puis les rouvre avec un léger sourire. **Fait.**
6. Le garçon s'efface. Seule reste l'empreinte de sa main dans la buée. **Fait.**
7. Le givre recouvre tous les carreaux, puis l'empreinte. **Fait.** Ensuite, l'intro reprend ; plus tard, le jeu commencera ici.

Rien n'est expliqué, ni par un texte, ni par une réaction de l'adulte.

## Images

| Fichier | D'où il vient | Comment |
| --- | --- | --- |
| `assets/ouverture/saarburg.png` | `saarburg-fenetre-gemini.jpg` | Image de référence ; c'est elle qui fixe la palette de l'écran (32 couleurs). |
| `assets/ouverture/saarburg-vide.png` | `saarburg-fenetre-sans-enfant-gemini.jpg` | Décor de l'ouverture, converti avec la palette de référence ; le porteur de sapin est effacé du pont. |
| `assets/ouverture/garcon.png` | `garcon-de-dos-gemini.jpg` | Faux damier de Gemini retiré, réduit et placé à l'endroit du garçon de l'image de référence. |
| `assets/ouverture/reflet-1.png` à `reflet-4.png` | `reflet-visages-gemini.jpg` (fond magenta) | Quatre visages : yeux ouverts, mi-clos, fermés, sourire. Teintes pâles d'une seule rampe (lilas, ambre, blanc) selon la clarté. Dans le jeu, le clair se reflète fort et le sombre presque pas : les yeux et la bouche apparaissent en creux. |
| porteur de sapin | dessiné dans `src/ouverture/porteur.ts` | 18 × 18 pixels : quatre images de marche, l'arrêt, la tête levée. |

Pour refaire ces fichiers :

```sh
npm run images -- assets/sources/saarburg-fenetre-gemini.jpg assets/ouverture/saarburg
npm run images -- assets/sources/saarburg-fenetre-sans-enfant-gemini.jpg assets/ouverture/saarburg-vide --palette assets/ouverture/saarburg.palette.json --effacer "157,183,20,20"
node scripts/detourer.mjs assets/sources/garcon-de-dos-gemini.jpg assets/ouverture/garcon --palette assets/ouverture/saarburg.palette.json --cadre "43,103,114"
for i in 1 2 3 4; do node scripts/detourer.mjs assets/sources/reflet-visages-gemini.jpg assets/ouverture/reflet-$i --palette assets/ouverture/saarburg.palette.json --cadre "128,98,40" --fond magenta --zone "$(( (i-1)*600 )),0,600,1792" --rampe "#665588,#9988dd,#cc9977,#eeeeff" --seuils "75,150,222"; done
```

`reflet-visages-gemini-damier.jpg` (la première version, avec le faux damier peint à travers les visages) est gardée pour mémoire ; elle ne sert pas.

## À fabriquer

- **Le logo du studio** : celui-ci est calculé à partir de la police en pixels (`src/studio/logo.ts`). Un logo dessiné le remplacera s'il existe ; l'éclat et la neige se poseront dessus de la même façon.

## Techniques

- **Givre** : niveau par carreau, qui tient plus longtemps dans les coins, frange cristalline, givre translucide tramé (`src/ouverture/givre.ts`).
- **Cascade et guirlandes** : cycle de couleurs, la vieille astuce de l'Amiga. On fait tourner quelques couleurs de la palette ; l'eau coule et les lumières clignotent sans redessiner l'image.
- **Apparitions** : par tramage progressif, pixel par pixel, plutôt que par transparence douce.
- **Neige** : flocons à deux vitesses, seulement dans les carreaux (`src/ouverture/neige.ts`). Sur l'écran du studio, la neige tient sur les lettres (`src/studio/neigeQuiTient.ts`).
- **Carreaux** : leurs positions sont relevées sur l'image actuelle (`CARREAUX`). À reprendre si l'image change.

## Prompt Gemini de l'image de référence

```
Image en pixel art 16 bits, façon jeu d'ordinateur Amiga de 1989, format paysage 4:3. Résolution apparente 320×256 : gros pixels carrés bien nets, aucun lissage, tramage ordonné pour les dégradés, palette limitée à 32 couleurs.

Cadrage : on regarde depuis l'intérieur d'une pièce chaude, à travers une grande fenêtre à petits carreaux de bois qui couvre tout l'écran. Le quadrillage des montants découpe toute l'image. Du givre dans les coins des carreaux.

Dehors, la nuit tombe sur la vieille ville de Saarburg, en Allemagne, un soir de Noël. Au centre, une cascade d'environ 20 mètres tombe entre des maisons à colombages couvertes de neige. Un grand sapin illuminé est suspendu au-dessus de la cascade. En haut à droite, les ruines enneigées d'un château médiéval sur un éperon rocheux. En bas, un marché de Noël : petits chalets de bois, guirlandes, fenêtres éclairées. De petits ponts de pierre à une arche enjambent le ruisseau.

Personnages : au milieu de l'image, un homme adulte en manteau d'hiver, minuscule, s'est arrêté sur un pont, un sapin sur l'épaule, et lève la tête vers la fenêtre. Sur un carreau du centre se superpose le reflet transparent et très pâle d'un petit garçon en bonnet et écharpe, vu de face, une main posée sur la vitre, comme s'il se tenait dans la pièce à la place du spectateur.

Couleurs : deux teintes dominantes. Bleu nuit profond pour la neige, le ciel et les ombres ; ambre et orangé chaud pour les lumières, les fenêtres et le sapin. Le reflet du garçon est dans des tons ambre très pâles. L'ensemble est chaleureux, calme, un peu mélancolique.

Ambiance : plan d'ouverture de film, grande profondeur, forte verticalité. Aucun texte, aucun logo, aucune interface.
```

## Écarts connus avec le vrai Saarburg

- La cascade de l'image tombe dans une gorge rocheuse ; à Saarburg, elle tombe entre les maisons. À assumer comme un souvenir embelli, ou à corriger.
- Le sapin est planté derrière un pont, au lieu d'être suspendu au-dessus de la cascade.
