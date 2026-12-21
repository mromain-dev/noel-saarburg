# Le fil du jeu : la route, et une épreuve à chaque décennie

Dicté par Mathieu le 6 décembre 2026, et validé le même jour avec les propositions de Claude.
Ce document dit **l'ordre du jeu** et ce qui relie ses morceaux. Il passe avant [mondes.md](mondes.md) et [hub.md](hub.md) quand ils se contredisent.
Le plan de travail, lot par lot, pour les sessions qui programment : [PLAN_FIL.md](../PLAN_FIL.md).

## Décidé par Mathieu

- **La route est le fil rouge.** Ses cinq étapes remontent le temps, de 2026 à 1986 ([route.md](route.md)).
- **Entre deux étapes, une épreuve**, avec sa propre façon de jouer. On reprend les niveaux déjà conçus.
- **La chambre change de rôle.** Une fois le jeu fini, ses jouets se touchent et mènent droit à chaque niveau.
- **L'adulte va sauver l'enfant enlevé en 1986.** En chemin, il répare ses blessures.
- **Rien n'est dit.** C'est discret, guérissant, joyeux. Ça ne se devine pas : ça se vit.
- Les propositions de ce document (le parcours, les gestes, le relais, le chalet, un jouet par épreuve, l'enfant joué dès les étangs) sont validées.
- **Le 10 décembre 2026 : le jeu est offert à Noël.** Pour le 25 décembre : les étangs gelés, la plaine et l'évasion en vol, avec la chambre, le passage et la fin. Le relais, le chalet, le parc à jouer et la forteresse viennent après Noël. Le plan : [PLAN_NOEL.md](../PLAN_NOEL.md).
- **Le 7 décembre 2026 : la chambre reprend des couleurs à chaque niveau réussi.** Elle est en noir et blanc à l'arrivée. Après chaque épreuve, un regard de trois secondes sur la chambre montre les couleurs revenir. La liste des meubles et des objets, proposée : [hub.md](hub.md), « Les couleurs qui reviennent ».

## Le parcours

| Rang | Halte | Année ou heure | Façon de jouer | Jeu évoqué | Disquette | Document |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | La ville (faite) | 25 décembre 2026 | Exploration case par case | Les jeux de rôle de 1993 | 1 | [ville.md](ville.md) |
| 2 | La chambre (l'arrivée) | Noël 1986 | Vue fixe, à pointer | | 1 | [hub.md](hub.md) |
| 3 | La route, étape 1 | 2026, la forêt du col | Course contre la montre | Lotus Turbo Challenge 2 | 1 | [route.md](route.md) |
| 4 | **Le relais** | le soir, il neige | Aventure à pointer | Les Voyageurs du Temps | 2 | [relais.md](relais.md) |
| 5 | La route, étape 2 | 2016, la nuit des crêtes | | | | |
| 6 | **Le chalet** | la nuit, il neige | Gestion courte | Dune | 3 | [chalet.md](chalet.md) |
| 7 | La route, étape 3 | 2006, le brouillard | | | | |
| 8 | **Les étangs gelés** | la nuit claire, la lune | Glisse et élan | Spindizzy Worlds | 4 | [etangs.md](etangs.md) |
| 9 | La route, étape 4 | 1996, la tempête | | | | |
| 10 | **La plaine** | la nuit, jusqu'à l'aube | Marche et combat | Shadow of the Beast | 5 | [plaine.md](plaine.md) |
| 11 | La route, étape 5 | 1986, la vallée de la Sarre | | | | |
| 12 | **L'évasion** | l'aube | Action à pied, puis vol | Turrican 2 | 6 | [evasion.md](evasion.md) |
| 13 | **Le parc** (l'épilogue) | le matin de Noël | Arène à deux | Dynablaster | 7 | [parc.md](parc.md) |
| 14 | La fin, puis la chambre ouverte | | | | | [histoire.md](histoire.md) |

Les sept jeux de l'enfance y sont tous ([conception.md](conception.md)).
Durée visée : une heure environ. Trois à cinq minutes par épreuve, dix pour l'évasion.

Dans le code, cet ordre est `FIL` (`src/jeu/progression.ts`). Les noms des haltes : `ville`, `chambre`, `route-1` à `route-5`, `relais`, `chalet`, `etangs`, `plaine`, `evasion`, `parc`, `fin`.

## Les fragments de lumière (Mathieu, 21 décembre 2026)

Chaque épreuve rend un fragment de lumière : c'est ce que l'enfant y reçoit (« Les gestes », plus bas). Le chat en peluche le garde sur son cœur. Entière, la lumière disperse les ombres.
Après chaque épreuve, une séquence peinte montre le chat et la chambre qui reprend ses couleurs : elle remplace le regard de trois secondes. Le détail : [PLAN_NARRATION.md](../PLAN_NARRATION.md) et [sequences.md](sequences.md).

## Deux temps

- **La route compte le temps de l'adulte**, en décennies. Peter a quarante ans de retard : il les rattrape au volant.
- **Les épreuves se passent dans le monde de l'enfant** : ses jouets, ses souvenirs, ses rêves, la nuit de Noël 1986. Elles n'ont pas d'année.
- **Le poste radio relie les deux.** Chaque fois que Peter rattrape dix ans, la voix passe mieux, et le poste le laisse entrer un moment.
- **La nuit de l'enfant avance** d'épreuve en épreuve : le soir, la nuit, la nuit claire, l'aube, le matin. La fenêtre de la chambre la suit ([hub.md](hub.md), « Les quatre heures »).
- **La boucle** de [mondes.md](mondes.md) tient toujours : Peter protège la nuit de l'enfant (la plaine) ; au matin, l'enfant a le courage d'écrire sa lettre. Le jeu ne le dit pas.

## La règle la plus importante (entre nous)

Dite par Mathieu le 10 décembre 2026. Elle passe avant tout le reste de ce document.

**En filigrane, le jeu console l'enfant, et à travers lui l'adulte qui joue.** Il soigne les blessures de l'enfance en apportant ce qui aurait dû être reçu. Les gestes ci-dessous en sont la forme ; les règles de « Vécu, jamais dit » en sont la discrétion.

- Une épreuve ne se juge pas d'abord à sa difficulté, mais à ce qu'elle donne.
- La difficulté sert le geste, jamais l'inverse : on peut échouer, on n'est jamais humilié. La défaite reprend tout près, sans reproche.
- Le jeu ne fait jamais de mal à l'enfant pour émouvoir. Il ne le montre ni blessé ni puni. Le danger reste au bord, et le joueur le tient loin.
- Chaque épreuve finit mieux qu'elle n'a commencé, pour l'enfant comme pour le joueur.

## Les gestes (entre nous)

Cette partie n'entre jamais dans le jeu. Elle guide ceux qui le font.

À chaque épreuve, **le joueur fait un geste pour l'enfant**, et l'enfant reçoit une chose qui lui manquait. Le jeu ne nomme jamais cette chose. On va du plus léger au plus profond, et on finit dans la joie.

| Épreuve | Le geste du joueur | Ce que l'enfant reçoit | Comment ça se voit, sans un mot |
| --- | --- | --- | --- |
| La ville | Lire, chercher | Quelqu'un a lu sa lettre | Le chat en peluche, gardé quarante ans. |
| Le relais | Chercher la voix, répondre | Être entendu | La voix hachée devient nette. |
| Le chalet | Rentrer le bois, garder le feu | Avoir chaud, être gardé | La fenêtre du chalet reste dorée ; une petite silhouette s'endort. |
| Les étangs | Jouer, pour rien | Le droit de jouer | On ne peut pas perdre. L'enfant rit. |
| La plaine | Veiller, marcher à côté | Une nuit sans peur | Le ciel passe de la nuit au rose. L'enfant dort. |
| L'évasion | Ouvrir, puis laisser les commandes | Être libre, et piloter | À pied, c'est Peter. En vol, c'est l'enfant. |
| Le parc | Jouer à deux | Ne plus être seul | Deux sièges à la balançoire, deux joueurs. |

## Vécu, jamais dit : les règles

1. **Un geste, pas une phrase.** Si une épreuve a besoin d'une ligne de texte pour qu'on comprenne ce qu'elle donne, c'est le geste qu'il faut refaire.
2. **La voix change.** À l'étape 1, elle est hachée et elle a peur. Puis elle guide. Puis elle plaisante. À la fin, elle fredonne l'air de la route. Jamais elle ne dit merci, ni ce qu'elle ressent.
3. **La chambre change.** Elle reprend des couleurs à chaque halte finie. Un jouet s'éveille après chaque épreuve : il reprend ses couleurs et porte sa trace. La fenêtre avance vers le matin.
4. **Pas de méchant vaincu.** Les ombres se défont en neige, les machines tombent en pièces de jouet. Personne n'est blessé.
5. **Chaque épreuve finit sur un sourire** : un détail tendre ou drôle, jamais solennel. Chaque document d'épreuve dit lequel.
6. **Aucune morale.** Une seule page dit les choses : la seconde lettre, à la fin (Mathieu, 21 décembre 2026 ; [sequences.md](sequences.md), « S8 »). Partout ailleurs, les mots « blessure », « guérir », « réparer », « enfance », « souvenir » n'apparaissent dans aucun texte du jeu. Un test le vérifie pour chaque épreuve.
7. **Les règles d'écriture de `CLAUDE.md` tiennent** : le jeu dit « tu », le héros s'appelle Peter, l'enfant n'a pas de nom.

## Le passage, toujours le même

Entre une étape de la route et son épreuve :

1. Le dernier point de contrôle de l'étape. L'éclat blanc, la route se fige.
2. Le poste grésille. Une ligne de l'enfant, dans la bande du bas.
3. Un coup de cloche : le bruit du voyage dans le temps, dans tout le jeu.
4. L'écran « Insère la disquette 2 » (3, 4…), un rituel Amiga prévu par la conception. Un appui.
5. L'épreuve.
6. Encore la cloche. Le regard : la chambre, trois secondes, sans commandes. Ce que la route et l'épreuve ont rendu reprend ses couleurs ([hub.md](hub.md), « Les couleurs qui reviennent »).
7. Le noir. Peter repart dans la voiture de l'époque suivante : le compte à rebours de l'étape.

- **La défaite** dans une épreuve : l'écran « Guru Meditation » ([defaite.md](defaite.md)), puis on reprend l'épreuve à son dernier point de passage. Jamais la route.
- **La défaite sur la route** : on reprend l'étape en cours, pas l'épreuve d'avant.
- **Une seule étape de route à la fois** (Mathieu, le 21 décembre 2026, après avoir joué le jeu entier). Tant que le relais et le chalet manquent, trois étapes se suivaient : trop long. Les étapes 2 (la nuit, 2016) et 3 (le brouillard, 2006) sont mises de côté (`EN_RESERVE`, `src/scenes/fil.ts`). Le fil joue : la forêt (2026), les étangs, la tempête (1996), la plaine, la vallée (1986), le vol. Elles reviendront avec leur épreuve. La course d'une traite (`#route`) garde les cinq.
- **Une épreuve pas encore programmée** est sautée, sans disquette : l'année recule dans l'éclat blanc, comme aujourd'hui. Le jeu se joue donc du début à la fin à tout moment du chantier.
- **La partie est gardée** à chaque halte finie.

## Ce que la route garde d'une épreuve

- **La voix** prend le ton de l'étape (plus haut, règle 2).
- **Une station de plus** sur le poste de la voiture : l'air de l'épreuve qu'on vient de finir (en bonus, voir [PLAN_FIL.md](../PLAN_FIL.md)).

## La chambre

Le design : [hub.md](hub.md). Ce qui change avec le fil :

- **À l'arrivée** (après la ville) : seul le poste appelle. On le touche, on tourne le bouton : la route commence.
- **Pendant le jeu, on reste sur la route.** On ne revient pas dans la chambre après chaque épreuve.
- **CONTINUER**, à l'écran titre, ramène dans la chambre. Le poste appelle : il reprend le fil où on l'a laissé. C'est là qu'on voit les jouets éveillés et la fenêtre qui a avancé.
- **Le jeu fini**, c'est le matin de Noël. Chaque jouet se touche et mène droit à sa halte.

| Chose de la chambre | Mène à | Sa trace, une fois la halte faite |
| --- | --- | --- |
| Le chat en peluche | la ville (le jeu fini) ; pendant le jeu : le retour au présent | |
| Le poste radio | la route (les cinq étapes d'affilée, sans épreuve) | le cadran reste allumé |
| Le micro du poste (dans le gros plan du poste) | le relais | le micro est décroché, posé sur le coffre |
| La boule à neige, un chalet dedans (nouvelle, proposée) | le chalet | il neige dans la boule ; sa fenêtre est dorée |
| La toupie (nouvelle) | les étangs gelés | elle tourne encore, tout doucement |
| Le dinosaure | la plaine | il est couché, il dort |
| La navette | l'évasion | elle est sur le rebord de la fenêtre, le nez vers le parc |
| La fenêtre | le parc | elle est ouverte |

Dans le code : `JOUETS` et `etatDuJouet` (`src/jeu/progression.ts`).

## Le contrat d'une halte

Pour que le fil lance une épreuve et la retrouve, chacune suit ces règles :

1. **Une logique sans Phaser**, dans `src/<nom>/`, testée ; un écran Phaser mince, `src/scenes/<Nom>Scene.ts`. Le modèle : la ville.
2. **Les quatre règles fixes** de `CLAUDE.md` : 320 × 256, 256 couleurs par ligne pour le pixel art, le pas de 1/50 de seconde, le hasard à graine.
3. **Elle s'ouvre seule** par son adresse (`#relais`, `#plaine`…), pour la travailler sans jouer ce qui précède.
4. **Clavier, manette et doigt**, par `src/input/actions.ts`.
5. **À la fin**, sa logique rend l'événement `fini`. L'écran appelle alors `halteFinie(this, '<nom>')` (`src/scenes/fil.ts`, écrit par le lot du passage). Tant que ce fichier n'existe pas : `this.scene.start('hub')`.
6. **À la défaite**, elle lance l'écran « Guru Meditation » par-dessus elle, comme la ville, puis reprend à son dernier point de passage.
7. **Une image manquante ne bloque rien** : chaque image a un remplacement dessiné par code.
8. **Elle dure trois à cinq minutes** (dix pour l'évasion), et tient son geste et son sourire.
9. **Elle ne modifie pas les autres haltes.** Les seuls fichiers communs qu'elle touche sont listés dans [PLAN_FIL.md](../PLAN_FIL.md).

## Le risque

Six épreuves, c'est beaucoup. La conception dit : « trois mondes courts et réussis valent mieux que sept bancals ».
Le fil saute une épreuve absente : on peut s'arrêter à tout moment avec un jeu entier.
L'ordre du chantier va du plus sûr au plus risqué ([PLAN_FIL.md](../PLAN_FIL.md)). Le chalet est le premier à couper, le relais le deuxième.

## Questions pour Mathieu

Une réponse se reporte plus haut, puis se retire de la liste.

- **La fin.** À écrire par toi. Une piste : la balançoire à deux sièges, qui bouge encore ; puis Peter, à Saarburg, reprend son sapin dans la neige.
- **Les vraies blessures.** Les gestes du tableau sont les miens. Les tiens passent avant : un souvenir précis vaut mieux qu'une idée.
- **La boule à neige** pour le chalet : d'accord, ou un autre objet de cette chambre ?
- **Le grand-père** : dans le chalet, une silhouette dans un fauteuil. On en montre plus ?
- **Les mots de passe** entre frères, façon Lotus, un par épreuve : à écrire par toi, si tu les veux.
