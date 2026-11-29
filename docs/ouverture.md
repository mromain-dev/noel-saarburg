# L'intro

L'intro de deux minutes du storyboard ([storyboard.md](storyboard.md)) est complète depuis le 28 novembre 2026.
Elle enchaîne quatre écrans, puis s'arrête sur l'écran titre ([ecran-titre.md](ecran-titre.md)) :

| Écran | Durée | Ce qu'on voit | Logique |
| --- | --- | --- | --- |
| Le logo du studio (`TitreScene`) | 24 s | Au premier lancement, il attend un appui (le son). Les lettres d'Infinite Mega Stars arrivent du fond des étoiles ; la neige tient sur le logo ; puis un rappel de « O Tannenbaum » à la flûte, et « PRÉSENTE » ([titre.md](titre.md)). | `src/titre/` |
| La marche du porteur (`MarcheScene`) | 40 s | Saarburg au crépuscule, le long de la rivière, sous un ciel copper qui passe à la nuit. Six plans de parallaxe : les collines et le château, les toits, les maisons dans la brume, la rue (maison par maison), les grands sapins et les lanternes. Arrêt devant la fonderie de cloches, puis sur le pont de la cascade. | `src/marche/` |
| La montée (`MonteeScene`) | 8 s | La caméra monte le long d'une façade jusqu'à une grande fenêtre givrée, qui emplit l'écran. | `src/montee/` |
| La fenêtre (`OuvertureScene`) | 60 s | Plans 4 à 6 du storyboard, décrits plus bas. | `src/ouverture/` |

Pendant le logo du studio, un appui passe à la marche. Ensuite, un appui passe l'intro : on arrive à l'écran titre. De là, JOUER lance la séquence de la bouteille ([bouteille.md](bouteille.md)). Sans un geste pendant une minute, l'intro repasse depuis le logo du studio.
Musique : « Sapin de Saarburg » (`src/music/noel.ts`, `music/sapin-de-saarburg.mod`, voir `music/README.md`). Avant elle, le jingle du studio.
Depuis le 29 novembre 2026, elle suit l'image plan par plan (voir « La musique », plus bas), puis tourne en boucle sous l'écran titre. **La musique mène** : la marche, la montée et la fenêtre se recalent sur son horloge (`src/ouverture/musique.ts`).
Les cloches (une à la fonderie, douze à minuit) sont un vrai enregistrement de cloche d'église, passé en 8 bits ([Church Bell — D3](https://freesound.org/people/bassimat/sounds/857912/), par bassimat, domaine public CC0 ; `npm run bruitages`). Elles tombent sur des débuts de mesure. La musique baisse pendant qu'elles sonnent : à 0,5 pour la fonderie ; à 0,8 seulement pour minuit, où les cloches sonnent à 0,75 (les douze coups se chevauchent : plus forts, ils noyaient la musique). La cloche de la fonderie sonne si bémol, l'accord de la musique (quatre demi-tons sous ré). Le doigt sur la vitre est un bruitage calculé (`src/audio/audio.ts`).

## La fenêtre

Elle reprend les quatre leviers de l'écran d'ouverture des Voyageurs du Temps :
un quadrillage de vitre sur tout l'écran, un héros minuscule dans un grand décor, une palette tenue (la nuit bleu roi et ses lumières vives), un geste banal avant l'extraordinaire.

Le garçon, vu de dos, n'est pas un reflet : il est dans la pièce. Il apparaît peu à peu, comme une présence venue du passé.
Dans l'histoire ([histoire.md](histoire.md)), le porteur est Peter et le garçon est l'enfant de la lettre. L'intro ne le dit pas.
Minutage : `src/ouverture/sequence.ts` ; image : `src/ouverture/rendu.ts` (sans Phaser, testée image par image).

**Plan 4, la fenêtre (0 à 24 s)**

