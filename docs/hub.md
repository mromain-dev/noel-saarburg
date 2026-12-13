# La chambre (le « hub »)

Le lieu d'où partent les niveaux. Demandé par Mathieu le 2 décembre 2026, avec six photos pour le contexte.
Ce document est le **design**. Le plan de programmation, étape par étape : [PLAN_HUB.md](../PLAN_HUB.md). Les niveaux et leur type de jeu : [mondes.md](mondes.md).

**Programmé le 13 décembre 2026, en maquette** (`src/hub/`, `src/scenes/ChambreScene.ts`, adresse terminée par `#chambre`) : la chambre, en images, grise à l'arrivée, neuf choses à toucher, le poste qui fait partir, le chat qui ramène à l'écran titre, le regard de trois secondes après chaque épreuve, la fenêtre à son heure, les jouets ouverts une fois le jeu fini. Voir « Ce que fait la maquette », à la fin. L'écran « À suivre » (`src/scenes/HubScene.ts`) reste celui de la fin.

**Pour Noël** ([PLAN_NOEL.md](../PLAN_NOEL.md)) : une chambre à huit choses, sans la boule à neige ni le micro, et un poste à trois répliques. Le juke-box et les jouets ouverts viennent après.

**Le 6 décembre 2026, le rôle de la chambre a changé** ([progression.md](progression.md)). La route est le fil rouge, avec une épreuve après chaque étape : on ne revient plus dans la chambre entre deux niveaux. Les parties « Les portes », « Partir, revenir » et « La partie gardée » sont refaites pour cela ; le lieu, l'écran, la fenêtre et ce qui bouge ne changent pas.

**Le 7 décembre 2026, la chambre perd ses couleurs.** Elle est en noir et blanc à l'arrivée, et reprend des couleurs à chaque halte finie : voir « Les couleurs qui reviennent ».

## Ce que Mathieu a dicté (décidé)

- **Une chambre d'enfant.** Deux lits d'enfant, un à gauche, un à droite. Entre eux, une fenêtre.
- **La fenêtre** donne sur un parc avec une balançoire. C'est une résidence au milieu d'autres.
- **Dans la chambre** : le chat en peluche ; un petit poste radio pour enfant, avec son micro ; une armoire contre un mur, du côté du lit de droite ; deux jouets.
- **Les deux jouets et le poste mènent aux niveaux du jeu.**
- **Le 6 décembre 2026** : pendant le jeu, on part par le poste, et la route mène aux épreuves. **Une fois le jeu fini, les jouets se touchent et mènent droit à chaque niveau.** Un jouet par épreuve : deux s'ajoutent, la toupie et la boule à neige.
- **La mission** : voyager à travers le temps (et les façons de jouer), retrouver l'enfant, le protéger, puis le libérer.
- **Tout se passe en hiver.**
- **Le 7 décembre 2026** : la chambre reprend des couleurs à chaque niveau réussi. Des meubles et des objets passent du noir et blanc à la couleur. Après chaque épreuve, un regard de trois secondes sur la chambre les montre revenir. **Le chat est sur le lit de droite.**
- **On se transporte vraiment ailleurs.** La pièce du premier niveau est une sorte de portail vers le monde de l'enfant et le passé. La chambre n'est pas dans la grande maison de Saarburg.

Tout le reste de ce document est **proposé par Claude** et attend l'avis de Mathieu. Les questions sont à la fin.

## Le lieu, d'après les photos

Les six photos ne sont pas dans le dépôt (voir « Les photos », plus bas). Ce qu'elles montrent :

1. **La résidence.** Un long bâtiment d'un étage, crépi blanc cassé. Toit d'ardoise sombre, une petite lucarne, des fenêtres de toit. Fenêtres à encadrement clair, volets roulants. Soubassement et tour de porte en grès rouge. Une porte grise à chevrons. Une allée de pavés, de l'herbe, un banc, un grand buisson nu. Soleil d'hiver, ciel bleu, ombres longues des arbres sur la façade.
2. **Le parc.** Vu à travers des arbres nus, derrière une clôture de piquets de bois. Une grande balançoire en rondins, deux sièges. Un toboggan, une cabane. Des feuilles mortes, du givre. Au fond, d'autres résidences blanches, une maison rose. Le soleil bas passe entre les branches.
3. **La balançoire, de près.** Deux pieds en A, une poutre, deux sièges au bout de leurs chaînes. Du bois verdi par la mousse. Des buissons nus, un banc, la clôture.
4. **Le poste radio.** Plastique blanc, une poignée en haut. Façade bleue, grille de haut-parleur à lames. Un cadran (FM et grandes ondes), deux curseurs orange. Un micro bleu au bout d'un fil noir en spirale.
5. **La navette.** Blanche, ailes en delta, verrière sombre, nez gris. Des canons et des missiles orange vif.
6. **Le dinosaure.** Vert, au long cou. Il porte sur le dos une grosse capsule d'argent, une bulle de verre au-dessus, de petites tuyères. Deux bonshommes à côté.

