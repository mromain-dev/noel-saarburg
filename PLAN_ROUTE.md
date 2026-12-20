# Plan de la route (niveau 2)

Écrit le 2 décembre 2026, à la demande de Mathieu, pour être repris par une autre session. Aucun fichier du jeu n'est modifié par ce plan.
**Refait le 6 décembre 2026** avec le design : chaque étape a son visage et son danger, la course naît d'un code, une seule horloge, la neige au sol qui décide de l'adhérence, la lumière de la ville reprise (voir [docs/route.md](docs/route.md), « Ce qu'on prend à Magnetic Fields »).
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

Ce qu'il ne faut pas faire : ajouter une dépendance ; dessiner avec les objets de Phaser (tout passe par le tampon de pixels) ; écrire un second moteur de lumière (on reprend celui de la ville) ; reprendre un nom, un circuit ou une image des jeux de Magnetic Fields.

**Avant la route : la chambre.** On entre dans ce niveau par le poste de la chambre ([PLAN_HUB.md](PLAN_HUB.md)). Les étapes 1 et 2 de la chambre peuvent se faire avant ou après : jusqu'à l'étape 10 de ce plan, la route s'ouvre par l'adresse `#route`.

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
| La lumière | `src/ville/lumiere.ts` (`TamponDeLumiere`, `eclairer`), `src/gfx/lumiere.ts` | Le tampon, les normales, les paliers, la lumière pliée, le halo, les reflets. Le tampon est à sortir de la ville vers `src/gfx/` quand la route s'en sert (le même code pour les deux niveaux). |
| Le relief au-delà de la lumière | `src/gfx/relief.ts` | Les creux, la neige qui tient (pilotée par la neige au sol), les ombres du relief (retirées de la ville le 20 décembre 2026 : invisibles sous une lampe de face ; à garder pour une lampe rasante). |
| Le banc dans le vrai jeu | `src/scenes/bancDuRelief.ts` | Le modèle du banc de la route (`?banc#route`) : chaque effet à allumer, le temps de l'image. |
| Les cartes de relief | `scripts/couches.mjs` (réglage `relief`) | Une carte par lutin, calée sur son image. |

Ce qui manque : une lecture des commandes **tenues** (`src/input/conduite.ts`) ; le code de la course et le tracé qui en naît ; sa physique ; son image ligne par ligne ; l'horloge du ciel ; la météo et la neige au sol ; le soleil et les lampes de la route.

## 2. Le niveau, en données

### Le code et le tracé (`src/route/code.ts`, `src/route/trace.ts`)

**Le code** : huit signes pris dans un alphabet sans signes qui se confondent (pas de O, 0, I, 1). `graineDuCode(code)` et `codeDeLaGraine(graine)` vont de l'un à l'autre. La partie normale prend `CODE_DU_JEU`, choisi par Mathieu.

**Le tracé** est une suite de **tronçons** de 3 mètres. Chacun a une courbure (de −1 à 1) et une pente. Il est **tiré** à partir de la graine et des **réglages de l'étape**, comme le générateur du troisième Lotus :

```ts
/** Ce que le tirage du tracé respecte, étape par étape. */
interface ReglagesDEtape {
  annee: number;
  virages: { nombre: number; serre: number };   // serre : de 0 à 1
  cotes: { nombre: number; hauteur: number };   // hauteur en mètres
  dangers: { troncs: number; congeres: number; plaques: number; chasseNeige: number };
  circulation: { meme: number; face: number };  // voitures par kilomètre
  decor: Decor;                                  // 'foret' | 'cretes' | 'collines' | 'plateau' | 'vallee'
  temps: { depart: number; parControle: number };
  controles: number;                             // de 6 à 8
  meteos: readonly Meteo[];                      // les temps permis
  imposes: readonly Passage[];                   // posés à la main : le tunnel, le village, le passage à niveau, le pont, Saarburg
}
const ETAPES: readonly ReglagesDEtape[]
```

`tracer(graine, etape)` rend les morceaux de l'étape : des virages et des côtes tirés, avec les passages imposés posés à leur place. `tronconA(z)` rend le tronçon à la distance z. Entrées et sorties de virage en douceur (une rampe sur dix tronçons).
Une étape fait environ 3 600 mètres : deux minutes à 110 km/h.

### L'état (`src/route/etat.ts`)

- `z` (mètres depuis le départ), `x` (de −1 à 1 : le bord gauche et le bord droit de la route), `vitesse`, `glisse` (le retard de la direction sur le verglas) ;
- `etape` (0 à 4), `controles` (passés dans l'étape), `temps` (pas fixes restants), `annee` ;
- `heure` (de 0 à 1,5 : une seule horloge pour la course, un quart par étape) ;
- `neigeAuSol` (de 0 à 1 : elle blanchit la route et baisse l'adhérence) ;
- `station` (la musique de la radio, ou le moteur seul) ;
- `meteo` : le temps qu'il fait, celui qui vient, le fondu entre les deux (0 à 1), les pas avant le prochain changement ;
- `voitures` : chacune a son `z`, son `x`, sa vitesse, son modèle, son sens ;
- `noire` : la voiture noire (étape 5), ou null ;
- `voix` : la ligne en cours et ses pas restants ;
- `mode` : `depart`, `course`, `choc`, `controle`, `defaite`, `arrivee`, `fini` ;
- `defaites`, `graine`, `pas`.

`avancer(etat, commandes)` fait un pas et rend les événements : `moteur`, `derape`, `sort`, `choc`, `frole`, `controle`, `annee`, `tunnel`, `barrieres`, `train`, `eclair`, `station`, `meteo-annoncee`, `meteo`, `voix`, `noire-en-vue`, `defaite`, `arrivee`, `fini`.

### Les commandes (`src/input/conduite.ts`)

```ts
interface Conduite { volant: number /* −1 à 1 */; gaz: number /* 0 à 1 */; frein: number /* 0 à 1 */; radio: boolean /* un appui */ }
lireLaConduite(touches, manette, doigts): Conduite
```

Clavier : tout ou rien, adouci par la physique. Manette : le stick et les gâchettes, en continu. Doigt : gauche ou droite de l'écran ; le gaz est à fond ; deux doigts freinent.

### L'horloge du ciel (`src/route/ciel.ts`)

**Une seule horloge** pour la course : `heure` avance d'un quart par étape. Quatre repères : jour (0), soir (0,25), nuit (0,5), aube (0,75), puis jour (1) et soir (1,25). L'étape 1 va du jour au soir, la 2 du soir à la nuit, la 3 de la nuit à l'aube, la 4 de l'aube au jour, la 5 du jour à la nuit tombée (de 1 à 1,5).
`ciel(heure)` rend les teintes du ciel, ligne par ligne, mêlées entre les deux repères voisins.
`tableDeLHeure(palette, heure)` rend, pour chaque teinte de la palette, sa teinte à cette heure.
`soleil(heure)` rend la direction et la couleur du soleil (ou de la lune) : la lumière directionnelle du rendu.

### La météo (`src/route/meteo.ts`)

```ts
type Meteo = 'eclaircie' | 'neige' | 'grosse-neige' | 'brouillard' | 'verglas' | 'vent';

/** Ce qui peut suivre chaque temps, avec son poids. */
const SUITES: Record<Meteo, readonly [Meteo, number][]>

/** Ce que chaque temps fait à la voiture et à la vue. */
const EFFETS: Record<Meteo, { adherence: number; pointe: number; vue: number; flocons: number; vent: number }>
```

Tous les 20 à 40 secondes (tiré par la graine), `prochaine(etat)` tire le temps suivant parmi les suites permises **et** les temps permis à cette étape.
`neigeAuSol` avance à chaque pas : elle monte sous la neige (vite sous la grosse neige), fond à l'éclaircie. C'est le même nombre qui blanchit la route, entasse la neige sur les lutins (`neigeDesRebords`, `src/gfx/relief.ts`) et baisse l'adhérence : ce qu'on voit est ce qui glisse.
Les plaques de verglas sont tirées avec le tracé (elles ont une place), et ne se montrent que par verglas.
Cinq secondes avant : l'événement `meteo-annoncee` (la voix, le ciel au loin). Puis trois secondes de fondu : les effets se mêlent entre les deux temps.
La fin de l'étape 5 impose la neige.

### La physique (`src/route/physique.ts`, `src/route/conduite.ts`)

Un moteur physique d'arcade à pas fixe (50 Hz), réglé à la main dans `src/route/physique.ts` (`PARAMETRES_CONDUITE`) et branché dans `src/route/conduite.ts` :

- orientation (`cap`) et vecteur vitesse `(vx, vitesse)` découplés, avec projection sur les axes avant et latéral de la voiture (`projeterVitesse`) et grip latéral réglable (`gripLateral`, `gripMinimum`, `saturationLat`) permettant une légère dérive ;
- modèle vélo autour de l'essieu arrière (`vitesseAngulaireVelo`, `empattement`) dépendant de la vitesse : impossible de pivoter sur place à l'arrêt ;
- boîte automatique à cinq rapports avec courbe de couple, chute de régime au passage de rapport, turbo en charge et patinage sur la neige ou le verglas ;
- la vitesse de pointe et l'adhérence baissent avec `neigeAuSol` ; le freinage dépend de l'adhérence et allume les feux stop de jour comme de nuit ;
- en virage, la force centrifuge pousse vers l'extérieur et le train arrière décroche puis se rattrape au contre-braquage (`derive`) ; sur le verglas, le volant répond avec retard ;
- le vent pousse `x` par rafales (`vent`, `src/gfx/effets.ts`) ;
- sur les crêtes rapides, la voiture décolle (`hauteur`, `vy`) et la suspension amortit la réception (`tassement`, `vTassement`) ; les bordures font vibrer la caisse (`vibre`) ;
- un choc (sapin, tronc, congère) : arrêt, deux secondes en mode `choc`, puis on repart au milieu de la route ; les parois et les autres voitures donnent un rebond élastique ;
- le chasse-neige roule lentement ; le doubler demande de passer à gauche quand rien ne vient en face ;
- au passage à niveau, les barrières tombent selon un minutage tiré par la graine : s'arrêter coûte du temps, passer à temps en fait gagner.

Les paramètres clés sont regroupés dans `PARAMETRES_CONDUITE`, et toutes les constantes en tête du fichier, nommées, avec leur unité.

### L'image (`src/route/rendu.ts`)

Du fond vers l'avant :

1. le ciel copper, les étoiles ou le soleil ;
2. le lointain, deux plans qui glissent selon la somme des virages ;
3. la route, de l'horizon vers le bas : pour chaque ligne d'écran, la distance, puis la largeur, le décalage du virage, la hauteur de la côte ; la neige du bas-côté, le bord, la chaussée, la ligne du milieu ; les bandes alternent par tronçon ;
4. les lutins, du plus lointain au plus proche, coupés par les côtes ;
5. la voiture de Peter ;
6. la météo, en deux couches (derrière et devant la voiture) ;
7. la lumière : le tampon de la ville éclaire tout ce qui a été posé (soleil, phares, tunnel, lampes, gyrophare), puis les faisceaux visibles dans le brouillard ;
8. le brouillard par paliers ;
9. le haut de l'écran et la ligne de la voix.

La projection : `y = horizon + hauteurDeCamera × echelle / z`. À écrire une fois (`projeter(z)`), à tester à part.

## 3. Les étapes

### Étape 1 : le code, le tracé, l'état, la physique (sans image)

| Fichier | Contenu |
| --- | --- |
| `src/route/code.ts` | Le code de huit signes, la graine. |
| `src/route/trace.ts` | Les réglages des cinq étapes, `tracer`, les passages imposés, `tronconA`, les points de contrôle. |
| `src/route/etat.ts` | `EtatDeLaRoute`, `etatDeDepart(graine)`. |
| `src/route/conduite.ts` | `avancer` pour les modes `depart`, `course`, `choc`, `controle`. |
| `src/input/conduite.ts` | `lireLaConduite`. |
| `tests/route-trace.test.ts`, `tests/route-conduite.test.ts`, `tests/conduite.test.ts` | Les critères. |

Critères :

- Chaque étape fait entre 3 000 et 4 500 mètres ; aucun virage ne passe de −1 à 1 sans rampe.
- Le même code donne le même tracé ; sur cent codes, chaque étape respecte ses réglages (nombre de virages, de côtes, de dangers) et garde ses passages imposés.
- `codeDeLaGraine(graineDuCode(c))` rend `c`.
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

### Étape 3 : le jour, la nuit et la lumière

D'abord, sortir le tampon de lumière de la ville vers `src/gfx/` (sans rien changer à la ville : ses tests le gardent). Puis :

| Fichier | Contenu |
| --- | --- |
| `src/route/ciel.ts` | Les quatre ciels, `ciel(heure)`, `tableDeLHeure`, `soleil(heure)`, les étoiles, la lune. |
| `src/route/lumiere.ts` | Les lampes de la route, posées dans le tampon commun : le soleil, les phares (le modèle : `scripts/essai-nuit-route.mjs`), les voitures d'en face, les feux arrière, les lampes du tunnel, les lampadaires, le gyrophare, l'éclair. |
| `src/route/rendu.ts` | Tout passe par la table de l'heure, puis par la lumière ; les lutins et les flocons prennent la lumière du sol à leur pied. |
| `src/scenes/bancDeLaRoute.ts` | Le banc dans le vrai jeu (`?banc#route`), sur le modèle de celui du relief : chaque lumière et chaque effet à allumer, le temps de l'image. |
| `tests/route-ciel.test.ts`, `tests/route-lumiere.test.ts` | Les critères. |

Critères :

- L'horloge va de 0 à 1,5 en cinq étapes ; deux heures voisines ne diffèrent que d'un palier.
- 256 couleurs au plus par ligne pour le pixel art, à seize heures du tour.
- La nuit, la route est plus claire devant la voiture qu'au loin ; un flocon dans le faisceau est plus clair qu'un flocon dehors.
- Le soir, le côté d'un sapin tourné vers le soleil est plus clair que l'autre.
- Dans le tunnel, l'ombre d'un objet change de côté quand une lampe passe.
- Rien n'est brûlé : la lumière ne dépasse jamais la couleur du dessin.
- Toute la lumière éteinte : l'image est celle des teintes seules, au pixel près.
- L'étape 5 finit toujours de nuit.
- Le temps de l'image se mesure contre l'image sans lumière (comme `tests/ville-lumiere-vitesse.test.ts`).
- À l'œil : Mathieu choisit les ciels, les phares et les lampes sur le banc.

### Étape 4 : la météo

Avant de coder : `npm run brouillons -- meteo`, cinq à dix variantes par temps ([docs/effets.md](docs/effets.md)).

| Fichier | Contenu |
| --- | --- |
| `src/route/meteo.ts` | Les temps, leurs suites, leurs effets, le tirage, l'annonce, le fondu. |
| `src/route/effets.ts` | La neige qui file vers nous (elle part du point de fuite), la grosse neige en traits, les plaques de verglas et leurs reflets, la route qui blanchit, la neige qui tient sur les lutins, le brouillard par paliers, les faisceaux visibles dans le brouillard, le vent. Au contrat de `src/gfx/effets.ts`. |
| `src/route/conduite.ts` | Les effets sur l'adhérence, la pointe, la poussée du vent. |
| `src/audio/audio.ts` | Le vent suit la météo. |
| `tests/route-meteo.test.ts` | Les critères. |

Critères :

- La même graine donne la même suite de temps.
- La neige au sol monte sous la neige et fond à l'éclaircie ; à neige au sol égale, l'adhérence est la même quel que soit le temps qu'il fait.
- Sur cent graines : aucun temps interdit à une étape ; jamais deux verglas de suite ; au moins deux changements par étape ; l'étape 5 finit sous la neige.
- Chaque changement est annoncé cinq secondes avant et dure trois secondes.
- Sur le verglas, la voiture met plus de temps à changer de côté ; par grosse neige, la pointe baisse.
- Le pilote de test finit chaque étape, par chaque temps, sur vingt graines.
- Le pixel art garde 256 couleurs au plus par ligne, par chaque temps, à chaque heure (les effets de la météo n'ont pas de limite).

### Étape 5 : les voitures, les dangers, les années, les points de contrôle

| Fichier | Contenu |
| --- | --- |
| `src/route/circulation.ts` | Les voitures : celles qu'on double, celles qu'on croise ; leur modèle selon l'année ; les chocs. |
| `src/route/dangers.ts` | Le danger de chaque étape : les troncs, le tunnel, le chasse-neige et son gyrophare, les congères, le passage à niveau et le train. |
| `src/route/controle.ts` | Le point de contrôle : le temps rendu ; au dernier de l'étape, l'année qui recule et la voiture qui change. |
| `src/route/rendu.ts` | Le haut de l'écran : l'année en grand, le temps, les points de contrôle, la vitesse. |
| `src/scenes/RouteScene.ts` | Le temps à zéro : `GuruScene`, puis reprise au dernier point de contrôle. |
| `tests/route-circulation.test.ts` | Les critères. |

Critères :

- Aucune voiture ne naît dans le champ de vision, ni sur la voiture de Peter.
- Toucher une voiture fait perdre de la vitesse, jamais la partie d'un coup.
- L'année passe de 2026 à 1986 par pas de dix ans, au dernier point de contrôle de chaque étape ; les modèles de voitures suivent.
- Le chasse-neige ne bloque jamais la route plus de quelques secondes ; les barrières du passage à niveau ne tombent jamais sur la voiture.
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
| `assets/sources/route-*.jpg` | Les images de Gemini, gardées par Mathieu : en planches depuis le 6 décembre 2026 (partie P des prompts, le style de la partie N). |
| `assets/route/couches.json`, `assets/route/` | La conversion : chaque planche est découpée image par image (`planches`), une palette pour tout le niveau, dessinée de jour. |
| `src/route/images.ts` | Les images à la place des dessins : leur palette, leur taille, leurs feux et leurs vitres, leur relief. |
| `assets/route/relief/` | La carte de relief de chaque lutin (réglage `relief` de `couches.json`), lue par la lumière ; sans carte, la clarté de l'image. |

Critères :

- Toutes les images sur une palette ; 256 couleurs au plus par ligne à chaque heure, par chaque temps.
- Les tests passent avec ou sans images. Avec ou sans cartes de relief.
- À l'œil, à la taille du jeu : chaque image jugée par Mathieu dans l'écran, de jour et de nuit.

### Étape 8 : le code affiché, la radio

- Le code de la course s'affiche à la fin et sur l'écran de défaite ; en bonus, un écran pour en taper un.
- La radio : `station` change d'un appui ; les musiques par époque (partie 4), et le moteur seul.

### Étape 9 (bonus, si Mathieu le veut) : à deux

Deux vues de 320 × 112, l'une sur l'autre ; deux voitures sur la même route, la même météo. La lumière se calcule deux fois : mesurer le temps de l'image avant de garder.

### Étape 10 : brancher sur la chambre (remplacée par l'étape 11)

`src/jeu/mondes.ts` : le poste mène à `route`. À la fin : `terminer(progression, 'poste')`, puis la chambre. Voir l'étape 5 de [PLAN_HUB.md](PLAN_HUB.md).

### Étape 11 : la route dans le fil

Décidé par Mathieu le 6 décembre 2026 : la route est le fil rouge ([docs/progression.md](docs/progression.md), [docs/route.md](docs/route.md), « La route dans le fil »). C'est le lot 2 de [PLAN_FIL.md](PLAN_FIL.md) ; il remplace l'étape 10. Il demande le lot 1 (le passage, `src/scenes/fil.ts`).

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/route/etat.ts`, `controle.ts` | modifier | Une option `uneSeule` dans l'état. Avec elle, le dernier point de contrôle d'une étape (sauf la cinquième) rend `etape-finie` à la fin de l'éclat blanc, au lieu de lancer l'étape suivante. |
| `src/scenes/RouteScene.ts` | modifier | Reçoit `{ etape, uneSeule }` du fil. À `etape-finie` : `halteFinie(this, 'route-N')`. À la fin de la course : `halteFinie(this, 'route-5')`. Sans `uneSeule` (l'adresse `#route`, le poste une fois le jeu fini) : comme aujourd'hui. |
| `src/route/voix.ts` | modifier | Le ton par étape. À l'étape 1, `hacher(ligne, graine)` remplace des mots par des points, toujours les mêmes pour la même ligne. Les lignes nouvelles des étapes 3, 4 et 5, proposées à Mathieu. |
| `src/route/musique.ts` | modifier (bonus) | Une quatrième station : l'air de la dernière épreuve finie, si son module existe. |
| `tests/route-partie.test.ts`, `route-voix.test.ts` | modifier | Voir les critères. |

Critères de validation :

- Avec `uneSeule`, le pilote de test finit chaque étape et reçoit `etape-finie` une fois, à l'étape 5 la fin de la course.
- Sans `uneSeule`, rien ne change : les tests d'aujourd'hui passent tels quels.
- Une étape lancée seule donne la même course que la même étape dans la course entière (même graine, mêmes commandes).
- À l'étape 1, chaque ligne de la voix a au moins un mot remplacé par des points, et reste comprise (les mots de direction ne sont jamais hachés). Aux autres étapes, aucune.
- Les lignes : 53 lettres au plus, « tu », aucun prénom, aucun mot interdit ([docs/progression.md](docs/progression.md), règle 6).

## 4. À côté des étapes : la musique et les sons

- `src/music/route.ts` : la radio, un air rapide en cinq couleurs, une par époque, composé par code. Lire [docs/composer.md](docs/composer.md), mesurer (`npm run ecoute`), faire écouter.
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

Le 6 décembre 2026 :

- Tout refaire en s'inspirant de Magnetic Fields (fait dans ce plan et dans [docs/route.md](docs/route.md)).

## 8. À décider avant de commencer

Les questions sont à la fin de [docs/route.md](docs/route.md). Deux comptent pour le code :

1. **Une seule horloge** pour la course (proposé le 6 décembre 2026), ou un tour par étape.
2. **Le visage des étapes** et leurs réglages : la forêt, la nuit, le brouillard, la tempête, la vallée.
3. **L'année** recule au bout de l'étape (proposé), plus à chaque point de contrôle.
4. **La fin sous la neige**, imposée (proposé), ou laissée au hasard.

L'étape 1 peut commencer sans ces réponses.

## 9. Où en est la programmation

Le 6 décembre 2026, à la demande de Mathieu (« on lance le développement complet »), les étapes s'enchaînent dans la même session. Les questions de [docs/route.md](docs/route.md) restent ouvertes : le code suit les propositions (une seule horloge, l'année qui recule au bout de l'étape, un code fixe, la neige imposée à la fin, les cinq visages).

- **Étape 1, faite** : `src/route/code.ts`, `trace.ts`, `etat.ts`, `conduite.ts`, `meteo.ts` (les temps seulement), `src/input/conduite.ts` ; tests `route-trace`, `route-conduite`, `conduite`, et le pilote de test (`tests/route-pilote.ts`).
  - Le code de la partie normale est `SAARBURG` (à confirmer par Mathieu).
  - Chaque étape a son propre temps : le reste de l'étape d'avant ne se garde pas, la tension revient à chaque décennie.
  - Après un choc, la voiture repart au milieu de la route, ou du côté libre si un tronc la barre.
  - Le pilote de test, sans faute, finit chaque étape avec environ vingt secondes de marge au plus juste ; un pilote qui ne tourne pas perd avant le premier point de contrôle.
- **Étape 2, faite** : `src/route/projection.ts`, `dessins.ts`, `rendu.ts`, `src/scenes/RouteScene.ts`, l'adresse `#route` ; test `route-rendu`.
  - Le rendu est un peintre : les tronçons du plus lointain au plus proche, chacun avec ses lutins. Une côte cache donc d'elle-même ce qui est derrière.
  - Tout passe par un tampon d'indices de palette et un palier de brouillard par pixel ; la passe finale donne les couleurs. L'heure (étape 3) n'aura qu'à changer la table.
  - La voiture de Peter est dessinée à sa taille, un pixel du dessin pour un pixel de l'écran (64 pixels de large).
  - Le tunnel : ses parois, sa voûte, ses lampes, et la montagne percée vue du dehors.
  - **À régler avec Mathieu** : la sensation de vitesse (`FOCALE`, `CAMERA_H`, `VIRAGE_VU` dans `projection.ts`, `POINTE` dans `conduite.ts`).
- **Étape 3, faite** : `src/route/ciel.ts`, `lumiere.ts`, la lumière dans `rendu.ts`, le banc `src/scenes/bancDeLaRoute.ts` (`?banc#route`) ; tests `route-ciel`, `route-lumiere`.
  - Le tampon de lumière de la ville n'a pas bougé. La route a sa propre passe : elle sait, pour chaque pixel, sa profondeur en mètres, sa sorte (le sol, ce qui est debout, rond ou plat, les parois, la voûte) et, pour ce qui est rond, le côté où il regarde, ligne par ligne de sa silhouette. Elle prend à `src/gfx/lumiere.ts` les paliers et l'affaiblissement.
  - Une seule horloge, de 0 à 1,5 : le jour, le soir, la nuit, l'aube, le jour, le soir, la nuit. Seize paliers par quart. L'étape 5 finit toujours en pleine nuit.
  - L'ambiance passe par une table par heure (et une pour le tunnel) ; le soleil, les phares et les lampes ne se calculent que là où ils portent. La lumière est pliée : elle ne dépasse jamais la couleur du dessin. Tout éteint, l'image est celle des tables, au pixel près.
  - Le soleil du soir est bas, à gauche et devant : les sapins sont à contre-jour, avec un liseré du côté du soleil. La nuit, la lune éclaire à peine.
  - Les phares : un seul éventail, plus fort le long des deux axes, jaune avant 1993. Ils s'allument la nuit et dans le tunnel. Réglés à l'œil le 6 décembre (`FAISCEAU`, `PHARES`).
  - Les lampes du tunnel, tous les quinze mètres, et la nuit les lampadaires des villages. Les vitres des maisons s'allument la nuit, les feux de la voiture la nuit et dans le tunnel.
  - Les étoiles et la lune glissent dans les virages, moins vite que les montagnes.
  - Le temps de l'image, dans le navigateur sans fenêtre : de 2,5 à 7 ms selon l'endroit (le tunnel est le plus cher). Le test le mesure avec et sans la lumière.
  - Le critère « l'ombre change de côté quand une lampe passe » est tenu par la voiture : juste avant la lampe, son dos est sombre ; juste après, il s'éclaire.
  - Restent pour plus tard : les flocons dans le faisceau (étape 4), les phares d'en face, les feux arrière des autres voitures et le gyrophare (étape 5), l'éclair (étape 4).
  - **À régler avec Mathieu, sur le banc** : les quatre ciels et leurs ambiances, la force du soleil, l'éventail des phares, les lampes.
- **Étape 4, faite** : `src/route/meteo.ts`, `src/route/effets.ts`, `src/route/camera.ts` ; la météo dans `conduite.ts`, `rendu.ts`, `RouteScene` et le banc ; les brouillons `npm run brouillons -- route-neige` ; tests `route-meteo`.
  - Chaque étape a sa suite de temps, tirée de la graine et de l'étape : la même graine donne la même suite, quoi que fasse le joueur. Les changements comptent en secondes de course : le premier dix à vingt secondes après le départ de l'étape, puis toutes les vingt à quarante secondes. Annonce cinq secondes avant (`meteo-annoncee`), fondu de trois secondes (`meteo`). Au changement d'année, un temps que l'étape ne permet pas s'en va d'un coup, sous l'éclat blanc.
  - La fin de l'étape 5 (à partir de 72 % de sa longueur) impose la neige, annoncée comme les autres.
  - La neige au sol monte sous la neige (vite sous la grosse neige), fond au soleil, et ne bouge pas dans le tunnel. L'adhérence ne dépend que d'elle (le tunnel est sec), plus les plaques de verglas quand il gèle : ce qu'on voit est ce qui glisse.
  - La route blanchit par taches posées sur elle, avec un grain de deux pixels de près comme de loin ; les ornières restent sombres. Les plaques de verglas, à leur place dans le tracé, ne se montrent que quand il gèle, avec des reflets qui scintillent au soleil et dans les phares.
  - Le brouillard de chaque temps a sa distance (`vueDebut`, `vueFin`) et sa force (`voile`). Le ciel se couvre et grise ; pendant l'annonce, le temps qui vient se voit déjà au loin. Les étoiles se cachent sous les nuages.
  - La neige qui file vers nous : des flocons en mètres devant la caméra, qui naissent au loin et passent la caméra ; la grosse neige en traits. Chaque pixel sait sa profondeur : ce qui est devant un flocon le cache. Un flocon prend la lumière de l'endroit où il est (il brille dans les phares et sous les lampadaires).
  - Dans le brouillard et la grosse neige, la nuit, les faisceaux se voient dans l'air.
  - Le vent : un sens qui tourne lentement et des rafales (`souffle`). Le même nombre pousse la voiture, couche la neige et fait le bruit du vent.
  - Les temps de l'étape 2 remontés à 34 + 16 s par point : le pilote de test, parti sous une route toute blanche, n'avait que 3,6 s de marge ; il en a 8,6.
  - En passant : les phares coupent à 26 m, en fondu sur 30 m (sans quoi la neige s'éclairait jusqu'à l'horizon, en rectangle) ; le sol se projette plus près (une bande de neige restait parfois sous la route, en bas de l'écran).
  - Le banc a un bouton « Météo » et les six temps à imposer ; l'adresse prend `&meteo=grosse-neige` (ou un autre temps).
  - Le temps de l'image : de 1,3 à 7 ms (le brouillard de nuit, avec les faisceaux dans l'air, est le plus cher).
  - Restent pour plus tard : la neige qui tient sur les lutins (avec les images, étape 7), la voix qui annonce le temps (étape 6), l'éclair.
  - **À choisir par Mathieu** : la façon des flocons sur les brouillons (`essais/brouillons-route-neige.png`), puis chaque temps sur le banc.
- **Étape 5, faite** : `src/route/circulation.ts`, `dangers.ts`, `controle.ts` ; les véhicules, le train et les barrières dans `dessins.ts` et `rendu.ts` ; les sons dans `RouteScene` et `src/audio/audio.ts` ; test `route-circulation`.
  - Les voitures naissent toujours au-delà de la route dessinée (620 m devant), selon les mètres faits. Leur nombre suit l'étape (`circulation`) et le flot (`FLOT`). Par temps de neige, moins de monde : la neige au sol retire jusqu'à 40 % du flot.
  - Elles suivent celle de devant, restent derrière Peter, s'arrêtent au passage à niveau. Leur modèle est celui de l'année ; au changement d'année, sous l'éclat blanc, elles disparaissent.
  - Toucher une voiture : par l'arrière, on reste derrière elle, à 80 % de sa vitesse ; de côté, on est poussé ; de face, on perd plus de la moitié de sa vitesse et on est rejeté dans sa voie. Jamais la partie.
  - Le chasse-neige (étape 3) : suivi de près pendant trois secondes, il se range sur le bas-côté et ralentit. Son gyrophare tourne ; la nuit et par mauvais temps, il éclaire la neige autour de lui.
  - Le passage à niveau (étape 5) : l'alerte part entre 140 et 260 m des rails (tiré de la graine), trois secondes de feux et de sonnerie, puis la barrière descend en une seconde. Le train passe (une locomotive et trois wagons, dans un sens tiré de la graine), puis tout remonte.
  - Peter occupe de z (son arrière) à z + 4,2 m (son nez). La barrière arrête le nez. Elle ne descend jamais sur la voiture : si la voiture est entre les barrières, ou y arrive pendant la descente, elle l'attend ; si la voiture s'y glisse quand même, elle remonte.
  - Les points de contrôle (`controle.ts`) : le temps rendu ; au dernier de l'étape, l'année recule de dix ans dans l'éclat blanc.
  - La lumière : les phares des autres (jaunes avant 1993) s'allument la nuit, dans le tunnel et par mauvais temps, avec leurs feux arrière. Leurs lueurs bavent dans la brume ; une lampe cachée (derrière une côte, une voiture) ne luit pas. La nuit, les phares d'en face éblouissent un peu. En sortant du tunnel le jour, l'image est d'abord trop claire.
  - Les sons, fabriqués par calcul : la sonnerie du passage à niveau (plus fort de près), la corne du train et son roulement, le petit choc d'une voiture touchée (la manette tremble).
  - Le pilote de test double à gauche, à droite seulement s'il reste sur la chaussée. Il ne rattrape pas la voiture qu'il double tant qu'il n'est pas sorti de sa voie, et freine juste ce qu'il faut pour s'arrêter au passage à niveau. Sur vingt graines et tous les temps permis, il finit chaque étape ; la marge la plus juste est d'une seconde (étape 2).
  - Les temps de l'étape 2 remontés à 35 + 17 s par point (beaucoup de voitures en face, et le tunnel, où l'on double mal) ; ceux de l'étape 5 à 34 + 16 s.
  - Les voitures sont petites à l'écran : la caméra voit large (`FOCALE`). À vingt mètres, une voiture fait une vingtaine de pixels de large.
  - Le temps de l'image avec la circulation : de 2 à 7 ms.
  - **À régler avec Mathieu** : le nombre de voitures (`FLOT`, la `circulation` de chaque étape), les temps de chaque étape, la force des lueurs et de l'éblouissement (`PHARES_D_EN_FACE`, `SORTIE_DU_TUNNEL` dans `rendu.ts`).

- **Étape 6, faite** : `src/route/voix.ts`, `poursuite.ts` ; la voiture noire et la grande maison dans `dessins.ts` et `rendu.ts` ; le grésillement du poste dans `src/audio/audio.ts` ; tests `route-voix` et `route-partie`.
  - La voix : le poste grésille, puis la ligne s'écrit lettre à lettre au milieu de la bande du bas, en capitales, et reste quatre secondes et demie. Jamais deux lignes en cinq secondes. Elle annonce, du plus pressé au moins pressé : l'arrivée, la sonnerie du passage à niveau, la voiture noire perdue puis vue, le temps qui vient, le danger de l'étape (les troncs, le tunnel et sa sortie, le chasse-neige, le verglas et les congères), la ligne du début de chaque étape, les virages durs (courbure de 0,6 et plus, à quarante mètres au moins). Elle réagit aux chocs, aux voitures touchées, aux dérapages, et presse quand il reste moins de huit secondes.
  - Une même annonce ne revient pas dans l'étape, sauf celles d'un moment (le temps qui vient, la voiture perdue). Pas de hasard : ce que dit la voix ne dépend que de la course.
  - La voiture noire naît à l'étape 5, quand Peter passe 80 m après les rails, hors de la vue. Elle roule à 12 m/s jusqu'à ce qu'il la voie (à 150 m) ; puis à 68 % de la pointe du moment (elle aussi sent la neige), moins dans les virages. Plus près que 45 m, elle accélère (jusqu'à 52 m/s, plus que la pointe de Peter). Au-delà de 220 m, elle est perdue : le temps file deux fois plus vite jusqu'à ce qu'il revienne à 160 m. Elle passe à côté des congères. Une règle la garde toujours devant le nez de Peter : on ne la double pas, on ne la touche pas. Derrière elle, plus aucune voiture ne naît dans notre sens.
  - La fin : le dernier point de contrôle de la course est 240 m avant le bout de l'étape 5. Après lui, la fin se joue toute seule. La voiture noire s'arrête devant la grande maison (70 m avant le bout, à droite) ; Peter s'arrête derrière elle, 8 m plus loin d'elle. On a lu « Peter s'arrête plus loin » comme « à distance », pour que la maison reste à l'écran. Puis, en pas fixes : la lucarne du haut s'allume (1,5 s), le noir tombe (de 4 à 5,5 s), la cloche de minuit sonne dans le noir (5,5 s), la chambre (7,5 s). Le vent se tait avec l'image.
  - La grande maison : deux étages sous un toit d'ardoise enneigé, une lucarne. Ses fenêtres restent noires la nuit (une couleur à part, `vitreSombre`) ; seule la lucarne s'allume, avec une lueur chaude. Aucune autre maison ni lampadaire à moins de 30 m d'elle, de son côté.
  - Le pilote de test suit la voiture noire à 20 m au moins, sans chercher à la doubler. Sur trois graines, il ne la perd jamais et finit la course avec 37 à 40 s de marge.
  - **À régler avec Mathieu** : l'allure de la voiture noire (`NOIRE.croisiere`), les distances où on la voit et la perd, les lignes de la voix, le minutage de la fin (`FIN`).

- **Étape 7, faite pour les images reçues** : `src/route/images.ts` ; les planches dans `scripts/couches.mjs` (`planches`) et `scripts/planches.mjs` (`extraire`) ; `assets/route/couches.json` ; le chargement dans `BootScene` et `RouteScene` ; le relief des images et les poses du volant à fond dans `rendu.ts` ; test `route-images`.
  - Les seize images déjà reçues sont dans le jeu, par la planche assemblée `assets/route/planches/existantes.png` : la voiture de Peter en 2026 (bleue) et en 1996 (jaune), cinq poses chacune ; le grand et le petit sapin, le piquet, la congère, le panneau de virage, le chalet. Le reste garde son dessin, jusqu'aux planches P1 à P4.
  - Une planche se convertit d'un coup : `npm run couches -- assets/route/couches.json` la découpe image par image (une tache d'un seul tenant sur le magenta), nomme chaque image par sa place, et cale sa carte de relief sur la planche jumelle. Une planche pas encore reçue est sautée, en le disant.
  - La palette : les 71 teintes des dessins, puis les 149 des images, puis une copie des rouges des feux et des bleus des vitres (moins de 255 en tout). Les feux arrière des voitures s'allument avec ceux des dessins ; un rouge presque noir n'est pas un feu (il bordait les grilles du pare-chocs de 1996). Les vitres « bleu nuit uni » de la maison du village (planche P3) s'allumeront la nuit ; celles du chalet reçu sont brunes, elles restent noires.
  - La taille : chaque image garde la hauteur dans le monde et la forme (ronde ou plate) du dessin qu'elle remplace. La voiture de Peter fait 1,85 m de large : sa pose droite fait 66 pixels à l'écran, sa taille dans l'image. Ses poses suivent la même échelle.
  - Les poses : relues à l'œil, les images « tourne à gauche » montraient le flanc droit (la voiture tourne à droite) ; les noms sont corrigés dans `couches.json`. Le flanc se montre quand le volant passe 0,3, davantage au-delà de 0,75 (`VOLANT`).
  - Le relief : la carte de relief de l'image si Gemini l'a faite (`assets/route/relief/`), sa clarté sinon. Il se pose sur la forme du dessin : un sapin reste un cône, et ses branches prennent la lumière. Sa force (`RELIEF_DE_LA_ROUTE`, 4) reste discrète : comparé avec et sans, au soleil bas et à la lune, le relief ajoute du modelé sans bruit.
  - Les couleurs des voitures dessinées suivent les images : bleue en 2026, jaune en 1996.
  - Le temps de l'image avec les images : de 2,6 à 6 ms.
  - Toutes les planches sont reçues (6 décembre 2026), avec leurs reliefs : P1 à P5, R0 à R4. Plus rien n'attend.
  - L'entrée du tunnel : l'image se pose sur la pente de la montagne, son trou à la largeur du tunnel ; on voit dedans par le trou, et le noir du rocher au-dessus de la voûte (`creuserLeTunnel`).
  - Le passage à niveau : la barrière de Gemini est baissée ; levée, sa lisse tourne d'un quart de tour (`leverLaBarriere`) ; la nôtre est son miroir. Une croix à deux feux près de chaque barrière, ses lueurs sur ses bras. La cloche sur poteau, en plus sur la planche, n'est pas posée.
  - Le train : l'image (locomotive et wagon attachés) est coupée à l'attelage (`couperLeTrain`) ; un petit train de campagne, haut de 4,4 m, une locomotive et quatre wagons (`TRAIN`, src/route/dangers.ts, suit leur longueur dessinée).
  - Les lointains : la montagne (N6) pour la forêt et les crêtes, un panorama de P5 pour les collines, le plateau et la vallée ; posé sur l'horizon, répété en miroir, il glisse dans les virages. Ils se convertissent sur la palette des lutins, sans la recalculer (`npm run couches -- assets/route/couches.json --seulement lointain-montagne,lointain-collines,lointain-plateau,lointain-vallee`) : comptés dans la palette, leurs teintes mangeaient celles des voitures.
  - **À juger par Mathieu** : chaque image dans l'écran, de jour et de nuit (`?etape=0#route` pour 2026, `?etape=3#route` pour 1996).

