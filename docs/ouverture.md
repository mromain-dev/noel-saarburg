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
Depuis le 22 décembre 2026, elle est un seul air joué d'un trait, qui suit l'image sans s'arrêter (voir « La musique », plus bas), puis tourne en boucle sous l'écran titre. **La musique mène** : la marche, la montée et la fenêtre se recalent sur son horloge (`src/ouverture/musique.ts`).
Les cloches (une à la fonderie, douze à minuit) sont un vrai enregistrement de cloche d'église, passé en 8 bits ([Church Bell — D3](https://freesound.org/people/bassimat/sounds/857912/), par bassimat, domaine public CC0 ; `npm run bruitages`). Elles tombent sur des débuts de mesure. Depuis le 22 décembre 2026, elles sonnent au loin, dans la musique (0,34 pour la fonderie, 0,36 à minuit, 0,4 pour le douzième coup), qui baisse à peine (0,95 et 0,92) : plus fortes, chacune faisait un bond de 5 à 8 dB. La cloche de la fonderie sonne si bémol, l'accord de la musique (quatre demi-tons sous ré). Le doigt sur la vitre est un bruitage calculé (`src/audio/audio.ts`).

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
11. Les ondes se calment, les couleurs s'éteignent, le givre se referme : une neige lisse, bordée de fougères de cristal (48,75 à 51 s).

**Plan 6, le titre dans le givre (51 à 60 s)**

12. Un doigt écrit le titre dans la neige du grand carreau, trait par trait, d'une main d'enfant (51,3 à 58,6 s) : THIS, puis OLD, puis DREAM, l'un sous l'autre, un mot par mesure de la musique. Un petit crissement à chaque lettre.
    - Le doigt creuse jusqu'au verre. À travers les lettres, on voit la nuit, le sapin et les fenêtres allumées.
    - La neige poussée fait un bourrelet de chaque côté du trait, et un petit tas là où le doigt se lève.
    - Le reste saute, tombe et s'entasse sur le bois, en bas : de la poudre, des grains, des mottes, avec leur ombre.
    - Quelques gouttes coulent sous les lettres. À la fin, un reflet passe sur les bourrelets.
13. À 60 s, l'écran titre prend la suite, sur la même image. Quand on le quitte, le givre recouvre les lettres et l'empreinte (61 à 63 s du minutage).

Rien n'est expliqué, ni par un texte, ni par une réaction de l'adulte. Le titre est provisoire (« This Old Dream », écrit sur trois lignes : THIS / OLD / DREAM) : voir les questions ouvertes de [conception.md](conception.md).

## La musique

« Sapin de Saarburg », cinquième version (22 décembre 2026) : un seul air, joué d'un trait. Le plan complet, mesure par mesure : [music/README.md](../music/README.md).
Un tapis de harpe et de cordes ne s'arrête jamais ; l'air passe d'un instrument à l'autre en se chevauchant. Plus de silences, de timbales, ni de changement de ton.
Une mesure dure 2,25 s. La musique commence avec la marche ; ses rendez-vous avec l'image (`RENDEZ_VOUS`, `src/ouverture/musique.ts`) :

| Mesure | Temps | Image | Musique |
| --- | --- | --- | --- |
| 5 | 9 s | Le porteur regarde la cloche de la fonderie | La flûte commence l'air ; la cloche sonne dans l'accord (si bémol) |
| 17 | 36 s | Il lève les yeux vers la fenêtre | La boîte à musique répond à la flûte |
| 21 à 24 | 45 à 54 s | La montée, puis la pièce | La harpe grimpe ; la flûte passe l'air à la boîte à musique |
| 27 | 58,5 s | Le garçon apparaît | La flûte rejoint la boîte à musique |
| 31 | 67,5 s | L'étoile filante | Une gamme de boîte à musique qui dévale, sous l'air qui continue |
| 33 à 44 | 72 à 96,75 s | Les douze coups | Un coup par mesure, au loin ; le chœur, puis la boîte à musique, puis le pont, le plus haut |
| 45 | 99 s | Le calme, le titre s'écrit | Le dernier couplet, qui s'apaise |
| 49 | 108 s | L'écran titre | La boucle du menu |

Passer l'intro (un appui) mène à l'écran titre : la musique saute en fondu à sa boucle. Sur l'écran titre ouvert directement (`#titre`), elle commence à cette boucle.
Pour l'écouter comme dans le jeu, avec les cloches : `npm run ecoute -- music/sapin-de-saarburg.mod --intro` (écrit `ecoute/sapin-de-saarburg-intro.mp3`) ; l'intro courte : la même commande avec `music/sapin-de-saarburg-court.mod`.

### Prompt pour Gemini (écoute suivante)

La quatrième version a été écoutée le 29 novembre 2026 : verdict dans [composer.md](composer.md) (journal des écoutes). La cinquième est mesurée, pas encore écoutée.
À donner avec `ecoute/sapin-de-saarburg-court-intro.mp3` (l'intro courte, celle que l'on entend au premier lancement).

```
Voici l'introduction musicale d'un jeu en pixel art, façon Amiga : quatre voies, sons 8 bits. L'air est « O Tannenbaum », en fa majeur, à 3/4, 80 noires par minute. Une mesure dure 2,25 s.

L'ancienne version était un collage : trop de parties, des ruptures. La nouvelle doit s'entendre comme un seul air, joué d'un trait.

Plan :
- 0:00 à 0:09 : le couplet, à la flûte de Pan, sur harpe et cordes.
- 0:09 à 0:18 : le couplet encore ; une boîte à musique se glisse sous la flûte et grandit.
- 0:18 à 0:27 : le pont, avec un chœur, le plus haut. Trois coups de cloche d'église, en ré : 0:20,25, 0:22,5 et 0:24,75.
- 0:27 à 0:36 : le dernier couplet, qui s'apaise. À l'image, un doigt écrit le titre dans le givre.
- à partir de 0:36 : la boucle de l'écran titre, à la boîte à musique.

Limite : mono à 16 kbps : ne juge pas la stéréo ; « incertain » pour les très hauts aigus et les clics.

A. Entends-tu une rupture, un trou, un à-coup ? Donne le minutage et la voie.
B. Les passages d'un instrument à l'autre (0:09, 0:18, 0:27, 0:36) : fondus ou brusques ?
C. Les cloches : dans la musique, trop fortes, ou trop loin ?
D. Est-ce monotone ? Si oui, à quel moment l'oreille décroche-t-elle ?
E. Les trois corrections suivantes, en termes de tracker.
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
- **La matière du givre** (`src/ouverture/cristaux.ts`, 22 décembre 2026) : une carte de hauteurs par carreau, éclairée d'en haut à gauche, sur douze teintes Amiga. Avant, chaque pixel tirait sa teinte au hasard : on voyait un écran de télévision brouillé.
- **Le doigt** (`src/ouverture/titre.ts` pour les lettres, `src/ouverture/gravure.ts` pour ce qu'il fait au givre) : il change la carte de hauteurs, et la lumière suit. Une réserve fixe de 420 grains, des pas de 1/50 de seconde, le hasard à graine : la même seconde donne toujours la même image, même si l'écran a sauté.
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
