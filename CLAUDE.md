# This Old Dream (titre provisoire)

Un jeu hommage aux jeux Amiga de l'enfance (Shadow of the Beast, Lotus Turbo Challenge 2, Spindizzy Worlds, Dune, Dynablaster, Turrican 2, Les Voyageurs du Temps), offert par Mathieu à son frère Pierre.
Une aventure d'hiver, qui commence à Noël à Saarburg et passe par Lure. Le héros, Peter, trouve dans la Sarre une bouteille : la lettre d'un enfant, datée du 25 décembre 1986. Il part le retrouver, à travers les époques et les mondes, et se retrouve lui-même entre l'enfant et l'adulte.

Lire avant toute tâche : [docs/conception.md](docs/conception.md). Pour l'histoire : [docs/histoire.md](docs/histoire.md). Pour la séquence de la bouteille (en images, la lettre en vectoriel) : [docs/bouteille.md](docs/bouteille.md). Pour la séquence titre du studio (logo animé et thème musical) : [docs/titre.md](docs/titre.md). Pour l'ordre des écrans et l'écran titre : [docs/ecran-titre.md](docs/ecran-titre.md). Pour l'écran d'ouverture : [docs/ouverture.md](docs/ouverture.md). Pour l'intro de deux minutes et ses choix : [docs/storyboard.md](docs/storyboard.md). Pour la défaite, l'écran « Guru Meditation » : [docs/defaite.md](docs/defaite.md). Pour la chambre d'où partent les niveaux (le « hub ») : [docs/hub.md](docs/hub.md) et son plan, [PLAN_HUB.md](PLAN_HUB.md). Pour le type de jeu de chaque niveau : [docs/mondes.md](docs/mondes.md). Pour le niveau de la route (une course, le jour et la nuit, la météo au hasard) : [docs/route.md](docs/route.md) et son plan, [PLAN_ROUTE.md](PLAN_ROUTE.md). Pour les effets (neige, pluie, lueurs) et ce qui est fixe ou libre dans l'imitation de l'Amiga : [docs/effets.md](docs/effets.md).

## Règles fixes

- **Résolution** : 320 × 256 (basse résolution PAL de l'Amiga), constantes `W` et `H` dans `src/config.ts`. Tout est dessiné à cette taille ; le navigateur agrandit par un nombre entier (voir `cadrerLeJeu()` dans `src/core/cadrage.ts`).
- **Couleurs** : base Amiga AGA (A1200) depuis le 28 novembre 2026. Deux règles depuis le 4 décembre 2026 :
  - **le pixel art** (décors, personnages, objets) : 256 couleurs au plus sur chaque ligne de l'écran (`COULEURS_MAX`), prises parmi 16 millions de teintes (24 bits). Un décor converti en garde 200 au plus (`COULEURS_DECOR`) : le reste sert aux cycles et aux personnages. Le copper peut changer une couleur d'une ligne à l'autre (ciel en dégradé, eau), comme sur l'Amiga. Les tests le vérifient pour chaque écran : sur l'écran entier tant qu'il n'a pas de copper, ligne par ligne sinon ;
  - **les effets calculés par le code** (lumière, brume, neige, flammes…) : pas de limite de couleurs. Un vrai dégradé lisse, une vraie transparence sont permis, comme le mode HAM8 de l'AGA (262 144 teintes à l'écran). Un écran dont les effets dépassent 256 couleurs par ligne compte son pixel art sans les effets.
