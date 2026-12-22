# La 3D dans le jeu : quatre moments courts

Demandé par Mathieu le 22 décembre 2026, après la séquence titre du studio en 3D : les passages (la disquette qui vole), la fin du vol
(la navette file vers le soleil), la lumière et la neige par-dessus les décors peints, dans la ville et sur la route.

## Ce que le joueur doit sentir

Rien de démonstratif. Le jeu console l'enfant : chaque effet réchauffe. La lumière est une veilleuse, la neige est douce, le soleil prend dans ses bras.
Pas d'éclair qui aveugle, pas de secousse, pas de trop-plein. Si l'effet se remarque avant la scène, il est trop fort.
**Le pixel art reste le héros** : ses teintes et ses contours ne bougent pas, la lumière s'y ajoute.

## Les règles

1. **Un effet n'est jamais indispensable.** L'image peinte par le processeur reste entière, dans le dépôt, et sert de secours : sans WebGPU, sur une puce lente,
   avec un shader qui échoue, ou si le navigateur reprend la puce au milieu. Le passage de l'une à l'autre ne gêne pas le joueur.
2. **Aucune logique dans la puce.** Le déroulé, le hasard du jeu, les collisions, les durées et les sons ne changent pas d'un pas. Les tests existants passent sans être retouchés.
3. **456 × 256**, un pixel de l'effet pour un pixel du jeu : des étincelles et des flocons nets, des halos lisses (pas de limite de couleurs pour un effet, CLAUDE.md).
4. **Sans l'effet, rien ne change** : l'image de secours est la même qu'avant, au pixel près, et ne coûte pas plus.
5. **La vitesse.** Le budget d'une image sur la puce : 5 ms quand on joue (la ville, la route), 8 ms pour une scène qui se regarde. Rien ne se crée d'une image à l'autre.
   Quand la puce fait la neige ou le halo, le processeur ne les fait plus : l'effet allège le jeu.
6. **On joue d'abord.** La boussole, le journal, le compteur, les obstacles, les ennemis se lisent aussi bien qu'avant. L'habillage n'est ni éclairé ni enneigé.
7. L'essai : `?3d=oui` force l'effet (et coupe la garde), `?3d=non` le coupe.

## Le socle (fait)

`src/gpu/` : `puce.ts` (ouvrir, mesurer, éteindre ; `Atelier`, les gestes de WebGPU ; `Garde`, la fluidité), `socle.wgsl` (le hasard, le bruit, la lumière pliée), `lueur.ts` (ce qui brille déborde autour).
`src/scenes/devant3d.ts` : l'image de l'effet par-dessus l'image peinte d'un écran. `src/scenes/effets3d.ts` : la liste des effets, préparés pendant l'écran d'avant.
Testé dans `tests/gpu.test.ts`.

## Où on en est

**Fait et livré le 22 décembre 2026** : le socle et les quatre effets. Chacun a été essayé en plusieurs façons, choisi à l'œil, puis relu par deux audits (la solidité, puis le ressenti).

- Sans effet (`?3d=non`), le jeu est le même qu'avant, au pixel près : 6 600 images comparées au jeu publié.
- La puce reprise ou en panne au milieu d'un effet : l'image peinte prend la suite, le jeu continue. Essayé dans les quatre écrans et sur le logo du studio.
- La recette du jeu entier se joue aussi avec les effets (`npm run recette -- --3d`).

**À essayer sur de vrais appareils** (rien ici n'a de vraie puce graphique) : la fluidité, sur un iPhone, un Android et un PC. Les quatre adresses : `#passage`, `?temps=ciel#evasion`, `#ville`, `?etape=5#route`.
Pour comparer, ajouter `?3d=non`. Un téléphone bridé à 30 images par seconde (l'économie d'énergie) éteint l'effet après quelques secondes : c'est voulu, l'image peinte reste.

**Gardé pour après Noël** :

- la route : la neige fine des phares s'arrête d'un coup à l'entrée du tunnel (étape 2, en réserve) ; dans le brouillard de l'étape 3, en réserve aussi, revoir la lueur des phares ;
- la route : moitié moins de grains dorés au point de fuite, à juger en mouvement sur un vrai écran ;
- les séquences de retour : l'image du jeu qui s'y transforme passe par une palette de 192 couleurs, et le ciel du vol y montre des bandes (`imageDepuisCapture`, `src/sequence/remplacement.ts`). Le défaut existait avant les effets. Une palette tirée de l'image le réglerait.

## Les quatre effets


- **La disquette** (`src/gpu/passage/`) : un vrai objet. Une coque de plastique aux bords arrondis, qui prend la lumière ; le volet de métal qui renvoie un éclat quand elle tourne ;
  l'étiquette de papier, avec le dessin de l'enfant tracé au même moment qu'aujourd'hui. Elle suit exactement les poses de `src/passage/`. En vol, elle laisse une traîne de poussière d'or et de flocons,
  et sa lumière chaude éclaire la neige autour. Dans la fente, la lueur du lecteur monte sur elle. La main de l'enfant reste celle d'aujourd'hui.
- **Le soleil** (`src/gpu/vol/`) : à la fin du vol, la lumière du matin a un volume. Des rayons passent entre les nuages et autour de la navette ; la mer de nuages s'allume par le dessus ;
  la navette s'éloigne vers le soleil, de plus en plus petite, avec un fil de lumière derrière elle ; tout devient lumière. Liberté, chaleur, pas d'éblouissement.
- **La ville** (`src/gpu/ville/`) : l'air se voit. La lanterne de Peter et les lampes ont un halo dans l'air froid ; les fenêtres débordent doucement ; la neige tombe dans la profondeur,
  passe derrière les murs et s'allume en traversant la lumière d'une lampe. Le vent est celui du jeu.
- **La route** (`src/gpu/route/`) : les phares ouvrent un volume dans la neige et le brouillard ; les flocons s'allument dans le faisceau et filent vers nous ; les feux, les lampadaires,
  le gyrophare et la sortie du tunnel débordent en douceur. La route reste lisible à pleine vitesse, et la voiture noire reste noire.
  À la fin, quand les deux voitures s'arrêtent, tout baisse : la fenêtre de l'enfant est la seule lumière qui s'allume.