1. La fenêtre vue du dehors (fin de la montée) laisse place, en tramage, à la fenêtre vue de la pièce, couverte de givre (0 à 1,2 s).
2. Le givre recule, carreau par carreau (dix-sept carreaux), et découvre la ville. Les fenêtres de la ville s'allument une à une (2 à 9 s).
3. Tout le long : la neige tombe derrière la vitre, la cascade coule, les lumières du sapin clignotent, les étoiles scintillent, les fumées des cheminées montent (cycle de couleurs) ; le haut du ciel fonce, ligne par ligne (copper).
4. Le porteur de sapin sort de derrière le montant et traverse le pont (5 s).
5. Le garçon apparaît peu à peu devant la fenêtre, de dos, la main sur la vitre, et son reflet avec lui dans la vitre, au même rythme (12 à 15 s).
6. Une grande étoile filante part du haut du ciel, à droite, plonge derrière la tour du château, passe derrière le sapin et disparaît derrière les toits (19,5 s, un début de mesure : la musique fait tomber une pluie de notes). Dans le reflet, il ferme les yeux. Le porteur lève la tête (23 s).

**Plan 5, minuit (24 à 51 s)**

7. Douze coups, une mesure de la musique entre deux (2,25 s) : le premier à 24 s, le douzième à 48,75 s.
8. Au premier coup, le reflet rouvre les yeux et sourit. Le garçon et son reflet s'effacent ensemble ; l'empreinte de sa main reste dans la buée (26 à 29 s).
9. À chaque coup, l'écran entier tremble un court instant (le douzième plus fort), et la ville ondule derrière la vitre ; les montants restent droits.
10. Au cinquième coup, le givre repousse, des carreaux du bord vers le centre, et s'illumine : deux bras de spirale or, rose et turquoise tournent dans les cristaux. Au douzième, la vitre est pleine. L'empreinte reste nette.
11. Les ondes se calment, les couleurs s'éteignent : givre blanc (48,75 à 51 s).

**Plan 6, le titre dans le givre (51 à 60 s)**

12. Comme un doigt sur la buée, le titre s'écrit lettre par lettre en haut du grand carreau (52 à 58 s), avec un petit crissement à chaque lettre. À travers les lettres, on voit la nuit et les lumières du sapin.
13. À 60 s, l'écran titre prend la suite, sur la même image. Quand on le quitte, le givre recouvre les lettres et l'empreinte (61 à 63 s du minutage).

Rien n'est expliqué, ni par un texte, ni par une réaction de l'adulte. Le titre est provisoire (« This Old Dream », écrit sur deux lignes : THIS OLD / DREAM) : voir les questions ouvertes de [conception.md](conception.md).

## La musique

« Sapin de Saarburg », quatrième version (29 novembre 2026). Le plan complet, mesure par mesure : [music/README.md](../music/README.md).
Une mesure dure 2,25 s. La musique commence avec la marche ; ses rendez-vous avec l'image (`RENDEZ_VOUS`, `src/ouverture/musique.ts`) :

| Mesure | Temps | Image | Musique |
| --- | --- | --- | --- |
| 5 | 9 s | Le porteur regarde la cloche de la fonderie | La cloche sonne seule, après un silence franc ; la harpe lui répond |
| 17 | 36 s | Il lève les yeux vers la fenêtre | « Du grünst nicht nur zur Sommerzeit », le chœur |
| 22 | 48,2 s | L'image passe dans la pièce | Silence franc, puis une note de boîte à musique |
| 23 | 49,5 s | Le givre commence à fondre | La boîte à musique, une octave au-dessus de la flûte |
| 31 | 67,5 s | L'étoile filante | Une pluie de notes qui tombe |
| 33 à 44 | 72 à 96,75 s | Les douze coups | Un coup par mesure ; l'air en grands accords ; au neuvième coup, sol majeur |
| 45 | 99 s | Le calme | L'accord final |
| 49 | 108 s | L'écran titre | La boucle du menu |

Passer l'intro (un appui) mène à l'écran titre : la musique saute en fondu à sa boucle. Sur l'écran titre ouvert directement (`#titre`), elle commence à cette boucle.
Pour l'écouter comme dans le jeu, avec les cloches : `npm run ecoute -- music/sapin-de-saarburg.mod --intro` (écrit `ecoute/sapin-de-saarburg-intro.mp3`).

### Prompt pour Gemini (écoute suivante)