- **Rythme** : la logique avance par pas fixes de 1/50 de seconde (`PasFixe`, `src/core/pasFixe.ts`). Aucune logique dans le temps réel de l'écran. Le hasard passe par un générateur à graine, jamais `Math.random` dans la logique.
- **Moteur** : Phaser 4.2.1, TypeScript strict, Vite, Vitest. Pas de nouvelle dépendance sans raison écrite dans le commit.
- **Animation** : tout en images (bitmaps), depuis le 29 novembre 2026 : les décors, en parallaxe, et ce qui bouge, image par image (des poses tirées de planches, comme le porteur). Une seule exception : la lettre de l'enfant, en vectoriel (l'écriture, les dessins qui se tracent au crayon), par le moteur de `src/vectoriel/`.
- **Effets** : le code a le droit de faire des images quand il s'y prête mieux qu'une planche (précisé par Mathieu le 1er décembre 2026) : les effets spéciaux, les flammes, l'eau qui coule, les effets de matière (givre, brume, reflets, braises), et ce qui est petit et nombreux (neige, pluie, étincelles, fumée), comme les points et les bobs de l'Amiga. Les décors et les personnages restent des images. Tous suivent le contrat de `src/gfx/effets.ts` : deux couches (derrière et devant les personnages), le hasard à graine. Depuis le 4 décembre 2026, ils n'ont plus de limite de couleurs : la trame et les paliers deviennent un choix de style, à comparer sur les brouillons, plus une obligation. **Avant d'en faire un, lire [docs/effets.md](docs/effets.md)** : comparer cinq à dix brouillons (`npm run brouillons`), puis choisir à l'œil.
- **Fixe et libre** : quatre règles sont fixes et testées (la résolution, les 256 couleurs par ligne du pixel art, le pas de 1/50 de seconde, le hasard à graine). Le reste imite l'Amiga sans s'y enfermer : si c'est beau et que ces quatre règles tiennent, c'est bon.
- **Musique** : modules ProTracker (`.mod`, 4 voies, échantillons 8 bits) dans `music/`, lus par `src/audio/mod/`. Composés par code (`SongBuilder`, `src/audio/mod/builder.ts`) ou dans un tracker. Les instruments viennent d'enregistrements libres (CC0), passés en 8 bits par `npm run sons` (le piano de l'écran de défaite aussi), ou des disquettes de sons ST de l'Amiga (`assets/disquettes/`, instruments seulement, jamais d'extrait de disque ou de jeu), ou des instruments de Shadow of the Beast I et II (`assets/sotb/`, avec autorisation). Voir [music/README.md](music/README.md). **Avant de composer, lire [docs/composer.md](docs/composer.md)** : la méthode (mesurer avec `npm run ecoute`, faire écouter par Gemini), les sons déjà jugés, ce qui marche et ce qui rate. Viser le rendu des musiques Amiga de l'époque : des graves et du corps (un test le vérifie), pas seulement une mélodie. Les bruitages sont fabriqués par calcul (`src/audio/audio.ts`) ou viennent d'enregistrements libres (CC0) passés en 8 bits par `npm run bruitages` (`assets/bruitages/`).
- **Commandes** : chaque écran se joue au clavier, à la manette et au tactile. Cibles : PC et Android d'abord ; iPhone en bonus (Safari : pas de plein écran, ajout à l'écran d'accueil).

## Images

- Les images de départ (faites avec Gemini, ou avec Canva depuis le 28 novembre 2026) vont dans `assets/sources/` et n'y sont jamais retouchées. Avec Canva : générer l'image, puis la poser seule sur une page Canva et exporter cette page en PNG pour l'avoir en grand (le connecteur ne rend qu'une vignette) ; une page à la fois, sinon Canva invente d'autres images.
- Si Canva bloque (pause de quota, image ratée) : donner à Mathieu, dans la réponse, le prompt prêt à copier pour Gemini, avec le nom du fichier où ranger l'image.
- Conversion en image d'écran : `npm run images -- <source> <sortie sans extension>`. Elle écrit le PNG en 320 × 256 et sa palette (`.palette.json`). Garder au moins 8 couleurs chaudes (lumières) et le blanc `#eeeeff` (neige, givre).
- Les couleurs doivent être éclatantes, comme dans le souvenir. Les trois scripts de conversion (`images`, `couches`, `detourer.mjs`) avivent les couleurs avant de choisir la palette : c'est l'éclat (`ECLAT`, `scripts/outils-images.mjs`, un seul réglage pour tout le jeu). `--eclat 0` (ou `"eclat": 0` dans un fichier de couches) le retire.
- Une image de départ en gros pixels peut se réduire par vote au lieu de la moyenne (`--vote 1`, ou `"vote": true` dans un fichier de couches) : des bords plus nets, mais plus de grain. Convertir des deux façons et comparer à l'œil, à la taille du jeu (voir [docs/effets.md](docs/effets.md)).
- Les personnages et les éléments animés se dessinent à part, avec la palette de l'écran où ils apparaissent. Une image à détourer se demande sur fond magenta uni : Gemini peint sinon un faux damier, qui ne s'enlève que si le personnage est opaque (`scripts/detourer.mjs`).
- Toutes les images d'un même écran partagent sa palette (`--palette` du script de conversion).

## Droits

Deux licences, sans usage commercial. Le code (`src/`, `scripts/`, `tests/`, configuration) est sous PolyForm Noncommercial 1.0.0 (`LICENSE`). Les images, la musique (y compris les partitions de `src/music/`) et les textes sont sous CC BY-NC-SA 4.0 (`LICENCE-CONTENUS`). Le texte officiel de chaque licence ne se retouche pas. Phaser reste sous licence MIT ; sa notice est ajoutée en tête du jeu compilé (`vite.config.ts`).

