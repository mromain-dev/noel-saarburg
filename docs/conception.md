# Conception

## L'idée

Un cadeau de Mathieu à son frère Pierre : une aventure qui rend hommage aux jeux Amiga de leur enfance, et à leur enfance elle-même.
Elle commence en hiver, à Noël, à Saarburg, puis passe par Lure. Forêts de sapins, neige, l'Est de la France et l'Allemagne.

Le héros s'appelle Peter, un adulte. Une lettre trouvée dans une bouteille l'envoie sauver un enfant dont on ne saura jamais le nom. L'histoire : [histoire.md](histoire.md).
Au fil de l'aventure, il retrouve qui il est : il se reconnecte entre son cœur d'enfant et son cœur d'adulte.

Le jeu parle au joueur, jamais à Pierre. Pierre y jouera, et l'histoire lui fera écho.

## Peter et l'enfant

Précisé par Mathieu le 28 novembre 2026. À respecter dans chaque image et chaque sprite.

- **L'enfant** : cheveux châtain clair, raides ; yeux marron.
- **Peter, l'adulte** : cheveux très bruns, raides.

## Le thème se joue, il ne s'explique pas

- **Deux héros à jouer.** L'enfant est petit, passe partout, voit ce qui est caché, joue. Peter conduit, gère, combat. Quand l'enfant devient jouable : voir [histoire.md](histoire.md).
- Chaque monde réclame plutôt l'un ou l'autre ; le dernier oblige à passer de l'un à l'autre sans arrêt.
- Aucun texte n'explique le thème, aucune morale à la fin. Le joueur fait le lien.
- Un cadeau touche par des détails que seuls les deux frères connaissent : les souvenirs de Mathieu (voir plus bas) passent avant toute idée générique.

## Les mondes

Chaque jeu de l'enfance donne un type de niveau. Le voyage dans le temps, emprunté aux Voyageurs du Temps, relie les mondes et justifie de changer de genre.
Trois mondes courts et réussis valent mieux que sept bancals : l'histoire décidera lesquels garder.
Proposition du 2 décembre 2026 : un type de jeu par niveau, justifié par le scénario ([mondes.md](mondes.md)). On y part d'une chambre d'enfant ([hub.md](hub.md)).
**Décidé le 6 décembre 2026** : la course est le fil rouge ; après chacune de ses cinq étapes, une épreuve d'un autre genre. Les sept jeux y sont, et tous sont dans la liste des jeux préférés de Pierre ([jeux-preferes.md](jeux-preferes.md), 20 décembre 2026). L'ordre, les lieux et les héros de chaque épreuve : [progression.md](progression.md), qui passe avant le tableau ci-dessous.

| Jeu évoqué | Type de niveau | Lieu | Héros sollicité | Commandes idéales |
| --- | --- | --- | --- | --- |
| Les Voyageurs du Temps | Prologue, passages entre mondes | Saarburg, la fenêtre, le marché de Noël | L'adulte qui a oublié | Souris, tactile |
| Shadow of the Beast | Plaine contemplative, long défilement, révélation | Ruines du château de Saarburg | L'enfant qui revient | Manette, clavier |
| Lotus Turbo Challenge 2 | Course contre la montre, points de contrôle, météo | Route enneigée vers les Vosges | L'adulte au volant, l'enfant passager | Manette, écran partagé à deux |
| Spindizzy Worlds | Glisse et équilibre, élan, pas de saut | Étangs gelés du plateau des Mille Étangs, près de Lure | L'enfant | Téléphone incliné |
| Dynablaster | Arène de duel, bombes, bonus, crâne maudit | Bataille de boules de neige | Les deux frères | Plusieurs manettes |
| Turrican 2 | Grand niveau d'action, exploration, passage en vaisseau | Forêt de sapins, la nuit | L'adulte en armure | Manette |
| Dune | Gestion : récolte, échéance, deux fins | À trancher : le désert jure avec l'hiver (étendue gelée, ou on l'abandonne) | L'adulte | Souris, tactile |

## Décors réels

