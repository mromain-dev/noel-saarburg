# Le générique : les jeux de l'époque, et ceux qui les ont faits

Décidé par Mathieu le 20 décembre 2026. Voir `CLAUDE.md`, « Droits ».

**Ces images ne sont pas à nous.** Les captures et les photos restent à leurs auteurs. Elles ne sont pas couvertes par la licence des contenus (`LICENCE-CONTENUS`) et ne se vendent pas. Chaque jeu est crédité à l'écran.

## Ce qu'on voit

Le générique défile lentement de bas en haut, sur trois colonnes invisibles :

```
 ┌──────────────── 456 ────────────────┐
 │ ┌────────┐  PILOTE D'ESSAI ┌────────┐│
 │ │capture │  loopings compris│        ││  ← la photo commence
 │ │ du jeu │     HAN SOLO    │ photo  ││    30 lignes plus bas
 │ │160×128 │                 │  du    ││
 │ └────────┘     COPILOTE    │dévelop.││
 │ Titre       poils sur les  └────────┘│
 │ Studio, 1991   sièges     Photo : ... │
 │               CHEWBACCA              │
```

- **En tête**, avant tout le reste : « ONT PARTICIPÉ À CE JEU » en grandes lettres, et dessous, en petit : « (en fait non, mais on aurait bien aimé) » (demandé par Mathieu le 20 décembre 2026 ; `EN_TETE`, `src/generique/credits.ts`).
- **À gauche** : la capture d'un jeu, à la taille du cadre (160 × 128 au plus, proportions gardées). Dessous, en petites lettres : le titre en blanc, le studio et l'année en gris bleuté.
- **Au centre** : des rôles imaginaires, comme un vrai générique. Le rôle en petites lettres d'or, sa précision en bleu pâle, puis **le nom en grandes lettres chromées**. Décidé par Mathieu le 20 décembre : les noms sont ceux des vrais développeurs en photo, mêlés à des personnages connus de la pop culture. Les photos sont de vraies personnes, avec l'accord de Mathieu, en sachant que le dépôt est public.
- **À droite** : la photo d'un développeur, au même gabarit, et son photographe dessous. Elle commence **30 lignes plus bas** que la capture : les deux montent l'une après l'autre.
- La neige tombe derrière, quelques flocons passent devant. Un reflet passe sur les noms toutes les cinq secondes.
- À la fin, l'équipe du jeu (`EQUIPE`, à écrire par Mathieu), puis une ligne d'or, « Et merci à tous ceux-là », et la liste des jeux de Pierre que les blocs n'ont pas crédités (titre, studio, année). Puis **le mur** : les vignettes des jeux arrivent du fond et se posent en mur (voir « Le mur »). Puis **le mot de la fin** monte et s'arrête au milieu de l'écran, devant le mur assombri, en grandes lettres, signé du studio en petites lettres d'or (écrit par Mathieu le 20 décembre 2026, à la place du nom du studio seul ; `MOT_DE_LA_FIN`, `src/generique/credits.ts`) :

  > Merci à tous ces jeux / qui ont bercé notre enfance. / Joyeux Noël / et bon anniversaire, / mon frère.
  > — Infinite Mega Stars

  C'est la seule ligne du jeu qui s'adresse à Pierre (voir `CLAUDE.md`, « Écriture »).
- La musique : **un seul morceau, écrit pour le générique** (`music/generique.mod`, voir « La musique du générique »). Elle mène : la bande monte à 20 pixels par seconde (39 au début : Mathieu n'avait pas le temps de lire), soit 45 pixels par mesure ; chaque bloc entre en bas de l'écran sur le premier temps d'une phrase, sa photo deux temps plus tard ; chaque vignette du mur se pose sur une note ; le mot de la fin s'arrête quand la bande se pose (mesure 85, 189 s). À cet instant, la musique du mur entre, écrite à la suite, sans fondu.
- Huit secondes plus tard, l'air éclate : la caméra recule un peu. Le mur et le mot de la fin montent et rapetissent, et laissent en bas une bande de neige où passent les personnages du jeu (voir « Le défilé »).
- **Le générique ne finit plus de lui-même** (demandé par Mathieu le 20 décembre 2026) : la musique du mur boucle sans fin, le défilé aussi. Le joueur peut le laisser tourner.
- Un appui, après trois secondes, éteint l'image et la musique en une seconde, puis l'écran titre, avec sa musique.
- Une image manquante : un cadre vide à sa place. Le générique défile quand même.

Dans le jeu : la halte « fin » du fil joue le générique (`src/scenes/fil.ts`), en attendant la fin entière dont il sera le dernier plan (PLAN_NOEL.md, N6). Seul : l'adresse terminée par `#generique` (ou `#fin`) ; `?mur#generique` commence à 156 s, une vingtaine de secondes avant le mur, la musique avec lui (au début de son motif). Le code : `src/generique/` (sans Phaser, testé : `credits.ts` les lignes, `lettres.ts` les deux tailles de lettres, `mise.ts` la mise en page, `generique.ts` le temps, `mur.ts` le mur et le recul, `cubes.ts` les cubes qui tournent, `defile.ts` le défilé, `musique.ts` le minutage de la musique, la bande et le mur, `rendu.ts` l'image ; la musique : `src/music/generique.ts`, la bande, et `src/music/mur.ts`, le mur), et l'écran `src/scenes/GeneriqueScene.ts`.

## Où mettre les images

- Les fichiers de départ, tels quels, dans `assets/sources/generique/` :
  - les captures : `jeu-<nom>.png` (par exemple `jeu-turrican-2.png`), de préférence en 320 × 256 ou 320 × 200 ;
  - les photos : `dev-<nom>.jpg` (par exemple `dev-prenom-nom.jpg`), cadrées sur le visage, carrées si possible.
- La conversion, à la taille où on les voit, sans aviver les couleurs (elles doivent rester celles du souvenir) et sans le blanc de la neige :
  - une capture : `npm run images -- assets/sources/generique/<fichier> assets/generique/<nom> --eclat 0 --fixes "" --total 160 --largeur 160 --hauteur 128` (une capture en 320 × 200 : `--entiere 1 --hauteur 100`) ;
  - une photo : `npm run images -- assets/sources/generique/<fichier> assets/generique/<nom> --eclat 0 --fixes "" --total 80 --chaudes 40 --largeur 160 --hauteur 128`, avec `--cadre` pour viser le visage.
- Les couleurs : 160 au plus pour une capture, 80 pour une photo. Une capture et une photo partagent des lignes de l'écran : avec les lettres, cela reste sous 256 couleurs par ligne (un test le vérifie sur toute la bande).
- La réduction par la moyenne a été comparée à la réduction par vote (`--vote 1`) sur Dyna Blaster et Turrican 2 : la moyenne garde le texte des écrans lisible.
- Une nouvelle capture prend le nom donné dans le tableau ci-dessous : son cadre vide se remplit tout seul.

