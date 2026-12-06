# Les niveaux : un type de jeu par niveau

Écrit le 2 décembre 2026, à la demande de Mathieu : « un type de jeu par niveau, justifié par le scénario ».
Tout ce qui suit le premier niveau est **proposé par Claude** et attend l'avis de Mathieu. Ce qui est décidé est dit « décidé ».

La mission, dictée par Mathieu : voyager à travers le temps (et les façons de jouer), **retrouver** l'enfant, le **protéger**, puis le **libérer**.
D'où l'on part : la chambre ([hub.md](hub.md)). L'histoire : [histoire.md](histoire.md). Les jeux évoqués : [conception.md](conception.md).

## En bref

| N° | Niveau | Quand | On y entre par | Type de jeu | Jeu évoqué | Le verbe | Qui joue |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | La ville, la nuit (fait) | 25 décembre 2026 | la lettre | Exploration case par case, vue subjective | Les jeux de rôle de 1993 | Chercher | Peter |
| — | La chambre (le hub) | Noël 1986 | le chat en peluche | Aventure à pointer, vue fixe | Les Voyageurs du Temps | Choisir | Peter |
| 2 | La route | De 2026 à 1986 | le poste radio | Course contre la montre | Lotus Turbo Challenge 2 | **Retrouver** | Peter au volant, l'enfant à la radio |
| 3 | La plaine | La nuit du 24 au 25 décembre 1986 | le dinosaure | Marche et combat, long défilement | Shadow of the Beast | **Protéger** | Peter à pied, l'enfant sur le dinosaure |
| 4 | L'évasion | Le 25 décembre 1986, à l'aube | la navette | Action à pied, puis tir en vaisseau | Turrican 2 | **Libérer** | Peter à pied, l'enfant aux commandes |
| 5 | Le parc (l'épilogue) | Le matin de Noël | la fenêtre | Arène, à deux | Dynablaster | Jouer | Les deux, ensemble |

Chaque niveau dure dix à quinze minutes, comme la ville. Trois mondes courts et réussis valent mieux que sept bancals.

**Un fil dans le temps.** Les niveaux 2, 3 et 4 racontent une seule nuit, dans l'ordre : le soir de l'enlèvement, la nuit, l'aube. La fenêtre de la chambre suit cette nuit (voir « Les quatre heures », [hub.md](hub.md)).

**Une boucle.** Peter protège la nuit de l'enfant (niveau 3). Au matin, l'enfant a le courage d'écrire sa lettre. C'est cette lettre que Peter a trouvée dans la bouteille. Le jeu ne le dit pas : le joueur fait le lien.

## Niveau 1. La ville, la nuit (fait)

- **Type** : exploration case par case, en vue subjective, avec inventaire et dialogues.
- **Pourquoi** : Peter est un adulte qui enquête. Il interroge, il troque, il ouvre des portes. Le genre le plus « adulte » des jeux de l'époque.
- **Quand** : aujourd'hui. La pièce est vide : il a quarante ans de retard. Le chat en peluche est le passage vers le passé.
- Détail : [ville.md](ville.md).

## Niveau 2. La route (le poste radio) : retrouver

Le design complet, avec le jour et la nuit et la météo au hasard voulus par Mathieu, refait le 6 décembre 2026 en s'inspirant de Magnetic Fields (une étape, un visage ; la course tirée d'un code ; la lumière de la ville) : [route.md](route.md). Son plan : [PLAN_ROUTE.md](../PLAN_ROUTE.md).

**Type de jeu.** Une course contre la montre sur une route d'hiver, en cinq étapes qui ont chacune leur visage (la forêt, la nuit, le brouillard, la tempête, la vallée), avec des points de contrôle, la neige, le brouillard, le verglas.

**Pourquoi ce jouet.** Le poste a un micro au bout d'un fil en spirale, comme la radio de bord d'un camion. Un enfant y joue au routier. Dans la chambre, il grésille : une voix d'enfant appelle. C'est le premier contact.

