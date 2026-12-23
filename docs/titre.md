# La séquence titre du studio

Le logo animé « Infinite Mega Stars », pour l'ouverture de tous les futurs jeux de Mathieu.
Décidé par QCM le 29 novembre 2026. D'abord une page à part (`titre.html`). Le même jour, Mathieu la fait entrer dans This Old Dream : elle y remplace l'ancien écran du studio (voir [ecran-titre.md](ecran-titre.md)). L'intro du jeu, elle, garde la règle « pas d'étoiles en 3D ».
Le code est fait pour être repris tel quel dans un autre jeu. Depuis le 23 décembre 2026, chaque jeu y ajoute son décor : voir « Le décor de chaque jeu ».
Depuis le 22 décembre 2026, la même séquence existe aussi en vraie 3D, dans une page à part de moins de 100 ko : voir [titre-3d.md](titre-3d.md). Sa version en gros pixels, à la résolution des jeux du studio, ouvre This Old Dream depuis ce jour-là ; la séquence décrite ici reste son secours : voir « Dans le jeu ».

## Les choix

| Question | Réponse |
| --- | --- |
| Texte | Le nom du studio seulement : INFINITE / MEGA / STARS, sur trois lignes |
| Où | Une page à part dans ce dépôt, jouable en ligne ; code réutilisable |
| Lettres | Chrome biseauté (ciel bleu, horizon blanc, cuivre), dessinées avec Canva puis découpées en sprites |
| Arrivée | Chaque lettre arrive du fond des étoiles en grossissant (zoom), puis se cogne sur une barrière invisible |
| Impact | La lettre s'écrase un peu, rebondit et se fige. Une onde lumineuse dessine la barrière, l'écran tremble, les étoiles proches reculent. Un bruit d'impact |
| Fond | Des étoiles en 3D qui filent vers nous, puis ralentissent quand les lettres arrivent ; derrière, une nébuleuse peinte (Canva), en 2D, qui défile un peu |
| Mode musical | Lydien : l'émerveillement, l'espace, le grandiose |
| Forme | Un jingle de 15 à 20 s calé sur le logo, et le même thème en morceau complet de 2 à 3 min, pour les menus |
| Instruments | Cuivres et guitares, avec percussions |
| Sons | Disquettes ST-01 et ST-02, et enregistrements libres (CC0), pour les instruments acoustiques complexes : cuivres, guitares, percussions lourdes. Synthèse par code (PCM 8 bits) pour les basses, les arpèges et les nappes : moins de mémoire, accord parfait. Pas de Shadow of the Beast : le thème doit pouvoir servir dans tous les jeux |
| Allure | Montée puis éclat : pendant le vol des lettres, timbales et basse qui montent, un coup à chaque impact ; quand le logo est complet, le thème éclate, ample, vers 100 à 110 battements par minute |

## Règles musicales retenues

D'après le guide de composition fourni par Mathieu (tracker Amiga 1200, puce Paula, format MOD).

