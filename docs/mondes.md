# Les niveaux : un type de jeu par niveau

Écrit le 2 décembre 2026, à la demande de Mathieu : « un type de jeu par niveau, justifié par le scénario ».
**Refait le 6 décembre 2026** : la route est devenue le fil rouge, avec une épreuve après chaque étape. L'ordre du jeu, les gestes et le contrat d'un niveau sont dans [progression.md](progression.md), qui passe avant cette page.
Chaque épreuve a maintenant son document. Cette page garde le pourquoi de chaque type de jeu.

La mission, dictée par Mathieu : voyager à travers le temps (et les façons de jouer), **retrouver** l'enfant, le **protéger**, puis le **libérer**.
D'où l'on part : la chambre ([hub.md](hub.md)). L'histoire : [histoire.md](histoire.md). Les jeux évoqués : [conception.md](conception.md).

## En bref

| Halte | Quand | Type de jeu | Jeu évoqué | Le verbe | Qui l'on joue | Jouet de la chambre | Document |
| --- | --- | --- | --- | --- | --- | --- | --- |
| La ville, la nuit (faite) | 25 décembre 2026 | Exploration case par case, vue subjective | Les jeux de rôle de 1993 | Chercher | Peter | le chat | [ville.md](ville.md) |
| La chambre | Noël 1986 | Vue fixe, à pointer | | Choisir | Peter | | [hub.md](hub.md) |
| La route, cinq étapes | De 2026 à 1986 | Course contre la montre | Lotus Turbo Challenge 2 | **Retrouver** | Peter au volant, l'enfant à la radio | le poste | [route.md](route.md) |
| Le relais | après 2026 | Aventure à pointer | Les Voyageurs du Temps | Répondre | Peter | le micro | [relais.md](relais.md) |
| Le chalet | après 2016 | Gestion courte | Dune | Garder le feu | Peter | la boule à neige | [chalet.md](chalet.md) |
| Les étangs gelés | après 2006 | Glisse et élan | Spindizzy Worlds | Jouer | l'enfant | la toupie | [etangs.md](etangs.md) |
| La plaine | après 1996 | Marche et combat, long défilement | Shadow of the Beast | **Protéger** | Peter à pied, l'enfant sur le dinosaure | le dinosaure | [plaine.md](plaine.md) |
| L'évasion | après 1986, à l'aube | Action à pied, puis tir en vaisseau | Turrican 2 | **Libérer** | Peter à pied, l'enfant aux commandes | la navette | [evasion.md](evasion.md) |
| Le parc (l'épilogue) | le matin de Noël | Arène, à deux | Dynablaster | Jouer à deux | les deux | la fenêtre | [parc.md](parc.md) |

Une épreuve dure trois à cinq minutes, l'évasion dix. Des épreuves courtes et réussies valent mieux que des longues et bancales.

**Deux temps.** La route compte le temps de l'adulte, en décennies. Les épreuves se passent dans le monde de l'enfant, la nuit de Noël 1986 : le soir, la nuit, la nuit claire, l'aube, le matin. La fenêtre de la chambre suit cette nuit ([hub.md](hub.md), « Les quatre heures »).

**Une boucle.** Peter protège la nuit de l'enfant (la plaine). Au matin, l'enfant a le courage d'écrire sa lettre. C'est cette lettre que Peter a trouvée dans la bouteille. Le jeu ne le dit pas : le joueur fait le lien.

## La ville, la nuit (faite)

- **Type** : exploration case par case, en vue subjective, avec inventaire et dialogues.
- **Pourquoi** : Peter est un adulte qui enquête. Il interroge, il troque, il ouvre des portes. Le genre le plus « adulte » des jeux de l'époque.
- **Quand** : aujourd'hui. La pièce est vide : il a quarante ans de retard. Le chat en peluche est le passage vers le passé.
- Détail : [ville.md](ville.md).

## La route (le poste radio) : retrouver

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
5. Il s'arrête devant la maison. Une fenêtre s'allume en haut. La suite : l'évasion ([evasion.md](evasion.md)).

**Depuis le 6 décembre 2026**, la route est le fil rouge : après chaque étape, une épreuve ([progression.md](progression.md)). La voix devient nette après la première, le relais.

**Ce qu'on reprend, ce qu'on laisse.** On garde la vitesse, les points de contrôle, la météo qui change, le temps qui presse. On laisse l'écran partagé qui ramait.
Personne n'est blessé : sortir de la route fait perdre du temps, rien d'autre.

**Pour le code.** Une route dessinée ligne par ligne (un rendu nouveau), le ciel copper, les lutins du bord de route, la neige de `src/gfx/neige.ts`.

## Pourquoi ce type de jeu, épreuve par épreuve

- **Le relais, une aventure à pointer.** La voix se perd. Il faut chercher, toucher, essayer : le genre où l'on prend son temps. Et il finit sur un cadran qu'on tourne jusqu'à entendre.
- **Le chalet, une gestion.** Tenir un feu toute une nuit, c'est compter son bois et choisir. Le genre de l'adulte qui pourvoit. Le désert jurait avec l'hiver : la récolte se fait dans la neige.
- **Les étangs, une glisse.** Sur la glace, on ne décide pas tout : on prend de l'élan et on se laisse porter. Le genre de l'enfant. On ne peut pas perdre.
- **La plaine, une marche.** Un monde immense et beau qu'on traverse à pied, la nuit, et des coups donnés au bon moment. Le genre qu'il faut pour une escorte : on marche à côté de ce qu'on protège. Le dinosaure porte une capsule : c'est le jouet qui protège.
- **L'évasion, à pied puis en vol.** C'est l'épreuve qui fait passer de l'un à l'autre, prévue par la conception. À pied, Peter ouvre le chemin. En vol, l'enfant pilote. Une navette est faite pour décoller : c'est le jouet qui libère.
- **Le parc, une arène à deux.** Le dernier niveau n'est pas un combat contre un méchant. C'est une partie à deux, dans la neige, un matin de Noël. C'est le jeu qu'on se disputait entre frères.

## Ce qu'on reprend, ce qu'on laisse

Partout : on garde l'émotion du souvenir, pas les défauts ([conception.md](conception.md), « Ce que la nostalgie embellit »). Personne n'est blessé. Aucun nom, musique ou niveau des jeux d'origine dans les niveaux ; leurs images ont leur place au générique (`CLAUDE.md`, « Droits »).

## Le contrat d'un niveau

Il est dans [progression.md](progression.md), « Le contrat d'une halte ». Le plan de travail, lot par lot : [PLAN_FIL.md](../PLAN_FIL.md).

## Questions pour Mathieu

- **Les méchants** restent des silhouettes : une voiture noire, trois chapeaux, des ombres. Faut-il en dire plus ?
- **Le parc à deux** : deux manettes sur le même écran. Est-ce bien le jeu que vous vous disputiez ?
- **La route** : descend-elle de Lure et des Vosges vers Saarburg ? Un lieu précis à y mettre ?
- **Dune ou Dune II** ([conception.md](conception.md)) : le chalet penche vers le premier (on désigne, il fait). Lequel Pierre a-t-il joué ?
