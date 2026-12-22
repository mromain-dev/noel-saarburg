# Storyboard de l'intro, version 2

Décidé par QCM avec Mathieu le 28 novembre 2026. **Fabriqué en entier le même jour** : ce qui tourne dans le jeu est décrit dans [ouverture.md](ouverture.md).
Depuis le 29 novembre 2026, l'intro ne reprend plus au studio : elle s'arrête sur l'écran titre ([ecran-titre.md](ecran-titre.md)).
Écarts avec ce document, notés plus bas : le porteur garde sa taille (18 pixels), le titre est en haut du grand carreau, la musique reste un seul air (« Sapin de Saarburg »), arrangé d'un trait depuis le 22 décembre 2026 ([ouverture.md](ouverture.md), « La musique »).

Vignettes animées, palette et décisions sur une page : https://claude.ai/artifact/JnYzdkdggmbg2iqvp4Pdss
Les vignettes sont des croquis : le décor de l'ouverture actuelle, recoloré, et le reste dessiné par code.

## Pourquoi une version 2

L'intro actuelle manque de couleurs vives pour un jeu de Noël, et elle est trop courte (environ 30 secondes).
Références de Mathieu : les palettes de Day of the Tentacle et de Monkey Island.
Les animations passent par le cycle de couleurs et des effets programmés, comme sur l'Amiga.

## Les choix

| Question | Réponse |
| --- | --- |
| Palette | Nuit de pirate (Monkey Island), avec les violets et le turquoise de Day of the Tentacle |
| Durée | Environ 2 minutes |
| Nouveaux plans | La marche du porteur (survol de Saarburg), Minuit (passage du temps) |
| Effets | Cycle de couleurs, copper, parallaxe. Pas d'effets de démo (plasma, étoiles en 3D, texte qui ondule) |
| Survol | Le porteur de sapin marche dans la ville, défilement horizontal en parallaxe |
| Ciel | Du crépuscule à la nuit pendant la marche |
| Rencontres | La fonderie de cloches, le quai de la Sarre |
| Fenêtre | Étoile filante, fumées des cheminées, fenêtres qui s'allument une à une |
| Cloche | Ondes de cloche, puis le givre qui s'illumine |
| Coups | Douze coups de minuit |
| Raccord | La caméra monte le long d'une façade jusqu'à la fenêtre |
| Garçon | Il ferme les yeux à l'étoile filante |
| Fin | Le titre s'écrit dans le givre |
| Couleurs | 32 au plus par ligne au départ, 256 depuis le passage à l'AGA (voir plus bas) |
| Musique | Un air par plan, dans un seul module |
| Fabrication | Maquette par code d'abord, images Gemini ensuite |

## Déroulé

Avant : « Insère la disquette 1 », jusqu'à l'appui du joueur. Après 2:00 : retour au studio.
Chaque plan se passe d'un appui.

| Plan | Début | Durée | Musique |
| --- | --- | --- | --- |
| 1. Studio | 0:00 | 10 s | Fanfare courte, cloches tubulaires |
| 2. La marche du porteur | 0:10 | 40 s | Air de marche calé sur le pas, grelots |
| 3. La caméra monte | 0:50 | 8 s | Arpèges qui montent |
| 4. La fenêtre | 0:58 | 24 s | O Tannenbaum, boîte à musique et cordes |
| 5. Minuit | 1:22 | 26 s | Douze coups, le thème en grands accords |
| 6. Le titre dans le givre | 1:48 | 12 s | Dernière phrase, accord tenu |

### 1. Studio (0:00, 10 s)

Comme aujourd'hui : le logo chrome apparaît en tramage, l'éclat le balaie deux fois, la neige tient sur les lettres, « Présente », puis tout s'efface.
Nouveau : trois barres copper (violet, turquoise, or) montent et descendent derrière le logo. Le chrome passe à la nouvelle palette : bleu roi vers blanc en haut, or vers rouille en bas.
Proposé par défaut : cette question n'a pas été posée. Les barres sont en place ; le chrome n'a pas encore changé de couleurs.

### 2. La marche du porteur (0:10, 40 s)

