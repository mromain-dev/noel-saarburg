# La ville, la nuit (premier niveau)

Peter vient de lire la lettre. Il cherche dans Saarburg la grande maison où l'enfant était enfermé.
Vue subjective, case par case. Le plan complet, ses étapes et les choix de Mathieu : [PLAN_LEVEL_1.md](../PLAN_LEVEL_1.md).

Où on en est : **les six étapes sont faites, et la musique** (plan, partie 4). Le niveau se joue du quai jusqu'au chat en peluche ; il suit la lettre de la bouteille et passe la main au fil du jeu (la route, puis « À suivre »). On parle aux trois habitants ; les corbeaux et le chien gardent le chemin. On se promène dans la ville vide, au clavier, à la manette ou au doigt ; on fait des boules de neige, on fouille le nid, on ouvre la porte de la cour avec la clé, on relit la lettre. On y arrive après la lettre de la bouteille, ou directement par l'adresse terminée par `#ville`, comme les autres écrans (voir [ecran-titre.md](ecran-titre.md)), ou par `?ville` (avec `?test&ville` pour les essais automatiques).

## La carte

16 × 12 cases, écrite en texte dans `src/ville/carte.ts`. x va vers l'est, y vers le sud.

```
    x 0123456789012345
 y 0  ################
   1  #####.#######N##
   2  #####.#######.##
   3  #*##...######.##
   4  #.............##
   5  ~~~#X#~....*####
   6  ~~~###~....#####
   7  ~~~##E~##.*#####
   8  ~~~##P.##.######
   9  ~~~##.....######
  10  ~~~#############
  11  ################
```

| Signe | Case | On y entre ? |
| --- | --- | --- |
| `.` | rue | oui |
| `#` | façade | non |
| `~` | eau (la Sarre, la cascade) | non |
| `P` | porte de la cour | seulement ouverte (avec la clé) |
| `X` | porte condamnée de la grande maison | jamais |
| `*` | tas de neige | non : on se met devant pour prendre de la neige |
| `N` | nid des corbeaux | non : on se met devant pour le fouiller |
| `E` | la pièce de l'enfant | oui, par la porte de la cour |

Une seconde grille, de même taille, nomme les lieux :

```
    x 0123456789012345
 y 1       f       h
   2       f       h
   3   q  ppp      h
   4   qqqpppmmmmhhh
   5      g  mmmmh
   6         mmmm
   7       e   rm
   8       kk  r
   9       kkcrr
```

`q` quai, `p` pont, `f` rue de la fonderie, `m` place du marché, `h` rue haute, `g` grande maison (sa porte condamnée), `r` ruelle, `c` la case du chien, `k` cour, `e` la pièce.

### Ce que la carte raconte

- **Le départ** : sur le quai, en (1, 4), face à l'est. La Sarre longe le quai au sud ; on ne passe pas.
- **Le pont** passe au-dessus de la cascade. Au nord, la rue de la fonderie et le fondeur au fond. Au sud, la porte condamnée de la grande maison.
- **La cascade** (`~` en x = 6) tombe entre la grande maison et la place. La pièce de l'enfant (`E`) est juste à côté : sa fenêtre donne sur la cascade. C'est la maison de la fenêtre de l'intro.
- **La place** : quatre cases sur trois, la marchande, un tas de neige au sud.
- **La rue haute** part de la place vers l'est, puis monte au nord jusqu'au nid. Un tas de neige en chemin.
- **La ruelle** descend de la place, puis tourne à l'ouest. Sa dernière case, en (7, 9), est celle du chien : le seul passage vers la cour.
- **La cour** est derrière la grande maison. Sa porte (`P`) mène à la pièce, seul accès.

## L'état de la partie

`EtatDeLaVille` (`src/ville/etat.ts`) tient toute la partie, en données simples :

