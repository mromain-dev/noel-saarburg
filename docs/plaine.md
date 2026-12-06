# La plaine (épreuve 4, le dinosaure)

Conçue le 2 décembre 2026 ([mondes.md](mondes.md)), précisée le 6 décembre 2026 pour le fil ([progression.md](progression.md)).
Lot 4 de [PLAN_FIL.md](../PLAN_FIL.md). Rien n'est encore programmé.

## En bref

Après l'étape 4 de la route (1996, la tempête). La nuit de l'enfant, jusqu'à l'aube.
Une longue marche de gauche à droite, sur une plaine de neige qui défile sur six plans. Le dinosaure de la chambre, devenu immense, porte l'enfant endormi dans sa capsule. Peter marche à côté.
Des ombres arrivent des deux côtés. Peter les repousse à coups de boules de neige, juste à temps.
Au bout, le jour se lève sur un chalet au milieu des sapins.

Durée : quatre à cinq minutes. Jeu évoqué : Shadow of the Beast (la beauté, la parallaxe, les coups au bon moment ; pas sa difficulté).

## Le passage

La ligne de la voix, avant la disquette 5 : « J'ai sommeil. Tu restes là, dis ? »

## Ce qu'on fait

- **Peter marche** à gauche et à droite, autour du dinosaure. Il ne saute pas.
- **Le dinosaure avance seul**, lentement, toujours vers la droite. L'écran le suit : il reste au milieu.
- **Lancer** : une boule de neige part devant Peter, en cloche. Une ombre touchée se défait en neige.
- **Ramasser** : se baisser refait trois boules (une demi-seconde). On en porte six.
- **Les ombres** viennent de gauche et de droite. Trois sortes :

| Ombre | Ce qu'elle fait | Comment on la repousse |
| --- | --- | --- |
| Le marcheur | Une silhouette à chapeau. Elle marche droit vers la capsule. | Une boule. |
| Le corbeau | Il vole haut, puis pique sur la capsule. | Une boule quand il pique : avant, il est trop haut. |
| Le grand | Lent, large. Il vient par l'arrière. | Trois boules. Il recule à chaque coup. |

- **Le sommeil** remplace la vie. Une ombre qui touche la capsule fait frémir l'enfant : la bulle de verre rougit d'un cran. Trois frémissements : il se réveille en criant, c'est la défaite.
- **Le sommeil se répare** : vingt secondes sans qu'une ombre touche, et la bulle retrouve un cran de bleu.
- **Trois veilles**, puis l'aube. Entre deux veilles, un moment calme : on marche, on regarde, on ramasse.

| Moment | Durée | Ce qui vient | Le ciel (copper) |
| --- | --- | --- | --- |
| Le départ | 20 s | Rien. Le dinosaure se lève, on apprend à marcher et à lancer sur un bonhomme de neige. | nuit bleu roi, il neige |
| Première veille | 50 s | Des marcheurs, d'un seul côté à la fois. | nuit |
| Le calme | 20 s | La neige cesse. Des ruines au loin. | la lune sort |
| Deuxième veille | 60 s | Marcheurs et corbeaux, des deux côtés. | nuit claire |
| Le calme | 20 s | Une forêt de sapins au loin. | la nuit pâlit à l'est |
| Troisième veille | 60 s | Tout, et un grand par l'arrière. | violet, puis rose |
| L'aube | 30 s | Les ombres qui restent se défont toutes seules dans la lumière. Le chalet. | rose, orange |

Le point de passage : le début de chaque veille. Après la défaite, on y reprend, les mains pleines.

## Le geste et le sourire (entre nous)

- **Le geste** : veiller, marcher à côté. On ne tue rien : on tient les ombres loin d'un sommeil.
- **Ce qu'on voit** : la bulle de verre, bleue quand il dort bien. On entend son souffle, calme, dans le poste.
- **Le sourire** : à l'aube, le dinosaure bâille, s'assoit, et se couche en rond autour de la capsule. Dans le poste, un tout petit ronflement.
- Aucune ligne de texte pendant l'épreuve.

## L'écran

- 320 × 256. La plaine occupe tout l'écran ; pas de bande de texte.
- En haut à gauche : les boules de neige, en icônes (celle de la ville). Rien d'autre. Le sommeil se lit sur la bulle.
- Six plans de parallaxe, du fond vers l'avant : le ciel copper et ses étoiles, les montagnes, les collines et leurs ruines, les sapins lointains, le sol où l'on marche, un premier plan de herbes gelées et de piquets qui passe devant tout.
- Le dinosaure fait environ 96 × 72 pixels ; Peter, 24 × 40 ; une ombre, 20 × 40.
- La neige tombe sur trois plans (`src/gfx/neige.ts`), puis cesse.
- La lumière : la lanterne de Peter éclaire autour de lui ; la bulle luit. Les ombres n'ont pas de relief : des silhouettes plates, deux yeux pâles.

