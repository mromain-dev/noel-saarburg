# Le générique : les jeux de l'époque, et ceux qui les ont faits

Décidé par Mathieu le 20 décembre 2026. Voir `CLAUDE.md`, « Droits ».

**Ces images ne sont pas à nous.** Les captures et les photos restent à leurs auteurs. Elles ne sont pas sous la licence des contenus (CC BY-NC-SA 4.0) et ne se vendent pas. Chaque jeu est crédité à l'écran.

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
- À la fin, l'équipe du jeu (`EQUIPE`, à écrire par Mathieu), puis le nom du studio, seul, qui s'arrête au milieu de l'écran. Puis le noir, et l'écran titre.
- La musique : celle de l'intro, « O Tannenbaum » (`music/sapin-de-saarburg.mod`), jouée depuis le début. Elle mène : la bande monte pendant 97 secondes (31 pixels par seconde, environ dix secondes par jeu) ; le nom du studio s'arrête sur l'accord du calme (mesure 45, 99 s) ; l'image s'éteint pendant qu'il sonne ; à 108 s, la musique entre dans la boucle de l'écran titre, et le jeu y revient. La boucle se ferme.
- Un appui, après trois secondes, éteint l'image et la musique en une seconde, puis l'écran titre.
- Une image manquante : un cadre vide à sa place. Le générique défile quand même.

Dans le jeu : la halte « fin » du fil joue le générique (`src/scenes/fil.ts`), en attendant la fin entière dont il sera le dernier plan (PLAN_NOEL.md, N6). Seul : l'adresse terminée par `#generique` (ou `#fin`). Le code : `src/generique/` (sans Phaser, testé : `credits.ts` les lignes, `lettres.ts` les deux tailles de lettres, `mise.ts` la mise en page, `generique.ts` le temps, `rendu.ts` l'image), et l'écran `src/scenes/GeneriqueScene.ts`.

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

**Proposées par Claude et validées par Mathieu le 20 décembre 2026.** Les blocs suivent l'ordre du jeu : chaque capture vient du jeu qui a inspiré l'épreuve (voir [docs/mondes.md](../../docs/mondes.md)). Chaque photo va avec le bloc où son développeur a le plus de sens. Deux blocs de plus portent les deux photos restantes.