- la case de Peter (`x`, `y`) et sa direction (`nord`, `est`, `sud`, `ouest`) ;
- sa vie, de 0 à 12 (`VIE_MAX`) ;
- le mode : `marche`, `lettre` (la lettre relue en plein écran), `dialogue`, `piece`, `defaite`, `fini` ;
- les drapeaux de ce qui a eu lieu : `porteDeLaCourOuverte`, `nidFouille`, `nidGarde` (un corbeau garde le nid : posé par les corbeaux à l'étape 5), `maisonSituee` (la marchande a lu la lettre), `cleDonnee` (le fondeur a donné la clé) ;
- le dialogue en cours (`dialogue` : l'habitant, le nœud, les pas depuis le début de la réplique, la réponse sous le curseur) ;
- le temps du monde (`temps`, en pas fixes) : il n'avance qu'en mode `marche` ; les ennemis le suivent ;
- les ennemis (`ennemis` : trois corbeaux et le chien), la boule de neige lancée (`boule`), l'éclair rouge du coup reçu (`eclair`), le nombre de défaites (`defaites`, écrit dans le numéro de l'écran « Guru Meditation ») ; le drapeau `chienCalme` ;
- le journal, en lignes de 53 lettres au plus ;
- l'inventaire (`src/jeu/inventaire.ts`) et le curseur des objets à la manette (`curseur`) ;
- la graine du hasard (au départ, `25121986`) et le compteur de pas fixes.

`etatDeDepart()` rend un état neuf à chaque appel. Le hasard passe par `generateur(graine)` (`src/core/hasard.ts`), commun à tout le jeu ; la neige de l'ouverture le réexporte.

Pendant un pas, l'état garde aussi le glissement en cours (`mouvement` : le pas fait et les pas fixes écoulés) et un déplacement demandé pendant ce glissement (`enAttente`). Ces deux champs ont été ajoutés à l'étape 2 : sans eux, une partie rejouée ne donnerait pas le même résultat.

## Fonctions de la carte

- `caseEn(x, y)` : le type de la case ; hors de la carte, une façade.
- `lieuEn(x, y)`, `casesDuLieu(lieu)` : les lieux nommés.
- `franchissable(etat, x, y)` : rue et pièce, oui, sauf la case d'un habitant, et celle du chien tant qu'il n'est pas calmé ; porte de la cour, si elle est ouverte ; le reste, non.
- `PLACES_DES_HABITANTS`, `habitantEn(x, y)` : la marchande en (7, 6), au coin sud-ouest de la place, loin du sapin ; le fondeur en (5, 1), devant sa fonderie ; le veilleur en (6, 3), sur le pont. Aucune de ces cases ne coupe un chemin.
- `DEPART`, `CASE_DU_CHIEN`, `ENTREE_DE_LA_RUELLE`, `PAS_DE` (le pas d'une case dans chaque direction).

## Les commandes (`src/input/actions.ts`, commun à tout le jeu)

Clavier, manette et doigt se ramènent à une liste d'actions : `avancer`, `reculer`, `tourner-gauche`, `tourner-droite`, `pas-gauche`, `pas-droite`, `agir`, `servir`, `choisir`, `choix-1` à `choix-8`.
`lireLesActions(memoire, touches, manette, toucher)` est appelé à chaque pas fixe avec ce qui est tenu. Il rend une action par appui. Un déplacement tenu se répète tous les 10 pas fixes (0,2 s) ; « agir » et les choix ne se répètent pas.

| Action | Clavier (par place de touche) | Manette | Doigt ou souris |
| --- | --- | --- | --- |
| Avancer, reculer | flèches haut et bas, ou Z et S (W et S en QWERTY) | croix ou stick | flèches ↑ ↓ |
| Tourner | flèches gauche et droite, ou A et E (Q et E en QWERTY) | croix ou stick | flèches ↰ ↱ |
| Pas de côté | Q et D (A et D en QWERTY) | L1 et R1 | flèches ← → |
| Agir | Espace, Entrée | bouton du bas | toucher la vue |
| Se servir de l'objet en main | F | bouton de gauche | toucher la case « en main » |
| Choisir un objet | 1 à 8 | bouton du haut (`choisir`) | toucher une case |

Au doigt, sans clavier ni manette, une manette s'affiche aussi à côté de l'image : la croix avance, recule et tourne ; AGIR, SERVIR et OBJET tiennent les boutons du bas, de gauche et du haut (`src/input/manetteAEcran.ts`).

L'écran garde un toucher très bref (posé et relevé entre deux pas fixes) jusqu'au pas suivant : sinon, un petit coup de doigt sur téléphone se perdait.

## Le déplacement (`src/ville/deplacement.ts`)

`avancer(etat, action)` fait avancer la partie d'un pas fixe et rend les événements du pas : `pas-dans-la-neige`, `choc` (façade, eau, tas de neige, porte fermée), `tourne`. L'écran joue les sons (`audio.pasDansLaNeige()`, `audio.choc()`).
Un pas dure 8 pas fixes (0,16 s) : Peter est tout de suite sur sa nouvelle case, la vue glisse depuis l'ancienne. Un quart de tour est immédiat. En arrivant dans un lieu, le journal le dit (« Le pont. La cascade gronde sous tes pieds. »).

## Les objets et l'inventaire

L'inventaire est commun à tout le jeu (`src/jeu/inventaire.ts`) : huit cases, l'objet en main. Chaque sorte d'objet a sa règle : combien une case en tient, et s'il peut sortir. `ajouter` range un objet sur sa pile ou dans la première case libre ; il refuse en entier, sans rien changer, une pile qui déborderait (`pile-pleine`) ou une neuvième sorte (`inventaire-plein`). `retirer` refuse un objet gardé. Une case garde sa place tant qu'il en reste.

Les objets de la ville (`src/ville/objets.ts`) :

| Objet | Règle | Où |
| --- | --- | --- |
| La lettre | gardée : ne sort jamais | dans l'inventaire au départ, en main |
| Boules de neige | six au plus, sur une case | les trois tas de neige, à volonté |
| Une pièce | une | le nid des corbeaux |
| Une saucisse | une | chez la marchande, contre la pièce (étape 4) |
| Une clé | une | le fondeur, quand il a vu la lettre (étape 4) |

### Agir, se servir, choisir (`src/ville/agir.ts`)

`avancer` (le déplacement) passe à `agir(etat, action)` tout ce qui n'est pas un déplacement. Le glissement d'une case continue pendant ce temps.

- **Agir** dépend de la case devant Peter : un tas de neige donne une boule (le journal compte, « (3/6) ») ; poches pleines, « Tes poches sont pleines : six boules, pas plus. » Le nid se fouille et rend la pièce une fois, sauf s'il est gardé. La porte de la cour reste fermée sans la clé ; avec, elle s'ouvre et le reste (la clé reste dans la poche). La porte condamnée ne s'ouvre jamais. Devant rien, avec la lettre en main, Peter la relit.
- **Se servir** de l'objet en main : la lettre se relit ; la clé ouvre la porte si elle est devant ; les autres objets se décrivent (lancer une boule de neige : étape 5).
- **Choisir un objet** : au clavier, 1 à 8 ; au doigt, toucher la case. À la manette, le bouton du haut ouvre un curseur sur les cases (il part de l'objet en main) ; la croix le déplace, Peter ne bouge pas ; le bouton du bas prend l'objet ; reculer referme le curseur.
- **La lettre relue** (mode `lettre`) : le texte de la bouteille (`src/bouteille/lettre.ts`), sur une feuille de cahier, en plein écran, la signature noyée en bas. N'importe quelle action la referme ; au doigt, toucher n'importe où (`actionDuToucher`).

Événements rendus à l'écran : `prendre`, `refus`, `cle`, `porte`, `papier`, `en-main`. Sons calculés : `audio.prendre()`, `refus()`, `tic()`, `cleDansLaSerrure()`, `porte()`, et `papier()` (repris de la bouteille).

### À l'écran

Les huit cases montrent les icônes (24 × 24) ; un nombre en blanc s'il y en a plusieurs. La case en main est bordée d'or et son icône se répète dans la case « en main ». Le curseur de la manette clignote en blanc. Dans la vue : les tas de neige (0,8 case de large), et le nid posé au-dessus de la porte au bout de la rue haute (`NID_DANS_LA_VUE`), avec sa pièce qui brille, puis vide.

## Les habitants et les dialogues

Trois habitants, sans prénom, comme l'enfant : la marchande, le fondeur, le veilleur (`src/ville/habitants.ts`). Ils tutoient Peter. Peter ne dit ni « tu » ni « vous ».

### Le moteur (`src/jeu/dialogue.ts`, commun à tout le jeu)

Un dialogue est un graphe de nœuds : une réplique, puis quatre réponses au plus. Une réponse mène à un autre nœud, ou ferme le dialogue (`vers: null`). Les départs et les réponses ont des conditions : un objet possédé ou non, un drapeau posé ou non. Une réponse a des effets : donner un objet, en prendre un, poser un drapeau, rendre la vie. Le moteur passe par un `Monde` que le niveau fournit (`mondeDeLaVille`). `defauts(dialogue)` trouve un nœud absent, un nœud hors d'atteinte, un nœud sans réponse toujours visible, un nœud sans sortie.

### Ce qu'ils disent

- **Le veilleur** (le pont) : il met en garde contre les corbeaux de la rue haute et le chien de la ruelle, et dit qu'une saucisse l'amadoue. Il envoie chez la marchande. On ne lui montre pas la lettre : elle ne lui sert à rien.
- **La marchande** (la place) : un chocolat chaud, qui rend toute la vie. Une saucisse contre la pièce : la pièce part quand la saucisse arrive ; sans pièce, elle dit que les corbeaux en cachent dans leur nid. On lui montre la lettre (une fois) : elle désigne la maison aux volets clos et envoie chez le fondeur, qui a toutes les clés, quoi que Peter réponde (depuis le 22 décembre 2026). Ensuite, la porte fermée de la cour le rappelle : « Fermée à clé. Le fondeur les a toutes. »
- **Le fondeur** (la fonderie) : on lui montre la lettre ; il se souvient de l'hiver 1986, des hommes qui portaient un enfant, et donne la clé de la cour. Une seule fois : ensuite, il met en garde contre le chien.

### Jouer un dialogue (`dansLeDialogue`, `src/ville/agir.ts`)

« Agir » devant un habitant ouvre son dialogue (mode `dialogue`). On ne traverse pas sa case. La réplique s'écrit lettre à lettre, une lettre par pas fixe ; « agir » ou un choix la finit d'un coup. Puis : haut et bas (flèches, Z et S, la croix) déplacent le curseur ; « agir » (Espace, Entrée, bouton du bas) répond ; 1 à 4 répondent directement ; au doigt, toucher une réponse la choisit, toucher ailleurs fait « agir » (`actionDuToucher`). Pendant un dialogue, Peter ne bouge pas et le temps du monde s'arrête. Le journal dit ce qui change de mains (« Le fondeur te donne une clé. »).

### L'écran de dialogue (`src/ville/renduDuDialogue.ts`)

En haut, le gros plan de l'habitant (320 × 160, sa palette à lui, 200 couleurs au plus) et son nom dans un cartouche. En bas, sa réplique sur trois lignes de 53 lettres, puis ses réponses (49 lettres au plus), la choisie en or. Il cligne des yeux : sept pas fixes, une fois toutes les 3,4 à 4,6 secondes selon l'habitant (`yeuxFermes`). Le clignement est une seconde image des yeux (`paupieres`) : dans la zone de chaque œil (`YEUX`, relevés sur les images, et `zoneDeLOeil`), les pixels du même gros plan yeux fermés (`assets/ville/yeux-fermes-*.png`), là où ils diffèrent de l'image ouverte.

**Le feu et l'eau bougent** (`src/ville/cyclesDesGrosPlans.ts`), par cycle de couleurs, comme sur l'Amiga. Chez le fondeur, les flammes de la forge montent, et leur lueur tremble sur le fond du foyer et sur les briques. Chez le veilleur, la flamme de la lanterne monte et sa lueur tremble sur la cape ; la cascade tombe en filets, comme celle de l'intro ; la rivière coule vers nous sous l'arche du pont. Chez la marchande, les flammes du réchaud et les trois braises du gril clignotent chacune à son heure, et la vapeur monte de la marmite et du gril.
Chaque cycle reprend une famille de teintes (un orange vif, un bleu clair, un gris de vapeur) dans une zone relevée sur l'image (`ZONES`). Ses rampes sont prises dans la palette du gros plan : l'écran ne gagne aucune couleur. Les flammes, l'eau et la vapeur parcourent une rampe qui monte puis redescend, en bandes qui montent ou qui descendent. La lueur, elle, tremble d'un cran, partout à la fois : chaque teinte ne passe qu'à sa voisine un peu plus claire ou un peu plus sombre, de même nuance (`TREMBLEMENT`, `NUANCE_MAX`) ; sans voisine de même nuance, elle ne bouge pas. Le visage et les yeux ne bougent jamais. Un gros plan dessiné par code, faute d'image, reste fixe.

Dans la rue, chaque habitant se tient debout au milieu de sa case, 0,5 case de haut (`TAILLE_EN_PIED`), réduit au plus proche pixel comme le tas de neige.

## Les corbeaux, le chien, la vie

Personne n'est blessé : les corbeaux s'envolent, le chien s'apaise. Tout se compte en pas fixes du temps du monde : pendant un dialogue, la lettre relue ou la défaite, les ennemis attendent.

### Les corbeaux (`src/ville/ennemis.ts`)

Trois, perchés au-dessus de la rue haute, en (12, 4), (13, 3) et (13, 2), sur le chemin du nid. Quand Peter passe à deux cases au plus (en marchant, sans diagonale), un corbeau plonge en croassant : une demi-seconde, puis un coup de bec d'un point de vie si Peter est encore là (à une case au plus de l'endroit visé). Il remonte (0,8 seconde), puis se repose de 0,8 à 2,4 secondes, tiré au hasard par la graine de l'état. Deux boules de neige, et il s'envole pour de bon. Tant qu'un corbeau reste, le nid ne se fouille pas (`nidGarde`) ; le dernier parti, le journal le dit et le nid rend la pièce.

### Le chien

Il garde la dernière case de la ruelle, devant la cour, et n'en bouge jamais. Il dort ; à deux cases, il se réveille et grogne ; à une case, il mord : quatre points, 0,6 seconde après l'arrivée de Peter, puis toutes les 1,2 seconde. Plus loin que trois cases, il se rendort. Une boule de neige le fait reculer une seconde, sans plus. Tant qu'il n'est pas calmé, sa case ne se franchit pas. « Agir » devant lui avec la saucisse, ou s'en servir en main : il la mange, se couche, et le passage vers la cour est libre (`chienCalme`).

### La boule de neige et la vie (`src/ville/combat.ts`)

Une boule de neige en main, « se servir » la lance droit devant : un quart de case par pas fixe, trois cases au plus. Elle s'arrête sur une façade, une porte, un tas de neige ou un habitant, et s'écrase en un éclat de neige. Une à la fois.

La vie va de 0 à 12, jamais au-delà. Un coup reçu teinte la vue de rouge un instant et fait vibrer la manette. À zéro : un glas en ré, et l'écran « Guru Meditation » passe devant la ville, qui attend en pause (`GuruScene`, [defaite.md](defaite.md) : la neige tient sur le message, une étoile filante, le piano). L'état compte les défaites (`defaites`). Au bout d'une seconde, un appui fait repartir ; la reprise ne vient plus seule (comme le vrai Guru, l'écran attend le joueur). Peter reprend sur la place (`reprendre`, `combat.ts`), en (8, 4), face au sud, vie pleine, inventaire gardé. Le chien se rendort ; les corbeaux restants regagnent leur perchoir ; ceux qui sont partis le restent. Aller au chien les mains vides, sans reculer, mène à la défaite en moins de quatre secondes (trois morsures : 0,6 s, puis 1,2 s, puis 1,2 s).

Événements rendus à l'écran : `lance`, `ecrase`, `touche`, `ailes`, `recule`, `croasse`, `bec`, `grogne`, `morsure`, `coup`, `defaite`, `reprise`, `chien-calme`, et `danger` / `calme`, qui font passer d'une musique de la ville à l'autre (plus bas, « La musique »). Bruitages calculés (`src/audio/audio.ts`) : `croassement`, `battementDAiles`, `grognement`, `aboiement`, `lancer`, `bouleQuiSEcrase`.

### À l'écran (`src/ville/lutins.ts`, `src/ville/rendu.ts`)

Les poses viennent de trois planches : le corbeau (perché, qui plonge, qui remonte, qui s'envole), le chien (qui dort, qui grogne, qui mord, calmé avec sa saucisse), la boule de neige (en vol, écrasée). Perché, le corbeau bat parfois des ailes ; en grognant, le chien aboie la gueule ouverte toutes les secondes. Dans la vue, chacun est réduit au plus proche pixel selon la distance ; les corbeaux et la boule volent d'une case à l'autre et se peignent avec la case où ils se trouvent. Le corbeau perché se tient à 0,8 case de haut, devant les façades plutôt que sur le ciel, où il se perdait ; il finit son plongeon à hauteur de visage.

## La pièce de l'enfant, le chat en peluche, la sortie

### La pièce (`src/ville/piece.ts`)

On ne l'atteint qu'avec la clé (elle ouvre la porte de la cour), le chien calmé (il garde la cour) et la porte ouverte. Franchir la porte, c'est entrer : le mode `piece`, une vue fixe, comme dans les jeux d'aventure. Le journal dit « La pièce. Le temps s'y est arrêté. »

Trois choses à toucher, de gauche à droite : la fenêtre à barreaux, le lit, le vieux chat en peluche posé sur le lit (`ZONES_DE_LA_PIECE`, `src/ville/interface.ts`). Au doigt ou à la souris, on touche (le chat passe avant le lit) ; au clavier et à la manette, gauche et droite promènent un curseur, « agir » touche ; 1 à 3 touchent directement. La fenêtre et le lit écrivent une ligne dans le journal. Seul le chat termine le niveau : deux secondes d'éclat autour de lui, le blanc, puis une seconde et demie de fondu au noir (`FIN`), et le mode `fini`.

Le chat, c'est Minou, le chat en peluche du frère de Mathieu. Son nom n'apparaît nulle part : il se reconnaît à l'œil. La pièce est restée comme en 1986.

### L'écran de la pièce (`src/ville/renduDeLaPiece.ts`)

En haut, l'image de la pièce (320 × 224, sa palette à elle) ; derrière les barreaux, la cascade tombe : des traînées d'un bleu plus soutenu, prises dans ses propres couleurs, descendent dans son eau blanche d'un pixel tous les deux pas fixes, chaque colonne à son rythme (`CASCADE`). Un cycle de couleurs assombrissait le blanc et faisait scintiller toute la fenêtre ; un simple glissement de l'eau ne se voyait pas, elle est presque d'un seul blanc. La bougie vacille (`BOUGIE`, demandé par Mathieu après l'essai) : sa flamme ondule, le haut plus que le bas, sa pointe s'éteint parfois un instant, et son halo passe d'une teinte chaude à la voisine sur le mur, le lit et la table ; tous les quatre pas fixes, tiré au hasard à graine. Le chat est un lutin posé au milieu de l'édredon (`PLACE_DU_CHAT`), sur la palette de la pièce ; il regarde Peter de ses grands yeux jaunes, et les ferme quand Peter le prend. Le curseur : quatre coins dorés qui clignotent. En bas, une bande de deux lignes pour le journal.

### La sortie

Le noir venu, la ville est finie : `halteFinie(this, 'ville')` (`src/scenes/fil.ts`, depuis le 10 décembre 2026). La partie est gardée, puis un fondu mène à la halte suivante qui a son écran. La chambre d'enfant ([hub.md](hub.md)) n'est pas encore programmée : elle est sautée, et la route commence. À la fin de la route, l'écran « À suivre » (`src/scenes/HubScene.ts`) : la neige, « À suivre » en or ; après trois secondes, un appui ramène à l'écran titre, où CONTINUER reprend la partie.

Après la lettre de la bouteille, le jeu part maintenant dans la ville (`BouteilleScene`), au lieu de revenir à l'écran titre.

## La musique

Deux modules, composés par code (`src/music/ville.ts`), en ré mineur, à 60 noires par minute : « La ville, la nuit » (`music/ville-la-nuit.mod`) quand on marche, « La ville, danger » (`music/ville-danger.mod`) quand un ennemi attaque. Lents, sombres, des nappes graves, peu de mélodie. Le détail des morceaux, de leurs voies et de leurs sons : [music/README.md](../music/README.md).

- **La nuit** : la basse profonde et une nappe de Shadow of the Beast ; une flûte au loin et son écho ; une nappe de cordes ; une cloche au loin, deux fois par tour (2 min 8 s).
- **Le danger** : la même basse et la même nappe, case pour case ; à la place de la flûte et de la cloche, des percussions sourdes : un cœur qui bat, un grand tambour, des toms.

### Quand la musique change (`src/ville/musique.ts`, `src/scenes/VilleScene.ts`)

Les deux morceaux ont le même plan : seize motifs de deux mesures (8 s), un accord chacun. Pour passer de l'un à l'autre, le jeu lance le nouveau au début du motif où en est l'ancien (`ordreA`, d'après la position de la musique), en fondu enchaîné (`musique.enchainer`, `src/audio/music.ts` : deux lecteurs, l'un s'éteint pendant que l'autre monte). Le même accord continue ; les percussions arrivent, ou s'en vont.

`avancerLaBascule(bascule, evenements)` est appelé à chaque pas fixe avec les événements de la partie ; il rend une consigne (enchaîner tel morceau, arrêter, ou rien) :

| Moment | Événement | Musique |
| --- | --- | --- |
| On entre dans la ville | — | La nuit, en fondu de 3 s avec la musique de la bouteille |
| Un corbeau plonge, le chien grogne | `danger` | Le danger, en 1 s |
| Plus aucun danger | `calme` | La nuit revient en 3 s, mais seulement 5 s plus tard (`RETOUR`, 250 pas fixes), si aucun danger ne recommence : un corbeau se repose 2,4 s au plus, la musique ne change pas à chaque plongeon |
| Peter perd | `defaite` | La ville s'efface en 1,5 s sous le piano de l'écran « Guru Meditation » |
| On repart de l'écran de défaite | — | La nuit revient en 2 s, au motif où la ville s'était tue (`reprendreLaBascule`) |
| Peter touche le chat | `chat` | La musique s'éteint avec l'image, en 3,5 s (l'éclat, puis le noir) ; l'écran « À suivre » est silencieux |

Sans geste du joueur, le navigateur bloque le son : quand on arrive par l'adresse `#ville`, la musique part au premier appui.

### Écouter

```sh
npm run ecoute -- music/ville-la-nuit.mod 128 8      # motif par motif ; écrit ecoute/ville-la-nuit.mp3
npm run ecoute -- music/ville-danger.mod 128 8       # écrit ecoute/ville-danger.mp3
npm run ecoute -- music/ville-la-nuit.mod --bascule  # comme dans le jeu : la nuit, le danger à 36 s, la nuit à 56 s ; ecoute/ville-la-nuit-bascule.mp3
```

Mesures du 29 novembre 2026 : la nuit, −19 dB, graves 29 %, corps 40 %, médium 29 %, aigus 3 % ; le danger, −17,8 dB, graves 35 %, corps 44 %, médium 20 %, aigus 0 %. Pas encore écoutées par Gemini. Le prompt, avec `ecoute/ville-la-nuit.mp3` :

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (Chris Hülsbeck, David Whittaker, Tim Wright) et des musiques d'ambiance des jeux de rôle de 1993 à 1995. Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod). J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR
La musique d'exploration d'un premier niveau : une petite ville allemande, la nuit, sous la neige ; le héros cherche la maison où un enfant a été enfermé. Lente, sombre, des nappes graves et une basse profonde, peu de mélodie ; une flûte lointaine ; une cloche rare. Elle tourne en boucle pendant dix à quinze minutes : elle ne doit ni lasser ni attirer l'attention. Mélodie originale (aucune mélodie d'un jeu existant).

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; voies 1 et 4 à gauche, 2 et 3 à droite ; 4/4, 60 à la noire, une mesure dure 4 s ; filtre de l'Amiga allumé (passe-bas à 3,3 kHz).
CE QUE FAIT CHAQUE VOIE : 1. la basse profonde (de ré 1 à do 2), une note tenue par accord ; 2. une nappe (un accord enregistré d'un bloc), qui gonfle puis respire avant chaque accord ; 3. l'écho de la flûte (trois lignes plus tard, plus doux), une cloche tubulaire en ré ; 4. la flûte (de sol 4 à sol 5), une nappe de cordes.
HARMONIE : ré mineur, un accord toutes les 8 s. Ré m, si bémol 7+, sol m, la m (deux fois) ; ré m, fa 7+, do 7+, la m ; ré m, si bémol 7+, sol m, la m.
PLAN ET MINUTAGES : 0 à 32 s, la basse et la nappe seules, une cloche à 1 s ; 34 à 63 s, la flûte (la, ré, mi, fa, puis la descente vers la) et son écho ; 64 à 96 s, une cloche à 65 s, une nappe de cordes qui descend (la, sol, mi) de 72 à 96 s ; 98 à 126 s, la flûte encore, un peu plus haut ; puis la boucle reprend.
MESURES DÉJÀ FAITES : −19 dB ; sous 150 Hz 29 %, 150 à 500 Hz 40 %, 500 Hz à 2 kHz 29 %, au-dessus 3 % ; crête 0,53. Référence Shadow of the Beast : 10 à 27 %, 32 à 47 %, 22 à 48 %, 5 à 12 %.
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; marque « incertain » tout avis sur les très hauts aigus ou les clics.

CE QUE JE VEUX SAVOIR
1. Impression générale : est-ce sombre, nocturne, mystérieux ? Est-ce que ça sonne Amiga des années 90 ? Qu'est-ce qui trahit le « fait par ordinateur » ?
2. La flûte : lointaine ? juste ? sa phrase est-elle belle, trop présente, trop pauvre ?
3. Les graves : la basse profonde est-elle trop lourde, boueuse ? la nappe a-t-elle du corps ?
4. Fausses notes ou frottements, avec minutage (la flûte et la nappe surtout).
5. Défauts de son : boucles audibles (nappe, cordes, basse), saturation, crépitement.
6. Tient-elle en boucle quinze minutes sans lasser ?
7. Écart avec la demande : pour chaque point, tenu, à moitié, manqué, avec minutage.

FORME DE LA RÉPONSE
A. Tableau des problèmes : minutage, voie, ce que tu entends, gravité.
B. Les cinq corrections les plus utiles, en termes de tracker (note, octave, Cxx, effet, instrument).
C. Ce qui fonctionne déjà, en trois lignes au plus.
Pas de compliments généraux. « Incertain » si tu ne peux pas trancher.
```

Puis, avec `ecoute/ville-la-nuit-bascule.mp3` :

```
Même jeu, même morceau. Voici maintenant ce qu'on entend en jouant : la nuit ; à 36 s, un corbeau attaque, et la musique de danger prend le relais en fondu d'une seconde ; à 56 s, le danger est passé, la nuit revient en fondu de trois secondes.
La musique de danger : même tonalité, même tempo, même basse et même nappe, case pour case ; à la place de la flûte et de la cloche, des percussions sourdes : un cœur qui bat (deux coups à chaque temps, à gauche), un grand tambour au début de chaque mesure et à contretemps (à droite), des toms en fin de motif (de plus en plus serrés toutes les 32 s). Elle part au début du motif où en est la nuit : le même accord continue.
Mesures du danger seul : −17,8 dB ; sous 150 Hz 35 %, 150 à 500 Hz 44 %, 500 Hz à 2 kHz 20 %, au-dessus 0 %.
Limite : mono à 16 kbps.
A. Le passage à 36 s : jure-t-il ? s'entend-il comme une menace qui arrive, ou comme une coupure ? Le retour à 56 s : naturel ?
B. Le danger : est-il assez tendu ? les percussions sont-elles « sourdes » ou boueuses ? le cœur se reconnaît-il ?
C. Tableau des problèmes (minutage, voie, ce que tu entends, gravité), puis les trois corrections les plus utiles, en termes de tracker.
Pas de compliments généraux.
```

## La vue (`src/ville/vue.ts`)

L'œil se tient au fond de la case de Peter, à hauteur d'homme (0,42 case). La face de la case de devant fait 180 pixels de large. Peter voit six cases devant lui (jusqu'à la profondeur 7) et deux de chaque côté.
Pour savoir ce qui se voit, un rayon part de l'œil dans chaque colonne de la vue et traverse les cases jusqu'à la première façade : une case cachée n'est jamais listée. `casesVues(camera)` rend les cases vues de la plus lointaine à la plus proche, avec leurs faces tournées vers l'œil ; `trapeze(face, hauteur)` donne le trapèze d'une face à l'écran.

## L'écran (`src/ville/interface.ts`, `src/ville/rendu.ts`)

La vue fait 224 × 152 en (8, 8). À droite : la boussole, les six flèches (24 × 24), la jauge de vie, la case « en main ». En bas : les huit cases de l'inventaire, puis le journal (ses quatre dernières lignes). `zoneEn(x, y)` dit ce qu'il y a sous le doigt.

![L'écran de la ville dans son cadre de bois doré](ville-habillage.png)

**L'habillage** (12 décembre 2026). L'écran est un cadre de bois doré autour de la nuit, comme une fenêtre d'où l'on regarde dehors, à l'abri. Quatre images de Gemini ([prompts-gemini.md](prompts-gemini.md), partie R), d'après la sensation d'une interface de jeu de rôle Amiga : un cadre sculpté, des boutons taillés. Le cadre de Gemini ne tombait pas sur l'écran du jeu (sa vue faisait 180 × 132, ses cases 17 × 17) : la vue est gardée, et `npm run interface` (`scripts/interface-ville.ts`) recompose le cadre morceau par morceau sur les rectangles de `interface.ts`.

- **Le cadre** (`interface-cadre.png`, 320 × 256) : tout ce qui ne bouge pas. Le bois, la moulure dorée de la vue et sa neige, les huit cases, le cadre au houx de l'objet en main, la jauge éteinte, la rose de givre et les deux cartouches de la boussole, le houx en bas à droite, le panneau du journal.
- **La boussole** : la direction du regard s'écrit en or sur la rose (`ROSE`) ; dans les cartouches (`CARTOUCHES`), ce qu'on verrait en tournant à gauche, à droite. Les lettres restent écrites par le code.
- **Les six flèches** : des boutons de glace bleue. Celle qu'on tient s'enfonce et s'éclaire d'une lueur dorée (`flecheTenue`, donnée par l'écran ; un appui bref la montre huit pas). C'est de l'image seule : la logique ne la lit pas.
- **La vie** : une lumière rouge dans un tube de verre (`TUBE`), qui se retire de droite à gauche. Plus de mot « VIE », plus de titre « EN MAIN » : le houx sur le cadre dit lequel est tenu.

Toutes ces images sont dans la palette de la marche. S'il en manque une, l'écran entier est dessiné par code, comme avant (`habillageDe` rend `null`). `tests/ville-habillage.test.ts` vérifie les images, leur place, les 256 couleurs par ligne, la flèche tenue et la jauge.

Dans la vue, du fond vers l'avant : le ciel copper (une teinte par ligne) et ses étoiles ; le lointain (le château sur ses collines au nord, les toits de la vieille ville tout autour), qui tourne avec le regard ; la neige du fond, des points pâles que les maisons cachent ; le sol, pavé sous la neige, et l'eau de la Sarre qui ondule ; les faces des cases vues, projetées colonne par colonne au plus proche pixel ; le grand sapin de la place ; la neige proche, sur deux plans. Le vent souffle par rafales, toujours de l'ouest : la neige change de sens quand Peter se tourne, file en traits dans la rafale, et le bruit du vent suit la même rafale (`neige.ts`, `audio.vent` ; plus bas pendant un dialogue, étouffé dans la pièce). Au-delà de la profondeur 1,5, faces et sol se fondent peu à peu dans le brouillard (`lointain(z)`) : chaque teinte se mêle au bleu du brouillard en huit paliers (`PALIERS_DU_BROUILLARD`), sans trame, depuis le 1er décembre 2026. Le voile est au plus épais à la profondeur 4,5 (`FIN_DU_LOINTAIN`) et ne dépasse pas 70 % sur une façade, un habitant ou le sapin (`PLEIN_BROUILLARD`) : seul le sol se perd tout à fait, au ras de l'horizon. La vue porte à six cases (`Z_LOIN` : 7, au lieu de 4 depuis le 2 décembre 2026) : le mur du fond d'une longue rue reste une ombre dans le brouillard, au lieu de laisser un aplat bleu à sa place. Les couleurs sont celles de la palette de la marche, mêlées au brouillard dans le lointain, sauf le ciel. Un test compte les couleurs par ligne depuis toutes les cases, dans les quatre directions.

## La lumière de la nuit (`src/ville/lumiere.ts`)

Depuis le 5 décembre 2026, la vue est éclairée par la lumière qui simule le relief, choisie par Mathieu sur le banc de la lumière ([effets.md](effets.md), partie « La lumière ») : le relief, les reflets, les ombres, la lune et les lampes, rendus par paliers ; force 1,9, nuit 0,30.

Le même soir, après l'essai, Mathieu a trouvé l'éclairage trop fort : sur le pont, face au nord, la lanterne de Peter et celle du veilleur s'additionnaient, et la maison toute proche partait à l'orange, sans contraste. Deux retouches :

- **La lumière ne brûle plus le dessin.** Au-dessus d'un seuil (`GENOU`, 0,6), elle monte de moins en moins vite et n'atteint jamais 1 (`adoucir`, `src/gfx/lumiere.ts`). Le pixel le plus éclairé retrouve donc la couleur de l'image, sans la dépasser. Chaque couleur plie seule : de loin, la lanterne teinte le mur de chaud ; de près, elle lui rend ses vraies couleurs. Les reflets sont aussi plus doux (la lanterne : 1 au lieu de 1,8 ; les lampes fixes : 0,7 au lieu de 1,2).
- **Un petit halo autour de ce qui brille seul** (les fenêtres, les lanternes, les braises), demandé par Mathieu : « un petit halo autour des fenêtres, max ». Quatre pixels au plus, d'une teinte de fenêtre allumée (`HALO`). Il s'efface là où la lumière est déjà pleine : les croisillons d'une fenêtre gardent leur dessin, le halo n'est qu'un anneau autour d'elle.

Ce que voit le joueur :

- **La nuit** : tout s'assombrit et bleuit, sauf ce qui brille seul (les fenêtres allumées, les lanternes, les braises), qui garde sa couleur et ressort.
- **La lune**, haute à l'ouest-sud-ouest (50°) : elle éclaire les places et le haut des façades tournées vers elle. Les maisons jettent leur ombre dans les rues étroites (la rue de la fonderie reste dans le noir).
- **La lanterne de Peter**, tenue devant lui, un peu à droite : une lumière chaude qui porte à deux cases. C'est la seule qui bouge ; elle se balance un peu et fait apparaître le relief des murs proches.
- **Trois lampes fixes**, qui vacillent : la lanterne du veilleur sur le pont, la forge au fond de la rue de la fonderie, le réchaud de la marchande. Les murs les arrêtent. Chaque habitant est éclairé de face par sa propre lampe.
- **Les reflets** : un éclat sur la neige et sur l'eau de la Sarre, qui bouge avec le regard.
- **Le brouillard** du lointain se pose par-dessus la lumière, toujours en huit paliers. Le lointain (le château, les toits) n'a pas de relief : il est assombri d'un bloc, ses fenêtres restent allumées.

Comment c'est fait :

- Le relief de chaque image (façades, sol, habitants, sapin) vient de sa clarté : `normalesDe` (`src/gfx/lumiere.ts`), calculé une fois par image. Le sol a un relief plus doux (`RELIEF_DU_SOL`) : à pleine force, les pavés sous la neige grésillaient.
- **Le relief dessiné** (depuis le 5 décembre 2026) : une face peut avoir sa carte de relief, une image en gris où le clair avance (`assets/ville/relief/<nom>.png`, ou `assets/marche/relief/<nom>.png` pour une maison de la marche). La lumière la lit à la place de la clarté (`normalesDuRelief`, même force). Elle est plus juste : avec la clarté, le tuyau du mur de ruelle restait presque au niveau du mur, et les points clairs de la neige sur les pierres faisaient du grain ; avec la carte, le tuyau avance et les pierres se lisent en blocs. La carte se fait avec Gemini, à partir de l'image de la face ([prompts-gemini.md](prompts-gemini.md), partie O) ; `npm run couches` la cale sur l'image par le contour du magenta, puis la découpe et la réduit comme elle (réglage `relief` de la couche). Une carte qui n'a pas la taille de son image est laissée de côté (`Facades.reliefsIgnores`). Une maison « miroir » reçoit la carte retournée avec elle. Les petits trous de l'image gardent leur hauteur dans la carte, puisque le jeu les bouche. Ont une carte : le mur de ruelle (le 5 décembre 2026) la maison à colombages et la maison ocre, chacune dans les deux sens, la maison bleue, la boulangerie dans les deux sens, et la fonderie (le même jour) : toutes les maisons des rues ; la grande maison ; la porte condamnée, la porte de la cour et le garde-corps (le même jour) ; et le sol, lu avec son propre relief, plus doux (`RELIEF_DU_SOL`). L'effet reste discret : l'enduit se lit plus plat et plus net, les vitres allumées ne bombent plus, les appuis enneigés avancent ; il se voit surtout quand la face est vue en enfilade, la lanterne de Peter la prenant de biais.
- Le rendu de la vue ne pose plus les pixels directement : il remplit un tampon (`TamponDeLumiere` : la couleur du pixel art, la profondeur, la normale, la part de brouillard), du fond vers l'avant. Puis `eclairer` éclaire chaque pixel une seule fois et l'écrit dans l'image.
- Les ombres de la lune et des lampes fixes se calculent une fois, au chargement (`CartesDeLumiere`) : seize points par case sur le sol, une grille par face, lissées à la lecture. Les murs ont la hauteur de leur image. Les images debout (habitants, sapin, tas de neige, ennemis) prennent leurs ombres à leur pied et à leur tête.
- La lanterne de Peter, tout près de l'œil, ne laisse pas d'ombre visible : on ne la calcule pas.
- Chaque lampe fixe ne teste que le rectangle de l'écran qu'elle peut toucher (`rectangleDeLaLampe`).
- La lumière pliée se lit dans une table (`PLIEE`, 256 pas par unité) : trois divisions par pixel coûtaient trop.
- Le halo : la part de chaque pixel qui brille, floutée deux fois en boîte (une somme qui glisse : le coût ne dépend pas du rayon), sur le seul rectangle qui entoure ce qui brille ; puis ajoutée, après le brouillard, à tout ce qui ne brille pas seul, le ciel compris.

Le coût, mesuré le 5 décembre 2026 sur la machine de travail : de 8 à 11 ms pour tout l'écran éclairé dans le navigateur, selon l'endroit (le pont, où trois lumières se croisent, est le plus cher). Le halo et la lumière pliée n'y ajoutent presque rien (moins d'une demi-milliseconde, sous le bruit de la mesure). La lumière est un effet calculé, sans limite de couleurs ; sans elle (`new RenduDeLaVille(…, { lumiere: false })`), l'écran garde 256 couleurs au plus par ligne, et c'est ce que comptent les tests des couleurs.

À essayer, si Mathieu le veut : une lune dessinée dans le ciel, les fenêtres qui éclairent la neige sous elles (une flaque de lumière sur le sol, plus grande que le halo).

Au-delà de la lumière, depuis le 5 décembre 2026, des effets lisent les cartes de relief, allumés dans le jeu : les creux, la parallaxe, la neige qui tient sur les rebords (elle s'entasse en deux minutes passées dans la ville) (`src/gfx/relief.ts`, `RELIEF_DU_JEU` ; réglables sur le banc du relief, adresse terminée par `?banc#ville`, voir [effets.md](effets.md), point 7 de « La lumière »). Un quatrième, les ombres du relief, a quitté la ville le 20 décembre 2026 : invisible à l'œil, il coûtait jusqu'à 5 ms par image.

**La ville allégée (20 décembre 2026).** La recette mesurait la ville à 13 images par seconde en téléphone ([recette.md](recette.md)). Deux changements, mesurés écran par écran :

- des gains exacts, sans changer un pixel (32 écrans comparés octet par octet) : le fond et le cadre de bois faits une fois puis recopiés, le sol calculé ligne par ligne sans objet créé par pixel, l'eau lue dans une grille, le niveau du mur donné une fois par face à la parallaxe ;
- les ombres du relief retirées. Elles ne changeaient que des points isolés au bord des pierres (1 à 4 % des pixels, d'un écart moyen de 0,4 à 1,6 sur 255), invisibles côte à côte. Les autres effets restent : chacun se voit (les reflets mouillent les pavés sous la lanterne, le halo, les paliers, les creux, la parallaxe, la neige des rebords).

Hors navigateur, une image de la ville coûtait de 21 à 29 ms ; elle en coûte de 14 à 17. En téléphone simulé, la ville passe de 13 à 21 images par seconde.

## L'air et la neige sur la puce (`src/gpu/ville/`)

Sur un appareil dont la puce graphique sait le faire (WebGPU, voir [PLAN_3D.md](../PLAN_3D.md)), l'air froid se voit autour des lampes, et la neige tombe dans la vraie profondeur de la rue. Sinon, rien ne change : l'image est celle d'avant, au pixel près.

- **Le partage** : le processeur peint la vue comme toujours, sans sa neige ni son halo (`partDeLaPuce`, `src/ville/rendu.ts`). La puce reçoit cette vue et sa profondeur, et la rend avec l'air, le halo et la neige. Sa toile a la taille de la vue : elle ne peut pas toucher au cadre de bois ni aux flèches.
- **L'air** (`air.wgsl`) : cinq pas le long du regard autour de chaque lampe, serrés près d'elle. Les murs l'arrêtent, avec les ombres déjà calculées par le jeu. Un peu de brume dérive au vent. L'air suit la moitié du vacillement de la lampe : une veilleuse, pas un clignotant. La lanterne de Peter ne chauffe que le coin en bas à droite : plus loin, elle voilait toute l'image.
- **Le halo** : toujours quatre pixels au plus autour de ce qui brille. Mesuré à côté de celui du processeur.
- **La neige** : 3 700 flocons, à leur place dans la ville. Ils glissent quand Peter avance ou tourne, passent derrière les murs et les gens, et suivent le vent du jeu. Un à trois pixels chacun, un trait dans la rafale. Près d'une lampe, ils deviennent dorés ; dans la lanterne de Peter, ils restent blancs.
- **Quand** : dans la rue seulement. Il se cache pendant un dialogue, la lettre relue et la pièce de l'enfant. La première fois, il vient en moins d'une seconde (`fondu`), et la neige du processeur lui laisse la place flocon par flocon.
- **Le coût** : cinq passes à la taille de la vue, ou plus petites. Pour le processeur, à peu près rien : il gagne le halo et la neige (0,6 ms), et passe presque autant à envoyer la vue. La profondeur ne part que si la vue a changé.

Les réglages (la force de chaque lampe dans l'air, sa portée, l'or des flocons) sont en tête de `src/gpu/ville/air.ts`. Pour comparer : `?3d=non#ville` et `?3d=oui#ville`.

## Les images

Toutes avec la palette de la marche (`assets/marche/marche.palette.json`). Quelle image pour quelle face : `imageDeLaFace(x, y, cote)` (`src/ville/facades.ts`). Le tableau des faces de toute la carte est fait une fois, au chargement.

- **Faites avec Canva pour la ville** (29 novembre 2026, gardées par Mathieu) : le mur de ruelle, la porte de la cour, la porte condamnée, le garde-corps du quai, le sol. Sources : `assets/sources/ville-*-canva.png` ; prompts : partie H de [prompts-gemini.md](prompts-gemini.md) ; conversion : `npm run couches -- assets/ville/couches.json`.
- **Reprises de la marche**, à la demande de Mathieu : les maisons (une par face, toujours la même), la fonderie au bout de sa rue, les collines et le château, les toits, le grand sapin. La grande maison prend la façade à la grande fenêtre de la montée (`facade-canva.jpg`), reconvertie avec la palette de la marche (`assets/ville/grande-maison.png`).
- **Sans fente** : les maisons de la marche ne sont pleines qu'au bord du toit, leurs murs sont plus étroits. Au chargement, `boucher` recadre chaque façade sur la largeur de son mur et remplit les derniers pixels vides : deux maisons voisines se touchent, on ne voit pas le décor entre elles. Le toit garde sa découpe sur le ciel ; le garde-corps reste ajouré.
- **Les icônes des objets** (étape 3) : une planche faite avec Canva (`assets/sources/ville-icones-canva.png`), découpée en cinq lutins `assets/ville/icone-*.png` ; la lettre a été refaite seule avec Gemini (`ville-icone-lettre-gemini.jpg`, partie I4) ; prompt : partie I de [prompts-gemini.md](prompts-gemini.md). Chaque icône a un remplacement dessiné par code (`iconeDessinee`, `src/ville/objets.ts`).
- **Faits avec Gemini** (29 novembre 2026, Canva étant en pause de quota) : le tas de neige (`assets/sources/ville-tas-de-neige-gemini.jpg`) et le nid des corbeaux, deux poses côte à côte, avec sa pièce puis vide (`ville-nid-gemini.jpg`, découpé en `nid` et `nid-vide`). Prompts : parties I2 et I3 de [prompts-gemini.md](prompts-gemini.md). Gardés par Mathieu.
- **Les habitants** (étape 4) : les gros plans du fondeur et du veilleur, faits avec Gemini (`ville-fondeur-gemini.jpg`, `ville-veilleur-gemini.jpg`), celui de la marchande avec Canva (`ville-marchande-canva.png`, tiré du PDF de sa page) ; les mêmes, yeux fermés, faits avec Gemini à partir des premiers (`ville-*-yeux-fermes-gemini.jpg`) ; les trois en pied sur une planche magenta, avec Gemini (`ville-habitants-gemini.jpg`). Gardées par Mathieu. Prompts : partie J de [prompts-gemini.md](prompts-gemini.md). Gros plans : `npm run images -- <source> assets/ville/gros-plan-<habitant> --hauteur 160 --total 200 --fixes "#eeeeff"` ; yeux fermés : même commande vers `assets/ville/yeux-fermes-<habitant>`, avec `--palette assets/ville/gros-plan-<habitant>.palette.json` ; en pied : `npm run couches -- assets/ville/couches.json` (palette de la marche).
- **Le corbeau, le chien, la boule de neige** (étape 5) : trois planches faites avec Gemini (`ville-corbeau-gemini.jpg`, `ville-chien-gemini.jpg`, `ville-boule-gemini.jpg`), découpées en dix poses par `npm run couches -- assets/ville/couches.json` (palette de la marche, une échelle commune par planche). Prompts : partie K de [prompts-gemini.md](prompts-gemini.md).
- **La pièce et le chat** (étape 6) : la pièce faite avec Gemini (`ville-piece-gemini.jpg` ; Canva l'avait réussie, mais sa page la découpait en morceaux), convertie à part avec sa palette : `npm run images -- assets/sources/ville-piece-gemini.jpg assets/ville/piece --hauteur 224 --total 200 --fixes "#eeeeff,#ffcc22,#ffe066,#0a0a10"` (un jaune vif imposé, pour les yeux du chat). Minou, fait avec Gemini d'après la photo, les yeux ouverts et fermés (`ville-chat-gemini.jpg`, `ville-chat-yeux-fermes-gemini.jpg`), converti sur la palette de la pièce par `npm run couches -- assets/ville/piece-couches.json`, au plus proche (`plusProche`) : la moyenne salissait l'anneau jaune des yeux. Le chat aux yeux ouverts prend le corps de l'image aux yeux fermés, plus propre, et seulement les yeux de l'autre (`chatAuxYeuxOuverts`, `YEUX_DU_CHAT`). Gardés par Mathieu. Prompts : partie L de [prompts-gemini.md](prompts-gemini.md).
- **Remplacements** : chaque image de la ville a un dessin par code (`remplacement`), qui sert si elle manque ; les habitants aussi (`enPiedDessine`, `grosPlanDessine`, et des paupières faites par code sans image des yeux fermés) ; les ennemis aussi (`poseDessinee`) ; la pièce et le chat aussi (`pieceDessinee`, `chatDessine`).

## Les tests

- `tests/ville-carte.test.ts` : la carte et l'état (étape 1).
- `tests/actions.test.ts` : les mêmes actions par les trois voies, la répétition, les zones de l'écran.
- `tests/ville-deplacement.test.ts` : chocs, quarts de tour, aller-retour, glissement, une partie enregistrée du quai à la place rejouée deux fois.
- `tests/inventaire.test.ts` : l'inventaire commun (piles, objet gardé, neuvième sorte, case libérée).
- `tests/ville-objets.test.ts` : les objets de la ville (étape 3) : lettre gardée, six boules, neuvième sorte, porte et clé, nid gardé, lettre relue, choix au clavier, au doigt et à la manette, icônes dans 24 × 24, couleurs de l'écran inventaire plein et de la lettre relue.
- `tests/dialogue.test.ts` : le moteur des dialogues (conditions, départs, effets dans l'ordre, défauts trouvés).
- `tests/ville-habitants.test.ts` : les habitants (étape 4) : leur place sans couper de chemin, chaque dialogue sans défaut, répliques en trois lignes, quatre réponses au plus, la police, aucun prénom ni « vous », la lettre montrée seulement à qui elle sert, la clé une fois, la pièce contre la saucisse, le chocolat chaud, le temps arrêté, la réplique lettre à lettre et le curseur, une partie rejouée, les couleurs de l'écran de dialogue, le clignement.
- `tests/ville-gros-plans.test.ts` : le feu et l'eau des gros plans : chaque zone bouge, rien ne bouge ailleurs (ni le visage ni les yeux), aucune couleur en plus, la lueur garde sa nuance, l'écran de dialogue garde 256 couleurs par ligne pendant que ça bouge, et un gros plan dessiné par code reste fixe.
- `tests/ville-ennemis.test.ts` : les corbeaux, le chien, la vie (étape 5) : la portée du plongeon, le coup de bec, deux boules et le corbeau part pour de bon, le nid libre une fois les trois partis, le chien qui mord à une case et pas à deux, la boule qui le fait reculer, la saucisse qui libère le passage, la défaite en moins de dix secondes, la ville qui attend derrière l'écran de défaite, la reprise et le compte des défaites, la vie entre 0 et 12, le même combat pour la même graine, les ennemis qui attendent pendant un dialogue, les images.
- `tests/ville-piece.test.ts` : la pièce (étape 6) : atteinte seulement avec le chien calmé et la porte ouverte, l'entrée, la fenêtre et le lit qui écrivent au journal, seul le chat qui termine, le chat choisi au doigt, à la souris, au clavier et à la manette, le curseur, les couleurs de l'écran, la cascade qui ne bouge que dans la fenêtre.
- `tests/ville-partie.test.ts` : la partie entière, jouée par un joueur qui trouve son chemin case par case : du quai au chat, sans défaite, en mode « fini » ; rejouée, le même état ; sans la saucisse ou sans la clé, elle ne finit pas.
- `tests/musique.test.ts`, « la musique de la ville » et « la bascule entre la nuit et le danger » : les deux modules se relisent sans perte et sont à jour, du son sans trou, graves et corps sans saturer, même tempo (motifs de 8 s, boucle juste), même tonalité (ré mineur), même basse et même nappe case pour case et un fondu qui reste en ré mineur, seules les notes de la partition ; la bascule sur de vraies parties (le corbeau, le chien jusqu'à la défaite), la fin, le motif retrouvé d'après la position.
- `tests/gpu-ville.test.ts` : ce que le processeur envoie à la puce (la profondeur, les ombres, la brume qui boucle, les lampes et leur vacillement), la neige qui laisse la place, et l'image d'avant qui revient au pixel près quand la puce s'éteint.
- `tests/ville-lumiere.test.ts` : la lumière de la nuit : les normales tirées de la clarté, ce qui brille seul et ce qui renvoie un reflet, les six paliers, la lumière pliée, le choix de Mathieu ; la lune sur la place et pas dans la rue de la fonderie, les murs qui arrêtent les lampes, les ombres calculées une fois ; le dessin jamais brûlé, même sous deux lanternes (sur le pont, face au nord), le halo en anneau de quatre pixels au plus qui laisse les fenêtres intactes ; les normales d'une carte de relief dessinée, celle du mur de ruelle à la taille de son image (son tuyau avance), celles des maisons à colombages, ocre et bleue, de la boulangerie, de la fonderie et de la grande maison (les vitres allumées en retrait, la même carte retournée dans le miroir), celles des deux portes et du garde-corps (la porte de la cour en retrait, les planches de la porte condamnée en avant), celle du sol (la neige au-dessus des pavés), une carte de la mauvaise taille laissée de côté ; les trois effets du relief allumés dans le jeu, éteints sans effet sur l'image, même après avoir été allumés, et chacun visible une fois allumé (`tests/ville-relief.test.ts`, et leurs calculs dans `tests/relief.test.ts`) ; la ville plus sombre mais les fenêtres gardées, la lanterne de Peter, la même image pour le même état, le pixel art à 256 couleurs par ligne sans la lumière.
- `tests/ville-lumiere-vitesse.test.ts` : un coût de moins de trois fois l'écran sans lumière (dans son propre fichier : la mesure n'y dépend pas des autres tests).
- `tests/ville-rendu.test.ts` : aucune case cachée dans la vue (rayons de contrôle indépendants), aucune fente entre deux façades, l'image sur vingt places de la carte (320 × 256, sans pixel vide, 256 couleurs au plus par ligne), les images recyclées.

## Essais sur appareil

- **iPhone** (29 novembre 2026, par Mathieu) : la séquence entière fonctionne, de la lettre à l'écran « À suivre ».
- **Android** : pas encore essayé.

## À faire

- La porte de la cour, une fois ouverte, se dessine encore fermée : la franchir fait entrer tout de suite dans la pièce.
- La chambre d'enfant n'existe pas encore : le fil la saute. Elle est conçue ([hub.md](hub.md)) et son plan est écrit ([PLAN_HUB.md](../PLAN_HUB.md)) ; elle reste à programmer.
- Faire écouter les deux musiques de la ville (les prompts sont plus haut, « Écouter »), puis l'avis de Mathieu.
- La pièce de l'enfant garde la musique de la nuit : une musique à elle, plus intime, serait à essayer.
- Les corbeaux et le chien n'ont qu'une pose par état : une animation de plus (battements d'ailes, queue qui remue) viendrait d'autres planches.
- Les habitants ne bougent pas dans la rue (une seule pose) : une pose de plus, pour respirer ou lever la lanterne, viendrait d'une nouvelle planche.
- Le veilleur parle de la saucisse et du chien avant qu'on les croise : c'est voulu, il guide.
