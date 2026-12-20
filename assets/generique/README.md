# Le générique : les jeux de l'époque, et ceux qui les ont faits

Décidé par Mathieu le 20 décembre 2026. Voir `CLAUDE.md`, « Droits ».

**Ces images ne sont pas à nous.** Les captures et les photos restent à leurs auteurs. Elles ne sont pas sous la licence des contenus (CC BY-NC-SA 4.0) et ne se vendent pas. Chaque jeu est crédité à l'écran.

## Ce qu'on voit

Le générique défile lentement de bas en haut, sur trois colonnes invisibles :

```
 ┌──────────────── 456 ────────────────┐
 │ ┌────────┐                          │
 │ │capture │   PILOTE DE NAVETTE      │
 │ │ du jeu │      Prénom Nom    ┌────┐│  ← la photo commence
 │ │160×128 │                    │photo││    30 lignes plus bas
 │ └────────┘   GARDIEN DES      │dév.││
 │ Titre, 1989  FLOCONS          │    ││
 │                 Prénom Nom    └────┘│
 │                                     │
```

- **À gauche** : la capture d'un jeu, réduite de moitié (160 × 128 ; la réduction par deux garde les pixels nets). Dessous, en lettres pâles : le titre, le studio, l'année.
- **Au centre** : des rôles imaginaires, comme un vrai générique (« PILOTE DE NAVETTE », « GARDIEN DU CHAT EN PELUCHE »…), chacun suivi d'un nom. Décidé par Mathieu le 20 décembre : les noms sont ceux des vrais développeurs en photo, mêlés à des personnages imaginaires connus de la pop culture (par exemple « PILOTE DE NAVETTE : Han Solo », « GARDIEN DES FLOCONS : » le nom du développeur en photo). Les photos sont de vraies personnes, avec l'accord de Mathieu, en sachant que le dépôt est public.
- **À droite** : la photo d'un développeur, au même gabarit. Elle commence **30 lignes plus bas** que la capture : les deux montent l'une après l'autre.
- Un bloc (une capture, ses rôles, une photo) toutes les 180 lignes environ. Le défilement : un demi-pixel par pas, 25 pixels par seconde, soit environ sept secondes par jeu.
- À la fin, l'équipe du jeu, puis le noir.
- La musique : celle de l'intro, « O Tannenbaum » (`music/sapin-de-saarburg.mod`). Elle revient à la fin, comme une boucle qui se ferme.
- Une image manquante : un cadre vide à sa place. Le générique défile quand même.

## Où mettre les images

- Les fichiers de départ, tels quels, dans `assets/sources/generique/` :
  - les captures : `jeu-<nom>.png` (par exemple `jeu-turrican-2.png`), de préférence en 320 × 256 ou 320 × 200 ;
  - les photos : `dev-<nom>.jpg` (par exemple `dev-prenom-nom.jpg`), cadrées sur le visage, carrées si possible.
- La conversion, sans aviver les couleurs (elles doivent rester celles du souvenir) : `npm run images -- assets/sources/generique/<fichier> assets/generique/<nom> --eclat 0`.

## Les lignes du générique

Une ligne par bloc, dans l'ordre où ils passeront. La session N6 en fera `credits.json`.

**Proposition de Claude, le 20 décembre 2026, à valider par Mathieu.** Les blocs suivent l'ordre du jeu : chaque capture vient du jeu qui a inspiré l'épreuve (voir [docs/mondes.md](../../docs/mondes.md)). Chaque photo va avec le bloc où son développeur a le plus de sens. Deux blocs de plus portent les deux photos restantes.

