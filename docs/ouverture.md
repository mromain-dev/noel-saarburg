# L'intro

Ce document décrit l'intro actuelle, courte (environ 30 secondes). Une version 2, plus longue et plus colorée, est décidée : voir [storyboard.md](storyboard.md). Elle reprend l'ouverture ci-dessous en la prolongeant.

L'intro enchaîne quatre écrans, puis reprend en boucle, comme celles des jeux de l'époque :

1. **« Insère la disquette 1 »** (`DisquetteScene`) : le geste du joueur débloque le son.
2. **Le studio** (`StudioScene`, 9 secondes) : « Infinite Mega Stars présente ». Le logo chrome apparaît en tramage, un éclat de lumière le balaie deux fois, la neige tombe et tient sur les lettres. Derrière lui, trois barres copper (violet, turquoise, or) montent et descendent (`src/studio/barres.ts`). La musique démarre.
3. **La marche du porteur** (`MarcheScene`, 40 secondes) : il traverse Saarburg au crépuscule, en parallaxe, sous un ciel copper qui passe à la nuit ; arrêt devant la fonderie de cloches, puis le quai de la Sarre et le pont. Voir le plan 2 de [storyboard.md](storyboard.md) et `src/marche/`.
4. **L'ouverture à Saarburg** (`OuvertureScene`, environ 22 secondes), décrite plus bas.

Un appui passe à l'écran suivant. Musique : « Sapin de Saarburg » (`src/music/noel.ts`, `music/sapin-de-saarburg.mod`), l'air traditionnel « O Tannenbaum » arrangé façon Whittaker et Tim Wright.

## L'ouverture

Elle reprend les quatre leviers de l'écran d'ouverture des Voyageurs du Temps :
un quadrillage de vitre sur tout l'écran, un héros minuscule dans un grand décor, une palette tenue (au départ deux teintes ; depuis la fenêtre v2, la nuit bleu roi et ses lumières vives), un geste banal avant l'extraordinaire.

Le garçon, vu de dos, n'est pas un reflet : il est dans la pièce. Il apparaît peu à peu, comme une présence venue du passé.
Minutage : `src/ouverture/sequence.ts`.

1. Tous les carreaux (dix-sept) sont blancs de givre. Le givre recule, carreau par carreau, et découvre la ville. **Fait.**
2. La neige tombe derrière la vitre. La cascade coule, les lumières du sapin clignotent, les étoiles scintillent (cycle de couleurs) ; le haut du ciel fonce, ligne par ligne (copper). **Fait.**
3. Le porteur de sapin sort de derrière le montant, traverse le pont et s'arrête au pied de la cascade. **Fait.**
4. Le garçon apparaît peu à peu devant la fenêtre, de dos, la main sur la vitre. **Fait.**
5. Le porteur lève la tête. Une cloche sonne au loin. Dans la vitre, le reflet du visage du garçon ferme les yeux, puis les rouvre avec un léger sourire. **Fait.**
6. Le garçon s'efface. Seule reste l'empreinte de sa main dans la buée. **Fait.**
7. Le givre recouvre tous les carreaux, puis l'empreinte. **Fait.** Ensuite, l'intro reprend ; plus tard, le jeu commencera ici.

Rien n'est expliqué, ni par un texte, ni par une réaction de l'adulte.

## Images

Depuis le 28 novembre 2026, la fenêtre est celle de la version 2, aux nouvelles couleurs (prompts : [prompts-gemini.md](prompts-gemini.md), partie A).
La cascade tombe entre les maisons et le sapin est suspendu au-dessus d'elle, comme dans le vrai Saarburg.

| Fichier | D'où il vient | Comment |
| --- | --- | --- |
| `assets/ouverture/saarburg.png` | `fenetre-v2-gemini.jpg` | Image de référence ; c'est elle qui fixe la palette de l'écran (30 couleurs). Les trois couleurs du givre et deux verts de sapin (pour le porteur) y sont imposés. |
| `assets/ouverture/saarburg-vide.png` | `fenetre-v2-vide-gemini.jpg` | Décor de l'ouverture, sans garçon ni porteur, converti avec la palette de référence. |
| `assets/ouverture/garcon.png` | `garcon-v2-gemini.jpg` (fond magenta) | Détouré, réduit (100 de large) et placé en bas à gauche, la main sur le grand carreau. Il dépasse du bas de l'écran. |
| `assets/ouverture/reflet-1.png` à `reflet-4.png` | `reflet-v2-visages-gemini.jpg` (fond magenta) | Quatre visages : yeux ouverts, mi-clos, fermés, sourire. Teintes pâles d'une seule rampe (violet, ambre, bleu pâle, blanc) selon la clarté. Dans le jeu, le clair se reflète fort et le sombre presque pas : les yeux et la bouche apparaissent en creux. |
| porteur de sapin | dessiné dans `src/ouverture/porteur.ts` | 18 × 18 pixels : quatre images de marche, l'arrêt, la tête levée. Bonnet bordeaux, écharpe rouge, sapin vert. |

