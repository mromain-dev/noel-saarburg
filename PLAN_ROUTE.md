# Plan de la route (niveau 2)

Écrit le 2 décembre 2026, à la demande de Mathieu, pour être repris par une autre session. Aucun fichier du jeu n'est modifié par ce plan.
Le design : [docs/route.md](docs/route.md). Les prompts des images : partie N de [docs/prompts-gemini.md](docs/prompts-gemini.md). Le modèle : [PLAN_LEVEL_1.md](PLAN_LEVEL_1.md).

## Pour la session qui programme

Ce plan se suffit. À lire avant, dans cet ordre : `CLAUDE.md`, [docs/route.md](docs/route.md), [docs/effets.md](docs/effets.md), puis le code de la ville comme modèle (`src/ville/etat.ts`, `deplacement.ts`, `rendu.ts`, `src/scenes/VilleScene.ts`).

Les règles qui ne se discutent pas :

1. **Une étape par session**, dans l'ordre. Chaque étape se fusionne seule dans `main` sans casser le jeu publié.
2. **La logique sans Phaser**, dans `src/route/`, testée. L'écran Phaser (`src/scenes/RouteScene.ts`) reste mince.
3. **Le pas fixe** : tout avance par pas de 1/50 de seconde. Aucun temps réel, aucun `Math.random`, aucun `Date` dans `src/route/`.
4. **Le hasard à graine** : `generateur(graine)` (`src/core/hasard.ts`). La même graine et les mêmes commandes donnent la même course, au pas près. Un test le vérifie à chaque étape.
5. **320 × 256, 256 couleurs au plus par ligne pour le pixel art** : un test (`tests/couleurs.ts`) le compte, à chaque heure et par chaque temps. Les effets calculés (la lumière, la neige, le brouillard) n'ont pas de limite depuis le 4 décembre 2026 : le test compte l'image sans eux.
6. **Une image manquante ne bloque rien** : chaque image a un remplacement dessiné par code.
7. Après chaque changement : `npm run typecheck`, `npm test`, `npm run build`, puis une capture regardée à l'œil (`?test#route`).
8. Tout en français : code, commentaires, tests, commits. Phrases courtes.
9. Chaque étape met à jour `docs/route.md`, `CLAUDE.md` (« Où sont les choses ») et la partie 7 de ce plan.

Ce qu'il ne faut pas faire : ajouter une dépendance ; dessiner avec les objets de Phaser (tout passe par le tampon de pixels) ; poser une lueur en dégradé lisse ; reprendre un nom, un circuit ou une image de Lotus.

**Avant la route : la chambre.** On entre dans ce niveau par le poste de la chambre ([PLAN_HUB.md](PLAN_HUB.md)). Les étapes 1 et 2 de la chambre peuvent se faire avant ou après : jusqu'à l'étape 8 de ce plan, la route s'ouvre par l'adresse `#route`.

## 1. Ce qu'on reprend, ce qui manque

| Brique | Où | Ce qu'on en fait |
| --- | --- | --- |
| Le tampon de pixels, l'écran mince | `src/scenes/VilleScene.ts` | Le modèle de `RouteScene`. |
| Le copper, le dégradé | `src/gfx/copper.ts` (`degrade`, `melanger`) | Le ciel, une teinte par ligne. |
| Le soir qui tombe sur une palette | `src/marche/decor.ts` (`teintesDuSoir`, `couleurDuCiel`) | Le modèle des quatre heures. |
| Les lutins réduits selon la distance | `src/ville/lutins.ts`, `src/ville/rendu.ts` | Les voitures, les sapins. |
| Le brouillard par paliers | `src/ville/rendu.ts` (`lointain`, `PALIERS_DU_BROUILLARD`) | Le brouillard de la route. |
| La neige, le vent, ses rafales | `src/gfx/neige.ts`, `src/ville/neige.ts`, `src/gfx/effets.ts` (`vent`, `bruit`) | La météo. Lire `docs/effets.md` et faire des brouillons. |
| Le bruit du vent | `audio.vent` (`src/audio/audio.ts`) | Tel quel. |
| La défaite | `src/scenes/GuruScene.ts`, `docs/defaite.md` | Le temps à zéro. |
| La cloche | `assets/bruitages/` | Le point de contrôle. |
| La manette | `pollPads()` (`src/input/gamepad.ts`) | Stick, gâchettes, boutons. |

