# L'ordre des écrans et l'écran titre

Mis en ordre le 29 novembre 2026, à la demande de Mathieu. L'écran titre s'inspire de celui de The End of All Stars.

## L'ordre

| Écran | Durée | Ce qui s'y passe | Ensuite |
| --- | --- | --- | --- |
| 1. Le logo du studio (`TitreScene`) | 24 s | Au premier lancement, les étoiles dérivent et « APPUIE POUR LANCER » clignote : il faut un geste pour le son. Puis les lettres d'Infinite Mega Stars arrivent du fond des étoiles, sur la fanfare du studio. La neige tombe et tient sur les lettres. La flûte de Pan joue alors le début de « O Tannenbaum », le thème du jeu, et « PRÉSENTE » s'écrit sous le logo. Voir [titre.md](titre.md). | L'intro du jeu |
| 2. L'intro du jeu (`MarcheScene`, `MonteeScene`, `OuvertureScene`) | 108 s | La marche du porteur (la musique de l'intro démarre), la montée, la fenêtre, minuit. Le titre s'écrit dans le givre. Voir [ouverture.md](ouverture.md). | L'écran titre |
| 3. L'écran titre (`MenuScene`) | jusqu'au choix | La même fenêtre, le titre écrit, et le menu. | Selon le choix |
| 4. La séquence de la bouteille (`BouteilleScene`) | 2 min environ | L'introduction avant le premier niveau. Voir [bouteille.md](bouteille.md). | La notice de la ville ([notice.md](notice.md)), puis le premier niveau |
| 5. Le premier niveau (`VilleScene`, la ville, [ville.md](ville.md)) | dix à quinze minutes | Du quai au chat en peluche, dans la pièce de l'enfant. | Le fil |
| 6. Le fil (`src/scenes/fil.ts`) | | Depuis le 10 décembre 2026 : la partie est gardée, puis le passage (`PassageScene`) mène à la halte suivante qui a son écran ([progression.md](progression.md)). La chambre n'existe pas encore : elle est sautée. | La route |
| 7. La route (`RouteScene`, [route.md](route.md)) | un quart d'heure | Les cinq étapes, d'une traite (le lot 2 s'arrêtera au bout de chacune). Une épreuve qui a son écran passera par la disquette ; aucune n'en a encore. | « À suivre » |
| 8. « À suivre » (`HubScene`) | jusqu'à un appui | Noir, la neige, « À suivre » : l'écran de la fin, en attendant qu'elle soit faite. | L'écran titre |

**Le passage.** Entre deux haltes. De la route vers une épreuve : le poste grésille, une ligne de l'enfant, la cloche, puis l'écran « Insère la disquette 2 » (3, 4…) : la disquette est posée dans le vide, à plat : on n'en voit que la tranche. La main de l'enfant arrive, un crayon de couleur entre ses cinq doigts, le bras dans une manche de laine rouge aux proportions d'un vrai enfant, et dessine sur l'étiquette (le crayon prend la couleur du trait, il gratte, il se lève entre deux traits). La main repart ; la disquette décolle, se redresse en faisant un tour sur elle-même (on voit passer son dos et son moyeu) et vole jusqu'au-dessus du lecteur : on découvre le numéro et l'étoile coloriée. Tout cela en polygones, en perspective, éclairé selon l'angle (`src/passage/disquette3d.ts`, `src/passage/main.ts`) ; l'étiquette en traits (`src/passage/etiquette.ts`). Au-dessus du lecteur, une lueur chaude l'entoure, deux flèches montrent la fente. Un appui (un appui trop tôt presse le rituel sans rien sauter) : la disquette descend dans la fente, le voyant s'allume. On entend le lecteur de l'Amiga, fabriqué par calcul (`lecteurDeDisquette`, `src/audio/audio.ts`) : la disquette qui se cale, le moteur qui tourne, la tête qui file d'un trait, puis un « clic » par piste lue. Trois secondes, puis le noir. D'une épreuve vers la route : la cloche, le regard sur la chambre (pour Noël, en image fixe : les choses rapportées reprennent leurs couleurs, `src/passage/regard.ts`), le noir. `?de=etangs#passage` ouvre ce passage seul. Sinon : un fondu au noir. Le numéro se compte : chaque épreuve qui a son écran prend le suivant (à Noël : 2, 3, 4). Le code : `src/passage/` (testé), `src/scenes/PassageScene.ts`.

**Les appuis.**

- Au premier lancement, le premier appui lance le logo du studio (et le son).
- Pendant le logo, un appui passe à l'intro du jeu. En gros pixels, le logo attend cet appui, sans limite de temps ; peint, il passe la main à la fin du jingle.
- Pendant l'intro du jeu, un appui la passe : on arrive à l'écran titre. Avant, il ne passait qu'au plan suivant.
- Dans la séquence de la bouteille, rien ne change : un appui passe au plan suivant.

**La boucle.** Sur l'écran titre, sans un geste pendant une minute, l'intro repasse depuis le logo du studio, comme sur les jeux de l'époque. Le logo en gros pixels y attend aussi un appui.

**La veille.** Pendant tout le jeu, l'écran reste allumé : ni veille, ni économiseur d'écran (`src/core/ecranAllume.ts`).

**La disquette en relief (22 décembre 2026).** Quand l'appareil le permet, la puce graphique dessine la disquette du passage à la place des polygones. Le joueur voit un vrai objet, tiède dans la nuit : une coque de plastique aux arêtes claires, un volet de métal où un reflet glisse quand elle tourne, une étiquette de papier mat.

- **Le déroulé ne change pas d'un pas** : même place, mêmes poses, mêmes sons. Le numéro et l'étoile apparaissent au rythme du crayon.
- **La lumière raconte.** La disquette tiédit pendant que l'enfant dessine. En vol, elle laisse une traîne de poussière d'or et de flocons, et dore la neige autour d'elle. Au-dessus du lecteur, elle respire. Dans la fente, sa chaleur passe au lecteur, qui reste allumé comme une veilleuse.
- **Ce qui reste à l'image peinte** : la nuit, la neige, les textes, le lecteur, derrière ; la main de l'enfant, devant, dans une image à part qui se déplace.
- **Toujours un secours.** L'effet s'ouvre pendant le grésillement, la voix et la cloche. S'il n'est pas prêt quand la disquette apparaît, les polygones restent jusqu'au bout de ce passage : rien ne change sous les yeux. `?3d=non` les garde toujours.
- **Le code** : `src/gpu/passage/` (testé, `tests/gpu-passage.test.ts`). `forme.ts` : la coque et sa place à l'écran ; `etiquette.ts` : l'étiquette, où chaque point sait quand le crayon le touche ; `lumiere.ts` : les lumières, la traîne, tout ce que la puce reçoit ; `passage.wgsl` : les matières ; `disquette.ts` : le dessin, en deux passes.

**La notice.** Avant chaque épreuve du fil (la ville après la bouteille, chaque étape de la route, les étangs, la plaine, le vol), donc après le passage : un écran qui dit l'histoire, le but et les touches de ce que le joueur tient. Un appui lance l'épreuve. Pas de notice pour une épreuve ouverte par son adresse, ni après une défaite. `?de=plaine#notice` l'ouvre seule. Voir [notice.md](notice.md) ; le code : `src/notice/` (testé), `src/scenes/NoticeScene.ts`.

**Aller droit à un écran.** Ajouter son nom à la fin de l'adresse : `#titre`, `#bouteille`, `#marche`, `#montee`, `#fenetre`, `#studio`, `#ville` (le premier niveau), `#route` (le deuxième), `#guru` (l'écran de défaite, [defaite.md](defaite.md)), `#passage` (l'écran de la disquette, de la route vers le relais). Exemple : https://mromain-dev.github.io/noel-saarburg/#titre (`src/core/depart.ts`).

## L'écran titre

Remplacé le 21 décembre 2026 (branche `ecran-titre`, [PLAN_ECRAN_TITRE.md](../PLAN_ECRAN_TITRE.md)) par une image peinte dans le style du cadre de la ville (`assets/ecran-titre/ecran.png`, 456 × 256) : une chambre chaude, une grande fenêtre de bois sculpté et doré garnie de houx, la ville de Saarburg la nuit derrière les trois carreaux, un peu de buée dans les coins, une bougie allumée sur l'appui, et une plaque bleu nuit bordée d'or pour le menu. Le titre « THIS OLD DREAM » est un logo dessiné (`assets/ecran-titre/lettre-00.png` à `lettre-11.png`), arrivé lettre par lettre puis traversé d'un reflet d'or toutes les huit secondes environ.

L'intro ne change pas : la fenêtre givrée garde le titre une demi-seconde, glisse vers le noir par la palette (0,5 s), puis le nouvel écran sort du noir (0,5 s), sans couture dans la musique. Si on arrive d'ailleurs (intro passée, fin d'une partie), l'écran sort du noir par la palette (0,6 s).

Derrière les vitres, la ville vit discrètement : la neige tombe dans les trois carreaux (plus rare dans la buée), la cascade coule, le sapin clignote, quelques fenêtres palpitent et la flamme de la bougie vacille, par cycles de couleurs.

Le menu tient dans la plaque bleu nuit de l'appui, en une rangée centrée (deux ou trois choix, l'invite dessous dans la plaque), ou sur deux rangées centrées (quatre choix avec CONTINUER, l'invite sur l'appui juste au-dessus) :

| Choix | Effet |
| --- | --- |
| CONTINUER | Seulement avec une partie gardée, et alors en premier. Reprend le fil à la halte où on l'a laissé (`continuer`, `src/scenes/fil.ts`). Plus tard, il ramènera dans la chambre ([progression.md](progression.md), « La chambre »). |
| JOUER, ou NOUVELLE PARTIE avec une partie gardée | Lance la séquence de la bouteille. Avec une partie gardée, demande d'abord : « EFFACER LA PARTIE GARDÉE ? » (depuis le 22 décembre 2026). La réponse en cours est « NON, LA GARDER » : un doigt à côté ou un appui de trop ne perd rien. Échap, ou le bouton de droite de la manette, ramène au menu. |
| REVOIR L'INTRO | Relance tout depuis le logo du studio ; la musique reprend au début. |
| PLEIN ÉCRAN (ou FENÊTRE) | Seulement là où le navigateur le permet. Sur iPhone, une ligne explique à la place : Partager, puis écran d'accueil. |

Le choix en cours s'allume comme un bouton enfoncé de l'écran de la ville : lettres d'or, bordure dorée et cœur chaud qui respire doucement. Les autres cartouches portent des lettres blanc bleuté cernées d'un fin filet sombre. Le pied (« INFINITE MEGA STARS », ou les deux lignes de l'iPhone) s'écrit en petit sous le logo.
Quand on quitte l'écran, le menu s'efface puis tout glisse vers le noir par la palette (`DUREES.sortie`).

**Commandes.**

| | Choisir | Valider |
| --- | --- | --- |
| Clavier | Flèches gauche/droite ou haut/bas (ou Z, S, Q, D, W, A) | Entrée ou Espace ; F : plein écran |
| Manette | Croix ou stick (dans les deux sens) | Bouton du bas (A, Croix) ou Start |
| Souris | Survoler un cartouche | Clic |
| Tactile | | Toucher un cartouche ; toucher ailleurs prend le choix en cours |

L'invite suit ce que le joueur a en main : « ENTRÉE : CHOISIR », « TOUCHE POUR CHOISIR », « A : CHOISIR » (ou « CROIX », selon la manette). Elle pâlit une demi-seconde sur deux sans disparaître.
Les premiers instants (0,3 s), les appuis ne comptent pas : celui qui a passé l'intro ne lance pas le jeu.
Bruitage : le doigt sur la vitre. Musique : celle de l'intro continue, dans sa boucle de l'écran titre (36 s, [ouverture.md](ouverture.md), « La musique »). Si on a passé l'intro, elle saute en fondu à cette boucle ; si on arrive directement (`#titre`), elle y commence.

**Couleurs.** L'écran compte 200 couleurs (`assets/ecran-titre/ecran.palette.json`) et le logo 40 (`assets/ecran-titre/logo.palette.json`). Les cycles, la neige, le reflet d'or et le menu prennent toutes leurs teintes dans ces deux palettes : aucune teinte n'est ajoutée hors fondus, et chaque ligne reste sous 256 couleurs, même pendant les fondus par la palette. Un test le vérifie.

**Fichiers.**

| Quoi | Où |
| --- | --- |
| Choix, mise en page, zones à toucher, invite, durées | `src/menu/menu.ts` |
| Zones relevées (plaque, carreaux, logo) et cycles de couleurs | `src/menu/places.ts` |
| Image (décor peint, neige, logo, menu, fondus par palette) | `src/menu/rendu.ts` |
| Écran : clavier, manette, souris, tactile | `src/scenes/MenuScene.ts` |
| Images converties et palettes | `assets/ecran-titre/` |
| Premier écran d'après l'adresse | `src/core/depart.ts` |
| Tests | `tests/menu.test.ts` |

## Ce qui reprend The End of All Stars, ce qui change

Repris : le titre en haut, le nom du studio, l'invite qui clignote et change selon les commandes, le choix en cours qui bat, le plein écran dans le menu, la ligne pour l'iPhone, l'intro qu'on peut revoir.
Changé : les choix sont en colonne (le carreau est étroit), et le fond est l'image de l'intro, pas un décor à part.
CONTINUER est venu le 10 décembre 2026, avec la partie gardée. Pas repris, faute de matière pour l'instant : NIVEAUX, SCORES.

## Le logo du studio

Tranché par Mathieu le 29 novembre 2026 : la séquence titre du studio ([titre.md](titre.md)) remplace l'ancien écran « Infinite Mega Stars présente » (logo calculé, barres copper). L'ancien écran et `src/studio/` sont retirés ; ils restent dans l'historique du dépôt. Sa neige qui tient sur les lettres et son « PRÉSENTE » sont repris à la fin de la nouvelle séquence (`src/titre/neige.ts`).
La règle « pas d'étoiles en 3D » vaut toujours pour l'intro du jeu, pas pour le logo du studio.
Depuis le 22 décembre 2026, c'est sa version en gros pixels calculée en 3D qui joue ; la peinte la remplace sur un appareil sans WebGPU ou trop lent ([titre.md](titre.md), « Dans le jeu »).
Dans le code, cet écran s'appelle `titre` ; dans une adresse, `#titre` ouvre l'écran titre du jeu, et `#studio` le logo.

## Plus d'écran « Insère la disquette 1 »

Retiré le 29 novembre 2026, à la demande de Mathieu : il ne servait qu'à obtenir le geste que les navigateurs exigent avant de jouer du son.
Ce geste reste nécessaire. Le logo du studio l'attend lui-même : les étoiles dérivent et « APPUIE POUR LANCER » clignote, comme sur sa page à part.
Quand l'intro repasse, le son tourne déjà : le logo part tout seul.
L'écran « Insère la disquette 2 » entre deux mondes ([conception.md](conception.md)) est venu le 10 décembre 2026 : c'est le passage (plus haut, « L'ordre »).

## À trancher


- **Le juke-box** (menu pour réécouter les musiques, façon Turrican 2, prévu dans [conception.md](conception.md)) : sa place est sur cet écran. Pas fait : il n'y a que deux musiques. Autre place proposée le 2 décembre 2026 : le poste radio de la chambre ([hub.md](hub.md)).
- **À l'œil** : la lisibilité du menu sur téléphone, le rouge du choix en cours.
- **Le nouvel écran titre** : une image peinte dans le style de la ville (la chambre, la fenêtre sculptée, la buée, la ville la nuit), un logo dessiné, le menu sur l'appui. L'intro ne change pas ; un fondu mène au nouvel écran. Chantier confié à Antigravity le 21 décembre 2026 ([PLAN_ECRAN_TITRE.md](../PLAN_ECRAN_TITRE.md)). Avant qu'il soit fusionné, cette page décrit l'écran d'aujourd'hui.