Dans le jeu : la chambre est à l'étage de la résidence. On est en 1986, sous la neige. Le trampoline de la photo est d'aujourd'hui : on ne le garde pas.

## Le passage

À la fin de la ville, Peter touche le vieux chat en peluche ([ville.md](ville.md)). L'éclat, le blanc, le noir. Puis :

1. Un coup de cloche, au loin. La cloche est le bruit du voyage dans le temps, dans tout le jeu ([conception.md](conception.md)).
2. La chambre sort du blanc, en tramage, de la fenêtre vers les bords (trois secondes). Elle est en noir et blanc ; dehors, la nuit est en couleur.
3. Le chat est posé sur le lit de droite. Il est **tout neuf** : le poil propre, les deux oreilles droites. Dans la pièce de la ville, il était vieux et usé. C'est ainsi qu'on sait qu'on a changé d'époque. Aucun texte ne le dit. Il est en couleur, seul dans la chambre grise.
4. Le journal écrit deux lignes. Le poste grésille : il appelle.

Le chat est la porte entre les deux époques. Le toucher dans la chambre ramène au présent (à l'écran titre). La partie est gardée.

**On ne voit pas Peter.** La chambre est vue par ses yeux, comme la ville et la pièce. Le curseur est sa main. On ne sait donc pas s'il y est grand ou petit.

## L'écran

![La maquette de la chambre](hub-maquette.png)

La maquette est dessinée par code (`node --no-warnings scripts/maquette-chambre.ts`). Elle montre la mise en page, pas le dessin final : les images viendront de Canva ou de Gemini. Une première image existe déjà : voir « L'ébauche », plus bas.

Comme la pièce de la ville : l'image occupe le haut de l'écran (320 × 224). En bas, une bande de deux lignes pour le journal.

![Les huit choses à toucher](hub-zones.png)

Dix choses à toucher, de gauche à droite. C'est l'ordre du curseur, et des touches 1 à 9, puis 0. Les rectangles sont ceux de la maquette (qui n'a pas encore la toupie ni la boule à neige) : ils seront relevés à nouveau sur l'image finale.

| N° | Chose | Rectangle (x, y, largeur, hauteur) | Rôle |
| --- | --- | --- | --- |
| 1 | Le lit de gauche | 4, 108, 106, 92 | À regarder. |
| 2 | La toupie (nouvelle) | sur le tapis, devant le dinosaure (proposé) | Les étangs gelés. |
| 3 | Le dinosaure | 96, 158, 58, 46 | La plaine. |
| 4 | La boule à neige (nouvelle, proposée) | sur le coffre, à gauche du poste (proposé : la lampe prend toute la table de chevet) | Le chalet. |
| 5 | Le poste radio | 142, 96, 40, 40 | La route. La voix de l'enfant. Dans son gros plan, le micro : le relais. |
| 6 | La fenêtre | 112, 20, 96, 80 | À regarder : le parc, l'heure. Le parc. |
| 7 | La navette | 162, 172, 68, 34 | L'évasion. |
| 8 | Le lit de droite | 206, 108, 56, 84 | À regarder. Le chat est dessus. |
| 9 | Le chat en peluche | 222, 124, 28, 38 | Le retour au présent : quitter, partie gardée. |
| 0 | L'armoire | 262, 6, 58, 202 | Fermée. Voir « Questions ». |

Quand deux rectangles se recouvrent, l'objet passe avant le meuble : le chat avant le lit, la navette avant le lit de droite.

**Le décor** : papier peint des années 80, parquet, un tapis rond. Deux lampes de chevet, lumière dorée (éteintes jusqu'à la plaine, voir « Les couleurs qui reviennent »). Sous la fenêtre, un coffre à jouets : le poste est posé dessus. Une guirlande de Noël autour de la fenêtre. Au mur, deux affiches sans lettres : une fusée, un dinosaure. Elles annoncent les jouets.

**Les couleurs** : la chambre est chaude et vive, à l'inverse de la pièce froide et bleue de la ville. Roses et violets au mur, turquoise des rideaux, bleu et rouge des couettes, or des lampes. Dehors, la nuit bleu roi. C'est la palette voulue par la conception. C'est la chambre du jeu fini : à l'arrivée, elle est en noir et blanc (voir « Les couleurs qui reviennent »).

## Les portes

Refait le 6 décembre 2026. Dans le code : `JOUETS`, `etatDuJouet` et `heure` (`src/jeu/progression.ts`).

Huit choses mènent à une halte : le chat, le poste, le micro (dans le gros plan du poste), la boule à neige, la toupie, le dinosaure, la navette, la fenêtre. Chacune est dans l'un de ces quatre états :

| État | Quand | À l'écran | Quand on la touche |
| --- | --- | --- | --- |
| **Endormie** | Sa halte n'est pas faite. | L'objet est là, immobile, en noir et blanc. | Une ligne dans le journal. On ne part pas. |
| **Elle appelle** | Le poste, tant que le jeu n'est pas fini. | Il grésille, son cadran s'allume, son aiguille tremble. | Le gros plan, la voix. « Tourner le bouton » reprend le fil où on l'a laissé. |
| **Éveillée** | Sa halte est faite, le jeu n'est pas fini. | Elle a repris ses couleurs et porte sa trace. | Une ligne dans le journal. On ne rejoue pas encore. |
| **Ouverte** | Le jeu est fini. | Comme éveillée. | On part pour sa halte. |

**Pendant le jeu, une seule chose à faire : le poste.** La chambre guide sans un mot. Le chat, lui, ramène au présent (à l'écran titre).

| Chose | Mène à | Sa trace |
| --- | --- | --- |
| Le chat | la ville (le jeu fini) | |
| Le poste | la route, les cinq étapes d'affilée | le cadran reste allumé |
| Le micro | le relais | il est décroché, posé sur le coffre |
| La boule à neige | le chalet | il neige dans la boule ; la fenêtre du petit chalet est dorée |
| La toupie | les étangs gelés | elle tourne encore, tout doucement |
| Le dinosaure | la plaine | il est couché, il dort |
| La navette | l'évasion | elle est sur le rebord de la fenêtre, le nez vers le parc |
| La fenêtre | le parc | elle est ouverte |

**La fenêtre suit la nuit de l'enfant** :

| Avancement | La fenêtre |
| --- | --- |
| À l'arrivée | la nuit de Noël, il neige |
| Le chalet fait | la nuit claire, la lune |
| La plaine faite | l'aube |
| L'évasion faite | le matin de Noël |

## Les couleurs qui reviennent

Décidé par Mathieu le 7 décembre 2026 : **la chambre reprend des couleurs à chaque niveau réussi.** Des meubles et des objets passent du noir et blanc à la couleur.
Le reste de cette partie est **proposé par Claude**, à juger sur l'image.

![La chambre qui reprend ses couleurs](hub-couleurs.png)

L'image est l'ébauche de Canva, grisée par code (`node --no-warnings scripts/maquette-chambre.ts`). La toupie et la boule à neige y sont dessinées par code, en attendant leur image. Les traces des jouets n'y sont pas.

**Le principe.**

- À l'arrivée, la chambre est grise. Deux choses seulement ont leurs couleurs : la vue par la fenêtre, et le chat.
- **La route** compte le temps de l'adulte : elle colore le cadre de la chambre, une étape à la fois, du sol vers les murs.
- **Chaque épreuve** se passe dans le monde de l'enfant : elle colore son jouet, et une chose qui va avec ce que l'enfant reçoit ([progression.md](progression.md), « Les gestes »).
- **Dehors reste en couleur**, à son heure. Dedans, le gris recule.
- Au matin de Noël, tout est en couleur : c'est la chambre chaude et vive de la conception.

| Halte finie | Ce qui reprend ses couleurs | Pourquoi (entre nous, jamais dit) |
| --- | --- | --- |
| La ville | le chat | Il est la porte entre les deux époques. Gris de nature : ses yeux jaunes brillent seuls dans la chambre grise. |
| Route 1 (2026) | le parquet | Le sol d'abord : Peter est en route. |
| Le relais | le poste et son micro | Être entendu. |
| Route 2 (2016) | le coffre, les deux tables de chevet | |
| Le chalet | la boule à neige, le lit de droite, où dort le chat | Avoir chaud, être bordé : la couette rouge. |
| Route 3 (2006) | l'armoire | |
| Les étangs | la toupie, le tapis | Le droit de jouer : le tapis est le coin des jeux. |
| Route 4 (1996) | l'affiche du dinosaure | Elle annonce la plaine. |
| La plaine | le dinosaure, les deux lampes, qui s'allument | Une nuit sans peur : une veilleuse. |
| Route 5 (1986) | le papier peint, l'affiche de la fusée | Peter a rattrapé l'année de l'enfant : les murs reviennent. L'affiche annonce l'évasion. |
| L'évasion | la navette | Être libre. |
| Le parc | la fenêtre, ses rideaux, la guirlande, le lit de gauche | Ne plus être seul : l'autre lit. La guirlande s'allume : c'est Noël. |

**Le gris aide à jouer.** Une chose grise dort ; une chose en couleur est éveillée. Le jeu fini, tout est en couleur et tout s'ouvre. La rampe de teintes chaudes prévue avant pour un jouet éveillé n'a plus lieu d'être : la couleur suffit.

**Le poste qui appelle** est gris jusqu'au relais. Son cadran allumé et ses ondes dorées sont des effets : ils restent en couleur. C'est la seule lumière de la chambre grise : elle mène le joueur au poste.

**Le regard après chaque épreuve** (décidé par Mathieu le 7 décembre 2026). Pendant le jeu, on ne revient pas dans la chambre ([progression.md](progression.md)). Alors, après chaque épreuve : la cloche, puis la chambre trois secondes, sans commandes. La chose de la route, puis le jouet de l'épreuve, reprennent leurs couleurs. Le noir, puis la route.

- Après le parc, le regard montre la dernière couleur, puis la fin.
- Une épreuve sautée (pas encore programmée) n'a pas de regard : ses couleurs se voient au regard suivant, ou avec CONTINUER.
- Tant que la chambre n'existe pas, le passage saute le regard.

**Dans le jeu.**

- **La carte des choses** : une image de la taille de la chambre, qui dit à quelle chose appartient chaque pixel. Elle se relève sur l'image gardée, comme les formes de la maquette (`MEUBLES`, dans `scripts/maquette-chambre.ts` ; contrôle : `essais/hub/couleurs-formes.png`). Les jouets sont des lutins : ils se grisent seuls.
- **Le gris** : la clarté de chaque teinte de la palette, en 32 gris, par une table de correspondance. Le décor garde 200 couleurs : avec 32 gris, la ligne en compte 232 au plus, sous les 256.
- **Le retour d'une couleur** : en tramage, de la chose vers ses bords (aucune teinte nouvelle), ou en fondu de palette, comme l'Amiga. Un gris pur, ou un gris un peu bleu, comme une photo de nuit. Tout cela se compare en brouillons ([effets.md](effets.md)).
- **La liste des retours** va à côté de `JOUETS` (`src/jeu/progression.ts`) : chaque halte finie, ses choses en couleur. Un test vérifie que chaque chose revient une fois, et que tout est en couleur à la fin.

## La fenêtre et les quatre heures

![La fenêtre aux quatre heures](hub-heures.png)

La fenêtre est l'horloge de l'aventure. Les épreuves racontent une seule nuit, celle de l'enfant ([progression.md](progression.md), « Deux temps ») : la fenêtre la suit.

| Heure | Le ciel (copper, une teinte par ligne) | Le parc |
| --- | --- | --- |
| 0. La nuit de Noël | bleu roi | Il neige. Le lampadaire est allumé. Des fenêtres s'allument et s'éteignent dans les résidences. |
| 1. La nuit claire | bleu nuit profond, la lune, des étoiles | La neige a cessé. Tout est blanc et net. |
| 2. L'aube | violet, rose, orange | Les fenêtres sont éteintes. Le lampadaire s'éteint. |
| 3. Le matin de Noël | bleu clair | Le soleil bas passe entre les branches, comme sur la photo. Des ombres longues sur la neige. |

**Comment.** Une seule image du parc, dessinée de jour. Le ciel est fait par le copper. Les trois autres heures sont des tables de correspondance : chaque teinte de la palette a sa teinte de nuit, de nuit claire, d'aube. Aucune teinte hors palette n'entre dans la ligne. C'est la méthode des voiles ([effets.md](effets.md)).

**La balançoire** a deux sièges. Ils bougent un peu dans le vent, chacun à son rythme. Au matin de Noël, l'un des deux se balance plus fort que l'autre, comme si quelqu'un venait d'en descendre.

## Ce qui bouge

Selon les règles de [effets.md](effets.md) : des brouillons d'abord, puis l'œil.

| Quoi | Comment |
| --- | --- |
| La neige derrière la vitre | `src/gfx/neige.ts`, découpée par la fenêtre. Elle tient sur le rebord, sur la poutre de la balançoire et sur la clôture (`sol(x)`). |
| Les sièges de la balançoire | Un lutin, trois poses (au repos, penché d'un côté, de l'autre). |
| Les fenêtres des résidences, le lampadaire | Cycle de couleurs (`src/gfx/cycle.ts`). |
| La guirlande autour de la fenêtre | Cycle de couleurs, quatre teintes qui tournent. Éteinte et grise jusqu'au parc. |
| Les deux lampes de chevet | Un halo qui tremble d'un cran, comme la bougie de la pièce. Allumées après la plaine. |
| Le cadran du poste | Il s'allume par cycle. Éveillé, son aiguille tremble. |
| Le chat | Il cligne des yeux, comme dans la pièce. |
| Une chose qui reprend ses couleurs | En tramage, ou en fondu de palette, une seconde environ. Brouillons à comparer. |
| Rare, tiré au hasard à graine | Une étoile filante à la fenêtre. Un siège qui bouge sans vent. Un petit bruit dans l'armoire. |

## Le poste, de près

Toucher le poste ouvre un gros plan (320 × 160, comme les gros plans des habitants). En bas, le texte.

- **La voix de l'enfant.** Elle s'écrit lettre à lettre, avec le moteur des dialogues (`src/jeu/dialogue.ts`). Peter répond dans le micro. L'enfant dit « tu ». Il n'a pas de nom : le cartouche dit « La voix ».
- **À l'arrivée**, la voix est hachée par le grésillement : des mots manquent, remplacés par des points. Après le relais, elle est nette.
- **Elle donne la mission**, à sa façon d'enfant. Son ton suit le fil : elle a peur, puis elle guide, puis elle plaisante ([progression.md](progression.md), « Vécu, jamais dit »).
- **Partir** : la dernière réponse, « Tourner le bouton », reprend le fil : la route, à l'étape où on en est, ou l'épreuve en cours.
- **Le micro** : le jeu fini, « Prendre le micro » mène au relais.
- Ce gros plan est le même que celui du relais ([relais.md](relais.md)) : un seul code pour les deux.
- **Le juke-box** (proposé) : le cadran du poste permet de réécouter les musiques déjà entendues. La conception prévoit un juke-box ; [ecran-titre.md](ecran-titre.md) ne savait pas où le mettre. Un poste radio est sa place.

Aucune lettre sur le poste : ni marque, ni « FM ». Le cadran est fait de traits.

## Partir, revenir

Refait le 6 décembre 2026.

**Partir, pendant le jeu.** On touche le poste, on tourne le bouton. L'éclat blanc gagne l'écran, comme pour le chat. Un coup de cloche. La halte en cours commence : c'est le passage du fil qui s'en charge (`src/scenes/fil.ts`, lot 1 de [PLAN_FIL.md](../PLAN_FIL.md)), avec sa disquette si c'est une épreuve.

**Partir, le jeu fini.** On touche une chose ouverte. Elle grandit en trois paliers, l'éclat, la cloche, la disquette de son épreuve, puis l'épreuve.

**Revenir.** Pendant le jeu, on ne revient dans la chambre que par CONTINUER, à l'écran titre. Le jeu fini, chaque halte rejouée ramène à la chambre : le noir, un coup de cloche, la chambre au matin.

**Tant qu'une halte n'existe pas** : le fil la saute. Le jeu fini, son jouet reste endormi.

**La défaite** dans une halte : l'écran « Guru Meditation », puis reprise dans la halte. On ne perd jamais dans la chambre.

## La partie gardée

Faite le 6 décembre 2026 (`src/jeu/progression.ts`, `src/jeu/sauvegarde.ts`) : la halte en cours, gardée dans le navigateur à chaque halte finie.
L'écran titre gagne le choix CONTINUER (lot 1 de [PLAN_FIL.md](../PLAN_FIL.md)). Il mène à la chambre dès qu'elle existe ; avant, droit à la halte en cours. JOUER repart de la bouteille.
Plus tard, un mot de passe par épreuve, façon Lotus, pourra dire la même chose : la conception les veut en blagues entre frères. Ils sont à écrire par Mathieu.

## Les commandes

Les mêmes que dans la pièce de la ville (`src/input/actions.ts`).

| | Choisir | Toucher |
| --- | --- | --- |
| Clavier | flèches gauche et droite (ou Q et D, A et E) | Espace, Entrée ; 1 à 9 et 0 directement |
| Manette | croix ou stick | bouton du bas |
| Souris, doigt | | toucher la chose |

Le curseur : quatre coins dorés qui clignotent, comme dans la pièce. À l'arrivée, il est sur le poste.

## Les textes

Le jeu dit « tu ». Aucun prénom, aucune marque. Une ligne fait 53 lettres au plus.

| Moment | Ligne du journal |
| --- | --- |
| L'arrivée | « Une chambre. Deux lits. Dehors, il neige sur le parc. » |
| L'arrivée, ensuite | « Sur le coffre, un petit poste grésille. » |
| Le lit de droite | « Un petit lit. La couette est encore tiède. » |
| Le lit de gauche | « Un autre lit, tout pareil. Il est fait au carré. » |
| Le chat | « Le chat en peluche. Il a l'air tout neuf. » |
| Le chat, une seconde fois | « Tu le prends dans tes bras. » (puis le retour) |
| La fenêtre, la nuit | « Un parc sous la neige. Une balançoire, deux sièges. » |
| La fenêtre, le matin | « Le soleil se lève sur le parc. La fenêtre s'ouvre. » |
| Le dinosaure endormi | « Un dinosaure. Sur son dos, une cabine vide. » |
| La navette endormie | « Une navette blanche. Personne aux commandes. » |
| L'armoire | « Une grande armoire. Elle est fermée à clé. » |
| La toupie endormie | « Une toupie. Elle attend qu'on la lance. » |
| La boule à neige endormie | « Une boule de verre. Dedans, un chalet, sans neige. » |
| Un jouet éveillé | « Il a l'air content. » |
| Un objet s'éveille | « Quelque chose a bougé sur le tapis. » |

## Le son

- **La musique** : un morceau nouveau, `music/la-chambre.mod`, composé par code. Une boîte à musique, douce, en majeur : le glockenspiel de ST-02, déjà jugé ([composer.md](composer.md)), sur une basse ronde. Elle reprend en berceuse quelques notes du thème du jeu. À lire avant : [composer.md](composer.md).
- **Les bruitages**, calculés (`src/audio/audio.ts`) : le grésillement du poste (plus fort quand le curseur est dessus), le vent derrière la vitre, étouffé (`audio.vent` existe), le grincement de la balançoire, le petit son d'un objet qui s'éveille. La cloche du passage existe déjà (`assets/bruitages/`).

## Les images

Toutes sur une seule palette, celle de la chambre : c'est la règle. Prompts : partie M de [prompts-gemini.md](prompts-gemini.md).

| Image | Taille dans le jeu | Fond | Remarque |
| --- | --- | --- | --- |
| La chambre | 320 × 224 | décor complet, vitres en magenta | sans jouet ni peluche ; fixe la palette |
| Le parc | environ 96 × 80 | ciel magenta | dessiné de jour ; les heures par tables |
| Le poste, le dinosaure, la navette | environ 26 × 18, 56 × 44, 64 × 44 | magenta | une planche, trois objets |
| Les traces : micro décroché, dinosaure couché | mêmes tailles | magenta | une seconde planche |
| Les sièges de la balançoire | environ 8 × 20 chacun | magenta | trois poses |
| Le chat, tout neuf | 22 × 33 | magenta | d'après `chat-peluche.jpg`, yeux ouverts et fermés |
| Le poste en gros plan | 320 × 160 | décor complet | sa palette à lui |

Chaque image a un remplacement dessiné par code, comme dans la ville : une étape n'attend jamais une image.

### L'ébauche du 2 décembre 2026

![L'ébauche de l'écran](hub-ebauche.png)

La chambre, le parc et la planche des trois objets ont été faits avec Canva, sans photo jointe, chacun au premier essai (`assets/sources/hub-chambre-canva.png`, `hub-parc-canva.png`, `hub-jouets-canva.png` ; prompts M1, M2, M3). Sur l'ébauche, ils sont réduits à la taille du jeu. Le chat est encore dessiné par code, et les sièges de la balançoire manquent.
**Elles ne sont pas gardées d'office** : Mathieu les juge à l'œil.

Pour la revoir :

```sh
npm run images -- assets/sources/hub-chambre-canva.png essais/hub/chambre --hauteur 224 --total 200 --fixes "#eeeeff,#ff00ff"
node --no-warnings scripts/maquette-chambre.ts   # écrit docs/hub-ebauche.png
```

Avec `--vote 1`, les bords sont plus nets et le grain plus fort : à comparer à l'œil ([effets.md](effets.md)).

Ce que l'ébauche apprend :

- **La mise en page tient.** Les deux lits, la fenêtre au milieu, le coffre dessous, le tapis vide, l'armoire à droite, les deux affiches : tout y est.
- **La fenêtre** (refaite le 2 décembre 2026, à la demande de Mathieu) : large et fermée, à deux battants. Les vitres vont de x 119 à 188 et de y 12 à 83 : le parc se voit dans 70 × 72 pixels, la balançoire au milieu, les résidences derrière. Le premier essai, à la fenêtre ouverte et étroite (32 pixels de parc), est gardé pour mémoire : `assets/sources/hub-chambre-canva-essai1.png`.
- **Le parc est juste** : la balançoire sans ses sièges, les résidences blanches au toit d'ardoise, la maison rose, la clôture de piquets, le banc. Sur l'ébauche, il est assombri d'un seul calcul pour la nuit ; dans le jeu, ce sera une table dans la palette.
- **Le coffre est juste sous la fenêtre.** Le poste doit donc être petit (environ 26 × 18), sinon il cache le parc. Autre place possible : par terre, devant le coffre.
- **Le poste de Canva est couché**, plus large que haut ; celui de la photo est debout. À refaire avec Gemini et la photo si Mathieu veut le vrai.
- **Le dinosaure et la navette se lisent bien** à 56 et 64 pixels de large. Sans photo, ils restent loin des vrais jouets : c'est voulu pour les droits, mais la photo jointe à Gemini les rapprochera du souvenir.
- **Le papier peint est crème, à petits motifs**, pas rose et violet. C'est chaud et gai. Si Mathieu veut les violets de la conception, on le redemande.
- **Sur la seconde image**, l'affiche du dinosaure montre un dinosaure debout sur deux pattes, pas celui au long cou ; les couettes ont toutes deux des étoiles ; le tapis est aux couleurs de l'arc-en-ciel.
- **Les rectangles des huit choses** sont à relever sur l'image gardée.

Sur l'ébauche, les objets et le parc sont réduits par une simple moyenne, sans palette, et un liseré violet reste au bord des battants : la vraie conversion (`npm run couches`, étape 3 du plan) sera plus nette.

### Les photos

Les six photos de Mathieu ne sont pas dans le dépôt : il est public. Trois viennent de petites annonces ou d'autres sites (le poste, la navette, le dinosaure) : elles ne sont pas à nous. Les trois autres montrent la résidence et son parc.
Pour refaire une image avec Gemini, Mathieu joint la photo qu'il a gardée : le prompt dit laquelle.

## Les droits

Le poste, la navette et le dinosaure sont de vrais jouets, de vraies marques. On fait comme pour les jeux : on reprend le souvenir, pas la marque.

- Aucun nom de marque dans le jeu, ni sur les images, ni dans les textes. Aucun logo, aucune lettre, aucun drapeau.
- Les images sont redessinées, pas décalquées : une navette blanche aux canons orange, un dinosaure vert qui porte une capsule, un poste blanc et bleu.
- Ils se reconnaissent à l'œil, comme le chat. C'est assez pour deux frères.
- Le poste suit la photo du vrai jouet depuis le 13 décembre 2026 (Mathieu) : debout, le cadran en haut, la grille en bas. La photo sert de modèle à Gemini et ne va pas dans le dépôt. Le gros plan (M7) d'abord, puis le poste de la chambre et sa trace (M8), qui remplacent ceux de la première planche.

## Questions pour Mathieu

Une réponse se reporte plus haut, puis se retire de la liste.

- **La toupie et la boule à neige** : deux jouets de plus, un par épreuve nouvelle. Y avait-il dans cette chambre un autre objet qui ferait mieux l'affaire ?
- **L'armoire** : pour l'instant, elle est fermée à clé et ne sert à rien. Trois pistes : elle reste un simple meuble ; elle s'ouvre à la fin sur le juke-box ou sur un bonus ; elle range les souvenirs rapportés des niveaux (musiques, mots de passe).
- **Les deux lits** : à qui sont-ils ? Le jeu ne le dira pas, mais le dessin peut le montrer (une couette, un objet posé). Cela touche la question « Mathieu dans le jeu ? » ([conception.md](conception.md)).
- **La chambre et le chalet** : la lettre dit que l'enfant vivait dans un chalet avec son grand-père. La chambre est dans une résidence. Proposé : la chambre est le monde de l'enfant, hors de l'histoire de la lettre ; on ne l'explique pas.
- **Où est la résidence ?** Son nom doit-il se deviner quelque part (une vue, un détail), ou rester secret ?
- **Tes trois photos** (la résidence, le parc, la balançoire) : veux-tu les mettre dans `assets/sources/`, comme celle du chat ? Le dépôt est public.
- **D'autres souvenirs de cette chambre** : une couette, une affiche, un tapis, une lampe, un bruit. Ils passent avant mes idées.
- **L'heure à l'arrivée** : la nuit de Noël, sous la neige. Ou le jour ?
- **Les couleurs qui reviennent** : la liste est à changer à ta guise. Une couleur de ton souvenir (une couette, un tapis) passe avant mes idées. Proposé : le lit du chat (à droite) revient au chalet ; l'autre lit, en dernier, au parc. Cela touche la question des deux lits.
- **Voit-on Peter ?** Proposé : non, comme dans la ville.

## Ce que fait la maquette (13 décembre 2026)

Pour essayer : `?test&halte=chambre#chambre` (l'arrivée), `halte=route-4` (après les étangs), `halte=fin` (le jeu fini). La halte de l'adresse devient la partie gardée.

- **En images** depuis le même jour (`src/hub/images.ts`, `assets/hub/`) : la chambre de Canva, le parc derrière ses vitres, teinté à son heure, le poste, le dinosaure, la navette et le chat des planches, le dinosaure couché de la planche des traces. La toupie, les sièges de la balançoire et le ciel restent dessinés par code. `?dessins` dans l'adresse montre l'ancienne chambre, toute par code. Pour refaire les images : `npm run images -- assets/sources/hub-chambre-canva.png assets/hub/chambre --hauteur 224 --total 200 --fixes "#eeeeff,#ff00ff"`, puis `node --no-warnings scripts/chambre-images.ts`.
- **Neuf choses**, touches 1 à 9 : le lit de gauche, la toupie, le dinosaure, le poste, la fenêtre, la navette, le lit de droite, le chat, l'armoire.
- **Le poste**, sans gros plan : un premier appui, la voix écrit une ligne dans le journal (hachée avant la fin de l'étape 1, nette ensuite) ; un second, « Tu tournes le bouton », l'éclat blanc, la cloche, et la halte en cours. Devant une épreuve, sa disquette d'abord.
- **CONTINUER**, à l'écran titre, mène à la chambre dès que la ville est finie.
- **Le regard** : après chaque épreuve, la cloche, la chambre trois secondes, et ce qui a été rendu depuis le regard d'avant reprend ses couleurs en fondu (`retoursDuRegard`). Après la dernière épreuve aussi, avant la fin.
- **Les traces** : la toupie a un reflet qui tourne, le dinosaure est couché, la navette est sur le rebord, les lampes brûlent, la guirlande clignote.
- **Le jeu fini** : la chambre au matin, tout en couleur. La toupie, le dinosaure, la navette et le chat mènent à leur halte ; le poste, à la route entière. Une halte rejouée ramène à la chambre.
- **Une étrangeté, proposée** : tant que les lampes sont éteintes, quelques flocons tombent dans la chambre, très lentement, et fondent avant le parquet. La plaine faite, les lampes s'allument et il ne neige plus dedans. À juger à l'œil.

## À faire

Voir [PLAN_HUB.md](../PLAN_HUB.md). Il reste : les images à juger par Mathieu, la carte des choses à relever plus finement (les formes viennent de la maquette), la toupie et les sièges en images, le poste debout d'après la photo (M8), le gros plan du poste et ses trois répliques, la musique (`music/la-chambre.mod`), les bruits (le vent étouffé, la balançoire), le retour d'une couleur comparé en brouillons, la manette à l'écran pour le doigt (on touche les choses, comme dans la pièce de la ville). Les lignes de la voix dans le poste sont provisoires : à écrire par Mathieu.
