# L'ordre des écrans et l'écran titre

Mis en ordre le 29 novembre 2026, à la demande de Mathieu. L'écran titre s'inspire de celui de The End of All Stars.

## L'ordre

| Écran | Durée | Ce qui s'y passe | Ensuite |
| --- | --- | --- | --- |
| 1. Le logo du studio (`TitreScene`) | 24 s | Au premier lancement, les étoiles dérivent et « APPUIE POUR LANCER » clignote : il faut un geste pour le son. Puis les lettres d'Infinite Mega Stars arrivent du fond des étoiles, sur la fanfare du studio. La neige tombe et tient sur les lettres. La flûte de Pan joue alors le début de « O Tannenbaum », le thème du jeu, et « PRÉSENTE » s'écrit sous le logo. Voir [titre.md](titre.md). | L'intro du jeu |
| 2. L'intro du jeu (`MarcheScene`, `MonteeScene`, `OuvertureScene`) | 108 s | La marche du porteur (la musique de l'intro démarre), la montée, la fenêtre, minuit. Le titre s'écrit dans le givre. Voir [ouverture.md](ouverture.md). | L'écran titre |
| 3. L'écran titre (`MenuScene`) | jusqu'au choix | La même fenêtre, le titre écrit, et le menu. | Selon le choix |
| 4. La séquence de la bouteille (`BouteilleScene`) | 2 min environ | L'introduction avant le premier niveau. Voir [bouteille.md](bouteille.md). | Le premier niveau |
| 5. Le premier niveau (`VilleScene`, la ville, [ville.md](ville.md)) | dix à quinze minutes | Du quai au chat en peluche, dans la pièce de l'enfant. | Le « hub » |
| 6. Le « hub » (`HubScene`) | jusqu'à un appui | Noir, la neige, « À suivre », en attendant la chambre d'enfant ([hub.md](hub.md), conçue le 2 décembre 2026). | L'écran titre |

**Les appuis.**

- Au premier lancement, le premier appui lance le logo du studio (et le son).
- Pendant le logo, un appui passe à l'intro du jeu.
- Pendant l'intro du jeu, un appui la passe : on arrive à l'écran titre. Avant, il ne passait qu'au plan suivant.
- Dans la séquence de la bouteille, rien ne change : un appui passe au plan suivant.

**La boucle.** Sur l'écran titre, sans un geste pendant une minute, l'intro repasse depuis le logo du studio, comme sur les jeux de l'époque.

**Aller droit à un écran.** Ajouter son nom à la fin de l'adresse : `#titre`, `#bouteille`, `#marche`, `#montee`, `#fenetre`, `#studio`, `#ville` (le premier niveau), `#guru` (l'écran de défaite, [defaite.md](defaite.md)). Exemple : https://mromain-dev.github.io/noel-saarburg/#titre (`src/core/depart.ts`).

## L'écran titre

C'est la fenêtre de la fin de l'intro, arrêtée au moment où le titre est écrit dans le givre. L'image ne coupe pas : l'intro se pose, le menu apparaît en tramage.
Derrière le givre, la ville vit toujours : la neige tombe, la cascade coule, le sapin clignote à travers les lettres du titre.
Si on arrive d'ailleurs (intro passée, fin de la bouteille), l'écran sort du noir en tramage.

Le menu tient dans le grand carreau, entre le titre et l'empreinte de la main :

| Choix | Effet |
| --- | --- |
| JOUER | Lance la séquence de la bouteille. |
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
Pas repris, faute de matière pour l'instant : CONTINUER (pas encore de sauvegarde), NIVEAUX, SCORES.

## Le logo du studio

Tranché par Mathieu le 29 novembre 2026 : la séquence titre du studio ([titre.md](titre.md)) remplace l'ancien écran « Infinite Mega Stars présente » (logo calculé, barres copper). L'ancien écran et `src/studio/` sont retirés ; ils restent dans l'historique du dépôt. Sa neige qui tient sur les lettres et son « PRÉSENTE » sont repris à la fin de la nouvelle séquence (`src/titre/neige.ts`).
La règle « pas d'étoiles en 3D » vaut toujours pour l'intro du jeu, pas pour le logo du studio.
Dans le code, cet écran s'appelle `titre` ; dans une adresse, `#titre` ouvre l'écran titre du jeu, et `#studio` le logo.

## Plus d'écran « Insère la disquette 1 »

Retiré le 29 novembre 2026, à la demande de Mathieu : il ne servait qu'à obtenir le geste que les navigateurs exigent avant de jouer du son.
Ce geste reste nécessaire. Le logo du studio l'attend lui-même : les étoiles dérivent et « APPUIE POUR LANCER » clignote, comme sur sa page à part.
Quand l'intro repasse, le son tourne déjà : le logo part tout seul.
L'idée d'un écran « Insère la disquette 2 » entre deux mondes ([conception.md](conception.md)) reste ouverte.

## À trancher


- **Le juke-box** (menu pour réécouter les musiques, façon Turrican 2, prévu dans [conception.md](conception.md)) : sa place est sur cet écran. Pas fait : il n'y a que deux musiques. Autre place proposée le 2 décembre 2026 : le poste radio de la chambre ([hub.md](hub.md)).
- **CONTINUER** : prévu avec la partie gardée, à l'étape 7 du plan de la chambre ([PLAN_HUB.md](../PLAN_HUB.md)).
- **À l'œil** : la lisibilité du menu sur téléphone, le rouge du choix en cours.
