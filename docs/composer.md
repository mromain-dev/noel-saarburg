# Composer pour les jeux du studio

Ce qu'on a appris en composant le thème du studio, « Infinite Mega Stars », les 28 et 29 novembre 2026.
À lire avant d'écrire ou de retoucher une musique. Une session qui apprend quelque chose de nouveau l'ajoute ici.
Le détail du thème du studio : [titre.md](titre.md). Les sons et leurs droits : [music/README.md](../music/README.md).

## La règle d'or : mesurer, puis faire écouter

Claude n'entend pas la musique. Il la mesure. Gemini l'écoute.

1. Composer par code (`src/music/`, `SongBuilder`), puis `npm run musique`.
2. `npm run ecoute -- music/x.mod` : rend le module comme le jeu le joue, affiche les mesures par tranche, écrit `ecoute/x.mp3`.
   Pour une musique qui joue sous des bruitages (l'intro et ses cloches) : `--intro` les ajoute, avec la musique qui baisse sous eux, comme dans le jeu (`ecoute/x-intro.mp3`).
   Pour trouver quelle voie fausse une mesure, la rendre voie par voie (commande `gain` du lecteur, une voie à 1, les autres à 0).
3. Comparer aux cibles (plus bas). Corriger ce qui sort des cibles.
4. Envoyer le MP3 à Mathieu ; il le fait écouter à Gemini avec un prompt (plus bas). Pour choisir des sons : `npm run planche`.
5. Corriger d'après l'écoute, refaire les mesures, consigner ici ce qui a été appris.

**Ce que Gemini entend mal.** Il réduit l'audio en mono, à 16 kbps. Il ne juge donc ni la stéréo, ni les très hauts aigus, ni les petits clics.
Il ne transcrit pas les notes de façon fiable : une « fausse note » qu'il signale se vérifie contre la partition.
Il devine aussi la hauteur des bruitages d'après le prompt : donner celle de chacun, mesurée. Pour « Sapin », il a entendu la cloche de minuit en si bémol (la note donnée pour la fonderie) et jugé « critique » un frottement avec sol majeur ; mesurée, elle sonne ré.
Il est fiable pour : l'impression d'ensemble, le timbre, la carrure du motif, les masquages, le rythme, la structure, les minutages.
Modèle conseillé : Gemini 4 Neon (raisonnement). Lui donner les minutages des sections et des événements, et ce que Mathieu veut obtenir.

## Les cibles de mesure

Part de l'énergie par bande, mesurée par `npm run ecoute` (mêmes filtres que les tests).

| Bande | Shadow of the Beast (référence) | Thème du studio, 2e version |
| --- | --- | --- |
| Sous 150 Hz | 10 à 27 % | 14 à 29 % |
| 150 à 500 Hz (le corps) | 32 à 47 % | 24 à 31 % : encore un peu maigre |
| 500 Hz à 2 kHz | 22 à 48 % | 30 à 44 % |
| Au-dessus de 2 kHz | 5 à 12 % | 9 à 18 % : encore un peu brillant |

- Niveau moyen : vers −14 à −16 dB.
- Crête : sous 1. Le jeu sort à 0,9 ; au-dessus de 1,1, ça sature.
- Un test vérifie les graves de chaque morceau (et, pour le thème du studio, les aigus et la crête).

## Les sons, écoutés un par un

Planche de 31 sons écoutée par Gemini le 29 novembre 2026. Notes de 1 à 5.

| Rôle | À garder | Possible | À écarter |
| --- | --- | --- | --- |
| Cuivre, mélodie | **HallBrass** ST-01 (5, ample, boucle propre), SynBrass ST-01 (4, rond, lyrique), SqBrass ST-02 (4, mordant, légère pulsation de boucle), fatbrass ST-02 (4, grave, en renfort) | PitchBrass ST-02 (attaque qui glisse), SmartBrass ST-02 (creux), Stabs ST-01 (coups, boucle audible) | RoomBrass ST-01 (criard, sifflant à l'octave haute), Horns ST-01 (étouffé, boucle qui bat) |
| Guitare saturée | **ElecGuitar** ST-02 (4, vrai grain rock), HeavySynth ST-01 (4, synthé massif, « mur de son ») | | guitar1 ST-02 (kazoo), AccGit ST-02 (acoustique, stridente plus haut) |
| Grosse caisse | **BassDrum5** ST-02 | linnkick ST-02 (sec, pop), BassDrum3 ST-01 (cartonneux) | |
| Caisse claire | **Snare7** ST-02 (5, ample) | Snare6 ST-02 (sèche) | Snare8 ST-02 (sans corps) |
| Tom | **ElecTom** ST-01 (Simmons, 3 hauteurs) | | DxTom ST-01 (jouet) |
| Cymbale | **Cymbal1** ST-02 (crash) | ridecymbal ST-02 (ride, pas crash) | Cymbal2 ST-02 (ferraille) |
| Timbale | **Perc-Timpani** ST-02 (juste ; fine dans l'aigu) | | |
| Taiko | **Perc-Taiko** ST-02 (pas en croches rapides) | | |
| Charleston | HiHat3 ST-02 (choisi par mesure, pas encore écouté seul) | | |
| Calculés | basse du galop (5), nappe (4), souffle (4), arpèges carrés (4, à doser bas) | | |
| Enregistré CC0 | chœur « ah » (4, légère pulsation de boucle, masquée dans le mélange) | | |
| Piano | **Piano droit de VSCO 2 CE** (CC0, `assets/sons/piano*`) : mesuré seulement, pas encore écouté | | Les pianos des disquettes ST (Steinway ST-01, AcoPiano, CordPiano, TeaPiano ST-02, rpiano ST-05) : 0,6 à 1 s, ils s'arrêtent net sous une mélodie lente |
| Boîte à musique | | Glockenspiel ST-02 (presque un son pur, s'éteint en 0,7 s). Sous le filtre, à do 5 : « célesta, vibraphone étouffé » (Gemini). Maintenant sans filtre, une octave plus haut (do 6) : à réécouter | |

**Ce qu'il manque encore** : un cuivre ou un lead doux dans l'aigu (au-dessus de 1 kHz), pour une apogée qui monte d'un cran.

### Les sons de Mathieu (`mes-sons/`)

Planche de 19 sons écoutée par Gemini le 9 décembre 2026. Notes de 1 à 5. Lus par `disquette('mes-sons/Nom', volume)`, à leur hauteur d'origine sur C-3.
Défaut commun : ils n'ont pas encore de boucle, donc une note tenue se coupe net. À régler (`{ boucle: true }`) avant de s'en servir en tenue.

| Rôle | À garder | Possible | Doublon ou à écarter |
| --- | --- | --- | --- |
| Caisse claire | **AtomicSnare** (5, « gated », corps épais, attaque explosive ; fin abrupte voulue) | 80sClap (4, clap sec, en renfort) | Snare (4, brillante mais fine ; AtomicSnare la rend inutile) |
| Grosse caisse | **RoomKick** (4, acoustique, un peu de pièce ; manque d'extrême grave) | | |
| Charleston | **ClosedHiHat** (4, net), **OpenHiHat** (4, belle ouverture, souffle dans l'aigu) | | |
| Percussion | | Percussion1 (3, enclume, industrielle) | Percussion2 (3, même niche, plus sale) |
| Basse | **DXBass** (5, basse FM ronde, polyvalente) | NoisySawBassDeluxe (4, scie épaisse, pour un boss ; du souffle), Rez (4, acide, nasillard, mince dans le grave) | |
| Lead, mélodie | **SawLead** (4, scie brillante, ample), **HornyBrass** (4, cuivres chauds, un peu étriqués dans l'aigu) | OctaveLead (4, doublé à l'octave, perçant, un peu agressif) | SawLead et OctaveLead se doublent : en garder un par morceau |
| Nappe | **BeautifulFifths** (5, douce, chaude, en quinte : écran titre, niveau calme) | Regentime (4, aérienne, cristalline), FazerPad (4, creuse, phaser marqué) | Regentime et FazerPad se doublent |
| Guitare saturée | **CityGuitar** (4, accord de puissance mordant ; le grain 8 bits va bien avec la saturation) | | |
| Piano | | AmbientPiano (3, feutré, attaque molle, souffle dans la décroissance) | |

Ce que Gemini dit manquer, et ce qu'on a déjà ailleurs : les toms (ElecTom ST-01), la crash (Cymbal1 ST-02), un chœur (« ah » CC0), une cloche ou un son court pour les arpèges (Glockenspiel ST-02).
Hauteur mesurée (9 décembre 2026) : tous en do. Sur C-3, les leads, les cuivres, les nappes, la guitare et le piano sonnent do 4 (do 3 sur C-2) ; DXBass et NoisySawBassDeluxe sonnent do 2. Les leads ne montent qu'à si 4 sur la note la plus haute de ProTracker (B-3) : pour chanter plus haut, `octaveAuDessus` (`src/music/route.ts`) les passe une octave plus haut. RoomKick sonne vers sol dièse 1 : sur C#3, il sonne la.
Première utilisation : la radio de la route (les cinq époques), le 9 décembre 2026.

Il manque encore, vraiment : un pluck ou un marimba, et des accords échantillonnés (« orchestra hit », stabs majeurs et mineurs), qui gardent une harmonie riche sur 4 voies.

## La hauteur des sons

Mesurée (autocorrélation et spectre). Sur la note C-2 :

| Son | Sonne |
| --- | --- |
| HallBrass, SynBrass, SqBrass, PitchBrass, AccGit | do 4 |
| Horns, SmartBrass, fatbrass, Stabs, Leader | do 3 |
| RoomBrass | do 5 |
| ElecGuitar, guitar1, HeavySynth, HitBass | do 2 |
| Perc-Timpani | do dièse 2 : écrire un demi-ton sous la note voulue |
| Chœur CC0 | fa 3 sur F-2 |
| Basse du galop (calculée) | do 2 ; nappe : do 3 ; arpèges carrés : do 4 |
| Glockenspiel, DreamBells, HighVibes, DigiHarp, PanFlute | do 5 |
| Celeste, WarmBells, Tubes, TineWave, Marimba, PingBells | do 4 |
| Piano grave (`piano-grave`, en octaves), piano (`piano`), piano aigu (`piano-aigu`) | do 2 (avec do 1), do 4, do 5 |
| Cloche d'église (bruitage, `assets/bruitages/cloche.wav`) | ré 3, avec ré 4 et la 4 : une quinte à vide, sans tierce ; un partiel discret vers ré dièse 5 (617 Hz) |
| Shadow of the Beast : `basse-profonde` (−7 cents), `chateau-3` (grand tambour), `battement` | la 0 |
| Shadow of the Beast : `chateau-7` (nappe : la 3 et mi 3 forts, do 3 discret : un accord de la mineur presque à vide) | la 3 (juste) |
| Shadow of the Beast : `arbre-4` (flûte douce, presque un son pur), `titre-1` | la 3 (+6 cents, +2 cents) |
| Shadow of the Beast II : `ii-jeu-bis-1` (« string1 », une note de cordes) | ré 3, **20 cents trop haut** : réaccordée à la construction (`accorder`, `src/music/ville.ts`) |
| Shadow of the Beast II : `ii-jeu-bis-3` (tom), `ii-jeu-bis-2` (« bass ») | fa dièse 2 (−27 cents), sol dièse 1 |
| Shadow of the Beast II : `ii-jeu-bis-9` (« flute »), `ii-jeu-8` (« g1 midi ») | entre deux notes (ré dièse 4 +42 cents, sol 1 +43 cents) : écartés |

Les notes de ProTracker vont de C-1 à B-3 : un son « do 4 sur C-2 » monte au plus à si 5.
Le lecteur du jeu ne lit pas le réglage fin (finetune) des modules : un son faux se réaccorde à la construction.
Mesurer la justesse par une transformée de Fourier fine (au demi-cent), pas par autocorrélation : à 220 Hz, un écart d'un échantillon sur la période vaut 45 cents (la flûte `arbre-4` semblait 15 cents trop basse ; elle est juste).

## Ce qui marche, ce qui rate

### Accords

- **L'arpège 0-7-12 (effet 07C) sur une guitare saturée bourdonne** (« tondeuse ») et mange la mélodie. Sur un son saturé, utiliser un accord échantillonné : la note, sa quinte et son octave mêlées en un seul son (`accordDePuissance`, `src/music/studio.ts`), comme les accords échantillonnés de l'époque.
- L'arpège 0xy va bien sur un son pur et doux (arpèges carrés, à volume bas).
- Un accord échantillonné joué un ton plus haut donne l'accord un ton au-dessus : les cordes de fa sur D-3 font sol, celles de do font ré. Une modulation sans nouvel échantillon (« Sapin », quatrième version ; pas encore écouté).
- Accord sur une autre basse (G/F, la couleur lydienne) : la mélodie chante les notes de l'accord du haut (sol, si, ré), jamais la basse (fa). L'accord du haut se joue une octave au-dessus : deux notes graves à un ton d'écart frottent.

### Registres

- Les cuivres des disquettes deviennent criards au-dessus de 1 kHz (repliement des fréquences). Garder la mélodie sous si 5.
- **Une mélodie de cuivres entre la 4 et si 5 fait à elle seule 18 % d'aigus** : ses harmoniques 3 à 5 passent au-dessus de 2 kHz (le vol, 20 décembre 2026). Le filtre « LED » n'y change presque rien, ni un passe-bas sur la guitare. Ce qui a marché : chanter l'air une octave plus bas la première fois, comme un cor (le corps passe de 28 à 30 %), puis à sa hauteur la deuxième fois, où il brille ; et adoucir l'échantillon des cuivres (`adouci`, `src/music/evasion.ts` : un passe-bas du second ordre à 1 200 Hz sur C-2, qui monte avec la note). Aigus de 18 à 14 %.
- Le chœur CC0 aussi, joué loin au-dessus de son enregistrement (fa 3) : à neuf demi-tons au-dessus, 54 % de son énergie passe au-dessus de 2 kHz. Le garder à quelques demi-tons de fa 3 (de do 3 à sol 3, écrit C-2 à G-2).
- **Le chœur tenu et les cuivres en haut font chacun environ 30 % d'aigus** (mesure voie par voie, « Le mur », 20 décembre 2026). Un passe-bas sur l'échantillon (`adouci` à 1 800 Hz sur le chœur, un HallBrass à 700 Hz) n'y changeait presque rien : le souffle 8 bits et le repliement restent. Ce qui a marché : les jouer moins fort (chœur à C1C, cuivres à C2C au-dessus de la 5, C32 dessous), chanter la deuxième phrase en bas (cor), et retirer le charleston ouvert de la grille qui va avec les cuivres. Aigus de 16–19 % à 10–15 %.
- Une apogée à la même octave manque de « décollage » (Gemini). Pistes à essayer : monter d'un ton (modulation), un lead plus doux dans l'aigu, ou doubler la mélodie à l'octave sur une voie libérée.
- Une boîte à musique au glockenspiel : l'écrire une octave au-dessus de la flûte (do 6 à si bémol 6, écrit C-3 à A#3), le registre d'un vrai peigne ; son accompagnement une octave plus bas.
- Le contre-chant dans le même registre que la mélodie la masque : mélodie à C3C–C40, contre-chant plus bas (C28 à C2A), qui s'efface sur ses tenues. Pour s'effacer doucement, EB1 (un cran) toutes les deux lignes : A01 baisse de cinq crans par ligne, beaucoup trop vite.

### Un air d'un trait

- Suivre l'image plan par plan ne veut pas dire changer de musique à chaque plan. La quatrième version de « Sapin » avait un silence, un roulement et un changement de ton à chaque scène : à l'oreille, des morceaux collés (Mathieu, 22 décembre 2026).
- Ce qui tient un morceau : un accompagnement qui ne s'arrête jamais, au même pas et au même volume. Ce qui change, c'est qui chante, et combien ils sont.
- Passer l'air d'un instrument à l'autre : les deux jouent ensemble quatre mesures, l'un baisse note après note, l'autre monte (`chanter`, volume `[de, à]`, `src/music/noel.ts`).
- Ne pas recoller des mesures prises ailleurs pour faire une version courte : écrire la version courte.
- Mesurer l'écart de niveau entre deux mesures voisines : au-delà de 2,5 dB, on entend une rupture. Compter aussi les bruitages posés dessus (`--intro`).

### Piano

- Un piano seul est maigre dans le grave : le do 2 d'un piano droit n'a que 12 % de son énergie sous 150 Hz. Ce qui a marché pour « Méditation » : la main gauche en octaves (do 2 et do 1 mêlés dans un seul échantillon, comme un accord échantillonné), les graves renforcés sous 120 Hz à la fabrication (`graves`, `npm run sons`), la basse à plein volume (C40), la mélodie plus douce (C24 à C2E).
- Accordé sur C-3, le piano aigu gardait trop d'aigus et de souffle 8 bits (40 % au-dessus de 2 kHz, voie seule) ; accordé sur C-2, il est plus doux, et deux fois plus léger.
- Des cordes sous le piano, à la place de sa basse, donnaient moins de corps que le piano seul, et beaucoup d'aigus : un piano seul, bien réparti, suffit.
- L'accompagnement égrené sur deux voies, une note sur deux : chaque note sonne encore quand la suivante tombe. C'est la pédale du piano.

### Percussions

- Timbale : rester dans le grave, à moins de neuf demi-tons au-dessus du son d'origine ; au-delà, elle devient fine et « plastique ». Alterner deux hauteurs (fa et do), comme un vrai timbalier.
- Roulements : alterner les hauteurs et les frappes (main droite, main gauche), sinon c'est une mitraillette.
- Une montée qui monte vraiment : la densité grandit (noires, croches, doubles croches) et le volume monte note à note, sans palier, accent sur les temps. Tout passer en doubles croches d'un coup sonne « emballement brutal », « mitraillette » (Gemini, montée de « Sapin »).
- Taiko : sur les temps ; en croches, il devient brouillon. Alterner taiko et tom.
- Sous le filtre de l'Amiga, charleston et cymbales s'éteignent : les monter d'un à trois demi-tons, charleston à C24–C2A avec une alternance fort, faible ; crash à C3C aux changements de section.
- Un pizzicato sur 4 voies : le marimba de ST-01, coupé à 0,6 s (`raccourci`), sur les temps faibles d'une valse, dans le corps (sol dièse 3 à sol 4). Sous lui, la basse profonde sur le premier temps et le tuba (`fatbrass`) sur le quatrième : la même voie, deux sons (la valse de la plaine, 20 décembre 2026 : « un peu trop » pour une berceuse, abandonnée).
- Des tambours lents sous une berceuse : le grand tambour (`chateau-3`, coupé court) sur le premier temps de chaque mesure, le tom (`ii-jeu-bis-3`, +27 c) sur la quatrième et la sixième croche ; tambour à C2C, tom à C10–C1A ; un petit roulement de tom qui monte de C12 à C1E à la dernière mesure. Seulement à la lune de la plaine.
- La grosse caisse a une hauteur. BassDrum5 (ST-02) sur A#2 sonne entre ré dièse et mi : hors de la gamme de la mineur. Sur B-2, elle sonne mi ; sur E-3, la (plus sèche). Mesurer la note d'une batterie avant de la poser dans une tonalité (la radio de la route, 6 décembre 2026).

### Célesta et chœur

- Le célesta de ST-01 (`Celeste`) s'éteint vite : à volume égal, il sonne plus de deux fois moins fort que la flûte de Pan (7 dB). On le fait tenir plus longtemps en remontant sa fin (`soutenu`, dans la valse abandonnée, commit `dbe6562`), au plus deux fois et demie.
- Ses aigus ne s'enlèvent pas en filtrant l'échantillon : coupé à 350 Hz, il garde 36 % de son énergie au-dessus de 2 kHz. Ils viennent de la lecture en 8 bits, sans lissage, comme sur l'Amiga. Seul le volume les dose. Une valse au célesta mesure 12 à 17 % d'aigus.
- Le chœur CC0 en accord échantillonné (`accordEchantillonne`, mineur, majeur, diminué, augmenté) n'a presque rien sous 500 Hz, même posé sur la 2 : il colore, il ne porte pas. À la place d'une nappe, il fait tomber le corps de 35 à 24 % ; filtré ou une octave plus bas, à peine mieux.
- Pour un chœur qui porte : le mêler à la nappe dans un seul échantillon (`nappeEtChoeur`, `src/music/plaine.ts` : la nappe, sa boucle, et la moitié du chœur). Il garde le corps de la nappe (69 % sous 500 Hz) et le « ouh » s'entend par-dessus.
- Des notes de travers qui ne font pas peur : une seule note hors gamme (le sol dièse de la mineur harmonique), en fin de phrase, sur un accord majeur du chœur, très doux (C14–C18). Trop doux, elles ne s'entendent pas : mesurer leur part dans la mesure où elles sonnent (`partsDesNotes`, `tests/plaine-musique.test.ts`).

### Mélange et stéréo

- L'Amiga sépare les voies : 1 et 4 à gauche, 2 et 3 à droite. Ne jamais mettre deux sons riches du même côté.
  Le thème du studio : gauche = basse et grosse caisse, guitare ou chœur ; droite = batterie, mélodie.
- **Le filtre « LED » de l'Amiga** (effet E00 au début du morceau, E01 pour l'éteindre) : un passe-bas à 3,3 kHz que le lecteur gère. Il adoucit beaucoup le 8 bits. Effet de bord : percussions plus sourdes (voir plus haut). Essayé dans « Sapin » : éteint dehors, allumé dans la pièce, pour un son feutré. Gemini : la boîte à musique y sonne étouffée (« célesta »), et sous les cloches de minuit la musique se noie. Retiré : la pièce se fait feutrée par les nuances (cordes plus douces).
- **Les bruitages comptent dans le mélange.** La cloche de minuit sonne 7 s, une fois par mesure : les coups se chevauchent et prennent tout ce qui est sous 2 kHz. Baisser la musique (0,3, puis 0,55) ne suffisait pas : elle restait 6 à 8 dB sous les cloches même dans la bande de la mélodie, « engloutie » (Gemini).
  Ce qui marche : mesurer musique et cloches séparément, bande par bande ; laisser le bas médium aux cloches (cordes à C24) ; faire chanter la mélodie par-dessus (flûte à C3C–C40) ; baisser un peu les cloches (0,75) et à peine la musique (0,8). La mélodie arrive alors au niveau des cloches dans sa bande, les cloches gardent le bas, 9 à 13 dB au-dessus.
- La cloche enregistrée n'a que ré et la : elle s'accorde avec fa (sixte), ré mineur, si bémol, sol (quinte) et ré. Pour un autre accord, changer sa vitesse de lecture : 2^(−4/12) la fait sonner si bémol (la fonderie).
- Laisser de l'air : couper les coups de guitare (C00) avant le coup suivant ; couper la guitare juste avant un impact pour qu'il ressorte.
- Seule, une guitare coupée très court sonne mécanique : tenir un peu plus quand elle est à découvert.
- La basse a besoin de ses harmoniques 2 à 5 pour avoir du corps entre 150 et 400 Hz.
- **L'onde carrée à 25 % (`chip`) n'est pas centrée** : sa moyenne n'est pas zéro. À chaque note qui part ou s'arrête, ce décalage fait un coup sourd, mesuré comme des graves (27 % sous 150 Hz pour une mélodie autour de 600 Hz). Pour un chant ou des arpèges à découvert, la recentrer (`sansContinu`, `src/music/route.ts`).
- Mesurer voie par voie (commande `gain` du lecteur) : c'est la seule façon de savoir qui fait trop de graves. Sur la radio, la batterie était la voie la plus forte.
- **Le volume d'un son ne sert à rien si chaque note a son Cxx** : l'effet C remplace le volume de l'instrument. Et `basseGalop()` donne un son au volume 64 : pour le baisser, `{ ...basseGalop(), volume }`. Dans le vol, la basse au galop faisait 57 % de l'énergie et 30 à 57 % de graves avant ce réglage, et avant de la monter d'une quarte (de la 1, au lieu de mi 1).

### Forme

- À la boucle, un son tenu qui revient sur le même accord ne doit pas changer de timbre : le chœur de la plaine, coupé net au milieu de l'accord de la, « accroche » ; sur un changement d'accord, la même coupure passe. Faire taire la couleur un accord avant la fin (Mathieu, 20 décembre 2026). Pour faire écouter une musique qui boucle, rendre des tours entiers (`npm run ecoute -- music/x.mod <secondes>`) : un fichier coupé au milieu d'une note boucle mal dans un lecteur.
- Pour changer la couleur d'une musique qui plaît : garder la musique, y ajouter des touches, plutôt que de la réécrire. La valse de la plaine, toute neuve, était « un peu trop » ; la première nuit avec trois couleurs prises à la valse (le chœur, les notes de travers, les tambours) a été choisie à sa place (Mathieu, 20 décembre 2026).
- Une transition qui sort d'un passage calme : au moins deux mesures de montée (souffle, roulement en crescendo C18 → C40), puis un silence franc (C00 sur la nappe et la basse) deux à quatre lignes avant le coup de cymbale du retour.
- Portamento (effet 3) : rapide (vitesse 20), sinon « sirène ».
- Phrasé moins « ordinateur » : sur les notes longues, le vibrato n'arrive qu'à la quatrième ligne (effet 4), puis la note retombe doucement (effet 6 : le vibrato continue, 601 une ligne sur trois). Les cordes respirent avant chaque accord (A02 sur les deux lignes d'avant) : sans cela, « coupes sèches » entre les accords.
- L'écho fait main (la mélodie rejouée trois lignes plus tard, plus douce) marche dans les mesures vides.
- Pour un jingle calé sur l'image : un tableau commun des impacts (`src/titre/minutage.ts`), lu par la musique et par l'image ; l'image se recale sur l'horloge du son (`musique.position()`).
- Un silence franc avant une entrée : un temps entier au moins (0,75 s), puis la note seule qui lance l'entrée. Un silence de deux lignes, ou une levée qui le recouvre, ne porte pas (Gemini, avant minuit) ; celui de la montée, suivi d'une note seule de boîte à musique, porte.
- Pour une musique qui suit plusieurs écrans (l'intro) : un tableau commun des rendez-vous, sur des débuts de mesure (`src/ouverture/musique.ts`), et chaque écran se recale sur la musique (`tempsRecale`). Mesuré dans le navigateur : l'image suit à 3 centièmes près d'un écran à l'autre. Un bruitage dont l'instant est passé de loin (onglet caché, image qui saute) ne sonne plus.
- Passer une intro : la musique saute en fondu à la boucle suivante (`musique.sauterA`). Le premier motif de cette boucle redonne le tempo (F) et le filtre (E00), car on peut y commencer.
- Écrire une partition sur une seule ligne de temps (mesure, temps, ligne), puis la couper en motifs de 64 lignes : 48 mesures de 12 lignes font juste 9 motifs (`src/music/noel.ts`).

### Une valse

- Trois temps de quatre lignes (vitesse 6) : une mesure de 12 lignes, un motif de quatre mesures (48 lignes, arrêté par `D00`). À 144 noires par minute, une mesure dure 1,25 s, un motif 5 s (« La valse des étangs », `src/music/etangs.ts`).
- Ce qui fait tourner la valse : la basse au premier temps, la quinte plus douce au troisième, et la harpe en croches appuyée au premier temps (`accentDeValse`). La nappe ne bat pas : elle gonfle et respire.
- Passer un air du mineur au majeur degré pour degré (la devient do, do devient mi…) garde le contour et toutes les touches blanches : les étoiles, qui tintent sur la gamme, vont toujours juste. Les accords se choisissent ensuite sous l'air, pas par le même déplacement (sol majeur deviendrait si diminué).
- Première version maigre (corps 22 %, aigus 16 % sous la flûte de Pan) : la nappe de cordes à C28 et la basse à 54, la flûte à C20–C22, ont suffi (corps 29 à 38 %, aigus 6 à 11 %).

### Une musique qui change avec le jeu

Ce qu'on a fait pour la ville (la nuit, le danger ; `src/music/ville.ts`, `src/ville/musique.ts`), dans l'esprit des musiques de l'époque qui changeaient selon le jeu :

- Deux morceaux sur le même plan : même tonalité, même tempo, même durée, et **la même basse et la même nappe, case pour case**. Le second remplace la mélodie par des percussions.
- Un motif par accord : chaque motif s'arrête à sa 32e ligne (D00) et redonne le tempo (F) et le filtre (E00). On peut alors lancer l'autre morceau au début du motif où en est le premier : le même accord continue.
- Un fondu enchaîné sur deux lecteurs (`musique.enchainer`) : le danger arrive en 1 s, la nuit revient en 3 s.
- Ne pas changer de musique à chaque menace : la nuit ne revient qu'après 5 s sans danger (un corbeau se repose 2,4 s au plus).
- Mesuré (le spectre par note) : 98 % de l'énergie de la nuit et 95 % de celle du danger tombent sur les notes de ré mineur, et le passage de l'une à l'autre plus de 90 % (un test le vérifie). Pas encore écouté.

La radio de la route (`src/music/route.ts`, `src/route/musique.ts`) reprend la même idée, à cinq morceaux : un seul air, cinq couleurs, une par époque, le même plan motif par motif (deux mesures). Ce qui change :

- Changer de station est voulu par le joueur : tout de suite, au début du motif en cours, en un quart de seconde, avec le grésillement du poste. L'air recule de 3,2 s au plus : sur une autre couleur, ça ne s'entend pas comme une reprise.
- Changer d'époque est voulu par le jeu : au début du motif suivant, en fondu d'une seconde. L'écran guette le passage d'un motif à l'autre ; si une image lente le saute, il change tout de suite, au motif où on est.
- Une couleur d'époque, c'est d'abord le rythme de la basse et de la batterie (octaves en croches, « trois, trois, deux », croches étouffées, basse entre les temps, galop), puis le son du chant et des accords. La nappe qui « pompe » des années 2010 : à chaque temps, C10 puis A40 sur trois lignes.
- Un accord en un seul son, pour une nappe ou des coups de cuivres : la note, sa tierce et sa quinte mêlées dans un échantillon (`accordEchantillonne`), un pour le mineur, un pour le majeur. La même idée que l'accord de puissance de la guitare.

Le vol (`src/music/evasion.ts`, `src/evasion/musique.ts`) fait l'inverse : **un seul morceau, qui a la durée exacte de l'épreuve**. Ce qui marche :

- Chaque partie dure le temps du jeu qu'elle accompagne, au pas près : 144 noires par minute, un motif de trois mesures dure 5 s, et 30, 80, 80 et 40 s tombent sur des motifs entiers. Les passages sont écrits dans la musique (un roulement, un silence franc, le coup de cymbale du temps suivant), pas faits en fondu. Un test compare les sections à la durée des temps du vol.
- L'écran ne fait que comparer, au début de chaque motif, l'heure de la musique (`musique.positionDe`) et celle du vol. Si elles s'écartent de plus de 0,4 s (un onglet caché), la musique saute au début du motif où en est le vol, en un dixième de seconde. Le saut tombe donc toujours sur la mesure.
- À la défaite, la musique s'efface ; à la reprise, elle repart au début du temps, comme le vol.
- Ce que le joueur déclenche quand il veut (le looping) reste un bruitage : la musique ne s'arrête pas. Pour qu'il aille sur tout, il ne joue que des notes qui vont avec tous les accords du moment (la, si et mi sur la, fa, do, sol et mi), et il est rendu une fois depuis les sons du morceau (`loopingDuVol`, écrit par `npm run musique`).
- Au bout, le morceau tourne sur ses deux derniers motifs (le « presque rien »), pas sur son début : si l'image dure un peu plus, on n'entend pas la sortie repartir.

Le générique (`src/music/generique.ts`, `src/generique/musique.ts`) : **un seul morceau calé sur l'image, la bande puis le mur, qui ne finit jamais**. La leçon du 20 décembre 2026 :

- **Une musique écrite pour d'autres images ne se pose pas telle quelle sous un défilé.** Le générique montait d'abord sur la musique de l'intro : ses silences voulus (avant la cloche, la montée, le vœu) et minuit, creusé pour des cloches qu'on n'entendait plus, tombaient au milieu des noms. Mathieu : « il y a des trous ». Mesuré par tranches d'une mesure : jusqu'à −28 dB.
- **Le plan se fait d'abord en mesures, depuis l'image.** À 20 pixels par seconde et 2,25 s par mesure, la bande monte de 45 pixels par mesure : chaque bloc compte six ou huit mesures selon sa hauteur, entre sur le premier temps d'une phrase, sa photo deux temps plus tard. Un test vérifie que chaque bloc tient dans ses mesures.
- **Ce qui se pose à l'image se pose sur une note** : les 48 vignettes du mur, chacune sur une note de la harpe ou de la boîte à musique, de plus en plus serrées. Le minutage est commun (`departEnLignes`).
- **Deux musiques dans un seul module** : les motifs de la bande, puis ceux du mur, les sons communs gardés une fois ; au bout, le module reprend sur la boucle du mur (`restart`), pas sur la bande ni sur l'entrée. Plus de fondu enchaîné : le passage est écrit (la bande se pose sur ré ; l'entrée du mur prend sol).
- **Une entrée faite pour un fondu sonne creux quand on l'enchaîne franc** : l'entrée du mur commençait tout bas, pour se fondre sous la fin de l'autre ; à la suite de la bande, deux secondes à −23 dB. Relevée à mi-voix (le chœur, la basse, la timbale), elle respire à −19 dB.
- L'entrée (un motif) ne joue qu'une fois. L'écran se recale sur l'horloge du seul morceau, d'un bout à l'autre (`musique.positionDe`) ; le moment où l'air éclate (la fin de l'entrée) déclenche le recul de la caméra et le défilé.

## Les prompts pour Gemini

Les donner avec le MP3. Toujours y mettre : ce que Mathieu veut obtenir, le plan avec les minutages, ce que fait chaque voie, les mesures déjà faites, la limite mono à 16 kbps, et la forme de réponse voulue.

### Première écoute d'un morceau

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (Chris Hülsbeck, David Whittaker, Tim Wright). Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod). J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR (c'est l'étalon de ton jugement)
[ses mots, ses choix, les règles de son guide]

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; voies 1 et 4 à gauche, 2 et 3 à droite ; [tempo, mesure, vitesse].
CE QUE FAIT CHAQUE VOIE : [...]
HARMONIE : [mode, motif, accords]
PLAN ET MINUTAGES : [...]
MESURES DÉJÀ FAITES : [bandes, niveau, crête, et la référence Shadow of the Beast]
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; marque « incertain » tout avis sur les très hauts aigus ou les clics.

CE QUE JE VEUX SAVOIR
1. Impression générale : est-ce que ça sonne Amiga de 1990 ? Qu'est-ce qui trahit le « fait par ordinateur » ?
2. Le motif : mémorable ? chantable ?
3. Fausses notes ou frottements, avec minutage.
4. Mélange : qui masque qui ? graves boueux ? aigus agressifs ?
5. Rythme et dynamique.
6. Défauts de son : boucles audibles, saturation, crépitement.
7. Contrastes entre les parties.
8. Écart avec la demande : pour chaque choix et chaque règle, tenu, à moitié, manqué, avec minutage.

FORME DE LA RÉPONSE
A. Tableau des problèmes : minutage, voie, ce que tu entends, gravité.
B. Les cinq corrections les plus utiles, en termes de tracker (note, octave, Cxx, effet, instrument).
C. Ce qui fonctionne déjà, en trois lignes au plus.
Pas de compliments généraux. « Incertain » si tu ne peux pas trancher.
```

### Écoute suivante (après corrections)

```
Tu as écouté la version précédente. Voici la suivante, corrigée d'après ton retour. Même plan, mêmes minutages.
Ce qui a changé : [liste numérotée].
Limite : mono à 16 kbps.
A. Pour chaque changement : réussi, à moitié, raté, avec minutage.
B. Les nouveaux problèmes créés (tableau : minutage, voie, ce que tu entends, gravité).
C. Les trois corrections suivantes, en termes de tracker.
D. En une phrase : [la question qui compte, par exemple « le motif tient-il comme signature ? »].
Pas de compliments généraux.
```

### Planche de sons

`npm run planche -- <sons>` écrit `ecoute/planche-de-sons.mp3` et affiche la liste avec les minutages. Le prompt :

```
Tu es ingénieur du son, spécialiste des musiques de jeux Amiga. Tu vas écouter une planche de sons. Je choisis les sons par des mesures, sans les entendre : j'ai besoin de ton avis d'écoute.
LE PROJET : [le morceau visé, son style, son mode].
Le grain 8 bits et le souffle léger sont voulus. Pour toi, le fichier est mono à 16 kbps : « incertain » pour les très hauts aigus.
CE QUE JOUE CHAQUE SON (4,6 s chacun) : mélodie = le motif puis une note tenue (la boucle s'entend-elle ?) ; accord = accord de puissance en croches puis tenu ; frappe = quatre coups sur les temps puis quatre en croches ; tenue = une note tenue.
LA LISTE : [la liste affichée par npm run planche]
POUR CHAQUE SON : ce que tu entends vraiment ; qualité (attaque, corps, tenue, défauts avec minutage) ; justesse ; est-il à sa place ?
FORME : A. tableau (numéro, ce que tu entends, note de 1 à 5, défauts, verdict) ; B. classement par famille ; C. ton jeu de sons conseillé, un par rôle ; D. ce qui manque.
Pas de compliments généraux.
```

## Journal des écoutes

| Date | Quoi | Verdict | Suite |
| --- | --- | --- | --- |
| 29 novembre 2026 | Planche de 31 sons | HallBrass, ElecGuitar, BassDrum5, Snare7, ElecTom, Cymbal1, timbale, taiko gardés ; RoomBrass, Horns, guitar1, AccGit, Snare8, DxTom, Cymbal2 écartés ; il manque un charleston et un lead aigu | Thème, 2e version |
| 29 novembre 2026 | Thème du studio, 1re version | Guitare 07C qui bourdonne, RoomBrass strident, frottements sur G/F, timbales trop fines, pas de contre-chant | Thème, 2e version (détail : [titre.md](titre.md)) |
| 29 novembre 2026 | Thème du studio, 2e version | Sept changements sur huit réussis ; le motif tient comme signature. Restent : chœur et cuivres se masquent dans l'apogée, apogée sans décollage, relance trop courte, charleston et cymbales sourds sous le filtre | Thème, 3e version : les trois corrections faites ([titre.md](titre.md), « Troisième version ») ; pas encore réécoutée |
| 29 novembre 2026 | « Sapin de Saarburg », quatrième version : l'intro plan par plan (108 s), puis la boucle de l'écran titre (36 s), avec les cloches | Le grain Amiga et la narration tiennent (« suit un film sans l'image ») ; pas de fausse note ; le silence de la montée porte. Problèmes : musique engloutie sous les cloches de minuit ; boîte à musique étouffée par le filtre ; montée mécanique ; étoile en escalier ; silences trop courts ; phrasé raide, cordes coupées sec. Le « frottement critique » si bémol contre sol majeur venait du prompt : la cloche sonne ré | Retouchée le même jour (huit corrections, voir [ouverture.md](ouverture.md)) ; pas encore réécoutée |
| 29 novembre 2026 | Jingle arrangé pour This Old Dream (`infinite-mega-stars-noel.mod`) : la fanfare, puis le début de « O Tannenbaum » à la flûte de Pan, harpe, cordes, cloche | Mesuré seulement (rappel à −18,6 dB, graves 18 %, corps 26 %) ; pas encore écouté | À faire écouter : le passage de la fanfare à la flûte (18,3 s), puis l'entrée de la musique de l'intro |
| 29 novembre 2026 | « Méditation », l'écran de défaite : « O Tannenbaum » en ré mineur, au piano | Mesuré seulement (−17 dB, graves 11 %, corps 35 %, aigus 13 %) ; pas encore écouté | À faire écouter : le prompt est dans [defaite.md](defaite.md) |
| 29 novembre 2026 | « La ville, la nuit » et « La ville, danger » (`ville-la-nuit.mod`, `ville-danger.mod`), et la bascule de l'une à l'autre | Mesurés seulement : la nuit −19 dB, graves 29 %, corps 40 %, aigus 3 % ; le danger −17,8 dB, graves 35 %, corps 44 %, aigus 0 %. Plus graves et plus sombres que Shadow of the Beast, voulu ; pas encore écoutés | À faire écouter : les prompts sont dans [ville.md](ville.md), « Écouter » |
| 6 décembre 2026 | La radio de la route (`route-2026.mod` à `route-1986.mod`) : un air, cinq époques | Mesurés seulement : graves 21 à 28 %, corps 28 à 32 %, −15 à −18 dB, crête sous 0,9 ; plus de 85 % de l'énergie sur la mineur (sans la batterie). Pas encore écoutés | À faire écouter : chaque époque se reconnaît-elle ? l'air tient-il ? le passage d'une époque à l'autre |
| 13 décembre 2026 | « La plaine, la nuit » et « La plaine, l'aube » (`plaine-nuit.mod`, `plaine-aube.mod`) : 6/8 à 75 BPM, touches blanches | Écoutés en WAV après rééquilibrage de la basse et de la boîte à musique : `plaine-nuit.mod` (−18,2 à −22,1 dB, crête 0,54, graves 20–30 %, corps 34–40 %, aigus 5–6 %) et `plaine-aube.mod` (−19,2 à −23,5 dB, crête 0,52, graves 23–33 %, corps 26–36 %, aigus 6–10 %) ; aucun clic, boîte à musique claire en solo et sous la flûte de Pan, passage fluide vers le majeur | Branchés dans `PlaineScene` (`#plaine`, `?aube#plaine`) |
| 20 décembre 2026 | « Le vol » (`evasion-vol.mod`) : l'air de la route en la majeur, 230 s calées sur les quatre temps du vol, 144 BPM ; le looping (`assets/bruitages/looping.wav`) | Mesuré seulement : sur la sortie, la Sarre et les sapins, −15,8 dB, crête 0,87, graves 19 %, corps 30 %, aigus 14 % ; le ciel −21 à −29 dB, plus léger, voulu ; les loopings 5 à 9 dB au-dessus du ciel. Pas encore écouté | À faire écouter (`npm run ecoute -- music/evasion-vol.mod --vol`) : le prompt est dans [evasion.md](evasion.md), « La musique du vol » |
| 20 décembre 2026 | « La plaine, la nuit étrange », en valse (tuba, marimba pincé, célesta, chœur) : la nuit entre Shadow of the Beast et l'Étrange Noël de Monsieur Jack | Écoutée par Mathieu : « la valse est un peu trop » ; il préfère la première nuit, mais garde trois idées : les tambours de la lune, les notes de travers, le chœur | Remplacée par la version suivante |
| 20 décembre 2026 | « La plaine, la nuit », avec trois couleurs (le chœur, les notes de travers, les tambours de la lune) | Écoutée par Mathieu : « super », sauf la boucle, où deux notes s'enchaînaient mal : le chœur, coupé net quand la boucle rejoue le même accord de la. Le chœur se tait désormais au dernier motif. Mesures : −18,0 à −22,4 dB, crête 0,52, graves 19 à 31 %, corps 28 à 44 %, aigus 3 à 9 % ; 99,3 % sur la mineur avec le sol dièse | Devient la nuit du jeu (`plaine-nuit.mod`) |
| 20 décembre 2026 | « Le mur » (`le-mur.mod`) : la fin du générique, l'air de la route en grand, la mineur, 4/4, 120 BPM ; l'entrée (8 s) sur sol, puis la boucle de 96 s, avec le souvenir en la majeur | Mesuré seulement : la boucle −15,5 à −16,4 dB, crête 0,90, graves 15 à 26 %, corps 24 à 36 %, aigus 9 à 15 % ; le souvenir −19 à −20 dB, plus doux, voulu. Pas encore écouté | À faire écouter : le prompt est dans [assets/generique/README.md](../assets/generique/README.md), « La musique du mur » |
| 20 décembre 2026 | « Le générique » (`generique.mod`) : la bande recomposée pour l'image (« O Tannenbaum », 84 mesures, 189 s, chaque bloc sur une phrase, une note par vignette du mur), puis « Le mur » à la suite, dans le même module | Mesuré seulement : par mesure, −14,1 à −20,8 dB (l'intro sous le générique descendait à −28), crête 0,81, graves 9 à 44 %, 150 à 500 Hz 22 à 40 %, aigus 4 à 19 % ; le passage au mur à −19,3 dB. Pas encore écouté | À faire écouter : les prompts sont dans [assets/generique/README.md](../assets/generique/README.md), « La musique du générique » |
| 20 décembre 2026 | « La valse des étangs » (`etangs.mod`) : 3/4, 144 BPM, do majeur, 80 s ; l'air de la route en majeur degré pour degré | Mesuré seulement : −18,5 à −20 dB, crête 0,69, graves 19 à 26 %, corps 29 à 38 %, aigus 6 à 11 % ; 91 % sur les touches blanches. Pas encore écouté | À faire écouter : le prompt est dans [etangs.md](etangs.md), « La valse des étangs » |
| 22 décembre 2026 | « Sapin de Saarburg », quatrième version, dans le jeu | Écoutée par Mathieu : « trop de parties différentes de manière trop abrupte, besoin d'homogénéité ». Mesuré : jusqu'à 8,9 dB d'écart entre deux mesures, quatre silences ; l'intro courte était un collage de cinq morceaux ; les cloches ajoutaient 5 à 8 dB | Cinquième version : un tapis de harpe et de cordes sans arrêt, l'air d'un trait, l'intro courte composée à part, les cloches au loin. Mesuré : 1,2 dB d'écart au plus, 2,5 avec les cloches ; crête 0,74 (0,92 avec les cloches). Pas encore écoutée : le prompt est dans [ouverture.md](ouverture.md) |