| Ordre | Capture | Titre | Studio | Année | L'épreuve | Photo |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `jeu-lotus-elan` | Lotus Turbo Challenge 2 | Magnetic Fields / Gremlin | 1991 | la route | `dev-david-braben` |
| 2 | `jeu-voyageurs-du-temps` | Les Voyageurs du Temps | Delphine Software | 1989 | le relais | `dev-eric-chahi` (il en a peint les décors) |
| 3 | `jeu-dune` (**à trouver**) | Dune | Cryo / Virgin Games | 1992 | le chalet | `dev-philippe-ulrich` (Cryo) |
| 4 | `jeu-spindizzy-worlds` | Spindizzy Worlds | Activision | 1990 | les étangs gelés | `dev-peter-molyneux` |
| 5 | `jeu-shadow-of-the-beast` | Shadow of the Beast | Reflections / Psygnosis | 1989 | la plaine | `dev-frederick-raynal` |
| 6 | `jeu-turrican-2` | Turrican 2 | Factor 5 / Rainbow Arts | 1991 | l'évasion | `dev-chris-huelsbeck` (il en a fait la musique) |
| 7 | `jeu-dyna-blaster` | Dyna Blaster | Hudson Soft / Ubi Soft | 1991 | le parc | `dev-jon-hare` |
| 8 | `jeu-pick-n-pile` (**à trouver**) | Pick 'n Pile | Ubi Soft | 1990 (à vérifier) | | `dev-michel-ancel` (graphiste du jeu, à vérifier) |
| 9 | `jeu-llamatron` (**à trouver**) | Llamatron | Llamasoft | 1991 | | `dev-jeff-minter` (il l'a écrit) |

### Les rôles

Chaque rôle : le titre en grosses lettres (le style des intros, voir « Les lettres »), une précision en petit dessous quand il y en a une, puis le nom. Trois rôles par bloc, quatre au plus : un bloc de quatre rôles s'allonge un peu. Le développeur en photo a toujours son rôle, le premier du bloc ; les autres sont tenus par des personnages connus.

Trois idées de Mathieu sont reprises au bloc 3 et au bloc 8 : le bâtiment B, la photocopieuse et le stagiaire, les repas de Bruno Bonnel. Son « metteur en scène de l'espace quantique » devient le régisseur de l'espace-temps, au bloc 2.

| Bloc | Rôle (grosses lettres) | Précision (petites lettres) | Nom |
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

Six captures envoyées par Mathieu le 20 décembre 2026, rangées telles quelles dans `assets/sources/generique/`, converties sans aviver (`--eclat 0`) et sans le blanc de la neige (`--fixes ""`). Chacune garde ses proportions : le générique la réduit de moitié et la centre dans son cadre de 160 × 128.

| Fichier | Taille | Ce qu'on voit | Conversion |
| --- | --- | --- | --- |
| `jeu-shadow-of-the-beast` | 320 × 223 | la plaine, le héros face à la bête, la lune dans les nuages | `--entiere 1 --hauteur 223` (une photo d'écran en 405 × 282) |
| `jeu-lotus-elan` | 320 × 200 | la Lotus jaune de Lotus Turbo Challenge 2 vue de face, sur fond noir (confirmé par Mathieu) | `--entiere 1 --hauteur 200`, la barre de défilement du téléphone effacée (`--effacer`, `--recopier`) |
| `jeu-spindizzy-worlds` | 320 × 256 | le tutoriel, les dalles et les colonnes dorées | telle quelle |
| `jeu-dyna-blaster` | 320 × 256 | l'écran titre, le château et ses bombes | telle quelle |
| `jeu-turrican-2` | 304 × 227 | le héros sur les rochers orange, sous l'arche | `--entiere 1 --largeur 304 --hauteur 227` (la capture était doublée) |
| `jeu-voyageurs-du-temps` | 320 × 200 | le laveur de vitres en haut de la tour, la ville au soleil couchant | `--entiere 1 --hauteur 200` |

## Les photos

Trouvées par Claude le 20 décembre 2026, à la demande de Mathieu : des développeurs anglais et français de l'époque, en photo libre sur Wikimedia Commons. Converties comme les captures (`--eclat 0 --fixes ""`), recadrées en 320 × 256 (au centre, ou sur le visage, colonne « Cadre »).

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
- Deux tailles : les rôles imaginaires en grosses lettres de ce style ; les noms, et le titre sous chaque capture, plus petits et sobres (la police du jeu, `src/gfx/glyphs.ts`, 5 × 7, suffit pour eux).
- À comparer à l'œil avant de choisir : plusieurs brouillons de la grosse police, à la taille du jeu (voir [docs/effets.md](../../docs/effets.md)).

Les jeux dont on a parlé, à compléter (studios et années à vérifier) : Shadow of the Beast (Reflections / Psygnosis, 1989), Shadow of the Beast II (1990), Lotus Esprit Turbo Challenge (Magnetic Fields / Gremlin, 1990), Lotus Turbo Challenge 2 (1991), Lotus III (1992), Spindizzy Worlds (Activision, 1990), Dune (Cryo / Virgin, 1992), Dune II (Westwood / Virgin, 1993), Dynablaster (Hudson Soft / Ubi Soft, 1991), Turrican 2 (Factor 5 / Rainbow Arts, 1991), Les Voyageurs du Temps (Delphine Software, 1989), Monkey Island (Lucasfilm Games, 1990), Monkey Island 2 (LucasArts, 1991).