- **Saarburg** : une cascade d'une vingtaine de mètres au milieu de la vieille ville, entre les maisons à colombages ; pendant l'Avent, un sapin illuminé suspendu au-dessus ; les ruines du château sur l'éperon rocheux ; la fonderie de cloches Mabilon, devenue musée.
  Une cloche qui sonne pour changer d'époque : la machine à voyager dans le temps du jeu.
- **Lure** : en bordure du plateau des Mille Étangs, la « Petite Finlande » (environ 850 étangs, forêts de hêtres, de chênes et de sapins).

## Rituels Amiga à placer

- L'écran « Insérez la disquette 2 » comme passage d'un monde à l'autre.
- Le « Guru Meditation » rouge clignotant comme écran de défaite.
- Des mots de passe de niveau, façon Lotus, qui sont des blagues entre frères.
- Un menu « juke-box » pour réécouter les musiques, façon Turrican 2. Proposé le 2 décembre 2026 : le cadran du poste radio de la chambre ([hub.md](hub.md)).

## Ce que la nostalgie embellit (à ne pas reproduire)

Shadow of the Beast était plus beau que jouable ; le solo de Dynablaster lassait vite ; l'écran partagé de Lotus 2 tournait deux fois moins vite.
On garde l'émotion du souvenir, pas les défauts.

## Direction artistique

Réponses de Mathieu, le 28 novembre 2026, après le premier essai en ligne. Détail : [storyboard.md](storyboard.md).

- **Couleurs.** L'intro manquait de couleurs vives pour un jeu de Noël. Nouvelle palette : la nuit bleu roi de Monkey Island, avec les violets et le turquoise de Day of the Tentacle.
- **Éclat** (1er décembre 2026). Le but n'est pas d'imiter un rendu Amiga, mais de retrouver les couleurs éclatantes du souvenir d'enfant. La conversion des images ternissait un peu (ses moyennes tirent vers le gris). Toutes les images passent donc par l'éclat : les teintes ternes prennent de la couleur, les sombres descendent, les claires montent ; les gris, la neige et la peau bougent peu. Un seul réglage pour tout le jeu : `ECLAT`, dans `scripts/outils-images.mjs`.
- **Rythme.** L'intro était trop courte. Elle passe à environ deux minutes, en six plans.
- **Cycle de couleurs.** Oui : cascade, guirlandes, fenêtres qui s'allument, fumées, étoiles, forge, eau de la Sarre, givre illuminé.
- **Copper.** Oui : ciel en dégradé, barres de couleur, reflets dans l'eau. La règle devient 32 couleurs au plus par ligne. Le 28 novembre 2026, passage à l'Amiga AGA (A1200) : 256 couleurs par ligne, 16 millions de teintes.
- **Parallaxe.** Oui, pour la marche du porteur dans la ville.
- **Effets de démo** (plasma, étoiles en 3D, texte qui ondule) : non.
- **Animation.** Le 28 novembre 2026, Mathieu avait demandé du vectoriel pour ce qui bouge dans les séquences (aplats, traits, pantins). Le 29 novembre, après la première séquence, il revient aux images : ce qui bouge est dessiné image par image, en poses tirées de planches, comme le porteur de la marche. Seule la lettre de l'enfant reste en vectoriel : l'écriture et les dessins qui se tracent au crayon (moteur : `src/vectoriel/`). Voir [bouteille.md](bouteille.md). Le 11 décembre 2026, Mathieu assouplit la règle : le vectoriel a sa place quand il est plus pertinent qu'une image, ou quand il le demande. Premier usage : l'étiquette de la disquette, où l'enfant trace le numéro et une étoile.

