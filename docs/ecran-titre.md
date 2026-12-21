# L'ordre des écrans et l'écran titre

Mis en ordre le 29 novembre 2026, à la demande de Mathieu. L'écran titre s'inspire de celui de The End of All Stars.

## L'ordre

| Écran | Durée | Ce qui s'y passe | Ensuite |
| --- | --- | --- | --- |
| 1. Le logo du studio (`TitreScene`) | 24 s | Au premier lancement, les étoiles dérivent et « APPUIE POUR LANCER » clignote : il faut un geste pour le son. Puis les lettres d'Infinite Mega Stars arrivent du fond des étoiles, sur la fanfare du studio. La neige tombe et tient sur les lettres. La flûte de Pan joue alors le début de « O Tannenbaum », le thème du jeu, et « PRÉSENTE » s'écrit sous le logo. Voir [titre.md](titre.md). | L'intro du jeu |
| 2. L'intro du jeu (`MarcheScene`, `MonteeScene`, `OuvertureScene`) | 108 s | La marche du porteur (la musique de l'intro démarre), la montée, la fenêtre, minuit. Le titre s'écrit dans le givre. Voir [ouverture.md](ouverture.md). | L'écran titre |
| 3. L'écran titre (`MenuScene`) | jusqu'au choix | La même fenêtre, le titre écrit, et le menu. | Selon le choix |
| 4. La séquence de la bouteille (`BouteilleScene`) | 2 min environ | L'introduction avant le premier niveau. Voir [bouteille.md](bouteille.md). | Le premier niveau |
| 5. Le premier niveau (`VilleScene`, la ville, [ville.md](ville.md)) | dix à quinze minutes | Du quai au chat en peluche, dans la pièce de l'enfant. | Le fil |
| 6. Le fil (`src/scenes/fil.ts`) | | Depuis le 10 décembre 2026 : la partie est gardée, puis le passage (`PassageScene`) mène à la halte suivante qui a son écran ([progression.md](progression.md)). La chambre n'existe pas encore : elle est sautée. | La route |
| 7. La route (`RouteScene`, [route.md](route.md)) | un quart d'heure | Les cinq étapes, d'une traite (le lot 2 s'arrêtera au bout de chacune). Une épreuve qui a son écran passera par la disquette ; aucune n'en a encore. | « À suivre » |
| 8. « À suivre » (`HubScene`) | jusqu'à un appui | Noir, la neige, « À suivre » : l'écran de la fin, en attendant qu'elle soit faite. | L'écran titre |

**Le passage.** Entre deux haltes. De la route vers une épreuve : le poste grésille, une ligne de l'enfant, la cloche, puis l'écran « Insère la disquette 2 » (3, 4…) : la disquette est posée dans le vide, à plat : on n'en voit que la tranche. La main de l'enfant arrive, un crayon de couleur entre ses cinq doigts, le bras dans une manche de laine rouge aux proportions d'un vrai enfant, et dessine sur l'étiquette (le crayon prend la couleur du trait, il gratte, il se lève entre deux traits). La main repart ; la disquette décolle, se redresse en faisant un tour sur elle-même (on voit passer son dos et son moyeu) et vole jusqu'au-dessus du lecteur : on découvre le numéro et l'étoile coloriée. Tout cela en polygones, en perspective, éclairé selon l'angle (`src/passage/disquette3d.ts`, `src/passage/main.ts`) ; l'étiquette en traits (`src/passage/etiquette.ts`). Au-dessus du lecteur, une lueur chaude l'entoure, deux flèches montrent la fente. Un appui (un appui trop tôt presse le rituel sans rien sauter) : la disquette descend dans la fente, le voyant s'allume. On entend le lecteur de l'Amiga, fabriqué par calcul (`lecteurDeDisquette`, `src/audio/audio.ts`) : la disquette qui se cale, le moteur qui tourne, la tête qui file d'un trait, puis un « clic » par piste lue. Trois secondes, puis le noir. D'une épreuve vers la route : la cloche, le regard sur la chambre (pour Noël, en image fixe : les choses rapportées reprennent leurs couleurs, `src/passage/regard.ts`), le noir. `?de=etangs#passage` ouvre ce passage seul. Sinon : un fondu au noir. Le numéro se compte : chaque épreuve qui a son écran prend le suivant (à Noël : 2, 3, 4). Le code : `src/passage/` (testé), `src/scenes/PassageScene.ts`.

**Les appuis.**

- Au premier lancement, le premier appui lance le logo du studio (et le son).
- Pendant le logo, un appui passe à l'intro du jeu.
- Pendant l'intro du jeu, un appui la passe : on arrive à l'écran titre. Avant, il ne passait qu'au plan suivant.
- Dans la séquence de la bouteille, rien ne change : un appui passe au plan suivant.

**La boucle.** Sur l'écran titre, sans un geste pendant une minute, l'intro repasse depuis le logo du studio, comme sur les jeux de l'époque.

**Aller droit à un écran.** Ajouter son nom à la fin de l'adresse : `#titre`, `#bouteille`, `#marche`, `#montee`, `#fenetre`, `#studio`, `#ville` (le premier niveau), `#route` (le deuxième), `#guru` (l'écran de défaite, [defaite.md](defaite.md)), `#passage` (l'écran de la disquette, de la route vers le relais). Exemple : https://mromain-dev.github.io/noel-saarburg/#titre (`src/core/depart.ts`).

## L'écran titre

C'est la fenêtre de la fin de l'intro, arrêtée au moment où le titre est écrit dans le givre. L'image ne coupe pas : l'intro se pose, le menu apparaît en tramage.
Derrière le givre, la ville vit toujours : la neige tombe, la cascade coule, le sapin clignote à travers les lettres du titre.
Si on arrive d'ailleurs (intro passée, fin de la bouteille), l'écran sort du noir en tramage.

Le menu tient dans le grand carreau, entre le titre et l'empreinte de la main :

| Choix | Effet |
| --- | --- |
| CONTINUER | Seulement avec une partie gardée, et alors en premier. Reprend le fil à la halte où on l'a laissé (`continuer`, `src/scenes/fil.ts`). Plus tard, il ramènera dans la chambre ([progression.md](progression.md), « La chambre »). |
| JOUER | Efface la partie gardée et lance la séquence de la bouteille. |
| REVOIR L'INTRO | Relance tout depuis le logo du studio ; la musique reprend au début. |
| PLEIN ÉCRAN (ou FENÊTRE) | Seulement là où le navigateur le permet. Sur iPhone, une ligne explique à la place : Partager, puis écran d'accueil. |

Le choix en cours est entre deux marques (`> JOUER <`) et bat entre deux rouges. Sous les lettres, le givre est plus épais : le texte reste net.
Quand on quitte l'écran, le menu s'efface et le givre recouvre le titre et l'empreinte (2 s) : c'est l'ancienne fin de l'intro.

**Commandes.**

| | Choisir | Valider |
| --- | --- | --- |
| Clavier | Flèches haut et bas (ou Z, S, W) | Entrée ou Espace ; F : plein écran |
| Manette | Croix ou stick | Bouton du bas (A, Croix) ou Start |
| Souris | Survoler un choix | Clic |
| Tactile | | Toucher un choix ; toucher ailleurs prend le choix en cours (JOUER) |

L'invite, sous les choix, suit ce que le joueur a en main : « ENTRÉE : CHOISIR », « TOUCHE POUR CHOISIR », « A : CHOISIR » (ou « CROIX », selon la manette).
Les premiers instants (0,3 s), les appuis ne comptent pas : celui qui a passé l'intro ne lance pas le jeu.
Bruitage : le doigt sur la vitre, celui du titre. Musique : celle de l'intro continue, dans sa boucle de l'écran titre (36 s, [ouverture.md](ouverture.md), « La musique »). Si on a passé l'intro, elle saute en fondu à cette boucle ; si on arrive directement (`#titre`), elle y commence.

**Couleurs.** Le menu n'ajoute aucune teinte : il prend les siennes dans la palette de la fenêtre. Un test le vérifie.

**Fichiers.**

| Quoi | Où |
| --- | --- |
| Choix, mise en page, zones à toucher, invite, durées | `src/menu/menu.ts` |
| Image | `src/menu/rendu.ts` (elle prolonge `src/ouverture/rendu.ts`) |
| Écran : clavier, manette, souris, tactile | `src/scenes/MenuScene.ts` |
| La fenêtre, préparée pour les deux écrans | `src/scenes/fenetre.ts` |
| Premier écran d'après l'adresse | `src/core/depart.ts` |
| Tests | `tests/menu.test.ts` |

## Ce qui reprend The End of All Stars, ce qui change

Repris : le titre en haut, le nom du studio, l'invite qui clignote et change selon les commandes, le choix en cours qui bat, le plein écran dans le menu, la ligne pour l'iPhone, l'intro qu'on peut revoir.
Changé : les choix sont en colonne (le carreau est étroit), et le fond est l'image de l'intro, pas un décor à part.
CONTINUER est venu le 10 décembre 2026, avec la partie gardée. Pas repris, faute de matière pour l'instant : NIVEAUX, SCORES.

## Le logo du studio

Tranché par Mathieu le 29 novembre 2026 : la séquence titre du studio ([titre.md](titre.md)) remplace l'ancien écran « Infinite Mega Stars présente » (logo calculé, barres copper). L'ancien écran et `src/studio/` sont retirés ; ils restent dans l'historique du dépôt. Sa neige qui tient sur les lettres et son « PRÉSENTE » sont repris à la fin de la nouvelle séquence (`src/titre/neige.ts`).
La règle « pas d'étoiles en 3D » vaut toujours pour l'intro du jeu, pas pour le logo du studio.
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
