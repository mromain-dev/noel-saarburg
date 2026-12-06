# Le relais (épreuve 1, le micro)

Proposé par Claude et validé par Mathieu le 6 décembre 2026 ([progression.md](progression.md)).
Lot 6 de [PLAN_FIL.md](../PLAN_FIL.md). Rien n'est encore programmé.

## En bref

Après l'étape 1 de la route (2026, la forêt du col). Le soir, il neige.
En haut du col, la voix du poste se perd dans le grésillement. Au bord de la route, un vieux relais : une cabane, un mât d'antenne couché par la neige.
Une vue fixe, des choses à toucher, un petit inventaire. Peter remet le relais en marche, puis cherche la voix sur le cadran. Quand il la trouve, il répond.

Durée : trois à quatre minutes. Jeu évoqué : Les Voyageurs du Temps (une image fixe, des objets, une énigme logique ; pas ses impasses).

## Le passage

La ligne de la voix, avant la disquette 2, hachée comme pendant toute l'étape 1 : « All... ? ... m'entends ? ... plus rien... »

## Ce qu'on fait

Une seule image : le relais sous la neige, la nuit, vu par les yeux de Peter. Sa voiture est au premier plan, phares allumés.

| N° | Chose à toucher | Ce qu'elle fait |
| --- | --- | --- |
| 1 | La voiture | Le poste : il grésille. À la fin, c'est là qu'on cherche la voix. |
| 2 | Le coffre de la voiture | Dedans : une pelle. |
| 3 | La boîte aux lettres de la cabane | Sous la neige, une clé. Il faut la pelle. |
| 4 | La porte de la cabane | Fermée. Avec la clé : elle s'ouvre, on voit l'intérieur. |
| 5 | L'établi (dans la cabane) | Une manivelle. |
| 6 | Le mât d'antenne | Couché sous une congère. Avec la pelle : on le dégage. Puis on le redresse. |
| 7 | Le groupe électrique | Avec la manivelle : il démarre au troisième tour. La lampe rouge du mât s'allume. |
| 8 | Le chemin | Repartir. Possible seulement quand la voix est retrouvée. |

**L'ordre** : la pelle, la clé, la cabane, la manivelle ; le mât ; le groupe. Le mât et la clé peuvent se faire dans les deux ordres.
**Aucune impasse** : aucun objet ne se perd, rien ne se casse. Une chose qu'on ne peut pas encore faire écrit une ligne qui met sur la voie.

**Chercher la voix.** Quand la lampe rouge est allumée, toucher la voiture ouvre le gros plan du poste.
On tourne le cadran à gauche et à droite. Loin de la voix : du grésillement, des points. Plus on approche, plus les lettres de la phrase apparaissent, et plus le son est net.
Il faut tenir l'aiguille au bon endroit deux secondes : elle dérive un peu, on la rattrape.
Puis une seule réponse à choisir : « Je t'entends. »

Pas de défaite : on ne perd pas au relais.

## Le geste et le sourire (entre nous)

- **Le geste** : chercher la voix, et répondre. C'est la première fois que quelqu'un lui répond.
- **Ce qu'on voit** : les lettres qui sortent du grésillement. Après la réponse, un silence. Puis la voix, nette pour la première fois.
- **Le sourire** : la première question de l'enfant, une fois qu'on l'entend. Pas « au secours » : « T'as une vraie voiture ? Elle va vite ? »
- La voix restera nette pendant tout le reste du jeu.

## Les textes (à valider par Mathieu)

Le jeu dit « tu ». 53 lettres au plus par ligne.

| Moment | Ligne |
| --- | --- |
| L'arrivée | « Le col. La neige. Le poste ne donne plus rien. » |
| La cabane, fermée | « Un vieux relais. La porte est fermée à clé. » |
| La boîte, sans pelle | « Une boîte aux lettres, sous la neige. Trop de neige. » |
| Le mât, sans pelle | « Un mât couché. Il est pris dans la congère. » |
| Le mât, dégagé | « Tu le redresses. Il tient. » |
| Le groupe, sans manivelle | « Un moteur. Il manque de quoi le lancer. » |
| Le groupe, lancé | « Il tousse, puis il tourne. Là-haut, une lampe rouge. » |
| Le chemin, trop tôt | « Pas encore. Quelqu'un appelait. » |
| La voix, trouvée | « ... Allô ? Il y a quelqu'un ? » |
| La réponse | « Je t'entends. » |
| La voix, ensuite | « T'as une vraie voiture ? Elle va vite ? » |