- **Quatre voies**, panoramique de l'Amiga : 1 et 4 à gauche, 2 et 3 à droite.
  - Voie 1 (gauche) : basse et grosse caisse, en alternance.
  - Voie 2 (droite) : batterie (le guide permet d'y mettre caisse claire et charleston) ; arpèges dans la respiration.
  - Voie 3 (droite) : la mélodie, aux cuivres.
  - Voie 4 (gauche) : la guitare, et le chœur en contre-chant.
  Au départ, la guitare était voie 2 et la batterie voie 4, comme dans le guide ; la droite était alors trop chargée (guitare et cuivres ensemble).
- **Mode lydien** : la quarte augmentée donne l'émerveillement.
- **Effets** : arpèges `0xy` pour les accords des synthés (pas sur la guitare saturée : elle a son accord échantillonné), portamento `3xx` pour lier les notes héroïques, vibrato retardé `4xy` sur les notes longues, écho sur la même voie par volumes décroissants (`C40`, `C18`, `C08`), gonflement des cuivres par `Axy`.
- **Graves** : basse active (sauts d'octave, galop), avec la grosse caisse sur les temps forts. Un test vérifie que les graves sont là.
- **Structure de la version longue** : intro (pédale de basse, quintes, timbales), thème A, pont (changement de couleur), thème B à l'octave au-dessus, retour au thème A.

## Ce qui est fait

Fabriqué le 29 novembre 2026. En ligne : https://mromain-dev.github.io/noel-saarburg/titre.html

**Déroulé** (temps de la musique, qui mène : l'image se recale sur son horloge) :

| Temps | Image | Musique |
| --- | --- | --- |
| Avant l'appui | Les étoiles dérivent, la nébuleuse est voilée, « APPUIE POUR LANCER » clignote | Silence (il faut un geste pour le son) |
| 0 à 2,3 s | Vol en vitesse : les étoiles filent en traînées, la nébuleuse sort du noir en tramage | Le souffle monte, la nappe enfle, la timbale roule |
| 2,3 à 6,3 s | INFINITE : une lettre par temps, chacune sort du fond et se cogne | Un coup de timbale par lettre : fa et do, puis la montée fa, sol, la, si ; la basse suit ; grosse caisse ; l'accord de fa, coupé avant chaque coup |
| 6,9 à 7,7 s | MEGA : une lettre par croche | Taiko sur les temps, tom entre deux ; l'accord de sol sur basse de fa ; les cuivres montent au si |
| 8,0 à 11,3 s | La caisse claire roule ; puis STAR, une lettre par croche (9,1 à 10,0 s) | Taiko et tom sur l'accord de do ; les toms dévalent |
| 11,4 s | Le dernier S : éclair blanc, grand tremblement, grande onde | Le thème éclate |
| 11,8 s et après | Un reflet balaie le logo toutes les sept secondes | Fin du jingle à 18,3 s, puis la version longue, en boucle |
| 12,1 s et après | La neige arrive du haut de l'écran et tient sur le dessus des lettres (trois pixels au plus) | |
| Dans un jeu, dès 11,9 s | Le décor du jeu passe : ici, le traîneau du père Noël | |
| Dans un jeu | « PRÉSENTE » s'écrit sous le logo, une lettre par croche ; à la fin, tout s'efface en tramage et le jeu commence. Sans rappel : 14,3 à 16,3 s, fin à 18,3 s. Avec le rappel de This Old Dream : voir plus bas | |

**Le choc** : la lettre s'écrase (plus large, moins haute), rebondit et se fige. Une onde lumineuse part d'elle ; dans son sillage, la maille de la barrière (un réseau de triangles) brille un instant. L'écran tremble, les étoiles proches reculent. Un bruit d'impact calculé (`audio.barriere`) : un coup sourd, un claquement, le tintement de la barrière.

**Fichiers** :

| Quoi | Où |
| --- | --- |
| Minutage commun (les lignes de partition des impacts) | `src/titre/minutage.ts` |
| Étoiles en 3D | `src/titre/etoiles.ts` |
| Vol, choc, tremblement, onde, reflet | `src/titre/lettres.ts` |
| La neige qui tient, « PRÉSENTE » | `src/titre/neige.ts` |
| Image complète | `src/titre/rendu.ts` |
| Le décor du jeu | `src/titre/decorDuJeu.ts` (lequel), `src/titre3d/traineau.ts` (celui-ci), `src/titre3d/decor.ts` et `formes.ts` (les outils), `src/titre3d/decorPuce.ts` et `src/titre/polygones.ts` (les deux dessins) |
| Écran et page | `src/scenes/TitreScene.ts`, `src/page-titre.ts`, `titre.html` |
| Musique | `src/music/studio.ts` → `music/infinite-mega-stars.mod` et `music/infinite-mega-stars-jingle.mod` |
| Lettres du logo | `assets/titre/lettre-00.png` à `lettre-16.png`, `lettres.json` (place de chaque lettre), `logo.palette.json` |
| Nébuleuse | `assets/titre/nebuleuse.png` (512 × 256, elle dérive) |

## Images

Faites avec Canva le 29 novembre 2026.

- `assets/sources/studio-logo-canva.png` : le logo entier, en chrome, sur magenta (5:4). Canva refaisait le logo à sa façon quand on le posait sur une page image : l'image d'origine a été tirée du PDF de la première page (800 × 642).
  Prompt : « Logo de studio de jeux vidéo, style Amiga 1990, en trois lignes centrées l'une sous l'autre : INFINITE, MEGA, STARS. Exactement ces lettres, sans aucune faute. Grandes capitales épaisses et carrées, biseautées, en chrome des années 80 : reflets de ciel bleu en haut, une fine ligne d'horizon blanche au milieu, cuivre orangé en bas, un fin contour bleu nuit. Les lettres sont bien séparées, elles ne se touchent jamais. Vues de face, sans ombre. Pixel art 16 bits. Tout autour : un aplat magenta pur #ff00ff. »
- `assets/sources/studio-nebuleuse-canva.jpg` : la nébuleuse (2:1, rendue sur une page carrée, d'où `--entiere 1`).
  Prompt : « Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Une grande nébuleuse dans l'espace profond : des nuages de gaz violets, magenta, bleu roi et turquoise, des filaments plus clairs et un cœur lumineux au centre. Quelques petites étoiles. Fond noir bleuté, la nébuleuse s'efface vers les bords. Aucune planète, aucun texte. »

Pour refaire les images du jeu :

```sh
node scripts/lettres.mjs assets/sources/studio-logo-canva.png assets/titre --texte "INFINITE MEGA STARS" --largeur 264 --couleurs 48
npm run images -- assets/sources/studio-nebuleuse-canva.jpg assets/titre/nebuleuse --entiere 1 --largeur 512 --hauteur 256 --total 120 --chaudes 20
```

## Dans le jeu

Depuis le 22 décembre 2026 (Mathieu), This Old Dream s'ouvre sur la version en gros pixels, calculée en 3D ([titre-3d.md](titre-3d.md)).
Le reste ne change pas : le même jingle arrangé pour Noël, les mêmes coups de barrière, le même « PRÉSENTE » lettre par lettre, le même effacement.

**Elle dure jusqu'à un appui** (Mathieu, 22 décembre 2026). Le logo tourne sous la neige, sur le thème entier, qui boucle.
Trois secondes après la fin du jingle, « APPUIE POUR CONTINUER » prend la place de « PRÉSENTE ».
Un appui efface le logo et sa musique en neuf dixièmes de seconde ; avant que le logo soit complet, ou au second appui, on passe tout de suite.
« REVOIR L'INTRO » joue le rappel de Noël, puis le thème reprend. La séquence peinte, elle, passe toujours la main à la fin du jingle.

**La séquence peinte reste en secours.** Elle joue d'elle-même, au même minutage, quand :

- l'appareil n'a pas WebGPU (l'accès direct du navigateur à la puce graphique) : iOS avant la version 26, vieux Android ;
- la puce est trop lente, ou simulée par le processeur. Le jeu mesure pendant le chargement le temps d'une image du moment le plus lourd : douze millisecondes au plus (`LENTEUR`) ;
- rien n'est prêt trois secondes après l'appui (`PATIENCE`) ;
- le téléphone reprend la puce en pleine séquence. La peinte continue alors au même instant.

Pour comparer : `?titre=peint` impose la séquence peinte, `?titre=pixels` celle en gros pixels, même sur une puce lente. Par exemple `?titre=peint#studio`.

### Détails techniques

- `src/titre3d/dansLeJeu.ts` ouvre le moteur (`src/titre3d/moteur.ts`, chargé à part), mesure la puce et décide. `BootScene` l'appelle dès le début du chargement, pour qu'il soit prêt au premier appui.
- `TitreScene` garde le déroulé, par pas fixes de 1/50 de seconde calés sur la musique. L'image, elle, glisse entre deux pas. Les étincelles, la neige et le balancement du logo suivent le rythme de l'écran : ils ne décident de rien.
- L'image de 456 × 256 est recopiée dans la toile du jeu, puis « PRÉSENTE » et l'effacement s'écrivent par-dessus, dans les pixels du jeu.
- Pas de limite de couleurs, voulu par Mathieu pour cette séquence.
- « GLISSE POUR TOURNER » n'existe que sur la page à part.

Pas encore vérifié : la fluidité sur un vrai téléphone. Ici, la puce est simulée.

## Le décor de chaque jeu

Demandé par Mathieu le 23 décembre 2026 : c'est l'intro de tous ses jeux, et elle s'adapte au thème de chacun.
Le logo, la musique, les chocs et le minutage ne changent jamais. Le décor, lui, est propre au jeu.

| Jeu | Le décor |
| --- | --- |
| This Old Dream | La neige, et le traîneau du père Noël en 3D |
| The End of All Stars | Un vaisseau en 3D qui monte de droite à gauche et, très loin derrière, la bataille de deux flottes. Pas de neige |

**Le traîneau.** Il part une fois le logo complet, à 11,9 s.
Il passe d'abord au loin, derrière les lettres, de gauche à droite. Il vire hors de l'écran, puis revient tout près et passe devant, de droite à gauche, en montant.
Cinq rennes galopent, le premier a le nez rouge. Le père Noël fait signe. Une poudre d'or tombe derrière eux, et leur lanterne dore le chrome.
Tant que le logo reste à l'écran, il repasse toutes les vingt-quatre secondes, une fois sur deux dans l'autre sens.

**Les grelots** (Mathieu, 23 décembre 2026). Les rennes galopent en mesure, une foulée par temps de la musique, et leurs grelots sonnent sur ce galop.
On les entend à peine au loin. Ils se rapprochent avec le traîneau, passent d'un côté à l'autre, puis s'éloignent un peu après lui.
Le son est calculé : huit petites cloches par secousse, haut perchées, au-dessus de la musique. Pour les écouter : `npm run ecoute -- music/infinite-mega-stars.mod 45 --grelots`.

Sans WebGPU, le même traîneau passe dans la séquence peinte, en polygones, dans la limite des 256 couleurs par ligne.
Les pages à part (`titre.html`, `titre-3d.html`, `titre-pixel.html`) gardent le logo seul : elles n'appartiennent à aucun jeu, et les deux dernières tiennent en 100 ko.

### Détails techniques

- Un décor (`DecorDuJeu`, `src/titre3d/decor.ts`) donne ses matières, ses formes et une fonction `placer(plateau, t)`. Elle pose tout d'après le seul temps de la musique, sans mémoire : on peut sauter à n'importe quel instant.
- `src/titre3d/formes.ts` : l'atelier où se montent les modèles (faces, tubes, boules, boîtes). Dans un modèle, l'avant est +x, le haut +y.
- Le plateau est une liste de taille fixe : des formes posées par leur matrice, des points et des traits de lumière. Une forme de trop ne se pose pas.
- Deux dessins lisent les mêmes nombres : `DecorPuce` (la puce graphique, `decor.wgsl`) et `Polygones` (la séquence peinte ; une teinte par face, cinq paliers par matière).
- Les bruits du décor : la fonction `bruits(debut, fin)` dit quand ils sonnent, leur force et leur côté. `TitreScene` les pose 0,12 s d'avance sur l'horloge de la musique : ils tombent juste, même si l'image traîne.
- Les grelots : quand et où dans `src/titre3d/traineau.ts` (`grelots`), le son dans `src/audio/grelots.ts`. Mesuré : tout près, au niveau des aigus de la musique ; au loin, 11 dB dessous ; crête du mélange à 1,00. Pas encore écouté par une oreille humaine. Le volume se règle par `VOLUME_DES_GRELOTS`.
- `neige: false` retire la neige ; `recul` éloigne la caméra une fois le logo complet, pour laisser voir le fond.
- Rien ne traverse les lettres : un test suit chaque point de l'attelage.
- Coût mesuré ici : 0,6 ms par image pour les places ; 3,5 ms de plus pour les polygones de la séquence peinte.

## Reprendre la séquence dans un autre jeu

1. Copier `src/titre/`, `src/titre3d/`, `src/scenes/TitreScene.ts`, `scripts/titre-3d.mjs` et ses deux lignes dans `vite.config.ts`, `src/core/cadrage.ts`, `assets/titre/` et les deux modules de `music/` (avec le lecteur `src/audio/`, s'il n'y est pas déjà).
2. Écrire son décor, et le nommer dans `src/titre/decorDuJeu.ts` : c'est le seul fichier qui change d'un jeu à l'autre.
3. Ajouter `TitreScene` à la liste des écrans et la lancer avec l'écran qui suit : `scene.start('titre', { suite: 'marche' })`. Elle joue le jingle, s'efface à sa fin (18,3 s) et passe la main ; un appui passe tout de suite. Si le son n'est pas encore débloqué, elle attend d'abord un appui. C'est ce que fait This Old Dream, avec en plus son rappel (plus haut).
4. Pour le seul logo, jouer `infinite-mega-stars-jingle.mod` (il se tait après le jingle) ; pour un écran de menu, `infinite-mega-stars.mod`.

## Le rappel : le logo arrangé pour un jeu

Demandé par Mathieu le 29 novembre 2026 : comme au cinéma, où le logo du studio est arrangé pour le film, le jingle peut finir par un rappel du thème du jeu.
Le logo reste alors à l'écran pendant le rappel, sous la neige.

Pour This Old Dream : `music/infinite-mega-stars-noel.mod` (`jingleDeNoel`, `src/music/studio.ts`). La fanfare ne change pas, note pour note. Après elle, quarante lignes (5,7 s) :

| Temps | Voie | Ce qu'on entend |
| --- | --- | --- |
| 18,3 à 23,1 s | 3, à droite | La flûte de Pan : la levée et le début de « O Tannenbaum » (do ; fa, fa, fa, sol ; la, la, la tenu), comme dans « Sapin de Saarburg » |
| 18,3 à 22,3 s | 2, à droite | La harpe, en accord brisé ; à 22,3 s, la cloche, un fa qui sonne seul |
| 18,3 à 24 s | 4, à gauche | Les cordes : fa majeur, puis ré mineur sous le la tenu. La musique de l'intro commence en ré mineur |
| 18,3 à 24 s | 1, à gauche | La basse : fa, puis ré |

À l'image : « PRÉSENTE » s'écrit de 18,9 à 20,9 s, quand la flûte chante ; tout s'efface de 23,1 à 24 s ; puis la marche commence.
Mesures du rappel : −18,6 dB (plus doux que la fanfare, voulu), graves 18 %, corps 26 %, aigus 12 %. **Pas encore écouté** : à faire écouter à Gemini (`npm run ecoute -- music/infinite-mega-stars-noel.mod`).

Pour un autre jeu : écrire son rappel dans un nouveau morceau, et donner à `TitreScene` le jingle, sa durée en lignes et la ligne de « PRÉSENTE » (voir `STUDIO`, `src/core/depart.ts`).

## Deux écoutes par Gemini, le 29 novembre 2026

Je n'entends pas la musique : je la mesure. Gemini 4 Neon l'a écoutée (en mono, réduite à 16 kbps : ses avis sur la stéréo et les très hauts aigus sont des déductions).

**La planche de sons** (31 sons des disquettes, un par un) : HallBrass est le cuivre le plus ample et le plus propre ; RoomBrass, à l'octave haute, est criard ; ElecGuitar est la vraie guitare saturée ; il manquait un charleston ; le taiko devient brouillon en croches.

**Le thème, première version** : cinq problèmes forts. La guitare saturée en arpège 0-7-12 « bourdonne comme une tondeuse » et mange la mélodie ; RoomBrass à l'octave haute est strident ; les accords G/F frottent (fa à la mélodie contre sol) ; les timbales trop aiguës perdent leur choc ; l'apogée n'a pas le contre-chant promis. Ce qui marchait déjà : le motif, la cadence du pont, la respiration, la mise en place du jingle.

**Ce qui a changé** :

| Problème | Correction |
| --- | --- |
| Guitare qui bourdonne | Un accord de puissance échantillonné (la note, sa quinte, son octave mêlées en un son), sans arpège ; rythme syncopé 3 + 3 + 2, chaque coup coupé (de l'air) ; volume plus bas |
| Aigus agressifs | Le filtre « LED » de l'Amiga, ajouté au lecteur et allumé (E00) ; charleston, cymbale et caisse claire plus bas et plus graves |
| Cuivres criards | HallBrass partout, à la même octave ; plus de RoomBrass |
| Frottements sur G/F | La mélodie chante ré, si, sol au lieu de fa ; la guitare joue sol une octave plus haut, loin du fa de la basse |
| Stéréo déséquilibrée | Batterie à droite avec les cuivres, guitare et chœur à gauche avec la basse |
| Pas de contre-chant | Dans l'apogée, le chœur chante un contre-chant (notes de l'accord, en blanches) à la place de la guitare |
| Timbales fines, roulements mécaniques | Timbale grave (fa et do, puis fa, sol, la, si) ; roulements qui alternent les hauteurs et les frappes ; guitare coupée avant chaque impact |
| Taiko brouillon | Taiko sur les temps, tom entre deux |
| Basse sans corps | Filtre de la basse plus ouvert : les harmoniques 2 à 5 restent |
| Portamentos « sirène », retour sec au thème | Portamento plus rapide ; la dernière mesure de la respiration relance (souffle, toms, caisse claire) |

Mesures après correction : graves 14 à 29 %, bas médium 24 à 31 %, aigus 9 à 18 % (avant : 15 à 25 %), aucune crête au-dessus de 0,94.

**Seconde écoute** (la 2e version) : sept changements sur huit réussis. La guitare ne bourdonne plus, les aigus sont adoucis, plus de stridence, plus de frottement sur G/F, le chœur donne de l'ampleur à l'apogée, le jingle respire. Le partage gauche-droite ne s'entend pas en mono.
Verdict de Gemini : « le motif de 00:00 à 00:18 tient désormais comme signature de studio Amiga ».

Nouveaux problèmes, tous moyens ou faibles :

| Minutage | Voie | Ce qu'il entend | Gravité |
| --- | --- | --- | --- |
| 1:31 à 2:08 | Cuivres et chœur | Même zone médium : le contre-chant masque par moments la mélodie | Moyenne |
| 1:31 à 2:08 | Cuivres | À la même octave, l'apogée manque d'un cran de hauteur ou d'éclat | Faible à moyenne |
| 2:24 à 2:26 | Batterie | La relance après le passage calme est trop courte | Faible à moyenne |
| 0:36 à 1:13, 1:31 à 2:08 | Cymbales, charleston | Un peu sourds sous le filtre | Faible |
| 0:20 à 0:36 | Guitare | Seule dans l'intro, les coups très courts sonnent mécaniques | Faible |
| 1:22 à 1:30 | Cuivres (pont) | HallBrass un peu pincé sur les notes les plus hautes | Faible |

## Troisième version

Les trois retouches proposées par Gemini après la seconde écoute, faites le 29 novembre 2026 :

1. **Cuivres et chœur séparés dans l'apogée** : la mélodie à pleine puissance (C40) ; le chœur plus doux (C2A), qui s'efface d'un cran toutes les deux lignes sur ses tenues (EB1).
2. **Relance de deux mesures** avant le retour au thème : la timbale roule en crescendo (fa et do), puis le souffle monte et les toms dévalent ; trois lignes avant le coup de cymbale, la nappe, la mélodie et le souffle se taisent (C00).
3. **Charleston et cymbales plus présents** sous le filtre : trois demi-tons plus haut ; charleston en croches, fort sur les temps (C2A), faible entre deux (C24) ; cymbale à C3C aux changements de section.

Reste à chercher : de quoi faire décoller l'apogée. Monter d'un ton pousserait les cuivres au-dessus de 1 kHz, où Gemini les entend déjà pincés (voir [composer.md](composer.md), « Registres »).

## À juger à l'écoute et à l'œil

- Le vol des lettres : assez lisible ? Le choc assez fort ?
