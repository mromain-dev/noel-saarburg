# La séquence de la bouteille

La première séquence du jeu, une fois lancé. Voulue par Mathieu le 28 novembre 2026, fabriquée le même jour, refaite en images le 29 novembre.
L'histoire qu'elle raconte : [histoire.md](histoire.md).

On y arrive par JOUER, sur l'écran titre ([ecran-titre.md](ecran-titre.md)).
Écran : `BouteilleScene` ; logique et image : `src/bouteille/`, sans Phaser, testées (`tests/bouteille.test.ts`).

## En images, sauf la lettre

Le 28 novembre 2026, tout ce qui bougeait était vectoriel : aplats, traits, Peter en pantin articulé.
Le 29 novembre, Mathieu revient aux images : ce qui bouge est dessiné image par image, en poses tirées de planches faites avec Canva, comme le porteur de la marche. Seule la lettre reste vectorielle : son écriture, et les dessins qui se tracent au crayon.

- **Les images qui bougent** (les lutins, `src/gfx/lutin.ts`) : la bouteille, Peter et son sapin, la main gantée, les mains qui tiennent la lettre. Chaque image garde ses points (le goulot, le fond, les pieds, la prise de la main, le bord de la feuille), relevés à la conversion. On pose une image par l'un de ses points ; la main s'accroche ainsi au goulot.
- **La bouteille qui tangue et se redresse** : huit poses, tournées à la conversion avant d'être réduites (des pixels nets) : penchée de -4 à +4 degrés sur l'eau, puis de plus en plus droite quand la main la lève. Sous la surface, elle s'assombrit et bleuit, comme le mode Half-Brite de l'Amiga.
- **Le moteur vectoriel** (`src/vectoriel/moteur.ts`, testé) ne sert plus qu'à la lettre et aux ronds dans l'eau : traits qui se tracent avec un grain de crayon, polygones, clés d'animation, montage des plans.

## Les quatre plans

Environ une minute et demie. Un appui passe au plan suivant ; pendant la lettre, à l'arrêt suivant. Minutage : `src/bouteille/sequence.ts`.

| Plan | Durée | Ce qu'on voit | Décor | Ce qui bouge |
| --- | --- | --- | --- | --- |
| 1. La rivière | 7 s | Gros plan sur la Sarre, la nuit. Une bouteille arrive de la droite, portée par le courant, ralentit et tangue. Un éclat sur le verre. | `assets/bouteille/riviere.png` (Canva) : l'eau ondule ligne par ligne, l'écume de la cascade coule (cycle de couleurs), une brume légère dérive sur l'eau (`src/gfx/brume.ts`) | La bouteille (88 × 19), la lettre roulée dedans et son ruban rouge |
| 2. Le quai | 9,4 s | Plan large. Peter quitte le pont de la cascade et longe le quai, son sapin sur l'épaule. Il s'arrête en haut des marches, baisse les yeux vers l'eau, pose son sapin dans la neige, et s'accroupit. On coupe. | La rue de la marche, ses plans en parallaxe ; la caméra suit Peter | Peter (34 pixels, comme le porteur) : son pas, son arrêt, quatre poses nouvelles ; le sapin planté ; la petite bouteille |
| 3. La main | 6 s | Gros plan. La main gantée descend du haut de l'écran, ouverte, se referme sur le goulot. Plouf, des ronds dans l'eau. La bouteille se redresse en sortant de l'eau, des gouttes tombent. | La rivière du plan 1 | La main (ouverte, à moitié fermée, poing), la bouteille, les rides, les gouttes |
| 4. La lettre | 60 s | Entre les deux mains gantées de Peter, la feuille se déroule. On la lit en cinq arrêts ; à chacun, un dessin d'enfant se trace. La signature est noyée dans une tache d'encre. Puis Peter baisse la lettre : derrière, la cascade, nette. Noir. | Les lumières de la ville, floues ; puis la rue de la marche au pied de la cascade | Les mains, en images (le pouce devant la feuille, les doigts derrière) ; la feuille, l'écriture et les dessins, en vectoriel |

Bruitages, tous calculés (`src/audio/audio.ts`) : l'eau qui clapote, le plouf de la main, la feuille qu'on déroule et qui glisse, le crayon qui gratte pendant les dessins. La musique de l'intro continue, plus bas pendant la lecture.

## La lettre

Écrite en majuscules, à l'encre bleue, sur une feuille de cahier (lignes bleues, marge rouge). Les lettres sautent un peu, comme celles d'un enfant. Texte : `src/bouteille/lettre.ts`.