Ce qui manque : une lecture des commandes **tenues** (`src/input/conduite.ts`) ; le tracé d'une route ; sa physique ; son image ligne par ligne ; l'horloge du ciel ; la météo.

## 2. Le niveau, en données

### Le tracé (`src/route/trace.ts`)

La route est une suite de **tronçons** de 3 mètres. Chacun a une courbure (de −1 à 1) et une pente.
On l'écrit en morceaux lisibles, pas tronçon par tronçon :

```ts
/** Un morceau de route : sa longueur en tronçons, son virage (négatif : à gauche), sa pente, ce qui borde la route. */
interface Morceau { longueur: number; virage: number; pente: number; bord: Bord }
type Bord = 'sapins' | 'village' | 'champs' | 'pont' | 'ville';

const ETAPES: readonly { annee: number; morceaux: readonly Morceau[]; temps: number; meteos: readonly Meteo[] }[]
```

`tronconA(z)` rend le tronçon à la distance z. Entrées et sorties de virage en douceur (une rampe sur dix tronçons).
Une étape fait environ 3 600 mètres : deux minutes à 110 km/h.

### L'état (`src/route/etat.ts`)

- `z` (mètres depuis le départ), `x` (de −1 à 1 : le bord gauche et le bord droit de la route), `vitesse`, `glisse` (le retard de la direction sur le verglas) ;
- `etape` (0 à 4), `temps` (pas fixes restants), `annee` ;
- `heure` (0 à 1 : le tour du ciel) ;
- `meteo` : le temps qu'il fait, celui qui vient, le fondu entre les deux (0 à 1), les pas avant le prochain changement ;
- `voitures` : chacune a son `z`, son `x`, sa vitesse, son modèle, son sens ;
- `noire` : la voiture noire (étape 5), ou null ;
- `voix` : la ligne en cours et ses pas restants ;
- `mode` : `depart`, `course`, `choc`, `controle`, `defaite`, `arrivee`, `fini` ;
- `defaites`, `graine`, `pas`.

`avancer(etat, commandes)` fait un pas et rend les événements : `moteur`, `derape`, `sort`, `choc`, `frole`, `controle`, `annee`, `meteo-annoncee`, `meteo`, `voix`, `noire-en-vue`, `defaite`, `arrivee`, `fini`.

### Les commandes (`src/input/conduite.ts`)

```ts
interface Conduite { volant: number /* −1 à 1 */; gaz: number /* 0 à 1 */; frein: number /* 0 à 1 */ }
lireLaConduite(touches, manette, doigts): Conduite
```

Clavier : tout ou rien, adouci par la physique. Manette : le stick et les gâchettes, en continu. Doigt : gauche ou droite de l'écran ; le gaz est à fond ; deux doigts freinent.

### L'horloge du ciel (`src/route/ciel.ts`)

`heure` avance d'un tour par étape. Quatre repères : jour (0), soir (0,25), nuit (0,5), aube (0,75).
`ciel(heure)` rend les teintes du ciel, ligne par ligne, mêlées entre les deux repères voisins.
`tableDeLHeure(palette, heure)` rend, pour chaque teinte de la palette, sa teinte à cette heure : mêlée entre deux tables fixes, puis ramenée à huit paliers pour ne pas multiplier les teintes.
L'étape 5 part de 0,15 et finit à 0,5 : le soir tombe pour de bon.

### La météo (`src/route/meteo.ts`)

```ts
type Meteo = 'eclaircie' | 'neige' | 'grosse-neige' | 'brouillard' | 'verglas' | 'vent';

/** Ce qui peut suivre chaque temps, avec son poids. */
const SUITES: Record<Meteo, readonly [Meteo, number][]>

/** Ce que chaque temps fait à la voiture et à la vue. */
const EFFETS: Record<Meteo, { adherence: number; pointe: number; vue: number; flocons: number; vent: number }>
```

Tous les 20 à 40 secondes (tiré par la graine), `prochaine(etat)` tire le temps suivant parmi les suites permises **et** les temps permis à cette étape.
Cinq secondes avant : l'événement `meteo-annoncee` (la voix, le ciel au loin). Puis trois secondes de fondu : les effets se mêlent entre les deux temps.
La fin de l'étape 5 impose la neige.