| Ordre | Capture | Titre | Studio | Année | L'épreuve | Photo |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `jeu-lotus-elan` | Lotus Turbo Challenge 2 | Magnetic Fields / Gremlin | 1991 | la route | `dev-david-braben` |
| 2 | `jeu-voyageurs-du-temps` | Les Voyageurs du Temps | Delphine Software | 1989 | le relais | `dev-eric-chahi` (il en a peint les décors) |
| 3 | `jeu-dune` | Dune | Cryo / Virgin Games | 1992 | le chalet | `dev-philippe-ulrich` (Cryo) |
| 4 | `jeu-spindizzy-worlds` | Spindizzy Worlds | Activision | 1990 | les étangs gelés | `dev-peter-molyneux` |
| 5 | `jeu-shadow-of-the-beast` | Shadow of the Beast | Reflections / Psygnosis | 1989 | la plaine | `dev-frederick-raynal` |
| 6 | `jeu-turrican-2` | Turrican 2 | Factor 5 / Rainbow Arts | 1991 | l'évasion | `dev-chris-huelsbeck` (il en a fait la musique) |
| 7 | `jeu-dyna-blaster` | Dyna Blaster | Hudson Soft / Ubi Soft | 1991 | le parc | `dev-jon-hare` |
| 8 | `jeu-pick-n-pile` | Pick 'n Pile | Ubi Soft | 1990 | | `dev-michel-ancel` (son écran titre dit : « Written by Nicolas Choukroun and Michel Ancel, © Ubi Soft 1990 ») |
| 9 | `jeu-llamatron` | Llamatron | Llamasoft | 1991 | | `dev-jeff-minter` (il l'a écrit) |

### Les rôles

Chaque rôle : le rôle en petites lettres d'or, une précision en bleu pâle dessous quand il y en a une, puis le nom en grandes lettres chromées (le style des intros, voir « Les lettres »). D'abord prévu à l'envers (le rôle en grand) : la colonne du milieu n'a que 120 pixels, et un rôle comme « ALLUMEUR DE LAMPES DANS LES MAISONS SOMBRES » n'y tenait pas en grand ; les noms, courts, y tiennent. Trois rôles par bloc, quatre au plus : un bloc de quatre rôles s'allonge un peu. Le développeur en photo a toujours son rôle, le premier du bloc ; les autres sont tenus par des personnages connus.

Trois idées de Mathieu sont reprises au bloc 3 et au bloc 8 : le bâtiment B, la photocopieuse et le stagiaire, les repas de Bruno Bonnel. Son « metteur en scène de l'espace quantique » devient le régisseur de l'espace-temps, au bloc 2.

| Bloc | Rôle (petites lettres d'or) | Précision (petites lettres bleues) | Nom (grandes lettres) |
| --- | --- | --- | --- |
| 1 | CARTOGRAPHE EN CHEF | huit galaxies et une départementale | David Braben |
| 1 | CONSEILLER EN CONDUITE DE NUIT | il parle, mais il ne klaxonne pas | KITT |
| 1 | RESPONSABLE DU RECUL DES ANNÉES | 88 miles à l'heure, pas plus | Doc Brown |
| 2 | PEINTRE DES CIELS AU-DESSUS DES TOURS | | Éric Chahi |
| 2 | RÉGISSEUR DE L'ESPACE-TEMPS | décors de 1986 fournis | le Docteur |
| 2 | STANDARDISTE, LIGNE « MAISON » | | E.T. |
| 2 | ARCHÉOLOGUE DES DISQUETTES | | Indiana Jones |
| 3 | COMPOSITEUR DU VENT DANS LES CONGÈRES | | Philippe Ulrich |
| 3 | RAMONEUR DE LA CHEMINÉE | passage le 24 au soir | le Père Noël |
| 3 | PRÉPARATEUR DES REPAS DE BRUNO BONNEL | sangliers compris | Obélix |
| 4 | TERRASSIER DIVIN | collines et étangs sur commande | Peter Molyneux |
| 4 | POLISSEUR DE GLACE | | Snoopy |
| 4 | COMPTEUR D'ÉTOILES | treize, on a recompté | le Petit Prince |
| 5 | ALLUMEUR DE LAMPES DANS LES MAISONS SOMBRES | | Frédérick Raynal |
| 5 | CONSEILLER TECHNIQUE DU DINOSAURE | | Casimir |
| 5 | RESPONSABLE DES BERCEUSES | un morceau de sucre aide | Mary Poppins |
| 6 | CHEF D'ORCHESTRE À QUATRE VOIES | | Chris Hülsbeck |
| 6 | PILOTE D'ESSAI DE LA NAVETTE | loopings compris | Han Solo |
| 6 | COPILOTE | poils sur les sièges | Chewbacca |
| 6 | PÂTISSIER-ARTIFICIER | bonbons qui éclatent | Willy Wonka |
| 7 | ARBITRE DES BATAILLES DE BOULES DE NEIGE | | Jon Hare |
| 7 | LOGISTIQUE AU SOL | il ne prend pas l'avion | Barracuda |
| 7 | RÉGISSEUR DU PONT DE SAARBURG | tout le monde passe | Gandalf |
| 8 | LANCEUR DE POINGS À DISTANCE | boules de neige seulement | Michel Ancel |
| 8 | GRAPHISTE STAGIAIRE, DÉPARTEMENT MARKETING | | Gaston Lagaffe |
| 8 | RÉPARATEUR DE LA PHOTOCOPIEUSE | avec un trombone | MacGyver |
| 8 | DIRECTEUR DES OPÉRATIONS DU BÂTIMENT B | le bâtiment A est en travaux depuis 1986 | Inspecteur Gadget |
| 9 | ÉLEVEUR DE LAMAS DES NEIGES | | Jeff Minter |
| 9 | SURVEILLANCE DE L'HUMIDITÉ APRÈS MINUIT | rien à signaler | Gizmo |
| 9 | CONTRÔLE QUALITÉ | encore une dernière chose | Columbo |
| 9 | GOUROU DE LA MÉDITATION | sans numéro d'erreur | Maître Yoda |

Les clins d'œil, pour qui relit : Braben a écrit un jeu de huit galaxies ; Chahi a peint les décors des Voyageurs du Temps ; Ulrich était musicien avant Cryo ; Molyneux a inventé le dieu qui lève les collines ; Raynal a fait peur dans une maison sombre, ici il l'éclaire ; Hülsbeck écrivait pour les quatre voies de l'Amiga ; Hare a fait un jeu de football ; le héros d'Ancel lance ses poings ; Minter élève des lamas depuis toujours. Côté jeu : la route qui remonte vers 1986, la cloche de minuit, le dinosaure de la plaine, les bonbons et les loopings du vol, les treize étoiles des étangs, les boules de neige du parc, l'écran « Guru Meditation ».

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

Une autre capture de Dune existe sans le texte de l'interface, l'écran titre (le mot DUNE au-dessus de la planète), sur [gamesdatabase.org](https://gamesdatabase.org/game/commodore-amiga/dune), mais le nom du site y est écrit en filigrane.

## Les photos

Trouvées par Claude le 20 décembre 2026, à la demande de Mathieu : des développeurs anglais et français de l'époque, en photo libre sur Wikimedia Commons. Converties comme les captures, en 160 × 128 et 80 couleurs (`--eclat 0 --fixes "" --total 80 --chaudes 40 --largeur 160 --hauteur 128`), recadrées au centre ou sur le visage (colonne « Cadre »).

**Leurs licences demandent de nommer l'auteur de la photo.** Le générique écrit donc, sous chaque photo et en petit : « Photo : <auteur>, <licence> ». Une photo sous CC BY-SA reste sous CC BY-SA une fois convertie, comme le reste des contenus.

Rapatriées (les six dernières, téléchargées par Mathieu depuis Commons) :

| Fichier | Qui | Ce qu'il a fait | Auteur de la photo | Licence | Source | Cadre |
| --- | --- | --- | --- | --- | --- | --- |
| `dev-michel-ancel` | Michel Ancel (France) | Rayman | Gia To, 2007 | CC BY-SA 4.0 (au choix de 1.0 à 4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Michel_Ancel.jpg) | au centre |
| `dev-jon-hare` | Jon Hare (Angleterre) | Sensible Software : Sensible Soccer, Cannon Fodder | Jonathing, 2008 | domaine public | [Commons](https://commons.wikimedia.org/wiki/File:Jon_Hare.jpg) (la source est petite, 184 × 184 : un peu floue) | au centre |
| `dev-jeff-minter` | Jeff Minter (Angleterre) | Llamasoft | Vincent Diamante, 2007 | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Jeff_Minter_-_GDC_2007.jpg) | au centre |
| `dev-eric-chahi` | Éric Chahi (France) | les décors des **Voyageurs du Temps**, Another World | Ceridwen, 2011 | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:%C3%89ric_Chahi.jpg) | `--cadre "100,0,760"` |
| `dev-philippe-ulrich` | Philippe Ulrich (France) | Cryo : **Dune** | Phil Ulrich, d'après Commons (la photo d'une affiche de 1979, qui porte elle-même un petit crédit de photographe, illisible ici) | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Phil_Ul.jpg) | `--cadre "0,0,494"` (le haut, sans le mot de l'affiche) |
| `dev-frederick-raynal` | Frédérick Raynal (France) | Alone in the Dark | Jean-Nicolas Gilles, MO5.com, 2007 | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Fr%C3%A9d%C3%A9rick_Raynal.jpg) | `--cadre "60,40,600"` |
| `dev-david-braben` | David Braben (Angleterre) | Elite, Frontier | Official GDC, 2015 | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:David_Braben_GDCA_2015_(cropped).jpg) | `--cadre "0,20,553"` |
| `dev-peter-molyneux` | Peter Molyneux (Angleterre) | Bullfrog : Populous | Official GDC, 2010 | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Peter_Molyneux_-_Game_Developers_Conference_2010_(1).jpg) (une version de 1920 px) | `--cadre "220,30,560"` (sur son visage seul) |
| `dev-chris-huelsbeck` | Chris Hülsbeck (Allemagne ; accordé par Mathieu le 20 décembre) | la musique de **Turrican 2** | Tim Bartel, 2011 | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Chris_Huelsbeck_NextLevel_2_2011_K%C3%B6ln_(cropped).jpg) (une version de 960 px) | `--cadre "0,140,960"` |