Depuis le 13 décembre 2026 (Mathieu), ce sont des ombres méchantes qui ont enlevé l'enfant, et il ne sait plus où il est : il dit seulement ce qu'il voit de sa fenêtre, une cascade. Les ombres du dessin sont celles de la plaine ([plaine.md](plaine.md)), au crayon : coloriées en appuyant fort, pleines, sans le blanc du papier.

> Jeudi 25 décembre 1986
>
> À qui trouvera cette bouteille,
>
> Au secours ! Des ombres méchantes m'ont enlevé.
>
> Avant, j'habitais avec mon grand-père dans un beau chalet, au milieu des sapins, dans la montagne.
> *(dessin : le chalet, les sapins, le grand-père à la barbe et à la canne, l'enfant qui lui donne la main)*
>
> Un soir, les ombres sont venues. Elles m'ont emmené très loin, dans une grande maison.
> *(dessin : la nuit, la grande lune ; les ombres de la plaine, avec leur chapeau à large bord et leurs yeux pâles : un grand derrière, deux qui emmènent l'enfant en pleurs par la main ; deux corbeaux à petit chapeau)*
>
> J'ai trouvé de quoi écrire et une bouteille. Je vais la jeter dans la rivière, sous ma fenêtre.
> *(dessin : la cascade, la bouteille dans les vagues)*
>
> Je ne sais plus où je suis. Par ma fenêtre, je vois une cascade.
> *(dessin : la fenêtre à barreaux, la nuit, la lune, la cascade qui tombe ; à côté, l'enfant, un grand point d'interrogation, et sa bougie)*
>
> Venez me chercher, s'il vous plaît !
>
> *(la signature, noyée par l'eau)*

## Images

Faites avec Canva le 28 et le 29 novembre 2026. Les prompts sont dans [prompts-gemini.md](prompts-gemini.md), partie F (la rivière) et partie G (le reste).

| Fichier source | Ce qu'il devient | Palette |
| --- | --- | --- |
| `riviere-canva.jpg` | `riviere.png`, le gros plan sur la Sarre (180 couleurs) | la sienne, `riviere.palette.json` |
| `bouteille-canva.png` | `bouteille.png` et ses sept poses penchées, `petite-bouteille.png` (le plan large) | `objets.palette.json` (48 couleurs) |
| `main-gantee-canva.png` | `main-1.png` à `main-3.png` : ouverte, à moitié fermée, poing | `objets.palette.json` |
| `main-lettre-canva.png` | `main-lettre.png` et `main-lettre-droite.png` (la même, retournée) | `objets.palette.json` |
| `peter-poses-canva.png` | `peter-regarde`, `peter-pose`, `peter-baisse`, `peter-accroupi`, `sapin-plante` | celle de la marche, reprise |
| `porteur-canva.png` | `peter-marche-1` à `4`, `peter-arret` : le pas du porteur, retourné (Peter marche vers la droite) | celle de la marche, reprise |

Les images vont dans `assets/bouteille/`, avec leurs points (`objets.points.json`, `peter.points.json`). Pour les refaire :

```sh
npm run images -- assets/sources/riviere-canva.jpg assets/bouteille/riviere --entiere 1 --total 180
npm run couches -- assets/bouteille/couches.json   # la bouteille, les mains, leur palette et leurs points
npm run couches -- assets/bouteille/peter.json     # Peter et son sapin, dans la palette de la marche
```

Canva a rendu la rivière sur une page carrée, l'image étirée dedans. L'option `--entiere 1` la remet à 320 × 256 sans recadrer, ce qui lui rend ses proportions.

Pour les autres, l'image d'origine (800 pixels de large) a été tirée du PDF de la page Canva (`pdfimages`). Canva a rendu les cinq poses de Peter déjà détourées, chacune à part : elles ont été remises côte à côte, pieds alignés, sur une planche magenta. Sur la main qui tient la lettre, Canva a tracé le bord de la feuille en noir : la conversion l'efface au-dessus et au-dessous de la main (`effacer`).

La rue du plan large et de la fin vient de `assets/marche/`, reprise telle quelle (`RenduDeLaMarche`, avec ses réglages : caméra, sans porteur, sans les grands sapins, une trouée dans le garde-corps pour les marches).

## À faire

- **Musique** : un air à elle, pour la lecture de la lettre. Pour l'instant, celle de l'intro continue, plus bas.
- **La suite** : après le noir, Peter part dans la ville : le premier niveau ([ville.md](ville.md)).
- **À l'œil** : avis de Mathieu sur la séquence en images : Peter sur le quai (assez lisible à 34 pixels ?), la main qui saisit la bouteille, les mains qui tiennent la lettre, et le rythme de lecture.
- **La manche** : celle de la main du gros plan est d'un bleu plus vif que le manteau de Peter. À refaire si ça se voit trop.
