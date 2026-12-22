# Musique

Modules ProTracker (`.mod`) composés pour le jeu : 4 voies, échantillons 8 bits, comme sur Amiga.
Aucune musique des jeux d'origine : des compositions originales, dans leur esprit.

Un fichier posé ici se joue avec `musique.jouer('nom.mod')` (`src/audio/music.ts`).
Pour composer : [docs/composer.md](../docs/composer.md) (méthode, sons déjà jugés, ce qui marche et ce qui rate). Pour écouter et mesurer un module : `npm run ecoute -- music/nom.mod` ; pour l'intro telle que le jeu la joue, avec ses cloches : `npm run ecoute -- music/sapin-de-saarburg.mod --intro` (ou `music/sapin-de-saarburg-court.mod --intro`) ; pour la ville, la nuit, puis le danger, puis la nuit : `npm run ecoute -- music/ville-la-nuit.mod --bascule` ; pour le vol entier, avec quatre loopings dans le ciel : `npm run ecoute -- music/evasion-vol.mod --vol`.

| Fichier | Morceau | Où | Tempo |
| --- | --- | --- | --- |
| `sapin-de-saarburg.mod` | Sapin de Saarburg : « O Tannenbaum » (air traditionnel, domaine public), en fa majeur, 3/4 : l'intro d'un trait (1 min 48), puis la boucle de l'écran titre (36 s) | Intro (marche, montée, fenêtre), écran titre, séquence de la bouteille | 80 BPM |
| `sapin-de-saarburg-court.mod` | L'intro courte du premier lancement : le même air une fois, en entier, composé à part (seize mesures, 36 s), puis la même boucle de l'écran titre | Intro courte, écran titre | 80 BPM |
| `infinite-mega-stars.mod` | Le thème du studio Infinite Mega Stars, en fa lydien : le jingle du logo, puis la version longue en boucle (environ 2 min 10) | Séquence titre du studio (`titre.html`) | 105 BPM |
| `infinite-mega-stars-jingle.mod` | Le jingle seul (18 s), puis le silence | Logo du studio au début des futurs jeux | 105 BPM |
| `infinite-mega-stars-noel.mod` | Le jingle arrangé pour This Old Dream (24 s) : la fanfare, puis le début de « O Tannenbaum » à la flûte de Pan, puis le silence | Logo du studio au début de This Old Dream | 105 BPM |
| `meditation.mod` | Méditation : « O Tannenbaum » en ré mineur, au piano seul, lent (54 s, en boucle) | Écran de défaite, « Guru Meditation » ([docs/defaite.md](../docs/defaite.md)) | 60 BPM, 3/4 |
| `ville-la-nuit.mod` | La ville, la nuit : nappes, basse profonde, flûte lointaine, cloche rare, en ré mineur (2 min 8 s, en boucle) | Premier niveau, la ville, quand on marche ([docs/ville.md](../docs/ville.md)) | 60 BPM, 4/4 |
| `ville-danger.mod` | La ville, danger : la même nuit, avec des percussions sourdes (2 min 8 s, en boucle) | Premier niveau, quand un corbeau plonge ou que le chien grogne | 60 BPM, 4/4 |
| `route-2026.mod` à `route-1986.mod` | La radio : un seul air rapide, en la mineur, en cinq couleurs, une par époque (l'électro d'aujourd'hui, celle des années 2010, le rock, la dance, la pop des synthétiseurs) ; 64 s, en boucle | Deuxième niveau, la route, sur le poste de la voiture ([docs/route.md](../docs/route.md)) | 150 BPM, 4/4 |
| `plaine-nuit.mod` | La plaine, la nuit : berceuse lente et étrange en la mineur modal (boîte à musique, nappes de Shadow of the Beast, flûte de Pan, citation de la route ; le chœur, des notes de travers, les tambours de la lune), 1 min 55 s en boucle | Troisième épreuve, la plaine ([docs/plaine.md](../docs/plaine.md)) | 75 BPM, 6/8 |
| `plaine-aube.mod` | La plaine, l'aube : ouverture lumineuse en do majeur, flûte de Pan et berceuse finale à la boîte à musique (38,4 s en boucle) | À l'aube de la plaine, quand le jour se lève et que le dinosaure se couche | 75 BPM, 6/8 |
| `evasion-vol.mod` | Le vol : la grande musique du jeu. L'air de la route, en la majeur, en entier, enfin posé sur la ; 3 min 50 s, la durée exacte du vol, puis le « presque rien » du ciel en boucle | L'évasion, le vol en navette ([docs/evasion.md](../docs/evasion.md)) | 144 BPM, 4/4 |
| `generique.mod` | Le générique, d'une seule pièce : la bande, « O Tannenbaum » écrit pour lui (3 min 9 s, en fa puis en sol, chaque bloc sur le début d'une phrase, une note par vignette du mur qui se pose), puis « Le mur », l'air de la route en grand, en la mineur, qui boucle sans fin (96 s) | Le générique ([assets/generique/README.md](../assets/generique/README.md), « La musique du générique ») | 80 BPM, 3/4, puis 120 BPM, 4/4 |
| `etangs.mod` | La valse des étangs : une valse pour patiner, en do majeur, dans l'esprit de Martin Walker (Spindizzy Worlds) ; elle cite l'air de la route, passé en majeur, et se pose sur do à la fin du tour ; 80 s en boucle | Les étangs gelés ([docs/etangs.md](../docs/etangs.md), « La valse des étangs ») | 144 BPM, 3/4 |

