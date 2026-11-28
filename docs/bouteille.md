# La séquence de la bouteille

La première séquence du jeu, une fois lancé. Voulue par Mathieu le 28 novembre 2026, fabriquée le même jour.
L'histoire qu'elle raconte : [histoire.md](histoire.md).

On y arrive par un appui sur l'écran du titre, à la fin de l'intro. Sans appui, l'intro reprend au studio, comme avant.
Écran : `BouteilleScene` ; logique et image : `src/bouteille/`, sans Phaser, testées (`tests/bouteille.test.ts`).

## Le moteur d'animation vectoriel

Comme dans les jeux d'aventure Amiga du début des années 90 : les décors sont des images (bitmaps), en parallaxe ; tout ce qui bouge est vectoriel, recalculé à chaque image.
Le moteur est dans `src/vectoriel/moteur.ts`, testé (`tests/vectoriel.test.ts`) :

- **Polygones en aplats**, remplis ligne par ligne, avec au besoin deux couleurs en tramage.
- **Traits** d'un ou deux pixels, qui peuvent se tracer peu à peu, avec un grain de crayon.
- **Pantins** : des pièces articulées, chacune tournée autour de son attache. La pièce du fond passe sous sa mère.
- **Clés d'animation** : une valeur par temps, avec départ et arrivée en douceur.
- **Montage** : une suite de plans, chacun avec sa durée.

## Les quatre plans

Environ une minute et demie. Un appui passe au plan suivant ; pendant la lettre, à l'arrêt suivant. Minutage : `src/bouteille/sequence.ts`.

| Plan | Durée | Ce qu'on voit | Décor | Vectoriel |
| --- | --- | --- | --- | --- |
| 1. La rivière | 7 s | Gros plan sur la Sarre, la nuit. Une bouteille arrive de la droite, portée par le courant, et ralentit. Un éclat sur le verre. | `assets/bouteille/riviere.png` (Canva) : l'eau ondule ligne par ligne, l'écume de la cascade coule (cycle de couleurs) | La bouteille, la lettre roulée dedans et son brin de laine rouge |
| 2. Le quai | 14,6 s | Plan large. Peter quitte le pont de la cascade et longe le quai, son sapin sur l'épaule. Il voit quelque chose dans l'eau, plante son sapin dans la neige, descend les marches et se penche au bord de l'eau. | La rue de la marche, ses plans en parallaxe ; la caméra suit Peter | Peter (un pantin de 35 pixels, aux couleurs du porteur), son sapin, les marches, la petite bouteille |
| 3. La main | 6 s | Gros plan. La main gantée descend, s'ouvre, saisit le goulot. Plouf, des ronds dans l'eau. La bouteille sort de l'eau, des gouttes tombent. | La rivière du plan 1 | La main (manche, gant, quatre doigts, pouce), la bouteille, les rides, les gouttes |
| 4. La lettre | 60 s | Entre les deux mains de Peter, la feuille se déroule. On la lit en cinq arrêts ; à chacun, un dessin d'enfant se trace. La signature est noyée dans une tache d'encre. Puis Peter baisse la lettre : derrière, la cascade, nette. Noir. | Les lumières de la ville, floues ; puis la rue de la marche au pied de la cascade | La feuille de cahier, l'écriture, les dessins aux crayons de couleur, les mains |

Bruitages, tous calculés (`src/audio/audio.ts`) : l'eau qui clapote, le plouf de la main, la feuille qu'on déroule et qui glisse, le crayon qui gratte pendant les dessins. La musique de l'intro continue, plus bas pendant la lecture.

## La lettre

Écrite en majuscules, à l'encre bleue, sur une feuille de cahier (lignes bleues, marge rouge). Les lettres sautent un peu, comme celles d'un enfant. Texte : `src/bouteille/lettre.ts`.

> Jeudi 25 décembre 1986
>
> À qui trouvera cette bouteille,
>
> Au secours ! Des méchants m'ont enlevé.
>
> Avant, j'habitais avec mon grand-père dans un beau chalet, au milieu des sapins, dans la montagne.
> *(dessin : le chalet, les sapins, le grand-père à la barbe et à la canne, l'enfant qui lui donne la main)*
>
> Un soir, les méchants sont arrivés. Ils m'ont enfermé dans une grande maison.
> *(dessin : la voiture noire aux phares allumés, trois méchants à chapeau, l'enfant qui pleure, la lune)*
>
> J'ai trouvé de quoi écrire et une bouteille. Je vais la jeter dans la rivière, devant la cascade.
> *(dessin : la cascade, la bouteille dans les vagues)*
>
> Je suis dans la grande maison, devant la cascade.
> *(dessin : la grande maison, l'enfant derrière une fenêtre à barreaux, la cascade qui tombe devant)*
>
> Venez me chercher, s'il vous plaît !
>
> *(la signature, noyée par l'eau)*

## Images

| Fichier | D'où il vient | Comment |
| --- | --- | --- |
| `assets/bouteille/riviere.png` et `riviere.palette.json` | `assets/sources/riviere-canva.jpg` | Gros plan sur la rivière la nuit : le quai enneigé en haut, l'écume de la cascade à gauche, les reflets des lumières. 180 couleurs, pour laisser de la place à la bouteille et à la main. |
| la rue du plan large et de la fin | `assets/marche/` | Les images de la marche, reprises telles quelles (`RenduDeLaMarche`, avec ses réglages : caméra, sans porteur, sans les grands sapins, une trouée dans le garde-corps). |

Canva a rendu la rivière sur une page carrée, l'image étirée dedans. L'option `--entiere 1` du script de conversion la remet à 320 × 256 sans recadrer, ce qui lui rend ses proportions :

```sh
npm run images -- assets/sources/riviere-canva.jpg assets/bouteille/riviere --entiere 1 --total 180
```

Le prompt est dans [prompts-gemini.md](prompts-gemini.md), partie F.

## À faire

- **Musique** : un air à elle, pour la lecture de la lettre. Pour l'instant, celle de l'intro continue, plus bas.
- **La suite** : après le noir, l'intro reprend au studio, en attendant le premier monde.
- **À l'œil** : avis de Mathieu sur Peter en vectoriel (assez lisible à 35 pixels ?), sur les mains qui tiennent la lettre, et sur le rythme de lecture.
