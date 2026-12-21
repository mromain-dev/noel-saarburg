# La recette

La recette vérifie le jeu entier avant de l'offrir ([PLAN_NOEL.md](../PLAN_NOEL.md), session N11, faite le 20 décembre 2026).

## En bref

- **Le jeu se joue de bout en bout, sans erreur** : de l'écran du studio au générique, puis le retour à l'écran titre. Sur PC et en téléphone, le jeu compilé comme le jeu publié.
- **Le fil de Noël est juste** : la ville, les cinq étapes de la route, les étangs, la plaine, le vol, la fin. Les disquettes 2, 3 et 4. Le regard sur la chambre après les étangs et après la plaine.
- **Les couleurs tiennent** : 246 au plus sur une ligne, effets compris (la règle : 256 pour le pixel art).
- **Un écran est lent en téléphone : la ville**, environ 13 images par seconde sur un téléphone moyen simulé. La logique garde le bon rythme : l'image saccade, le jeu ne ralentit pas. À essayer sur un vrai Android le 23 décembre (session N12).

## Comment la refaire

Deux vérifications, l'une rapide, l'autre longue.

```sh
npm test                       # dont tests/recette.test.ts : le fil de Noël suivi d'un bout à l'autre
npm run build && npm run recette               # le vrai jeu, dans un navigateur sans fenêtre, sur PC puis en téléphone (six minutes)
npm run recette -- --publie                    # la même chose sur le jeu publié
npm run recette -- --appareil pc               # pc, telephone ou tous
```

Le rapport et une capture de chaque écran vont dans `essais/recette/` (pas gardés dans le dépôt).

**Le test du fil** (`tests/recette.test.ts`) suit le fil comme le jeu le suit. Chaque halte finie fait avancer la partie, qui est gardée. Chaque passage se joue jusqu'au bout. CONTINUER reprendrait au bon endroit. Il vérifie aussi que chaque écran nommé par le fil existe et qu'il est donné au jeu (`src/main.ts`).

**La recette dans le navigateur** (`scripts/recette.ts`) part d'une partie neuve et joue le vrai jeu. Sur chaque écran, elle regarde cinq secondes : le temps de calcul de chaque image, les images par seconde, les couleurs, les erreurs. Chaque notice d'avant une épreuve ([notice.md](notice.md)) se passe d'un appui. Puis elle finit l'écran comme le joueur (un appui), ou, pour une épreuve, en posant son état à la fin : la fin de l'épreuve, son passage et l'écran suivant se jouent alors pour de vrai. Sur la route, elle roule pied au plancher.

Qu'une épreuve se finisse en jouant, ce sont ses pilotes de test qui le prouvent (`npm test`) : la ville, la route, les étangs, la plaine, le vol.

## Les mesures du 20 décembre 2026

Le jeu compilé, dans une machine de Claude. « Téléphone » : l'écran et le doigt d'un Pixel 7, le processeur ralenti quatre fois (un Android moyen). Ce n'est pas un vrai téléphone : le vrai test reste celui de Mathieu.

Temps de calcul d'une image, en millisecondes (la logique et le dessin). Le budget : 20 ms, un pas de 1/50 de seconde.

| Écran | PC | Téléphone | Images par seconde, téléphone | Couleurs par ligne |
| --- | ---: | ---: | ---: | ---: |
| Le studio | 3 | 13 | 55 | 82 |
| La marche | 4 | 18 | 43 | 106 |
| L'écran titre | 7 | 35 | 25 | 60 |
| La bouteille | 5 | 31 | 28 | 97 |
| **La ville** | **15**, puis **10** | **72**, puis **41** | **13**, puis **21** | 244 |
| La route, étapes 1 à 3 | 5 | 19 à 21 | 39 à 43 | 58 à 94 |
| La route, étape 4 | 6 | 23 | 37 | 101 |
| La route, étape 5 | 3 | 11 | 59 | 100 |
| Les étangs | 1 | 2 | 60 | 71 |
| La plaine | 1 | 4 | 60 | 137 |
| Le vol | 1 | 4 | 60 | 159 |
| Le passage, avec le regard | 3 | 10 | 59 | 54 |
| Le passage, avec la disquette | 1 | 5 | 60 | 5 |
| Le générique | 1 | 3 | 60 | 8 |

Le jeu publié donne les mêmes chiffres, à une ou deux millisecondes près. Aucune erreur, aucun fichier manquant, ni dans le jeu compilé ni dans le jeu publié.

## Ce que la recette a trouvé

1. **La ville en téléphone : 13 images par seconde.** Elle recalcule, à chaque image, la lumière de la nuit et le relief, pixel par pixel (`dessinerLaVue`, `eclairer`, `poserImage`, les ombres du relief). La logique n'en souffre pas : `PasFixe` joue jusqu'à cinq pas par image et garde le rythme.

   **Allégée le même jour** ([ville.md](ville.md), « La ville allégée ») : des gains exacts, qui ne changent aucun pixel, et les ombres du relief retirées, invisibles à l'œil. La ville passe à **21 images par seconde** en téléphone (41 ms par image, contre 72) et à 10 ms sur PC (contre 15). Elle rejoint l'écran titre et la bouteille (25 à 28). Si Mathieu sent encore la saccade sur son Android : calculer la lumière une image sur deux. C'est pour N12.
2. **L'écran titre et la bouteille en téléphone : 25 à 28 images par seconde.** Ce sont des écrans lents et doux : la saccade se voit peu.
3. **La route en téléphone : 37 à 43 images par seconde.** C'est jouable. L'étape 5 est la plus légère.
4. **Après le vol, pas de regard sur la chambre.** Le fil mène du vol à la fin, pas à la route : la navette ne reprend pas ses couleurs dans le jeu de Noël. C'est prévu : la chambre de la fin vient en janvier.
5. **Les épreuves sont légères** : les étangs, la plaine et le vol tiennent leurs 60 images par seconde, même en téléphone.

## La règle la plus importante, épreuve par épreuve

À vérifier en jouant, le 23 décembre. Qu'est-ce que l'enfant reçoit ici ?

- **Les étangs** : le droit de jouer. On ne peut pas y perdre.
- **La plaine** : une nuit sans peur. L'enfant dort ; les ombres se défont en neige.
- **Le vol** : être libre, et piloter. La fin file vers le soleil.
- **La fin** : ne plus être seul. Pour Noël, le générique ; la fin entière viendra (N6).