**Infinite Mega Stars**, la marque du studio (choix de Mathieu, [docs/titre.md](../docs/titre.md)). Le motif : fa, do, si, do, puis l'envol vers sol ; le si naturel, quarte augmentée, donne la couleur lydienne. 1. (gauche) basse au galop calculée et grosse caisse · 2. (droite) batterie : charleston, caisse claire, toms, cymbale, timbales, taiko ; arpèges de synthé dans la respiration · 3. (droite) cuivres (HallBrass de ST-01) · 4. (gauche) guitare saturée en accords de puissance échantillonnés (fondamentale, quinte et octave mêlées en un seul son, tiré de ElecGuitar de ST-02), et le chœur en contre-chant dans l'apogée et la respiration.
Le filtre « LED » de l'Amiga est allumé (effet E00, géré par le lecteur depuis le 29 novembre 2026) : un passe-bas à 3,3 kHz qui adoucit les aigus du 8 bits.
Retouché le 29 novembre 2026 après deux écoutes par Gemini (docs/titre.md) : plus d'arpège 0-7-12 sur la guitare saturée (il bourdonnait), plus de cuivres à l'octave haute (criards), mélodie revue sur les accords G/F, voies réparties pour équilibrer la gauche et la droite.
Le jingle est calé sur l'image : la timbale monte la gamme lydienne à chaque lettre de INFINITE, le taiko frappe MEGA et STAR, les toms dévalent, et le thème éclate sur le dernier S. La version longue : introduction (pédale de fa, appels du motif), thème (16 mesures), pont (ré mineur, si bémol, puis ré bémol, mi bémol, fa : la cadence de cinéma), thème à l'octave, respiration (arpèges et chœur), puis retour au thème.
Composé par code dans `src/music/studio.ts` ; le minutage commun avec l'image est dans `src/titre/minutage.ts`.

**Sapin de Saarburg**, dans l'esprit de David Whittaker et Tim Wright. Cinquième version, du 22 décembre 2026 : un seul air, joué d'un trait. Mathieu trouvait la quatrième coupée en trop de parties, trop abruptes.
La règle : un tapis de harpe et de cordes, au même pas et au même volume, ne s'arrête jamais. Au-dessus, l'air passe d'un instrument à l'autre en se chevauchant. Aucun silence, aucun changement de ton, aucune percussion.
Une mesure dure 2,25 s ; les rendez-vous avec l'image tombent sur des débuts de mesure, et les écrans se recalent sur l'horloge de la musique (`src/ouverture/musique.ts`).