**Pourquoi ce type de jeu.** Une course contre la montre, c'est une course contre le temps. Peter a quarante ans de retard : il les rattrape au volant.
Chaque point de contrôle fait reculer l'année : 2026, 2016, 2006, 1996, 1986. Le chronomètre compte des années.
Au bord de la route, tout vieillit à rebours : les voitures croisées, les panneaux, les lumières.

**Ce qui s'y passe.**

1. Peter roule de nuit, de la montagne vers Saarburg, sous la neige. Le poste est sur le tableau de bord.
2. La voix de l'enfant le guide, en une ligne en bas de l'écran (« Ils tournent à gauche, après le pont ! »).
3. Au dernier point de contrôle, c'est le soir du 24 décembre 1986. Devant, une voiture noire, phares allumés : celle du dessin de la lettre.
4. Peter la suit sans la perdre, jusqu'à la grande maison devant la cascade. Il la voit entrer. Il sait où et quand est l'enfant : il l'a retrouvé.
5. Il ne peut pas entrer : le temps se referme. Retour dans la chambre.

**Ce que ça change dans la chambre.** La voix du poste est nette : on peut se parler. Le dinosaure s'éveille. À la fenêtre, la neige a cessé, la lune est sortie.

**Ce qu'on reprend, ce qu'on laisse.** On garde la vitesse, les points de contrôle, la météo qui change, le temps qui presse. On laisse l'écran partagé qui ramait.
Personne n'est blessé : sortir de la route fait perdre du temps, rien d'autre.

**Pour le code.** Une route dessinée ligne par ligne (un rendu nouveau), le ciel copper, les lutins du bord de route, la neige de `src/gfx/neige.ts`.

## Niveau 3. La plaine (le dinosaure) : protéger

**Type de jeu.** Une longue marche de gauche à droite, sur une plaine qui défile sur six plans ou plus. Des ennemis arrivent des deux côtés : on les repousse juste à temps.

**Pourquoi ce jouet.** Le dinosaure porte une capsule sur son dos : une cabine où l'on met un bonhomme à l'abri. C'est le jouet qui protège.

**Pourquoi ce type de jeu.** Shadow of the Beast, c'est un monde immense et beau qu'on traverse à pied, la nuit, et des coups donnés au bon moment. C'est le genre qu'il faut pour une escorte : on marche à côté de ce qu'on protège.

**Ce qui s'y passe.**

1. La nuit du 24 au 25 décembre 1986. L'enfant est enfermé. Il s'endort.
2. Dans son rêve, son dinosaure est devenu immense. Il l'emporte dans sa capsule, loin de la grande maison, à travers une plaine de neige.
3. Les ombres le suivent : trois silhouettes à chapeau, les corbeaux de la ville. Si elles atteignent la capsule, le rêve tourne au cauchemar.
4. Peter marche à côté du dinosaure. Il les repousse à coups de boules de neige, comme dans la ville. Une ombre touchée se défait en neige.
5. Il faut tenir jusqu'à l'aube. Le ciel passe de la nuit au rose, ligne par ligne.
6. Au bout de la plaine, la révélation : le chalet du grand-père, au milieu des sapins. Celui du premier dessin de la lettre.

**Ce que ça change dans la chambre.** La navette s'éveille. À la fenêtre, c'est l'aube.

**Ce qu'on reprend, ce qu'on laisse.** On garde la beauté, la parallaxe, la lenteur, la révélation au bout. On laisse la difficulté injuste : le jeu d'origine était plus beau que jouable.

**Pour le code.** La parallaxe de la marche (`src/marche/rue.ts`), les lutins, le ciel copper qui change d'heure, la boule de neige de la ville.

## Niveau 4. L'évasion (la navette) : libérer

**Type de jeu.** Deux temps, comme dans Turrican 2 : un grand niveau d'action à pied, puis un passage en vaisseau, en tir à défilement.

**Pourquoi ce jouet.** Une navette est faite pour décoller : quitter le sol, partir. C'est le jouet qui libère. Et elle a un pilote : l'enfant.

**Pourquoi ce type de jeu.** C'est le niveau qui oblige à passer de l'un à l'autre, prévu par la conception. À pied, c'est Peter : il ouvre le chemin. En vol, c'est l'enfant : il pilote. On change de héros en changeant de façon de jouer.