## Les lignes du générique

Une ligne par bloc, dans l'ordre où ils passeront. Elles sont écrites dans `src/generique/credits.ts` (`BLOCS`) : c'est là qu'on les change.

**Proposées par Claude et validées par Mathieu le 20 décembre 2026.** Les blocs suivent l'ordre du jeu : chaque capture vient du jeu qui a inspiré l'épreuve (voir [docs/mondes.md](../../docs/mondes.md)). Depuis le 20 décembre 2026 au soir (Mathieu : « faire correspondre vignettes des jeux avec le développeur ou créatif à droite »), **chaque photo montre quelqu'un qui a fait le jeu de la capture** : d'abord, faute de photo libre, des développeurs de l'époque y étaient posés là où ils avaient le plus de sens (David Braben, Peter Molyneux, Frédérick Raynal, Jon Hare, Michel Ancel, Jeff Minter), sans avoir fait ces jeux-là.

| Ordre | Capture | Titre | Studio | Année | L'épreuve | Photo |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `jeu-lotus-elan` | Lotus Turbo Challenge 2 | Magnetic Fields / Gremlin | 1991 | la route | `dev-shaun-southern` (il en a programmé la route) |
| 2 | `jeu-voyageurs-du-temps` | Les Voyageurs du Temps | Delphine Software | 1989 | le relais | `dev-paul-cuisset` (son auteur : programme, scénario) |
| 3 | `jeu-dune` | Dune | Cryo / Virgin Games | 1992 | le chalet | `dev-philippe-ulrich` (Cryo ; la musique, avec Stéphane Picq) |
| 4 | `jeu-spindizzy-worlds` | Spindizzy Worlds | Activision | 1990 | les étangs gelés | `dev-paul-shirley` (son auteur) |
| 5 | `jeu-shadow-of-the-beast` | Shadow of the Beast | Reflections / Psygnosis | 1989 | la plaine | `dev-roger-dean` (la peinture de la boîte, le logo de Psygnosis) |
| 6 | `jeu-turrican-2` | Turrican 2 | Factor 5 / Rainbow Arts | 1991 | l'évasion | `dev-chris-huelsbeck` (la musique) |
| 7 | `jeu-dyna-blaster` | Dyna Blaster | Hudson Soft / Ubi Soft | 1991 | le parc | `dev-jun-chikuma` (la musique de Bomberman, 1990, dont Dyna Blaster est le portage) |
| 8 | `jeu-another-world` | Another World | Delphine Software | 1991 | | `dev-eric-chahi` (son auteur ; il avait aussi peint les décors des Voyageurs du Temps) |
| 9 | `jeu-lemmings` | Lemmings | DMA Design / Psygnosis | 1991 | | `dev-mike-dailly` (il a dessiné les premiers lemmings) |

Les blocs 8 et 9 montraient d'abord Pick 'n Pile (Ubi Soft, 1990 ; son écran titre nomme Michel Ancel) et Llamatron (Llamasoft, 1991, écrit par Jeff Minter). Mathieu les a fait remplacer le 20 décembre 2026 par deux jeux de la liste de Pierre ([docs/jeux-preferes.md](../../docs/jeux-preferes.md)).

### Les rôles

Chaque rôle : le rôle en petites lettres d'or, une précision en bleu pâle dessous quand il y en a une, puis le nom en grandes lettres chromées (le style des intros, voir « Les lettres »). D'abord prévu à l'envers (le rôle en grand) : la colonne du milieu n'a que 120 pixels, et un rôle comme « ALLUMEUR DE LAMPES DANS LES MAISONS SOMBRES » n'y tenait pas en grand ; les noms, courts, y tiennent. Trois rôles par bloc, quatre au plus : un bloc de quatre rôles s'allonge un peu. Le développeur en photo a toujours son rôle, le premier du bloc ; les autres sont tenus par des personnages connus.

Trois idées de Mathieu sont reprises au bloc 3 et au bloc 8 : le bâtiment B, la photocopieuse et le stagiaire, les repas de Bruno Bonnel. Son « metteur en scène de l'espace quantique » devient le régisseur de l'espace-temps, au bloc 2.