## L'écran

Comme la pièce de la ville : l'image en haut (320 × 224), une bande de deux lignes en bas pour le journal. L'inventaire, quatre cases, au-dessus de la bande, à droite.
Le gros plan du poste : 320 × 160, comme les gros plans des habitants ; le cadran, l'aiguille, la phrase en dessous.
Ce qui bouge : la neige (`src/gfx/neige.ts`), les phares de la voiture dans la neige, la lampe rouge qui clignote (cycle), la fumée du groupe.

## Les commandes

Celles de la pièce de la ville (`src/input/actions.ts`) : gauche et droite pour passer d'une chose à l'autre, agir pour toucher, 1 à 8 directement ; au doigt, on touche la chose. L'objet en main se choisit dans l'inventaire.
Le cadran : gauche et droite, ou le doigt qui glisse.

## Le son

- **Pas de musique au début** : le vent, le moteur de la voiture au ralenti, le grésillement.
- **Le grésillement** suit l'aiguille : c'est le jeu. Un bruit filtré, qui s'éclaircit près de la voix.
- **La musique entre** quand Peter répond : `src/music/relais.ts`, quelques notes de l'air de la route, seules, puis l'accompagnement.
- Le groupe électrique : trois toux, puis un ronron.

## Ce qu'on reprend

| Brique | Où |
| --- | --- |
| La vue fixe, ses zones, son curseur, son journal | `src/ville/piece.ts`, `renduDeLaPiece.ts`, `interface.ts` |
| L'inventaire et ses règles | `src/jeu/inventaire.ts`, `src/ville/objets.ts` |
| Le gros plan et son texte lettre à lettre | `src/ville/renduDuDialogue.ts`, `src/jeu/dialogue.ts` |
| La neige, les lueurs, le cycle | `src/gfx/neige.ts`, `lumiere.ts`, `cycle.ts` |
| Le grésillement du poste | `src/audio/audio.ts` (fait pour la route) |

Le gros plan du poste servira aussi à la chambre ([hub.md](hub.md), « Le poste, de près ») : l'écrire pour qu'il se reprenne.

## Les images

| Image | Taille à l'écran | Palette |
| --- | --- | --- |
| Le relais, la nuit, sans la voiture ni le mât | 320 × 224 | elle la fixe |
| La voiture de Peter de 2026, de trois quarts arrière | environ 120 × 70 | celle du relais |
| Le mât : couché, redressé ; la porte ouverte ; l'intérieur de la cabane | à relever | celle du relais |
| Les icônes : la pelle, la clé, la manivelle | 16 × 16 | celle de la marche |
| Le poste de la voiture en gros plan | 320 × 160 | la sienne |

## Les étapes

1. **La logique, sans image.** `src/relais/etat.ts`, `relais.ts` (`avancer(etat, action)`), `textes.ts`, `cadran.ts` (l'aiguille, la dérive, ce qu'on entend de la phrase), `tests/relais.test.ts`.
   - Une suite d'actions finit l'épreuve ; les deux ordres permis marchent.
   - Aucune suite d'actions ne bloque : depuis tout état atteint, la fin reste possible (le test les parcourt tous).
   - Le chemin refuse tant que la voix n'est pas trouvée.
   - Le cadran : loin, aucune lettre ; au bon endroit, toutes ; tenir deux secondes ouvre la réponse.
   - Les textes : 53 lettres, « tu », aucun prénom, aucun mot interdit.
2. **L'écran, dessiné par code.** `src/relais/rendu.ts`, `src/scenes/RelaisScene.ts`, l'adresse `#relais`.
3. **Le gros plan du poste et le son du cadran.**
4. **Les images.**
5. **La musique, la fin** : `halteFinie(this, 'relais')`.

## Questions pour Mathieu

- **Les textes** du tableau : à corriger à ta façon.
- **Le lieu** : un col des Vosges que vous connaissez, à faire reconnaître par un détail ?

## Où en est la programmation

Rien n'est fait.
