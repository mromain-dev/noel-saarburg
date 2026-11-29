# La séquence titre du studio

Le logo animé « Infinite Mega Stars », pour l'ouverture de tous les futurs jeux de Mathieu.
Décidé par QCM le 29 novembre 2026. C'est une page à part (`titre.html`) : This Old Dream ne change pas, son intro garde la règle « pas d'étoiles en 3D ».
Le code est fait pour être repris tel quel dans un autre jeu.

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
  - Voie 2 (droite) : guitares en accords de puissance (arpège `07C`), ou arpèges rapides.
  - Voie 3 (droite) : la mélodie, aux cuivres.
  - Voie 4 (gauche) : percussions (timbales, caisse claire, cymbales) et contre-chant.
- **Mode lydien** : la quarte augmentée donne l'émerveillement.
- **Effets** : arpèges `0xy` pour les accords, portamento `3xx` pour lier les notes héroïques, vibrato retardé `4xy` sur les notes longues, écho sur la même voie par volumes décroissants (`C40`, `C18`, `C08`), gonflement des cuivres par `Axy`.
- **Graves** : basse active (sauts d'octave, galop), avec la grosse caisse sur les temps forts. Un test vérifie que les graves sont là.
- **Structure de la version longue** : intro (pédale de basse, quintes, timbales), thème A, pont (changement de couleur), thème B à l'octave au-dessus, retour au thème A.

## Ce qui est fait

Fabriqué le 29 novembre 2026. En ligne : https://mromain-dev.github.io/noel-saarburg/titre.html

**Déroulé** (temps de la musique, qui mène : l'image se recale sur son horloge) :

| Temps | Image | Musique |
| --- | --- | --- |
| Avant l'appui | Les étoiles dérivent, la nébuleuse est voilée, « APPUIE POUR LANCER » clignote | Silence (il faut un geste pour le son) |
| 0 à 2,3 s | Vol en vitesse : les étoiles filent en traînées, la nébuleuse sort du noir en tramage | Le souffle monte, la nappe enfle, la timbale roule |
| 2,3 à 6,3 s | INFINITE : une lettre par temps, chacune sort du fond et se cogne | La timbale monte la gamme de fa lydien, une note par lettre ; guitare et grosse caisse |
| 6,9 à 7,7 s | MEGA : une lettre par croche | Le taiko, l'accord de sol sur basse de fa, les cuivres montent au si |
| 8,0 à 11,3 s | La caisse claire roule ; puis STAR, une lettre par croche (9,1 à 10,0 s) | Le taiko sur do ; les toms dévalent |
| 11,4 s | Le dernier S : éclair blanc, grand tremblement, grande onde | Le thème éclate, une octave au-dessus |
| 11,8 s et après | Un reflet balaie le logo toutes les sept secondes | Fin du jingle à 18,3 s, puis la version longue, en boucle |

**Le choc** : la lettre s'écrase (plus large, moins haute), rebondit et se fige. Une onde lumineuse part d'elle ; dans son sillage, la maille de la barrière (un réseau de triangles) brille un instant. L'écran tremble, les étoiles proches reculent. Un bruit d'impact calculé (`audio.barriere`) : un coup sourd, un claquement, le tintement de la barrière.

**Fichiers** :

| Quoi | Où |
| --- | --- |
| Minutage commun (les lignes de partition des impacts) | `src/titre/minutage.ts` |
| Étoiles en 3D | `src/titre/etoiles.ts` |
| Vol, choc, tremblement, onde, reflet | `src/titre/lettres.ts` |
| Image complète | `src/titre/rendu.ts` |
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

## Reprendre la séquence dans un autre jeu

1. Copier `src/titre/`, `src/scenes/TitreScene.ts`, `src/core/cadrage.ts`, `assets/titre/` et les deux modules de `music/` (avec le lecteur `src/audio/`, s'il n'y est pas déjà).
2. Ajouter `TitreScene` à la liste des écrans, et faire suivre l'écran du jeu à la fin du jingle (18,3 s), ou au prochain appui.
3. Pour le seul logo, jouer `infinite-mega-stars-jingle.mod` (il se tait après le jingle) ; pour un écran de menu, `infinite-mega-stars.mod`.

## À juger à l'écoute et à l'œil

- Le thème : le motif est-il assez fort pour être une signature ? Les cuivres de ST-02 portent-ils assez ?
- L'équilibre : mesuré proche de Shadow of the Beast (graves 16 à 33 %), mais un peu plus d'aigus (cymbale, guitare).
- Le vol des lettres : assez lisible ? Le choc assez fort ?