`--cadre "x,y,l"` : la zone de largeur l, coin haut gauche (x, y), aux proportions de la sortie (`scripts/convertir-image.mjs`).

Pas de photo libre trouvée pour les autres auteurs des six jeux : Martin Edmondson et David Whittaker (Shadow of the Beast), Shaun Southern et Andrew Morris (Lotus), Paul Shirley (Spindizzy Worlds), Paul Cuisset (Les Voyageurs du Temps), Manfred Trenz (Turrican 2).

## Les lettres

Demandé par Mathieu le 20 décembre 2026 : les lettres du générique dans le style des intros des groupes de crackers de l'Amiga, les plus célèbres, mais **plus lisibles**.

- Ce qu'on garde de ces intros : de grosses lettres en relief, chromées ou en dégradé (le copper qui change la teinte ligne à ligne), un reflet qui passe, parfois une ombre portée franche.
- Ce qu'on retire pour lire : pas de lettres qui ondulent ni qui rebondissent pendant qu'on lit, pas de formes tordues, un bon écart entre les lettres, un contraste net sur le noir.
- Deux tailles (`src/generique/lettres.ts`) :
  - **les grandes**, pour les noms et le nom du studio : la police du jeu agrandie deux fois (12 × 24), ses diagonales adoucies d'après Scale2x (un coin vide entre deux pixels pleins se remplit ; un coin plein ne se creuse jamais, sinon le D devient un O). Trois couches : une ombre franche, un contour sombre, puis le corps en dégradé, une teinte par ligne. Un reflet blanc passe en biais toutes les cinq secondes ;
  - **les petites**, pour les rôles, les précisions, les titres et les crédits : la police du jeu (`src/gfx/glyphs.ts`, 5 × 7), avec une ombre d'un pixel.