Défilement horizontal. Le porteur marche de droite à gauche, comme sur le pont de la fenêtre. La caméra le suit.
**En place depuis le 28 novembre 2026** (`MarcheScene`, logique dans `src/marche/`), avec les images Gemini.
Le porteur garde sa taille de la fenêtre (18 pixels) : sur les images reçues, une porte fait environ 24 pixels de haut, et un porteur de 36 pixels aurait été plus grand que les maisons.
La rue mesure 954 pixels : trois images côte à côte, de gauche à droite le pont, le quai, la fonderie et les maisons. Deux images voisines se chevauchent de 24 pixels, en fondu tramé, et un réverbère est planté sur chaque raccord. Le porteur avance d'environ 25 pixels par seconde.
Déroulé dans le jeu : départ devant les maisons, arrêt devant la fonderie de 6 à 12 s (il lève la tête à 7 s, une cloche grave sonne à 9 s, au début d'une mesure de la musique), arrivée sur le pont à 35 s, regard vers le haut à 36 s. Les fenêtres s'allument en deux groupes, à 3 s et à 7 s. La forge pulse, l'eau de la Sarre et du ruisseau coule, la cascade et le sapin du pont s'animent.
En attendant le plan 3, la marche passe directement à la fenêtre.

Plans de parallaxe, du fond vers l'avant :

| Plan | Contenu | Vitesse |
| --- | --- | --- |
| 1 | Ciel copper (une couleur par ligne) et étoiles | immobile |
| 2 | Collines, ruines du château sur l'éperon | 0,15 |
| 3 | Toits lointains, fenêtres | 0,4 |
| 4 | Rue, fonderie, quai, porteur | 1 |
| 5 | Gros flocons, lanternes | 1,6 |

- **0:10, crépuscule.** Ciel orange, rose et violet. Le château se découpe en violet sombre. La neige des toits prend le rose du couchant. Le porteur entre, le sapin sur l'épaule.
- **0:16, la fonderie de cloches.** Une grande vitrine en arc, une cloche dorée suspendue. Au fond, la forge pulse (cycle de couleurs). Le porteur s'arrête, lève la tête vers la cloche. Une cloche grave sonne une fois dans la musique. Il repart vers 0:26.
- **0:28, le quai de la Sarre.** L'eau coule (cycle de couleurs). Les reflets des fenêtres tremblent : chaque ligne de l'eau est décalée d'une onde (copper). Le ciel passe au bleu roi. Les étoiles apparaissent et scintillent. Les fenêtres s'allument une à une.
- **0:44, le pont.** La caméra ralentit au pied de la cascade. Le porteur s'arrête sur le pont et lève les yeux.

Le ciel suit trois clés, du haut vers l'horizon. La marche passe de l'une à l'autre :

| Clé | Couleurs |
| --- | --- |
| Crépuscule | `#221155` `#663399` `#ee4477` `#ff9933` |
| Entre chien et loup | `#110033` `#331166` `#882266` `#cc5544` |
| Nuit | `#000022` `#000044` `#112266` `#2233aa` |

### 3. La caméra monte (0:50, 8 s)

- **0:50.** La caméra monte le long d'une haute façade à colombages : fenêtres chaudes, appuis enneigés, flocons qui filent plus vite (la caméra monte). Les façades voisines défilent un peu moins vite.
- **0:55.** En haut, une grande fenêtre couverte de givre, éclairée de l'intérieur (givre ambré). Personne derrière. Fondu en tramage, pixel par pixel : on passe de l'autre côté de la vitre, sur le givre bleuté du plan 4.
  Vu du dehors, le quadrillage est à l'envers ; il tombe pile sur celui du dedans.

Le porteur a levé les yeux deux fois vers cette fenêtre : vide au plan 3, avec l'enfant au plan 5. Rien ne le souligne.

### 4. La fenêtre (0:58, 24 s)

- **0:58.** Le givre recule carreau par carreau (comme aujourd'hui). Pendant ce temps, les fenêtres de la ville s'allument une à une. La cascade coule, les guirlandes du sapin clignotent, les fumées des cheminées montent. La neige tombe derrière la vitre.
- **1:02.** Le porteur sort de derrière le montant, traverse le pont, s'arrête au pied de la cascade.
- **1:10.** Le garçon apparaît peu à peu en tramage, de dos, la main sur la vitre.
- **1:15.** Le reflet de son visage est dans la vitre, yeux ouverts. Il est apparu avec le garçon, au même rythme : c'est son reflet.
- **1:17.** Une grande étoile filante part du haut du ciel, plonge derrière la tour du château, passe derrière le sapin et disparaît derrière les toits.
- **1:18.** Dans le reflet, il ferme les yeux. Le vœu n'est jamais dit.
- **1:21.** Le porteur lève la tête vers la fenêtre.

### 5. Minuit (1:22, 26 s)

Douze coups, un toutes les deux secondes environ : le premier à 1:22, le douzième à 1:44.
Les coups tombent sur les temps forts de la musique ; c'est elle qui fixe l'écart exact.

- **1:22, premier coup.** Le reflet rouvre les yeux, avec un léger sourire.
- **1:24 à 1:27.** Le garçon s'efface. L'empreinte de sa main reste dans la buée.
- **Coups 2 à 12, les ondes.** Chaque coup fait trembler tout l'écran un court instant (les barres copper du début ont été retirées le 28 novembre 2026). La ville ondule derrière la vitre, ligne par ligne, puis se calme avant le coup suivant. Les montants, le givre et l'empreinte restent nets : seule la ville ondule.
- **Coups 5 à 12, le givre s'illumine (1:30 à 1:44).** Le givre repousse, des carreaux du bord vers le centre, et dans chaque carreau des bords vers le milieu. Dans les cristaux tournent deux bras en spirale, faits d'arcs or, magenta et turquoise (cycle de couleurs). Chaque coup en ajoute. Au douzième, la vitre est pleine.
- **1:44 à 1:48.** Les ondes se calment. Les couleurs s'éteignent en tramage : le givre redevient blanc. L'empreinte reste nette, sans givre.

### 6. Le titre dans le givre (1:48, 12 s)

- **1:39 à 1:47** (minutage du jeu). Un doigt écrit le titre dans la neige du grand carreau du centre, au-dessus de l'empreinte : la neige se creuse, fait des bourrelets, saute en grains et tombe sur le bois (depuis le 22 décembre 2026, [ouverture.md](ouverture.md)). Un petit son de doigt sur la vitre à chaque trait (fabriqué par calcul).
  À travers les lettres, on voit la nuit : le sapin clignote et la cascade coule encore.
- **1:56 à 2:00.** Le givre recouvre les lettres, puis l'empreinte. Noir. L'intro reprend au studio.

Titre provisoire : « This Old Dream », depuis le 28 novembre 2026 ; avant, « Noël à Saarburg » (voir les questions ouvertes de [conception.md](conception.md)).

## Palette

La nuit bleu roi de Monkey Island, avec les violets et le turquoise de Day of the Tentacle sur les ombres et les reflets. Plus de couleurs saturées que dans l'image actuelle.

| Rôle | Couleurs |
| --- | --- |
| Nuit et ciel | `#000022` `#110044` `#221166` `#2233aa` `#3355cc` |
| Ombres violettes | `#331144` `#552266` `#773399` `#9955bb` |
| Neige et givre | `#eeeeff` `#bbccff` `#8899ee` `#7766dd` |
| Reflets turquoise | `#44ccbb` `#88eedd` |
| Lumières | `#ffee88` `#ffcc33` `#ff9922` `#ee6611` `#aa3311` |
| Bois et accents | `#331111` `#552211` `#883322` `#dd2244` `#ff66aa` |

Couleurs qui tournent (cycle de couleurs) :

| Cycle | Couleurs |
| --- | --- |
| Cascade | `#2244bb` `#4466dd` `#66cccc` `#aaeeff` `#eeeeff` `#88ddee` |
| Guirlandes | `#ff2244` `#ffcc33` `#44ccbb` `#ff66cc` `#ffee88` |
| Forge | `#661111` `#aa3311` `#ee6611` `#ff9922` `#ffcc33` |
| Sarre | `#112277` `#1133aa` `#2244bb` `#3355cc` `#3388cc` |
| Givre illuminé | `#ffcc33` `#ff9922` `#dd3388` `#9955bb` `#44ccbb` `#88eedd` |
| Fumées | `#9988cc` `#7766aa` `#554488` `#443377` |

Répartition indicative pour l'écran de la fenêtre : une vingtaine de couleurs fixes, une douzaine qui tournent (cascade 5, guirlandes 4, fenêtres en 3 groupes qui s'allument l'un après l'autre).
Les fumées et l'étoile filante empruntent des couleurs existantes. Au plan 5, les couleurs de la cascade et des guirlandes passent au givre illuminé.

## La règle des couleurs, avec le copper

**Copper** : sur l'Amiga, un coprocesseur qui change des registres de couleur pendant le balayage de l'écran, d'une ligne à l'autre.

- 32 couleurs au plus sur chaque ligne de l'écran. **Depuis le 28 novembre 2026 : 256, comme sur l'Amiga 1200 (AGA).**
- Une couleur peut changer d'une ligne à l'autre : ciel en dégradé, barres de couleur, eau.
- Toutes les teintes restent des teintes Amiga : chaque canal est un multiple de 17. **Depuis le passage à l'AGA : toutes les teintes de 24 bits.**
- Les tests vérifient chaque ligne de chaque image d'écran.

## Fabrication

Dans l'ordre. Chaque étape se vérifie à l'œil avant la suivante.

1. Copper et cycle de couleurs dans le moteur. Les tests passent à 32 couleurs par ligne. **Fait le 28 novembre 2026** : cascade, sapin, étoiles et ciel de la fenêtre ; barres du studio.
2. La marche : couches en parallaxe, le porteur, le ciel qui tombe à la nuit. **Fait le 28 novembre 2026**, directement avec les images Gemini (la maquette par code n'a pas servi : les images sont arrivées avant).
3. La montée le long de la façade et le fondu en tramage. **Fait.**
4. La fenêtre allongée : allumage, fumées, étoile filante, nouveau minutage (`src/ouverture/sequence.ts`). **Fait.**
5. Minuit : ondes, barres, givre illuminé, titre dans le givre. **Fait.** Les barres ont été remplacées par un tremblement de l'écran (voir plus bas).
6. La musique : un module en six parties, calé sur le minutage. **Pas fait** : la musique a été retravaillée dans une autre session (« Sapin de Saarburg », en boucle) ; les douze coups suivent sa mesure (2,25 s), en bruitage.
7. Les images Gemini : prompts, formats et tailles dans [prompts-gemini.md](prompts-gemini.md). **Fait** : toutes sont dans le jeu.
8. Retours sur l'intro complète, le 28 novembre 2026. **Fait** :
   - passage à l'Amiga AGA (A1200) : 256 couleurs par ligne, 16 millions de teintes ; toutes les images reconverties en 200 couleurs, les animations reconnaissent leurs familles de teintes au lieu de couleurs exactes ;
   - la rue de la marche : un grand sapin décoré, sur une culée de pierre, cache chaque raccord entre deux images ; le porteur passe derrière ;
   - l'étoile filante part plus haut, plonge derrière la tour du château et derrière le sapin ;
   - à minuit, plus de barres copper : chaque coup fait trembler l'écran ;
   - de vraies cloches, enregistrées (domaine public), et la musique qui baisse pendant les douze coups.
9. Le porteur dessiné avec Canva (planche de sprites D1 de [prompts-gemini.md](prompts-gemini.md)), repris comme base de travail. **Fait le 28 novembre 2026** : six poses de 34 pixels de haut, dans la marche.
10. La marche refaite avec Canva, en morceaux. **Fait le 28 novembre 2026** : chaque maison est une image à part, posée sur un trottoir et un quai dessinés par le jeu ; plus aucun raccord d'images. Six plans de parallaxe : collines et château (0,12), toits (0,3), maisons dans la brume (0,55), la rue (1), les grands sapins (3) et les lanternes (1,6). La rivière longe toute la rue : elle reflète le ciel copper et les fenêtres allumées, en tremblant. Un garde-corps de fer passe devant les jambes du porteur.
11. La fenêtre et la façade refaites avec Canva. **Fait le 28 novembre 2026** : la vue sur Saarburg (cascade, sapin suspendu, pont, château en haut à droite) vient de Canva ; le bois de la fenêtre est dessiné par le jeu autour des carreaux, qui gardent leur place. La façade de la montée est une nouvelle maison à colombages, avec la grande fenêtre givrée sous le toit ; la caméra s'arrête dessus.

## À trancher plus tard

- Le studio : barres copper proposées par défaut.
- L'air de la marche : une composition nouvelle, ou « Leise rieselt der Schnee » (Eduard Ebel, 1895, domaine public).
- Le titre définitif, pour le plan 6.
- L'écran « Insère la disquette 1 » passe-t-il aussi aux nouvelles couleurs ?