| Mesures | Temps | Image | Musique |
| --- | --- | --- | --- |
| 1 à 4 | 0 à 9 s | Le crépuscule | Le tapis s'installe ; la boîte à musique donne au loin les premières notes de l'air |
| 5 à 12 | 9 à 27 s | Le porteur devant la fonderie, puis la Sarre | Le couplet, deux fois, à la flûte ; la cloche de la fonderie sonne dans l'accord (mesure 5, si bémol) ; la seconde fois, l'écho répond à droite |
| 13 à 16 | 27 à 36 s | La marche, le pont | Le pont de l'air, « Du grünst nicht nur zur Sommerzeit » ; le chœur entre en contre-chant |
| 17 à 20 | 36 à 45 s | Le porteur lève les yeux vers la fenêtre | Le couplet ; la boîte à musique répond à la flûte |
| 21 à 24 | 45 à 54 s | La caméra monte, puis la pièce ; le givre fond | La harpe grimpe, au même pas ; la flûte s'efface pendant que la boîte à musique grandit |
| 25 à 28 | 54 à 63 s | Le garçon apparaît | La boîte à musique mène, sur un chœur très doux ; la flûte la rejoint à la mesure 27 |
| 29 à 32 | 63 à 72 s | L'étoile filante, le vœu | Le pont ; à la mesure 31, la boîte à musique dévale l'accord de do pendant que l'air continue |
| 33 à 44 | 72 à 99 s | Minuit, douze coups, un par mesure | Le couplet avec le chœur, le couplet avec la boîte à musique, le pont avec le chœur : le plus haut |
| 45 à 48 | 99 à 108 s | Le calme ; le titre s'écrit | Le dernier couplet, qui s'apaise ; la boîte à musique en écho |
| 49 à 64 | 108 s et après | L'écran titre, la bouteille | L'air entier (boîte à musique, flûte et son écho, chœur), en boucle |