Aucun nom, musique, image, sprite ou texte des jeux d'origine : ni Turrican, ni Lotus, ni Dynablaster, ni Arrakis, Fremen ou Atréides, ni la Bête. On reprend les sensations et les mécaniques, avec des noms, des images et des musiques nouvelles.
Une seule exception : les instruments (les sons seuls) des musiques de Shadow of the Beast I et II, que le porteur du projet a été autorisé à utiliser. Jamais leurs mélodies ni leurs partitions (voir [assets/sotb/README.md](assets/sotb/README.md)).

## Écriture

- Textes du jeu, documents, commentaires et messages de commit en français. Phrases courtes, mots simples.
- Le thème (l'enfant et l'adulte) ne s'explique jamais dans le jeu : il se joue et se montre.
- Le jeu parle au joueur (« tu »), jamais à Pierre. Le héros s'appelle Peter. Le nom de l'enfant n'apparaît nulle part.

## Méthode de travail

1. Partir de `main` à jour.
2. Après chaque changement : `npm run typecheck`, `npm test`, `npm run build`.
3. Tout changement visible se vérifie à l'œil : capture de l'écran dans un navigateur sans fenêtre (adresse terminée par `?test`, qui expose `window.__game`).
4. Un commit par sujet, message en français qui dit ce qui change pour le joueur.
5. En fin de session, tout est fusionné dans `main` : rien ne reste sur une branche oubliée. `main` est publié automatiquement (voir [docs/publication.md](docs/publication.md)).

## Commandes

```sh
npm install
npm run dev        # serveur local, avec rechargement
npm test           # tests
npm run typecheck  # vérification des types
npm run build      # version publiable dans dist/
npm run images -- assets/sources/x.jpg assets/ouverture/x   # --entiere 1 : sans recadrer (page carrée de Canva)
npm run couches -- assets/marche/couches.json --seulement pont,sapin   # ne refait que ces images, sur la palette déjà écrite (les autres ne bougent pas)
npm run couches -- assets/marche/couches.json   # décors en morceaux et en couches : fond magenta coupé et transparent, palette commune, tailles dans tailles.json. Attention : sans --seulement, la palette est recalculée, et celle du dépôt a été avivée à la main (l'éclat) : tout changerait
npm run couches -- assets/ville/couches.json   # les faces de la ville et les icônes des objets (fondSombre : le magenta sombre de Canva) ; « relief » : la carte de relief en gris d'une face, calée et réduite comme elle, dans assets/ville/relief/ (assets/marche/relief/ pour les maisons, retournée avec une maison « miroir »)
npm run couches -- assets/ville/piece-couches.json   # le chat en peluche, sur la palette de la pièce (plusProche : sans moyenne, pour un pixel art déjà sur sa grille)
npm run couches -- assets/bouteille/couches.json   # les poses d'une planche : rotation, échelle commune, points (goulot, pieds…) ; peter.json reprend la palette de la marche
node scripts/detourer.mjs <image> <sortie> --palette p.json --cadre "x,y,largeur"
node scripts/lettres.mjs assets/sources/studio-logo-canva.png assets/titre --texte "INFINITE MEGA STARS" --largeur 264   # un logo sur magenta, découpé lettre par lettre
node --no-warnings scripts/banc-lumiere.ts   # le banc de la lumière : essais/banc-lumiere.html, la lanterne au doigt, le relief, les reflets et les ombres à allumer, le temps de calcul affiché
node --no-warnings scripts/maquette-chambre.ts   # redessine la maquette de la chambre (docs/hub-*.png), en attendant que la chambre soit programmée
npm run musique    # réécrit les .mod de music/ après une retouche dans src/music/
npm run ecoute -- music/x.mod   # rend un module comme le jeu, mesure ses bandes de fréquences, écrit ecoute/x.mp3 (à faire écouter)
npm run ecoute -- music/sapin-de-saarburg.mod --intro   # l'intro comme dans le jeu : la musique, les cloches, et la musique qui baisse sous elles
npm run brouillons -- neige   # les variantes d'un effet côte à côte, qui bougent, dans essais/ (à ouvrir dans un navigateur) ; « brume » : les sept voiles comparés ; « lumiere » : la façade de la ville sous une lanterne, neuf façons d'éclairer
npm run planche -- st-01/HallBrass:melodie st-02/Snare7:frappe:A#2   # une planche de sons à faire écouter, un son à la fois
npm run sons       # retélécharge les enregistrements et refait les échantillons de assets/sons/ (demande ffmpeg) ; « -- piano » : seulement ceux-là
npm run bruitages  # retélécharge et refait les bruitages enregistrés de assets/bruitages/ (demande ffmpeg)
```