**Ce qui s'y passe.**

1. Le 25 décembre 1986, avant le jour. La bouteille est partie dans la rivière.
2. Peter entre dans la grande maison de 1986. Ce n'est plus la maison vide de la ville : c'est la forteresse que l'enfant imagine. Peter y a l'armure du héros de ses jouets.
3. Il monte, étage par étage, jusqu'à la pièce aux barreaux.
4. L'enfant prend les commandes de la navette. Les barreaux sautent. Ils sortent par la fenêtre, au-dessus de la cascade.
5. Le vol : la Sarre, les toits, les sapins, puis le ciel du matin.

**Ce que ça change dans la chambre.** À la fenêtre, c'est le matin de Noël. La fenêtre s'ouvre.

**Ce qu'on reprend, ce qu'on laisse.** On garde l'élan, l'exploration, le passage en vaisseau, la grande musique. Pas de sang : les machines de la forteresse tombent en pièces de jouet.

**Version courte, si le temps manque** : le vol seul. La partie à pied vient ensuite.

**Pour le code.** Le plus gros des trois : un décor en cases, un héros qui saute et tire. Le vol reprend la parallaxe et les lutins.

## Niveau 5. Le parc (la fenêtre) : jouer

**Type de jeu.** Une arène vue de dessus, en cases, pour deux joueurs : une bataille de boules de neige. Contre l'ordinateur si on est seul.

**Pourquoi la fenêtre.** Depuis le début, on voit le parc et sa balançoire à deux sièges, vides. C'est là qu'un enfant libre va jouer.

**Pourquoi ce type de jeu.** Le dernier niveau n'est pas un combat contre un méchant. C'est une partie à deux, dans la neige, un matin de Noël. Le thème se joue : il ne s'explique pas.
Dynablaster se jouait à plusieurs, sur le même écran. C'est le jeu qu'on se disputait entre frères.

**Ce qui s'y passe.** L'arène est le parc : la balançoire au milieu, les buissons, la clôture de piquets, des bonshommes de neige qu'on fait tomber. On pose une grosse boule de neige : elle éclate en croix. Des bonus sous la neige.

**Ensuite.** Le parc reste ouvert : on y revient par la fenêtre, pour jouer à deux quand on veut.

**La fin de l'histoire** reste à écrire par Mathieu ([histoire.md](histoire.md)). Cette page ne propose que le lieu et la façon de jouer.

## Pas retenus pour l'instant

- **Spindizzy Worlds** (la glisse sur les étangs gelés) : un beau niveau pour l'enfant seul. À garder en réserve, par exemple pour l'armoire (voir [hub.md](hub.md), « Questions »).
- **Dune** : le désert jure avec l'hiver, et la question « Dune ou Dune II » reste ouverte ([conception.md](conception.md)).

## Le contrat d'un niveau

Pour que la chambre lance un niveau et le retrouve, chaque niveau suit trois règles :

1. Un écran Phaser mince et une logique sans Phaser, testée, comme la ville.
2. À la fin, il appelle `terminer(progression, porte)` (`src/jeu/progression.ts`), puis revient à la chambre.
3. À la défaite, il passe par l'écran « Guru Meditation » ([defaite.md](defaite.md)) et reprend à son dernier point de passage.

L'inventaire de Peter (`src/jeu/inventaire.ts`) le suit d'un niveau à l'autre.

## Questions pour Mathieu

- **Les trois jouets et leurs mondes** : le poste pour la route, le dinosaure pour la plaine, la navette pour l'évasion. D'accord, ou un autre appariement ?
- **Les méchants** restent des silhouettes : une voiture noire, trois chapeaux, des ombres. Faut-il en dire plus ?
- **L'enfant jouable** : aux commandes de la navette (niveau 4), puis dans le parc. Plus tôt ?
- **Le parc à deux** : deux manettes sur le même écran. Est-ce bien le jeu que vous vous disputiez ?
- **La route** : descend-elle de Lure et des Vosges vers Saarburg ? Un lieu précis à y mettre ?
