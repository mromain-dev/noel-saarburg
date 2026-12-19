# Le jeu en 16/9

> **État au 19 décembre 2026** : le chantier est fini et fusionné dans `main`. Lots 1 à 3 : le jeu est en 456 × 256, le cadre de la ville repeint par Gemini, le fondeur fermé les yeux fait par Mathieu. Lot 4, la manette à l'écran : les trois façons de la poser (bandes, dessous, par-dessus), la tablette passe dessous plutôt que par-dessus (rien ne couvre le jeu), le réglage au doigt s'ouvre par le flocon tenu une seconde (pas par un bouton tenu : on tient le gaz une course entière).

Le brief du chantier, pour l'agent qui le mène (Antigravity). Écrit le 19 décembre 2026, à la demande de Mathieu.

Pour lancer l'agent : « Lis PLAN_16_9.md dans le dépôt mromain-dev/noel-saarburg et mène le chantier, lot par lot. »

## Avant tout

Tu travailles sur le dépôt GitHub `mromain-dev/noel-saarburg` : « This Old Dream », un jeu hommage aux jeux Amiga, en TypeScript avec Phaser 4. Le chantier : passer le jeu au format 16/9, et intégrer la manette à l'écran au nouveau format.

Lis dans cet ordre : [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [docs/moteur.md](docs/moteur.md), [docs/effets.md](docs/effets.md), [docs/prompts-gemini.md](docs/prompts-gemini.md) (le bloc de style des images), [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md), [PLAN_NOEL.md](PLAN_NOEL.md).

Les règles de CLAUDE.md s'appliquent toutes. Une passe avant les autres : le jeu console l'enfant. Rien de ce que tu ajoutes ne doit faire peur, punir ou humilier.

Tout s'écrit en français : code, commentaires, documents, messages de commit. Phrases courtes.

## La décision

- Nouvelle taille de l'écran : **456 × 256** (au lieu de 320 × 256). `W = 456`, `H` reste 256. 456 / 256 = 1,78 : le 16/9.
- On élargit seulement. Rien ne change en hauteur : Peter, les habitants, les objets et les polices gardent leur taille en pixels.
- Le format 456 × 256 devient la règle fixe de résolution. Mets à jour la règle « Résolution » de CLAUDE.md, et les documents qui citent 320 × 256 (docs/moteur.md, docs/effets.md, docs/prompts-gemini.md…).
- Pour ce chantier seulement, tu fais aussi la conversion des images et le code. La règle de COMMANDES_IMAGES.md (« l'agent ne convertit pas, ne code pas ») ne s'applique pas ici. Écris-le dans COMMANDES_IMAGES.md.

## Attention : deux « 256 » différents

- 256 = la hauteur de l'écran (`H`). Elle ne change pas.
- 256 = le nombre de couleurs au plus par ligne (`COULEURS_MAX`). Il ne change pas non plus.

Ne remplace jamais un 256 à l'aveugle. Seules les largeurs écrites 320 en dur doivent devenir `W`.

## Git

- Crée la branche `16-9` depuis `main` à jour. Un commit par sujet, avec un message qui dit ce qui change pour le joueur. Pousse la branche après chaque lot.
- **Ne fusionne jamais dans `main`** : `main` est publié automatiquement, et le jeu doit rester jouable pour Noël. Mathieu décide de la fusion.
- D'autres sessions travaillent sur `main`. Avant chaque lot, fusionne `main` dans ta branche et règle les conflits.

## Lot 1 : le moteur et le cadre

1. `src/config.ts` : `W = 456`.
2. Cherche les largeurs écrites en dur. Environ 34 « 320 » dans `src/`, dans ces fichiers : `route/rendu.ts`, `route/voix.ts`, `route/ciel.ts`, `ville/rendu.ts`, `ville/renduDeLaPiece.ts`, `ville/renduDuDialogue.ts`, `ville/habitants.ts`, `ville/cyclesDesGrosPlans.ts`, `ville/interface.ts`, `input/conduite.ts`, `etangs/rendu.ts`, `etangs/commandes.ts`, `etangs/glisse.ts`, `titre/neige.ts`, `passage/rendu.ts`, `passage/textes.ts`, `plaine/rendu.ts`, `plaine/etat.ts`, `plaine/ombres.ts`, `ouverture/carreaux.ts`, `ouverture/neige.ts`. Remplace chacun par `W`, ou par un calcul à partir de `W`, quand c'est la largeur de l'écran. Ne touche pas à `src/audio/mod/format.ts` : ce 320 n'est pas une largeur.
3. Le cadrage (`src/core/cadrage.ts`, `src/core/cadre.ts`) et la manette à l'écran (`src/input/manetteAEcran.ts`) : vérifie que l'agrandissement par un nombre entier et la place de la manette marchent en 456 × 256. Les tests de `tests/manette-a-ecran.test.ts` doivent passer pour tous les écrans de la liste.
4. Ce qui est centré se recentre sur la nouvelle largeur : textes, menu, passage, Guru Meditation, compteurs de la route.
5. Les tests qui supposent 320 colonnes passent à `W` (17 endroits dans `tests/`, par exemple `tests/actions.test.ts`).

À la fin du lot, le jeu tourne en 456 × 256. Les images encore en 320 de large sont centrées, avec des bandes sur les côtés en attendant.

## Lot 2 : les écrans dessinés par le code

La route, la plaine, les étangs, le passage, Guru Meditation, la neige, les étoiles : ils doivent remplir toute la largeur. Pas de bande vide, pas d'élément coupé, la même perspective. Les quatre règles fixes tiennent : la résolution, les 256 couleurs par ligne du pixel art, le pas de 1/50 de seconde, le hasard à graine.

## Lot 3 : les images à prolonger

Ce sont les images d'écran entier en 320 de large :

| Image dans le jeu | Taille actuelle | Nouvelle taille |
| --- | --- | --- |
| `assets/ouverture/saarburg-vide.png` (la fenêtre, l'écran titre) | 320 × 256 | 456 × 256 |
| `assets/bouteille/riviere.png` | 320 × 256 | 456 × 256 |
| `assets/ville/piece.png` | 320 × 224 | 456 × 224 |
| `assets/plaine/reveil.png`, `reveil-chat-2.png`, `reveil-chat-3.png` | 320 × 240 | 456 × 240 |
| `assets/montee/facade.png` | 320 × 553 | 456 × 553 |
| `assets/ville/gros-plan-*.png` et `yeux-fermes-*.png` (six images) | 320 × 160 | 456 × 160 |

Pour chacune :

1. Retrouve son image de départ dans `assets/sources/` (docs/prompts-gemini.md et les fichiers `couches.json` disent laquelle).
2. Génère une version élargie en 16:9 avec le prompt ci-dessous, l'image de départ jointe. Écris le bloc de style de docs/prompts-gemini.md en entier, avec les codes de couleur de la palette de cet écran (son `.palette.json`).
3. Range l'image sous le nom d'origine suivi de `-16x9`, dans `assets/sources/`. Ne retouche jamais une image de `assets/sources/` : ni l'originale, ni la nouvelle.
4. Ajoute une ligne par image dans COMMANDES_IMAGES.md, et le prompt exact dans docs/prompts-gemini.md (une nouvelle partie « 16/9 »).
5. Convertis l'image avec les scripts du dépôt (`npm run images` avec `--entiere 1`, ou `npm run couches` pour les images en couches). Garde la palette de l'écran (`--palette`). Ne recalcule pas une palette avivée à la main : lis l'avertissement sur `couches` dans CLAUDE.md.
6. Trois essais au plus par image. Si ça rate encore, note ce qui ne va pas dans COMMANDES_IMAGES.md et passe à la suivante.

Le prompt :

```text
[bloc de style de docs/prompts-gemini.md, avec les couleurs de l'écran]

Format paysage 16:9.

Élargis l'image jointe au format 16:9. La partie centrale reste exactement la même : même cadrage, mêmes personnages, même taille, même lumière, aucun élément déplacé ni redessiné. Ajoute seulement une bande à gauche et une bande à droite, de même largeur, qui prolongent la scène sans couture : mêmes lignes d'horizon, même perspective, même taille de pixels, mêmes couleurs, même tramage. Dans ces bandes, mets [ce qui prolonge la scène]. Rien d'important dans les bandes : le regard reste au centre. Aucun personnage nouveau. Aucun texte, aucun logo.
```

Ce qui prolonge chaque scène :

- **La fenêtre** : d'autres carreaux du même quadrillage de bois, avec dehors d'autres maisons à colombages enneigées aux fenêtres allumées, et à droite la suite de l'éperon rocheux du château.
- **La rivière** : la suite du quai de pierre enneigé et de la Sarre, avec ses reflets dorés.
- **La chambre** : la suite de la pièce dans la pénombre, un coin de mur, une étagère avec un ou deux jouets anciens, le parquet. Rien d'inquiétant dans l'ombre.
- **Le réveil de la plaine** : la suite de la chambre la nuit, baignée par la veilleuse et la lune.
- **La façade** : les maisons voisines, collées à elle, avec leurs fenêtres allumées et leurs rebords enneigés, à la même échelle.

Cas particuliers :

- **Les gros plans des habitants** : l'image ouverte et l'image yeux fermés doivent rester identiques, au pixel près, hors des yeux (sinon le clignement saute). Génère d'abord l'image ouverte, puis fais l'image yeux fermés à partir d'elle. Si tu n'y arrives pas, garde-les en 320 de large, centrées sur un fond prolongé, et dis-le.
- **La façade de la montée** : on prolonge seulement sur les côtés, avec les maisons voisines.
- **`assets/ville/interface-cadre.png`** (le cadre de bois de la ville) est une mise en page, pas un décor. Redessine-le pour la nouvelle largeur avec `npm run interface` et ses images de départ. Ne l'étire pas.
- Pas besoin de refaire les rues de la marche (déjà plus larges que l'écran) ni la nébuleuse du logo (512 de large).

## Lot 4 : la manette à l'écran, en 16/9

La manette à l'écran existe déjà : `src/input/manetteAEcran.ts` (les calculs, sans Phaser, testés), `src/input/manetteAEcranPage.ts` (le dessin et les doigts), `src/core/cadre.ts` (la place gardée). Ses images sont dans `assets/manette/`. Elle se met dans les bandes noires, se cache quand une vraie manette ou le clavier sert, et revient au premier toucher. Garde tout cela.

Ce que donne le cadrage en 456 × 256, téléphone couché, en plein écran :

| Écran | Image en plein écran (px CSS) | Bandes de chaque côté | En gardant 104 px de chaque côté |
| --- | --- | --- | --- |
| Xiaomi 12 Pro (20/9, 915 × 411, dpr 3,5) | 651 × 366 | 132 px | 100 % de la taille |
| Téléphone 19,5/9 (844 × 390, dpr 3) | 608 × 341 | 118 px | 100 % |
| Téléphone 16/9 (640 × 360, dpr 3) | 608 × 341 | 16 px | 50 % |
| Tablette 4/3 (1024 × 768, dpr 2) | 912 × 512 | 56 px | 75 % |

À faire :

1. **Trois façons de la poser, choisies toutes seules par le cadre :**
   - « bandes » : les bandes laissées par l'image en plein écran font au moins 100 px CSS de chaque côté. L'image ne rapetisse pas. C'est le cas du Xiaomi 12 Pro, le téléphone du joueur ;
   - « par-dessus » : téléphone couché sans bandes assez larges (16/9, tablette). L'image garde sa taille la plus grande. Ne jamais rapetisser l'image pour faire de la place, téléphone couché ;
   - « dessous » : téléphone debout, comme aujourd'hui.
2. **Par-dessus le jeu :**
   - la croix en bas à gauche, les boutons en bas à droite ;
   - opacité 0,5 au repos, 1 sous le doigt ;
   - la zone qui prend le doigt plus large que le dessin.

   Chaque disposition (`DISPOSITIONS`) déclare la zone de l'image à ne pas couvrir, en pixels du jeu : route, la voiture et le milieu de la route ; plaine, Peter et le dinosaure ; étangs, le milieu de la glace. La pose de départ l'évite.
3. **La ville** : par-dessus le jeu, pas de manette en plus. Son cadre de bois a déjà ses flèches et ses boutons qu'on touche (`src/ville/interface.ts`) : il sert de manette.
4. **Déplacer les commandes :**
   - un appui long d'une seconde ouvre le réglage ; les commandes frémissent, comme les icônes d'un téléphone qu'on range ;
   - un doigt les déplace, deux doigts changent leur taille (entre 0,75 et 1,5 fois) ;
   - un bouton « OK » garde le réglage, un bouton « COMME AVANT » le défait ;
   - le réglage est gardé dans le navigateur, par épreuve et par façon de tenir l'écran (bandes, par-dessus, dessous), en fractions de la fenêtre. À la lecture, chaque commande est ramenée dans la fenêtre, sans en chevaucher une autre ;
   - une mémoire abîmée est ignorée (voir `src/scenes/memoireDuBanc.ts`) ;
   - pendant le réglage, le jeu est en pause.
5. **Une vraie manette ou le clavier cachent tout, un toucher ramène tout** : déjà fait, à garder. Par-dessus le jeu, l'image ne change pas de taille quand la manette apparaît ou disparaît.
6. **Les calculs restent testés.** Le choix de la façon, les places, le réglage gardé et le retour dans la fenêtre restent dans `manetteAEcran.ts`, sans Phaser. Ajoute dans `tests/manette-a-ecran.test.ts` :
   - le Xiaomi 12 Pro couché, avec les commandes dans les bandes et l'image à 100 % ;
   - un téléphone 16/9 couché, avec les commandes par-dessus, hors de la zone à ne pas couvrir, l'image à sa taille la plus grande ;
   - un réglage gardé sur un grand écran, relu sur un petit, avec tout dans la fenêtre.
7. **Les dessins restent ceux de la manette** (la croix de bois, les boutons de verre). Les commandes sont hors de l'image du jeu (dans la page) : elles ne comptent pas dans les 256 couleurs par ligne.
8. **À l'œil** : capture la route, la plaine, les étangs et la ville avec `?tactile`, en 915 × 411 (20/9), 640 × 360 (16/9), 1024 × 768 (tablette) et téléphone debout.

## Vérifier, à chaque lot

- `npm run typecheck`, `npm test`, `npm run build` : tout passe. Ne désactive et ne saute aucun test.
- Les couleurs : 256 au plus par ligne pour le pixel art. Les tests le vérifient.
- À l'œil : capture chaque écran dans un navigateur sans fenêtre (adresse terminée par `?test`, puis `#titre`, `#ville`, `#route`, `#plaine`, `#etangs`, `#passage`, `#guru`, `#bouteille`), en 16/9, et en téléphone couché et debout avec `?tactile`. Range les captures dans `essais/16-9/` et ne les commite pas.

## À la fin de chaque lot

Écris à Mathieu un compte rendu court, en commençant par le plus important :

- ce qui marche ;
- ce qui reste ;
- les images qui ont raté ;
- les choix que tu as faits seul ;
- les captures à regarder.