## Où sont les choses

- `src/scenes/` : les écrans (Phaser). `BootScene` charge, puis `TitreScene` (le logo animé du studio, sur son jingle arrangé pour le jeu : la fanfare, puis un rappel de « O Tannenbaum » ; au premier lancement, il attend un appui, qui débloque le son), `MarcheScene` (la marche du porteur dans Saarburg), `MonteeScene` (la montée le long de la façade), `OuvertureScene` (la fenêtre, minuit, le titre dans le givre), `MenuScene` (l'écran titre : la même fenêtre et son menu), `BouteilleScene` (la bouteille dans la Sarre, la lettre de l'enfant ; puis la ville), `VilleScene` (le premier niveau, la ville la nuit, jusqu'au chat en peluche, sous la neige et le vent, avec sa musique : la nuit, ou le danger quand un ennemi attaque ; on y entre aussi par l'adresse terminée par `#ville` ou `?ville`) et `HubScene` (l'écran d'attente « À suivre », en attendant la chambre d'enfant, conçue dans [docs/hub.md](docs/hub.md) ; un appui ramène à l'écran titre). `GuruScene` : la défaite, l'écran « Guru Meditation », lancé par-dessus la ville en pause (ou seul par `#guru`). `fenetre.ts` prépare l'image de la fenêtre pour les deux écrans qui la montrent.
- `src/menu/` : l'écran titre, sans Phaser, testé : les choix, leur place, l'invite (`menu.ts`), l'image (`rendu.ts`).
- `src/ouverture/musique.ts` : le minutage commun à la musique de l'intro et à ses écrans (tempo, mesures, rendez-vous, cloches) ; la marche, la montée et la fenêtre se recalent sur l'horloge de la musique.
- `src/ouverture/` : la logique de la fenêtre, sans Phaser (carreaux, bois de la fenêtre dessiné autour d'eux, givre, neige, porteur de sapin, minutage, cycles de couleurs, titre, vitre vue du dehors, rendu complet), testée.
- `src/montee/` : la montée le long de la façade, sans Phaser, testée.
- `titre.html`, `src/page-titre.ts`, `src/scenes/TitreScene.ts` : la séquence titre du studio, au début du jeu et sur une page à part ; `src/titre/` : sa logique, sans Phaser, testée (étoiles 3D, vol et chocs des lettres, neige qui tient sur le logo et « PRÉSENTE » à la fin, minutage commun avec la musique, rendu) ; `assets/titre/` : les lettres du logo et la nébuleuse.
- `src/core/cadrage.ts` : l'agrandissement par un nombre entier, commun aux deux pages. `src/core/hasard.ts` : le générateur à graine, commun à tout le jeu. `src/core/depart.ts` : le premier écran, d'après la fin de l'adresse (`#titre`, `#bouteille`…).
- `src/vectoriel/` : le moteur vectoriel de la lettre (polygones, traits qui se tracent, clés d'animation, montage de plans), testé.
- `src/bouteille/` : la séquence de la bouteille, sans Phaser, testée : les images qui bougent et leurs points (`images.ts`), les poses de Peter sur le quai (`peter.ts`), la lettre et les dessins de l'enfant en vectoriel (`lettre.ts`), le minutage (`sequence.ts`), le rendu.
- `src/ville/` : le premier niveau, la ville la nuit, sans Phaser, testé (voir [docs/ville.md](docs/ville.md)) : la carte en texte, ses cases et ses lieux nommés (`carte.ts`), l'état de la partie (`etat.ts`), le déplacement case par case (`deplacement.ts`), les objets et leurs icônes (`objets.ts`), agir, se servir, choisir un objet, parler (`agir.ts`), les trois habitants, leurs dialogues et leurs images (`habitants.ts`), l'écran de dialogue (`renduDuDialogue.ts`), le feu et l'eau qui bougent dans les gros plans, par cycle de couleurs (`cyclesDesGrosPlans.ts`), les corbeaux et le chien (`ennemis.ts`), la boule de neige, la vie, la défaite et la reprise (`combat.ts`), les poses des ennemis et de la boule (`lutins.ts`), la pièce de l'enfant et le chat en peluche (`piece.ts`, `renduDeLaPiece.ts`), la neige sur trois plans et le vent qui la pousse par rafales, le même calcul que pour le bruit du vent (`neige.ts`), la lumière de la nuit, la lune, la lanterne de Peter, les lampes des habitants et leurs ombres calculées une fois, le petit halo des fenêtres (`lumiere.ts`), la caméra et les cases vues (`vue.ts`), les rectangles de l'écran et le toucher (`interface.ts`), l'image de chaque face et les façades sans fente (`facades.ts`), le rendu de l'écran, le brouillard qui voile le lointain par paliers, l'inventaire et la lettre relue (`rendu.ts`), le minutage commun aux deux musiques de la ville et la bascule entre la nuit et le danger (`musique.ts`).
- `src/guru/` : l'écran « Guru Meditation » (la défaite), sans Phaser, testé (voir [docs/defaite.md](docs/defaite.md)) : le cadre rouge qui clignote, le message et son numéro, la neige qui tient sur les lettres, les étoiles et l'étoile filante, la garde et le fondu (`guru.ts`), l'image (`rendu.ts`), la musique (`sons.ts`).
- `src/jeu/` : ce qui sert à tout le jeu, sans Phaser, testé : l'inventaire de Peter, huit cases (`inventaire.ts`) ; le moteur des dialogues, nœuds, conditions et effets (`dialogue.ts`).
- `src/marche/` : la marche du porteur, sans Phaser, testée : la rue posée maison par maison et ses six plans de parallaxe (`rue.ts`), le trottoir, le quai et la rivière qui reflète les fenêtres (`quai.ts`), le trajet, le ciel copper, le soir qui tombe, les cycles, le rendu.
- `src/music/` : les musiques composées par code (`noel.ts` pour l'intro, qui suit l'image plan par plan puis tourne sous l'écran titre, `studio.ts` pour le thème du studio, son jingle et le jingle arrangé pour ce jeu, `meditation.ts` pour l'écran de défaite, au piano, `ville.ts` pour la ville, la nuit et le danger) ; `npm run musique` les écrit dans `music/`.
- `src/audio/` : sortie audio, cloche, musique (deux lecteurs : le fondu enchaîné, `enchainer`) ; `src/audio/mod/` : format, lecteur et compositeur de modules (repris de The End of All Stars), instruments calculés (`instruments.ts`) et enregistrés (`echantillons.ts`).
- `assets/bruitages/` : les bruitages enregistrés, en 8 bits (la cloche de minuit), et leurs sources (`bruitages.json`).
- `assets/sons/` : les échantillons 8 bits de la musique et leurs sources (`sons.json`) ; les enregistrements d'origine, trop lourds, ne sont pas dans le dépôt.
- `assets/disquettes/` : les sons des disquettes ST-01 à ST-05, fichiers d'origine (lus par `src/audio/mod/disquettes.ts`).
- `assets/sotb/` : les instruments des musiques de Shadow of the Beast I et II, sons seuls (lus par `src/audio/mod/sotb.ts`).
- `src/input/` : manettes et plein écran (repris de The End of All Stars) ; les commandes de jeu, clavier, manette et doigt ramenés à une liste d'actions (`actions.ts`, commun à tout le jeu).
- `src/gfx/` : palette Amiga, tramage, police en pixels, copper (`copper.ts`), cycle de couleurs (`cycle.ts`), lutins (`lutin.ts` : les images qui bougent, posées par leurs points), le contrat et les outils des effets calculés (`effets.ts`) l'effet modèle, la neige en profondeur (`neige.ts`), la brume, un voile sans damier (`brume.ts`), et les outils de la lumière qui simule le relief : les normales tirées de la clarté, ce qui brille seul, les paliers, la lumière pliée qui ne dépasse jamais le dessin, le réglage du halo (`lumiere.ts`).
- `assets/sources/` : images de départ ; `assets/ouverture/`, `assets/marche/`, `assets/montee/`, `assets/bouteille/` et `assets/ville/` (les faces de la ville, les icônes des objets, les habitants en pied, le corbeau, le chien et la boule de neige, avec la palette de la marche ; les gros plans des habitants, ouverts et yeux fermés, chacun avec sa palette ; la pièce de l'enfant avec sa palette, et le chat en peluche sur la sienne ; dans `assets/ville/relief/`, les cartes de relief en gris des faces, lues par la lumière à la place de la clarté ; celles des maisons dans `assets/marche/relief/`) : images converties (`couches.json` : réglages des couches ; `assets/marche/tailles.json` : la taille de chaque image, d'où la rue se pose ; `assets/bouteille/*.points.json` : les points de chaque image, relevés à la conversion).
- `docs/` : conception, histoire, les niveaux et leur type de jeu, la chambre (le « hub », avec sa maquette en images), ordre des écrans et écran titre, ouverture, storyboard de l'intro, séquence de la bouteille, séquence titre du studio, premier niveau (la ville), la défaite (Guru Meditation), guide pour composer, guide des effets et de la façon Amiga, prompts Gemini des images, publication.
