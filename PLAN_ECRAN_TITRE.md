# Le nouvel écran titre

> **État au 21 décembre 2026** : validé par Mathieu (disposition dans la plaque à 3 et 4 choix), modes provisoires retirés ; prêt sur la branche `ecran-titre` pour fusion dans `main`. Brief écrit à la demande de Mathieu, pour Antigravity.

Le brief du chantier, pour l'agent qui le mène (Antigravity).

Pour lancer l'agent : « Lis PLAN_ECRAN_TITRE.md dans le dépôt mromain-dev/noel-saarburg et mène le chantier, lot par lot. »

## Avant tout

Tu travailles sur le dépôt GitHub `mromain-dev/noel-saarburg` : « This Old Dream », un jeu hommage aux jeux Amiga, en TypeScript avec Phaser 4. L'écran est en 456 × 256.

Lis dans cet ordre : [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [docs/moteur.md](docs/moteur.md), [docs/effets.md](docs/effets.md), [docs/ecran-titre.md](docs/ecran-titre.md), [docs/prompts-gemini.md](docs/prompts-gemini.md) (parties R et AA), [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md). Regarde aussi [docs/ville-habillage.png](docs/ville-habillage.png) : c'est le style visé pour le bois.

Les règles de CLAUDE.md s'appliquent toutes. Une passe avant les autres : le jeu console l'enfant. Rien de ce que tu ajoutes ne doit faire peur, punir ou humilier.

Tout s'écrit en français : code, commentaires, documents, messages de commit. Phrases courtes.

Pour ce chantier seulement, tu génères les images, tu les convertis et tu touches au code. La règle de COMMANDES_IMAGES.md (« l'agent ne convertit pas, ne code pas ») ne s'applique pas ici.

## Ce que veut Mathieu

L'écran titre d'aujourd'hui (`MenuScene`) reprend la fenêtre de l'intro, arrêtée sur le titre écrit dans le givre. Mathieu n'est pas convaincu par son esthétique : elle fait trop « calculé par le code ». Le givre et sa palette (blanc, lilas, bleu, en trame) surtout.

**L'écran titre est remplacé entièrement** par une image peinte, dans le style du cadre de l'écran de la ville :

- une chambre chaude, la nuit de Noël, et une grande fenêtre de bois sculpté, doré, avec du houx ;
- derrière les vitres, la ville dans la nuit : la cascade, le sapin suspendu, le château, les fenêtres allumées ;
- de la buée au coin des carreaux, peinte dans l'image. Plus de givre calculé ;
- un logo « THIS OLD DREAM » dessiné, et non plus écrit par le code ;
- un menu refait, qui se lit bien : sur l'appui de la fenêtre, dans une plaque bleu nuit bordée d'or.

**L'intro ne change pas** (décision de Mathieu, le 21 décembre 2026) : la marche, la montée, la fenêtre givrée, minuit, le titre dans le givre. Elle finit comme avant, puis un fondu mène au nouvel écran.

Ce que l'enfant reçoit ici : une pièce chaude, un bois doré autour de la nuit froide. L'appui où l'on pose les coudes pour regarder dehors. La buée dit qu'il fait bon dedans. Dehors, la ville veille, toutes fenêtres allumées. Rien ne se dit : cela se voit.

## Ce qui ne bouge pas

- L'intro, de bout en bout (`src/ouverture/`, `src/marche/`, `src/montee/`), et sa musique.
- La musique de l'écran titre : la boucle de l'intro (36 s), comme aujourd'hui.
- Les choix du menu et leurs textes (`optionsDuMenu`, `src/menu/menu.ts`) : CONTINUER avec une partie gardée, JOUER, REVOIR L'INTRO, PLEIN ÉCRAN ou FENÊTRE ; la ligne de l'iPhone ; l'invite qui suit ce que le joueur a en main.
- Les commandes : clavier, manette, souris, doigt. La garde de 0,3 s. La veille : une minute sans geste, l'intro repasse.
- Ce que fait chaque choix (`src/scenes/MenuScene.ts`, `src/scenes/fil.ts`).
- Les quatre règles fixes : 456 × 256, 256 couleurs au plus par ligne pour le pixel art, le pas de 1/50 de seconde, le hasard à graine.

## Git

- Crée la branche `ecran-titre` depuis `main` à jour. Un commit par sujet, avec un message qui dit ce qui change pour le joueur. Pousse la branche après chaque lot.
- **Ne fusionne jamais dans `main`** : `main` est publié automatiquement. Mathieu décide de la fusion.
- D'autres sessions travaillent sur `main`. Avant chaque lot, fusionne `main` dans ta branche et règle les conflits.
- **Le calendrier.** Le jeu est offert le 25 décembre, et gelé dès le 24 ([PLAN_NOEL.md](PLAN_NOEL.md)). Pour être dans le cadeau, le chantier doit être fini et vérifié le 23 décembre au matin. Sinon, il attendra après Noël. Rien ne presse au point de casser le jeu : l'écran d'aujourd'hui marche.

## Lot 1 : les images

Les commandes 25 et 26 de [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md), prompts de la partie AA de [docs/prompts-gemini.md](docs/prompts-gemini.md).

1. **AA1, l'écran entier** : `assets/sources/ecran-titre-gemini.jpg`. Joindre, dans cet ordre, le cadre de la ville (`assets/sources/ville-interface-cadre-gemini-16x9.jpg`) et la vue sur Saarburg (`assets/sources/fenetre-vue-canva-16x9.jpg`).
2. **AA2, le logo** : `assets/sources/ecran-titre-logo-gemini.jpg`. Joindre AA1. Si, après trois essais, une lettre est fausse ou en trop, ne pas insister : le noter dans la colonne État. Mathieu ou Claude le feront dans Canva.

Copier chaque prompt en entier. Vérifier avec la liste « À vérifier ». Trois essais au plus. Ranger l'image sans la retoucher. Un commit par image.

## Lot 2 : l'image dans le jeu

**La conversion.** Crée d'abord le dossier `assets/ecran-titre/` : les scripts ne le font pas.

- L'écran : `npm run images -- assets/sources/ecran-titre-gemini.jpg assets/ecran-titre/ecran --largeur 456`. Il garde 200 couleurs au plus (`COULEURS_DECOR`), dont au moins huit chaudes et le blanc `#eeeeff`. Essaie avec et sans `--vote 1`, et compare à l'œil, à la taille du jeu.
- Le logo : `node scripts/lettres.mjs assets/sources/ecran-titre-logo-gemini.jpg assets/ecran-titre --texte "THIS OLD DREAM" --largeur 260 --couleurs 40`. Une image par lettre : le jeu peut les faire arriver une à une.
- Écran et logo ensemble : 256 couleurs au plus sur chaque ligne. Un test le vérifie.

**Les relevés**, sur l'image convertie, écrits dans un fichier du code (`src/menu/places.ts`, par exemple) :

- la plaque de l'appui, où s'écrit le menu ;
- le ciel calme du haut, où se pose le logo ;
- les carreaux (des rectangles), pour la neige ;
- ce qui bouge par cycle de couleurs : la cascade, les lumières du sapin, quelques fenêtres, la flamme de la bougie. Comme pour la vue de l'intro (`src/ouverture/cycles.ts`).

**Le code.**

- `src/menu/rendu.ts` dessine désormais l'image, le logo et le menu. Il ne passe plus par la fenêtre de l'intro (`RenduDeLaFenetre`). Garde l'ancien écran derrière `?ancien#titre` jusqu'à ce que Mathieu ait choisi : il pourra comparer. Ensuite, retire-le.
- `BootScene` charge les nouvelles images.
- **Ce qui bouge reste discret, à la façon de l'Amiga.** Des cycles de couleurs : la cascade qui coule, le sapin qui clignote, une fenêtre qui s'allume parfois, la bougie qui vacille. La neige qui tombe derrière la vitre, seulement dans les carreaux, plus rare dans la buée. Rien d'autre ne se calcule par-dessus l'image : pas de givre, pas de trame sur de grandes surfaces.
- **Le logo** arrive lettre par lettre, puis un reflet d'or le traverse toutes les huit secondes environ (un cycle de couleurs sur l'or). Doucement, sans clignoter.
- **Les fondus** se font par la palette, comme l'Amiga : chaque teinte glisse vers le noir, ou du noir vers sa couleur, toutes ensemble. Le modèle : `src/passage/regard.ts`. Plus de fondu en trame sur cet écran.
  - Après l'intro : la fenêtre givrée garde le titre une demi-seconde, glisse vers le noir, puis le nouvel écran sort du noir (une seconde et demie en tout). La musique continue sans couture.
  - Venu d'ailleurs (intro passée d'un appui, fin d'une partie) : l'écran sort du noir.
  - Quand on quitte l'écran : le menu s'efface, puis tout glisse vers le noir, dans le temps d'aujourd'hui (`DUREES.sortie`).

## Lot 3 : le menu

Le menu s'écrit dans la plaque bleu nuit de l'appui, en une rangée : un cartouche par choix, côte à côte, centrés. La police du jeu ; lettres `#eeeeff` (ou la teinte la plus proche de la palette de l'écran).

- Le choix en cours s'allume comme un bouton enfoncé de l'écran de la ville : lettres d'or, une lueur chaude au cœur de son cartouche. Il respire doucement au lieu de clignoter.
- Flèches gauche et droite pour choisir ; haut et bas marchent aussi. À la manette, la croix et le stick, dans les deux sens. Au doigt et à la souris, le cartouche touché ou survolé. Toucher ailleurs prend le choix en cours, comme aujourd'hui.
- Trois ou quatre choix selon les cas (CONTINUER avec une partie gardée, PLEIN ÉCRAN là où le navigateur le permet) : la rangée se recentre. Teste les deux.
- L'invite (« ENTRÉE : CHOISIR »…) s'écrit en petit, sous la rangée, dans la plaque. Elle pâlit une demi-seconde sur deux, sans disparaître.
- Le pied (« INFINITE MEGA STARS », ou les deux lignes de l'iPhone) s'écrit en petit, sous le logo.
- Le son du choix : celui d'aujourd'hui (le doigt sur la vitre), ou un petit bruit de bois si tu en trouves un qui sonne bien. Rien de fort.
- Si la rangée ne tient pas dans la plaque, ou se lit mal : propose une colonne, avec une capture des deux.

Les zones à toucher, la mise en page et l'invite restent dans `src/menu/menu.ts`, sans Phaser, testés.

## Vérifier, à chaque lot

- `npm run typecheck`, `npm test`, `npm run build`. Les tests du menu (`tests/menu.test.ts`) changent avec l'écran : 256 couleurs au plus par ligne, toutes les teintes dans la palette de l'écran et du logo, les zones à toucher sur les cartouches dessinés, la rangée centrée avec trois et quatre choix, les fondus.
- Les captures, dans un navigateur sans fenêtre, adresse terminée par `?test` (912 × 512, l'écran agrandi deux fois) : `#titre` avec trois choix puis quatre (une partie gardée) ; le passage de l'intro au titre (`#fenetre`, vers 58 s puis 62 s) ; `?ancien#titre` pour comparer ; un téléphone en paysage.
- `npm run build && npm run recette -- --appareil tous` : l'écran titre sans erreur, et sa mesure. Il ne doit pas coûter plus cher qu'aujourd'hui.
- Les deux questions de CLAUDE.md : qu'est-ce que l'enfant reçoit ici ? Le joueur le ressent-il, sans qu'on le lui dise ?

## À la fin

- Mets à jour : [docs/ecran-titre.md](docs/ecran-titre.md) (« L'écran titre », « Couleurs », « Fichiers »), la partie AA de [docs/prompts-gemini.md](docs/prompts-gemini.md) (ce qui a été reçu, la conversion), [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md) (l'état), [CLAUDE.md](CLAUDE.md) (« Où sont les choses » : `assets/ecran-titre/` et le nouveau rendu du menu ; `MenuScene` ne montre plus la fenêtre), et l'état en tête de ce fichier.
- Pousse la branche `ecran-titre`. Ne fusionne pas.
- Le rapport à Mathieu : ce qui est fait ; les captures de l'ancien et du nouvel écran ; ce qui reste à trancher.