| Bloc | Rôle (petites lettres d'or) | Précision (petites lettres bleues) | Nom (grandes lettres) |
| --- | --- | --- | --- |
| 1 | CANTONNIER EN CHEF | virages, brouillard et neige compris | Shaun Southern |
| 1 | CONSEILLER EN CONDUITE DE NUIT | il parle, mais il ne klaxonne pas | KITT |
| 1 | RESPONSABLE DU RECUL DES ANNÉES | 88 miles à l'heure, pas plus | Doc Brown |
| 2 | HORLOGER DES ALLERS-RETOURS | billet retour garanti | Paul Cuisset |
| 2 | RÉGISSEUR DE L'ESPACE-TEMPS | décors de 1986 fournis | le Docteur |
| 2 | STANDARDISTE, LIGNE « MAISON » | | E.T. |
| 2 | ARCHÉOLOGUE DES DISQUETTES | | Indiana Jones |
| 3 | COMPOSITEUR DU VENT DANS LES CONGÈRES | | Philippe Ulrich |
| 3 | RAMONEUR DE LA CHEMINÉE | passage le 24 au soir | le Père Noël |
| 3 | PRÉPARATEUR DES REPAS DE BRUNO BONNEL | sangliers compris | Obélix |
| 4 | TERRASSIER DES ÉTANGS GELÉS | pentes et collines sur commande | Paul Shirley |
| 4 | POLISSEUR DE GLACE | | Snoopy |
| 4 | COMPTEUR D'ÉTOILES | treize, on a recompté | le Petit Prince |
| 5 | PEINTRE DES MONTAGNES AU LOIN | et du dinosaure, en plus gentil | Roger Dean |
| 5 | CONSEILLER TECHNIQUE DU DINOSAURE | | Casimir |
| 5 | RESPONSABLE DES BERCEUSES | un morceau de sucre aide | Mary Poppins |
| 6 | CHEF D'ORCHESTRE À QUATRE VOIES | | Chris Hülsbeck |
| 6 | PILOTE D'ESSAI DE LA NAVETTE | loopings compris | Han Solo |
| 6 | COPILOTE | poils sur les sièges | Chewbacca |
| 6 | PÂTISSIER-ARTIFICIER | bonbons qui éclatent | Willy Wonka |
| 7 | MUSIQUE DES BATAILLES DE BOULES DE NEIGE | | Jun Chikuma |
| 7 | LOGISTIQUE AU SOL | il ne prend pas l'avion | Barracuda |
| 7 | RÉGISSEUR DU PONT DE SAARBURG | tout le monde passe | Gandalf |
| 8 | PEINTRE DES DEUX LUNES | | Éric Chahi |
| 8 | GRAPHISTE STAGIAIRE, DÉPARTEMENT MARKETING | | Gaston Lagaffe |
| 8 | RÉPARATEUR DE LA PHOTOCOPIEUSE | avec un trombone | MacGyver |
| 8 | DIRECTEUR DES OPÉRATIONS DU BÂTIMENT B | le bâtiment A est en travaux depuis 1986 | Inspecteur Gadget |
| 9 | BERGER DES PETITS BONSHOMMES | aucun de perdu | Mike Dailly |
| 9 | SURVEILLANCE DE L'HUMIDITÉ APRÈS MINUIT | rien à signaler | Gizmo |
| 9 | CONTRÔLE QUALITÉ | encore une dernière chose | Columbo |
| 9 | GOUROU DE LA MÉDITATION | sans numéro d'erreur | Maître Yoda |

Les clins d'œil, pour qui relit : Southern a programmé la route de Lotus, celle qui défile ; Cuisset a écrit le voyage dans le temps des Voyageurs ; Ulrich était musicien avant Cryo ; Shirley a bâti les mondes en pente de Spindizzy ; Dean a peint les montagnes et la bête de la boîte de Shadow of the Beast ; Hülsbeck écrivait pour les quatre voies de l'Amiga ; Chikuma a écrit la musique de Bomberman ; les deux lunes sont dans le ciel d'Another World ; Dailly a dessiné les premiers lemmings, qu'on sauve un par un. Côté jeu : la route qui remonte vers 1986, la cloche de minuit, le dinosaure de la plaine, les bonbons et les loopings du vol, les treize étoiles des étangs, les boules de neige du parc, l'écran « Guru Meditation ».

## Les captures reçues

Six captures envoyées par Mathieu le 20 décembre 2026, rangées telles quelles dans `assets/sources/generique/`, converties à la taille où on les voit, sans aviver et sans le blanc de la neige (`--eclat 0 --fixes "" --total 160`). Chacune garde ses proportions et se centre dans son cadre de 160 × 128.

| Fichier | Taille | Ce qu'on voit | Conversion |
| --- | --- | --- | --- |
| `jeu-shadow-of-the-beast` | 160 × 111 | la plaine, le héros face à la bête, la lune dans les nuages | `--entiere 1 --largeur 160 --hauteur 111` (une photo d'écran en 405 × 282) |
| `jeu-lotus-elan` | 160 × 100 | la Lotus jaune de Lotus Turbo Challenge 2 vue de face, sur fond noir (confirmé par Mathieu) | `--entiere 1 --largeur 160 --hauteur 100 --effacer "155,82,5,18" --recopier "0,97,160,3,0,-4"` : la barre de défilement du téléphone effacée |
| `jeu-spindizzy-worlds` | 160 × 128 | le tutoriel, les dalles et les colonnes dorées | `--largeur 160 --hauteur 128` |
| `jeu-dyna-blaster` | 160 × 128 | l'écran titre, le château et ses bombes | `--largeur 160 --hauteur 128` |
| `jeu-turrican-2` | 152 × 113 | le héros sur les rochers orange, sous l'arche | `--entiere 1 --largeur 152 --hauteur 113` (la capture était doublée) |
| `jeu-voyageurs-du-temps` | 160 × 100 | le laveur de vitres en haut de la tour, la ville au soleil couchant | `--entiere 1 --largeur 160 --hauteur 100` |

Trois captures trouvées par Claude le 20 décembre 2026, à la demande de Mathieu. Lemon Amiga, Hall of Light et MobyGames refusent les robots : elles viennent d'ailleurs. Converties comme les autres (`--eclat 0 --fixes "" --total 160`) ; la réduction par la moyenne a été comparée au vote, et gardée : le texte des écrans se lit mieux.

| Fichier | Taille | Ce qu'on voit | Source | Conversion |
| --- | --- | --- | --- | --- |
| `jeu-dune` | 160 × 100 | l'ornithoptère posé devant le palais, sous le ciel bleu, l'interface en bas (version Amiga) | [Generation Amiga](https://www.generationamiga.com/2026/05/14/dune-1992-amiga-retrospective-the-cult-classic-that-blended-strategy-story-and-spice/) (une capture en 850 × 500, un peu étirée) | `--entiere 1 --largeur 160 --hauteur 100` : remise aux proportions de l'écran (320 × 200) |
| `jeu-pick-n-pile` | 160 × 99 | l'écran titre, ses bulles et ses bombes, « Written by Nicolas Choukroun and Michel Ancel » | [Atarimania](https://www.atarimania.com/game-atari-st-pick-n-pile_10222.html), version Atari ST (aucune capture Amiga n'était accessible), en GIF de 320 × 200, passé en PNG sans perte | `--largeur 160 --hauteur 99 --cadre "1,1,318"` : sans le liseré clair ajouté par le site |
| `jeu-llamatron` | 160 × 100 | l'écran titre, « LLAMATRON: 2112 », les deux lamas à crête et le troupeau dessous | [Atarimania](https://www.atarimania.com/game-atari-st-llamatron_9851.html), version Atari ST (le jeu est né sur ST, puis passé sur Amiga ; aucune capture Amiga n'était accessible), en GIF de 320 × 200, passé en PNG sans perte | `--entiere 1 --largeur 160 --hauteur 100` (le cadre bleu est celui du jeu) |

Pick 'n Pile et Llamatron ne sont plus montrés (voir « Les lignes du générique ») : leurs captures de départ restent dans `assets/sources/generique/`.

Deux captures d'[OpenRetro](https://openretro.org/), version Amiga, prises le 20 décembre 2026 pour les blocs 8 et 9. En 320 × 200, converties comme les autres (`--eclat 0 --fixes "" --total 160 --entiere 1 --largeur 160 --hauteur 100`).

| Fichier | Taille | Ce qu'on voit | Source |
| --- | --- | --- | --- |
| `jeu-another-world` | 160 × 100 | le héros sur la terrasse, la bête noire au loin, les deux lunes dans le ciel bleu | [OpenRetro, another-world](https://openretro.org/amiga/another-world), image 2 |
| `jeu-lemmings` | 160 × 100 | les colonnes dorées, les lemmings qui descendent en parapluie, la barre d'outils en bas | [OpenRetro, lemmings](https://openretro.org/amiga/lemmings), image 3 |

Une autre capture de Dune existe sans le texte de l'interface, l'écran titre (le mot DUNE au-dessus de la planète), sur [gamesdatabase.org](https://gamesdatabase.org/game/commodore-amiga/dune), mais le nom du site y est écrit en filigrane.

## Les photos

Trouvées par Claude le 20 décembre 2026, à la demande de Mathieu. Chaque photo montre quelqu'un qui a fait le jeu de la capture, à côté (son rôle sur ce jeu, d'après Wikipédia, Atarimania et les interviews citées). Converties comme les captures, en 160 × 128 et 80 couleurs (`--eclat 0 --fixes "" --total 80 --chaudes 40 --largeur 160 --hauteur 128`), recadrées sur le visage (colonne « Cadre »). Les photos de départ sont dans `assets/sources/generique/`.

**Deux sortes de photos.**

- **Les photos libres** (Wikimedia Commons) : leurs licences demandent de nommer l'auteur. Le générique écrit donc, sous la photo et en petit : « Photo : <auteur>, <licence> ». Une photo sous CC BY-SA reste sous CC BY-SA une fois convertie.
- **Les photos publiques sans licence libre** : pour quatre créateurs, aucune photo libre n'existe (cherché sur Commons, Wikidata, Wikipédia en anglais et en français, Flickr). Elles suivent la règle des captures des jeux d'origine (`CLAUDE.md`, « Droits ») : elles restent à leurs auteurs, ne sont pas sous la licence des contenus, ne se vendent pas, et le générique nomme leur source (« Photo : <site> »), faute de photographe connu. Le dépôt et le jeu sont publics : à retirer si leurs auteurs le demandent.

| Fichier | Qui | Son travail sur ce jeu | Auteur de la photo | Licence | Source | Cadre |
| --- | --- | --- | --- | --- | --- | --- |
| `dev-shaun-southern` | Shaun Southern (Angleterre) | **Lotus Turbo Challenge 2**, Magnetic Fields : la programmation, « la route était son domaine » | non nommé (photo d'aujourd'hui, donnée pour l'interview) | aucune, photo publique | [Amiga Germany Fanzine, interview de Shaun Southern et Andrew Morris, 9 octobre 2023](https://amiga-germany-fanzine.de/interview-mit-shaun-southern-und-andrew-morris-die-schoepfer-von-lotus-fuer-den-amiga/) | `--cadre "400,250,640"` |
| `dev-paul-cuisset` | Paul Cuisset (France) | **Les Voyageurs du Temps**, Delphine : son auteur (programme, conception, scénario) | non nommé (sans doute une photo de magazine de l'époque) | aucune, photo publique | [Abandonware France, fiche de Paul Cuisset](https://www.abandonware-france.org/personnalites/paul-cuisset-517/) | `--cadre "0,40,500"` |
| `dev-paul-shirley` | Paul Shirley (Angleterre) | **Spindizzy Worlds** : son auteur (programme, conception) | non nommé (Amstrad Computer User, juillet 1987) | aucune, photo publique | [CPCrulez, fiche de Paul Shirley](https://cpcrulez.fr/auteur-paul_shirley.htm) | `--cadre "100,0,280"` |
| `dev-jun-chikuma` | Jun Chikuma (Japon) | **Dyna Blaster** : la musique de Bomberman (1990), dont Dyna Blaster est le portage | photo donnée par elle à Kotaku | aucune, photo publique (Kotaku la dit en « fair use ») | [Kotaku, Peter Tieryas, 25 décembre 2021](https://kotaku.com/the-unique-artist-behind-bombermans-catchy-beats-1848268051) (la photo seule, découpée du montage) | `--cadre "700,150,500"` |
| `dev-roger-dean` | Roger Dean (Angleterre) | **Shadow of the Beast** : la peinture de la boîte et le logo de Psygnosis | Steve Knight, 2016 | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Roger_Dean_at_Speak_Easy,_O2_Arena.jpg) | `--cadre "950,30,1100"` |
| `dev-mike-dailly` | Mike Dailly (Écosse) | **Lemmings**, DMA Design : il a dessiné les premiers lemmings | Steve Hammond, 2011 | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Mike_Dailly,_2011.jpg) | `--cadre "0,20,371"` |
| `dev-eric-chahi` | Éric Chahi (France) | **Another World** : son auteur (il avait peint les décors des Voyageurs du Temps) | Ceridwen, 2011 | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:%C3%89ric_Chahi.jpg) | `--cadre "100,0,760"` |
| `dev-philippe-ulrich` | Philippe Ulrich (France) | **Dune**, Cryo : la musique, avec Stéphane Picq | Phil Ulrich, d'après Commons (la photo d'une affiche de 1979, qui porte elle-même un petit crédit de photographe, illisible ici) | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Phil_Ul.jpg) | `--cadre "0,0,494"` (le haut, sans le mot de l'affiche) |
| `dev-chris-huelsbeck` | Chris Hülsbeck (Allemagne ; accordé par Mathieu le 20 décembre) | **Turrican 2** : la musique | Tim Bartel, 2011 | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Chris_Huelsbeck_NextLevel_2_2011_K%C3%B6ln_(cropped).jpg) (une version de 960 px) | `--cadre "0,140,960"` |

`--cadre "x,y,l"` : la zone de largeur l, coin haut gauche (x, y), aux proportions de la sortie (`scripts/convertir-image.mjs`).

D'autres photos trouvées, gardées hors du dépôt, si l'on veut changer : Andrew Morris (les graphismes de Lotus, même interview), Martin Walker (la musique de Spindizzy Worlds, [Commodore Format Archive](https://commodoreformatarchive.com/the-martin-walker-interview/) ; la valse des étangs est écrite dans son esprit), David Whittaker (la musique de Shadow of the Beast, dont le jeu joue les instruments, [Remix64](https://remix64.com/composer/david-whittaker)), David Jones (le créateur de Lemmings, [Commons](https://commons.wikimedia.org/wiki/File:David_Jones,_Gamelab_2018_(cropped).jpg), licence à vérifier). Rien trouvé de net pour Martin Edmondson et Paul Howarth (Shadow of the Beast), Barry Leitch (la musique de Lotus 2), Tsukasa Kuwahara (Bomberman), Manfred Trenz (Turrican 2).

## Le mur

Demandé par Mathieu le 20 décembre 2026 : à la fin du générique, les jeux préférés de Pierre ([docs/jeux-preferes.md](../../docs/jeux-preferes.md)) arrivent du fond de l'écran, en vignettes, de plus en plus vite, et se posent en mur.

- **48 vignettes** de 54 × 34 : les 45 jeux de la liste (X-Out et Z-Out en partagent une), puis trois écrans de ce jeu-ci (la route, la plaine, les étangs), qui prend sa place parmi eux. Huit colonnes, six rangées.
- Chaque vignette part minuscule du centre et grossit jusqu'à sa case, avec son ombre, à une profondeur un peu différente de la précédente. Le rythme suit la musique de l'intro, dès la mesure 75 (167,25 s), dans le dernier tour de la boucle : trois vignettes à la noire, six à la croche, puis toutes les autres à la double croche. La dernière se pose juste avant la fin du tour (180 s).
- Ensuite, le mur s'assombrit de moitié sous le mot de la fin. Quand l'air de la musique du mur éclate, la caméra recule : le mur rapetisse d'un cinquième vers le haut, en deux secondes, et laisse le bas de l'écran au défilé.
- **Les cubes** (demandé par Mathieu le 20 décembre 2026) : deux secondes après le recul, chaque vignette devient la face d'un cube. De temps en temps (toutes les 1,5 à 3,5 secondes, sur un temps de la musique du mur), deux cubes tournent d'un quart de tour, ensemble, vers le haut, le bas, la gauche ou la droite, et montrent une autre face : ils échangent leurs jeux, si bien que chaque jeu reste une fois sur le mur. Un tour dure un peu moins d'une seconde ; le cube, aussi profond que sa face, déborde un peu sur ses voisins pendant qu'il tourne, en perspective douce. Ses faces s'assombrissent de biais : c'est un effet de lumière, compté à part dans les 256 couleurs par ligne. Tirés au sort à graine, sans fin (`src/generique/cubes.ts`).
- Les noms des jeux s'écrivent juste avant, dans la liste « Et merci à tous ceux-là » (les jeux déjà crédités par un bloc n'y sont pas repris). Studios et années : de mémoire, à vérifier (`JEUX_DU_MUR`, `src/generique/mur.ts`). Opération Jupiter est « Hostages », d'Infogrames, 1988 (précisé par Mathieu).
- Une seule planche pour toutes : `assets/generique/mur.png`, huit vignettes par rangée, dans l'ordre d'arrivée, et une palette de 200 couleurs (`mur.palette.json`). Une ligne de l'écran croise huit vignettes : elle reste ainsi sous 256 couleurs, avec le nom du studio et la nuit (un test le vérifie).
- La refaire : `node --no-warnings scripts/mur-generique.ts`. Il lit les captures de départ, telles quelles, dans `assets/sources/generique/mur/<clé>.png` (ou `.jpg`), retire les bords noirs, recadre au centre, réduit par la moyenne, sans aviver les couleurs.

Les captures de départ, version Amiga. Lemon Amiga, Hall of Light et MobyGames refusent les robots : elles viennent d'[OpenRetro](https://openretro.org/), qui montre plusieurs captures par jeu. « Image n » : la n-ième capture de la page du jeu ; entre parenthèses, le début de son nom sur OpenRetro (`https://openretro.org/image/<nom>`). La capture a été choisie à l'œil, la plus parlante en petit.

| N° | Clé | Jeu | Source |
| --- | --- | --- | --- |
| 1 | `shadow-of-the-beast` | Shadow of the Beast | [OpenRetro, shadow-of-the-beast](https://openretro.org/amiga/shadow-of-the-beast), image 2 (`760c533b402b`) |
| 2 | `james-pond-2` | James Pond 2 | [OpenRetro, james-pond-2-codename-robocod](https://openretro.org/amiga/james-pond-2-codename-robocod), image 4 (`79e09e682ec8`) |
| 3 | `global-effect` | Global Effect | [gamesdatabase.org](https://gamesdatabase.org/game/commodore-amiga/global-effect), première capture |
| 4 | `spindizzy-worlds` | Spindizzy Worlds | [OpenRetro, spindizzy-worlds](https://openretro.org/amiga/spindizzy-worlds), image 3 (`dbc484d3f471`) |
| 5 | `moktar` | Moktar | [OpenRetro, les-aventures-de-moktar](https://openretro.org/amiga/les-aventures-de-moktar), image 3 (`766a50a74782`) |
| 6 | `turrican-2` | Turrican 2 | [OpenRetro, turrican-ii-the-final-fight](https://openretro.org/amiga/turrican-ii-the-final-fight), image 2 (`b23a88b8df8a`) |
| 7 | `lotus-2` | Lotus Turbo Challenge 2 | [OpenRetro, lotus-turbo-challenge-2](https://openretro.org/amiga/lotus-turbo-challenge-2), image 4 (`419b0f96bffb`) |
| 8 | `great-courts-2` | Great Courts 2 | [OpenRetro, great-courts-2](https://openretro.org/amiga/great-courts-2), image 2 (`7fa8a2c2dfbe`) |
| 9 | `gobliiins` | Gobliiins | [OpenRetro, gobliiins](https://openretro.org/amiga/gobliiins), image 7 (`b6d7f5df2fbe`) |
| 10 | `prince-of-persia` | Prince of Persia | [OpenRetro, prince-of-persia](https://openretro.org/amiga/prince-of-persia), image 4 (`dc8826e69993`) |
| 11 | `lemmings` | Lemmings | [OpenRetro, lemmings](https://openretro.org/amiga/lemmings), image 3 (`4b31ead20bf4`) |
| 12 | `dune` | Dune | [OpenRetro, dune](https://openretro.org/amiga/dune), image 6 (`64e334a259e1`) |
| 13 | `voyageurs-du-temps` | Les Voyageurs du Temps | la capture du bloc 2 (`assets/sources/generique/jeu-voyageurs-du-temps.png`) |
| 14 | `prehistorik` | Prehistorik | [OpenRetro, prehistorik](https://openretro.org/amiga/prehistorik), image 3 (`982aad1cb46e`) |
| 15 | `maupiti-island` | Maupiti Island | [OpenRetro, maupiti-island](https://openretro.org/amiga/maupiti-island), image 3 (`0afa4d9467c6`) |
| 16 | `blues-brothers` | The Blues Brothers | [OpenRetro, the-blues-brothers](https://openretro.org/amiga/the-blues-brothers), image 6 (`fe5f5b0d1dd2`) |
| 17 | `battle-squadron` | Battle Squadron | [OpenRetro, battle-squadron](https://openretro.org/amiga/battle-squadron), image 4 (`bbef281f52d8`) |
| 18 | `syndicate` | Syndicate | [OpenRetro, syndicate](https://openretro.org/amiga/syndicate), image 5 (`fc9370672ba2`) |
| 19 | `super-cars-2` | Super Cars II | [OpenRetro, super-cars-ii](https://openretro.org/amiga/super-cars-ii), image 2 (`cde3ff731e67`) |
| 20 | `dyna-blaster` | Dyna Blaster | [OpenRetro, dyna-blaster](https://openretro.org/amiga/dyna-blaster), image 3 (`a5b7d32891eb`) |
| 21 | `pang` | Pang | [OpenRetro, pang](https://openretro.org/amiga/pang), image 5 (`26dc31df09d3`) |
| 22 | `gods` | Gods | [OpenRetro, gods](https://openretro.org/amiga/gods), image 3 (`1716f862c083`) |
| 23 | `ishar-2` | Ishar 2 | [OpenRetro, ishar-2-messengers-of-doom](https://openretro.org/amiga/ishar-2-messengers-of-doom), image 3 (`ed6769c7b3fa`) |
| 24 | `populous` | Populous | [OpenRetro, populous](https://openretro.org/amiga/populous), image 2 (`173243cd81f9`) |
| 25 | `leander` | Leander | [OpenRetro, leander](https://openretro.org/amiga/leander), image 4 (`68cd803ebb0c`) |
| 26 | `rick-dangerous-2` | Rick Dangerous 2 | [OpenRetro, rick-dangerous-ii](https://openretro.org/amiga/rick-dangerous-ii), image 3 (`85937e529acb`) |
| 27 | `kick-boxing` | Panza Kick Boxing | [OpenRetro, panza-kick-boxing](https://openretro.org/amiga/panza-kick-boxing), image 4 (`a2ab8e8cf3ef`) |
| 28 | `fire-and-ice` | Fire and Ice | [OpenRetro, fire-and-ice](https://openretro.org/amiga/fire-and-ice), image 3 (`caf6ef7f6a6b`) |
| 29 | `xz-out` | X-Out et Z-Out | [OpenRetro, z-out](https://openretro.org/amiga/z-out), image 5 (`341832107cdd`) |
| 30 | `toki` | Toki | [OpenRetro, toki](https://openretro.org/amiga/toki), image 6 (`56a0d1408d07`) |
| 31 | `new-zealand-story` | The New Zealand Story | [OpenRetro, the-new-zealand-story](https://openretro.org/amiga/the-new-zealand-story), image 3 (`1948d8a6407f`) |
| 32 | `defender-of-the-crown` | Defender of the Crown | [OpenRetro, defender-of-the-crown](https://openretro.org/amiga/defender-of-the-crown), image 5 (`ae76a9e6df87`) |
| 33 | `silkworm` | Silkworm | [OpenRetro, silkworm](https://openretro.org/amiga/silkworm), image 2 (`2193f4d88b61`) |
| 34 | `risky-woods` | Risky Woods | [OpenRetro, risky-woods](https://openretro.org/amiga/risky-woods), image 2 (`9175568b2bee`) |
| 35 | `desert-strike` | Desert Strike | [OpenRetro, desert-strike](https://openretro.org/amiga/desert-strike), image 2 (`aa30608e5516`) |
| 36 | `brutal-football` | Brutal Sports Football | [OpenRetro, brutal-football](https://openretro.org/amiga/brutal-football), image 3 (`765baac56b61`) |
| 37 | `agony` | Agony | [OpenRetro, agony](https://openretro.org/amiga/agony), image 4 (`9ff18b10fd9d`) |
| 38 | `pinball-dreams` | Pinball Dreams | [OpenRetro, pinball-dreams](https://openretro.org/amiga/pinball-dreams), image 4 (`327159f8262c`) |
| 39 | `another-world` | Another World | [OpenRetro, another-world](https://openretro.org/amiga/another-world), image 2 (`bed7a0af70d0`) |
| 40 | `hostages` | Opération Jupiter | [OpenRetro, hostages](https://openretro.org/amiga/hostages), image 2 (`509dfb97c8e6`) |
| 41 | `heroquest` | HeroQuest | [OpenRetro, heroquest](https://openretro.org/amiga/heroquest), image 2 (`db57124b2151`) |
| 42 | `north-and-south` | North and South | [OpenRetro, north-and-south](https://openretro.org/amiga/north-and-south), image 3 (`be24ee92908d`) |
| 43 | `sensible-soccer` | Sensible Soccer | [OpenRetro, sensible-soccer](https://openretro.org/amiga/sensible-soccer), image 2 (`c6802506b201`) |
| 44 | `wings-of-fury` | Wings of Fury | [OpenRetro, wings-of-fury](https://openretro.org/amiga/wings-of-fury), image 2 (`628ead5a3abc`) |
| 45 | `vroom` | Vroom | [OpenRetro, vroom](https://openretro.org/amiga/vroom), image 3 (`3511fbc65a51`) |
| 46 | `this-old-dream-route` | ce jeu-ci : la route | capturée dans le jeu |
| 47 | `this-old-dream-plaine` | ce jeu-ci : la plaine | capturée dans le jeu |
| 48 | `this-old-dream-etangs` | ce jeu-ci : les étangs gelés | capturée dans le jeu |

## La musique du générique

Un seul morceau, `music/generique.mod`, composé par code (`src/music/generique.ts`, écrit par `npm run musique`) : la bande, puis le mur, dans le même module. Recomposé le 20 décembre 2026, à la demande de Mathieu : « qu'elle soit entièrement calée, il y a des trous ». La bande montait sur la musique de l'intro, faite pour d'autres images : ses silences voulus (avant la cloche, la montée, le vœu) et minuit, creusé pour des cloches que le générique ne sonnait pas, tombaient n'importe où (jusqu'à −28 dB pendant quatre secondes).

### La bande

« O Tannenbaum » (domaine public), les sons de l'intro (flûte de Pan, harpe, boîte à musique, cordes, chœur, cloche, timbales, cuivres adoucis, la basse profonde de Shadow of the Beast), à 3/4, 80 noires par minute : une mesure dure 2,25 s, la bande monte de 45 pixels. Le plan se fait en mesures, depuis l'image (`src/generique/musique.ts`) :

| Mesures | Temps | À l'écran | Dans la musique |
| --- | --- | --- | --- |
| 1 à 3 | 0 à 6,75 s | la neige, l'en-tête | fa, si bémol, do : les cordes, la harpe en noires, la cloche, le chœur ; la levée de la flûte |
| 4 à 9 | 6,75 s | bloc 1 | l'air à la flûte, la harpe qui monte ; son écho à la boîte à musique |
| 10 à 17 | 20,25 s | bloc 2 | l'air deux fois, la flûte et son écho ; puis la boîte à musique, le chœur dessous |
| 18 à 23 | 38,25 s | bloc 3 | « Du grünst » à la flûte, le chœur en contre-chant |
| 24 à 29 | 51,75 s | bloc 4 | la boîte à musique chante ; une étoile filante dans l'écho |
| 30 à 35 | 65,25 s | bloc 5 | ré mineur, la nuit : la basse profonde, le chœur ; puis sol mineur, ré, les timbales roulent |
| 36 à 43 | 78,75 s | bloc 6 | sol majeur : les cuivres comme un cor, les timbales ; puis la flûte doublée |
| 44 à 49 | 96,75 s | bloc 7 | « Du grünst » à la boîte à musique, la flûte dessous |
| 50 à 57 | 110,25 s | bloc 8 | la flûte, le chœur qui monte ; puis la boîte à musique en écho |
| 58 à 65 | 128,25 s | bloc 9 | « Du grünst » à la flûte ; l'air à la boîte à musique |
| 66 à 78 | 146,25 s | l'équipe, la liste des jeux | l'air en grand : les cuivres, puis la flûte sur les cuivres, puis tout le monde ; une mesure de pont |
| 79 à 84 | 175,5 s | le mur se monte | une note par vignette posée (la harpe, puis la boîte à musique) ; les cuivres montent d'un degré par mesure ; les timbales roulent, puis s'éteignent sous la dernière |
| 85 | 189 s | le mot de la fin s'arrête | le mur entre, sur sol |

- Un bloc compte six mesures (254 pixels au plus) ou huit (344) ; la capture entre en bas de l'écran sur le premier temps, la photo deux temps plus tard. Un test vérifie que chaque bloc tient dans ses mesures, et que chaque vignette se pose sur une note, au pas près.
- Mesurée le 20 décembre 2026 (`npm run ecoute -- music/generique.mod 200 2.25`, une tranche par mesure) : de −14,1 à −20,8 dB, jamais plus bas (l'intro descendait à −28) ; crête 0,81 ; graves 9 à 44 % (le plus dans la plaine), 150 à 500 Hz 22 à 40 %, aigus 4 à 19 %. Le passage au mur à −19,3 dB : une respiration, pas un trou. Pas encore écoutée.

### Le mur

Demandé par Mathieu le 20 décembre 2026 : le thème du jeu en mode épique, puissant, avec une pointe de mélancolie douce, qui boucle sans fin. « Le mur », composé par code (`src/music/mur.ts`), écrit à la suite de la bande dans `music/generique.mod` (il avait d'abord son module à lui, `le-mur.mod`, qui entrait en fondu enchaîné).

- L'air de la route (le thème du jeu, celui de la radio, de la plaine, du vol et de la valse des étangs), en la mineur, 4/4, 120 à la noire : une mesure dure 2 s. Les sons : ceux du vol, la grande musique du jeu (cuivres adoucis, chœur, basse au galop, timbales, taikos, guitare en accords de puissance).
- **L'entrée**, huit secondes, une seule fois : elle prend le sol où la bande se pose (la bande finit sur ré), à mi-voix, sans creux ; le chœur enfle, les timbales montent, un appel de cor, puis un silence.
- **La boucle**, 96 secondes : l'appel (l'air éclate, au ralenti, sur un coup de cymbale : le défilé commence), l'air chanté en bas, comme un cor, puis sa deuxième phrase ; **le souvenir** (l'air en la majeur, à la boîte à musique, sur une harpe et une nappe en quinte, sans batterie : la musique de l'enfance, entendue de loin ; c'est la pointe de mélancolie) ; l'air repris en haut, aux cuivres, avec le chœur et les timbales ; sa deuxième phrase en bas ; et la fin qui suspend sur mi. Puis l'appel revient.
- Le filtre de l'Amiga est allumé (un son rond, un peu feutré), sauf dans le souvenir, où la boîte à musique sonne clair.
- Mesurée le 20 décembre 2026 (seule, avant d'entrer dans `generique.mod`) : l'entrée à −16,8 dB ; la boucle de −15,5 à −16,4 dB, graves 15 à 26 %, corps 24 à 36 %, aigus 9 à 15 % ; le souvenir plus doux, exprès (−18,7 et −20,1 dB) ; crête 0,90 au plus. Pas encore écoutée.
- Le minutage commun à la musique et à l'image : `src/generique/musique.ts`. L'image se recale sur l'horloge du morceau, d'un bout à l'autre ; au bout de la boucle, le module reprend sur l'appel (`REPRISE_DU_GENERIQUE`), pas sur l'entrée.

**À faire écouter** (le MP3 : `npm run ecoute -- music/generique.mod 300`, puis `ecoute/generique.mp3` ; le mur commence à 189 s, sa boucle à 197 s : ôter 189 s aux minutages du prompt du mur, ou les lire à partir de là). D'abord la bande, avec ce prompt :

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (David Whittaker, Tim Wright, Chris Hülsbeck). Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod). J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR
La musique du générique de fin d'un jeu offert à un frère, hommage aux jeux Amiga de l'enfance. Les noms montent à l'écran, bloc par bloc, chacun avec une capture d'un jeu de l'époque et la photo de son créateur. La musique doit être calée sur l'image, sans aucun trou, chaude, comme une seule chanson de Noël qui passe d'un instrument à l'autre. Elle se termine à 189 s, quand le mot de la fin s'arrête, et la musique suivante (épique, en la mineur) entre aussitôt, écrite à la suite.

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; « O Tannenbaum » (domaine public), 3/4, 80 noires par minute ; une mesure 2,25 s.
CE QUE FAIT CHAQUE VOIE : 1. (gauche) les cordes, un accord par mesure ; 2. (droite) la harpe, ou la basse profonde dans la partie en ré mineur, ou les notes du mur ; 3. (droite) l'écho, le chœur, la cloche, les timbales, les cuivres ; 4. (gauche) le chant : flûte de Pan, boîte à musique ou cuivres.
PLAN ET MINUTAGES : 0 à 6,75 s l'ouverture (fa, si bémol, do ; la cloche ; la levée de la flûte) ; 6,75 s l'air à la flûte, puis son écho à la boîte à musique ; 20,25 s l'air deux fois ; 38,25 s « Du grünst » avec le chœur ; 51,75 s la boîte à musique chante ; 65,25 s ré mineur, la nuit, la basse profonde ; 74,25 s sol mineur, ré, les timbales ; 78,75 s sol majeur, les cuivres et les timbales ; 96,75 s la boîte à musique, la flûte dessous ; 110,25 s la flûte et le chœur ; 128,25 s « Du grünst » puis l'air à la boîte à musique ; 146,25 s l'air en grand, les cuivres, puis tout le monde ; 175,5 s le mur de vignettes se monte : une note par vignette, de plus en plus vite, les cuivres montent, les timbales roulent ; 189 s la musique suivante entre, sur sol.
MESURES : par mesure, de −14,1 à −20,8 dB, crête 0,81 ; sous 150 Hz 9 à 44 %, 150 à 500 Hz 22 à 40 %, au-dessus de 2 kHz 4 à 19 %. Référence Shadow of the Beast : 10 à 27 %, 32 à 47 %, 5 à 12 % au-dessus de 2 kHz.
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; « incertain » pour les très hauts aigus et les clics.

CE QUE JE VEUX SAVOIR
1. Y a-t-il un trou, un creux, un moment où la musique semble s'arrêter ou hésiter ? Avec minutage.
2. Les passages d'un bloc au suivant (aux minutages ci-dessus) : s'entendent-ils, sans casser la chanson ?
3. Le passage en ré mineur (65 s), puis en sol majeur (79 s) : naturel ou brusque ?
4. Le mur (175,5 à 189 s) : les notes qui s'accélèrent montent-elles vers quelque chose ? Le passage à la musique suivante, à 189 s, est-il franc et beau, ou faut-il le reprendre ?
5. Fausses notes, frottements, flûte ou cuivres criards, avec minutage.
6. Les trois corrections les plus utiles, par ordre d'importance.
```

Puis le mur, avec ce prompt :

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (Chris Hülsbeck, David Whittaker, Martin Walker). Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod). J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR
La musique de la fin du générique d'un jeu offert à un frère, hommage aux jeux Amiga de l'enfance. À l'écran : un mur de vignettes des jeux de l'époque, et des personnages du jeu qui passent dessous. Le thème du jeu en mode épique, puissant, avec une pointe de mélancolie douce et nostalgique. Elle boucle sans fin : le joueur peut la laisser tourner.

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; 4/4, 120 noires par minute ; une mesure 2 s.
CE QUE FAIT CHAQUE VOIE : 1. (gauche) la basse, au galop ou profonde ; 2. (droite) batterie, timbales, taikos, ou la harpe dans le souvenir ; 3. (droite) le chant, aux cuivres, ou la boîte à musique dans le souvenir ; 4. (gauche) guitare en accords de puissance, ou chœur, ou nappe en quinte.
HARMONIE : la mineur. L'entrée : sol, sol, fa, mi. L'air : la m, fa, do, sol, la m, fa, sol, mi ; puis fa, sol, mi m, la m, fa, sol, la m, mi. Le souvenir : le même air en la majeur.
PLAN ET MINUTAGES : 0 à 8 s l'entrée (une seule fois, elle sort d'un accord de sol majeur) ; 8 à 16 s l'appel ; 16 à 32 s l'air, chanté en bas, comme un cor ; 32 à 48 s sa deuxième phrase ; 48 à 64 s le souvenir (boîte à musique, harpe, nappe, sans batterie) ; 64 à 80 s l'air en haut, aux cuivres ; 80 à 96 s la deuxième phrase en bas ; 96 à 104 s la fin, qui suspend sur mi ; puis retour à 8 s.
MESURES : la boucle de −15,5 à −16,4 dB, crête 0,90 ; sous 150 Hz 15 à 26 %, 150 à 500 Hz 24 à 36 %, au-dessus de 2 kHz 9 à 15 % ; le souvenir à −19 et −20 dB. Référence Shadow of the Beast : 10 à 27 %, 32 à 47 %, 5 à 12 % au-dessus de 2 kHz.
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; « incertain » pour les très hauts aigus et les clics.

CE QUE JE VEUX SAVOIR
1. Est-ce épique et puissant ? Où ça manque de souffle, avec minutage.
2. La mélancolie douce : le souvenir (48 à 64 s) la porte-t-il ? Le passage vers lui et le retour sont-ils naturels ?
3. Est-ce que ça sonne Amiga de 1990 ? Qu'est-ce qui trahit le « fait par ordinateur » ?
4. La boucle : le retour de 104 s à 8 s s'entend-il comme une couture ? Peut-on la laisser tourner dix minutes sans lassitude ?
5. Fausses notes, frottements, cuivres criards ou chœur sifflant, avec minutage.
6. Les trois corrections les plus utiles, par ordre d'importance.
```

## Le défilé

Demandé par Mathieu le 20 décembre 2026 : sous le mur, des personnages, des véhicules et des vaisseaux du jeu passent de droite à gauche, au hasard, sans fin. Puis, en voyant le chat (son idée) : d'autres apparaissent et s'effacent sur place, en fondu.

- Ils marchent sur une bande de neige, au bas de l'écran, que la caméra découvre en reculant.
- **Ceux qui passent** : l'enfant qui patine, suivi de Peter (toujours les premiers) ; le porteur du sapin ; le dinosaure, qui porte l'enfant endormi ; la navette du vol ; la montgolfière ; la roulotte tirée par le cheval de bois ; les bonbons du vol.
- **Ceux qui apparaissent en fondu** (une seconde pour venir, une pour partir) : le chat en peluche, qui cligne des yeux ; le chien qui dort ; le bonhomme de neige ; le dinosaure qui bâille ; les trois habitants de la ville ; le manège.
- Rien qui fasse peur : ni ombre, ni corbeau, ni chien qui grogne.
- Le hasard est à graine, tiré une fois. Chacun passe une fois par tour, dans un ordre mélangé ; deux du même genre (les deux dinosaures) ne se suivent pas de près.
- Les images sont celles du jeu, déjà chargées (`IMAGES_DU_DEFILE`, `src/generique/defile.ts`) : rien de nouveau à dessiner.

## Les lettres

Demandé par Mathieu le 20 décembre 2026 : les lettres du générique dans le style des intros des groupes de crackers de l'Amiga, les plus célèbres, mais **plus lisibles**.

- Ce qu'on garde de ces intros : de grosses lettres en relief, chromées ou en dégradé (le copper qui change la teinte ligne à ligne), un reflet qui passe, parfois une ombre portée franche.
- Ce qu'on retire pour lire : pas de lettres qui ondulent ni qui rebondissent pendant qu'on lit, pas de formes tordues, un bon écart entre les lettres, un contraste net sur le noir.
- Deux tailles (`src/generique/lettres.ts`) :
  - **les grandes**, pour les noms et le nom du studio : la police du jeu agrandie deux fois (12 × 24), ses diagonales adoucies d'après Scale2x (un coin vide entre deux pixels pleins se remplit ; un coin plein ne se creuse jamais, sinon le D devient un O). Trois couches : une ombre franche, un contour sombre, puis le corps en dégradé, une teinte par ligne. Un reflet blanc passe en biais toutes les cinq secondes ;
  - **les petites**, pour les rôles, les précisions, les titres et les crédits : la police du jeu (`src/gfx/glyphs.ts`, 5 × 7), avec une ombre d'un pixel.
- Quatre dégradés comparés à l'œil (`node --no-warnings scripts/brouillons-generique.ts`, qui écrit `essais/brouillons-generique.png`) : le chrome, l'or, le givre, l'aube. Choisi : **le chrome**, le plus proche des intros (le ciel bleu au-dessus d'une ligne d'horizon, puis l'or). Les autres restent dans `CHROMES`, pour essayer.

La liste des jeux préférés de Pierre, rangée avec studios et années : [docs/jeux-preferes.md](../../docs/jeux-preferes.md). Les jeux dont on a parlé avant, à compléter (studios et années à vérifier) : Shadow of the Beast (Reflections / Psygnosis, 1989), Shadow of the Beast II (1990), Lotus Esprit Turbo Challenge (Magnetic Fields / Gremlin, 1990), Lotus Turbo Challenge 2 (1991), Lotus III (1992), Spindizzy Worlds (Activision, 1990), Dune (Cryo / Virgin, 1992), Dune II (Westwood / Virgin, 1993), Dynablaster (Hudson Soft / Ubi Soft, 1991), Turrican 2 (Factor 5 / Rainbow Arts, 1991), Les Voyageurs du Temps (Delphine Software, 1989), Monkey Island (Lucasfilm Games, 1990), Monkey Island 2 (LucasArts, 1991).