- Quatre dégradés comparés à l'œil (`node --no-warnings scripts/brouillons-generique.ts`, qui écrit `essais/brouillons-generique.png`) : le chrome, l'or, le givre, l'aube. Choisi : **le chrome**, le plus proche des intros (le ciel bleu au-dessus d'une ligne d'horizon, puis l'or). Les autres restent dans `CHROMES`, pour essayer.

La liste des jeux préférés de Pierre, rangée avec studios et années : [docs/jeux-preferes.md](../../docs/jeux-preferes.md). Les jeux dont on a parlé avant, à compléter (studios et années à vérifier) : Shadow of the Beast (Reflections / Psygnosis, 1989), Shadow of the Beast II (1990), Lotus Esprit Turbo Challenge (Magnetic Fields / Gremlin, 1990), Lotus Turbo Challenge 2 (1991), Lotus III (1992), Spindizzy Worlds (Activision, 1990), Dune (Cryo / Virgin, 1992), Dune II (Westwood / Virgin, 1993), Dynablaster (Hudson Soft / Ubi Soft, 1991), Turrican 2 (Factor 5 / Rainbow Arts, 1991), Les Voyageurs du Temps (Delphine Software, 1989), Monkey Island (Lucasfilm Games, 1990), Monkey Island 2 (LucasArts, 1991).