Après un changement d'image, relever à nouveau : les carreaux (`src/ouverture/carreaux.ts`), le trajet du porteur (`TRAJET`, `src/ouverture/porteur.ts`), l'empreinte de la main (`EMPREINTE`, `src/ouverture/sequence.ts`).

Pour refaire ces fichiers :

```sh
npm run images -- assets/sources/fenetre-v2-gemini.jpg assets/ouverture/saarburg --fixes "#eeeeff,#bbccff,#8899ee,#225533,#448844"
npm run images -- assets/sources/fenetre-v2-vide-gemini.jpg assets/ouverture/saarburg-vide --palette assets/ouverture/saarburg.palette.json
node scripts/detourer.mjs assets/sources/garcon-v2-gemini.jpg assets/ouverture/garcon --palette assets/ouverture/saarburg.palette.json --cadre "40,150,100" --fond magenta
for i in 1 2 3 4; do node scripts/detourer.mjs assets/sources/reflet-v2-visages-gemini.jpg assets/ouverture/reflet-$i --palette assets/ouverture/saarburg.palette.json --cadre "96,112,40" --fond magenta --zone "$(( (i-1)*644 )),0,644,1438" --rampe "#6655bb,#dd9944,#99bbee,#eeeeff" --seuils "75,150,222"; done
```

Les images de la première fenêtre (`saarburg-fenetre-gemini.jpg`, `saarburg-fenetre-sans-enfant-gemini.jpg`, `garcon-de-dos-gemini.jpg`, `reflet-visages-gemini.jpg`, `reflet-visages-gemini-damier.jpg`) restent dans `assets/sources/` pour mémoire ; elles ne servent plus.

## À fabriquer

- **Le logo du studio** : celui-ci est calculé à partir de la police en pixels (`src/studio/logo.ts`). Un logo dessiné le remplacera s'il existe ; l'éclat et la neige se poseront dessus de la même façon.

## Techniques

- **Givre** : niveau par carreau, qui tient plus longtemps dans les coins, frange cristalline, givre translucide tramé (`src/ouverture/givre.ts`).
- **Cycle de couleurs** (`src/gfx/cycle.ts`) : la vieille astuce de l'Amiga. On fait tourner quelques couleurs de la palette ; l'eau coule et les lumières clignotent sans redessiner l'image. Le décor est indexé sur la palette de l'écran et redessiné à chaque image. Nos images venant de Gemini, la cascade partage ses couleurs avec la neige : chaque cycle ne touche que les pixels de sa zone, et ne prend que des couleurs de la palette.
- **Ce qui tourne dans la fenêtre** (`src/ouverture/cycles.ts`) : l'écume claire de la cascade descend en filets (les filets bleus restent en place) ; chaque lumière du sapin change de couleur à son heure, et s'éteint parfois ; les étoiles montent du violet au blanc.
- **Copper** (`src/gfx/copper.ts`) : une couleur de la palette change d'une ligne à l'autre. Dans la fenêtre, le bleu nuit fonce en haut des carreaux ; au studio, le fond prend la couleur des barres. Chaque ligne garde au plus 32 couleurs ; les tests le vérifient ligne par ligne.
- **Apparitions** : par tramage progressif, pixel par pixel, plutôt que par transparence douce.
- **Neige** : flocons à deux vitesses, seulement dans les carreaux (`src/ouverture/neige.ts`). Sur l'écran du studio, la neige tient sur les lettres (`src/studio/neigeQuiTient.ts`).
- **Carreaux** : leurs positions sont relevées sur l'image actuelle (`CARREAUX`). À reprendre si l'image change.

## Prompt Gemini de l'image de référence

Celui de la fenêtre actuelle est le prompt A1 de [prompts-gemini.md](prompts-gemini.md).

## Écarts avec le vrai Saarburg

Les deux écarts de la première fenêtre (cascade dans une gorge rocheuse, sapin planté derrière un pont) sont corrigés dans la fenêtre actuelle.
