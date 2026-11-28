# La séquence d'ouverture

Environ trente secondes, qu'on peut passer d'un appui. Elle reprend les quatre leviers de l'écran d'ouverture des Voyageurs du Temps :
un quadrillage de vitre sur tout l'écran, un héros minuscule dans un grand décor, une palette presque réduite à deux teintes, un geste banal avant l'extraordinaire.

Image de départ : `assets/sources/saarburg-fenetre-gemini.jpg`. Un garçon, vu de dos, devant une fenêtre à petits carreaux givrés ; dehors, Saarburg la nuit de Noël.
Sur le pont, un adulte minuscule porte un sapin. Le garçon n'est pas un reflet : il est dans la pièce. On le fait apparaître peu à peu, comme une présence venue du passé.

## Les sept temps

1. Tous les carreaux sont blancs de givre. Le givre recule, carreau par carreau, et découvre la ville. **Fait.**
2. La cascade coule, le sapin et le marché scintillent, la neige tombe. **Neige faite ; cascade et lumières à faire (cycle de couleurs).**
3. L'adulte traverse le pont avec son sapin et s'arrête au pied de la cascade. **À faire.**
4. Le garçon apparaît peu à peu devant la fenêtre, de dos. Il lève la main et la pose sur la vitre. **À faire.**
5. L'adulte lève la tête. Une cloche sonne au loin. **Cloche faite (`audio.cloche()`).**
6. Le garçon s'efface. Seule reste l'empreinte de sa main dans la buée. **À faire.**
7. Le givre recouvre tous les carreaux, puis l'empreinte, et le jeu commence. **À faire.**

Rien n'est expliqué, ni par un texte, ni par une réaction de l'adulte.

## Calques à fabriquer

Chaque demande à Gemini se fait en joignant l'image de départ, avec « même style et même palette que l'image jointe ».

- **Le décor vide** : « Même image exactement, mais sans l'enfant. Garde tout le reste identique. » C'est la priorité : tant qu'il manque, le garçon est toujours là, et la neige évite la zone `GARCON` (`src/ouverture/carreaux.ts`).
- **Le garçon seul** : « le petit garçon seul, vu de dos, main levée vers la vitre, sur fond magenta uni ». Sa main, son apparition et l'empreinte s'animent sur un calque séparé.
- **L'adulte** : une dizaine de pixels de haut. À dessiner image par image (marche, arrêt, tête levée), avec la palette de l'écran.
- **La fenêtre et le givre** : les montants peuvent être redessinés à la main, bien droits, si on veut les animer.

## Techniques

- **Givre** : niveau par carreau, qui tient plus longtemps dans les coins, frange cristalline, givre translucide tramé (`src/ouverture/givre.ts`).
- **Cascade et guirlandes** : cycle de couleurs, la vieille astuce de l'Amiga. On fait tourner quelques couleurs de la palette ; l'eau coule et les lumières clignotent sans redessiner l'image.
- **Apparition du garçon** : par tramage progressif, pixel par pixel, plutôt que par transparence douce.
- **Neige** : flocons à deux vitesses, seulement dans les carreaux (`src/ouverture/neige.ts`). Avec le décor vide, ajouter une couche de gros flocons devant.
- **Carreaux** : leurs positions sont relevées sur l'image actuelle (`CARREAUX`). À reprendre si l'image change.

## Prompt Gemini de l'image de référence

```
Image en pixel art 16 bits, façon jeu d'ordinateur Amiga de 1989, format paysage 4:3. Résolution apparente 320×256 : gros pixels carrés bien nets, aucun lissage, tramage ordonné pour les dégradés, palette limitée à 32 couleurs.

Cadrage : on regarde depuis l'intérieur d'une pièce chaude, à travers une grande fenêtre à petits carreaux de bois qui couvre tout l'écran. Le quadrillage des montants découpe toute l'image. Du givre dans les coins des carreaux.

Dehors, la nuit tombe sur la vieille ville de Saarburg, en Allemagne, un soir de Noël. Au centre, une cascade d'environ 20 mètres tombe entre des maisons à colombages couvertes de neige. Un grand sapin illuminé est suspendu au-dessus de la cascade. En haut à droite, les ruines enneigées d'un château médiéval sur un éperon rocheux. En bas, un marché de Noël : petits chalets de bois, guirlandes, fenêtres éclairées. De petits ponts de pierre à une arche enjambent le ruisseau.

Personnages : au milieu de l'image, un homme adulte en manteau d'hiver, minuscule, s'est arrêté sur un pont, un sapin sur l'épaule, et lève la tête vers la fenêtre. Sur un carreau du centre se superpose le reflet transparent et très pâle d'un petit garçon en bonnet et écharpe, vu de face, une main posée sur la vitre, comme s'il se tenait dans la pièce à la place du spectateur.

Couleurs : deux teintes dominantes. Bleu nuit profond pour la neige, le ciel et les ombres ; ambre et orangé chaud pour les lumières, les fenêtres et le sapin. Le reflet du garçon est dans des tons ambre très pâles. L'ensemble est chaleureux, calme, un peu mélancolique.

Ambiance : plan d'ouverture de film, grande profondeur, forte verticalité. Aucun texte, aucun logo, aucune interface.
```

## Écarts connus avec le vrai Saarburg

- La cascade de l'image tombe dans une gorge rocheuse ; à Saarburg, elle tombe entre les maisons. À assumer comme un souvenir embelli, ou à corriger.
- Le sapin est planté derrière un pont, au lieu d'être suspendu au-dessus de la cascade.