## Les commandes

| | Marcher | Lancer | Ramasser |
| --- | --- | --- | --- |
| Clavier | flèches gauche et droite | Espace | flèche bas |
| Manette | croix ou stick | bouton du bas | bas |
| Doigt | toucher la moitié gauche ou droite du bas de l'écran | toucher le haut de l'écran, du côté visé | glisser vers le bas |

Peter lance du côté où il regarde. Au doigt, toucher le haut le tourne et lance.

## Le son

- **La musique** : `src/music/plaine.ts`, lente, grave, en mineur, qui s'ouvre en majeur à l'aube. Elle cite l'air de la route en berceuse.
- **Les bruitages**, calculés : le pas du dinosaure (sourd, la manette tremble un peu), la boule lancée et l'impact (ceux de la ville), l'ombre qui se défait (un souffle), le frémissement (une note de verre), le souffle de l'enfant.

## Ce qu'on reprend

| Brique | Où |
| --- | --- |
| La parallaxe sur six plans | `src/marche/rue.ts` |
| Le ciel copper qui change d'heure | `src/gfx/copper.ts`, `src/marche/` (le soir qui tombe) |
| Les lutins et leurs points | `src/gfx/lutin.ts`, `npm run couches` |
| La boule de neige, son vol, son icône | `src/ville/combat.ts`, `lutins.ts`, `objets.ts` |
| Les corbeaux de la ville (le modèle du piqué) | `src/ville/ennemis.ts` |
| La neige, la lanterne | `src/gfx/neige.ts`, `src/gfx/lumiere.ts` |

## Les images

Palette : celle de la marche, pour reprendre Peter (`assets/bouteille/peter.json`). À commander (partie à créer dans [prompts-gemini.md](prompts-gemini.md)) :

| Image | Taille à l'écran |
| --- | --- |
| Les cinq plans du décor, en bandes qui se répètent (fond magenta) | 640 × 64 à 640 × 120 chacun |
| Planche du dinosaure : la marche en six poses, le bâillement, assis, couché | 96 × 72 |
| Planche de Peter : la marche (elle existe), le lancer en trois poses, se baisser | 24 × 40 |
| Planche des ombres : le marcheur (quatre poses), le corbeau (vol, piqué), le grand (quatre poses) | 20 × 40, 24 × 16, 40 × 56 |
| Le chalet au milieu des sapins, à l'aube | 160 × 96 |

## Les étapes

Une par session. À chaque étape : les trois vérifications, puis une capture (`?test#plaine`).

1. **La logique, sans image.** `src/plaine/etat.ts`, `plaine.ts` (`avancer(etat, actions)`), `ombres.ts`, `veilles.ts` (le déroulé du tableau), `tests/plaine.test.ts`.
   - Un joueur de test qui lance sur l'ombre la plus proche finit l'épreuve ; un joueur qui ne fait rien perd à la première veille.
   - Le sommeil perd un cran par ombre qui touche, en regagne un après vingt secondes calmes.
   - La même graine et les mêmes actions donnent la même partie.
   - Après la défaite, on reprend au début de la veille en cours.
2. **L'écran, dessiné par code.** `src/plaine/rendu.ts`, `dessins.ts`, `src/scenes/PlaineScene.ts`, l'adresse `#plaine`.
   - 320 × 256, 256 couleurs au plus par ligne à chaque moment du ciel.
   - Les six plans défilent à des vitesses différentes ; le premier plan passe devant Peter.
   - Clavier, manette et doigt.
3. **Le ciel, la lumière, la neige.** Des brouillons d'abord pour l'aube ([effets.md](effets.md)).
4. **Les images**, quand elles arrivent, à la place des dessins.
5. **Le son et la musique.**
6. **La fin** : le bâillement, le chalet, puis `halteFinie(this, 'plaine')`.

## Questions pour Mathieu

- **Le chalet au bout** : c'est celui de la lettre et de l'épreuve du chalet. D'accord pour le revoir ici ?
- **Les ruines** au loin : celles du château de Saarburg ([conception.md](conception.md)) ?

## Où en est la programmation

Rien n'est fait.