### La physique (`src/route/conduite.ts`)

Volontairement simple, réglée à la main :

- la vitesse monte vers `pointe × gaz`, tombe au frein, tombe fort hors de la route ;
- `x` change selon le volant, la vitesse et l'adhérence ; le virage pousse vers l'extérieur, d'autant plus qu'on va vite ;
- sur le verglas, le volant agit avec retard (`glisse`) ;
- le vent pousse `x` par rafales (`vent`, `src/gfx/effets.ts`) ;
- un choc (sapin, congère) : arrêt, deux secondes en mode `choc`, puis on repart au milieu de la route.

Toutes les constantes en tête du fichier, nommées, avec leur unité.

### L'image (`src/route/rendu.ts`)

Du fond vers l'avant :

1. le ciel copper, les étoiles ou le soleil ;
2. le lointain, deux plans qui glissent selon la somme des virages ;
3. la route, de l'horizon vers le bas : pour chaque ligne d'écran, la distance, puis la largeur, le décalage du virage, la hauteur de la côte ; la neige du bas-côté, le bord, la chaussée, la ligne du milieu ; les bandes alternent par tronçon ;
4. les lutins, du plus lointain au plus proche, coupés par les côtes ;
5. la voiture de Peter ;
6. la météo, en deux couches (derrière et devant la voiture) ;
7. le brouillard par paliers ;
8. le haut de l'écran et la ligne de la voix.

La projection : `y = horizon + hauteurDeCamera × echelle / z`. À écrire une fois (`projeter(z)`), à tester à part.

## 3. Les étapes

### Étape 1 : le tracé, l'état, la physique (sans image)

| Fichier | Contenu |
| --- | --- |
| `src/route/trace.ts` | Les cinq étapes en morceaux, `tronconA`, les points de contrôle. |
| `src/route/etat.ts` | `EtatDeLaRoute`, `etatDeDepart(graine)`. |
| `src/route/conduite.ts` | `avancer` pour les modes `depart`, `course`, `choc`, `controle`. |
| `src/input/conduite.ts` | `lireLaConduite`. |
| `tests/route-trace.test.ts`, `tests/route-conduite.test.ts`, `tests/conduite.test.ts` | Les critères. |

Critères :

- Chaque étape fait entre 3 000 et 4 500 mètres ; aucun virage ne passe de −1 à 1 sans rampe.
- Gaz à fond, tout droit, sur une route droite : la vitesse de pointe est atteinte en moins de dix secondes, jamais dépassée.
- Sans toucher au volant dans un virage, la voiture sort de la route ; en tournant, elle y reste.
- Hors de la route, la vitesse tombe sous le tiers de la pointe.
- Un pilote de test simple (il vise le milieu de la route) finit chaque étape avec du temps de reste ; un pilote qui ne tourne jamais ne finit pas.
- La même graine et les mêmes commandes, deux fois : le même état.
- Clavier, manette et doigt donnent la même conduite pour le même geste.

### Étape 2 : la route à l'écran, dessinée par code

| Fichier | Contenu |
| --- | --- |
| `src/route/projection.ts` | `projeter(z)`, la ligne d'écran de chaque distance, la taille d'un lutin. |
| `src/route/rendu.ts` | L'image, points 1 à 5 et 8, avec des remplacements dessinés par code (`voitureDessinee`, `sapinDessine`, `lointainDessine`). |
| `src/scenes/RouteScene.ts` | L'écran mince. |
| `src/core/depart.ts`, `src/main.ts`, `src/scenes/BootScene.ts` | `#route` ouvre le niveau. |
| `tests/route-rendu.test.ts` | Les critères. |

Critères :

- Une distance plus grande donne une ligne plus haute et une route plus étroite ; rien n'est dessiné au-dessus de l'horizon.
- 320 × 256, aucun pixel vide, 256 couleurs au plus par ligne, sur vingt points du tracé.
- Derrière une côte, un lutin est coupé.
- À l'œil : captures en ligne droite, en virage, en côte ; essai au clavier, à la manette, au doigt. **La sensation de vitesse se règle ici, avec Mathieu, avant d'aller plus loin.**

### Étape 3 : le jour et la nuit