Première écoute, le 29 novembre 2026 : verdict et corrections dans [composer.md](composer.md) (journal des écoutes).
À donner avec `ecoute/sapin-de-saarburg-intro.mp3` (l'intro avec ses cloches, 1 min 52), dans la même conversation que la première écoute.

```
Tu as écouté la version précédente. Voici la suivante, corrigée d'après ton retour. Même plan, mêmes minutages.

D'abord une correction : la cloche de minuit sonne ré, pas si bémol. Mesurée : ré 3, ré 4 et la 4 (une quinte à vide), plus un partiel discret vers ré dièse 5. Seule la cloche de la fonderie (0:09) sonne si bémol. À 1:28, l'accord est sol mineur puis ré majeur ; à 1:30, sol majeur : ré y est la quinte. Si tu entends encore un frottement entre 1:28 et 1:37, dis d'où il vient (cloche, cordes, flûte, chœur ?).

Ce qui a changé :
1. Le filtre « LED » de l'Amiga est éteint partout (il était allumé de 0:49 à la fin).
2. La boîte à musique (0:48.8 à 0:58.5, puis 1:43) joue une octave plus haut, do 6 à si bémol 6 ; son accompagnement une octave plus bas ; les cordes plus douces dessous.
3. L'étoile filante (1:07.5) : la pluie de notes part plus haut, sur deux voies qui se chevauchent, de plus en plus serrée (la chute accélère), de plus en plus douce.
4. Minuit (1:12 à 1:37) : cordes baissées (C24), flûte montée (C3C, puis C40 en sol), flûte à l'octave C34, chœur C30. La musique ne baisse plus qu'à 0,8 sous les cloches, et les cloches sont un peu moins fortes.
5. La montée : croches dès 0:40, doubles croches à 0:44, volume qui monte note à note jusqu'au silence ; timbales à partir de 0:45 en noires, croches puis doubles croches, accentuées sur les temps.
6. Avant minuit : l'accord du vœu s'éteint vite, un temps entier de silence (1:10.5 à 1:11.25), puis la levée de la flûte seule.
7. Avant la fonderie : le silence dure 1,1 s (0:07.9 à 0:09).
8. La flûte : sur les notes longues, le vibrato arrive plus tard et la note retombe doucement. Les cordes respirent (volume qui baisse sur deux lignes) avant chaque changement d'accord.

Limite : mono à 16 kbps : ne juge pas la stéréo ; « incertain » pour les très hauts aigus et les clics.

A. Pour chaque changement : réussi, à moitié, raté, avec minutage.
B. Les nouveaux problèmes créés (tableau : minutage, voie, ce que tu entends, gravité).
C. Les trois corrections suivantes, en termes de tracker.
D. En une phrase : à minuit, entend-on maintenant la musique sous les cloches, et le passage en sol majeur décolle-t-il ?
Pas de compliments généraux.
```

## Images

Depuis le 28 novembre 2026 (au soir), la vue sur Saarburg est faite avec Canva, dans le style de la nouvelle marche (prompts : [prompts-gemini.md](prompts-gemini.md), partie E).
Le bois de la fenêtre n'est plus dans l'image : le jeu le dessine autour des carreaux (`src/ouverture/cadre.ts`). Les carreaux, le givre, le reflet, l'empreinte de la main et le titre restent ainsi à leur place, quelle que soit la vue.
La cascade tombe entre les maisons et le sapin est suspendu au-dessus d'elle, comme dans le vrai Saarburg ; le château est en haut à droite.

| Fichier | D'où il vient | Comment |
| --- | --- | --- |
| `assets/ouverture/saarburg-vide.png` et `saarburg.palette.json` | `fenetre-vue-canva.jpg` | La vue sur Saarburg, sans fenêtre, sans garçon ni porteur. Elle fixe la palette de l'écran (200 couleurs), avec les trois couleurs du givre imposées. |
| `assets/ouverture/garcon.png` | `garcon-v2-gemini.jpg` (fond magenta) | Détouré, réduit (100 de large) et placé en bas à gauche, la main sur le grand carreau. Il dépasse du bas de l'écran. |
| `assets/ouverture/reflet-1.png` à `reflet-4.png` | `reflet-v2-visages-gemini.jpg` (fond magenta) | Quatre visages : yeux ouverts, mi-clos, fermés, sourire. Teintes pâles d'une seule rampe (violet, ambre, bleu pâle, blanc) selon la clarté. Dans le jeu, le clair se reflète fort et le sombre presque pas : les yeux et la bouche apparaissent en creux. |
| porteur de sapin | dessiné dans `src/ouverture/porteur.ts` | 18 × 18 pixels : quatre images de marche, l'arrêt, la tête levée. Bonnet bordeaux, écharpe rouge, sapin vert. |

Après un changement de la vue, relever à nouveau : les zones de la cascade, du sapin et des fumées (`src/ouverture/cycles.ts`), le trajet du porteur sur le pont (`TRAJET`, `src/ouverture/porteur.ts`) et celui de l'étoile filante (`ETOILE`, `src/ouverture/rendu.ts`). Les carreaux ne bougent plus.

Pour refaire ces fichiers :

```sh
npm run images -- assets/sources/fenetre-vue-canva.jpg assets/ouverture/saarburg --fixes "#eeeeff,#bbccff,#8899ee"
mv assets/ouverture/saarburg.png assets/ouverture/saarburg-vide.png
node scripts/detourer.mjs assets/sources/garcon-v2-gemini.jpg assets/ouverture/garcon --palette assets/ouverture/saarburg.palette.json --cadre "40,150,100" --fond magenta
for i in 1 2 3 4; do node scripts/detourer.mjs assets/sources/reflet-v2-visages-gemini.jpg assets/ouverture/reflet-$i --palette assets/ouverture/saarburg.palette.json --cadre "96,112,40" --fond magenta --zone "$(( (i-1)*644 )),0,644,1438" --rampe "#6655bb,#dd9944,#99bbee,#eeeeff" --seuils "75,150,222"; done
```

Les fenêtres faites avec Gemini (`fenetre-v2-gemini.jpg`, `fenetre-v2-vide-gemini.jpg`, puis la première : `saarburg-fenetre-gemini.jpg`, `saarburg-fenetre-sans-enfant-gemini.jpg`, `garcon-de-dos-gemini.jpg`, `reflet-visages-gemini.jpg`, `reflet-visages-gemini-damier.jpg`) restent dans `assets/sources/` pour mémoire ; elles ne servent plus.

## Techniques

- **Givre** : niveau par carreau, qui tient plus longtemps dans les coins, frange cristalline, givre translucide tramé (`src/ouverture/givre.ts`).
- **Cycle de couleurs** (`src/gfx/cycle.ts`) : la vieille astuce de l'Amiga. On fait tourner quelques couleurs de la palette ; l'eau coule et les lumières clignotent sans redessiner l'image. Le décor est indexé sur la palette de l'écran et redessiné à chaque image. Nos images venant de Gemini, la cascade partage ses couleurs avec la neige : chaque cycle ne touche que les pixels de sa zone, et ne prend que des couleurs de la palette.
- **Ce qui tourne dans la fenêtre** (`src/ouverture/cycles.ts`) : l'écume claire de la cascade descend en filets (les filets bleus restent en place) ; chaque lumière du sapin change de couleur à son heure, et s'éteint parfois ; les étoiles montent du violet au blanc.
- **Copper** (`src/gfx/copper.ts`) : une couleur de la palette change d'une ligne à l'autre. Dans la fenêtre, le bleu nuit fonce en haut des carreaux. Chaque ligne garde au plus 256 couleurs (Amiga AGA) ; les tests le vérifient ligne par ligne.
- **Apparitions** : par tramage progressif, pixel par pixel, plutôt que par transparence douce.
- **Neige** : flocons à deux vitesses, seulement dans les carreaux (`src/ouverture/neige.ts`).
- **Carreaux** : leurs positions sont relevées sur l'image actuelle (`CARREAUX`). À reprendre si l'image change.

## Prompt Gemini de l'image de référence

Celui de la fenêtre actuelle est le prompt A1 de [prompts-gemini.md](prompts-gemini.md).

## Écarts avec le vrai Saarburg

Les deux écarts de la première fenêtre (cascade dans une gorge rocheuse, sapin planté derrière un pont) sont corrigés dans la fenêtre actuelle.