L'intro courte, seize mesures : le couplet (la marche), le couplet (la montée, le garçon ; la boîte à musique grandit sous la flûte), le pont (les trois coups de minuit), le couplet (le titre). Les huit dernières mesures sont celles de l'intro entière. La quatrième version recollait des mesures de l'intro entière : chaque coupe s'entendait.
Les voies : 1. (gauche) les cordes, avec la basse profonde de Shadow of the Beast sous chaque accord · 2. (droite) la harpe, en croches, du début à la fin · 3. (droite) celui qui accompagne l'air : l'écho, le chœur, la boîte à musique · 4. (gauche) l'air (flûte de Pan ou boîte à musique).
Le filtre de l'Amiga reste éteint : allumé dans la pièce, il étouffait la boîte à musique (écoute de Gemini).
Les cloches de l'intro sonnent au loin, dans la musique (0,34 et 0,36, le dernier coup 0,4) ; la musique baisse à peine (0,95 et 0,92).
Mesures du 22 décembre 2026 : d'une mesure à l'autre, le niveau change de 0,4 dB en moyenne, de 1,2 dB au plus (avant : jusqu'à 8,9 dB, et quatre silences) ; avec les cloches, de 2,5 dB au plus. Un test garde cette règle : moins de 2,5 dB, aucun trou.

Composé par code dans `src/music/noel.ts` ; `npm run musique` réécrit le fichier.

**Méditation**, la musique de la défaite (29 novembre 2026). L'air de l'intro passe en ré mineur, le relatif de fa majeur : chaque degré garde sa place (fa devient ré, la devient fa, do devient la, mi devient do dièse). On le reconnaît, mais il a perdu sa lumière.
Un piano droit seul : 1. (gauche) la main gauche en octaves, une note par accord · 2. et 3. (droite) l'accompagnement égrené en croches, une note sur deux sur chaque voie : chaque note sonne encore quand la suivante tombe, comme avec la pédale · 4. (gauche) la mélodie.
Deux mesures de main gauche seule, l'air deux fois (la seconde, le si bémol devient fa majeur, une éclaircie), le pont, le plus haut, puis l'air une dernière fois, plus doux, qui finit sur ré ; la main gauche repart seule : la boucle.
Le filtre « LED » de l'Amiga est allumé (E00) : un piano feutré. Mesuré : −17 dB ; graves 11 %, corps 35 %, médium 41 %, aigus 13 %. Pas encore écouté par Gemini.
Un premier essai avec des cordes au pont (celles de l'intro) avait moins de corps que le piano seul, et pesait 200 Ko : retiré. Le module pèse 78 Ko.
Composé par code dans `src/music/meditation.ts`.

**La ville, la nuit** et **La ville, danger**, les musiques du premier niveau (29 novembre 2026, plan du niveau, partie 4). Dans l'esprit des musiques d'ambiance des jeux de rôle de 1993 à 1995 : lentes, sombres, des nappes graves, peu de mélodie. Compositions originales : la flûte joue une phrase écrite pour le jeu ; les sons de Shadow of the Beast ne sont que des sons.
En ré mineur, à 4/4, 60 noires par minute. Seize motifs de deux mesures (8 s), un accord chacun, puis la boucle (2 min 8 s) :

| Motifs | Temps | Accords | La nuit |
| --- | --- | --- | --- |
| 1 à 4 | 0 à 32 s | ré m, si bémol 7+, sol m, la m | La basse et la nappe seules ; une cloche au loin (1 s) |
| 5 à 8 | 32 à 64 s | les mêmes | Une flûte, loin, à gauche, et son écho à droite : la, ré, mi, fa… puis la descente vers la, qui reste en suspens |
| 9 à 12 | 64 à 96 s | ré m, fa 7+, do 7+, la m | Une cloche au loin (65 s) ; une nappe de cordes descend : la, sol, mi |
| 13 à 16 | 96 à 128 s | ré m, si bémol 7+, sol m, la m | La flûte encore, un peu plus haut ; elle finit sur la |

Les accords majeurs sont la nappe mineure posée sur une autre basse : ré m sur si bémol, la m sur fa, mi m sur do.
Les voies : 1. (gauche) la basse profonde, la fondamentale de chaque accord · 2. (droite) la nappe, qui gonfle puis respire avant l'accord suivant · 3. (droite) la nuit : l'écho de la flûte, la cloche ; le danger : un grand tambour au début de chaque mesure, des toms en fin de motif · 4. (gauche) la nuit : la flûte, la nappe de cordes ; le danger : un cœur qui bat, deux coups à chaque temps.
**Les deux morceaux ont la même basse et la même nappe, case pour case** (un test le vérifie). Chaque motif redonne le tempo (F) et le filtre de l'Amiga (E00, allumé : un son feutré, des percussions sourdes), et s'arrête à sa 32e ligne (D00). Le jeu passe de l'un à l'autre au début du motif où en est le premier, en fondu enchaîné : le même accord continue, les percussions arrivent ou s'en vont (src/ville/musique.ts).
Mesures du 29 novembre 2026 : la nuit, −19 dB ; graves 29 %, corps 40 %, médium 29 %, aigus 3 % ; crête 0,53. Le danger, −17,8 dB ; graves 35 %, corps 44 %, médium 20 %, aigus 0 % ; crête 0,80. Plus graves et plus sombres que Shadow of the Beast (graves 10 à 27 %, aigus 5 à 12 %) : voulu, c'est la nuit. Pas encore écoutées par Gemini.
Composées par code dans `src/music/ville.ts`.

**La plaine, la nuit** et **La plaine, l'aube**, les musiques de l'épreuve du dinosaure (13 décembre 2026, [docs/plaine.md](../docs/plaine.md)). Une nuit douce, lente et étrange pour rassurer l'enfant endormi sans jamais l'effrayer : à 6/8, 75 noires par minute (vitesse 6, une ligne dure 0,2 s, un motif de deux mesures 4,8 s arrêté par `D00` à sa 24e ligne). Uniquement des touches blanches (la mineur modal la nuit, do majeur à l'aube).
- **La nuit** (`plaine-nuit.mod`, 24 motifs, 1 min 55,2 s en boucle, 99 Ko) : I (`m0–3`) ostinato hypnotique de boîte à musique (`Glockenspiel` de ST-02) et cloches lointaines (`ii-jeu-bis-8` réaccordée −20 c) sur basse profonde (`basse-profonde`) et nappe (`chateau-7`) · II (`m4–7`) chant original à la flûte de Pan (`PanFlute` de ST-01 bouclée) et boîte à musique aérée · III (`m8–15`) citation de l'air de la route (`AIR_A` de `src/music/route.ts`) ralenti de moitié en berceuse (flûte de Pan et son écho, puis solo de boîte à musique en `m12–13`, puis reprise à la flûte) · IV (`m16–19`) pont de la grande lune, cœur Shadow of the Beast (`arbre-4` réaccordée −12 c et son écho) · V (`m20–23`) retour apaisé inspiré de `AIR_B`, retrouvant le motif 0 au dernier motif.
- **L'aube** (`plaine-aube.mod`, 8 motifs, 38,4 s en boucle, 94 Ko) : `m0–3` ouverture en do majeur sur cordes majeures échantillonnées (`ii-jeu-bis-1` réaccordée −26 c, tierce et quinte ajoutées), flûte de Pan et arpèges doux de boîte à musique · `m4–7` berceuse finale à la boîte à musique seule et cloche de paix quand le dinosaure s'endort.
Les voies : 1. (gauche) la basse profonde (douce sous la boîte à musique seule), qui porte tempo, filtre `E01` éteint pour garder le cristal du peigne et `D00` · 2. (droite) `chateau-7` ou cordes majeures · 3. (droite) boîte à musique, écho des flûtes, cloches · 4. (gauche) flûte de Pan, `arbre-4`, boîte à musique en solo. Le jeu passe de la nuit à l'aube en fondu de 3,5 s (`src/plaine/musique.ts`).
Mesures du 13 décembre 2026 (`npm run ecoute`) et écoute directe des WAV : la nuit, −18,2 à −22,1 dB, crête 0,54, graves 20 à 30 %, corps 34 à 40 %, aigus (> 2 kHz) 5 à 6 % ; l'aube, −19,2 à −23,5 dB, crête 0,52, graves 23 à 33 %, corps 26 à 36 %, aigus 6 à 10 %. Aucun clic de boucle, boîte à musique claire sur la basse adoucie, passage fluide vers le majeur.
Composées par code dans `src/music/plaine.ts`.

**Les trois couleurs de la nuit** (20 décembre 2026, 150 Ko au lieu de 99). Demandées par Mathieu : un croisement entre Shadow of the Beast et l'Étrange Noël de Monsieur Jack. Les couleurs de l'un et de l'autre, jamais leurs airs. Un premier essai en valse était « un peu trop » : la nuit garde ses notes, et prend trois idées à la valse. Le chœur sous la flûte, des notes de travers (le sol dièse, un accord augmenté), les tambours de la lune. Le chœur se tait au dernier motif, pour que la boucle ne le coupe pas. Voir [docs/plaine.md](../docs/plaine.md), « La nuit et ses trois couleurs ».
Les sons en plus : le chœur CC0, mêlé à moitié dans `chateau-7` (`nappeEtChoeur`), et en accords de mi majeur et augmenté ; `chateau-3` (le grand tambour, coupé court) et `ii-jeu-bis-3` (le tom, +27 c) de Shadow of the Beast. `plaineNuit(SANS_COULEURS)` redonne la première nuit.

**Le vol** (`evasion-vol.mod`, 20 décembre 2026, session N4 du plan de Noël ; [docs/evasion.md](../docs/evasion.md), partie B). Le morceau le plus important du jeu. L'enfant pilote la navette ; les barreaux sautent ; ils volent au-dessus de la Sarre, des sapins, puis des nuages. Un seul morceau, qui a la durée exacte du vol : chaque partie dure le temps du vol qu'elle accompagne, au pas près, et les passages sont écrits dans la musique (un roulement, un silence, un coup de cymbale), pas faits en fondu. À 4/4, 144 noires par minute : une mesure dure 5/3 s ; un motif, trois mesures (5 s), arrêté par `D00` à sa 48e ligne.

La musique cite l'air de la route (`AIR_A` et `AIR_B`, `src/music/route.ts`), en entier, et en majeur : sur l'accord de la, le do devient do dièse ; fa et sol ne bougent pas. Sur la route, l'air finissait toujours en suspens, sur l'accord de mi. Ici, au bout des sapins, il se pose enfin sur la (fa, sol, la).

| Motifs | Temps | Le vol | La musique |
| --- | --- | --- | --- |
| 1 à 6 | 0 à 30 s | La sortie : les barreaux, la cascade, le pont | Un roulement de timbales ; les barreaux sautent sur le coup de cymbale (0,42 s) ; les cuivres appellent le début de l'air, en grand, au ralenti ; la batterie entre à demi-vitesse, puis en entier ; les accords montent, la caisse claire roule, un silence |
| 7 à 22 | 30 à 110 s | La Sarre : les papillotes et les sucettes | L'entrée en coups de cuivres ; l'air A et l'air B, une octave plus bas, comme un cor ; l'air A à sa hauteur, avec le chœur ; le pont, la boîte à musique égrène les accords ; l'air B ; une fanfare qui redescend sur mi |
| 23 à 38 | 110 à 190 s | Les sapins : les trois ombres | Taikos et toms ; l'air tel qu'il était, en la mineur, en bas, courageux ; une montée ; l'air en la majeur, en entier, avec les timbales et le chœur ; fa, sol, la : il se pose |
| 39 à 46 | 190 à 230 s | Le ciel : plus rien, on vole | Le filtre s'éteint, la lumière entre : l'air seul à la boîte à musique, sur une nappe en quinte ; l'air B à la flûte de Pan et son écho ; puis presque rien, où le morceau tourne |

Les voies : 1. (gauche) la basse au galop (calculée), ou la basse profonde de Shadow of the Beast sous les accords tenus ; elle porte le tempo, le filtre et la fin de chaque motif · 2. (droite) la batterie (RoomKick, Snare7, charleston, cymbale, toms), les timbales et les taikos ; dans le ciel, la nappe en quinte (`BeautifulFifths`) · 3. (droite) le chant aux cuivres (HallBrass de ST-01, adouci), les coups de cuivres, la boîte à musique du pont ; dans le ciel, l'écho · 4. (gauche) la guitare en accords de puissance (ElecGuitar de ST-02), ou le chœur ; dans le ciel, la boîte à musique et la flûte de Pan. Le filtre « LED » est allumé (E00) jusqu'au ciel, puis éteint (E01).

**Le looping** : quand la navette fait son looping toute seule, dans le ciel, une volée de harpe (`DigiHarp` de ST-01) monte avec elle et redescend, et la boîte à musique sonne en bas, en haut, puis quand elle se pose. Seulement la, si et mi : ces notes vont sur tous les accords du ciel. C'est un bruitage, pas la musique, qui continue : `loopingDuVol()` est rendu une fois par `npm run musique` dans `assets/bruitages/looping.wav` (8 bits, mono, 22 050 Hz, 2,6 s), joué par `audio.son('looping', 1, 0.4)`.

Mesures du 20 décembre 2026 (`npm run ecoute`) : la sortie, la Sarre et les sapins, −14,8 à −17,9 dB, crête 0,87, graves 14 à 27 %, corps 23 à 38 %, aigus 6 à 21 % (sur tout le vol : 19 %, 30 %, 37 %, 14 %) ; le ciel, −21 à −29 dB, plus léger, voulu. La première version avait 18 % d'aigus : l'air chante haut (la 4 à si 5), et les harmoniques des cuivres passaient au-dessus de 2 kHz. Le filtre « LED » n'y changeait presque rien. Ce qui a marché : l'air une octave plus bas la première fois (comme un cor), et les cuivres adoucis (un passe-bas du second ordre sur l'échantillon, `adouci`). Les loopings sonnent 5 à 9 dB au-dessus du ciel. Pas encore écouté par Gemini.
Le minutage commun avec l'écran est dans `src/evasion/musique.ts` ; composé par code dans `src/music/evasion.ts`.

**La valse des étangs** (`etangs.mod`, 20 décembre 2026, session N9 du plan de Noël). Le détail, le plan et le prompt d'écoute : [docs/etangs.md](../docs/etangs.md), « La valse des étangs ». Les voies : 1. (gauche) la basse FM ronde (`DXBass` de `mes-sons`, raccourcie) · 2. (droite) la nappe de cordes (`ii-jeu-bis-1` de Shadow of the Beast II, réaccordée, en accord échantillonné majeur et mineur) · 3. (droite) la harpe en croches (`DigiHarp` de ST-01) · 4. (gauche) la boîte à musique (`Glockenspiel` de ST-02) ou la flûte de Pan (`PanFlute` de ST-01). Filtre « LED » éteint. Mesures : −18,5 à −20 dB, crête 0,69, graves 19 à 26 %, corps 29 à 38 %, aigus 6 à 11 %. Le module pèse 66 Ko.
Composé par code dans `src/music/etangs.ts` ; le minutage commun avec l'écran est dans `src/etangs/musique.ts`.

## Instruments

Deux sources, en 8 bits comme sur l'Amiga.

- **Les disquettes ST** (`assets/disquettes/`) : les sons que tous les musiciens de l'Amiga ont utilisés. Ici, la flûte de Pan de ST-01 (`PanFlute`) pour la mélodie et l'écho : elle sonne une octave au-dessus de la note écrite, de do 5 à ré 6. Le glockenspiel de ST-02 (`Glockenspiel`, do 5 sur C-2) pour la boîte à musique et l'étoile filante, et les timbales de ST-02 (`Perc-Timpani`) pour la montée. Droits : voir [assets/disquettes/README.md](../assets/disquettes/README.md). Dans le même dossier, `mes-sons/` : dix-neuf enregistrements de Mathieu en WAV (batteries, basses, leads, nappes), lus par `disquette('mes-sons/Nom', volume)` et joués à leur hauteur d'origine sur C-3.
- **De vrais enregistrements dans le domaine public** (CC0 1.0), pour tout le reste : des timbres plus riches que des sons calculés, avec le grain et la taille d'un module de l'époque.
- **Les instruments de Shadow of the Beast** (`assets/sotb/`, avec autorisation) : la basse profonde sous chaque accord de cordes, le battement sourd de la marche. Dans la ville : la basse profonde, la nappe (`chateau-7`, un accord de la mineur sur C-2), la flûte douce (`arbre-4`, la 3 sur C-2), la nappe de cordes de Shadow of the Beast II (`ii-jeu-bis-1`, ré 3 sur C-2, 20 cents trop haut : réaccordée à la construction, `accorder`), le battement sourd (le cœur), le grand tambour (`chateau-3`) et le tom (`ii-jeu-bis-3`, fa dièse 2 sur C-2). Les sons seuls, jamais les mélodies. Droits : voir [assets/sotb/README.md](../assets/sotb/README.md).
- **Un son calculé** : le souffle qui monte, dans la montée (`souffle()`, `src/audio/mod/instruments.ts`).

### Le rendu

Le premier « Sapin » sonnait faible à côté des musiques de Shadow of the Beast, passées dans le même lecteur. Les mesures disaient pourquoi : presque pas de graves, et une flûte qui portait les trois quarts du son.

| | Niveau | Sous 150 Hz | 150 à 500 Hz | 500 Hz à 2 kHz | Au-dessus |
| --- | --- | --- | --- | --- | --- |
| Shadow of the Beast (7 modules) | −14 à −18 dB | 10 à 27 % | 32 à 47 % | 22 à 48 % | 5 à 12 % |
| « Sapin », première version | −18 dB | 1 % | 13 % | 59 % | 27 % |
| « Sapin », troisième version | −15 dB | 11 % | 35 % | 43 % | 10 % |
| « Sapin », quatrième version (par plan) | −15 à −21 dB | 5 à 29 % | 14 à 43 % | 27 à 59 % | 3 à 26 % |
| « Sapin », quatrième version, minuit avec les cloches (`--intro`) | −10 à −12 dB | 18 à 20 % | 47 à 49 % | 27 à 30 % | 4 % |
| « Sapin », cinquième version (d'un trait) | −15 à −19 dB | 10 à 26 % | 26 à 44 % | 31 à 47 % | 4 à 21 % |
| « Sapin », cinquième version, minuit avec les cloches (`--intro`) | −14 à −15 dB | 15 à 20 % | 35 à 39 % | 33 à 41 % | 7 à 13 % |

La quatrième version a des nuances : le crépuscule et la fenêtre sont doux (−19 à −21 dB), la marche et la montée pleines (−15 à −17 dB). À minuit, la musique seule est légère dans le grave et brillante (graves 5 à 8 %) : c'est voulu, elle laisse le bas médium aux cloches. Avec elles, le mélange retombe dans les cibles de Shadow of the Beast.

Ce qui avait changé à la deuxième version : une basse profonde et les violoncelles sous chaque accord ; des sons « tassés » comme à l'époque (niveau moyen 44 à 46 sur 127, saturation douce, `densite` dans `npm run sons`) ; un accompagnement franc et une flûte moins forte. Un test vérifie que les graves restent là.

| Échantillon | Enregistrement | Source |
| --- | --- | --- |
| `flute` | Flûte, la 4 tenu sans vibrato. Plus utilisée, gardée si la flûte de Pan doit partir | [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) |
| `harpe` | Harpe de concert, ré 4 | VSCO 2 Community Edition |
| `cordes-F`, `-Dm`, `-C`, `-Bb`, `-Gm` | Accords mélangés à partir des pupitres de violoncelles, altos et violons (une note enregistrée par voix, accordée au plus près), la fondamentale doublée par les violoncelles, et la basse profonde de Shadow of the Beast une octave en dessous | VSCO 2 Community Edition, `assets/sotb/basse-profonde` |
| `cloche` | Cloche tubulaire, do 5 | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) |
| `choeur` | Un groupe d'une vingtaine de voix chante « ah » sur un fa | [Freesound n° 763910](https://freesound.org/people/ShangusBurger/sounds/763910/), Shane Vincent, GameSoundCon 2024 |
| `piano-grave` | Piano droit, do 2 et do 1 joués ensemble (les octaves de la main gauche), les graves renforcés sous 120 Hz | VSCO 2 CE, « Upright Nr. 1 », mezzo forte |
| `piano`, `piano-aigu` | Piano droit, do 4 (un peu de corps ajouté sous 300 Hz) et do 5 | VSCO 2 CE, « Upright Nr. 1 », mezzo forte |

`npm run sons` (demande ffmpeg ; `npm run sons -- piano` pour les seuls échantillons dont le nom commence ainsi) retélécharge ces enregistrements dans `assets/sources/sons/` (hors du dépôt), à des adresses figées sur une version précise, puis écrit `assets/sons/` : un `.wav` 8 bits par échantillon (il s'ouvre dans OpenMPT ou MilkyTracker) et `sons.json` (boucles, sources).
Chaque échantillon est accordé pour une note de la partition, par sa fréquence d'enregistrement : la harpe et les cordes sont enregistrées une octave plus haut que les autres, pour garder leurs aigus ; elles s'écrivent donc une octave au-dessus du son entendu.