- **Étape 8, faite** : le code affiché, la radio.
  - Le code de la course : avec la cloche, il s'écrit pâle au milieu du noir de la fin (« CODE DE LA ROUTE : SAARBURG ») et reste trois secondes ; la chambre vient deux secondes plus tard qu'avant (`FIN.fini`, 8,5 s). Sur l'écran de défaite de la route, le récit dit « TU AS PERDU LA TRACE DANS LA NEIGE. », et le code dessous ; la neige tient sur les deux lignes (`recitDeLaDefaite`, `src/route/code.ts`).
  - Taper un code pour courir une autre route reste en bonus : l'adresse `?code=` le fait déjà.
  - La radio : `src/music/route.ts` (les cinq musiques), `src/route/musique.ts` (le minutage commun, les stations, le moteur) ; le moteur dans `src/audio/audio.ts` ; le branchement dans `RouteScene` ; test `route-radio`.
  - Un seul air, en la mineur, 150 noires par minute, quarante mesures (64 s) : l'entrée, A, B, A, le pont, B. Cinq couleurs, avec les sons de l'Amiga : 2026, une dent de scie, une basse en octaves, des arpèges carrés ; 2016, une harpe pincée, une nappe qui pompe sur chaque temps, des claquements de mains ; 2006, des accords de guitare étouffés, des cuivres, une batterie rock ; 1996, la grosse caisse sur chaque temps et la basse entre eux, des coups de cuivres, la flûte de Pan ; 1986, une onde carrée, des accords en arpège rapide, la basse au galop, des toms électroniques.
  - Les cinq morceaux ont le même plan, motif par motif (deux mesures, 3,2 s). Changer de station lance l'autre tout de suite, au début du motif en cours, en un quart de seconde, avec le grésillement du poste. Quand l'année recule, la station prend la couleur de la nouvelle époque au début du motif suivant, en fondu d'une seconde : le même air continue.
  - Trois stations : la musique de l'époque, celle de l'époque d'avant (en 1986, on retombe sur 2026), le moteur seul. Le nom s'affiche deux secondes sous le temps (« RADIO 2016 », « MOTEUR SEUL »).
  - La radio se tait pendant le compte à rebours, à la défaite (sous le piano de l'écran « Guru Meditation ») et dans le noir de la fin ; elle repart au « partez ».
  - Le moteur : une dent de scie et une onde carrée une octave plus bas, dans un filtre qui s'ouvre quand on accélère. Cinq rapports ; le régime monte dans chacun et retombe au suivant. Sous la musique, il reste discret ; sur la dernière station, on n'entend que lui et le vent.
  - Mesuré (`npm run ecoute`) : graves de 21 à 28 %, corps de 28 à 32 % (un peu maigre, comme le thème du studio), niveau de −15 à −18 dB, crête sous 0,9. Pas encore écouté.
  - **À faire écouter** (Mathieu, avec Gemini) : les cinq MP3 de `npm run ecoute -- music/route-2026.mod` (et les autres années) ; est-ce que chaque époque se reconnaît ? l'air tient-il ?
  - **Étape 10, remplacée par l'étape 11** (la route dans le fil, à faire après le lot 1 de [PLAN_FIL.md](PLAN_FIL.md)). Ce qui suit est l'ancien texte : la route finit déjà sur l'écran d'attente (`HubScene`). Le branchement sur le poste radio de la chambre (`src/jeu/mondes.ts`, `terminer(progression, 'poste')`) se fera avec l'étape 5 de [PLAN_HUB.md](PLAN_HUB.md), quand la chambre existera.

- **Étape 11, faite** (19 décembre 2026, session N1 de [PLAN_NOEL.md](PLAN_NOEL.md)) : la route dans le fil.
  - `etatDeDepart(graine, etape, uneSeule)` ; l'état garde `uneSeule`. Avec lui, le dernier point de contrôle d'une étape (sauf la cinquième) rend `bout` au lieu de `annee` : l'éclat blanc monte d'un coup et reste plein, la route se fige (plus de chronomètre, le moteur retombe au ralenti), le mode passe à `bout`. Une demi-seconde plus tard (`DUREE_DE_L_ECLAT`), `etape-finie` et le mode `fini` (`controle.ts`, `conduite.ts`). L'année ne recule pas dans cet écran : c'est l'étape suivante, lancée par le fil, qui part dans la voiture de la nouvelle époque.
  - `RouteScene` lit `{ etape, uneSeule }` ; au mode `fini`, `halteFinie(this, 'route-N')`, N étant l'étape en cours (la cinquième dans la course entière). La cloche sonne au bout comme au changement d'année. La station de la radio choisie est gardée d'une étape à l'autre.
  - Sans `uneSeule` (l'adresse `#route`), rien ne change : les cinq étapes d'affilée.
  - Entre deux étapes sans épreuve (le relais et le chalet attendent après Noël), le passage est un fondu au noir, puis le compte à rebours. Choisi avec Mathieu le 19 décembre : la partie est gardée au bout de chaque étape.
  - La voix : `hacher(ligne)` (`voix.ts`) remplace des mots par des points, lettre pour lettre (la ligne garde sa longueur et sa place). Toujours les mêmes mots pour une ligne ; au moins un, jamais plus de la moitié ; ni les mots de moins de trois lettres, ni « gauche », ni « droite ». Une ligne d'un seul mot (« Aïe ! ») passe entière. `voixHachee(e)` : à l'étape 1 seulement (le relais attend après Noël, PLAN_NOEL.md partie 2) ; `texteDeLaVoix(e)` garde la dernière ligne hachée, l'image ne recalcule rien. Aucune ligne nouvelle : les tons des étapes 3 à 5 (questions, plaisanteries, l'air fredonné) attendent Mathieu, après Noël.
  - Tests : `route-partie` (le pilote finit chaque étape seule, `etape-finie` une fois, l'éclat tenu sans que rien ne bouge ; la cinquième va jusqu'à `fini` ; une étape seule a le même tracé et le même hasard que dans la course entière, seuls le temps qu'il fait et la neige au sol passent d'une étape à l'autre dans la course entière ; elle se rejoue à l'identique), `route-voix` (la voix hachée).
  - Mesuré dans Chromium sans fenêtre, à l'étape 1, l'écran en 456 × 256 : 5,4 ms par image en moyenne, 7,4 ms pour 95 % des images, 14 à 18 ms au pire ; processeur ralenti quatre fois (comme un téléphone) : 23,5 ms en moyenne. Pareil que `main` avant ce changement. Environ 13 Mo jetés par seconde par l'écran de la route, déjà avant ce changement : corrigé le jour même (ci-dessous, « Mémoire de la route »).
  - En bonus, après Noël : la station de l'épreuve finie sur le poste.

- **Mémoire de la route, corrigée** (19 décembre 2026) : l'écran jetait 10 à 13 Mo par seconde ; le ramasse-miettes passait toutes les deux secondes. Il en jette environ 2 : le ramasse-miettes passe toutes les cinq à sept secondes. Aucune image ne change : 20 scénarios rendus avant et après (les cinq étapes, le brouillard, la grosse neige, le verglas, le vent, l'annonce du temps, la radio, en images et en dessins faits par code) donnent les mêmes pixels.
  - Mesuré dans Chromium sans fenêtre, version publiable, 15 secondes de course : étape 1 sous la neige, de 12,9 à 2,4 Mo par seconde, de 8 à 2 ou 3 passages du ramasse-miettes ; étape 3, la nuit, dans le brouillard, de 10,6 à 2,2 Mo par seconde, de 8 à 3 passages. Le temps d'une image ne change pas (4 à 7 ms ; 28 ms au processeur ralenti quatre fois).
  - Ce qui jetait, et ce qui le remplace : les teintes du ciel, refaites à chaque image pendant l'annonce d'un temps, sans clé (`preparerLesTeintes`, une clé ; `reperesDans`, `couleurDuCielDans`, `ambianceDans` dans `ciel.ts`, qui écrivent sur place) ; les fonctions créées dans les boucles (`remplir`, `poser`, `colonne`, la neige) ; les nombres à virgule passés aux fonctions que le moteur ne recopie pas (`place`, `ligne`, des tableaux typés gardés) ; le texte du haut de l'écran, écrit chiffre à chiffre sans chaîne (`nombre`, `pointsDuGlyphe` dans `src/gfx/glyphs.ts`) ; la neige qui file, posée dans des tableaux gardés (`poserLesPoints`, `effets.ts`) ; l'éclairage de chaque pixel la nuit (les paliers des lampes, `plier`, `emballer3`, écrits sur place dans `couleurs`) ; les phares, par un tableau (`pharesDans`, `lumiere.ts`) ; `Math.hypot`, qui fait un tableau à chaque appel ; le bruit du vent et des pneus, fait une fois par longueur (`bruitDe`, `src/audio/audio.ts`) ; la circulation (les tailles, les chasse-neige du tracé, la liste qui se resserre sur place).
  - Pendant l'annonce d'un temps, seul le ciel se refait : les tables de la palette ne dépendent que du palier de l'heure, du ciel couvert et du voile.
  - Ce qui jette encore un peu, chacun sous 200 ko par seconde : `lueur` (dix nombres passés, un objet rendu par `surLaRoute`), la physique, et des fonctions que Chrome n'a pas encore optimisées, ou qu'il a dû défaire (l'ombre sous la voiture, les teintes pendant le fondu d'un temps à l'autre). Une fois optimisées, elles ne jettent plus rien.

- **Moteur physique de la route, fait** : `src/route/physique.ts` (`PARAMETRES_CONDUITE`), branché dans `etat.ts`, `conduite.ts`, `circulation.ts`, `poursuite.ts`, `rendu.ts`, `src/audio/audio.ts` et `src/scenes/RouteScene.ts` ; test `tests/route-physique.test.ts` (15 tests).
  - Orientation (`cap`) découplée du vecteur vitesse `(vx, vitesse)`, projection sur les axes avant/latéral (`projeterVitesse`), grip latéral réglable (`gripLateral`, `gripMinimum`, `saturationLat`), force centrifuge explicite (`forceCentrifuge`), friction hors-piste progressive (`frictionHorsPiste`) et modèle vélo sur essieu arrière (`vitesseAngulaireVelo`, `empattement`, rotation nulle à l'arrêt).
  - Roulis lié à la force latérale subie, poses extrêmes (`virage-3`/`virage-4`) réservées aux vraies dérives dans `poseDuVolant()`, ancre sur l'essieu arrière et tremblement 1–2 px sur vibreurs/glisse dans `laVoiture()`, suivi latéral souple de la caméra (`decalageCamera`) interpolé avec `fraction` (comme `x` et la parallaxe continue de `fond()`).
  - Boîte à cinq rapports avec courbe de couple, hystérésis et chute de régime au passage (`rapport`, `regime`, `passageRapport`), turbo en charge (`turbo`) et patinage sur neige/verglas (`patinage`).
  - Dérive du train arrière issue de l'écart réel `cap` / vitesse rattrapable au contre-braquage (`derive`), bande sonore de bordure (`vibre`) et rebonds élastiques contre les parois et la circulation.
  - Freinage dépendant de l'adhérence (`freine`) et allumage des feux stop de jour comme de nuit (`estFeu` dans `rendu.ts`). Les carrosseries peintes en rouge ou orange (2016, 1986) ne sont plus classées en `d.feux` dans `images.ts` (seuil 15 %), et le faisceau des phares (`phares()` dans `lumiere.ts`) suit désormais la position écran réelle (`xVoitureEcran`), le `cap` et la hauteur de saut avec un bord doux.
  - Sauts sur les crêtes rapides (`hauteur`, `vy`) avec séparation visuelle de l'ombre au sol, suspension ressort-amortisseur (`tassement`, `vTassement`) et bruitages 8 bits déterministes de dérapage et d'atterrissage (`derapage`, `arreterLeDerapage`, `atterrissage`).
  - Indicateur de rapport et compte-tours à 10 segments dans le haut de l'écran (`leHaut()`, sous `SOUS_LE_HAUT = 20`).
  - Pilote de test (`tests/route-pilote.ts`) adapté avec amortissement sur `vx` et `cap` et anticipation des courbes : toutes les étapes et graines passent.