- **Effets et façon Amiga** (1er décembre 2026). Mathieu demande d'imiter l'Amiga AGA sans trop se contraindre. Quatre règles restent fixes (résolution, 256 couleurs par ligne, pas de 1/50 de seconde, hasard à graine) ; le reste se juge à l'œil. Le code a le droit de faire des images quand il s'y prête mieux : effets spéciaux, flammes, eau qui coule, effets de matière, neige, pluie, étincelles. Voir [effets.md](effets.md).
- **Couleurs des effets** (4 décembre 2026). Mathieu pose une nouvelle règle : on fait du pixel art, et le pixel art garde 256 couleurs au plus par ligne (AGA). Les effets calculés par le code n'ont plus de limite de couleurs, comme le mode HAM8 de l'AGA (262 144 teintes à l'écran) : un vrai dégradé lisse, une vraie transparence, une lumière qui simule le relief. La trame et les paliers restent un choix de style. Voir [effets.md](effets.md).
- **La lumière de la nuit** (5 décembre 2026). Après les brouillons et le banc, Mathieu choisit la lumière qui simule le relief : le relief, les reflets sur la neige, les ombres, la lune et la lanterne du veilleur, sans halo, rendue par paliers. Les lumières fixes se calculent une fois ; seule la lampe qui bouge se refait à chaque image. Voir [effets.md](effets.md). Le même jour, elle éclaire le premier niveau : la lanterne de Peter, la lune, le veilleur, la forge et le réchaud ([ville.md](ville.md)). Après l'essai, elle ne dépasse plus jamais la couleur du dessin, et les fenêtres gagnent un petit halo, quatre pixels au plus.

## Questions ouvertes

Elles attendent une réponse de Mathieu. Une session qui en obtient une la reporte ici, puis la retire de la liste.
Les questions de l'histoire (la lettre, le premier indice, la fin) sont dans [histoire.md](histoire.md).

- **Souvenirs.** Un premier, donné le 29 novembre 2026 : Minou, le chat en peluche du frère de Mathieu quand il était petit (`assets/sources/chat-peluche.jpg`). Il attend Peter dans la pièce de l'enfant. D'autres, donnés le 2 décembre 2026 avec six photos : la chambre aux deux lits, sa fenêtre sur le parc et la balançoire, la résidence au milieu des autres, l'armoire, le petit poste radio à micro, la navette spatiale blanche, le dinosaure qui porte une capsule ([hub.md](hub.md)). Il en faut d'autres : cinq à dix souvenirs précis : la chambre, la manette ou le joystick, un jeu qu'on se disputait, une phrase de famille, un Noël en particulier. Ils passent avant toute autre idée.
- **Mathieu dans le jeu ?** Apparaît-il, comme le guide qui aide Peter à se souvenir ?
- **La musique.** Avis à l'écoute de « Sapin de Saarburg », quatrième version (29 novembre 2026) : elle suit maintenant l'intro plan par plan, puis tourne sous l'écran titre (`music/README.md`). L'écouter avec les cloches : `npm run ecoute -- music/sapin-de-saarburg.mod --intro` ; le prompt pour Gemini est dans [ouverture.md](ouverture.md). Première écoute par Gemini le 29 novembre 2026, puis huit corrections (journal de [composer.md](composer.md)). À réécouter surtout : la boîte à musique (glockenspiel de ST-02, maintenant une octave plus haut et sans filtre), le passage en sol majeur à minuit, la musique sous les cloches (le prompt de l'écoute suivante est dans [ouverture.md](ouverture.md)). La mélodie de « O Tannenbaum » a été relue note par note, de mémoire, contre la version la plus chantée : reste à le confirmer à l'oreille. Juger aussi le tempo et la couleur visée, celle de David Whittaker et Tim Wright.
- **Dune ou Dune II ?** Lequel Pierre a-t-il joué ? Sa liste (20 décembre 2026) dit « Dune » : sans doute le premier, à confirmer. Le premier mêle aventure et gestion, le second est un jeu de stratégie en temps réel. La réponse change le type de niveau. Reste aussi à trancher le lieu (voir le tableau des mondes).
- **Premier essai en ligne.** Retours sur l'intro publiée (https://mromain-dev.github.io/noel-saarburg/) : reflet dans la vitre, lisibilité et commandes sur téléphone. (Couleurs et rythme : réponse dans « Direction artistique ».)
- **Titre du jeu.** « This Old Dream » depuis le 28 novembre 2026 ; ça peut encore changer. Avant : « Noël à Saarburg ».

## Références

- Analyse des jeux et de leurs moments cultes : document « Hommage Amiga : ce qui a marqué les joueurs » (https://claude.ai/artifact/E5bY1Kqsk2u5tWsTJKZ69V).
- Storyboard de l'intro, avec vignettes animées : https://claude.ai/artifact/JnYzdkdggmbg2iqvp4Pdss