| Fichier | Contenu |
| --- | --- |
| `src/route/ciel.ts` | Les quatre ciels, `ciel(heure)`, `tableDeLHeure`, les étoiles, la lune, le soleil. |
| `src/route/lumiere.ts` | La lumière calculée (demandée par Mathieu le 3 décembre 2026) : pour chaque pixel, la lumière reçue des phares, des voitures d'en face, des feux, de la lune ; six paliers plats au liseré tramé. Le modèle : `scripts/essai-nuit-route.mjs`. |
| `src/route/rendu.ts` | Tout passe par la table de l'heure, puis par la lumière ; les lutins et les flocons prennent la lumière du sol à leur pied. |
| `scripts/brouillons.ts` | `npm run brouillons -- ciel` : les quatre heures côte à côte, et trois façons de faire les phares. |
| `tests/route-ciel.test.ts` | Les critères. |

Critères :

- Un tour complet ramène au même ciel ; deux heures voisines ne diffèrent que d'un palier.
- 256 couleurs au plus par ligne à seize heures du tour.
- La nuit, la route est plus claire devant la voiture qu'au loin ; un flocon dans le faisceau est plus clair qu'un flocon dehors.
- La lumière, par paliers ou lisse, selon le choix de Mathieu sur les brouillons (les effets n'ont plus de limite de couleurs depuis le 4 décembre 2026).
- L'étape 5 finit toujours de nuit.
- À l'œil : Mathieu choisit les quatre ciels et les phares sur les brouillons.

### Étape 4 : la météo

Avant de coder : `npm run brouillons -- meteo`, cinq à dix variantes par temps ([docs/effets.md](docs/effets.md)).

| Fichier | Contenu |
| --- | --- |
| `src/route/meteo.ts` | Les temps, leurs suites, leurs effets, le tirage, l'annonce, le fondu. |
| `src/route/effets.ts` | La neige qui file vers nous (elle part du point de fuite), la grosse neige en traits, les plaques de verglas, le brouillard par paliers, le vent. Au contrat de `src/gfx/effets.ts`. |
| `src/route/conduite.ts` | Les effets sur l'adhérence, la pointe, la poussée du vent. |
| `src/audio/audio.ts` | Le vent suit la météo. |
| `tests/route-meteo.test.ts` | Les critères. |

Critères :

- La même graine donne la même suite de temps.
- Sur cent graines : aucun temps interdit à une étape ; jamais deux verglas de suite ; au moins deux changements par étape ; l'étape 5 finit sous la neige.
- Chaque changement est annoncé cinq secondes avant et dure trois secondes.
- Sur le verglas, la voiture met plus de temps à changer de côté ; par grosse neige, la pointe baisse.
- Le pilote de test finit chaque étape, par chaque temps, sur vingt graines.
- Le pixel art garde 256 couleurs au plus par ligne, par chaque temps, à chaque heure (les effets de la météo n'ont pas de limite).

### Étape 5 : les voitures, les années, les points de contrôle

| Fichier | Contenu |
| --- | --- |
| `src/route/circulation.ts` | Les voitures : celles qu'on double, celles qu'on croise ; leur modèle selon l'année ; les chocs. |
| `src/route/controle.ts` | Le point de contrôle : le temps rendu, l'année qui recule, le portique. |
| `src/route/rendu.ts` | Le haut de l'écran : l'année en grand, le temps, la vitesse. |
| `src/scenes/RouteScene.ts` | Le temps à zéro : `GuruScene`, puis reprise au dernier point de contrôle. |
| `tests/route-circulation.test.ts` | Les critères. |

Critères :

- Aucune voiture ne naît dans le champ de vision, ni sur la voiture de Peter.
- Toucher une voiture fait perdre de la vitesse, jamais la partie d'un coup.
- L'année passe de 2026 à 1986 par pas de dix ans ; les modèles de voitures suivent.
- Le temps à zéro mène à la défaite ; la reprise rend le temps de l'étape.
- **La course entière** : le pilote de test va de 2026 à 1986 sans défaite, sur cinq graines.

### Étape 6 : la voix, la voiture noire, la fin

| Fichier | Contenu |
| --- | --- |
| `src/route/voix.ts` | Les lignes de l'enfant : selon la météo annoncée, le virage, l'étape. 53 lettres au plus. |
| `src/route/poursuite.ts` | L'étape 5 : la voiture noire devant ; trop loin, on la perd (du temps perdu) ; trop près, elle accélère. L'arrivée à Saarburg, la scène de fin, minutée en pas fixes. |
| `tests/route-voix.test.ts`, `tests/route-partie.test.ts` | Les critères. |

Critères :

- Aucun prénom, aucune marque, « tu », jamais « vous » ; tous les signes dans la police.
- La voix ne parle jamais deux fois en cinq secondes.
- La voiture noire ne peut être ni doublée ni touchée.
- La partie entière finit en mode `fini` ; rejouée, le même état.

### Étape 7 : les images

| Fichier | Contenu |
| --- | --- |
| `assets/sources/route-*.jpg` | Les images de Gemini, gardées par Mathieu (partie N des prompts). |
| `assets/route/couches.json`, `assets/route/` | La conversion : une palette pour tout le niveau, dessinée de jour. |
| `src/route/images.ts` | Les lutins, leurs points, leur taille à chaque distance. |

Critères :

- Toutes les images sur une palette ; 256 couleurs au plus par ligne à chaque heure, par chaque temps.
- Les tests passent avec ou sans images.
- À l'œil, à la taille du jeu : chaque image jugée par Mathieu dans l'écran, de jour et de nuit.

### Étape 8 : brancher sur la chambre

`src/jeu/mondes.ts` : le poste mène à `route`. À la fin : `terminer(progression, 'poste')`, puis la chambre. Voir l'étape 5 de [PLAN_HUB.md](PLAN_HUB.md).

## 4. À côté des étapes : la musique et les sons

- `src/music/route.ts` : un morceau rapide, composé par code. Lire [docs/composer.md](docs/composer.md), mesurer (`npm run ecoute`), faire écouter.
- `src/audio/audio.ts` : le moteur (hauteur selon la vitesse), les pneus, le dérapage, le choc, le grésillement avant la voix.

## 5. Tester les prompts dans Gemini

Voulu par Mathieu : on essaie les prompts avant de bâtir dessus. La partie N de [docs/prompts-gemini.md](docs/prompts-gemini.md) les donne dans l'ordre.

1. **D'abord trois images d'essai**, qui disent si le style tient : la voiture de Peter (N1), une planche de bord de route (N4), la montagne au loin (N6).
2. Pour chacune : la convertir, la poser dans l'écran de l'étape 2, la regarder **à la taille du jeu**, de jour et de nuit.
3. Noter dans la partie N ce qui a marché et ce qu'il a fallu changer au prompt.
4. Seulement ensuite, les autres images, avec le prompt corrigé et l'image réussie jointe en modèle.

Ce qui rate le plus souvent, d'après les images déjà faites : un fond qui n'est pas un seul magenta ; des poses qui ne sont pas à la même échelle ; une vue de trois quarts quand on veut une vue de dos ; du texte sur les panneaux et les plaques.

## 6. Les risques

| Risque | Parade |
| --- | --- |
| La route ne donne pas de sensation de vitesse | La régler à l'étape 2, avec Mathieu, avant tout le reste. |
| Les tables des heures font trop de teintes sur une ligne | Huit paliers par table ; le test les compte à seize heures du tour. |
| La météo au hasard rend une course impossible | Le pilote de test doit finir sur vingt graines, par chaque temps. |
| Les voitures de Gemini ne sont pas de dos, ou pas à la même taille | Les demander une par une, avec la première en modèle. |
| Le niveau est trop long à faire | Les étapes 1 à 5 donnent déjà une course complète, sans histoire et sans images. |

## 7. Décidé par Mathieu

Le 2 décembre 2026 :

- Le niveau a un cycle du jour et de la nuit.
- La météo est tirée au hasard et change pendant la course.
- Les prompts des images et des lutins se testent dans Gemini avant d'être gardés.

## 8. À décider avant de commencer

Les questions sont à la fin de [docs/route.md](docs/route.md). Deux comptent pour le code :

1. **Le tour du ciel** : un par étape (proposé), ou un seul pour la course.
2. **La fin sous la neige**, imposée (proposé), ou laissée au hasard.

L'étape 1 peut commencer sans ces réponses.
