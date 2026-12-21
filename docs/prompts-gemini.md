# Images à demander à Gemini

Pour l'intro de deux minutes ([storyboard.md](storyboard.md)). Dix images.
Chaque prompt se copie tel quel : le bloc de style est déjà dedans.

## Comment faire

- Tout faire dans **une seule conversation Gemini**, dans l'ordre ci-dessous. La première image (A1) sert de modèle : la joindre aux demandes suivantes quand le prompt le dit.
- Choisir le **format** indiqué dans les réglages de Gemini si c'est possible. Sinon, il est déjà écrit dans le prompt.
- Enregistrer chaque image sous le **nom de fichier** indiqué, dans `assets/sources/`. Ne jamais la retoucher : la conversion s'occupe des pixels et des couleurs.
- Si une image rate, la redemander avec le même prompt plutôt que de la corriger à la main.
- **Écrire les couleurs en codes (#c05416)** dans le prompt, prises dans la palette de l'écran. Nano Banana 3, le modèle d'images de Gemini, les respecte (constaté par Mathieu le 12 décembre 2026) : l'image arrive presque dans la palette, la conversion la change moins.

## Ce qui ne passe pas par Gemini

Fait par code, dans le jeu : le ciel en dégradé (copper), les étoiles, la neige, l'eau qui coule, les lanternes du premier plan, le givre, la fenêtre vue du dehors (plan 3), le porteur de sapin (dessiné en pixels, 36 de haut pendant la marche), le logo du studio, le titre écrit dans le givre, et tous les effets.

## La liste

| Ordre | Fichier | Plan | Format | Fond | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | `fenetre-v2-gemini.jpg` | 4, 5, 6 | 4:3 | décor complet | 320 × 256 | reçue, dans le jeu |
| A2 | `fenetre-v2-vide-gemini.jpg` | 4, 5, 6 | 4:3 | décor complet | 320 × 256 | reçue, dans le jeu |
| A3 | `garcon-v2-gemini.jpg` | 4, 5 | 3:4 | magenta | 100 × 204 | reçue, dans le jeu |
| A4 | `reflet-v2-visages-gemini.jpg` | 4, 5 | 16:9 | magenta | 4 visages de 40 × 74 | reçue au deuxième essai, dans le jeu |
| B1 | `marche-chateau-gemini.jpg` | 2, plan lointain | 21:9 | ciel magenta | 430 × 184 | reçue |
| B2 | `marche-toits-gemini.jpg` | 2, plan moyen | 21:9 | ciel magenta | 610 × 261 | reçue |
| B3 | `marche-fonderie-gemini.jpg` | 2, la rue | 21:9 | ciel magenta | 448 × 192 | reçue au deuxième essai |
| B4 | `marche-sarre-gemini.jpg` | 2, la rue | 16:9 | ciel magenta | 341 × 192 | reçue |
| B5 | `marche-pont-gemini.jpg` | 2, la rue | 4:3 | ciel magenta | 256 × 192 | reçue |
| C1 | `facade-gemini.jpg` | 3 | 9:16 | ciel magenta | 320 × 569 | reçue |
| D1 | `porteur-canva.png` | 2, 3, 4 | 16:9 | magenta | 6 poses d'environ 40 de haut | reçue, faite avec Canva |
| D2 | `sapin-raccord-gemini.png` | 2, premier plan | 9:16 | magenta | 100 × 200 | facultative |

Premières images reçues le 28 novembre 2026. Une image refaite garde le même nom de fichier ; la première version est gardée sous le nom suivi de `-essai1`.

Le **magenta** (`#ff00ff`) marque ce qui sera retiré : le ciel du jeu ou le fond derrière un personnage. Sans lui, Gemini peint un faux damier qui ne s'enlève pas.

## A. La fenêtre (plans 4, 5 et 6)

L'image actuelle est refaite dans la nouvelle palette. On en profite pour corriger deux écarts avec le vrai Saarburg : la cascade tombe entre les maisons (pas dans une gorge), et le sapin est suspendu au-dessus d'elle.
Le quadrillage reste le même, pour que le raccord du plan 3 tombe juste.

### A1. La fenêtre, avec le garçon et le porteur

`fenetre-v2-gemini.jpg`, format 4:3. C'est l'image de référence de tout l'écran.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Palette limitée à 32 couleurs, vives et saturées, comme les jeux d'aventure en point-and-click du début des années 1990. Nuit d'hiver, veille de Noël, dans une vieille ville d'Allemagne. Couleurs : bleu roi profond pour la nuit et les lointains (#110044, #2233aa) ; ombres violettes (#552266, #773399) ; neige blanc pervenche (#eeeeff, #bbccff) avec un liseré turquoise sur les arêtes éclairées (#44ccbb) ; fenêtres jaune d'or et orange vif (#ffcc33, #ff9922) ; bois brun-rouge (#552211, #883322) ; petites touches de rouge (#dd2244) et de rose (#ff66aa). Ambiance chaleureuse, joyeuse, un peu magique. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage 4:3.

Cadrage : on regarde depuis l'intérieur d'une pièce sombre, à travers une grande fenêtre de bois à petits carreaux qui couvre tout l'écran. Le quadrillage est exactement celui-ci : à gauche, un bloc de deux colonnes et trois rangées de petits carreaux ; au centre, un grand carreau haut (les deux tiers de la hauteur) avec un carreau plus bas en dessous ; à droite, un bloc de deux colonnes et trois rangées, symétrique de celui de gauche. Montants de bois brun-rouge, épais et nets. Aucun givre sur les carreaux.

Dehors, la vieille ville de Saarburg, la nuit de Noël. Dans le grand carreau du centre : une cascade d'une vingtaine de mètres tombe au milieu de la ville, entre deux hautes maisons à colombages couvertes de neige. L'eau est blanc bleuté et turquoise, en larges bandes verticales bien lisibles. Au-dessus de la cascade, un grand sapin illuminé est suspendu dans les airs par des câbles, couvert de petites lumières rouges, dorées, turquoise et roses, bien séparées les unes des autres. Dans le carreau du bas, au centre : un petit pont de pierre à une arche enjambe le ruisseau, au pied de la cascade.

En haut à droite, dans les carreaux du haut : les ruines enneigées d'un château sur un éperon rocheux, devant un ciel bleu roi avec quelques étoiles. Dans les autres carreaux : des maisons à colombages aux toits enneigés, beaucoup de petites fenêtres allumées, des cheminées. En bas à gauche et à droite : les chalets de bois d'un marché de Noël, avec des guirlandes.

Personnages : sur le pont, un homme adulte minuscule, en manteau d'hiver, porte un sapin sur l'épaule et regarde vers le haut. Dans la pièce, en bas à gauche, un petit garçon vu de dos, en bonnet rouge à pompon et écharpe, pose une main sur la vitre du grand carreau central. On ne voit pas son visage. Sa silhouette est sombre, bordée d'une lumière chaude.

Plan d'ouverture de film, grande profondeur, forte verticalité.
```

### A2. La même fenêtre, vide

`fenetre-v2-vide-gemini.jpg`. Dans la même conversation, juste après A1, en joignant A1.

```text
Reprends exactement l'image jointe. Supprime le petit garçon dans la pièce, et l'homme au sapin sur le pont. Ne change rien d'autre : même cadrage, même quadrillage, mêmes couleurs, mêmes pixels partout ailleurs, même format 4:3. À la place du garçon, on voit la suite des carreaux, des montants et du décor. Le pont est vide. Aucun texte.
```

### A3. Le garçon de dos, sur fond magenta

`garcon-v2-gemini.jpg`, format 3:4, en joignant A1.

```text
À partir de l'image jointe, isole uniquement le petit garçon vu de dos : bonnet rouge à pompon, quelques mèches de cheveux châtain clair et raides qui dépassent du bonnet, écharpe, une main levée posée sur une vitre invisible. Même pose, même style de pixel art 16 bits, mêmes couleurs, gros pixels nets, aucun lissage. Il est entier, des pieds au pompon, et ne touche pas les bords de l'image. Fond magenta pur #ff00ff, uni, sans dégradé, sans ombre portée, sans damier. Format portrait 3:4. Aucun texte.
```

### A4. Les quatre visages du reflet

`reflet-v2-visages-gemini.jpg`, format 16:9, en joignant A3.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, aucun lissage, aucun flou. Palette limitée, vive.

Une planche de quatre visages du même petit garçon que dans l'image jointe, vus de face, alignés de gauche à droite, à la même taille et au même cadrage : du pompon du bonnet jusqu'au menton, avec le haut de l'écharpe. Bonnet rouge à pompon, cheveux châtain clair, raides et lisses, frange droite, yeux marron, écharpe, joues rosées, visage doux. Éclairage chaud venant d'en bas, comme une ville illuminée.
1. Yeux ouverts, regard rêveur vers le haut.
2. Yeux mi-clos.
3. Yeux fermés, visage serein, sourcils détendus, bouche douce : comme pour faire un vœu. Pas de froncement, pas de moue.
4. Yeux rouverts, avec un léger sourire.

Les quatre visages sont bien séparés. Fond magenta pur #ff00ff, uni, sans dégradé, sans damier, entre et autour des visages. Format paysage 16:9. Aucun texte, aucun chiffre.
```

### A4 bis. Les visages, deuxième essai

Au premier essai (`reflet-v2-visages-gemini-essai1.jpg`), le troisième visage fronce les sourcils et boude : il a l'air fâché, pas de faire un vœu. Les cheveux sont aussi à préciser.
Même nom de fichier que A4, format 16:9, en joignant le premier essai.

```text
Reprends exactement l'image jointe : même cadrage, même taille, même style de pixel art, même bonnet rouge à pompon, même écharpe, même fond magenta pur #ff00ff uni. Change seulement deux choses.
1. Sur les quatre visages : cheveux châtain clair, raides et lisses, avec une frange droite, sans mèches en pointes. Les yeux restent marron.
2. Sur le troisième visage : les yeux sont fermés, mais le visage est serein, comme un enfant qui fait un vœu. Sourcils détendus et un peu relevés, bouche douce, presque un sourire. Aucun froncement, aucune moue.
Ne change rien d'autre. Format paysage 16:9. Aucun texte, aucun chiffre.
```

## B. La marche du porteur (plan 2)

Un décor à défilement horizontal, vu de côté, en plusieurs plans qui glissent à des vitesses différentes. Le ciel de chaque image est magenta : le jeu met son propre ciel derrière.

Le porteur marche de droite à gauche. La rue (plan 4 de parallaxe) se monte avec trois images côte à côte, de gauche à droite : **B5 le pont, B4 le quai, B3 la fonderie et les maisons**. Les lanternes du premier plan cachent les raccords.
Dans les trois images de la rue, le sol où l'on marche est à la même hauteur : **aux trois quarts de l'image, en partant du haut**.

Les fenêtres sont peintes allumées : le jeu les éteint au début, puis les allume une à une. La lumière est celle de l'heure bleue ; le jeu fait passer les couleurs du crépuscule à la nuit.

### B1. Collines et château, plan lointain

`marche-chateau-gemini.jpg`, format 21:9.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Palette limitée à 32 couleurs. Nuit d'hiver en Allemagne, à l'heure bleue. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage très large 21:9. Plan lointain d'un décor de jeu à défilement horizontal, vu de côté.

Une ligne de collines enneigées et de forêts de sapins sombres traverse toute l'image, dans sa moitié basse. Un peu à droite du centre, un éperon rocheux monte plus haut que les collines. Il porte les ruines d'un château médiéval : une tour carrée à moitié écroulée, des pans de murs crénelés, des fenêtres vides. Silhouettes simples et lisibles, peu de détails, en violets et en bleus (#331144, #552266, #221166), neige pervenche sur les crêtes (#bbccff). Aucune fenêtre allumée, aucun personnage.

Le ciel, au-dessus des collines, est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans lune, sans nuages, sans damier. Il sera remplacé par le ciel du jeu. En bas, les collines remplissent l'image jusqu'au bord.
```

### B2. Toits lointains, plan moyen

`marche-toits-gemini.jpg`, format 21:9. Une seule image : elle se répète.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Palette limitée à 32 couleurs. Nuit d'hiver en Allemagne, à l'heure bleue. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage très large 21:9. Plan moyen d'un décor de jeu à défilement horizontal, vu de côté.

Dans le tiers bas de l'image, une rangée continue de toits lointains d'une vieille ville allemande : toits pointus couverts de neige, pignons à colombages, un clocher pointu, des cheminées. Les façades sont sombres, bleu nuit (#221166), percées de nombreuses petites fenêtres allumées jaune d'or (#ffcc33), bien séparées. Les toits se touchent d'un bord à l'autre de l'image, sans trou. Aucun personnage.

Au-dessus des toits, le ciel est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans damier. En bas, les façades remplissent l'image jusqu'au bord.
```

### B3. La fonderie de cloches et les maisons

`marche-fonderie-gemini.jpg`, format 21:9. Le début de la marche (à droite), puis la fonderie (à gauche).

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Palette limitée à 32 couleurs, vives et saturées, comme les jeux d'aventure en point-and-click du début des années 1990. Veille de Noël, à l'heure bleue, dans une vieille ville d'Allemagne. Couleurs : ombres violettes (#552266, #773399) ; neige blanc pervenche (#eeeeff, #bbccff) avec un liseré turquoise sur les arêtes éclairées (#44ccbb) ; fenêtres jaune d'or et orange vif (#ffcc33, #ff9922) ; bois brun-rouge (#552211, #883322) ; touches de rouge (#dd2244). Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage très large 21:9. Premier plan d'un décor de jeu à défilement horizontal : une rue, vue de face, comme dans un jeu de plateforme.

Une rue enneigée de la vieille ville de Saarburg. Le sol de la rue, en neige tassée, occupe tout le quart bas de l'image, sur toute la largeur ; on y marche aux trois quarts de la hauteur.
Moitié gauche : la fonderie de cloches, un bâtiment de pierre plus massif que les maisons, avec une grande vitrine en arc au rez-de-chaussée. Dans la vitrine, une grande cloche de bronze doré est suspendue. Derrière elle, la lueur orange et rouge d'une forge éclaire l'atelier. Au-dessus de la vitrine, une enseigne de fer forgé en forme de cloche, sans aucun texte.
Moitié droite : une rangée de maisons à colombages de deux ou trois étages, poutres brun-rouge, torchis clair, toits pointus enneigés, fenêtres allumées jaune d'or, une porte avec une couronne de sapin et un ruban rouge.
Les bâtiments se touchent. Aucun personnage. Les bords gauche et droit coupent les bâtiments net, sans cadre ni vignettage.

Le ciel au-dessus des toits est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans damier.
```

### B3 bis. La fonderie et les maisons, deuxième essai

Au premier essai (`marche-fonderie-gemini-essai1.jpg`), la rue part en perspective, la fonderie est coupée en haut et le sol est plus bas que sur le quai. Ce deuxième essai prend le quai (B4), réussi, comme modèle.
Même nom de fichier que B3, format 21:9, en joignant B4.

```text
Pixel art 16 bits, même style, mêmes couleurs, même échelle et même vue que l'image jointe. Gros pixels carrés bien nets, aucun lissage, aucun flou, tramage ordonné. Veille de Noël, à l'heure bleue, vieille ville de Saarburg. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage très large 21:9. Premier plan d'un décor de jeu à défilement horizontal, vu bien de face, sans aucune perspective : toutes les façades sont parallèles à l'écran et alignées sur une même ligne, comme un décor de théâtre, exactement comme dans l'image jointe. Les maisons ont la même taille que dans l'image jointe. Le trottoir enneigé où l'on marche est à la même hauteur que le trottoir du quai de l'image jointe, aux sept dixièmes de la hauteur. Dessous, la rue enneigée descend jusqu'en bas de l'image, sans rivière.

Moitié gauche : la fonderie de cloches, entière, toit compris. Un bâtiment de pierre sombre de deux étages, un peu plus haut que les maisons, avec un toit enneigé et une cheminée qui fume. Au rez-de-chaussée, une grande vitrine en arc. Dans la vitrine, une grande cloche de bronze doré est suspendue ; derrière elle, la lueur orange et rouge d'une forge éclaire l'atelier. À côté de la vitrine, une enseigne de fer forgé en forme de cloche, sans aucun texte.
Moitié droite : une rangée de maisons à colombages de deux ou trois étages, poutres brun-rouge, torchis clair, toits pointus enneigés, fenêtres allumées jaune d'or, une porte avec une couronne de sapin et un ruban rouge.
Aucun personnage. Les bords gauche et droit coupent le décor net, sans cadre ni vignettage.

Le ciel au-dessus des toits est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans damier.
```

### B4. Le quai de la Sarre

`marche-sarre-gemini.jpg`, format 16:9, en joignant B3 pour garder le même style.

```text
Pixel art 16 bits, même style, mêmes couleurs et même échelle que l'image jointe. Gros pixels carrés bien nets, aucun lissage, aucun flou, tramage ordonné. Veille de Noël, à l'heure bleue, vieille ville de Saarburg. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage 16:9. Premier plan d'un décor de jeu à défilement horizontal, vu de face, qui fait suite à la rue de l'image jointe.

Le quai de la Sarre. En haut, une rangée de maisons à colombages et de maisons de pierre, fenêtres allumées jaune d'or, toits pointus enneigés, deux réverbères allumés. Le trottoir enneigé du quai passe aux trois quarts de la hauteur de l'image : on y marche. Juste dessous, un muret de quai en pierre. Tout en bas, sur un peu moins du quart de l'image, la rivière : une eau bleu nuit calme, en bandes horizontales simples, presque sans reflets.
Aucun personnage. Les bords gauche et droit coupent le décor net, sans cadre ni vignettage.

Le ciel au-dessus des toits est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans damier.
```

### B5. Le pont, au pied de la cascade

`marche-pont-gemini.jpg`, format 4:3, en joignant A1 et B3.

```text
Pixel art 16 bits, même style, mêmes couleurs et même échelle que la rue de la deuxième image jointe. Gros pixels carrés bien nets, aucun lissage, aucun flou, tramage ordonné. Veille de Noël, à l'heure bleue, vieille ville de Saarburg. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format paysage 4:3. Premier plan d'un décor de jeu à défilement horizontal, vu de face. C'est le même lieu que le grand carreau central de la première image jointe, vu cette fois depuis la rue.

Au fond, une cascade d'une vingtaine de mètres tombe entre deux hautes maisons à colombages enneigées. L'eau est blanc bleuté et turquoise, en larges bandes verticales. Au-dessus de la cascade, le grand sapin illuminé suspendu par des câbles, avec ses lumières rouges, dorées, turquoise et roses.
Devant, un pont de pierre à une arche traverse le ruisseau de gauche à droite. Son tablier enneigé, où l'on marche, est aux trois quarts de la hauteur de l'image. Sous l'arche, l'eau bleu nuit.
Aucun personnage. Les bords gauche et droit coupent le décor net, sans cadre ni vignettage.

Le ciel au-dessus des toits est un aplat magenta pur #ff00ff : uni, sans dégradé, sans étoiles, sans damier.
```

## C. La caméra monte (plan 3)

### C1. La façade

`facade-gemini.jpg`, format 9:16, en joignant A1 pour la fenêtre.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga de 1991. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Palette limitée à 32 couleurs, vives et saturées. Nuit de Noël dans une vieille ville d'Allemagne. Couleurs : torchis violet clair, poutres brun-rouge (#552211), fenêtres jaune d'or (#ffcc33), neige blanc pervenche (#eeeeff, #bbccff). Aucun texte, aucune lettre, aucun logo, aucune signature, aucune interface.

Format portrait 9:16. La façade d'une haute maison à colombages, vue bien de face, toute droite, qui remplit toute la largeur de l'image. Quatre étages. Poutres brun-rouge, croix de Saint-André entre les fenêtres. À chaque étage, deux ou trois fenêtres allumées jaune d'or, aux appuis couverts de neige. Une couronne de sapin à la porte du rez-de-chaussée.

Au dernier étage, au centre, une grande fenêtre de bois à petits carreaux, bien plus grande que les autres, avec le même quadrillage que la fenêtre de l'image jointe : à gauche un bloc de deux colonnes et trois rangées de petits carreaux, au centre un grand carreau haut avec un petit carreau dessous, à droite un bloc de deux colonnes et trois rangées. Tous ses carreaux sont couverts de givre blanc, éclairés de l'intérieur par une lumière ambrée. On ne voit personne derrière.

Tout en haut, le toit pointu enneigé, puis le ciel : un aplat magenta pur #ff00ff, uni, sans dégradé, sans étoiles, sans damier. Aucun personnage.
```

## D. Les personnages et le premier plan (retours du 28 novembre 2026)

Depuis le passage à l'Amiga AGA (256 couleurs), le style peut être plus riche : on vise Monkey Island 2 et Day of the Tentacle.

### D1. Le porteur de sapin, planche de sprites

`porteur-gemini.png`, format 16:9. Faite le 28 novembre 2026 avec le générateur d'images de Canva, même prompt (`porteur-canva.png`, 2720 × 1530) : le fond est un violet-magenta uni (`#c52bff`), que le détourage reconnaît ; un trait de sol sous les pieds est à retirer. Il remplacera le porteur dessiné par code, comme base de travail : chaque pose sera détourée (`scripts/detourer.mjs`), réduite à environ 40 pixels de haut et reprise à la main.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs d'un pixel plus sombre, aucun lissage, aucun flou, aucun dégradé doux. Couleurs vives et saturées, façon Monkey Island 2 et Day of the Tentacle. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune signature, aucune grille, aucun cadre.

Format paysage 16:9. Une planche de sprites : le même personnage six fois, sur une seule rangée, à la même taille, les pieds sur la même ligne, bien espacés, sans se toucher. Tous de profil, tournés vers la gauche.

Le personnage : un homme adulte, mince, la trentaine, cheveux très bruns et raides dont on voit des mèches sous le bonnet, yeux marron. Bonnet de laine bordeaux, écharpe vert sapin, long manteau d'hiver bleu nuit, pantalon gris foncé, bottes brunes. Sur l'épaule, il porte un petit sapin de Noël coupé, vert foncé, couché presque à l'horizontale, la pointe vers l'arrière, le tronc vers l'avant, un peu de neige sur les branches. Il le tient d'une main.

Les six poses, de gauche à droite : 1 à 4, les quatre temps d'un pas de marche (jambes croisées, pied avant posé, jambes croisées, l'autre pied avant posé), le sapin qui balance un peu ; 5, debout, immobile ; 6, debout, la tête levée vers le ciel.

Le fond : un aplat magenta pur #ff00ff, uni, sans dégradé, sans ombre portée, sans sol, sans damier.
```

### D2. Le grand sapin du premier plan (facultatif)

`sapin-raccord-gemini.png`, format 9:16. Le jeu dessine déjà ce sapin par code, devant chaque raccord de la rue. Une image Gemini le rendrait plus riche.

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Couleurs vives et saturées, façon Monkey Island 2. Nuit de Noël. Aucun texte, aucune lettre, aucun logo, aucune signature.

Format portrait 9:16. Un grand sapin de Noël, seul, vu bien de face, qui remplit toute la hauteur de l'image. Branches en étages réguliers, chargées de neige sur le dessus de chaque étage. Quelques petites lumières de couleur (or, rouge, bleu ciel, rose) et une étoile dorée au sommet. Il est planté dans un gros bac de pierre grise et violette, carré, coiffé de neige, qui occupe le bas de l'image. Lumière de lune venant de la gauche : le côté droit est plus sombre.

Le fond : un aplat magenta pur #ff00ff, uni, sans dégradé, sans étoiles, sans sol, sans damier.
```

## E. La marche refaite avec Canva (28 novembre 2026)

Générées avec le connecteur Canva (générateur d'images), puis posées chacune seule sur une page Canva et exportées en PNG pour les avoir en grand. Rangées dans `assets/sources/` sous `marche-<nom>-canva.jpg`. La première maison sert de modèle : les autres la reçoivent en image jointe, avec la consigne « reprendre seulement son style, pas son sujet ».

Bloc de style commun : « Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Soir d'hiver, Noël, vieille ville d'Allemagne. Aucun texte, aucune lettre, aucun logo, aucune signature, aucun personnage. »

Puis, pour chaque maison : « Une seule maison, isolée, vue parfaitement de face, sans aucune perspective, façade toute droite. […] La maison est entière, du sommet du toit jusqu'au bas de la porte ; le bas de la façade est coupé net, à l'horizontale. Tout autour : un aplat magenta pur #ff00ff, uni, sans sol, sans ciel, sans damier. »

| Fichier | Sujet | Format |
| --- | --- | --- |
| `marche-maison-colombages-canva.jpg` | haute maison à colombages, torchis violet clair, couronne sur la porte (le modèle) | 3:4 |
| `marche-boulangerie-canva.jpg` | maison de pierre, boulangerie en vitrine verte, enseigne en bretzel | 3:4 |
| `marche-maison-ocre-canva.jpg` | maison étroite à colombages ocre, oriel, guirlande | 2:3 |
| `marche-maison-bleue-canva.jpg` | maison bleu ciel à pignon à redents, vitrine de jouets | 3:4 |
| `marche-fonderie-canva.jpg` | fonderie de cloches : vitrine en arc, cloche dorée, forge | 5:4 |
| `marche-pont-canva.jpg` | la cascade entre deux maisons, le sapin suspendu, le pont de pierre (magenta sous l'arche) | 5:4 |
| `marche-collines-canva.jpg` | collines enneigées, sapins, ruines du château sur l'éperon (plan lointain) | 2:1 |
| `marche-toits-canva.jpg` | toits enneigés de la vieille ville, clocher, cheminées (plan moyen) | 2:1 |
| `marche-sapin-canva.jpg` | grand sapin enneigé et décoré (premier plan) | 1:2 |

La fenêtre et la façade, refaites le même soir :

| Fichier | Sujet | Format |
| --- | --- | --- |
| `fenetre-vue-canva.jpg` | la vieille ville la nuit, vue d'une fenêtre haute, sans fenêtre : la cascade au centre et le sapin suspendu au-dessus, le pont de pierre en bas, les toits qui fument à gauche, le château sur son éperon en haut à droite, un ciel bleu nuit uni (images jointes : le pont et la maison modèle) | 5:4 |
| `facade-canva.jpg` | gros plan sur la façade d'une haute maison à colombages, de bord à bord ; sous le toit, la très grande fenêtre givrée au quadrillage de la fenêtre du jeu (deux colonnes de quatre carreaux, un grand carreau, deux colonnes de quatre) ; ciel magenta | 9:16 |

Le premier essai de façade montrait une maison étroite, sans grande fenêtre : il a fallu dire « gros plan », « d'un bord à l'autre » et décrire la grande fenêtre en premier.

À savoir : poser plusieurs images sur une même présentation Canva ne marche pas (Canva invente d'autres images, en photo). Une fois, Canva a ajouté une phrase dans une vitrine : refaire la page, en demandant de ne rien ajouter.

## F. La séquence de la bouteille (28 novembre 2026)

Générée avec le connecteur Canva, posée seule sur une page et exportée en PNG. Canva a rendu une page carrée, l'image étirée dedans : la conversion la reprend entière (`--entiere 1`), voir [bouteille.md](bouteille.md).

| Fichier | Sujet | Format |
| --- | --- | --- |
| `riviere-canva.jpg` | gros plan sur la Sarre la nuit, où flotte la bouteille | 5:4 |

Prompt : le bloc de style commun de la partie E (« nuit d'hiver » au lieu de « soir d'hiver »), puis : « Gros plan sur la surface d'une rivière, la nuit, vue d'un peu au-dessus, l'eau d'un bord à l'autre de l'image. L'eau est sombre, bleu nuit et violette, avec des rides qui brillent. Les lumières dorées des fenêtres et les guirlandes de Noël rouges, vertes et turquoise s'y reflètent en longues traînées verticales qui tremblent. Tout en haut de l'image, une bande étroite : le bord d'un quai de pierre couvert de neige épaisse. Au fond à gauche, un peu d'écume blanche, au pied d'une cascade. Quelques flocons. Rien ne flotte sur l'eau : ni bateau, ni bouteille, ni feuille. »

La lettre et ses dessins sont dessinés par le jeu, en vectoriel. Le reste est en images : partie G.

## G. La séquence de la bouteille en images (29 novembre 2026)

Mathieu préfère les images au vectoriel pour ce qui bouge : quatre planches, générées avec le connecteur Canva le 29 novembre 2026, sur fond magenta. Chaque image a été posée seule sur une page Canva ; l'image d'origine (800 pixels de large) a été tirée du PDF de cette page (`pdfimages -all`). Conversion et usage : [bouteille.md](bouteille.md).

Tous les prompts commencent par le bloc de style de D1 : « Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs d'un pixel plus sombre, aucun lissage, aucun flou, aucun dégradé doux. Couleurs vives et saturées, façon Monkey Island 2 et Day of the Tentacle. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune signature, aucune grille, aucun cadre. » Et finissent par : « Le fond : un aplat magenta pur #ff00ff, uni, sans dégradé, sans ombre portée, sans sol, sans damier. »

| Fichier | Sujet | Format |
| --- | --- | --- |
| `bouteille-canva.png` | la bouteille couchée, la lettre roulée dedans | 2:1 |
| `peter-poses-canva.png` | quatre nouvelles poses de Peter et le sapin seul (planche du porteur jointe en modèle) | 16:9 |
| `main-gantee-canva.png` | la main gantée en trois poses, en gros plan | 16:9 |
| `main-lettre-canva.png` | la main gauche qui tient le bord de la feuille, vue par Peter | carré |

### G1. La bouteille

« Format paysage 2:1. Une seule bouteille de verre vert foncé, couchée à l'horizontale, vue parfaitement de profil, le goulot vers la droite, fermée par un bouchon de liège. Elle remplit presque toute la largeur de l'image. À travers le verre, on voit une feuille de papier jaunie, roulée, nouée par un brin de laine rouge vif. Un reflet blanc bleuté de lune le long du haut du verre. La bouteille est entière, sans eau autour. »

### G2. Peter, nouvelles poses

Avec la planche du porteur (`porteur-canva.png`) jointe. Canva a rendu les cinq poses détourées, chacune à part : elles ont été remises sur une planche magenta, pieds alignés.

« Format paysage 16:9. Une planche de sprites : reprendre exactement le personnage de l'image jointe (même homme, mêmes habits, mêmes couleurs, même taille, même style), dans de nouvelles poses. Cinq cases sur une seule rangée, bien espacées, sans se toucher, les pieds sur la même ligne. Tous de profil, tournés vers la gauche. Le personnage : un homme adulte, mince, cheveux très bruns et raides sous un bonnet de laine bordeaux, écharpe vert sapin, long manteau d'hiver bleu nuit, pantalon gris foncé, bottes brunes, gants bruns. Les cinq cases, de gauche à droite : 1, debout, immobile, le petit sapin couché sur l'épaule, la tête baissée vers le sol devant lui ; 2, penché en avant, il pose le petit sapin debout sur le sol devant lui, la pointe en haut, en le tenant des deux mains par le tronc ; 3, debout, les mains vides, sans sapin, la tête baissée vers le sol devant lui ; 4, accroupi, un genou plié, une main tendue vers le bas devant lui, sans sapin ; 5, le petit sapin seul, debout, la pointe en haut, un peu de neige sur les branches, sans personnage. »

### G3. La main gantée

« Format paysage 16:9. Une planche de sprites en gros plan : la même main droite d'homme trois fois, sur une seule rangée, à la même taille, bien espacées, sans se toucher. La main porte un gant de cuir brun ; on voit le bas de la manche d'un long manteau bleu nuit. Vue de côté, le bras descend du haut de l'image : le poignet en haut, les doigts vers le bas. Les trois cases, de gauche à droite : 1, la main grande ouverte, les doigts écartés et tendus vers le bas ; 2, la main à moitié fermée, les doigts recourbés ; 3, la main fermée en poing serré, comme si elle tenait un manche. Rien dans les mains. »

Canva a pris un fond violet plus sombre (`#aa13a5`) : le détourage le reconnaît. La manche est d'un bleu plus vif que le manteau de Peter.

### G4. La main qui tient la lettre

La feuille est demandée en magenta, comme le fond : elle devient transparente, et la vraie feuille du jeu passe derrière la main, sous le pouce.

« Format carré. Gros plan, vue à la première personne, comme si l'on regardait ses propres mains. Une main gauche d'homme, gantée de cuir brun, monte du bas de l'image ; la manche d'un long manteau bleu nuit sort du bas à gauche. Elle tient le bord gauche d'une grande feuille : le pouce est posé sur le devant de la feuille, pointé vers le haut et vers la droite ; les autres doigts sont cachés derrière la feuille. La feuille est un aplat magenta pur #ff00ff, exactement comme le fond : elle occupe la moitié droite de l'image et son bord gauche est vertical. »

Canva a tracé le bord de la feuille en noir, du haut en bas : la conversion l'efface au-dessus et au-dessous de la main.

## H. La ville, la nuit : les façades de la vue (29 novembre 2026)

Pour l'étape 2 du premier niveau ([ville.md](ville.md)). Le jeu les projette en trapèzes, case par case : chaque image est une face de case, vue de face, d'un bord à l'autre. Converties avec la palette de la marche (`npm run couches -- assets/ville/couches.json`).

Bloc de style de la partie E, « nuit d'hiver » au lieu de « soir d'hiver » : « Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Nuit d'hiver, Noël, vieille ville d'Allemagne. Aucun texte, aucune lettre, aucun logo, aucune signature, aucun personnage. » La maison modèle (`marche-maison-colombages-canva.jpg`) est jointe, avec la consigne « reprendre seulement son style, pas son sujet ».

| Fichier | Sujet | Format | État |
| --- | --- | --- | --- |
| `ville-mur-ruelle-canva.png` | un pan de mur de ruelle | 2:3 | gardée, dans le jeu |
| `ville-porte-cour-canva.png` | le mur de la cour et sa porte de bois | 2:3 | gardée, dans le jeu |
| `ville-porte-condamnee-canva.png` | la grande maison, porte condamnée, volets clos | 9:16 | gardée, dans le jeu |
| `ville-garde-corps-canva.png` | le garde-corps du quai | 2:1 | gardée, dans le jeu |
| `ville-sol-canva.png` | les pavés sous la neige, vus de dessus | carré | gardée, dans le jeu |

Générées le 29 novembre 2026, posées chacune seule sur une page Canva et exportées en PNG (756 à 2380 pixels de large). Toutes réussies au premier essai ; Mathieu les a gardées après les avoir vues dans l'écran du jeu. Canva a rendu le garde-corps sur une page carrée, entouré de magenta : la conversion le recadre. Les murs des maisons ne vont pas jusqu'aux bords de l'image : le jeu les recadre au chargement (voir [ville.md](ville.md), « Sans fente »).

Aussi dans la vue, sans nouveau prompt : les maisons, la fonderie, les collines, les toits et le grand sapin de la marche, et la façade à la grande fenêtre (`facade-canva.jpg`), reconvertie avec la palette de la marche pour la grande maison.

### H1. Le mur de ruelle

« Un pan de mur d'une ruelle étroite, vu parfaitement de face, sans aucune perspective, qui remplit toute la largeur de l'image, d'un bord à l'autre : vieilles pierres grises et violettes, un peu de crépi tombé, une gouttière, une petite lucarne à barreaux, de la neige sur le haut du mur et en bas. Le haut du mur est coupé net à l'horizontale, aux trois quarts de la hauteur ; au-dessus, un aplat magenta pur #ff00ff, uni, sans ciel. Le bas de l'image est coupé net au pied du mur, sans sol. »

### H2. La porte de la cour

« Le mur d'une cour, vu parfaitement de face, sans aucune perspective, qui remplit toute la largeur de l'image, d'un bord à l'autre : un haut mur de pierre grise ; au milieu, une vieille porte de bois sombre à deux battants, cloutée, avec une grosse serrure de fer noir. De la neige sur le haut du mur et au pied de la porte. Le haut du mur est coupé net à l'horizontale, aux trois quarts de la hauteur ; au-dessus, un aplat magenta pur #ff00ff, uni, sans ciel. Le bas de l'image est coupé net au pied du mur, sans sol. »

### H3. La porte condamnée

Avec la façade de la grande maison (`facade-canva.jpg`) jointe, en plus de la maison modèle.

« La haute maison à colombages de l'image jointe, entière, du sommet du toit jusqu'au bas de la porte, vue parfaitement de face, sans aucune perspective, la façade remplit toute la largeur de l'image. La maison est fermée et sombre : aucune fenêtre éclairée, tous les volets de bois sont clos. La porte d'entrée est condamnée par de grosses planches clouées en croix. De la neige sur le toit et sur les rebords. Tout autour du toit : un aplat magenta pur #ff00ff, uni, sans ciel. Le bas de l'image est coupé net au pied de la porte, sans sol. »

### H4. Le garde-corps du quai

« Un garde-corps de fer forgé noir au bord d'un quai, vu parfaitement de face, sans aucune perspective, qui remplit toute la largeur de l'image, d'un bord à l'autre : une main courante couverte de neige, des barreaux droits avec une petite volute, posés sur un muret de pierre couvert de neige épaisse. Le muret occupe le bas de l'image. Tout le reste, et l'espace entre les barreaux : un aplat magenta pur #ff00ff, uni, sans eau, sans ciel. »

### H5. Le sol

« Des pavés anciens couverts de neige, vus exactement de dessus, d'un bord à l'autre de l'image, sans horizon, sans ciel, sans mur : neige tassée blanc bleuté, pavés gris et violets qui percent par endroits, quelques traces de pas. Lumière froide de la nuit, un peu de reflet doré. Un motif régulier qui peut se répéter. »

## I. La ville, la nuit : les objets (29 novembre 2026)

Pour l'étape 3 du premier niveau ([ville.md](ville.md)) : les icônes de l'inventaire (24 × 24) et le tas de neige vu dans la rue. Converties avec la palette de la marche (`npm run couches -- assets/ville/couches.json`).

Bloc de style de la partie H. Pas d'image jointe.

| Fichier | Sujet | Format | État |
| --- | --- | --- | --- |
| `ville-icones-canva.png` | la planche des cinq icônes | 2:1 | gardée, dans le jeu par Mathieu |
| `ville-tas-de-neige-gemini.jpg` | le tas de neige | 2:1 | fait avec Gemini par Mathieu (Canva en pause de quota) ; gardée, dans le jeu |
| `ville-icone-lettre-gemini.jpg` | l'icône de la lettre, refaite | 1:1 | faite avec Gemini par Mathieu ; remplace la lettre de la planche Canva ; gardée, dans le jeu |
| `ville-nid-gemini.jpg` | le nid des corbeaux, avec sa pièce puis vide | 2:1 | fait avec Gemini par Mathieu ; gardée, dans le jeu |

La planche a été posée seule sur une page Canva et exportée en PNG (1587 × 2245, la planche au milieu). Canva a peint le fond d'un magenta sombre (#8c138f) et a mis chaque icône dans un cadre bleu nuit : la conversion prend l'intérieur de chaque cadre (`zone`) et coupe ce magenta sombre (`fondSombre`). La lettre ressemble à une feuille dépliée, tachée d'eau.

### I1. Les icônes des objets

« Une planche de cinq icônes d'inventaire, alignées sur une seule rangée, bien séparées, chacune vue de face, centrée dans un carré de même taille, avec un contour sombre : 1. une lettre d'enfant pliée, papier de cahier à petits carreaux, un peu froissée et tachée d'eau ; 2. une boule de neige bien ronde, blanc bleuté ; 3. une vieille pièce de monnaie dorée qui brille ; 4. une grosse saucisse de Strasbourg, rose et brillante ; 5. une grande clé de fer ancienne, noire, à l'anneau rond. Le fond, autour et entre les icônes : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée. »

### I2. Le tas de neige

« Un tas de neige fraîche, poussé au bord d'une rue, vu de face, à hauteur d'homme, sans perspective : une butte arrondie, plus large que haute, blanc bleuté avec des ombres violettes, quelques reflets dorés d'un réverbère, une pelle de bois plantée dedans. Le tas est posé à plat, son bas est coupé net à l'horizontale, sans sol. Tout autour : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée. »

### I3. Le nid des corbeaux

Deux poses côte à côte, pour garder la même forme : avec la pièce, puis vide. Converti en deux lutins de 48 × 35 (la moitié gauche, la moitié droite). Gemini a posé chaque nid sur un rebord de pierre enneigé : il tient au-dessus de la porte, au bout de la rue haute.

« Deux fois le même nid de corbeaux, côte à côte, bien séparés, vus de face, à hauteur d'homme, sans perspective : un gros nid de brindilles noires et brunes, emmêlées, posé sur un rebord de pierre, avec de la neige sur le dessus. À gauche, au milieu du nid, une vieille pièce de monnaie dorée qui brille d'un petit éclat. À droite, exactement le même nid, vide, sans la pièce. Tout autour et entre les deux : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans damier. »

### I4. L'icône de la lettre, refaite

Sur la planche Canva, la lettre ressemblait à un plan déplié. Refaite seule, pour rappeler la lettre relue dans le jeu. Réduite à 21 × 23.

« Une seule icône d'inventaire, vue de face, centrée, avec un contour sombre d'un pixel : une lettre d'enfant pliée en deux, une feuille de cahier d'écolier blanc crème, à grands carreaux bleu pâle, avec une marge rouge à gauche. Sur la feuille, quelques lignes d'écriture d'enfant à l'encre bleue, en traits simples, illisibles. Un coin est corné. En bas à droite, une tache d'eau ronde où l'encre a coulé. La feuille est un peu froissée et humide. L'icône occupe presque toute l'image, sans cadre, sans case, sans ombre portée. Tout autour : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans damier. Format carré 1:1. »

## J. La ville, la nuit : les habitants (29 novembre 2026)

Pour l'étape 4 du premier niveau ([ville.md](ville.md)). Canva était en pause de quota : seule la marchande vient de Canva ; Mathieu a fait les autres avec Gemini.

| Fichier | Sujet | Format | État |
| --- | --- | --- | --- |
| `ville-marchande-canva.png` | la marchande, en gros plan | 2:1 (2880 × 1440, tiré du PDF de sa page Canva) | gardée, dans le jeu |
| `ville-fondeur-gemini.jpg` | le fondeur, en gros plan | 2:1 | gardée, dans le jeu |
| `ville-veilleur-gemini.jpg` | le veilleur, en gros plan | 2:1 | gardée, dans le jeu |
| `ville-habitants-gemini.jpg` | les trois en pied, sur magenta | 2:1 | gardée, dans le jeu |
| `ville-*-yeux-fermes-gemini.jpg` | les trois gros plans, yeux fermés (le clignement) | 2:1 | gardée, dans le jeu |

Les paupières faites par code (une couleur de peau, une ligne de cils) étaient ratées : Mathieu a fait refaire chaque gros plan les yeux fermés, à partir de l'image d'origine jointe. Gemini a gardé le cadrage au pixel près pour le fondeur et le veilleur ; la marchande bouge un peu sur les contours, mais pas autour des yeux. Le jeu ne prend que la zone des yeux.

Bloc de style des gros plans : « Pixel art 16 bits, comme le gros plan d'un personnage qui parle dans un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Nuit d'hiver, Noël, vieille ville d'Allemagne. Aucun texte, aucune lettre, aucun logo, aucune signature, aucune bulle. Image très large, deux fois plus large que haute. »

### J1. La marchande

« Au milieu, en gros plan, de la poitrine au sommet de la tête, une marchande d'une cinquantaine d'années, de face, qui regarde droit vers nous, les yeux grands ouverts et bien visibles, un sourire chaleureux, les joues rouges de froid. Bonnet de laine rouge, grosse écharpe à carreaux, gilet de laine, mitaines. Derrière elle, l'intérieur de son chalet de bois du marché de Noël : guirlandes d'ampoules dorées, une marmite de chocolat chaud qui fume, des saucisses sur un gril, des pains d'épices accrochés. Neige qui tombe devant le chalet. »

### J2. Le fondeur

« Au milieu, en gros plan, de la poitrine au sommet de la tête, un vieux fondeur de cloches d'environ soixante-quinze ans, de face, qui regarde droit vers nous, les yeux grands ouverts et bien visibles, sans lunettes, l'air grave et doux. Barbe blanche courte, sourcils broussailleux, visage marqué, un peu de suie sur la joue, tablier de cuir sur une chemise de laine. Derrière lui, l'atelier de la fonderie la nuit : une grande cloche de bronze suspendue, des moules d'argile, la lueur orange d'un four, des outils accrochés au mur de pierre. »

### J3. Le veilleur

« Au milieu, en gros plan, de la poitrine au sommet de la tête, le veilleur de nuit de la ville, un homme d'une soixantaine d'années, de face, qui regarde droit vers nous, les yeux grands ouverts et bien visibles, sans lunettes, l'air méfiant mais bienveillant. Moustache grise, grand chapeau noir à large bord couvert de neige, longue cape noire, une lanterne allumée tenue près de son visage, qui l'éclaire d'une lumière dorée, et le haut d'une hallebarde. Derrière lui, un vieux pont de pierre la nuit, une cascade qui tombe entre des maisons à colombages, des fenêtres éclairées, la neige qui tombe. »

### J4. Les trois en pied

« Trois personnages debout, en pied, de la tête aux chaussures, côte à côte, bien séparés, de face, à la même échelle, les pieds sur la même ligne : 1. une marchande d'une cinquantaine d'années, bonnet de laine rouge, lunettes rondes, grosse écharpe à carreaux, long manteau vert, mitaines ; 2. un vieux fondeur de cloches, barbe blanche courte, tablier de cuir sur une chemise de laine, pantalon sombre, grosses bottes ; 3. un veilleur de nuit, moustache grise, grand chapeau noir à large bord, longue cape noire, une lanterne allumée à la main, une hallebarde dans l'autre. Autour d'eux et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans sol, sans damier. »

### J5. Les yeux fermés

Le gros plan d'origine joint. « Reprends exactement l'image jointe, pixel pour pixel : même cadrage, même taille, même personnage, même décor, mêmes couleurs, même style pixel art 16 bits Amiga, gros pixels nets, tramage ordonné. Ne change qu'une seule chose : [le personnage] a les yeux fermés, comme pendant un clignement. Ses paupières sont baissées et détendues, de la couleur de sa peau, avec une fine ligne de cils sombre et courbe. [Ses sourcils… et sa tête] ne bougent pas, à la même place. Rien d'autre ne change dans l'image. Format paysage 2:1, identique à l'image jointe. »

## K. La ville, la nuit : les corbeaux, le chien, la boule de neige (29 novembre 2026)

Pour l'étape 5 du premier niveau ([ville.md](ville.md)). Faites avec Gemini par Mathieu. Découpées pose par pose (`zone`), une échelle commune par planche, palette de la marche (`npm run couches -- assets/ville/couches.json`).

| Fichier | Sujet | Poses | État |
| --- | --- | --- | --- |
| `ville-corbeau-gemini.jpg` | le corbeau | perché, plonge, remonte, s'envole | gardée, dans le jeu |
| `ville-chien-gemini.jpg` | le chien | dort, grogne, mord, calmé avec la saucisse | gardée, dans le jeu |
| `ville-boule-gemini.jpg` | la boule de neige | en vol, écrasée | gardée, dans le jeu |

Bloc de style : « Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun logo, aucune signature. » Fond : « un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans sol, sans damier. Format paysage 2:1. »

### K1. Le corbeau

« Une planche de quatre poses du même gros corbeau noir aux reflets bleus et violets, l'œil brillant, alignées sur une seule rangée, bien séparées, à la même échelle : 1. perché, debout, de face, les ailes repliées, la tête penchée, l'air rusé ; 2. il plonge droit vers nous, de face, les ailes grandes ouvertes, le bec ouvert, les pattes en avant ; 3. il remonte, vu de dos, les ailes levées très haut ; 4. il s'envole au loin, petit, de profil, les ailes en plein battement. »

### K2. Le chien

« Une planche de quatre poses du même gros chien de garde, un bâtard massif au poil brun sombre et fauve, un vieux collier de cuir, vu de face, à la même échelle, les pattes sur la même ligne, alignées sur une seule rangée, bien séparées : 1. il dort, couché en boule, les yeux fermés ; 2. il grogne, debout, la tête basse, les babines retroussées sur ses crocs, le poil hérissé ; 3. il mord, il bondit vers nous, la gueule grande ouverte ; 4. il est calmé, couché sur le ventre, la queue qui remue, une saucisse entre les pattes, l'air content. » Avec « aucun sang » dans le bloc de style.

### K3. La boule de neige

« Deux images côte à côte, bien séparées, à la même échelle : 1. une boule de neige ronde qui vole, blanc bleuté, avec trois petits traits de vitesse derrière elle ; 2. la même boule de neige qui s'écrase, en étoile de neige éclatée, avec des éclats tout autour. »

## L. La ville, la nuit : la pièce de l'enfant et le chat en peluche (29 novembre 2026)

Pour l'étape 6 du premier niveau ([ville.md](ville.md)). Faites avec Gemini par Mathieu. Canva avait réussi la pièce, mais en la posant sur une page, il l'a découpée en une trentaine de morceaux.

| Fichier | Sujet | Format | État |
| --- | --- | --- | --- |
| `ville-piece-gemini.jpg` | la pièce où l'enfant était retenu | 4:3 (2400 × 1792) | gardée, dans le jeu |
| `ville-chat-gemini.jpg` | Minou, les yeux ouverts, d'après `chat-peluche.jpg` | carré | gardée, dans le jeu (les yeux seulement : une ombre floue sous les pattes) |
| `ville-chat-yeux-fermes-gemini.jpg` | Minou, les yeux fermés (Gemini l'a fait de lui-même) | carré | gardée, dans le jeu |

### L1. La pièce

« Une petite chambre d'enfant sous les toits, la nuit, vue de face, restée comme en 1986, où un enfant a été enfermé : poussière, toiles d'araignée, papier peint à fleurs passé qui se décolle, plancher de bois. À gauche, une petite fenêtre avec de gros barreaux de fer noir ; derrière les barreaux, une cascade blanche et bleue tombe dans la nuit, entre des maisons à colombages, sous la neige. Au milieu de l'image, un vieux lit d'enfant en bois avec un édredon en patchwork et un oreiller ; le milieu du lit est vide et bien dégagé. Au mur, au-dessus du lit, des dessins d'enfant aux crayons de couleur punaisés : un chalet dans les sapins, une bouteille sur une rivière. Par terre, un petit camion de bois et une toupie. Lumière bleue de la lune par la fenêtre, une bougie presque éteinte sur une table de chevet, à droite du lit. Format paysage 4:3. » Avec « aucun personnage, aucun animal, aucune peluche » dans le bloc de style.

### L2. Minou

La photo `chat-peluche.jpg` jointe. « Le chat en peluche de la photo jointe, fidèle à la photo : pelage gris anthracite, plastron, museau et bout des pattes gris clair, grands yeux jaunes, queue dressée. Il est vieux et usé, aimé pendant des années : le poil un peu râpé, une couture recousue, une oreille un peu de travers. Il est assis, de face, et regarde droit vers nous. Il est seul, en entier, de la pointe des oreilles au bout de la queue. Tout autour : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans sol, sans damier. Format carré 1:1. »

## M. La chambre, le « hub » (2 décembre 2026)

Pour la chambre d'où partent les niveaux ([hub.md](hub.md), [PLAN_HUB.md](../PLAN_HUB.md)). Toutes ces images partagent la palette de la chambre (`npm run couches -- assets/hub/couches.json`, à écrire à l'étape 3), sauf le gros plan du poste.

**Les photos de Mathieu** (la résidence, le parc, la balançoire, le poste, la navette, le dinosaure) ne sont pas dans le dépôt. Avec Gemini, joindre celle que le prompt nomme, avec la consigne « reprendre la forme et les couleurs, pas la marque ».

| Fichier | Sujet | Format | État |
| --- | --- | --- | --- |
| `hub-chambre-canva.png` | la chambre, vitres en magenta, sans jouet | 4:3 | faite avec Canva le 2 décembre 2026, au second essai : fenêtre large et fermée (2400 × 1800, page exportée en PNG) ; à juger par Mathieu |
| `hub-parc-canva.png` | le parc sous la neige, de jour, ciel magenta | carré | fait avec Canva le 2 décembre 2026, au premier essai (2000 × 2000, page exportée en PNG) ; le ciel est un magenta un peu dégradé ; à juger par Mathieu |
| `hub-jouets-canva.png` | le poste, le dinosaure, la navette, sur magenta | 2:1 | faite avec Canva le 2 décembre 2026, au premier essai ; Canva l'a posée sur une page carrée (2400 × 2400) et le fond est un violet uni, pas le magenta pur : le découpage prend la teinte du coin ; à juger par Mathieu |
| `hub-chat-gemini.jpg`, `hub-chat-yeux-fermes-gemini.jpg` | le chat, tout neuf, yeux ouverts puis fermés | carré | à faire, avec Gemini et `chat-peluche.jpg` |
| `hub-balancoire-gemini.jpg` | les deux sièges de la balançoire, trois poses | 2:1 | à faire (étape 4) |
| `hub-traces-gemini.jpg` | le micro décroché, le dinosaure couché | 2:1 | à faire (étape 5) |
| `hub-poste-gemini.jpg` | le poste en gros plan, d'après la photo | 2:1 | à faire (étape 6) |
| `hub-poste-chambre-gemini.jpg` | le poste de la chambre, d'après la photo : micro accroché, micro décroché | 2:1 | à faire, après le gros plan (M8) |

Bloc de style : « Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun logo, aucune marque, aucune signature. »

### M1. La chambre

Avec « aucun personnage, aucun animal, aucune peluche, aucun jouet » dans le bloc de style.

« Une chambre d'enfant de 1986, le soir de Noël, vue de face, chaude, joyeuse, bien rangée. Au fond, au milieu du mur, une grande et large fenêtre à deux battants **fermés**, large d'un tiers de l'image, rideaux bien écartés ; ses vitres sont un aplat magenta pur #ff00ff, uni. Sous la fenêtre, un coffre à jouets en bois, bas, le dessus vide et bien dégagé. À gauche, un lit d'enfant en bois le long du mur de gauche, avec une couette bleue à étoiles et un oreiller ; le milieu du lit est vide et bien dégagé. À droite, un second lit d'enfant, pareil, le long du mur de droite, avec une couette rouge. Tout à droite, au premier plan, contre le mur de droite, une grande armoire en bois à deux portes, fermée. Au sol, un parquet et un grand tapis rond au milieu, vide et bien dégagé. Papier peint des années 80 à petits motifs, une lampe de chevet allumée près de chaque lit, lumière dorée et chaude ; au mur, une affiche de fusée et une affiche de dinosaure, sans lettres ; une guirlande de Noël autour de la fenêtre. Format paysage 4:3. »

À vérifier sur l'image : la fenêtre est bien au milieu ; les vitres sont d'un seul magenta ; le dessus du coffre, le milieu du lit de droite et le tapis sont vides ; l'armoire est à droite.

Le premier essai (`hub-chambre-canva-essai1.png`) demandait « une grande fenêtre à deux battants, rideaux ouverts » : Canva l'a dessinée ouverte vers l'intérieur et étroite. On ne voyait le parc que sur 32 pixels de large. Le second (`hub-chambre-canva.png`, même jour, à la demande de Mathieu) ajoute « large », « fermés », « avec une fine croisée de bois » et « rideaux verts bien écartés de chaque côté, qui ne cachent pas les vitres » : le parc se voit dans 70 × 72 pixels.

### M2. Le parc

Avec « aucun personnage » dans le bloc de style. Photos à joindre avec Gemini : le parc et la balançoire.

« Un petit parc de jeux sous la neige, vu d'une fenêtre du premier étage, de face, par un matin d'hiver clair. Au milieu, une grande balançoire en rondins de bois : deux pieds en A, une poutre ; **sans ses sièges ni ses chaînes**. Autour, des arbres nus aux branches fines, quelques buissons, une clôture basse en piquets de bois, un banc. Au fond, de longs immeubles bas à un étage, crépi blanc, toit d'ardoise sombre avec des lucarnes, soubassement de grès rouge, fenêtres sombres ; une maison rose parmi eux. Un lampadaire éteint. Neige épaisse au sol, sur la poutre de la balançoire, les branches et les toits. Le ciel est un aplat magenta pur #ff00ff, uni, sans aucune variation. Format carré 1:1. »

Le parc se dessine de jour, lampes éteintes : la nuit, l'aube et les lumières sont faites par le jeu (tables de correspondance, cycle de couleurs). Les sièges sont à part, pour qu'ils bougent (M5). La balançoire doit être au milieu de l'image, et grande. Le prompt envoyé à Canva disait « Au milieu de l'image, grande, une balançoire ».

### M3. Les trois objets

Photos à joindre avec Gemini : le poste, le dinosaure, la navette.

« Une planche de trois jouets des années 80, alignés sur une seule rangée, bien séparés, à la même échelle, vus de trois quarts : 1. un petit poste de radio pour enfant en plastique blanc, avec une poignée en haut, une façade bleue à grille de haut-parleur, un cadran, deux curseurs orange, et un micro bleu relié au poste par un fil noir en spirale ; 2. un grand dinosaure vert au long cou, debout sur ses quatre pattes, qui porte sur le dos une grosse capsule de métal argenté avec une bulle de verre au-dessus ; 3. une navette spatiale blanche aux ailes en delta, à la verrière sombre, avec des canons orange vif sur le dessus et le nez gris. Tout autour et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans sol, sans damier. Format paysage 2:1. »

Dans le jeu, le poste fait environ 26 pixels de large, le dinosaure 56, la navette 64 : les formes doivent rester simples et les couleurs franches. Canva a dessiné le poste couché ; pour le poste debout de la photo, ajouter « plus haut que large, debout » et joindre la photo.

### M4. Le chat, tout neuf

La photo `chat-peluche.jpg` jointe. Le prompt de L2, où « Il est vieux et usé, aimé pendant des années : le poil un peu râpé, une couture recousue, une oreille un peu de travers » devient : « Il est tout neuf : le poil propre et gonflé, les deux oreilles bien droites, les yeux brillants. » Même pose, même cadrage que L2 : assis, de face. Puis le même, les yeux fermés (J5).

### M5. Les sièges de la balançoire

« Trois images côte à côte, bien séparées, à la même échelle, du même siège de balançoire vu de face : une planche de bois sombre suspendue à deux chaînes de métal, un peu de neige dessus. 1. au repos, les chaînes droites ; 2. penché vers la gauche ; 3. penché vers la droite. » Fond magenta, format 2:1.

Reçue le 13 décembre 2026, au premier essai, par Antigravity ; convertie par vote (`npm run couches -- assets/hub/couches.json`), sur la palette de la marche en attendant celle de la chambre ; à juger par Mathieu. À cette taille, les chaînes penchées se coupent : le jeu pourra les tracer par code et ne garder que la planche.

### M6. Les traces

« Une planche de deux jouets des années 80, bien séparés, à la même échelle que la planche jointe : 1. le même petit poste de radio, son micro bleu décroché et posé devant lui, le fil en spirale détendu ; 2. le même dinosaure vert à la capsule argentée, couché sur le ventre, le cou posé au sol, les yeux fermés. » La planche M3 jointe. Fond magenta, format 2:1.

Reçue le 13 décembre 2026, par Antigravity ; convertie (`npm run couches -- assets/hub/couches.json`) à l'échelle du dinosaure de 56 pixels de large : le poste et son micro font 45 × 43, le dinosaure couché 63 × 35. Sur la palette de la marche en attendant celle de la chambre ; à juger par Mathieu. Le fil du micro est resté en spirale, comme sur la planche M3.

### M7. Le poste en gros plan

Depuis le 13 décembre 2026 (Mathieu), le poste suit la photo du vrai jouet : debout, le cadran en haut, la grille en bas. La photo se joint à la main : elle n'est pas dans le dépôt, qui est public, et elle porte une marque. Le poste couché des planches M3 et M6 est refait d'après elle (M8).

Avant le prompt, cette phrase : « L'image jointe sert de modèle pour la forme et les couleurs seulement. Ne recopie aucun logo, aucun nom, aucune lettre : la façade est nue. »

« En gros plan, de face, un petit poste de radio pour enfant des années 80, celui de la photo jointe : debout, plus haut que large, en plastique blanc crème un peu jauni, aux coins ronds ; la poignée fait partie de la coque, une ouverture allongée tout en haut ; sous la poignée, deux curseurs orange côte à côte, puis un petit cadran sombre, large et bas, à traits blancs ; en dessous, sur les deux tiers de la façade, une grande grille de haut-parleur bleue, carrée aux coins ronds, à lames horizontales ; un gros bouton rond sur le flanc droit. Il est posé sur un coffre de bois, un peu à gauche du milieu de l'image. Le cadran a une aiguille rouge. À droite, son micro bleu à tête noire, décroché, tenu près de nous, relié au poste par un fil noir en spirale. Derrière, flou de couleurs seulement par tramage : le bas d'une fenêtre, la nuit bleue, une guirlande de Noël. Lumière dorée d'une lampe. Format paysage 2:1. » Le cadran et l'aiguille seront animés par le jeu : ils doivent être nets et bien de face.

À vérifier : le poste est debout, plus haut que large ; le cadran est en haut, la grille en bas ; aucune lettre, aucun logo, nulle part ; le cadran est net et de face.

### M8. Le poste de la chambre, d'après la photo

Il remplace le poste couché de M3 et sa trace de M6. À joindre : la photo du poste (à la main) et `hub-poste-gemini.jpg` (M7), pour que les deux postes soient le même. La même phrase qu'en M7 avant le prompt.

« Une planche de deux images du même jouet, côte à côte, bien séparées, à la même échelle, vu de trois quarts : un petit poste de radio pour enfant des années 80, celui de la photo jointe : debout, plus haut que large, en plastique blanc crème un peu jauni, aux coins ronds ; la poignée fait partie de la coque, une ouverture allongée tout en haut ; sous la poignée, deux curseurs orange côte à côte, puis un petit cadran sombre, large et bas, à traits blancs ; en dessous, sur les deux tiers de la façade, une grande grille de haut-parleur bleue, carrée aux coins ronds, à lames horizontales ; un gros bouton rond sur le flanc droit. 1. Le micro bleu à tête noire est accroché sur le flanc droit du poste, son fil noir en spirale bien serré. 2. Le même poste, le micro décroché : il est posé à plat, loin devant le poste, à gauche, et le fil noir, détendu, presque droit, traverse l'image du poste au micro. » Fond magenta (partie N), format 2:1.

À vérifier : deux images ; le même poste dans les deux, et le même que M7 ; sur la seconde, le micro est loin du poste et le fil est tendu, pour que la différence se voie à 26 pixels de large ; aucune lettre, aucun logo.

## N. La route, niveau 2 (2 décembre 2026)

Pour la course du poste radio ([route.md](route.md), [PLAN_ROUTE.md](../PLAN_ROUTE.md)). Depuis le 6 décembre 2026, les images qui manquent se demandent **en planches** (partie P) : une image pour plusieurs sprites. Les quatre images reçues ici (N1a, N1b, N4, N6) restent bonnes.

**Tout se dessine de jour**, par temps clair, lampes et phares éteints : le jeu fait le soir, la nuit, l'aube et la météo (tables de teintes, cycle de couleurs, effets). Une seule palette pour tout le niveau (`npm run couches -- assets/route/couches.json`, à écrire à l'étape 7).

**L'ordre.** D'abord les trois images d'essai (N1, N4, N6) : elles disent si le style tient. Les regarder à la taille du jeu, puis corriger les prompts ici. Les autres ensuite, avec l'image réussie jointe en modèle.

| Ordre | Fichier | Sujet | Format | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- |
| N1a | `route-voiture-elise-gemini.jpg` | la voiture de Peter, d'après la Lotus Elise, de dos, trois poses | 2:1 | environ 64 × 36 | reçue le 2 décembre 2026, au premier essai ; à juger par Mathieu |
| N1b | `route-voiture-emira-gemini.jpg` | la même, d'après la Lotus Emira | 2:1 | environ 66 × 38 | reçue le 2 décembre 2026, au premier essai ; à juger par Mathieu |
| N2 | `route-voitures-dos-gemini.jpg` | cinq voitures, une par époque, de dos | 21:9 | environ 56 × 36 | remplacée par P2 (planche) |
| N3 | `route-voitures-face-gemini.jpg` | les mêmes, de face | 21:9 | environ 56 × 36 | remplacée par P2 (planche) |
| N4 | `route-bord-gemini.jpg` | le bord de la route, six objets | 2:1 | de 16 à 96 de haut | reçue le 2 décembre 2026, au premier essai ; à juger par Mathieu |
| N5 | `route-bord-epoques-gemini.jpg` | panneaux, lampadaires et abris de deux époques | 2:1 | de 24 à 64 de haut | remplacée par P3 (planche) |
| N6 | `route-montagne-gemini.jpg` | la montagne au loin | 21:9 | 640 × 80 | reçue le 2 décembre 2026, au premier essai ; à juger par Mathieu |
| N7 | `route-collines-gemini.jpg` | les collines et un village au loin | 21:9 | 640 × 80 | remplacée par P5 (planche) |
| N8 | `route-vallee-gemini.jpg` | la vallée de la Sarre et Saarburg au loin | 21:9 | 640 × 80 | remplacée par P5 (planche) |
| N9 | `route-voiture-noire-gemini.jpg` | la voiture noire, de dos, deux poses | 2:1 | environ 60 × 38 | remplacée par P2 (planche) |
| N10 | `route-portique-gemini.jpg` | le portique du point de contrôle | 2:1 | 200 × 70 | remplacée par P4 (planche) |

Bloc de style : « Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Plein jour d'hiver, lumière claire, neige. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune plaque lisible, aucune signature. »

Fond des planches : « Tout autour et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée, sans sol, sans damier. »

### N1. La voiture de Peter, deux versions

Voulu par Mathieu le 2 décembre 2026 : une version d'après la Lotus Elise, une d'après la Lotus Emira. Le nom ne sert qu'à Gemini, pour la forme ; il n'apparaît ni sur l'image ni dans le jeu (voir « Les droits », [route.md](route.md)). Fichiers : `route-voiture-elise-gemini.jpg` et `route-voiture-emira-gemini.jpg`.

**N1a, d'après l'Elise.** « Une planche de trois poses de la même petite voiture de sport des années 2000, d'après la Lotus Elise : très basse, courte, légère, deux places, des ailes arrière rondes, quatre petits feux arrière ronds, deux par côté, une lunette arrière minuscule, un petit aileron. Jaune vif. Sans aucun logo, sans écusson, sans nom, sans plaque lisible. Vue exactement de dos, d'un peu au-dessus, comme dans un jeu de course : on voit l'arrière, le toit et les deux roues arrière. Un peu de neige sur le toit. Les trois poses sont alignées sur une seule rangée, bien séparées, à la même taille, les roues sur la même ligne : 1. elle roule tout droit ; 2. elle tourne à gauche, la caisse penchée, on voit un peu son flanc gauche ; 3. elle tourne à droite, la caisse penchée, on voit un peu son flanc droit. Feux éteints. » Fond magenta, format 2:1.

**N1b, d'après l'Emira.** L'image N1a jointe : « même angle de vue, même taille, mêmes trois poses ». Le même prompt, où la description devient : « la même petite voiture de sport d'aujourd'hui, d'après la Lotus Emira : basse et large, des hanches arrière musclées, de fins feux arrière en forme de C, un diffuseur noir, deux sorties d'échappement. Bleu vif. »

À vérifier : de dos, pas de trois quarts ; les trois poses à la même taille ; aucun logo, aucune plaque lisible ; les deux voitures à la même échelle. Les couleurs sont un choix de Claude : Mathieu les change s'il veut.

### Le premier essai (2 décembre 2026)

Les quatre images sont sorties de Gemini du premier coup. Essai à la taille du jeu, de jour et de nuit : `node scripts/essai-route.mjs` écrit [route-essai.png](route-essai.png).

- **Le style tient** : gros pixels nets, magenta uni, aucun texte. Les prompts se gardent tels quels.
- **Les voitures** se lisent bien à 64 pixels de large, de jour comme de nuit. Les trois poses sont à la même taille.
- **Les poses de virage tournent trop** : on voit tout le flanc et une roue avant. Bien pour un grand dérapage, trop pour un virage doux. À redemander, l'image jointe : « presque de dos, la voiture tourne à peine, on ne voit qu'un mince bord de son flanc ». On aurait alors cinq poses par voiture.
- **L'Elise est tout en dégradés jaunes**, l'Emira en aplats bleus : deux mains différentes. Pour les accorder, joindre l'Emira à la demande de l'Elise.
- **Le bord de la route** : les six objets sont sur la même ligne, rien n'est écrit sur le panneau. Le grand sapin tient à 110 pixels de haut comme à 20.
- **La montagne** se lit à 80 pixels de haut. Ses deux bords ne se raccordent pas tout à fait : le jeu les fondra, ou la posera en miroir.

### Les poses de virage, second essai (2 décembre 2026)

Demandées « presque de dos, la voiture tourne à peine, aucune roue avant », la planche de la voiture jointe. Reçues : `route-voiture-elise-virage-gemini.jpg`, `route-voiture-emira-virage-gemini.jpg`.

Gemini n'a pas suivi : les deux voitures tournent encore franchement, on voit le flanc et la roue avant. Elles tournent un peu moins que celles de la première planche, surtout l'Emira. Le style et la taille sont bien repris.

Ce qu'on en fait, proposé : trois crans par côté. Tout droit pour un virage doux ; ces poses-ci pour un virage franc ; celles de la première planche pour le dérapage. Si un cran doux manque à l'œil, le code peut pencher la pose droite d'un ou deux pixels, plutôt que de redemander une image.

### N1c à N1e. Une voiture de Peter par époque

Voulu par Mathieu le 2 décembre 2026 : la voiture de Peter change à chaque point de contrôle, et c'est chaque fois une Lotus de l'époque. Deux sont faites (l'Emira, l'Elise) ; trois restent à faire. Chacune avec la planche de l'Emira jointe : « même style pixel art en aplats, même angle de vue, même taille, mêmes trois poses ».

| Année | Voiture | Fichier | État |
| --- | --- | --- | --- |
| 2026 | d'après l'Emira, bleue | `route-voiture-emira-gemini.jpg` | reçue |
| 2016 | d'après l'Evora, orange | `route-voiture-evora-gemini.jpg` | à faire (N1c) |
| 2006 | d'après l'Exige, verte | `route-voiture-exige-gemini.jpg` | à faire (N1d) |
| 1996 | d'après l'Elise, jaune | `route-voiture-elise-gemini.jpg` | reçue |
| 1986 | d'après l'Esprit Turbo, rouge (choisi par Mathieu) | `route-voiture-esprit-gemini.jpg` | à faire (N1e) |

Le prompt est celui de N1a, où la description devient :

- **N1c** : « la même voiture de sport des années 2010, d'après la Lotus Evora : un coupé bas et large, un toit qui descend en douceur, deux feux arrière ronds de chaque côté, un petit becquet, une sortie d'échappement au milieu. Orange vif. »
- **N1d** : « la même petite voiture de sport des années 2000, d'après la Lotus Exige : très basse et courte, un toit fermé avec une prise d'air dessus, un grand aileron arrière, quatre petits feux ronds, un diffuseur noir. Vert anglais, vif. »
- **N1e** : « la même voiture de sport des années 80, d'après la Lotus Esprit Turbo : une forme en coin, toute en lignes droites et en arêtes, très basse et très large, une lunette arrière à persiennes noires, de larges feux arrière rectangulaires, un pare-chocs noir. Rouge vif. »

Les couleurs sont un choix de Claude, pour que chaque époque se reconnaisse d'un coup d'œil. Les autres voitures de la route (N2, N3) restent sans marque.

### N2. Cinq voitures, de dos

L'image N1 jointe : « même style, même angle de vue, même taille ».

« Une planche de cinq voitures différentes, vues exactement de dos, d'un peu au-dessus, alignées sur une seule rangée, bien séparées, à la même échelle, les roues sur la même ligne, de la plus récente à la plus ancienne : 1. une voiture d'aujourd'hui, arrondie et haute, grise ; 2. une berline des années 2010, bleue ; 3. un monospace des années 2000, vert ; 4. une petite voiture des années 90, blanche, aux angles doux ; 5. une voiture carrée des années 80, beige, aux lignes droites, avec de petits feux rectangulaires. Feux éteints, un peu de neige sur les toits. » Fond magenta, format 21:9.

### N3. Les mêmes, de face

Les images N1 et N2 jointes. Le prompt de N2, où « vues exactement de dos » devient « vues exactement de face, on voit la calandre, le pare-brise et les deux phares », et « Feux éteints » devient « Phares éteints ».

### N4. Le bord de la route

« Une planche de six objets du bord d'une route de montagne en hiver, alignés sur une seule rangée, bien séparés, à la même échelle, vus de face, posés sur la même ligne de sol : 1. un grand sapin chargé de neige ; 2. un petit sapin chargé de neige ; 3. un piquet de bord de route rouge et blanc, qui dépasse de la neige ; 4. une congère, un gros tas de neige arrondi ; 5. un panneau de virage, un triangle rouge et blanc sur son poteau, sans aucun signe dedans ; 6. un chalet de bois au toit couvert de neige, volets fermés. » Fond magenta, format 2:1.

À vérifier : les six sur la même ligne de sol ; rien d'écrit sur le panneau.

### N5. Le bord de la route, deux époques

L'image N4 jointe. « Une planche de six objets du bord d'une route, alignés sur une seule rangée, bien séparés, à la même échelle, vus de face, sur la même ligne de sol. Trois d'aujourd'hui : 1. un lampadaire moderne, fin, à lampe plate ; 2. un abri de bus en verre et en métal ; 3. un panneau rond bleu sur un poteau gris, sans aucun signe. Trois des années 80 : 4. un vieux lampadaire de béton à lampe ronde ; 5. un abri de bus en béton et en tôle ondulée ; 6. une borne kilométrique de pierre blanche à tête rouge, sans chiffre. Neige sur chacun. » Fond magenta, format 2:1.

### N6. La montagne au loin

« Un très large panorama de montagnes moyennes en hiver, vu de loin, de face : des sommets arrondis couverts de neige, des forêts de sapins sombres sur les pentes, quelques clairières blanches. Le bas de l'image est une forêt de sapins continue, d'un bord à l'autre. Aucune route, aucune maison. Le bord gauche et le bord droit de l'image se raccordent, pour que le panorama se répète sans couture. Le ciel est un aplat magenta pur #ff00ff, uni, sans aucune variation. Format très large 21:9. »

À vérifier : le ciel d'un seul magenta ; les deux bords qui se raccordent (sinon, le jeu les fondra) ; la lecture à 80 pixels de haut.

### N7. Les collines et le village

L'image N6 jointe. « Un très large panorama de collines douces en hiver, vu de loin : des prés blancs, des haies, des bosquets nus, et au milieu un petit village aux toits couverts de neige autour d'un clocher. Le bas de l'image est une ligne de haies et de buissons enneigés, d'un bord à l'autre. Les deux bords se raccordent. Fenêtres sombres. » Ciel magenta, format 21:9.

### N8. La vallée et Saarburg

Les images N6 et `marche-chateau-gemini.jpg` jointes. « Un très large panorama d'une vallée en hiver, vu de loin : une rivière sombre entre des coteaux de vignes sous la neige, et au milieu une vieille petite ville d'Allemagne aux toits serrés, dominée par les ruines d'un château sur un éperon rocheux. Fenêtres sombres. » Ciel magenta, format 21:9. Elle ne se répète pas : c'est la fin du voyage.

### N9. La voiture noire

L'image N1 jointe : même angle, même taille. « Une planche de deux poses de la même grosse berline noire des années 80, longue et carrée, vitres sombres, vue exactement de dos, d'un peu au-dessus : 1. feux éteints ; 2. les deux feux arrière allumés, rouge vif. Elle est sombre et inquiétante, sans être effrayante. » Fond magenta, format 2:1.

### N10. Le portique

« Un portique de bois qui enjambe une route de montagne en hiver, vu de face : deux gros poteaux de rondins, une poutre en travers, une guirlande d'ampoules éteintes, de la neige sur la poutre, une cloche de bronze suspendue au milieu. Rien d'écrit. » Fond magenta, format 2:1. La cloche sonne quand on passe : c'est le bruit du voyage dans le temps.

### Convertir une image d'essai

En attendant `assets/route/couches.json` (étape 7 du plan), une image seule se convertit pour l'œil :

```sh
npm run images -- assets/sources/route-montagne-gemini.jpg essais/route/montagne --largeur 640 --hauteur 80 --total 120
```

## O. Le relief des façades de la ville (5 décembre 2026)

Pour la lumière de la nuit ([ville.md](ville.md), « La lumière de la nuit »). Aujourd'hui, le jeu devine le relief d'une image d'après sa clarté : le clair avance, le sombre recule. Il se trompe sur ce qui est sombre et en avant (le tuyau de descente, le cadre de la lucarne), qui part en creux. Une carte de relief dessinée lui dit la vraie hauteur de chaque point.

Premier essai sur le mur de ruelle : c'est la face la plus grande sous la lanterne de Peter, et la plus facile à juger.

**Avec Gemini, pas Canva** : il faut joindre l'image du mur, et Canva ne part pas d'une image.

| Fichier | Image à joindre | Format | État |
| --- | --- | --- | --- |
| `ville-mur-ruelle-relief-gemini.jpg` | `ville-mur-ruelle-canva.png` | 2:3, 756 × 1134 | reçue, dans le jeu |
| `marche-maison-colombages-relief-gemini.jpg` | `marche-maison-colombages-canva.jpg` | portrait, 1800 × 2571 | reçue, dans le jeu |
| `marche-maison-ocre-relief-gemini.jpg` | `marche-maison-ocre-canva.jpg` | 2:3, 1600 × 2400 | reçue, dans le jeu |
| `marche-maison-bleue-relief-gemini.jpg` | `marche-maison-bleue-canva.jpg` | portrait, 1800 × 2329 | reçue, dans le jeu |
| `marche-boulangerie-relief-gemini.jpg` | `marche-boulangerie-canva.jpg` | portrait, 1800 × 2329 | reçue, dans le jeu |
| `marche-fonderie-relief-gemini.jpg` | `marche-fonderie-canva.jpg` | 4:3 paysage, 2400 × 1800 | reçue, dans le jeu |
| `facade-relief-gemini.jpg` | `facade-canva.jpg` | 9:16, 1080 × 1920 | reçue, dans le jeu |
| `ville-porte-condamnee-relief-gemini.jpg` | `ville-porte-condamnee-canva.png` | 9:16, 1080 × 1920 | reçue, dans le jeu |
| `ville-porte-cour-relief-gemini.jpg` | `ville-porte-cour-canva.png` | 2:3, 756 × 1134 | reçue, dans le jeu |
| `ville-garde-corps-relief-gemini.jpg` | `ville-garde-corps-canva.png` | carré, 1264 × 1264 | reçue, dans le jeu |
| `ville-sol-relief-gemini.jpg` | `ville-sol-canva.png` | carré, 2380 × 2380 | reçue, dans le jeu |

Le magenta sert de repère : la conversion cale la carte de relief sur le mur par le contour du magenta, puis la réduit comme le mur (96 de large). Si Gemini décale un peu l'image, ce n'est pas grave ; s'il ajoute ou enlève des pierres, la redemander.

Reçue le 5 décembre 2026, au premier essai : un JPEG de 687 × 1024, aux proportions exactes du mur. Les bords de ses pierres, du tuyau et de la lucarne tombent sur ceux du mur, sans décalage. Gemini a cerné chaque forme d'un trait noir (un petit creux autour du tuyau) et a bien suivi les hauteurs demandées. Réglage dans `assets/ville/couches.json` (`"relief"`), carte réduite dans `assets/ville/relief/mur-ruelle.png`.

### O1. Le relief du mur de ruelle

Joindre `ville-mur-ruelle-canva.png`, puis :

```text
Voici une image de mur en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, la même taille (756 × 1134 pixels), le même cadrage : chaque pierre, le tuyau, la lucarne, la gouttière et la neige restent exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les joints entre les pierres : gris foncé (environ 25 %), des creux étroits.
- Les pierres : gris moyen (environ 55 %), un peu bombées, plus claires au centre, aux bords arrondis.
- Les plaques beiges d'enduit : un peu plus foncées que les pierres (environ 45 %), plates.
- Le tuyau de descente : le plus en avant. Rond : presque blanc au milieu (environ 90 %), plus sombre vers ses deux bords. Ses colliers, encore un peu plus clairs.
- La gouttière de bois en haut et ses supports : clairs (environ 75 %).
- La lucarne : le fond, derrière les barreaux, presque noir (environ 10 %) ; les barreaux, gris clair (environ 65 %) ; le cadre de bois et le petit toit, clairs (environ 75 %) ; l'appui, encore un peu plus clair (environ 80 %).
- La neige : des bourrelets ronds et clairs (de 70 à 90 %), plus clairs sur le dessus.

Format portrait 2:3, en PNG.
```


### Les autres faces (O2 à O11)

Le mur de ruelle a marché au premier essai : la même méthode pour les dix autres faces de la ville. Un prompt par face, avec les hauteurs propres à son dessin. Une règle s'ajoute, tirée du premier essai : pas de trait noir autour des formes (il creuse un petit fossé autour du tuyau).

- **Une conversation Gemini par image** : sinon Gemini mélange les dessins.
- **Commencer par les maisons** (O2 à O6) : ce sont les faces les plus vues, dans toutes les rues.
- **Vérifier en recevant** : le magenta reste uni et au même endroit ; rien n'est ajouté, enlevé ou déplacé ; pas de couleur, pas d'ombre. Sinon, redemander dans une nouvelle conversation.
- **Le sol** (O11) n'a pas de magenta : il se répète comme un carrelage, et sa carte de relief doit garder ses bords.

Ce que le code doit encore faire, quand les images arriveront :

- les faces de la ville (O7 à O10) : faites, toutes les quatre (réglage `"relief"` dans `assets/ville/couches.json`) ;
- les maisons et la fonderie (O2 à O6) : faites, toutes les cinq (réglage `"relief"` dans `assets/marche/couches.json`, sur la maison et sa version « miroir ») ;
- le sol (O11) : fait. Le rendu du sol lit sa carte, avec le relief plus doux du sol (`RELIEF_DU_SOL`).

La maison à colombages (O2) est arrivée le 5 décembre 2026, au premier essai : un JPEG de 718 × 1024, aux proportions de la maison (0,2 % d'écart), sans trait noir. Les poutres, les fenêtres, la porte et la neige tombent sur celles de la maison. Seule différence : des vitres en petits carreaux là où la maison a de grands carreaux, sans effet à la taille du jeu.

La maison ocre (O3) est arrivée le même jour, elle aussi au premier essai : 687 × 1024, aux proportions de la maison (0,2 % d'écart). L'oriel, la guirlande, les fenêtres et la porte tombent juste. Dans le jeu, l'enduit perd les taches sombres que la clarté y mettait.

La maison bleue (O4) aussi, au premier essai : 791 × 1024, aux proportions exactes de la maison. Les marches du pignon, les volets, la vitrine de jouets et la porte tombent juste. Dans le jeu, le crépi se lisse et les bandeaux de pierre deviennent réguliers. Elle n'a pas de version miroir.

La boulangerie (O5), au premier essai : 791 × 1024, aux proportions de la maison (0,3 % d'écart). Les pierres, la lucarne, la devanture et l'enseigne tombent juste. Gemini a gardé un fin trait noir autour des formes, malgré la règle : réduit à la taille du jeu, il ne fait qu'un léger creux, gardé tel quel.

La fonderie (O6), au premier essai : 1024 × 765, aux proportions de la maison (0,4 % d'écart), fumée comprise. L'arche, la forge, les deux cloches et la porte tombent juste. Dans le jeu, la neige du toit devient une couche lisse au lieu d'être tachée. Elle n'a pas de version miroir. Les cinq faces des rues ont toutes leur relief.

Le sol (O11), au premier essai : 1024 × 1024, carré comme le sol. Les pavés, les tas de neige et les empreintes tombent juste. Les joints sont cernés de noir : ce sont des creux, c'est juste. Dans le jeu, les tas de neige prennent un peu de modelé, sans couture entre les carreaux du sol.

La grande maison (O7), au premier essai : 572 × 1024, aux proportions exactes de la façade. La verrière, les douze fenêtres et la porte tombent juste. Dans le jeu, l'enduit violet se lisse et les poutres deviennent régulières.

La porte condamnée (O8), la porte de la cour (O9) et le garde-corps (O10), au premier essai, le même jour. Ce sont des captures d'écran : la carte de la porte condamnée avait deux lignes vertes tout en bas, qui faussaient son cadre (6 % d'écart, la croix tombait trop haut). Depuis, `npm run couches` laisse de côté trois pixels sur chaque bord de la carte avant de chercher son cadre. Ensuite, tout tombe juste : les planches en croix avancent devant la porte, la porte de la cour s'enfonce sous son arc, les barreaux du garde-corps restent nets.

**Les maisons des rues (les plus vues)**

### O2. La maison à colombages

Joindre `marche-maison-colombages-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/marche-maison-colombages-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1800 × 2571 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les poutres de bois (les colombages) : un peu en avant de l'enduit (environ 65 %), aux arêtes nettes.
- L'enduit entre les poutres : plat (environ 50 %).
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- La lucarne ronde du pignon : vitre en retrait (environ 30 %), cadre (environ 60 %).
- La porte : en retrait (environ 35 %), ses planches séparées par des rainures (environ 25 %) ; la couronne de Noël, ronde et en avant (environ 70 %).
- La cheminée de briques : en avant (environ 70 %), ses joints (environ 55 %).
- La neige du toit : un bourrelet rond et épais, le plus en avant (de 80 à 95 %), plus clair au milieu.

Portrait, aux proportions de l'image jointe, en PNG.
```

### O3. La maison ocre

Joindre `marche-maison-ocre-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/marche-maison-ocre-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1600 × 2400 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les poutres de bois (les colombages) : un peu en avant de l'enduit (environ 65 %), aux arêtes nettes.
- L'enduit entre les poutres : plat (environ 50 %).
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- L'oriel (la fenêtre en saillie au milieu de la façade, avec son petit toit enneigé) : le plus en avant de la façade (environ 85 %), arrondi sur ses côtés.
- La guirlande et ses nœuds rouges : en avant (environ 75 %), ronde.
- La porte rouge : en retrait (environ 35 %) ; l'arc de bois autour (environ 60 %).
- La neige du toit : un bourrelet rond et épais, le plus en avant (de 80 à 95 %), plus clair au milieu.

Portrait 2:3, en PNG.
```

### O4. La maison bleue à pignon à redents

Joindre `marche-maison-bleue-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/marche-maison-bleue-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1800 × 2329 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Le crépi bleu : plat (environ 50 %).
- Les pierres d'angle et les bandeaux de pierre entre les étages : un peu en avant (environ 60 %).
- Les volets verts ouverts : en avant (environ 65 %), leurs lames marquées de fines rainures.
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- La vitrine de jouets en bas à gauche : la vitre en retrait (environ 30 %) ; l'auvent rayé au-dessus, en avant (environ 75 %).
- La porte verte : en retrait (environ 35 %) ; la couronne de Noël, ronde et en avant (environ 70 %) ; le petit auvent enneigé au-dessus (environ 80 %).
- La neige sur chaque marche du pignon : des bourrelets ronds, en avant (de 80 à 90 %).

Portrait, aux proportions de l'image jointe, en PNG.
```

### O5. La boulangerie

Joindre `marche-boulangerie-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/marche-boulangerie-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1800 × 2329 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les pierres grises des murs : un peu bombées (environ 55 %) ; leurs joints, en creux (environ 25 %) ; les pierres d'angle, un peu plus en avant (environ 60 %).
- Le toit : une épaisse couche de neige, ronde, le plus en avant (de 85 à 95 %).
- La lucarne du toit : son cadre et ses volets (environ 70 %), sa vitre en retrait (environ 30 %).
- Les volets verts de l'étage : en avant (environ 65 %).
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- La devanture verte en bas : les boiseries (environ 60 %), la vitrine en retrait (environ 30 %), les deux lampes au-dessus de la vitrine en avant (environ 75 %).
- La porte verte : en retrait (environ 35 %).
- L'enseigne suspendue (le bretzel) et sa potence de fer : en avant du mur (environ 80 %), ronde.
- La cheminée de pierre : en avant (environ 70 %).

Portrait, aux proportions de l'image jointe, en PNG.
```

### O6. La fonderie de cloches

Joindre `marche-fonderie-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/marche-fonderie-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (2400 × 1800 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les pierres sombres des murs : un peu bombées (environ 55 %) ; leurs joints, en creux (environ 25 %).
- Les poutres de bois : en avant (environ 65 %).
- La grande arche en bas à gauche : l'arc de pierre en avant (environ 70 %) ; dessous, la forge, très enfoncée (de 10 à 15 %) ; la grosse cloche dorée dans la forge, ronde et bombée (environ 45 % au centre, plus sombre vers ses bords).
- La cloche suspendue à droite et sa potence de fer : en avant du mur (environ 80 %), ronde.
- La porte de bois en arc : en retrait (environ 35 %) ; l'arc de pierre autour (environ 65 %).
- Les volets de bois : en avant (environ 65 %).
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- La lucarne du toit : son cadre (environ 70 %), sa vitre en retrait (environ 30 %).
- La cheminée de briques : en avant (environ 70 %), ses joints (environ 55 %).
- La fumée : grise, plate (environ 50 %).
- La neige du toit : un bourrelet rond et épais, le plus en avant (de 80 à 95 %), plus clair au milieu.

Paysage 4:3, en PNG.
```

**Les autres faces de la ville**

### O7. La grande maison, la façade à la grande fenêtre

Joindre `facade-canva.jpg`, puis coller le prompt. Ranger le résultat sous `assets/sources/facade-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1080 × 1920 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les poutres de bois (les colombages) : un peu en avant de l'enduit (environ 65 %), aux arêtes nettes.
- L'enduit entre les poutres : plat (environ 50 %).
- Les fenêtres : les vitres en retrait (environ 30 %) ; les cadres (environ 60 %) ; les appuis et la neige posée dessus, en avant (de 75 à 85 %).
- La grande verrière du pignon : les vitres en retrait (environ 30 %), les montants de bois (environ 55 %).
- La porte : en retrait (environ 35 %) ; l'arc de bois autour (environ 60 %) ; la couronne de Noël, ronde et en avant (environ 70 %).
- La neige du toit : un bourrelet rond et épais, le plus en avant (de 80 à 95 %), plus clair au milieu.

Portrait 9:16, en PNG.
```

### O8. La maison à la porte condamnée

Joindre `ville-porte-condamnee-canva.png`, puis coller le prompt. Ranger le résultat sous `assets/sources/ville-porte-condamnee-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1080 × 1920 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les poutres de bois (les colombages) : un peu en avant de l'enduit (environ 65 %), aux arêtes nettes.
- L'enduit entre les poutres : plat (environ 50 %).
- Les volets fermés : en avant de l'enduit (environ 60 %), leurs planches séparées par des rainures (environ 50 %).
- La neige sur les appuis des fenêtres : en avant (de 75 à 85 %).
- La porte en arc : en retrait (environ 35 %) ; les deux planches clouées en croix par-dessus, nettement en avant (environ 75 %) ; la neige sur l'arc (environ 80 %).
- La cheminée de briques : en avant (environ 70 %), ses joints (environ 55 %).
- La neige du toit : un bourrelet rond et épais, le plus en avant (de 80 à 95 %), plus clair au milieu.

Portrait 9:16, en PNG.
```

### O9. Le mur de la cour et sa porte

Joindre `ville-porte-cour-canva.png`, puis coller le prompt. Ranger le résultat sous `assets/sources/ville-porte-cour-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (756 × 1134 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les pierres grises du mur : un peu bombées (environ 55 %), plus claires au centre ; leurs joints, en creux étroits (environ 25 %).
- L'arc de pierre autour de la porte : en avant (environ 70 %), bombé.
- La porte de bois : en retrait (environ 35 %) ; ses planches séparées par des rainures (environ 25 %).
- Les ferrures et les clous : de petits reliefs sur le bois (environ 50 %).
- Le heurtoir au milieu : rond, en avant (environ 60 %), son anneau plus clair (environ 70 %).
- La neige en haut du mur, sur l'arc et au pied de la porte : des bourrelets ronds et clairs (de 70 à 90 %).

Portrait 2:3, en PNG.
```

### O10. Le garde-corps du quai

Joindre `ville-garde-corps-canva.png`, puis coller le prompt. Ranger le résultat sous `assets/sources/ville-garde-corps-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (1264 × 1264 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- La main courante en haut et sa neige : ronde, le plus en avant (de 80 à 90 %).
- Les barreaux de fer : ronds, clairs au milieu (environ 75 %), plus sombres vers leurs deux bords.
- Les ornements de fer en haut des barreaux (les volutes) : ronds, en avant (environ 80 %).
- La neige sur le muret : des bourrelets ronds (de 70 à 90 %).
- Le muret de pierre en bas : les pierres un peu bombées (environ 55 %), leurs joints en creux (environ 25 %).
- Entre les barreaux, le magenta reste magenta.

Carré, en PNG.
```

**Le sol**

### O11. Le sol, les pavés sous la neige

Joindre `ville-sol-canva.png`, puis coller le prompt. Ranger le résultat sous `assets/sources/ville-sol-relief-gemini.png` (garder l'extension que donne Gemini : `.png` ou `.jpg`).

```text
Voici une image en pixel art. Fais-en la carte de relief (une « height map »), en niveaux de gris.

Règles strictes :
- Exactement le même dessin, les mêmes proportions (2380 × 2380 pixels), le même cadrage : chaque élément reste exactement à la même place. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- L'image n'a pas de fond : elle est remplie jusqu'aux bords. Garde-la telle quelle, bords compris : elle se répète comme un carrelage.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Aucun contour noir autour des formes : le bord d'une forme passe directement de sa hauteur à celle de ce qui l'entoure.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les pavés : bombés, gris moyen au centre (environ 55 %), aux bords arrondis.
- Les joints entre les pavés : en creux (environ 20 %).
- Les petites lueurs jaunes entre les pavés : en creux, comme les joints (environ 20 %).
- La neige : des tas ronds et doux, le plus haut (de 75 à 95 %), plus clairs au milieu.
- Les empreintes de pas dans la neige : en creux dans la neige (environ 50 %).

Carré, en PNG.
```

## P. La route en planches (6 décembre 2026)

Demandé par Mathieu le 6 décembre 2026 : **une seule image pour plusieurs sprites**, et une seule pour leurs cartes de relief. Cinq planches en couleur et cinq planches de relief remplacent la quarantaine d'images de la partie N. Le design : [route.md](route.md) (refait d'après Magnetic Fields).

**Comment le jeu les lit.** `scripts/planches.mjs` trouve chaque image d'une planche toute seule : une tache d'un seul tenant sur le magenta. Il les range par rangées, de haut en bas, puis de gauche à droite. Le nom de chaque image vient de sa place (`assets/route/couches.json`). Il faut donc que Gemini respecte **le nombre de rangées et d'images par rangée**. La carte de relief d'une planche est une **planche jumelle** : même disposition ; chaque carte se cale sur son image par son propre contour.

**Les règles de toutes les planches** (à coller dans chaque prompt de couleur) :

```text
C'est une planche de sprites pour un jeu vidéo. Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée, aucun sol, aucun décor derrière. Dans chaque rangée, tout est posé sur la même ligne de sol, à la même échelle.
```

Avec le bloc de style et le fond magenta de la partie N.

| Ordre | Fichier | Sujet | Disposition | Image à joindre | État |
| --- | --- | --- | --- | --- | --- |
| P1 | `route-planche-peter-gemini.jpg` | les trois voitures de Peter qui manquent, trois poses chacune | 3 rangées de 3 | `route-voiture-emira-gemini.jpg` | à demander |
| P2 | `route-planche-circulation-gemini.jpg` | les voitures des cinq époques, de dos et de face ; la voiture noire, le chasse-neige | 5, 5, puis 2 | `route-voiture-emira-gemini.jpg` | à demander |
| P3 | `route-planche-bord-gemini.jpg` | douze objets du bord de la route, des deux époques | 3 rangées de 4 | `route-bord-gemini.jpg` | à demander |
| P4 | `route-planche-grandes-gemini.jpg` | le portique, l'entrée du tunnel, le passage à niveau, le train | 2, 2, puis 1 | `route-bord-gemini.jpg` | à demander |
| P5 | `route-planche-lointains-gemini.jpg` | trois panoramas lointains, l'un sous l'autre | 3 rangées de 1 | `route-montagne-gemini.jpg` | à demander |
| R0 | `route-planche-existantes-relief-gemini.jpg` | le relief des seize images déjà reçues | 3, 2, 3, 2, 6 | `assets/route/planches/existantes.png` (assemblée par le code ; ses images sont dans le jeu depuis le 6 décembre 2026) | à demander |
| R1 à R4 | `route-planche-peter-relief-gemini.jpg`, `-circulation-`, `-bord-`, `-grandes-` | le relief de P1 à P4 | la même que leur planche | la planche reçue | après P1 à P4 |

Les lointains (P5) n'ont pas de relief : ils sont trop loin pour la lumière.

**L'ordre.** R0 tout de suite (ses images sont déjà là), et P1 à P5 dans n'importe quel ordre, une conversation Gemini par planche. Puis les reliefs de P1 à P4, chacun avec sa planche jointe.

**Vérifier en recevant** : le nombre de rangées et d'images par rangée ; aucune image collée à une autre ; un magenta uni. Le jeu le vérifie aussi : `npm run couches -- assets/route/couches.json` dit combien de rangées et d'images il a trouvées, s'il en attend d'autres.

### P1. Les voitures de Peter qui manquent

Joindre `route-voiture-emira-gemini.jpg`, puis :

```text
Même style pixel art en aplats que l'image jointe, même angle de vue (exactement de dos, d'un peu au-dessus), même taille de voiture, mêmes trois poses.

[les règles de toutes les planches]

Trois rangées de trois voitures. Dans chaque rangée, la même voiture en trois poses, de gauche à droite : 1. elle roule tout droit, vue exactement de dos ; 2. elle tourne à gauche : son nez part vers la gauche de l'image, on voit un peu son flanc gauche et sa roue avant gauche, la caisse penchée ; 3. elle tourne à droite : son nez part vers la droite de l'image, on voit un peu son flanc droit et sa roue avant droite, la caisse penchée.
- Rangée 1 : une voiture de sport des années 2010, d'après la Lotus Evora : un coupé bas et large, un toit qui descend en douceur, deux feux arrière ronds de chaque côté, un petit becquet, une sortie d'échappement au milieu. Orange vif.
- Rangée 2 : une petite voiture de sport des années 2000, d'après la Lotus Exige : très basse et courte, un toit fermé avec une prise d'air dessus, un grand aileron arrière, quatre petits feux ronds, un diffuseur noir. Vert anglais, vif.
- Rangée 3 : une voiture de sport des années 80, d'après la Lotus Esprit Turbo : une forme en coin, toute en lignes droites et en arêtes, très basse et très large, une lunette arrière à persiennes noires, de larges feux arrière rectangulaires, un pare-chocs noir. Rouge vif.

Un peu de neige sur chaque toit. Feux arrière éteints, mais d'un rouge bien net. Sans aucun logo, sans écusson, sans nom, sans plaque lisible.

Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou. Couleurs vives et saturées. Plein jour d'hiver. Aucun texte, aucune lettre, aucun chiffre. Tout autour et entre elles : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

Reçue le 6 décembre 2026, avec son relief (R1), au premier essai. Gemini a mis en 2 la voiture qui tourne à droite (on voit son flanc droit) et en 3 celle qui tourne à gauche, comme pour les deux premières voitures : une voiture qui tourne montre le flanc du côté où elle tourne. Les noms de `couches.json` suivent l'image (tout droit, droite, gauche).

### P2. La circulation, la voiture noire, le chasse-neige

Joindre `route-voiture-emira-gemini.jpg`, puis :

```text
Même style pixel art en aplats que l'image jointe, même angle de vue (d'un peu au-dessus), même échelle. Ce ne sont pas des voitures de sport : des voitures de tous les jours.

[les règles de toutes les planches]

Trois rangées.
- Rangée 1, cinq voitures vues exactement de dos, de la plus récente à la plus ancienne : 1. une voiture d'aujourd'hui, arrondie et haute, grise ; 2. une berline des années 2010, bleue ; 3. un monospace des années 2000, vert ; 4. une petite voiture des années 90, blanche, aux angles doux ; 5. une voiture carrée des années 80, beige, aux lignes droites, avec de petits feux rectangulaires.
- Rangée 2, les cinq mêmes voitures, dans le même ordre, vues exactement de face : on voit la calandre, le pare-brise et les deux phares.
- Rangée 3, deux véhicules vus exactement de dos : 1. une grosse berline noire des années 80, longue et carrée, vitres sombres, sombre et inquiétante sans être effrayante ; 2. un chasse-neige orange, un camion haut avec une lame devant (on la devine des deux côtés), un gyrophare éteint sur le toit, des bandes rouges et blanches à l'arrière.

Un peu de neige sur les toits. Feux arrière éteints mais d'un rouge bien net ; phares éteints, d'un blanc jaune bien net. Sans aucun logo, sans nom, sans plaque lisible.

Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou. Couleurs vives et saturées. Plein jour d'hiver. Aucun texte, aucune lettre, aucun chiffre. Tout autour et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

### P3. Le bord de la route

Joindre `route-bord-gemini.jpg`, puis :

```text
Même style pixel art que l'image jointe, même échelle, vus de face.

[les règles de toutes les planches]

Trois rangées de quatre objets.
- Rangée 1, la montagne : 1. un tronc de sapin abattu, couché en travers, long, avec de la neige dessus et des branches cassées ; 2. un bouleau nu, blanc, sans feuilles ; 3. un gros rocher couvert de neige ; 4. un poteau électrique en bois avec ses isolateurs, sans fils.
- Rangée 2, aujourd'hui : 1. un lampadaire moderne, fin, à lampe plate ; 2. un abri de bus en verre et en métal ; 3. un panneau rond bleu sur un poteau gris, sans aucun signe ; 4. un tronçon de glissière de sécurité en métal, sur ses deux poteaux.
- Rangée 3, les années 80 : 1. un vieux lampadaire de béton à lampe ronde ; 2. un abri de bus en béton et en tôle ondulée ; 3. une borne kilométrique de pierre blanche à tête rouge, sans chiffre ; 4. une petite maison de village, crépi clair, toit couvert de neige, deux fenêtres aux vitres d'un bleu nuit uni, volets ouverts.

Neige sur chacun. Les lampes éteintes, d'un verre jaune pâle uni. Rien d'écrit nulle part.

Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou. Couleurs vives et saturées. Plein jour d'hiver. Aucun texte, aucune lettre, aucun chiffre. Tout autour et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 4:3.
```

### P4. Les grandes pièces

Joindre `route-bord-gemini.jpg`, puis :

```text
Même style pixel art que l'image jointe, vus exactement de face, sauf le train, vu exactement de côté.

[les règles de toutes les planches]

Trois rangées.
- Rangée 1 : 1. un portique de bois qui enjambe une route : deux gros poteaux de rondins, une poutre en travers, une guirlande d'ampoules éteintes, de la neige sur la poutre, une cloche de bronze suspendue au milieu ; 2. l'entrée d'un tunnel creusé dans la montagne : une arche de pierres taillées, l'intérieur tout noir, de la neige au-dessus et des sapins sur les côtés.
- Rangée 2 : 1. le poteau d'un passage à niveau : une croix rouge et blanche en X, deux feux ronds rouges éteints, une petite cloche, sur un poteau ; 2. la barrière du passage à niveau, seule : une longue lisse horizontale, rayée de rouge et de blanc.
- Rangée 3 : un petit train vu exactement de profil, roulant vers la gauche : une locomotive diesel rouge, attachée à un wagon de marchandises brun, de la neige sur les toits.

Rien d'écrit nulle part.

Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou. Couleurs vives et saturées. Plein jour d'hiver. Aucun texte, aucune lettre, aucun chiffre. Tout autour et entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

### P5. Les lointains

Joindre `route-montagne-gemini.jpg` (et `marche-chateau-gemini.jpg` pour la vallée), puis :

```text
Même style pixel art que l'image jointe. Trois très larges panoramas d'hiver, vus de loin, de face, posés l'un sous l'autre, séparés par de larges bandes de magenta. Chacun va d'un bord à l'autre de l'image ; son bas est une ligne continue (des haies, des arbres ou des buissons enneigés) ; le bord gauche et le bord droit de chacun se raccordent, pour qu'il se répète sans couture.
1. En haut : des collines douces, des prés blancs, des haies, des bosquets nus, et au milieu un petit village aux toits couverts de neige autour d'un clocher. Fenêtres sombres.
2. Au milieu : un haut plateau désert sous le vent, une grande étendue blanche, quelques arbres tordus, une ligne de poteaux qui s'en va, des nuages de neige soufflée au ras du sol.
3. En bas : une vallée, une rivière sombre entre des coteaux de vignes sous la neige, et au milieu une vieille petite ville d'Allemagne aux toits serrés, dominée par les ruines d'un château sur un éperon rocheux. Fenêtres sombres.

Pixel art 16 bits, comme un jeu de course Amiga 1200 de 1993. Gros pixels carrés bien nets, aucun lissage, aucun flou. Couleurs vives et saturées. Plein jour d'hiver. Aucun texte. Le ciel de chaque panorama et les bandes entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 2:1.
```

### R0 à R4. Les planches de relief

Pour R0, joindre `assets/route/planches/existantes.png` (assemblée par `npm run planches -- assets/route/planches.json existantes`), dans une nouvelle conversation. Pour R1 à R4, plus simple (choisi le 6 décembre 2026) : dès que la planche en couleur est bonne, coller ce prompt dans la même conversation, sans rien joindre. Dix images en six conversations. Si Gemini change la disposition, refaire dans une nouvelle conversation, la planche jointe.

```text
Prends cette planche d'images en pixel art sur fond magenta (celle qui est jointe, ou celle que tu viens de faire) et fais-en la carte de relief (une « height map »), en niveaux de gris, image par image.

Règles strictes :
- Exactement la même planche : le même nombre d'images, aux mêmes places, à la même taille, avec exactement le même contour. Ne rien ajouter, ne rien enlever, ne rien déplacer.
- Le fond magenta reste un magenta pur #ff00ff, uni, exactement aux mêmes endroits.
- Tout le reste en niveaux de gris : blanc = ce qui avance le plus vers nous, noir = le plus enfoncé. Aucune couleur, aucun éclairage, aucune ombre, aucun reflet, aucune texture : seulement la hauteur de chaque point.
- Pas de trait noir autour des formes.
- Les formes rondes ont des dégradés doux, du centre vers les bords.

Les hauteurs :
- Les voitures : la carrosserie bombée, gris clair (environ 70 %), plus claire au milieu du coffre et du toit ; les vitres un peu en retrait (environ 45 %) ; les feux et la calandre au ras de la carrosserie (environ 60 %) ; les pneus, sombres dans les passages de roue (environ 30 %), plus clairs sur leur bande (environ 50 %) ; les pare-chocs et les ailerons, les plus en avant (environ 85 %).
- Les sapins et les arbres : chaque touffe de branches bombée, plus claire au centre ; la neige sur les branches, claire (de 75 à 90 %) ; le tronc, rond.
- Les panneaux, les bornes, les poteaux : le poteau rond ; la plaque du panneau plate (environ 60 %), son bord un peu plus clair.
- Les maisons et les chalets : le mur plat (environ 50 %) ; les fenêtres en retrait (environ 20 %) ; les volets, les poutres et le toit en avant (de 65 à 80 %).
- Les tas de neige et la neige partout : des bourrelets ronds et clairs (de 70 à 90 %).
- L'intérieur du tunnel : noir (0 %) ; l'arche de pierre : chaque pierre un peu bombée (environ 60 %), les joints en creux.

Même format que la planche jointe, en PNG.
```

Une conversation par planche en couleur, et son relief à la suite. Si Gemini change le nombre d'images ou en colle deux, redemander dans une nouvelle conversation.

## Q. Les virages de Peter, en cinq poses (6 décembre 2026, refait le 7)

Demandé par Mathieu le 6 décembre 2026, après l'essai sur téléphone : la voiture tournait trop d'un coup, il manquait des étapes. Une pose par cran du volant, `peter-AAAA-virage-0` à `-4` ; le virage à gauche est le miroir, fait par le code. Pas de relief : la voiture de Peter n'en prend plus.

### Ce qui n'allait pas (7 décembre 2026)

La planche de 2026, regardée à la taille du jeu, à côté d'une planche d'un vieux jeu de course :

- **Des pas inégaux.** Les poses 1 et 2 sont identiques (une pose perdue), la 3 saute d'un coup, la 4 et la 5 se ressemblent. Gemini ne sait pas compter des degrés.
- **Les cinq voitures ne sont pas à la même échelle ni vues de la même hauteur.** La jaune est plus haute, la rouge plus plate et plus large, la verte vue de plus haut. D'une étape à l'autre, la voiture change de taille.
- **Trop de détails fins.** Faux pixel art à 300 pixels de large : réduit à 66, le dessin se brouille. Dans le vieux jeu, la voiture est dessinée à sa vraie taille, avec un contour sombre et peu de couleurs.
- **Vue trop basse.** On voit à peine le toit. D'un peu plus haut, on lit mieux le virage.
- **Une ombre sous la voiture.** Mêlée au magenta, elle laisse un liseré violet sous les roues. Le jeu dessine déjà l'ombre.

### La solution : un guide des angles fait par le code

`node scripts/guide-virages.mjs` dessine `assets/route/guides/guide-virages.png` : une maquette de voiture en blocs gris, tournée de 0, 8, 16, 24 et 32 degrés, vue d'un peu au-dessus, les roues sur la même ligne. Ce n'est aucune voiture : Gemini « habille » chaque bloc. Les angles, la taille et la hauteur de vue deviennent les mêmes pour les cinq époques.

Il remplace la planche du vieux jeu comme guide : plus rien d'un jeu d'origine n'est joint.

### Étape 1 : les cinq voitures de dos, ensemble

Une seule planche d'abord, pour que les cinq voitures aient la même échelle. Fichier : `route-voitures-de-dos-gemini.jpg`. Joindre le guide, puis :

```text
L'image jointe n'est qu'un guide : n'en reprends que la taille, la hauteur de vue et la place de la première maquette grise (tout droit, de dos). N'en copie ni la forme ni les couleurs.

Une planche de sprites pour un jeu de course. Une seule rangée de cinq voitures de sport différentes, toutes vues exactement de dos, d'un peu au-dessus (on voit bien le toit), à la même échelle que la maquette, les roues arrière posées sur la même ligne. De larges bandes de magenta les séparent.
1. Une voiture de sport d'aujourd'hui, d'après la Lotus Emira : basse et large, des hanches arrière musclées, de fins feux arrière en forme de C, un diffuseur noir. Bleu vif.
2. Une voiture de sport des années 2010, d'après la Lotus Evora : un coupé bas et large, un toit qui descend en douceur, deux feux ronds de chaque côté, un petit becquet. Orange vif.
3. Une petite voiture de sport des années 2000, d'après la Lotus Exige : très basse et courte, une prise d'air sur le toit, un grand aileron, quatre petits feux ronds. Vert anglais, vif.
4. Une petite voiture de sport des années 90, d'après la Lotus Elise : très basse, courte, des ailes arrière rondes, quatre petits feux ronds, une lunette minuscule. Jaune vif.
5. Une voiture de sport des années 80, d'après la Lotus Esprit Turbo : une forme en coin, toute en arêtes, très basse et très large, une lunette à persiennes noires, de larges feux rectangulaires. Rouge vif.
Les cinq ont la même largeur à un ou deux pixels près, la même hauteur de toit à peu près.

Un peu de neige sur le toit. Feux arrière éteints, d'un rouge bien net. Sans aucun logo, sans écusson, sans nom, sans plaque lisible. Aucune ombre sous les voitures : le magenta touche directement les pneus.

Vrai pixel art 16 bits, comme un sprite de jeu de course Amiga de 1993 : chaque voiture dessinée sur environ 64 pixels de large, puis agrandie, chaque pixel un carré bien visible. Un contour sombre d'un pixel. Peu de couleurs, des aplats, pas de dégradé fin, aucun lissage. Couleurs vives. Plein jour d'hiver. Aucun texte. Fond : un aplat magenta pur #ff00ff, uni. Format 21:9.
```

À vérifier : les cinq à la même taille, vues de la même hauteur, rien qui se touche. Si une voiture rate, la redemander seule avec la planche jointe, « même taille, même vue que les autres ».

**Reçue le 7 décembre 2026, au premier essai.** Les cinq roues sur la même ligne, pas d'ombre, un vrai pixel art à contour sombre. Les largeurs vont de 521 à 605 pixels : la verte et la jaune un peu plus étroites, comme les vraies (les plus petites voitures). Chaque voiture découpée, à joindre à l'étape 2 : `assets/route/guides/voiture-AAAA.png`.

### Étape 2 : les virages, une planche par voiture

Une conversation Gemini par voiture. Joindre **deux images** : la voiture découpée de la planche de l'étape 1 (`assets/route/guides/voiture-AAAA.png`), puis le guide (`assets/route/guides/guide-virages.png`).

| Année | Fichier | Voiture (case de l'étape 1) |
| --- | --- | --- |
| 2026 | `route-virage-2026-gemini.jpg` | 1, bleue |
| 2016 | `route-virage-2016-gemini.jpg` | 2, orange |
| 2006 | `route-virage-2006-gemini.jpg` | 3, verte |
| 1996 | `route-virage-1996-gemini.jpg` | 4, jaune |
| 1986 | `route-virage-1986-gemini.jpg` | 5, rouge |

```text
J'ai joint deux images. La première est la voiture à dessiner. La seconde est un guide fait de maquettes grises : elle donne seulement la place, la taille et l'angle de chaque pose. N'en copie ni la forme ni les couleurs.

Une planche de sprites pour un jeu de course. Une seule rangée de cinq images de la voiture de la première image : chacune prend exactement la place, la taille et l'angle de la maquette grise qui lui correspond. Même style, même couleur, même hauteur de vue que la voiture jointe. Les roues arrière toutes sur la même ligne. De larges bandes de magenta les séparent.

La voiture pivote sur elle-même, son nez part vers la droite de l'image, à pas réguliers, comme la maquette :
1. exactement de dos : on ne voit aucun flanc ;
2. on voit une fine bande de son flanc droit et le bord de la roue arrière droite ;
3. le flanc droit se voit un peu plus, la roue avant droite apparaît à peine ;
4. le flanc droit se voit bien, les deux roues droites aussi ;
5. le flanc droit se voit largement : c'est un virage serré.
Chaque pose est différente de la précédente, d'un pas égal. Aucune n'est identique à une autre.

Un peu de neige sur le toit. Feux arrière éteints, d'un rouge bien net. Sans aucun logo, sans écusson, sans nom, sans plaque lisible. Aucune ombre sous la voiture : le magenta touche directement les pneus.

Vrai pixel art 16 bits, comme un sprite de jeu de course Amiga de 1993 : la voiture dessinée sur environ 64 pixels de large, puis agrandie, chaque pixel un carré bien visible. Un contour sombre d'un pixel. Peu de couleurs, des aplats, aucun lissage. Couleurs vives. Plein jour d'hiver. Aucun texte. Fond : un aplat magenta pur #ff00ff, uni. Format 21:9.
```

À vérifier en recevant : cinq poses toutes différentes, à pas égaux ; la même taille ; le nez toujours vers la droite ; pas d'ombre.

**Reçues le 7 décembre 2026 : les cinq planches**, au premier essai, avec le guide. Les cinq voitures ont la même taille et la même vue ; à la taille du jeu, elles se lisent bien. Dans le jeu : `peter-AAAA-virage-0` à `-4`, pour les cinq époques. Les poses 1 et 2 se ressemblaient encore pour la bleue, l'orange et la rouge : redemandées le même jour, elles sont maintenant bien distinctes. L'orange rapetisse un peu en tournant (de 48 à 43 pixels de haut).

### Étape 3 : une seule planche et deux crans doux (9 décembre 2026)

Essai de Mathieu avec un nouveau modèle de Gemini : les cinq voitures et leurs virages sur **une seule planche**, cinq rangées de cinq poses (`route-virages-planche-gemini.jpg`). Bien meilleure : même échelle partout, la neige sur tous les toits, un vrai pixel art qui se réduit sans se brouiller. Elle remplace les cinq planches de l'étape 2.

Deux corrections demandées dans la même conversation : « chaque voiture garde exactement sa forme dans les cinq poses » (l'orange et la verte prenaient l'arrière de la rouge en tournant) et « aucun texte ». Les angles, eux, vont toujours trop loin (environ cinquante-cinq degrés au bout) : Gemini ne sait pas compter des degrés.

Le premier pas étant trop grand, deux crans doux ont été demandés à part, avec la première colonne (de dos) et la deuxième (la limite) jointes : « un tiers du chemin entre la première image et la seconde, pas plus ». Ce qui marche : donner un départ et une limite à ne pas atteindre, plutôt qu'un angle. Ce qui rate : demander « un peu plus tourné » à partir d'une image, Gemini la recopie ; partir de la limite et demander « un peu moins tourné » réussit.

Reçus : `route-virages-doux-gemini.jpg` et `route-virages-doux-2-gemini.jpg`. Dans le jeu, sept poses par voiture : `peter-AAAA-virage-0` (de dos), `-1` et `-2` (les crans doux), `-3` à `-6` (les poses 2 à 5 de la planche). Mesurés par la largeur divisée par la hauteur, les pas ne sont pas égaux (1,45, 1,56, 1,81, 1,90, 2,10, 2,22, 2,40) : les seuils du volant (`VIRAGE.etapes`, `src/route/rendu.ts`) s'y plient. Les deux dernières poses ne viennent qu'avec la glissade : le dérapage. Les feux arrière de chaque pose ont été relevés à l'œil sur une grille (`FEUX_DE_PETER`, `src/route/images.ts`) : les traînées des feux en partent.

## R. L'interface de la ville, façon Ishar (12 décembre 2026)

Mathieu a joint une capture d'Ishar (le panneau de droite : un cadre de bronze en nœuds entrelacés, une rose des vents, des boutons en pierre taillée en pointes de diamant). On reprend la **sensation** : un cadre sculpté, lourd et précieux, des boutons qui ont du relief. Rien d'Ishar n'est copié : ni son nom, ni ses motifs, ni ses lettres.

Le sujet change pour coller à la ville : le bronze devient du **bois sculpté de maison à colombages**, doré par la lumière des fenêtres ; la pierre grise des boutons devient de la **glace bleue taillée**, avec du givre. Le cadre est chaud, les boutons sont froids : la chaleur entoure le joueur.

Ce que l'enfant reçoit ici : l'écran est un cadre de bois chaud autour de la nuit froide, comme une fenêtre d'où l'on regarde dehors bien à l'abri. Rien de menaçant : pas de crâne, pas de griffe, pas de pointe. Du houx, des étoiles, des branches de sapin.

**Les couleurs.** Celles de la palette de la marche (`assets/marche/marche.palette.json`), que la ville partage. Écrites en codes dans le prompt, Nano Banana 3 les respecte ; la conversion ramène de toute façon chaque pixel à la palette.

- le bois, du plus sombre au plus clair : `#3f1000`, `#7d2300`, `#934000`, `#c05416`, `#e39b27` ;
- l'or des arêtes et des reflets : `#ffbe11`, `#ffcc44` ;
- le fond des cases, la nuit : `#0c0818`, `#221a3c`, `#090c39` ;
- la glace des boutons, du creux à l'éclat : `#2e2486`, `#305ba1`, `#678dee`, `#9db0e3`, `#eeeeff` ;
- le rouge du houx et de la vie : `#cd2304`, `#dd2233`.

**Bloc de style** (déjà dans chaque prompt) : « Pixel art 16 bits, comme l'interface d'un jeu de rôle Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné, ombrage en trois ou quatre paliers. Lumière qui vient d'en haut à gauche : arêtes claires en haut à gauche, ombres en bas à droite. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune signature. »

Les lettres de la boussole (N, E, S, O) et le texte du journal restent écrits par le code, avec la police du jeu : Gemini invente des lettres, et le jeu doit pouvoir les changer.

**La mise en page** ne bouge pas (`src/ville/interface.ts`) : la vue 224 × 152 en (8, 8), la colonne de droite 72 × 152 en (240, 8), les huit cases de 24 × 24 en bas, le journal dessous. Les images viennent habiller ces rectangles.

| Ordre | Fichier | Sujet | Format | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- |
| R1 | `ville-interface-cadre-gemini.jpg` | le cadre entier, trous en magenta | 5:4 | 320 × 256 | reçue le 12 décembre 2026, dans le jeu |
| R2 | `ville-interface-boussole-gemini.jpg` | la plaque de la boussole | 4:1 | 72 × 20 | reçue le 12 décembre 2026, dans le jeu |
| R3 | `ville-interface-fleches-gemini.jpg` | les six boutons, au repos et enfoncés | 3:2 | 12 de 24 × 24 | reçue le 12 décembre 2026, dans le jeu |
| R4 | `ville-interface-cases-gemini.jpg` | la case d'inventaire, la case « en main », la jauge de vie | 2:1 | 24 × 24, 72 × 12 | reçue le 12 décembre 2026, dans le jeu |

Tout faire dans la même conversation, dans l'ordre. R1 sert de modèle : le joindre à R2, R3 et R4 avec la consigne « reprendre exactement le bois, l'or et la glace de l'image jointe ». Joindre aussi la capture d'Ishar à R1 seulement, avec la consigne « reprendre seulement la sensation de cette interface (cadre sculpté, boutons taillés), pas ses motifs ni ses couleurs ».

Si une partie rate, garder ce qui est bon : le code peut prendre le cadre de R1 et les boutons de R3, et dessiner le reste.

### R1. Le cadre entier

« Pixel art 16 bits, comme l'interface d'un jeu de rôle Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné, ombrage en trois ou quatre paliers. Lumière qui vient d'en haut à gauche. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune signature.

L'écran d'interface complet d'un jeu d'aventure, vu parfaitement de face, sans perspective, au format 5:4. Tout l'écran est un cadre de bois sculpté chaud, comme les poutres d'une vieille maison à colombages d'Allemagne un soir de Noël : bois brun rouge (#7d2300, #934000, #c05416), creux très sombres (#3f1000), arêtes dorées qui brillent (#e39b27, #ffbe11). Le bois est sculpté de rinceaux entrelacés, de branches de sapin, de feuilles de houx avec leurs baies rouges (#cd2304) et de petites étoiles dorées. Un peu de neige blanc bleuté (#eeeeff) tient sur les rebords du haut.

Dans ce cadre, quatre ouvertures remplies d'un aplat magenta pur #ff00ff, uni, sans aucune variation :
1. en haut à gauche, une grande fenêtre rectangulaire qui occupe 70 % de la largeur et 60 % de la hauteur ;
2. à sa droite, une colonne étroite, de la même hauteur, coupée en trois : en haut une petite bande horizontale, au milieu un bloc carré, en bas un petit carré ;
3. sous la grande fenêtre, une rangée de huit petits carrés identiques, côte à côte, à intervalles égaux ;
4. tout en bas, sur toute la largeur, une bande basse et large.
Les bords du cadre autour de chaque ouverture sont des moulures dorées qui font un léger relief. »

### R2. La plaque de la boussole

« Pixel art 16 bits, comme l'interface d'un jeu de rôle Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou : tramage ordonné. Lumière d'en haut à gauche. Aucun texte, aucune lettre, aucun chiffre.

Une plaque horizontale très allongée, quatre fois plus large que haute, vue de face, sans perspective, dans le même bois sculpté et doré que l'image jointe. Au centre, une petite rose des vents à quatre branches, taillée dans une glace bleue (#305ba1, #678dee, #9db0e3) avec un éclat blanc (#eeeeff) au cœur, comme une étoile de givre. De chaque côté de la rose, un cartouche vide, lisse, couleur bleu nuit (#090c39), bordé d'un filet doré : on y écrira la direction. Les deux bouts de la plaque finissent en volutes de bois avec une feuille de houx. Tout autour de la plaque : un aplat magenta pur #ff00ff, uni, sans ombre portée. »

### R3. Les six boutons des flèches

Deux rangées de six : en haut au repos, en bas enfoncés. Le code découpe la planche en douze cases et met le bouton enfoncé tant que la touche est tenue.

« Pixel art 16 bits, comme l'interface d'un jeu de rôle Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : facettes nettes en trois ou quatre paliers. Lumière d'en haut à gauche. Aucun texte, aucune lettre, aucun chiffre.

Une planche de douze boutons carrés identiques, en deux rangées de six, bien séparés, à intervalles égaux, vus de face. Chaque bouton est un carré de bois doré (le bois de l'image jointe) qui sertit une flèche taillée en pointe de diamant dans une glace bleue, avec des facettes nettes : faces sombres #2e2486 et #305ba1, faces claires #678dee et #9db0e3, arête éclatante #eeeeff. Les six flèches, dans cet ordre : 1. une flèche courbe qui tourne vers la gauche ; 2. une flèche droite vers le haut ; 3. une flèche courbe qui tourne vers la droite ; 4. une flèche droite vers la gauche ; 5. une flèche droite vers le bas ; 6. une flèche droite vers la droite.
Rangée du haut : les six boutons au repos, en relief, la glace froide.
Rangée du bas : exactement les mêmes six boutons, enfoncés : le cadre est un pixel plus bas, l'ombre est inversée, et la glace s'éclaire d'une lueur dorée chaude (#ffbe11) en son centre, comme une bougie derrière une vitre givrée.
Tout autour et entre les boutons : un aplat magenta pur #ff00ff, uni, sans ombre portée, sans damier. »

### R4. Les cases et la jauge de vie

« Pixel art 16 bits, comme l'interface d'un jeu de rôle Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou : tramage ordonné. Lumière d'en haut à gauche. Aucun texte, aucune lettre, aucun chiffre.

Une planche de quatre éléments, sur une rangée, bien séparés, vus de face, dans le bois sculpté et doré de l'image jointe :
1. une case carrée vide, comme un petit tiroir de bois creusé, le fond bleu nuit très sombre (#0c0818, #221a3c), bordée d'un filet doré ;
2. la même case, un peu plus ornée, avec une couronne de houx et deux baies rouges (#cd2304) sur le haut du cadre : c'est la case de l'objet tenu en main ;
3. une jauge horizontale, six fois plus large que haute : un tube de verre serti de bois doré, rempli d'une lumière rouge chaude (#dd2233) qui brille comme une braise, coupée en douze petits segments égaux ;
4. la même jauge, vide : le verre sombre (#3a1424), sans lumière.
Tout autour et entre les éléments : un aplat magenta pur #ff00ff, uni, sans ombre portée, sans damier. »

### Ce qui a été reçu, et la conversion

Les quatre images sont venues au premier essai (Nano Banana 3), belles, dans les couleurs demandées. Deux écarts :

- **Le cadre R1 ne tombe pas sur l'écran du jeu.** Ramené à 320 × 256, sa vue fait 180 × 132 (le jeu : 224 × 152), son bloc des flèches 53 × 53 (le jeu : 72 × 48), ses cases 17 × 17 (le jeu : 24 × 24). Ses ornements prennent trop de place : les poser tels quels ferait perdre un cinquième de la vue. Choix de Mathieu : la vue est gardée, le cadre est recomposé.
- **La plaque de la boussole R2** fait 72 × 14 à la taille du jeu : ses cartouches sont trop bas pour une lettre.

`npm run interface` (`scripts/interface-ville.ts`) recompose donc l'écran, sur les rectangles de `src/ville/interface.ts` :

- de R1 : le bois (une poutre lisse, répétée), la moulure dorée de la vue avec sa neige, celle des cases et du journal, le houx en bas à droite. Chaque moulure est prise en deux moitiés, depuis ses deux bouts, qui se rejoignent au milieu. La frise du haut et les rinceaux des côtés n'ont pas de place : il n'y a que 8 pixels autour de la vue ;
- de R2 : la rose de givre (20 × 20) et les deux cartouches, raccourcis ;
- de R3 : les douze boutons, en 24 × 24, tels quels ;
- de R4 : le creux des cases, le cadre au houx de l'objet en main, la jauge vide (dans le cadre) et pleine (à part).

Le cadre est avivé à moitié (`eclat` 0,5) : à plein, le bois tire sur l'orange et prend le pas sur la vue. Les boutons et la jauge sont avivés à plein. Tout est dans la palette de la marche. Voir [ville.md](ville.md), « L'habillage ».

## S. La manette à l'écran (12 décembre 2026)

Au doigt, la manette à l'écran était grise et creuse, « triste ». Elle reprend le bois, le laiton et la glace de l'interface de la ville (partie R) : de vrais boutons sur un vrai objet de bois, comme un vieux poste de radio. Un premier essai en boules de Noël a été jugé trop kitsch par Mathieu : on a gardé le verre qui s'allume, pas la décoration.

Ce que l'enfant reçoit ici : chaque appui allume une petite lumière chaude sous le doigt.

Avec chaque prompt, joindre une image de la même famille, pour garder le même bois et le même or : R3 (`ville-interface-fleches-gemini.jpg`) pour S2, puis S2 pour S1.

| Ordre | Fichier | Sujet | Format | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- |
| S2 | `manette-croix-gemini.jpg` | la croix au repos, puis chaque branche enfoncée | 2:1 | 48 × 48 | reçue, dans le jeu |
| S1 | `manette-boutons-gemini.jpg` | quatre boutons de verre, au repos puis enfoncés | 2:1 | 30 × 30, le mot dessous | reçue au deuxième essai, dans le jeu |

Le premier S1 avait un bouton ambre qui se perdait sur le bois, et des dômes enfoncés qui ne descendaient pas : le deuxième prompt demande un verre de givre et un enfoncement visible sans la lumière (un croissant d'ombre en haut, l'ombre portée qui disparaît).

### S1. Les boutons

« Reprendre exactement le socle de bois, ses rivets, le laiton doré et la façon de dessiner de l'image jointe. Chaque socle doit avoir exactement la taille d'un socle de l'image jointe. Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou : ombrage en trois ou quatre paliers, tramage ordonné discret. Lumière d'en haut à gauche. Aucun texte, aucune lettre, aucun chiffre, aucun symbole sur les boutons. Une planche de huit boutons d'appareil, réalistes et sobres, comme sur un vieux poste de radio en bois ou une console de jeu de 1985 : chaque bouton est un dôme de verre épais, teinté, parfaitement rond, serti dans une bague de laiton (#7d2300, #e39b27, #ffbe11), au milieu d'un socle carré de bois aux rivets dorés, identique à ceux de l'image jointe. Vus de face, en deux rangées de quatre, bien séparés, à intervalles égaux, tous exactement de la même taille. Les quatre teintes du verre, dans cet ordre, sourdes et profondes, et qui tranchent nettement sur le bois brun : 1. rubis (#3a0400, #7a1500, #cd2304) ; 2. saphir (#090c39, #2e2486, #305ba1) ; 3. vert sapin (#0a2414, #1f4a2a, #3f7a3a) ; 4. givre, un verre blanc bleuté laiteux (#6d7fba, #9db0e3, #eeeeff), jamais jaune ni brun. Rangée du haut : les quatre boutons au repos, bien en relief au-dessus du bois. Le dôme est bombé, un seul reflet net et étroit en haut à gauche, une ombre franche portée sur le bois en bas à droite. Rangée du bas : exactement les mêmes boutons, enfoncés, et cela doit se voir sans la lumière : le socle de bois, ses rivets et la bague de laiton restent identiques au pixel près ; le dôme est descendu de trois pixels dans sa bague : en haut, entre la bague et le verre, un croissant d'ombre très sombre apparaît ; en bas, le verre touche la bague ; le dôme paraît plus plat : son reflet est plus petit et plus pâle ; l'ombre portée sur le bois a disparu ; une lumière chaude s'allume sous le verre, comme une lampe de poste : une lueur diffuse qui remplit le tiers central du dôme, de sa propre couleur jusqu'à un cœur clair (#ffbe11), sans halo hors de la bague, sans étincelle, sans point lumineux minuscule. Tout autour et entre les socles : un aplat magenta pur #ff00ff, uni, sans ombre portée, sans damier. Format 2:1. »

### S2. La croix

« Reprendre exactement le bois, le laiton doré, la glace bleue et la façon de dessiner de l'image jointe. Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou : ombrage en trois ou quatre paliers, tramage ordonné discret. Lumière d'en haut à gauche. Aucun texte, aucune lettre, aucun chiffre. Une planche de cinq croix directionnelles identiques, comme sur une manette de jeu réelle de 1985, côte à côte sur une seule rangée, bien séparées, vues de face, toutes exactement de la même taille. Chaque croix est une pièce épaisse de bois sombre et poli (#3f1000, #7d2300, #934000), aux bords arrondis, posée dans un creux rond cerclé d'un anneau de laiton (#7d2300, #e39b27, #ffbe11). Au bout de chaque branche, une flèche taillée dans une glace bleue est incrustée dans le bois (#2e2486, #305ba1, #678dee, #9db0e3), pointée vers l'extérieur. Au centre, un petit creux rond. 1. La croix au repos : les quatre branches au même niveau, les flèches froides. 2. La même croix, la branche du haut enfoncée : cette branche est un peu plus sombre et plus basse, son ombre inversée, et sa flèche s'éclaire d'une lumière chaude par-dessous (#ffbe11). Les trois autres ne changent pas. 3. La même chose avec la branche de droite enfoncée. 4. La même chose avec la branche du bas enfoncée. 5. La même chose avec la branche de gauche enfoncée. Sans halo autour de la croix, sans étincelle. Tout autour et entre les croix : un aplat magenta pur #ff00ff, uni, sans ombre portée, sans damier. Format 2:1. »

### La conversion

`npm run manette` (`scripts/manette.ts`) écrit `assets/manette/` dans la palette de la marche. La croix au repos en 48 × 48 ; pour chaque branche, seulement les pixels qui changent, sur la branche elle-même (ailleurs, ce n'est que le bruit de l'image), posés par-dessus la croix au repos : deux branches à la fois font une diagonale. La croix des courses prend les touches gauche et droite de R3, en 30 × 30. Les boutons font 30 × 30 : le principal en rubis, puis saphir, sapin, givre. Les mots sous les boutons, en or cerné de nuit, restent écrits par le code.

![La manette à l'écran, la ville tenue couchée](manette-ville.png)

## T. Les trois héros des épreuves (13 décembre 2026)

Les trois premières images de l'ordre de [PLAN_NOEL.md](../PLAN_NOEL.md), partie 8 : ce qu'on voit le plus longtemps. Les lettres R et S du plan étaient déjà prises (l'interface, la manette) : la plaine, le vol et les étangs mettront leurs autres images en U, V et W.

Ces trois planches se lisent comme celles de la route (`scripts/planches.mjs`) : **le nombre de rangées et d'images par rangée compte**. Coller dans chaque prompt le bloc de style, les règles des planches (partie P) et le fond magenta (partie N).

Bloc de style : « Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. »

Tout se dessine en lumière neutre : la nuit, l'aube et les lueurs sont faites par le jeu.

| Ordre | Fichier | Sujet | Disposition | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | `plaine-dinosaure-gemini.jpg` | le dinosaure : la marche, le bâillement, assis, couché | 3 rangées de 3 | 4:3 | `hub-jouets-canva.png` | 96 × 72 | reçue le 13 décembre 2026, au premier essai, par Antigravity ; convertie (`npm run couches -- assets/plaine/couches.json`) ; à juger par Mathieu |
| T2 | `vol-navette-gemini.jpg` | la navette de côté : quatre poses, puis le looping | 3 rangées de 4 | 16:9 | `hub-jouets-canva.png` | 48 × 24 | reçue le 13 décembre 2026, en deux essais, par Antigravity : le looping et le vol viennent du second, la panne du premier (`-essai1`) ; convertie, puis remplacée le 19 décembre 2026 (trop lourde à voir, image floue) : voir X4, la navette qui roule |
| T3 | `etangs-enfant-gemini.jpg` | l'enfant en patins, vu de dessus | 4, 4, 4, puis 1 | carré | `garcon-v2-gemini.jpg` | 12 × 16 | reçue le 13 décembre 2026, au premier essai, par Antigravity ; convertie (`npm run couches -- assets/etangs/couches.json`) ; à juger par Mathieu |

### T1. Le dinosaure

« Une planche de neuf images du même dinosaure, celui de l'image jointe (le deuxième jouet), devenu un animal immense et doux. Vu exactement de profil, tourné vers la droite. Un grand dinosaure vert (#237b14, ombres #005125, lumières #52aa68) au long cou et à la longue queue, sur quatre pattes épaisses, la peau lisse, un œil rond et calme, l'air très gentil, un peu de neige blanche (#eeeeff) sur le dos. Il porte sur le dos une capsule de métal argenté, tenue par des sangles ; au-dessus, une bulle de verre ronde, peinte d'un seul bleu clair uni #38a9fe, vide. Trois rangées de trois images. Rangée 1 et rangée 2 : les six poses d'une marche lente et lourde, dans l'ordre, les pattes qui avancent tour à tour, le cou qui se balance un peu ; la capsule ne bouge presque pas. Rangée 3 : 1. il bâille, debout, la gueule grande ouverte vers le haut, les yeux fermés ; 2. assis sur son arrière-train, le cou droit ; 3. couché sur le ventre, le cou posé au sol, les yeux fermés. Même taille dans les neuf images, la capsule toujours pareille. Format paysage 4:3. »

À vérifier : neuf images, trois par rangée ; toutes tournées vers la droite ; la bulle d'un seul bleu (le jeu la teinte, du bleu au rouge, et y pose l'enfant endormi) ; rien qui fasse peur, ni dents ni griffes en avant. Dans le jeu, il fait 96 × 72 : les formes doivent rester simples.

### T2. La navette

« Une planche de douze images de la même navette spatiale, celle de l'image jointe (le troisième jouet), vue exactement de côté, le nez vers la droite. Une navette blanche (#eeeeff, ombres #8894bc) aux ailes en delta, le nez gris, une verrière sombre (#1e2238), des canons orange vif (#e0762a) sur le dessus, une tuyère à l'arrière, sans flamme. Trois rangées de quatre images. Rangée 1 : 1. en vol droit, bien à plat ; 2. le nez levé de trente degrés, elle monte ; 3. le nez baissé de trente degrés, elle descend ; 4. penchée sur le côté, une aile vers nous, comme en panne. Rangées 2 et 3 : les huit poses d'un looping, dans l'ordre, la navette qui tourne d'un huitième de tour à chaque image (nez vers la droite, vers le haut à droite, vers le haut, vers le haut à gauche et sur le dos, vers la gauche sur le dos, vers le bas à gauche, vers le bas, vers le bas à droite). Même taille dans les douze images. Format paysage 16:9. »

À vérifier : douze images, quatre par rangée ; aucune flamme ni traînée (le jeu les fait) ; aucune lettre sur la coque. Dans le jeu, elle fait 48 × 24.

### T3. L'enfant en patins

« Une planche de treize images du même petit garçon de sept ans, celui de l'image jointe : cheveux châtain clair, raides, les mêmes vêtements d'hiver, une écharpe, des moufles, des patins à glace. Vu de haut, un peu penché, comme dans un jeu d'aventure vu de dessus. Un tout petit personnage simple : une grosse tête, un corps court, des couleurs franches, lisible en très petit. Il patine, joyeux, les bras un peu écartés. Quatre rangées. Rangée 1, quatre images : il glisse vers nous ; vers nous à droite ; vers la droite ; vers le fond à droite. Rangée 2, quatre images : vers le fond, de dos ; vers le fond à gauche ; vers la gauche ; vers nous à gauche. Rangée 3, quatre images : une pirouette en quatre poses, les bras levés, l'écharpe qui vole, de face, de profil, de dos, de l'autre profil. Rangée 4, une seule image : assis dans un tas de neige, les jambes en l'air, hilare, de la neige qui vole autour. Même taille partout. Format carré 1:1. »

À vérifier : treize images, rangées de 4, 4, 4 et 1 ; les cheveux châtain clair, jamais bruns ; il rit, il ne tombe pas mal. Dans le jeu, il fait 12 × 16 : si les détails se perdent, redemander « plus simple, moins de détails ».

## U. Les décors de la plaine (13 décembre 2026)

L'ambiance voulue par Mathieu : celle de Shadow of the Beast (les fonds, les puits, l'herbe), en plus doux. Un monde étrange, mais qui réconforte ([plaine.md](plaine.md), « L'ambiance »). **Ne jamais nommer le jeu d'origine dans un prompt, ni joindre une de ses images** : on décrit les sensations.

Huit planches, à faire par Antigravity ([COMMANDES_IMAGES.md](../COMMANDES_IMAGES.md), commandes 8 à 18). **La peur, non ; l'étrangeté, oui** (Mathieu, 13 décembre) : une image trop sage est aussi ratée qu'une image qui fait peur. Chaque prompt est complet : le copier en entier, sans rien y ajouter. Tout se dessine en lumière neutre : la nuit, l'aube, la lune et les lueurs sont faites par le jeu. Le ciel reste magenta : le jeu peint le sien.

| Ordre | Fichier | Sujet | Disposition | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| U1 | `plaine-herbe-gemini.jpg` | les six lanières d'herbe | 6 bandes l'une sous l'autre | 16:9 | aucune | 512 de large ; 6, 7, 17, 17, 21 et 26 de haut | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U2 | `plaine-objets-gemini.jpg` | le puits, le grand arbre, les herbes hautes, les piquets | 1 rangée de 4 | 16:9 | `plaine-dinosaure-gemini.jpg` (pour le style) | puits 34 × 38 ; arbre 90 × 120 ; herbes 60 × 40 ; piquets 80 × 60 | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U3 | `plaine-lointains-gemini.jpg` | les montagnes, les collines, les sapins | 3 panoramas l'un sous l'autre | 16:9 | `plaine-dinosaure-gemini.jpg` (pour le style) | 640 × 92, 768 × 58, 896 × 58 | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U4 | `plaine-nuages-gemini.jpg` | les trois bandes de nuages | 3 bandes l'une sous l'autre | 16:9 | aucune | 640 × 34, 512 × 20, 448 × 11 | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U5 | `plaine-lieux-gemini.jpg` | les ruines, la forêt, le chalet | 3 images l'une sous l'autre | carré | `marche-chateau-gemini.jpg` (pour le château) | ruines 96 × 52 ; forêt 560 × 68 ; chalet 72 × 54 | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U6 | `plaine-peter-gemini.jpg` | Peter à la lanterne : debout, la marche, baissé, le lancer | 3 rangées de 3 | 4:3 | `porteur-canva.png` | 24 × 40 | reçue le 13 décembre 2026, par Antigravity ; convertie ; dans le jeu |
| U7 | `plaine-ombres-gemini.jpg` | les ombres : le marcheur, le corbeau, le grand | 3 rangées de 4 | 4:3 | aucune | marcheur 20 × 40 ; corbeau 24 × 16 ; grand 40 × 56 | reçue le 13 décembre 2026, faite avec Gemini par Mathieu ; convertie ; dans le jeu |
| U8 | `plaine-bonhomme-gemini.jpg` | le bonhomme de neige, et son tas | 1 rangée de 2 | 16:9 | `plaine-peter-gemini.jpg` (pour le style et la taille) | 16 × 40 ; tas 16 × 10 | reçue le 13 décembre 2026, faite avec Gemini par Mathieu ; convertie ; dans le jeu |

L'ordre compte : l'herbe et le puits font l'ambiance, on les voit pendant cinq minutes.

**Deux versions** : U1 à U4 ont été reçues le 13 décembre 2026 avec les premiers prompts, sages. U2, U3 et U4 ont ensuite gagné leur part d'étrange (« L'étrange : … ») et se redemandent sous un autre nom, `-etrange` (commandes 14 à 16), avec la première image jointe. Mathieu a choisi l'étrange : le jeu prend les versions `-etrange`. Les lucioles de U1 seront faites par le jeu.

### U1. Les lanières d'herbe

```text
Six longues bandes d'herbe d'hiver, vues de côté, posées l'une sous l'autre, séparées par de larges bandes de magenta. Chaque bande va d'un bord à l'autre de l'image ; son bord gauche et son bord droit se raccordent, pour qu'elle se répète sans couture. C'est le sol d'une grande prairie étrange et douce : une herbe épaisse, d'un vert vif et profond (#1c6652, ombres #0e2c3c, lumières #58b482), verte en plein hiver. Le haut de chaque bande est une frange de brins d'herbe qui se découpent sur le magenta, le bout de quelques brins blanc de givre (#eeeeff). Dans l'herbe, des plaques de neige blanche (#eeeeff, ombres bleues #8a98d2), basses et allongées.
De haut en bas, les bandes vont du lointain vers nous : 1. très mince, sombre, des brins minuscules ; 2. mince ; 3. plus haute, avec de grandes plaques de neige ; 4. des brins plus grands ; 5. des touffes bien dessinées ; 6. la plus haute, la plus claire, de grands brins au premier plan. L'étrange : les plaques de neige sont rondes et gonflées comme des oreillers, et quelques brins, de loin en loin, portent à leur pointe une minuscule lueur dorée (#ffc860), un seul pixel, comme une luciole d'hiver. Aucune fleur, aucun animal, aucun objet. Une prairie de rêve, accueillante, où l'on aimerait se coucher.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le fond et les bandes entre les lanières : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : six bandes ; chacune se raccorde à gauche et à droite ; la frange du haut est nette sur le magenta ; l'herbe est verte, pas grise ; la neige ne couvre pas plus du tiers ; les lueurs dorées sont rares (cinq ou six par bande).

### U2. Les objets : le puits, l'arbre, les herbes, les piquets

```text
Une planche de quatre images sur fond magenta, en une seule rangée, bien séparées. Même style pixel art que l'image jointe. Lumière neutre, de face.
1. Un vieux puits de village, vu de face : une margelle ronde en pierres grises (#3a4270, lumières #6a76a8), deux montants de bois, un petit toit à deux pans couvert d'une neige épaisse (#eeeeff). À la place du seau, une lanterne allumée pend à la corde, d'un jaune doré chaud (#ffb040, flamme #fff0b0). Un puits rassurant, comme un abri : quelqu'un y a laissé une lumière. Un peu de neige au pied.
2. Un très grand et vieil arbre sans feuilles, large, au tronc épais et tordu, aux branches rondes et protectrices, de la neige sur chaque branche. Une petite lanterne dorée allumée pend à la branche la plus basse. Une balançoire de bois pend à une grosse branche, au bout de deux cordes, immobile, de la neige sur le siège. L'étrange : malgré l'hiver, l'arbre porte quelques fruits ronds et dorés qui luisent doucement (#ffc860). Un arbre amical, sans visage.
3. Une grosse touffe de hautes herbes d'hiver, vert sombre (#0e3436), les épis blancs de givre, vue de très près.
4. Trois piquets d'une vieille clôture, de travers, reliés par un fil qui pend. L'étrange : ce sont de très grands crayons de couleur plantés dans le sol, la mine vers le haut (un rouge, un jaune, un bleu, aux couleurs un peu passées), chacun coiffé d'un petit tas de neige.
Rien qui fasse peur : aucun os, aucun crâne, aucun œil, aucun trou noir.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : quatre images en une rangée ; la lanterne du puits bien visible, dorée ; le puits tient en très petit (34 × 38 dans le jeu) : des formes simples ; l'arbre n'a ni visage ni griffes, sa balançoire se voit ; les piquets sont bien des crayons.

### U3. Les lointains

```text
Même style pixel art que l'image jointe. Trois très larges panoramas d'hiver, vus de loin, de face, posés l'un sous l'autre, séparés par de larges bandes de magenta. Chacun va d'un bord à l'autre de l'image ; son bas est une ligne droite continue ; le bord gauche et le bord droit de chacun se raccordent, pour qu'il se répète sans couture. Un monde de rêve, étrange et paisible.
1. En haut : une chaîne de montagnes aux formes rondes et douces, comme de très grands animaux endormis sous la neige, bleu violet (#2e3a78, ombres #1a2050), la neige sur les sommets (#7a8ac4). Aucun pic aigu.
2. Au milieu : des collines basses et rondes, couvertes de neige, bleu mauve (#46569a, ombres #1e2858). Çà et là, une très grande pierre dressée, arrondie, coiffée de neige. L'étrange : sur une colline, une immense toupie de bois peinte de bandes de couleurs passées, penchée, à demi enfouie dans la neige ; plus loin, trois grands dominos de bois debout, comme des menhirs.
3. En bas : des sapins épars, par petits groupes de deux à quatre, vert sombre (#183448), de la neige sur les branches (#eeeeff), avec de grands vides entre les groupes.
Aucune maison, aucun personnage, aucun animal.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le ciel de chaque panorama et les bandes entre eux : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : trois panoramas qui se raccordent ; le magenta uni jusqu'au bord des sommets ; les montagnes rondes, pas menaçantes ; la toupie et les dominos se voient, une seule fois chacun. Les ruines du château, la forêt et le chalet sont en U5.

### U4. Les nuages

```text
Trois longues bandes de nuages de nuit, vues de face, posées l'une sous l'autre, séparées par de larges bandes de magenta. Chaque bande va d'un bord à l'autre de l'image ; son bord gauche et son bord droit se raccordent, pour qu'elle se répète sans couture. Des nuages de dessin animé : le dessous bien plat, le dessus rond et bosselé, avec des trous de ciel magenta entre eux. Trois teintes seulement : le dessous bleu nuit (#10143e), le corps bleu violet (#222a66), le dessus éclairé par la lune (#5562a6).
1. En haut : de gros nuages épais. 2. Au milieu : des nuages moyens, plus plats. 3. En bas : de longs nuages très minces, comme des traits.
L'étrange : deux ou trois gros nuages ont, sans insister, la forme d'un animal endormi (une baleine, un ours couché, un chat en boule), sans yeux ni bouche. Des nuages calmes, sans orage, sans éclair.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le fond, les trous entre les nuages et les bandes entre les rangées : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : trois bandes ; trois teintes, pas de dégradé doux ; les trous entre les nuages sont bien magenta.

### U5. Les lieux : les ruines, la forêt, le chalet

Les trois choses qu'on voit venir au loin, une par moment calme, puis à l'aube. Joindre `marche-chateau-gemini.jpg`.

```text
Trois images sur fond magenta, posées l'une sous l'autre, bien séparées par de larges bandes de magenta. Vues de loin, de face, le bas de chacune sur une ligne droite. Un monde de rêve d'enfant : étrange, jamais effrayant.
1. En haut : les ruines enneigées d'un vieux château, celui de l'image jointe : une tour ronde rompue, des pans de mur, des fenêtres en arc. L'étrange : une arche tient debout toute seule, un escalier de pierre monte et s'arrête dans le vide, et quelques pierres du mur sont de très grands cubes de bois d'un jeu de construction, aux couleurs passées (rouge, jaune, bleu). De la neige (#eeeeff) sur chaque rebord. Pierre gris mauve (#3c4270, ombres #262a4a).
2. Au milieu : une très longue forêt de sapins serrés, d'un bord à l'autre de l'image, plus haute au milieu, plus basse et plus claire aux deux bouts. Vert sombre (#183448), de la neige sur les branches. L'étrange : les sapins sont très hauts et très droits, tous bien rangés comme dans une boîte de jouets, et quelques-uns portent une petite étoile dorée (#ffc860) à leur pointe.
3. En bas : un beau chalet de montagne en rondins (#4a3028), vu de face, tout seul. Un grand toit à deux pans sous une neige très épaisse et ronde, comme un édredon. Une cheminée, une porte, deux fenêtres à croisillons peintes d'un seul jaune doré uni (#ffc860). Une maison où l'on est attendu.
Aucun personnage, aucun animal. Rien qui fasse peur : aucun os, aucun crâne, aucun œil, aucun visage.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond et bandes entre les images : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format carré 1:1.
```

À vérifier : trois images ; le château se reconnaît (c'est celui de la marche) ; les cubes de bois se voient sans crier ; les fenêtres du chalet d'un seul jaune (le jeu les allume) ; aucune fumée (le jeu la fera). Dans le jeu, les ruines font 96 × 52 et le chalet 72 × 54 : des formes simples.

### U6. Peter à la lanterne

Joindre `porteur-canva.png`.

```text
Une planche de neuf images du même personnage, celui de l'image jointe : même homme, mêmes habits, mêmes couleurs, même style. Un homme adulte, mince, cheveux très bruns et raides sous un bonnet de laine bordeaux, écharpe vert sapin, long manteau d'hiver bleu nuit, pantalon gris foncé, bottes brunes, gants bruns. Il n'a pas de sapin. Vu exactement de profil, tourné vers la droite. Dans la main de derrière, il tient une petite lanterne de fer au verre peint d'un seul jaune doré uni (#ffb040) ; elle pend au bout de son bras, à hauteur de genou. Trois rangées de trois images, bien séparées, les pieds sur la même ligne dans chaque rangée.
Rangée 1 : 1. debout, immobile, la tête un peu levée, il veille ; 2. et 3. les deux premières poses d'une marche tranquille.
Rangée 2 : 1. et 2. les deux poses suivantes de la marche (quatre poses en tout, qui s'enchaînent en boucle) ; 3. accroupi, un genou plié, la main de devant dans la neige : il ramasse de la neige, la lanterne posée près de lui.
Rangée 3, il lance une boule de neige de la main de devant : 1. le bras armé en arrière, une boule blanche (#eeeeff) dans la main ; 2. le bras en haut, au moment de lâcher ; 3. le bras tendu vers l'avant, la main vide.
Même taille dans les neuf images. Un geste doux : il lance comme on joue, pas comme on se bat.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : neuf images, trois par rangée ; toutes tournées vers la droite ; le manteau bleu nuit et le bonnet bordeaux, comme sur le porteur ; la lanterne dans chaque image, son verre d'un seul jaune (le jeu fait la lueur) ; aucun sapin. Dans le jeu, il fait 24 × 40 : s'il se lit mal, redemander « plus simple, moins de détails ».

### U7. Les ombres

Les seuls adversaires de la plaine. Ce sont les ombres des méchants de la lettre : on ne voit jamais de visage. Elles doivent être étranges, pas effrayantes : des ombres de théâtre, découpées dans du papier noir. Touchées par une boule, elles se défont en neige (le jeu le fait).

```text
Une planche de douze silhouettes sur fond magenta, en trois rangées de quatre, bien séparées. Ce sont des ombres de théâtre d'ombres, comme découpées dans du papier sombre : des aplats, sans relief, sans détail à l'intérieur. Trois teintes seulement : le corps bleu nuit très sombre (#100e26), un liseré d'un pixel un peu plus clair sur le bord (#262448), et deux petits yeux ronds, pâles et doux (#d8e0ff), sans pupille. Toutes vues exactement de profil, tournées vers la gauche. Des formes rondes et molles, un peu flottantes, comme des ombres portées sur un mur.
Rangée 1, le marcheur : la silhouette d'un homme en long manteau et en chapeau à large bord, les mains dans les poches, le bas du manteau qui s'effiloche en fumée au lieu de pieds. Quatre poses d'une marche lente, qui s'enchaînent en boucle.
Rangée 2, le corbeau : la silhouette d'un gros oiseau rond, coiffé d'un tout petit chapeau. 1. en vol, les ailes en haut ; 2. en vol, les ailes en bas ; 3. il pique, les ailes repliées, le bec vers le bas à gauche ; 4. il plane au ras du sol, les ailes à plat.
Rangée 3, le grand : la même silhouette que le marcheur, deux fois plus large et plus haute, les épaules très rondes, le chapeau trop petit pour lui, lourd et lent. Quatre poses d'une marche pesante, qui s'enchaînent en boucle.
Même taille dans chaque rangée. Aucune bouche, aucune dent, aucune griffe, aucune main tendue, aucun rouge : rien de menaçant. Elles sont tristes et têtues plutôt que méchantes.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze silhouettes, quatre par rangée ; toutes tournées vers la gauche ; trois teintes, aucun détail dedans ; deux yeux pâles, jamais rouges ; le chapeau sur chacune, même sur le corbeau ; rien qui fasse peur à un enfant de sept ans. Dans le jeu, le marcheur fait 20 × 40 : la forme doit se lire d'un coup d'œil.

### U8. Le bonhomme de neige

Au départ, on apprend à lancer sur lui. Il ne doit pas sembler vivant : on ne lance pas une boule sur quelqu'un.

```text
Une planche de deux images sur fond magenta, en une seule rangée, bien séparées. Même style pixel art que l'image jointe, à la même échelle : le bonhomme est un peu plus petit que le personnage.
1. Un bonhomme de neige fait par un enfant, vu de face, un peu de travers : trois boules de neige blanche (#eeeeff, ombres bleues #8e9cd4), un vieux chapeau sombre, une écharpe rouge (#c83a3a), une carotte pour le nez, trois boutons de charbon, deux branches pour les bras. Pas d'yeux ni de bouche : il n'est pas fini, l'enfant a oublié le visage. L'étrange : à la place d'une branche, un de ses bras est un grand crayon de couleur jaune.
2. Le même bonhomme défait : un petit tas de neige rond, le chapeau posé de travers dessus, la carotte plantée dans le tas, l'écharpe qui dépasse, le crayon jaune couché à côté.
Un jouet d'hiver, drôle et tendre.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 16:9.
```

À vérifier : deux images ; le bonhomme sans yeux ni bouche ; le tas garde le chapeau et la carotte (on doit sourire en le voyant) ; les deux à la même échelle. Dans le jeu, le bonhomme fait 16 × 40 : des formes simples.

### La conversion

Fait le 13 décembre 2026 : `npm run couches -- assets/plaine/couches.json`, sur une palette propre à la plaine (`assets/plaine/plaine.palette.json`, 200 couleurs : celle de la marche manquait de verts). Les bandes se découpent par leur `zone` dans la planche ; Peter aussi, pose par pose, car un trait de sol relie les trois images de chaque rangée. Ce qui suit était le plan : Chaque lanière d'herbe remplace sa toile dans `sol()` (`src/plaine/dessins.ts`) : même hauteur, même frange qui dépasse (`LANIERES`, `brins`). Le jeu teinte chaque image pour la nuit et pour l'aube (`teinter`, `src/plaine/images.ts`), comme le dinosaure. La lueur des lanternes et le halo de la lune restent faits par le code.

## V. La défaite de la plaine : l'enfant réveillé (13 décembre 2026)

Demandée par Mathieu. L'image de fond de l'écran de défaite de la plaine ([plaine.md](plaine.md), [defaite.md](defaite.md)), derrière les lignes « OH NON, L'ENFANT EST RÉVEILLÉ. » et « AIDE-LE À SE RENDORMIR. » L'enfant n'a pas peur : il est réveillé, c'est tout, et son chat veille sur lui. Rien d'effrayant dans l'image.

| Fichier | Sujet | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- |
| `plaine-reveil-gemini.jpg` | l'enfant assis dans son lit, la pleine lune, le chat en peluche | 4:3 | `chat-peluche.jpg` | 320 × 240, les 206 lignes du haut à l'écran | reçue le 13 décembre 2026, faite avec Gemini par Mathieu ; convertie ; dans le jeu |

Le haut de l'image reste vide : la ligne de texte s'y pose, sous le cadre rouge. La neige et les étoiles sont faites par le jeu.

Prompt :

« Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Aucun texte, aucune lettre, aucun logo, aucune signature, aucun cadre.

Une chambre d'enfant, la nuit, en hiver, très calme. Dans la moitié basse de l'image, un lit d'enfant en bois, vu de côté, avec un gros édredon. Un petit garçon est assis dans son lit, réveillé, vu de dos, de trois quarts : on ne voit pas son visage. C'est une silhouette sombre (#0a0d2c), les cheveux un peu en bataille, avec un fin liseré de lumière de lune (#9aa6d6) sur les cheveux et les épaules. Il regarde la lune, tranquille. Il n'a pas peur.

À droite de l'enfant, tout contre lui sur l'édredon, le chat en peluche de la photo jointe : gris anthracite, le plastron et le museau gris clair, la queue dressée. Il est assis, tourné vers l'enfant, et veille sur lui. Ses grands yeux jaunes (#ffcc33) sont les points les plus chauds de l'image.

Au milieu de l'image, à gauche, une grande pleine lune ronde, blanc pervenche (#eeeeff, #bbccff), dans une fenêtre sans barreaux aux carreaux un peu givrés. Sa lumière bleue tombe sur le lit et dessine le carré de la fenêtre sur l'édredon. Sur une table de chevet, tout à droite, une petite veilleuse à la lueur orange (#ff9922), douce.

Le tiers haut de l'image : seulement le mur de la chambre dans l'ombre, bleu nuit très sombre (#04051a, #0a0d2c), uni et vide. Tout le reste est en bleus de nuit (#04051a, #0a0d2c, #121844, #2233aa). Ambiance douce et rassurante, aucune ombre inquiétante, aucun monstre, aucun autre personnage. Format paysage 4:3. »

### V2 et V3. Le chat tourne la tête, sa queue bouge

Demandées par Mathieu le 13 décembre 2026. La lune, la veilleuse et le clignement des yeux sont faits par le code (`src/plaine/reveil.ts`). La tête et la queue sont des poses : deux images de plus, la même scène où seul le chat change. Le jeu n'en découpe que la tête et la queue, et les pose sur la première image.

| Ordre | Fichier | Sujet | Format | Image à joindre | État |
| --- | --- | --- | --- | --- | --- |
| V2 | `plaine-reveil-chat-2-gemini.jpg` | la tête à mi-chemin, la queue penchée à gauche | 4:3 | `plaine-reveil-gemini.jpg` | reçue le 13 décembre 2026, faite avec Gemini par Mathieu ; convertie ; dans le jeu |
| V3 | `plaine-reveil-chat-3-gemini.jpg` | la tête tournée vers l'enfant, les yeux mi-clos, la queue recourbée à droite | 4:3 | `plaine-reveil-gemini.jpg` | reçue le 13 décembre 2026, faite avec Gemini par Mathieu ; convertie ; dans le jeu |

Les faire dans la même conversation, V2 puis V3, l'image choisie jointe à chaque fois.

V2 : « Refais exactement l'image jointe, pixel pour pixel : même cadrage, même chambre, même lit, même enfant, même fenêtre, même lampe, mêmes couleurs, même pixel art. Rien ne bouge, rien ne change de place ni de taille. Une seule chose change : le chat en peluche. Son corps et ses pattes restent exactement au même endroit. Il a commencé à tourner la tête vers l'enfant : sa tête est tournée d'un quart vers la gauche de l'image et un peu levée, on voit encore ses deux yeux jaunes, grands ouverts. Sa queue, toujours dressée au même endroit, penche maintenant un peu vers la gauche, le bout au-dessus de son dos. Aucun texte, aucune signature. Format paysage 4:3. »

V3 : « Refais exactement l'image jointe, pixel pour pixel : même cadrage, même chambre, même lit, même enfant, même fenêtre, même lampe, mêmes couleurs, même pixel art. Rien ne bouge, rien ne change de place ni de taille. Une seule chose change : le chat en peluche. Son corps et ses pattes restent exactement au même endroit. Il a tourné la tête vers l'enfant : on voit sa tête de trois quarts, tournée vers la gauche de l'image et levée vers le visage de l'enfant. Il le regarde avec tendresse : les yeux jaunes mi-clos, doux, comme un chat qui a confiance. Sa queue, toujours dressée au même endroit, a le bout recourbé vers la droite, en crochet. Aucun texte, aucune signature. Format paysage 4:3. »

Vérifier avant d'envoyer : la tête et le corps du chat ont la même taille et la même place que sur la première image. Sinon, redemander avec le même prompt.

La conversion des deux poses, sur la palette de la première image : `npm run images -- assets/sources/plaine-reveil-chat-2-gemini.jpg assets/plaine/reveil-chat-2 --hauteur 240 --palette assets/plaine/reveil.palette.json` (de même pour la 3 ; le fichier de palette écrit à côté se retire). Le jeu y prend deux morceaux : la tête et le corps, la queue (`REVEIL.chat`, `src/plaine/reveil.ts`).

La conversion : `npm run images -- assets/sources/plaine-reveil-gemini.jpg assets/plaine/reveil --hauteur 240` (en 4:3, sans rien couper sur les côtés). Le jeu la pose sous le cadre rouge : le pied du lit sort de l'écran.

## Avant de m'envoyer les images

Pour chaque image, vérifier :

- Les pixels sont gros et nets. Sinon, ajouter au prompt : « pixel art authentique, chaque pixel visible, comme une capture d'écran agrandie sans filtre ».
- Aucun texte, aucune signature, aucun filigrane.
- Le magenta est uni, sans dégradé ni damier. Sinon : « le fond doit être un seul magenta #ff00ff, sans aucune variation ».
- A1 et A2 : le quadrillage de la fenêtre est respecté (2 × 3, le grand carreau, 2 × 3). La cascade et les lumières du sapin se voient bien.
- A2 : rien n'a bougé à part le garçon et le porteur.
- B3, B4, B5 : le sol où l'on marche est aux trois quarts de la hauteur.
- C1 : la façade est bien droite, sans perspective.

## Notes pour la conversion

Pour la session qui intégrera les images.

- **Fenêtre** : A1 fixe la palette de l'écran (`npm run images`), en gardant d'office les couleurs des cycles (cascade, guirlandes) avec `--fixes`. A2, A3 et A4 la reprennent avec `--palette`. Relever à nouveau les carreaux (`CARREAUX`, `src/ouverture/carreaux.ts`) et l'empreinte de la main.
- **Marche** : B1 à B5 partagent une palette de 30 couleurs, calculée sur les cinq images ensemble, avec les couleurs du porteur imposées ; il reste de quoi mettre une couleur de ciel par ligne (copper). Conversion : `npm run couches -- assets/marche/couches.json` (le ciel magenta devient transparent, chaque image garde sa taille de jeu).
- **Façade** : C1, convertie en 320 de large, avec la palette de la marche si elle suffit.
- **Fenêtres allumées** : réparties en trois groupes de couleurs, pour les allumer l'un après l'autre.

Relevé sur les premières images (essai de conversion du 28 novembre 2026) :

- **Fenêtre** : en place dans l'ouverture actuelle depuis le 28 novembre 2026 (voir [ouverture.md](ouverture.md)). A1 et A2 se convertissent bien (30 couleurs, dont 10 chaudes). Le quadrillage a changé : deux colonnes et quatre rangées de chaque côté, un seul grand carreau au centre, du haut en bas. `CARREAUX`, l'empreinte, le reflet et le trajet du porteur sur le pont sont à relever à nouveau. Le garçon de A1 ressemble à un ourson ; ce n'est pas grave, le jeu montre celui de A3.
- **Rue** : le sol où l'on marche n'est pas tout à fait à la même hauteur d'une image à l'autre : relevé à 152 pixels pour B3 (en 192 de haut), 138 pour B4, 108 pour B5 (en 154 de haut). Chaque image se place à part pour aligner les sols (`PLACEMENTS`, `src/marche/decor.ts`). B5 est réduit d'environ un cinquième, pour que ses maisons aient la taille de celles de B4. B1 à B5 sont dans le jeu depuis le 28 novembre 2026.
- **Façade** : C1 se convertit bien ; sa fenêtre a aussi deux colonnes et quatre rangées de chaque côté.
- **Porteur** : c'est Peter, l'adulte. Dessiné en grand pour la marche, il laisse voir des mèches très brunes et raides sous le bonnet (voir « Peter et l'enfant » dans [conception.md](conception.md)).

## W. Le jeu en 16/9 (19 décembre 2026)

Pour le passage de `320 × 256` à `456 × 256` ([PLAN_16_9.md](../PLAN_16_9.md), Lot 3). Toutes les images sources d'origine sont conservées intactes dans `assets/sources/` ; les nouvelles portent le suffixe `-16x9`. Générées avec Gemini (Nano Banana 3), en joignant l'image source correspondante et la palette de l'écran.

| Fichier (dans `assets/sources/`) | Image de départ jointe | Format | État |
| --- | --- | --- | --- |
| `fenetre-vue-canva-16x9.jpg` | `fenetre-vue-canva.jpg` | 16:9 | reçue, convertie (`saarburg-vide.png`, 456 × 256) |
| `riviere-canva-16x9.jpg` | `riviere-canva.jpg` | 16:9 | reçue, convertie (`riviere.png`, 456 × 256) |
| `ville-piece-gemini-16x9.jpg` | `ville-piece-gemini.jpg` | 16:9 | reçue, convertie (`piece.png`, 456 × 224) |
| `plaine-reveil-gemini-16x9.jpg` | `plaine-reveil-gemini.jpg` | 16:9 | reçue, convertie (`reveil.png`, 456 × 240) |
| `plaine-reveil-chat-2-gemini-16x9.jpg` | `plaine-reveil-gemini-16x9.jpg` | 16:9 | reçue, convertie (`reveil-chat-2.png`, 456 × 240) |
| `plaine-reveil-chat-3-gemini-16x9.jpg` | `plaine-reveil-chat-2-gemini-16x9.jpg` | 16:9 | reçue au 2e essai (`-essai1` gardé), convertie (`reveil-chat-3.png`, 456 × 240) |
| `facade-canva-16x9.jpg` | `facade-canva.jpg` | 1:1 (rognée en 456 × 553) | reçue, convertie (`facade.png`, 456 × 553) |
| `ville-marchande-canva-16x9.jpg` | `ville-marchande-canva.png` | 16:9 | reçue, convertie (`gros-plan-marchande.png`, 456 × 160) |
| `ville-marchande-yeux-fermes-gemini-16x9.jpg` | `ville-marchande-canva-16x9.jpg` | 16:9 | reçue, convertie (`yeux-fermes-marchande.png`, 456 × 160) |
| `ville-veilleur-gemini-16x9.jpg` | `ville-veilleur-gemini.jpg` | 16:9 | reçue, convertie (`gros-plan-veilleur.png`, 456 × 160) |
| `ville-veilleur-yeux-fermes-gemini-16x9.jpg` | `ville-veilleur-gemini-16x9.jpg` | 16:9 | reçue, convertie (`yeux-fermes-veilleur.png`, 456 × 160) |
| `ville-fondeur-gemini-16x9.jpg` | `ville-fondeur-gemini.jpg` | 16:9 | reçue, convertie (`gros-plan-fondeur.png`, 456 × 160) |
| `ville-fondeur-yeux-fermes-gemini-16x9.jpg` | `ville-fondeur-gemini-16x9.jpg` | 16:9 | reçue (faite par Mathieu dans Gemini, 2000 × 1125), convertie (`yeux-fermes-fondeur.png`, 456 × 160) |

Modèle de prompt utilisé (avec les couleurs échantillonnées dans le `.palette.json` de chaque écran) :

```text
Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993, façon Monkey Island 2 et Day of the Tentacle. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné pour les transitions. Couleurs vives et saturées. Nuit d'hiver, veille de Noël, dans une vieille ville d'Allemagne. Palette de l'écran : [codes hex du .palette.json]. Aucun texte, aucune lettre, aucun logo, aucune signature.

Format paysage 16:9.

Élargis l'image jointe au format 16:9. La partie centrale reste exactement la même : même cadrage, mêmes personnages, même taille, même lumière, aucun élément déplacé ni redessiné. Ajoute seulement une bande à gauche et une bande à droite, de même largeur, qui prolongent la scène sans couture : mêmes lignes d'horizon, même perspective, même taille de pixels, mêmes couleurs, même tramage. Dans ces bandes, mets [prolongement de la scène]. Rien d'important dans les bandes : le regard reste au centre. Aucun personnage nouveau. Aucun texte, aucun logo.
```

Notes par image :
- **La fenêtre** (`fenetre-vue-canva-16x9.jpg`) : autres maisons à colombages enneigées aux fenêtres allumées, toits qui fument, suite de l'éperon rocheux du château ; sans montant de fenêtre en bois (le jeu dessine le bois par-dessus).
- **La rivière** (`riviere-canva-16x9.jpg`) : suite du quai de pierre enneigé et de la Sarre la nuit avec ses reflets dorés et de guirlandes ; rien ne flotte sur l'eau.
- **La chambre** (`ville-piece-gemini-16x9.jpg`) : suite de la pièce dans la pénombre, coffre à gauche, étagère en bois avec cheval à bascule et cubes à droite, parquet sombre.
- **Le réveil de la plaine** (`plaine-reveil-gemini-16x9.jpg`, `-chat-2-`, `-chat-3-`) : bibliothèque et rideau à gauche, cadre, manteau et armoire à droite ; mur bleu nuit vide en haut. Les poses 2 et 3 repartent de la version 16/9 (`-essai1` gardé pour la pose 3, dont les yeux étaient encore trop ouverts).
- **La façade** (`facade-canva-16x9.jpg`, format 1:1) : maisons voisines à colombages et en pierre, collées à la maison centrale, ciel magenta `#ff00ff` uni. Rognée à `[158, 48, 707, 857]` pour obtenir `456 × 553` sans sol.
- **Les gros plans** (`marchande`, `veilleur`, `fondeur`) : prolongation du chalet de marché, de la rue/parapet enneigé et de l'atelier de fonderie ; versions yeux fermés générées à partir des versions 16/9 ouvertes (prompt J5 adapté au 16:9).
- **`assets/ville/interface-cadre.png`** : redessiné en `456 × 256` avec `npm run interface` (sans IA).

## X. Le vol : les décors, le ciel, les bonbons et les ombres (19 décembre 2026)

C'est la « partie S » du plan de Noël ([PLAN_NOEL.md](../PLAN_NOEL.md), partie 8) : la lettre S était déjà prise ici (la manette à l'écran), et U, V, W aussi. Écrite par la session N3, avec l'écran du vol ([evasion.md](evasion.md), partie B).

Le vol se joue déjà avec un décor dessiné par code : ces images le remplacent, bande par bande. Une image qui manque ne bloque rien. Sept planches, chacune d'une seule famille de sujets, sur un magenta uni. **Chaque prompt est complet** : le copier en entier, sans rien y ajouter. Le vol se passe la nuit, puis à l'aube : les images se dessinent directement dans leurs couleurs de nuit (X1, X2, X3, X6, X7) ou d'aube (la mer de nuages de X5, la dernière rangée de X6 et de X7). Le ciel reste magenta : le jeu peint le sien, avec ses étoiles.

Ce que l'enfant reçoit ici : voler, libre, au-dessus de la ville endormie. Rien ne doit faire peur : les ombres sont tristes et têtues, et ce qui vole dans la Sarre, ce sont des bonbons.

**Le ton des décors** (Mathieu, 20 décembre 2026) : un mélange de **mystère**, de **mélancolie** et d'**étrangeté douce**, comme un rêve d'enfant la nuit de Noël.

- **Le mystère** : des lumières dont on ne sait pas qui les a allumées. Une seule fenêtre éclairée en haut d'une tour. Le lointain noyé dans une brume bleue.
- **La mélancolie** : des choses laissées là, sous la neige. Un banc où personne ne s'assoit, les lampions d'une fête finie, une grande roue arrêtée. Des couleurs froides, et de rares lumières chaudes.
- **L'étrangeté douce** : des choses un peu à côté du réel, qui ne font pas peur. Une lune trop grande, une porte toute seule dans la forêt, un escalier qui monte dans les nuages.
- **Toujours** : rien qui fasse peur, aucun visage, aucune silhouette humaine. Et chaque chose étrange porte une lumière chaude : quelqu'un l'a laissée allumée, pour l'enfant qui passe. C'est ce qu'il reçoit ici.

**La profondeur** : chaque temps du vol se compose de plusieurs plans qui défilent chacun à sa vitesse, comme sur l'Amiga.

- **Le lointain** : pâle, bleuté, peu contrasté, noyé de brume. Il va le plus lentement.
- **Le milieu** : plus net.
- **Le près** : le plus sombre et le plus contrasté.
- **Le premier plan** (X6) : des objets qui passent **devant** la navette, plus vite qu'elle, presque en ombre chinoise : un lampadaire, une branche, une guirlande. Ils entrent par le haut ou par le bas de l'écran et ne couvrent jamais le milieu, où l'on joue.

**Une règle de composition** : les bandes se répètent, elles restent donc sobres et régulières (des toits, des sapins, un quai). Les choses étranges sont uniques (X7). Le jeu pose chacune **une seule fois**, dans le plan qui lui va. Répétée, une étrangeté devient un motif ; vue une fois, elle reste un souvenir.

| Ordre | Fichier | Sujet | Disposition | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| X1 | `vol-sarre-gemini.jpg` | la Sarre, du loin au près : les collines et le château, les toits de Saarburg, le quai | 3 bandes l'une sous l'autre | 16:9 | `marche-toits-gemini.jpg` (pour les maisons) | 640 × 74, 640 × 100, 512 × 48 | reçue le 20 décembre 2026 ; convertie (`decor-couches.json`), dans le jeu |
| X2 | `vol-sapins-gemini.jpg` | les sapins, du loin au près : les montagnes, la forêt, les grands sapins | 3 bandes l'une sous l'autre | 16:9 | aucune | 640 × 96, 512 × 108, 640 × 124 | reçue le 20 décembre 2026 ; convertie (`decor-couches.json`), dans le jeu |
| X3 | `vol-bonbons-gemini.jpg` | les papillotes et les sucettes, le corbeau et l'ombre, le chapeau | 3 rangées de 4 | 4:3 | `vol-navette-roulis-gemini.jpg` (pour le style) | de 15 × 7 à 32 × 32 | reçue le 20 décembre 2026 ; convertie (`bonbons-couches.json`, sa propre palette), dans le jeu ; `?dessins` garde les dessins faits par code |
| X4 | `vol-navette-roulis-gemini.jpg` | la navette refaite : cinq poses de roulis, le looping, la panne | 5, 4, 4 et 1 | 4:3 | `hub-jouets-canva.png` et `assets/evasion/guides/navette-guide.png` | 48 × 25 à 48 × 36 | reçue le 19 décembre 2026, au premier essai ; convertie (moyenne, le vote donnait du grain sur les canons), dans le jeu ; Gemini a dessiné le roulis 5 et le looping vu presque de dessus, ça passe ; la pose à plat est la deuxième (de profil), choisie par Mathieu le 20 décembre |
| X5 | `vol-ciel-gemini.jpg` | les nuages de la nuit, les nuages bas, la mer de nuages de l'aube | 3 bandes l'une sous l'autre | 16:9 | aucune | 640 × 34, 512 × 40, 640 × 60 | reçue le 20 décembre 2026 ; convertie (`decor-couches.json`), dans le jeu |
| X6 | `vol-premier-plan-gemini.jpg` | le premier plan : ce qui passe devant la navette | 3 rangées de 4 | 4:3 | `vol-navette-roulis-gemini.jpg` (pour le style) | de 27 × 96 à 200 × 40 | reçue le 20 décembre 2026 ; convertie (`objets-couches.json`), dans le jeu ; ce qui est coupé droit sur un côté passe derrière le bord de l'écran (`sansSaCoupe`) ; le nuage effiloché, l'enseigne et le cerf-volant, coupés sur plus de la moitié de leur hauteur, ne sont pas pris. Pour une prochaine planche de premier plan : chaque objet entier, ou coupé seulement en haut (ce qui pend) ou en bas (ce qui monte), jamais sur un côté |
| X7 | `vol-etranges-gemini.jpg` | les choses étranges et douces, une seule fois chacune | 3 rangées de 4 | 4:3 | `vol-navette-roulis-gemini.jpg` (pour le style) | de 20 × 32 à 70 × 80 | reçue le 20 décembre 2026 ; convertie (`objets-couches.json`), dans le jeu ; la montgolfière est rognée de son nuage par le code ; la lune suit la navette toute la nuit, puis se couche |

L'ordre compte : la navette d'abord (X4), on la voit tout le temps ; puis la Sarre (X1) et les sapins (X2), qui font l'ambiance pendant presque trois minutes ; puis le premier plan (X6) et les choses étranges (X7) ; les nuages (X5) en dernier.

### X1. La Sarre, du loin au près

Trois plans pour la Sarre (et la sortie, qui les partage). Dans le jeu : les collines à la vitesse 0,12, les toits à 0,3, le quai à 0,55 (la navette va à 1). La rivière reste dessinée par code : ses reflets coulent, par cycles de couleurs.

```text
Trois longues bandes de décor d'hiver, la nuit de Noël, vues de côté, posées l'une sous l'autre, séparées par de larges bandes de magenta. Ce sont trois plans d'un même paysage, du plus loin au plus près, pour un défilement en parallaxe. Chaque bande va d'un bord à l'autre de l'image ; son bas est une ligne droite continue ; son bord gauche et son bord droit se raccordent, pour qu'elle se répète sans couture. Même style de maisons que l'image jointe.
L'ambiance : un rêve d'enfant, la nuit de Noël. Du mystère, de la mélancolie, une étrangeté douce : une ville endormie et silencieuse, des lumières dont on ne sait pas qui les a allumées, des choses laissées là sous la neige. Rien qui fasse peur. Aucune personne, aucun animal, aucun visage, aucune voiture.
1. En haut, le plus loin : des collines arrondies sous la neige, très pâles et bleutées, noyées dans la brume, presque sans détails (#26306a, #3a4a8a, #7a88c4). Sur une colline, un vieux château en ruine sur son rocher, avec une tour ronde ; tout en haut de la tour, une seule petite fenêtre allumée, dorée (#ffc860). Au loin, la pointe fine d'un clocher.
2. Au milieu : les toits d'une vieille petite ville allemande au bord d'une rivière, vus de côté, serrés les uns contre les autres. Des maisons hautes et étroites, à colombages, aux pignons pointus, de hauteurs toutes différentes. Les murs bleu nuit, mauve sombre et prune (#232a5c, #2e2450, #3a3050), les colombages presque noirs (#141632). Une neige épaisse et blanche (#eeeeff, ombres #8a98d2) sur chaque toit, comme un édredon. Beaucoup de petites fenêtres allumées, d'un jaune doré chaud (#ffc860) ou orangé (#ff9a3a), d'autres éteintes. Quelques cheminées. Quelques girouettes. Une maison sur cinq a une petite guirlande de lumières sous le toit. Plus net que les collines, mais encore un peu voilé.
3. En bas, le plus près : le quai de la rivière, vu de côté, sur une bande basse. Un garde-corps de fer forgé sous la neige, d'un bord à l'autre. De vieux lampadaires de fonte, espacés, leurs lanternes allumées, d'une lumière dorée ; un lampadaire sur quatre est éteint. Entre eux, des tilleuls taillés, aux branches nues et droites, chargées de neige. Un banc couvert de neige, où personne ne s'assoit. Le plus sombre et le plus contrasté des trois plans (#0a0c24, #1a1c3e), la neige bien blanche (#eeeeff).
Chaque plan a sa propre ligne de crête, bien différente des autres. Le plus loin est le plus pâle et le plus flou, le plus près est le plus sombre et le plus net.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le ciel au-dessus de chaque bande et les bandes entre elles : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : trois bandes ; chacune se raccorde à gauche et à droite ; le magenta uni jusqu'au bord des toits et des lampadaires ; le loin pâle, le près sombre ; les fenêtres bien allumées ; les maisons se lisent en petit (100 pixels de haut dans le jeu : des formes simples) ; rien d'unique et d'étrange dans les bandes, sauf le château (les choses étranges viennent en X7).

### X2. Les sapins, du loin au près

Trois plans pour les sapins. Dans le jeu : les montagnes à 0,1, la forêt à 0,3, les grands sapins à 0,6. Les nuages bas passent entre les montagnes et la forêt (X5).

```text
Trois longues bandes de décor d'hiver, la nuit, vues de côté, posées l'une sous l'autre, séparées par de larges bandes de magenta. Ce sont trois plans d'un même paysage de montagne, du plus loin au plus près, pour un défilement en parallaxe. Chaque bande va d'un bord à l'autre de l'image ; son bas est une ligne droite continue ; son bord gauche et son bord droit se raccordent, pour qu'elle se répète sans couture.
L'ambiance : un rêve d'enfant, une nuit d'hiver dans une grande forêt. Du mystère, de la mélancolie, une étrangeté douce : une forêt silencieuse et profonde, où brillent quelques lumières, sans qu'on sache qui les a allumées. Rien qui fasse peur : une forêt de conte, pas une forêt sombre. Aucune personne, aucun animal, aucun visage.
1. En haut, le plus loin : des montagnes rondes sous la neige, très pâles, noyées dans la brume bleue (#1a2456, #26326e, #7a8ac4, #c8d0ee), presque sans détails. Sur un sommet, un tout petit refuge, une seule fenêtre allumée (#ffc860). Sur un flanc, une cascade gelée, immobile, comme du verre bleu pâle.
2. Au milieu : une forêt de sapins serrés, vue d'un peu loin, d'un bord à l'autre, la cime des sapins irrégulière, vert très sombre (#0e2230, #173040), de la neige sur les branches (#8a98d2). Le sol de la forêt est haut : il remplit tout le bas de la bande, sombre, semé de neige. Entre les troncs, ici et là, deux ou trois petites lanternes posées dans la neige, allumées (#ffc860), sans personne autour. Un chemin blanc qui entre dans la forêt et se perd.
3. En bas, le plus près : de grands sapins, par petits groupes de un à trois, avec de grands vides entre les groupes, vert sombre (#0a1a26, #163646), chaque étage de branches chargé d'une neige épaisse (#eeeeff, #8a98d2). À leur pied, une longue congère de neige ondulée, blanche et bleutée, d'un bord à l'autre. Le plus sombre et le plus contrasté des trois plans.
Chaque plan a sa propre ligne de crête, bien différente des autres. Le plus loin est le plus pâle et le plus flou, le plus près est le plus sombre et le plus net.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le ciel au-dessus de chaque bande et les bandes entre elles : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : trois bandes ; chacune se raccorde à gauche et à droite ; le magenta uni jusqu'aux cimes ; le loin pâle, le près sombre ; les lanternes de la forêt bien petites (la bande fait 108 pixels de haut dans le jeu) ; la forêt douce, pas inquiétante.

### X3. Les bonbons volants et les ombres à chapeau

Les seuls adversaires du vol. Dans la Sarre, ce sont des **bonbons qui volent** (Mathieu, 20 décembre 2026) : des papillotes dont les bouts de papier battent comme des ailes, et de grosses sucettes qui tournent. Touchés, ils éclatent en paillettes, en grains de sucre et en brins de bolduc : le jeu calcule l'éclat, il n'est pas sur la planche. Les ombres sont celles des méchants de la lettre, portées par de grands corbeaux : on ne voit jamais de visage. Touchées trois fois, elles perdent leur chapeau et se défont en neige (le jeu le fait).

En attendant la planche, le jeu dessine les bonbons par code (`src/evasion/vol/dessins.ts`) : quatre couleurs de papillotes et trois de sucettes, d'après le même dessin. Les couleurs que la planche ne donne pas, le code les tirera du même dessin.

Ne joindre aucune planche d'un autre jeu : Gemini en copierait les bonbons.

```text
Une planche de douze images sur fond magenta, en trois rangées de quatre, bien séparées. C'est une planche de sprites pour un jeu vidéo. Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée, aucun sol, aucun décor derrière. Même style pixel art que l'image jointe. Tout est vu de côté.
Rangée 1, des bonbons de Noël qui volent, brillants et gourmands : 1. une papillote : un bonbon rond, rouge vif (#d8203a, lumière #ff6a78, ombre #8a1030), rayé de blanc en biais (#eeeeff), avec un petit reflet blanc en haut à gauche, emballé dans un papier rose transparent (#ff9aaa, plis #c8405a) tortillé de chaque côté, les deux bouts de papier grands ouverts en éventail, frangés, comme deux ailes ; 2. la même papillote, les deux bouts de papier repliés, plus étroits (elle bat des ailes) ; 3. une grosse sucette ronde, vue de face, une spirale rose vif et blanche (#ff4a8a, #eeeeff), un reflet blanc en haut à gauche, sur un bâton blanc crème (#f0e6d0), un petit nœud de bolduc vert (#40c060) sous le disque ; 4. la même sucette, la spirale tournée d'un huitième de tour.
Rangée 2, l'ombre et son corbeau, tournés vers la gauche. Des ombres de théâtre d'ombres, comme découpées dans du papier sombre : des aplats, sans relief, trois teintes seulement : le corps bleu nuit très sombre (#100e26), un liseré d'un pixel plus clair sur le bord (#262448), deux petits yeux ronds, pâles et doux (#d8e0ff), sans pupille. 1. un grand corbeau rond en vol, les ailes en haut, un tout petit chapeau sur la tête ; 2. le même corbeau, les ailes en bas ; 3. la silhouette d'un homme en long manteau et en chapeau à large bord, les deux bras levés au-dessus de la tête (il est pendu aux pattes du corbeau), le bas du manteau qui s'effiloche en fumée au lieu de pieds ; 4. la même silhouette sans son chapeau, la tête ronde et nue, l'air un peu perdu.
Rangée 3 : 1. le chapeau à large bord seul, de la même teinte que l'ombre ; 2. une papillote verte (#20a050, lumière #74e284, ombre #0e5a2c) dans un papier doré (#ffd848, plis #c08a18), les bouts de papier grands ouverts ; 3. la même, les bouts repliés ; 4. une grosse sucette à spirale rouge vif et blanche (#e02838, #eeeeff), nœud de bolduc doré (#ffc840).
Aucune bouche, aucune dent, aucune griffe, aucune main tendue, aucun rouge sur les ombres : rien de menaçant. Elles sont tristes et têtues plutôt que méchantes. Les bonbons n'ont ni yeux ni visage : ce sont des friandises, pas des monstres. Aucun bonbon ne ressemble à un bonbon de marque.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, un trait sombre d'un pixel autour de chaque image, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Lumière claire et neutre, de face. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images, quatre par rangée, aucune collée à une autre ; les bonbons sans visage, les papiers des papillotes bien ouverts puis bien repliés ; les ombres et les corbeaux tournés vers la gauche ; trois teintes sur les ombres, deux yeux pâles, jamais rouges ; le chapeau sur le corbeau aussi ; rien qui fasse peur à un enfant de sept ans. Dans le jeu : la papillote fait 26 × 14, la sucette 22 × 32 (son bâton compris), le corbeau 32 × 18, l'ombre 22 × 32, le chapeau 15 × 7 : des formes simples.

### X4. La navette, refaite : le roulis (19 décembre 2026)

La première planche (T2) penchait la navette de trente degrés pour monter ou descendre : c'était lourd à voir, et l'image était floue. Mathieu a demandé une navette plus belle, animée comme dans les jeux de tir de l'époque : elle reste à plat et **roule sur elle-même**. En montant, on voit son ventre ; en descendant, le dessus de ses ailes (dans ce sens depuis le 20 décembre 2026, après l'essai de Mathieu sur iPad ; la planche demandée est la même, seul l'ordre de lecture change). En attendant cette planche, le jeu calcule la navette à partir d'un petit modèle en trois dimensions (`src/evasion/vol/navette3d.ts`).

Deux images à joindre :

- `assets/sources/hub-jouets-canva.png` : la navette de la chambre (le troisième jouet), pour sa forme et ses couleurs ;
- `assets/evasion/guides/navette-guide.png` : la navette calculée par le code, rangée exactement comme la planche demandée. Gemini garde ses angles et sa place, et dessine par-dessus. On la refait par `node --no-warnings scripts/guide-navette.ts`.

Ne joindre aucune planche d'un autre jeu : Gemini en copierait le vaisseau.

```text
Une planche de sprites pour un jeu vidéo : quatorze images de la même navette spatiale, celle de la première image jointe (le troisième jouet : une navette blanche aux ailes en delta, au nez gris, à la verrière sombre, avec deux canons orange vif sur le dos). La deuxième image jointe est le guide : elle montre les quatorze poses, exactement à leur place et sous leur angle. Garde ces angles et ces places, et dessine par-dessus une navette bien plus belle, en vrai pixel art.
Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée, aucun sol, aucun décor derrière, aucune flamme derrière la navette.
Rangée 1, cinq poses : la navette vue de côté, le nez vers la droite, bien à plat, qui roule sur elle-même autour de son axe. 1. on voit un peu son ventre ; 2. presque de profil ; 3. un peu penchée vers nous, on voit le dessus de ses ailes en delta ; 4. plus penchée, les ailes bien visibles ; 5. encore plus penchée, le dessus de la navette et ses deux ailes bien visibles. Les cinq ont exactement la même longueur : le nez et la queue de chacune sont à la même place dans leur case. Rien ne change d'une pose à l'autre que le roulis.
Rangées 2 et 3, quatre poses chacune : un looping, la navette qui tourne d'un huitième de tour à chaque image, dans l'ordre (nez vers la droite, vers le haut à droite, vers le haut, vers le haut à gauche ; puis vers la gauche sur le dos, vers le bas à gauche, vers le bas, vers le bas à droite).
Rangée 4, une seule pose : la navette penchée sur le côté, une aile vers nous, le nez un peu bas, comme en panne.
Même taille de navette dans les quatorze images.
Style : sprite de jeu de tir horizontal des années 1990, sur Amiga 1200. Gros pixels carrés bien nets. Un trait sombre d'un pixel (#0a0a1e) tout autour de la navette. Chaque matière ombrée en quatre ou cinq paliers francs, sans dégradé doux : la coque blanche bleutée (#eeeeff, #c0caec, #8c98cc, #56609a), le dessous un peu plus sombre, le nez gris (#9a9eb8, #6e7290), la verrière bleu nuit avec un reflet clair (#121a44, #3658a4, #78aef0), les canons orange (#ffc070, #f08c34, #d0641e, #9a3a12), les tuyères gris foncé. Un liseré de lumière sur les bords du haut, un liseré d'ombre sur les bords du bas. Lumière d'en haut, un peu de derrière. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : quatorze images, rangées 5, 4, 4 et 1 ; dans la rangée 1, les cinq navettes de la même longueur, à plat, qui ne diffèrent que par le roulis ; le trait sombre tout autour ; les deux canons orange ; aucune flamme (le jeu la dessine). Dans le jeu, la navette fait 48 pixels de long : des formes simples, une verrière qui se lit.

Conversion : `npm run couches -- assets/evasion/couches.json` (la planche y est déjà, avec la hauteur de chaque rangée, à retoucher à la réception si la navette sort trop grande ou trop petite). L'écran prend alors la planche à la place de la navette calculée ; `?dessins` garde la navette calculée, pour comparer.

### X5. Les nuages et le ciel

L'ancienne X2, sans changement de sujet ; le ton des décors y entre par la mer de nuages. Dans le jeu : les nuages hauts de la nuit à 0,05, les nuages bas à 0,2 ; dans « Le ciel », la mer de nuages sur trois plans, à 0,15, 0,35 et 0,7.

```text
Trois longues bandes de nuages, vues de face, posées l'une sous l'autre, séparées par de larges bandes de magenta. Chaque bande va d'un bord à l'autre de l'image ; son bord gauche et son bord droit se raccordent, pour qu'elle se répète sans couture. Des nuages de dessin animé : le dessus rond et bosselé, avec des trous de ciel magenta entre eux. Trois teintes par bande, pas plus.
1. En haut : de longs nuages de nuit, minces et plats, comme des traits, en trois teintes de bleu nuit (#10143e, #1a2058, #2c3674).
2. Au milieu : des nuages bas de la nuit, moyens, le dessous plat, bleu violet (#1c2258, #2a3270, #3e4a8a).
3. En bas : une mer de nuages vue d'au-dessus, au lever du jour : une grande étendue de nuages ronds et gonflés, serrés, qui remplit tout le bas de la bande, sans trou en bas. Le dessus des bosses éclairé de rose et de pêche par le soleil qui se lève (#ffd8d0, #f4c0c8), le corps mauve rose (#c8a0cc, #b48ac4), les creux lilas (#9a88c0). Une mer de nuages douce et silencieuse, où l'on aimerait se poser, comme un rêve qui finit bien.
Des nuages calmes, sans orage, sans éclair, sans visage.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Le fond, les trous entre les nuages et les bandes entre les rangées : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format 16:9.
```

À vérifier : trois bandes ; trois teintes par bande, sans dégradé doux ; la mer de nuages pleine en bas, sans trou de magenta sous les bosses. Le jeu se sert de la mer de nuages trois fois, à trois tailles (les plans du loin, du milieu et de près).

### X6. Le premier plan : ce qui passe devant la navette

Des objets qui passent devant la navette, plus vite qu'elle (1,6 fois sa vitesse), une fois toutes les quatre ou cinq secondes. Ils entrent par le haut ou par le bas de l'écran et n'en couvrent que le bord. Presque en ombre chinoise, à contre-jour : ils disent la profondeur sans voler la vue. Seules leurs lumières sont vives ; le jeu leur ajoute un halo.

En attendant la planche, le jeu en dessine six par code (`premierPlanDuVol`, `src/evasion/vol/dessins.ts`) : le lampadaire, les lampions, la branche, le rameau de sapin, la cime, la lanterne.

```text
Une planche de douze images sur fond magenta, en trois rangées de quatre, bien séparées. C'est une planche de sprites pour le premier plan d'un jeu vidéo à défilement horizontal : des objets qui passent tout près de la caméra, devant l'action. Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée, aucun sol, aucun décor derrière. Même style pixel art que l'image jointe. Tout est vu de côté.
Chaque objet entre dans l'écran par le haut ou par le bas : il est coupé net par une ligne droite horizontale, en haut pour ce qui pend, en bas pour ce qui monte, comme s'il continuait hors du cadre.
Le style : presque en ombre chinoise, à contre-jour, la nuit. Le corps des objets très sombre (#04061a), avec un liseré bleu de lune d'un ou deux pixels sur les bords du haut et de gauche (#323e7c), une neige épaisse et blanche posée dessus (#dde4ff, ombre #7a88c4). Seules les lumières sont vives et chaudes (#ffc860, cœur #fff4c0). Des formes grandes, simples et pleines, lisibles d'un coup d'œil.
L'ambiance : un rêve d'enfant, la nuit de Noël, du mystère, de la mélancolie, une étrangeté douce. Rien qui fasse peur, aucun visage, aucune personne.
Rangée 1, la ville : 1. le haut d'un vieux lampadaire de fonte, qui monte du bas, sa lanterne à quatre vitres allumée, de la neige sur son chapeau ; 2. une guirlande de lampions de papier, tendue en travers et qui pend en arc, qui pend du haut : des lampions ronds rouges, orange, verts et bleus, allumés de l'intérieur, et deux lampions éteints, gris sombre (la fête est finie) ; 3. une grosse branche nue de tilleul, qui descend du haut en biais, chargée de neige, de petits glaçons dessous ; 4. le haut d'un toit pointu sous la neige, qui monte du bas, avec une cheminée et une girouette en forme de poisson.
Rangée 2, la forêt : 1. un grand rameau de sapin qui pend du haut, ses touffes d'aiguilles qui retombent, des paquets de neige dessus ; 2. la cime d'un grand sapin enneigé, qui monte du bas ; 3. un rameau de sapin qui pend du haut, d'où pend au bout d'une ficelle une petite lanterne allumée ; 4. une branche de sapin qui pend du haut, où s'est pris un cerf-volant d'enfant, rouge et jaune, sa queue de petits nœuds qui pend.
Rangée 3, la grande maison et le matin : 1. des glaçons qui pendent sous une corniche de pierre, qui pend du haut ; 2. une enseigne de fer forgé en forme d'étoile, pendue à sa potence, qui pend du haut, un peu de neige sur l'étoile ; 3. un fil à linge tendu en arc, qui pend du haut, où sèchent, gelés et raides, deux moufles, une écharpe et un petit pull d'enfant ; 4. une longue mèche de nuage du matin, plate et effilée, rose et pêche (#f4c0c8, #ffd8d0, #c8a0cc) : la seule image sans ombre chinoise.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images, quatre par rangée ; chacune coupée net en haut ou en bas ; des silhouettes sombres au liseré bleu, pas des objets en couleurs pleines (sauf la mèche de nuage) ; les lumières chaudes et vives ; des formes simples. Dans le jeu : le lampadaire fait 27 × 96, les lampions 180 × 46, la branche 170 × 74, le rameau 160 × 64, la cime 76 × 98, la lanterne 110 × 86 ; les autres, de 50 × 60 (l'enseigne) à 200 × 40 (la mèche de nuage).

### X7. Les choses étranges et douces

Douze choses uniques. Le jeu pose chacune **une seule fois**, dans un plan du décor, comme déjà le sapin suspendu et la bouteille : elle passe, on la voit, elle ne revient pas. Chacune porte une lumière chaude.

| Image | Où, dans le jeu | Le plan |
| --- | --- | --- |
| la lune trop grande | la Sarre, du début à la fin, presque immobile | le ciel (0,02) |
| la grande roue arrêtée | la Sarre, vers le premier tiers | les collines (0,12) |
| la barque à la lanterne | la Sarre, vers la moitié | la rivière (0,6) |
| le manège arrêté | la Sarre, vers les deux tiers | le quai (0,55) |
| la roulotte | les sapins, au début | les grands sapins (0,6) |
| la porte toute seule | les sapins, vers la moitié | la forêt (0,3) |
| le cheval à bascule | les sapins, vers les deux tiers | les grands sapins (0,6) |
| le bonhomme de neige à la lanterne | les sapins, à la fin | les grands sapins (0,6) |
| le clocher dans les nuages | le ciel, au début | la mer de loin (0,15) |
| le phare | le ciel, vers le premier tiers | la mer du milieu (0,35) |
| l'escalier dans les nuages | le ciel, vers la moitié | la mer du milieu (0,35) |
| la montgolfière | le ciel, vers la fin, en dérivant | le ciel (0,08) |

```text
Une planche de douze images sur fond magenta, en trois rangées de quatre, bien séparées. C'est une planche de sprites pour un jeu vidéo : douze choses uniques qu'on croise une seule fois dans le décor. Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée, aucun sol sauf quand il est demandé, aucun décor derrière. Même style pixel art que l'image jointe. Tout est vu de côté.
L'ambiance : un rêve d'enfant, la nuit de Noël. Des choses un peu à côté du réel, mystérieuses et un peu mélancoliques, mais douces : jamais inquiétantes. Chacune porte une petite lumière chaude, dorée (#ffc860, cœur #fff4c0), comme si quelqu'un l'avait laissée allumée pour un enfant qui passe. Aucune personne, aucun animal, aucun visage, aucun œil. Les couleurs de la nuit : bleus profonds et violets (#0a0c24, #232a5c, #3a3050), la neige blanche (#eeeeff, ombre #8a98d2).
Rangée 1, au-dessus de la rivière : 1. une lune énorme, ronde, pâle et douce (#f0ecd8, #c8c4e0), un peu voilée de brume, ses taches à peine marquées ; 2. une grande roue de fête foraine arrêtée sous la neige, vue de loin, toute bleue de nuit, toutes ses nacelles éteintes sauf une, allumée ; 3. une petite barque de bois amarrée, couverte de neige, une lanterne allumée à la proue, posée sur une ligne d'eau sombre ; 4. un petit manège de chevaux de bois arrêté sous la neige, son toit rond rayé blanc et rouge passé, ses chevaux immobiles, une seule ampoule allumée.
Rangée 2, dans la forêt : 1. une roulotte de bois peinte, vert sombre et rouge passé, perdue dans la neige, sa petite fenêtre allumée, un filet de fumée qui sort de sa cheminée ; 2. une porte ronde en bois peinte en vert, toute seule, debout dans la neige, sans maison autour, une couronne de houx dessus, une lumière chaude qui passe dessous et par le trou de la serrure : on aimerait l'ouvrir ; 3. un cheval à bascule de bois, à moitié dans la neige, un ruban rouge au cou, un petit tas de neige sur la tête comme un bonnet ; 4. un bonhomme de neige tout rond, sans visage, une écharpe rouge, qui tient une lanterne allumée au bout d'une branche, comme pour éclairer le chemin.
Rangée 3, au-dessus des nuages, au lever du jour, les couleurs de l'aube (rose #f4c0c8, pêche #ffd8d0, mauve #b48ac4, lilas #9a88c0) : 1. la pointe d'un clocher d'ardoise, avec son coq doré, qui sort d'une mer de nuages ; 2. un phare blanc et rouge qui sort d'une mer de nuages, sa lanterne allumée, son rayon doux ; 3. un escalier de bois en colimaçon qui monte tout seul d'une mer de nuages et s'arrête dans le ciel, une petite lanterne sur sa dernière marche ; 4. une montgolfière ronde à rayures roses et crème, au loin, une petite lanterne sous sa nacelle.
Les bas des images de la rangée 3 sont des nuages, coupés net par une ligne droite horizontale.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, un trait sombre d'un pixel autour de chaque image, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images ; rien d'inquiétant (la porte invite, le bonhomme n'a pas de visage, la grande roue n'est pas une ruine) ; une lumière chaude dans chacune ; des formes simples, lisibles en petit. Dans le jeu : la lune fait 64 × 64, la grande roue 70 × 80, la barque 48 × 20, le manège 50 × 44, la roulotte 56 × 40, la porte 20 × 32, le cheval 30 × 28, le bonhomme 22 × 36, le clocher 30 × 60, le phare 26 × 64, l'escalier 30 × 80, la montgolfière 30 × 42.

### La conversion

- **X3** se découpe seule : la planche est déjà dans `assets/evasion/couches.json`, sur la palette de la marche, comme la navette (une planche pas encore reçue est sautée). `npm run couches -- assets/evasion/couches.json` écrit `assets/evasion/vol-papillote-1.png`… ; l'écran les charge déjà (`evasion-<nom>`). Le rendu les prendra à la place des lutins de `src/evasion/vol/dessins.ts` (`lutinsDuVol`), à la même taille ; les autres couleurs de bonbons se tireront des images reçues.
- **X1, X2 et X5** sont des bandes : elles se découpent par leur `zone` dans la planche, relevée à la réception, comme la plaine. Les mettre dans un fichier à part, `assets/evasion/decor-couches.json`, avec sa propre palette (`assets/evasion/vol.palette.json`, 200 couleurs : celle de la marche manque de verts et de roses), `"fixes": ["#eeeeff"]`. Les noms : `collines` (640 × 74), `toits` (640 × 100), `quai` (512 × 48), `montagnes` (640 × 96), `foret` (512 × 108, le jeu prolonge son sol jusqu'en bas), `grands-sapins` (640 × 124), `nuages-hauts` (640 × 34), `nuages-bas` (512 × 40), `mer-loin` (512 × 46), `mer-milieu` (640 × 52), `mer-pres` (640 × 60), les trois dernières tirées de la même mer de nuages. Chaque image remplace la toile de même nom dans `decorDuVol` (`src/evasion/vol/dessins.ts`) : même haut à l'écran, même vitesse. La Sarre, la sortie (le mur, la fenêtre, la cascade, le pont), les nuées du matin restent dessinées par code : l'eau qui coule et les guirlandes tournent par cycles de couleurs. Les lampes du quai gardent leur halo : relever leurs places dans l'image (`lueurs`).
- **X6 et X7** sont des planches de sprites, dans le même fichier et sur la même palette que les bandes (tout le décor d'un écran partage sa palette). Les noms : `devant-lampadaire`, `devant-lampions`, `devant-branche`, `devant-toit`, `devant-rameau`, `devant-cime`, `devant-lanterne`, `devant-cerf-volant`, `devant-glacons`, `devant-enseigne`, `devant-linge`, `devant-nuage` ; `etrange-lune`, `etrange-grande-roue`, `etrange-barque`, `etrange-manege`, `etrange-roulotte`, `etrange-porte`, `etrange-cheval`, `etrange-bonhomme`, `etrange-clocher`, `etrange-phare`, `etrange-escalier`, `etrange-montgolfiere`. Les images de X6 remplacent les objets de `premierPlanDuVol` (même nom, même bord), avec la place de leurs lampes ; la sortie prend les glaçons, l'enseigne et le linge, le ciel la mèche de nuage. Celles de X7 se posent une fois chacune, comme le sapin suspendu (`UNE_FOIS`, `rendu.ts`), d'après le tableau de X7.
- **Ce qui a été fait (20 décembre 2026).** X6 et X7 sont dans `assets/evasion/objets-couches.json`, sur leur propre palette (`objets.palette.json`, 72 couleurs), et chaque planche dit `"rattacher": 0.5` : une petite tache près d'une grande s'y rattache (un lampion au bout de son fil). Les lampes du premier plan se trouvent seules dans l'image (`lampesDe`, `images.ts`) ; celles des choses étranges sont relevées à la main (`LAMPES_DES_ETRANGES`). Le passage de chaque chose étrange (son temps, la bande derrière laquelle elle glisse, sa vitesse, son pied) est dans `PASSAGES_ETRANGES` (`rendu.ts`). Le nuage effiloché (`devant-nuage`) n'est pas pris : son bord est coupé droit.

## Y. Les étangs : les trois étangs et leurs bords (20 décembre 2026)

C'est la « partie T » du plan de Noël ([PLAN_NOEL.md](../PLAN_NOEL.md), partie 8) : la lettre T était déjà prise ici (les trois héros, dont T3 `etangs-enfant-gemini.jpg`). Écrite par la session N5, avec la carte réduite des étangs ([etangs.md](etangs.md)).

Les étangs se jouent déjà avec un décor dessiné par code : ces deux planches le remplaceront, sujet par sujet. Une image qui manque ne bloque rien. Deux planches entières sur un magenta pur `#ff00ff` uni, à découper par `npm run couches` :
1. les trois étangs vus de dessus (la glace en magenta uni : le jeu la peint avec ses reflets et les traits des patins) ;
2. leurs bords (douze sujets : quatre arbres enneigés, quatre congères/rochers/buissons, et Peter sur la rive avec sa lanterne en quatre directions).

Ce que l'enfant reçoit ici : le droit de jouer, pour rien, dans une nuit claire et rassurante, avec Peter qui veille sur la rive. Rien ne doit faire peur.

| Ordre | Fichier | Sujet | Disposition | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Y1 | `etangs-cartes-gemini.jpg` | les trois étangs vus de dessus (petit, grand avec île, lune), la glace en magenta | 2 rangées (2 puis 1) | 16:9 | aucune | 456 × 256 chacun (recadrés) | reçue (20 décembre 2026) ; convertie (`etang-petit.png`, `etang-grand.png`, `etang-lune.png`) ; en réserve (la glace et le bord suivent la géométrie de la physique) |
| Y2 | `etangs-bords-gemini.jpg` | sapins et bouleaux, congères et rochers, Peter sur la rive (4 directions) | 3 rangées de 4 | 4:3 | `peter-poses-canva.png` (pour Peter) | de 14 × 12 à 32 × 32 (Peter 16 × 24) | reçue (20 décembre 2026) ; convertie (`npm run couches -- assets/etangs/couches.json`) ; dans le jeu |

### Y1. Les trois étangs vus de dessus

```text
Une planche de trois décors d'étangs gelés d'hiver la nuit, vus de dessus un peu penchés (comme un jeu d'aventure 16 bits vu de haut), posés sur fond magenta pur #ff00ff uni, sans aucune variation. Deux rangées bien séparées par de larges bandes de magenta (au moins un vingtième de l'image) : aucun étang ne touche un autre étang ni le bord.
IMPORTANT : l'intérieur gelé de chaque étang (toute la glace où l'on patine) est peint d'un aplat magenta pur #ff00ff uni, sans aucun reflet ni dégradé, car le jeu peint lui-même la glace, la lune et les traits des patins. Les bords autour de chaque trou de glace sont une épaisse couronne de neige blanche et bleutée (#eeeeff, #d6dcf6, #bcc6ec, #9eaadc, #7f8cc6), bordée de petits sapins vert très sombre chargés de neige (#0b1c2c, #143040, #1e4650, neige #eeeeff) et de bouleaux fins à l'écorce claire. Chaque étang laisse la bande du haut dégagée (de la neige simple, sans grands sapins).
Rangée 1, deux étangs côte à côte :
1. En haut à gauche, le petit étang : un ovale un peu bosselé, entouré de neige et de sapins, avec une large ouverture (un chenal de glace magenta) qui sort tout droit par le bord droit, un peu au-dessus du milieu.
2. En haut à droite, le grand étang : un grand ovale large, avec au centre une petite île ronde enneigée portant deux sapins (entourée de glace magenta tout autour), une large ouverture de chenal sur le bord gauche (un peu au-dessus du milieu) et une autre large ouverture de chenal sur le bord droit (un peu au-dessous du milieu).
Rangée 2, centré en bas :
3. L'étang de la lune : un rond presque parfait, calme et dégagé, avec quelques bouleaux blancs et sapins autour, et une large ouverture de chenal sur le bord gauche (un peu au-dessous du milieu).
Aucun personnage, aucune étoile, aucun texte, aucune fêlure, aucun reflet sur le magenta. Une clairière douce et endormie au clair de lune, dans le massif des Vosges / Mille Étangs.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées, lumière froide de lune venant du haut à gauche. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond et glace des étangs : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 16:9.
```

À vérifier : trois étangs bien séparés (2 en haut, 1 en bas) ; la glace est bien un magenta `#ff00ff` pur et uni jusqu'aux ouvertures des chenaux ; le grand étang a bien son île centrale enneigée ; les chenaux sortent bien du bon côté (petit : droite un peu haut ; grand : gauche un peu haut et droite un peu bas ; lune : gauche un peu bas).

### Y2. Les bords des étangs : arbres, congères et Peter sur la rive

```text
Une planche de douze images sur fond magenta, en trois rangées de quatre, bien séparées. C'est une planche de sprites pour un jeu vidéo d'hiver la nuit. Les images sont rangées en grille, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée au sol, aucun décor derrière. Tout est vu de dessus, un peu penché, lumière de lune venant du haut à gauche.
Rangée 1, quatre arbres enneigés :
1. un petit sapin bien rond chargé de neige (#0b1c2c, #143040, #1e4650, neige épaisse #eeeeff, #bcc6ec) ;
2. un grand sapin à trois étages de branches couverts de neige ;
3. un bouleau fin à l'écorce blanche et noire (#d6dcf6, #4a4c5e), aux petites branches nues et givrées ;
4. un duo de deux jeunes sapins serrés et enneigés.
Rangée 2, quatre éléments de berge :
1. une congère ronde et molle de neige tassée (#eeeeff, #d6dcf6, #9eaadc) ;
2. une longue congère allongée, comme une petite crête de neige ;
3. un petit buisson d'hiver couvert de givre et de neige, avec quelques branches brun sombre (#3e2c22) ;
4. un rocher gris bleu (#525c7a, #323a54) coiffé d'un épais coussin de neige blanche (#eeeeff).
Rangée 3, Peter sur la rive (un adulte doux en manteau sombre d'hiver, bonnet ou cheveux bruns, tenant une lanterne de laiton allumée à bout de bras, dont le verre brille d'un jaune doré chaud #ffc860, #fff4b0) :
1. Peter vu de face (tourné vers le bas), la lanterne levée ;
2. Peter vu de dos (tourné vers le haut), la lanterne tenue sur le côté ;
3. Peter vu de profil vers la droite, la lanterne tendue devant lui ;
4. Peter vu de profil vers la gauche, la lanterne tendue devant lui.
Même taille pour les quatre poses de Peter. Aucun personnage effrayant : Peter a une silhouette calme et rassurante, bien visible grâce à sa lanterne chaude.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images en grille 3 × 4, aucune collée à une autre ; les sapins, le bouleau et les congères dans les mêmes teintes froides que Y1 ; la lanterne de Peter bien jaune doré chaud (`#ffc860`, `#fff4b0`) sans halo flou (le jeu dessine la lueur).

### La conversion

Les deux planches se rangeront dans `assets/sources/` puis se découperont dans `assets/etangs/couches.json` (par `npm run couches -- assets/etangs/couches.json`, avec une palette commune aux étangs `assets/etangs/etangs.palette.json` gardant le blanc `#eeeeff` et au moins huit teintes chaudes pour les étoiles et la lanterne). L'intégration à l'écran se fera à la session N8.


## Z. Les étangs en isométrique (20 décembre 2026)

Demandé par Mathieu le 20 décembre 2026 : « Ça ne ressemble pas à Spindizzy Worlds. C'est de l'isométrique en 2D. » Les étangs se refont en **vue isométrique** : un petit monde de cases en losange, à plusieurs hauteurs, avec des pentes, posé dans la nuit. Le design : [etangs.md](etangs.md).

**Ce que le jeu fait lui-même.** La forme exacte des cases (losanges de 32 × 16 pixels, marches de 8 pixels), les pentes, le ciel, la lune, les étoiles à ramasser, la neige qui tombe, les lueurs, les traits des patins. Gemini ne dessine donc **pas de cases en losange** : il dessine des **matières** à plat (des carrés), et le jeu les pose sur ses cases. C'est la seule façon d'avoir des cases exactes.

**Ce que Gemini dessine.** Une maquette pour fixer le ton (Z0, pas dans le jeu), les matières (Z1), le décor posé sur les cases (Z2), Peter et l'enfant vus en isométrique (Z3).

Ce que l'enfant reçoit ici : le droit de jouer, pour rien, dans un petit monde de neige qui ressemble à un jouet. Peter veille avec sa lanterne. Rien ne doit faire peur : pas de vide noir sous les cases, pas de piège, pas d'eau sombre.

**Les couleurs des étangs** (à écrire telles quelles, Nano Banana les respecte) :

| Matière | Teintes |
| --- | --- |
| Glace | `#10264a`, `#1d3f7a`, `#24508f`, `#2e63a6`, `#3a78bc`, `#5a98d4`, `#8cc0ec`, `#c8e4fa` |
| Neige | `#eeeeff`, `#dde4f6`, `#c6d0ec`, `#aab8e0`, `#8e9cc8`, `#6c7cb8` |
| Bois du ponton | `#4e3018`, `#6e4626`, `#8a5a32`, `#a8723f`, `#c89058` |
| Pierre | `#323a54`, `#48546f`, `#5f687c`, `#737d92`, `#8a94a8`, `#a8b0c2` |
| Terre gelée | `#2a2438`, `#3a3048`, `#4a3e58` |
| Lumières chaudes (lanterne, fenêtres) | `#ffc860`, `#fff4b0`, `#f5c451`, `#e08a2c` |

| Ordre | Fichier | Sujet | Disposition | Format | Image à joindre | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Z0 | `etangs-iso-maquette-gemini.jpg` | une maquette d'un tableau, pour le ton | une seule image | 16:9 | aucune | pas dans le jeu (modèle pour Z1 à Z3) | reçue le 20 décembre ; le dessin par code la suit |
| Z1 | `etangs-iso-matieres-gemini.jpg` | huit matières en carrés : quatre dessus, quatre tranches | 2 rangées de 4 | 16:9 | `etangs-iso-maquette-gemini.jpg` | 32 × 32 chacune | reçue le 20 décembre ; neige, bois, pierre retenus |
| Z2 | `etangs-iso-decor-gemini.jpg` | douze objets posés sur les cases | 3 rangées de 4 | 4:3 | `etangs-iso-maquette-gemini.jpg`, `etangs-bords-gemini.jpg` | de 16 à 32 de haut | reçue le 20 décembre ; onze objets dans le jeu, les roseaux non (à cette taille, un petit feu) |
| Z3 | `etangs-iso-peter-gemini.jpg` | Peter en quatre diagonales, debout et marchant ; l'enfant qui saute et qui file | 3 rangées de 4 | 4:3 | `etangs-iso-maquette-gemini.jpg`, `etangs-bords-gemini.jpg`, `etangs-enfant-gemini.jpg` | Peter 24 de haut, l'enfant 16 | reçue le 20 décembre, dans le jeu |

**L'ordre.** Z0 d'abord. Si Z0 plaît (des cases nettes, l'hiver, la nuit, un air de jouet), Z1, Z2 et Z3, chacune dans une conversation où l'on joint Z0. Si Z0 rate trois fois, faire quand même Z1 à Z3 sans la joindre.

**Le bloc de style** (déjà dans chaque prompt) : pixel art 16 bits d'un jeu Amiga 1200 de 1993, gros pixels nets, tramage ordonné, couleurs vives, la nuit d'hiver au clair de lune, la lumière froide de la lune venant du haut à droite.

### Z0. La maquette d'un tableau

```text
Une capture d'écran imaginaire d'un jeu vidéo Amiga 1200 de 1993, en vue isométrique 2D (losanges 2:1, angle classique des jeux isométriques de l'époque). Un petit monde d'hiver la nuit, posé comme une maquette en blocs au milieu d'un ciel nocturne bleu nuit (#050818, #14204a) piqué d'étoiles, avec une lune ronde et douce en haut à droite.
Le petit monde est fait de cases carrées vues en losange, à plusieurs hauteurs, comme des blocs empilés : au centre, un étang gelé (cases de glace bleu nuit #1d3f7a, #2e63a6, #5a98d4, avec un reflet de lune #c8e4fa), plus bas que ses berges ; tout autour, des berges de neige blanche et bleutée (#eeeeff, #c6d0ec, #8e9cc8) d'une case de haut, dont on voit les tranches (de la terre gelée et des pierres sous la neige, #3a3048, #5f687c) ; derrière, une terrasse plus haute avec une pente de glace qui descend en toboggan vers l'étang ; un ponton de planches de bois (#8a5a32, #a8723f) qui avance sur la glace ; des petits sapins enneigés (#0b1c2c, #143040, #1e4650) et un bouleau blanc sur les berges. On voit les joints entre les cases, comme un quadrillage léger.
Sur la glace, un petit enfant en patins (bonnet rouge, manteau violet, cheveux châtain clair), minuscule, qui glisse en laissant deux traits clairs. Sur la berge, un adulte calme en manteau sombre tient une lanterne allumée d'un jaune doré chaud (#ffc860, #fff4b0) qui éclaire un peu la neige. Quelques étoiles dorées (#f5c451) flottent au-dessus de la glace.
En bas de l'écran, un mince bandeau sombre bleu nuit cerclé d'or, vide, sans aucun texte.
Une atmosphère douce, calme et joyeuse : un jouet de Noël, rien d'effrayant, pas de vide sous les cases (le monde repose sur une épaisse tranche de terre gelée).

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Format paysage 16:9.
```

À vérifier : on reconnaît des cases en losange empilées à plusieurs hauteurs, avec leurs tranches ; l'étang est plus bas que ses berges ; c'est la nuit, la lune est en haut à droite ; rien ne fait peur ; aucun texte.

### Z1. Les matières, en carrés

```text
C'est une planche de textures pour un jeu vidéo. Huit carrés de même taille, rangés en grille, deux rangées de quatre, exactement dans l'ordre demandé, chacun seul dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucun carré ne touche un autre carré ni le bord. Chaque carré est rempli jusqu'à ses bords par sa matière, sans cadre, sans bordure, sans coins arrondis, sans ombre autour, sans perspective. Les bords des carrés sont bien droits.
Rangée 1, quatre dessus de cases, vus strictement de dessus, à plat, comme une photo prise à la verticale :
1. La glace d'un étang gelé, la nuit : bleu nuit profond (#10264a, #1d3f7a, #24508f, #2e63a6), quelques bulles d'air prises dans la glace, deux ou trois fines fêlures claires (#8cc0ec, #c8e4fa), un peu de givre léger. Calme et sombre, pour que des traits de patins clairs s'y voient bien.
2. La neige tassée d'une berge : blanc bleuté (#eeeeff, #dde4f6, #c6d0ec), de petits creux d'ombre bleue (#aab8e0, #8e9cc8), quelques scintillements blancs.
3. Les planches d'un ponton de bois enneigé : cinq planches parallèles, posées de gauche à droite (#6e4626, #8a5a32, #a8723f, #c89058), des fentes sombres (#4e3018), des têtes de clous, un peu de neige dans les fentes (#eeeeff).
4. Des dalles de pierre : quatre dalles carrées en damier, deux claires et deux plus sombres (#5f687c, #737d92, #8a94a8, #a8b0c2), des joints sombres (#323a54), un peu de givre dans les joints.
Rangée 2, quatre tranches de blocs (le côté vertical d'un bloc, vu de face, bien droit) :
5. La tranche d'une berge : en haut, un épais bourrelet de neige arrondi (le quart supérieur du carré, #eeeeff, #c6d0ec, #8e9cc8) ; dessous, de la terre gelée sombre (#2a2438, #3a3048, #4a3e58) avec des pierres rondes prises dedans (#48546f, #5f687c).
6. La tranche d'un bloc de glace épais : bleu translucide (#1b3c6e, #2a5a96, #5a98d4), plus clair en haut (#8cc0ec, #c8e4fa), quelques bulles, plus sombre en bas (#10264a).
7. La tranche du ponton : des planches horizontales de bois (#6e4626, #8a5a32, #a8723f) et un gros poteau rond à gauche, un peu de neige sur le dessus.
8. La tranche d'un muret de pierre : des pierres taillées posées comme des briques (#48546f, #5f687c, #737d92), des joints sombres (#323a54), une fine couche de neige sur le dessus (#eeeeff).
Aucun personnage, aucun objet, aucun texte.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 16:9.
```

À vérifier : huit carrés de même taille, deux rangées de quatre, aucun collé à un autre ; chaque carré rempli jusqu'aux bords, sans cadre ni perspective ; les dessus vus bien à plat ; les tranches bien droites, le haut en haut (la neige du bourrelet en haut du carré 5) ; la glace assez sombre.

### Z2. Le décor posé sur les cases

```text
C'est une planche de sprites pour un jeu vidéo isométrique. Douze images sur fond magenta, rangées en grille, trois rangées de quatre, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée au sol, aucun sol, aucune case, aucun décor derrière. Chaque objet est vu en isométrique, d'en haut à trois quarts, comme posé au centre d'une case en losange, sa base en bas de l'image. Même échelle pour tous. Lumière de lune froide venant du haut à droite.
Rangée 1, les arbres :
1. un petit sapin rond chargé de neige (#0b1c2c, #143040, #1e4650, neige #eeeeff, #bcc6ec) ;
2. un grand sapin à trois étages de branches couverts de neige ;
3. un bouleau fin à l'écorce blanche et noire (#d6dcf6, #4a4c5e), aux petites branches nues et givrées ;
4. une touffe de roseaux gelés, dorés et bruns (#a8723f, #c89058, #6e4626), givrés au bout.
Rangée 2, les choses de la berge :
5. un rocher gris bleu (#525c7a, #323a54) coiffé d'un épais coussin de neige (#eeeeff) ;
6. une souche d'arbre coupée, couverte de neige ;
7. un petit bonhomme de neige souriant, avec une écharpe rouge et des boutons de charbon (doux, pas effrayant) ;
8. une luge d'enfant en bois, posée dans la neige.
Rangée 3, les petites lumières et le reste :
9. un poteau de bois avec une lanterne allumée accrochée, d'un jaune doré chaud (#ffc860, #fff4b0), sans halo flou ;
10. une congère ronde de neige tassée (#eeeeff, #d6dcf6, #9eaadc) ;
11. un petit tas de bûches enneigé ;
12. un buisson d'hiver couvert de givre, quelques baies rouges (#c0303a).
Rien d'effrayant : un monde de Noël doux et calme.

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images en trois rangées de quatre, aucune collée à une autre ; toutes vues de trois quarts d'en haut, à la même échelle ; la lanterne bien jaune doré, sans halo flou (le jeu dessine la lueur) ; le bonhomme de neige souriant.

### Z3. Peter et l'enfant, en isométrique

```text
C'est une planche de sprites pour un jeu vidéo isométrique. Douze images sur fond magenta, rangées en grille, trois rangées de quatre, exactement dans l'ordre demandé, chacune seule dans sa case. De larges bandes de magenta les séparent (au moins un vingtième de la largeur de l'image) : aucune image ne touche une autre image ni le bord. Aucune ombre portée au sol, aucun sol, aucun décor derrière. Tout est vu en isométrique, d'en haut à trois quarts. Lumière de lune froide venant du haut à droite. Dans chaque rangée, même taille et même ligne de pieds.
Rangée 1, Peter debout (le même adulte que l'image jointe : un homme doux en manteau d'hiver sombre bleu nuit, écharpe verte, bonnet ou cheveux bruns raides, qui tient une lanterne de laiton allumée d'un jaune doré chaud #ffc860, #fff4b0) :
1. tourné vers le bas à droite ;
2. tourné vers le bas à gauche ;
3. tourné vers le haut à droite (on voit son dos et un peu son profil) ;
4. tourné vers le haut à gauche.
Rangée 2, Peter qui marche, une jambe en avant, la lanterne qui se balance un peu, dans les mêmes quatre directions et le même ordre.
Rangée 3, l'enfant en patins (le même enfant que l'image jointe : bonnet rouge, manteau violet, cheveux châtain clair, patins à glace), deux fois plus petit que Peter :
9. il saute de joie, bras écartés, vu de face ;
10. il saute de joie, bras écartés, vu de dos ;
11. il file, accroupi sur ses patins, les bras en arrière, tourné vers le bas à droite ;
12. il file, accroupi sur ses patins, les bras en arrière, tourné vers le bas à gauche.
Des silhouettes calmes et joyeuses, rien d'effrayant. La lanterne sans halo flou (le jeu dessine la lueur).

Pixel art 16 bits, comme un jeu Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné. Couleurs vives et saturées. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune marque, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation. Format paysage 4:3.
```

À vérifier : douze images en trois rangées de quatre ; Peter ressemble à celui de l'image jointe, la même taille dans les huit poses ; les quatre directions sont bien des diagonales (pas de face ni de profil plein) ; l'enfant deux fois plus petit, joyeux ; aucune image collée à une autre.

### La conversion

Pour Claude, à la réception. Les matières (Z1) se découpent par `npm run couches -- assets/etangs/iso-couches.json` (fait le 20 décembre : huit zones prises à l'intérieur des carrés, palette de 56 couleurs, `assets/etangs/iso.palette.json`). Retenu à l'œil : la neige, le bois et la pierre ; la glace de Gemini répétait sa fêlure sur chaque case, elle reste au code (`MATIERES_CHOISIES`, `src/etangs/rendu.ts` ; `?matieres=toutes` pour la revoir). Le décor (Z2) se découpe par `npm run couches -- assets/etangs/iso-decor-couches.json` (fait le 20 décembre : trois rangées de quatre, chaque objet à sa hauteur, sa propre palette de 72 couleurs, `assets/etangs/iso-decor.palette.json`, pour que le bois reste brun et la neige bleutée). Le bonhomme et la congère reçoivent un fin cerne bleuté, pour ne pas se perdre sur la neige ; la lanterne du poteau allume une lueur chaude, un effet calculé. Peter et l'enfant (Z3) se découpent par `npm run couches -- assets/etangs/iso-personnages-couches.json` (fait le 20 décembre : Peter en 24 de haut, l'enfant en 17, leur propre palette de 64 couleurs, `assets/etangs/iso-personnages.palette.json` ; la palette de la marche les rendait ternes, bordés de rouge). Le jeu trouve seul la flamme de la lanterne dans chaque image de Peter, pour y poser la lueur. Pour mémoire, les noms : les matières en 32 × 32 (`iso-glace`, `iso-neige`, `iso-bois`, `iso-pierre`, `iso-tranche-berge`, `iso-tranche-glace`, `iso-tranche-bois`, `iso-tranche-pierre`), le décor à sa hauteur de jeu, Peter en 24 de haut, l'enfant en 16, sur la palette des étangs. Le jeu prend chaque image dès qu'elle est là ; une image qui manque laisse le dessin fait par code.

## AA. Le nouvel écran titre (21 décembre 2026)

Demandé par Mathieu le 21 décembre 2026. L'écran titre d'aujourd'hui reprend la fenêtre de l'intro, le givre et le titre écrits par le code : son esthétique fait trop « calculée », sa palette surtout. Il est remplacé par une image peinte, dans le style du cadre de la ville (partie R). L'intro ne change pas : un fondu mène de sa fenêtre givrée au nouvel écran. Le chantier entier : [PLAN_ECRAN_TITRE.md](../PLAN_ECRAN_TITRE.md).

Ce que l'enfant reçoit ici : une chambre chaude, un bois doré autour de la nuit froide, l'appui où l'on pose les coudes pour regarder dehors. La buée dit qu'il fait bon dedans. Pas de neige sur le bois, pas de givre : on est dedans, au chaud.

Gemini peint tout, sauf ce qui doit pouvoir changer : le titre (encore provisoire) est un logo à part, et le menu est écrit par le code dans une plaque laissée vide.

**Les couleurs.** Celles du cadre de la ville, écrites en codes dans le prompt : Nano Banana 3 les respecte.

- le bois, du plus sombre au plus clair : `#490900`, `#7c1f00`, `#884300`, `#bd4d15` ;
- l'or des moulures et des étoiles : `#e29e19`, `#fec71b`, `#fccc36` ;
- le houx : feuilles `#00491b`, `#1f4a2a`, `#3f7a3a`, baies `#cd2304` ;
- la plaque du menu : `#0b053a`, `#21164d` ;
- la buée : `#eeeeff`, `#bbccff`.

| Ordre | Fichier | Sujet | Format | Taille dans le jeu | État |
| --- | --- | --- | --- | --- | --- |
| AA1 | `ecran-titre-gemini.jpg` | l'écran entier : la chambre, la fenêtre sculptée, la buée, la ville la nuit, la plaque vide de l'appui | 16:9 | 456 × 256 | reçue (21 décembre 2026) ; convertie (`--vote 1`) ; dans le jeu (branche `ecran-titre`) |
| AA2 | `ecran-titre-logo-gemini.jpg` | le logo « THIS OLD DREAM », sur magenta | 4:1 | 260 de large | reçue au 2e essai (21 décembre 2026) ; découpée en 12 lettres ; dans le jeu (branche `ecran-titre`) |

Joindre à AA1, dans cet ordre : le cadre de la ville (`assets/sources/ville-interface-cadre-gemini-16x9.jpg`), puis la vue sur Saarburg (`assets/sources/fenetre-vue-canva-16x9.jpg`). Joindre AA1 à AA2.

### AA1. L'écran entier

```text
Une image d'écran titre de jeu vidéo, en pixel art. On est dans une chambre d'enfant chaude, la nuit de Noël, et l'on regarde dehors par une grande fenêtre. La fenêtre remplit toute l'image, d'un bord à l'autre, vue parfaitement de face, sans perspective.

Le bois de la fenêtre : reprendre exactement le bois sculpté, les moulures dorées, le houx et la façon de dessiner de la première image jointe (le cadre d'un écran de jeu), mais pas sa disposition. Un bois chaud de vieille maison à colombages d'Allemagne : brun rouge (#7c1f00, #884300, #bd4d15), creux très sombres (#490900), arêtes et moulures dorées qui brillent (#e29e19, #fec71b), sculpté de rinceaux, de branches de sapin, de feuilles de houx (#00491b, #1f4a2a, #3f7a3a) avec leurs baies rouges (#cd2304), et de petites étoiles dorées. Pas de neige sur le bois : on est dedans, au chaud.

La disposition :
- un cadre de bois épais et sculpté tout autour de l'image ;
- trois grands carreaux côte à côte : celui du milieu est le plus large (environ deux cinquièmes de la largeur), ceux des côtés sont plus étroits ; entre eux, deux montants sculptés de houx et d'étoiles ;
- en bas, sur toute la largeur, l'appui intérieur de la fenêtre, en bois sculpté, haut d'un cinquième de l'image : c'est là qu'un enfant pose les coudes pour regarder dehors. Au milieu de l'appui, une longue plaque vide et lisse, bleu nuit (#0b053a, #21164d), bordée d'un filet doré, sur les deux tiers de la largeur et la moitié de la hauteur de l'appui. Elle reste entièrement vide : on y écrira ;
- sur l'appui, à gauche de la plaque, une petite bougie allumée dans un bougeoir de laiton ; à droite de la plaque, un brin de houx.

Derrière les vitres, la même ville que la deuxième image jointe, la nuit, vue de cette fenêtre : une petite ville d'Allemagne sous la neige, ses maisons à colombages aux fenêtres allumées d'un jaune chaud, une cascade au milieu qui tombe entre les maisons sous un pont de pierre, un grand sapin de Noël illuminé suspendu au-dessus de la cascade, un château sur la colline à droite, un ciel bleu nuit étoilé. Le haut des trois carreaux, sur un bon tiers de leur hauteur, reste un ciel calme, bleu nuit profond, avec seulement quelques petites étoiles : rien d'important n'y est, on y posera le titre du jeu.

La buée : dans le coin de chaque carreau, un peu de buée douce, blanc bleuté (#eeeeff, #bbccff), dense dans le coin, qui s'efface vers le milieu du carreau, avec deux ou trois gouttes qui ont coulé. Pas de givre, pas de cristaux, pas de dentelle de glace : seulement l'haleine chaude de la pièce sur la vitre froide. Le milieu des carreaux reste net : on voit bien la ville.

Pixel art 16 bits, comme un jeu d'aventure Amiga 1200 de 1993. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : tramage ordonné, ombrage en trois ou quatre paliers. Dans la pièce, la lumière chaude de la bougie et d'une lampe, qui vient d'en bas à gauche sur le bois ; dehors, la lumière froide de la lune. Couleurs vives et saturées, fort contraste entre le bois chaud et la nuit bleue. Aucun texte, aucune lettre, aucun chiffre, aucun logo, aucune signature. Format paysage 16:9.
```

À vérifier : trois carreaux, le plus large au milieu ; le bois sculpté et doré, comme sur la première image jointe ; la cascade, le sapin suspendu et le château bien visibles derrière les vitres ; le haut des carreaux calme, sans rien d'important ; la buée seulement dans les coins, sans givre ; la plaque de l'appui entièrement vide, bleu nuit uni ; la bougie allumée ; aucun texte. Une image qui fait froid ou triste est ratée, même belle.

### AA2. Le logo

```text
Le titre d'un jeu vidéo, en pixel art : les mots THIS OLD DREAM, exactement ces trois mots, en lettres capitales, sur une seule ligne, et rien d'autre. Des lettres épaisses et rondes, sculptées dans un bois doré comme les moulures de l'image jointe : or chaud (#fec71b, #fccc36), arêtes claires (#fff4b0) en haut à gauche, ombre brun rouge (#7c1f00) en bas à droite, et un contour sombre (#490900) tout autour, pour qu'elles se lisent sur un ciel de nuit. Un petit brin de houx, deux feuilles vertes (#1f4a2a, #3f7a3a) et deux baies rouges (#cd2304), posé sur le haut du O de OLD. Les lettres sont bien séparées les unes des autres. Dans le style des logos de jeux Amiga de 1993.

Pixel art 16 bits. Gros pixels carrés bien nets, contours francs, aucun lissage, aucun flou, aucun dégradé doux : ombrage en trois ou quatre paliers. Lumière d'en haut à gauche. Couleurs vives et saturées. Aucun autre mot, aucune lettre en plus, aucune signature. Fond : un aplat magenta pur #ff00ff, uni, sans aucune variation, sans ombre portée. Format paysage 4:1.
```

À vérifier : THIS OLD DREAM écrit juste, lettre par lettre, et rien d'autre ; aucune lettre ne touche sa voisine (le script les découpe une à une) ; le contour sombre tout autour ; le magenta uni. Après trois essais ratés, ne pas insister : Mathieu ou Claude le feront dans Canva.

### Ce qui a été reçu, et la conversion

- **AA1** (`ecran-titre-gemini.jpg`) : premier essai retenu parmi trois (les essais 2 et 3 avaient une plaque trop basse, 18 px au lieu de 26 px). Converti par `npm run images -- assets/sources/ecran-titre-gemini.jpg assets/ecran-titre/ecran --largeur 456 --vote 1` : la réduction par vote est nettement plus nette que la moyenne à la taille du jeu (200 couleurs dont 70 chaudes). Le logo se pose en haut du cadre (`y = 0`), laissant le sapin suspendu et le château dégagés.
- **AA2** (`ecran-titre-logo-gemini.jpg`) : deuxième essai retenu (lettres plus nettes et lisibles, orthographe exacte, houx sur le O). Les contours sombres de lettres voisines se frôlaient ; `scripts/lettres.mjs` a été étendu pour gérer les logos sur une seule ligne et séparer les contours à partir des cœurs dorés des 12 lettres. Converti en `assets/ecran-titre/lettre-00.png` à `lettre-11.png` (260 × 48, 40 couleurs).

## AB. Les séquences de la narration (21 décembre 2026)

Demandé par Mathieu le 21 décembre 2026 ([PLAN_NARRATION.md](../PLAN_NARRATION.md), [docs/sequences.md](sequences.md)). Des grandes images peintes, dans l'esprit des intros de l'Amiga (Wolfchild, Premiere, Lionheart : jamais leurs images ni leurs noms), posées dans une bande cinémascope de 168 pixels de haut. Couleurs éclatantes, cadrage cinéma. La chambre, le chat et le poste gardent le dessin de `assets/chambre/`, `assets/ville/` et `assets/sources/hub-poste-gemini.jpg`. Le poste a partout le même dessin. Le chat ne fait jamais peur.

| Ordre | Lot | Fichier source (`assets/sources/sequences/`) | Sortie (`assets/sequences/`) | Format | Taille | État |
| --- | --- | --- | --- | --- | --- | --- |
| AB1 | G1 | `chat-planche-gemini.jpg` | `chat/` (12 poses + `planche.png`) | 4:3 | ≤ 48 × 48 par pose | reçue (21 déc. 2026) |
| AB2 | G2 | `arrivee-oeil-gemini.jpg` | `arrivee/oeil.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB3 | G2 | `arrivee-chambre-gemini.jpg` | `arrivee/chambre.png` | 16:9 | 600 × 168 | reçue (21 déc. 2026) |
| AB4 | G2 | `arrivee-poste-gemini.jpg` | `arrivee/poste.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB5 | G3 | `retours-etangs-gemini.jpg` | `retours/etangs.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB6 | G3 | `retours-plaine-gemini.jpg` | `retours/plaine.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB7 | G3 | `retours-evasion-gemini.jpg` | `retours/evasion.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB8 | G4 | `fin-coeur-gemini.jpg` | `fin/coeur.png` | 16:9 | 456 × 168 | reçue (21 déc. 2026) |
| AB9 | G4 | `fin-chambre-lumiere-gemini.jpg` | `fin/chambre-lumiere.png` | 16:9 | 600 × 168 | en attente (quota Gemini dépassé le 21 déc. 2026) |
| AB10 | G4 | `fin-mains-gemini.jpg` | `fin/mains.png` | 16:9 | 456 × 168 | en attente (quota Gemini dépassé le 21 déc. 2026) |
| AB11 | G4 | `fin-saarburg-gemini.jpg` | `fin/saarburg.png` | 16:9 | 456 × 168 | en attente (quota Gemini dépassé le 21 déc. 2026) |

### AB1. La planche du chat (`chat/planche`, lot G1)

Références jointes : `assets/sources/ville-chat-gemini.jpg`, `assets/sources/chat-peluche.jpg`.

```text
Une planche de douze lutins en pixel art 16 bits, style jeu d'aventure Amiga 1200 de 1993, représentant exactement le même vieux chat en peluche gris anthracite des deux images jointes : pelage gris anthracite un peu usé, une oreille légèrement recousue, museau et bande frontale gris clair, plastron blanc avec une petite couture en forme de cœur au milieu de la poitrine, pattes blanches, grands yeux jaunes doux et bienveillants (jamais effrayants), queue touffue gris anthracite. Contour noir net d'un pixel autour de chaque chat, couleurs vives et franches, ombrage simple en trois paliers, aucun flou, aucun lissage.

Disposition stricte : douze petits chats bien séparés et espacés les uns des autres, alignés en exactement 3 rangées horizontales de 4 poses, avec de larges marges vides magenta entre chaque chat (aucun chat ne touche son voisin, aucun cadre, aucune grille, aucune ligne de sol, aucune ombre portée, aucun texte, aucune lettre, aucun chiffre, aucune étiquette).

Rangée 1 (en haut, de gauche à droite) :
1. Assis de face, les deux yeux jaunes doux ouverts, petite couture sombre en forme de cœur vide sur le plastron blanc, queue droite dressée derrière à droite.
2. Assis de face, les deux yeux fermés doucement en arc apaisé, cœur vide sombre sur la poitrine, queue droite.
3. Assis de face, corps droit, tête tournée doucement vers la gauche, yeux ouverts regardant à gauche, cœur vide sombre.
4. Assis de face, corps droit, tête tournée doucement vers la droite, yeux ouverts regardant à droite, cœur vide sombre.

Rangée 2 (au milieu, de gauche à droite) :
5. Assis de trois quarts tourné vers la droite, regard doux, cœur vide sombre partiellement visible, queue dressée.
6. Assis vu de dos, oreilles et nuque grises visibles, queue dressée bien centrée derrière.
7. Couché en rond paisiblement en boule, yeux fermés doucement, queue enroulée contre le flanc.
8. Assis de face, un seul œil doucement ouvert et l'autre œil fermé, cœur vide sombre, expression tendre.

Rangée 3 (en bas, de gauche à droite) :
9. Assis de face, yeux doux ouverts, cœur vide sombre, queue penchée vers la gauche.
10. Assis de face, yeux doux ouverts, cœur vide sombre, queue courbée en crochet vers la droite.
11. Assis de face, yeux doux ouverts, la couture en forme de cœur sur le plastron brille à demi d'une douce lueur dorée (#ffcc22).
12. Assis de face, regard très doux et apaisé, la couture en forme de cœur sur le plastron rayonne pleinement d'or chaud et lumineux (#ffcc22, #ffe066, #fff4b0) avec un léger éclat doré autour du cœur.

Fond : un aplat magenta pur #ff00ff parfaitement uni et uniforme partout entre et autour des douze poses, sans aucun dégradé, sans ombre sous les pattes, sans damier. Format paysage 4:3.
```

### AB2. L'œil du chat (`arrivee/oeil`, lot G2)

Références jointes : `assets/sources/ville-chat-gemini.jpg`, `assets/sources/chat-peluche.jpg`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,100,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout le sujet important (le visage du chat et les mains) est placé dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande de cinéma 2,7:1.

Très gros plan cinéma doux et émouvant sur le visage du vieux chat en peluche gris anthracite des deux images jointes : pelage gris anthracite un peu usé, une oreille légèrement recousue, museau et bande frontale gris clair, deux grands yeux jaunes doux, calmes et bienveillants bien ouverts (jamais effrayants, pas de lueur menaçante dans le noir). Il est tenu délicatement entre les deux mains nues d'un homme adulte (poignets de manteau bleu nuit).

Éclairage chaud d'une bougie hors champ venant de la droite, qui caresse le pelage gris et le dos des mains d'un léger reflet doré (#ffcc22, #ffe066), contre le fond sombre et doux d'une vieille chambre boisée bleu nuit profond. Couleurs éclatantes, tramage ordonné Amiga 1200, ombrage riche en quatre ou cinq paliers, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB3. La chambre grise (`arrivee/chambre`, lot G2)

Références jointes : `assets/sources/hub-chambre-canva.png`, `assets/chambre/regard-0.png`.
Conversion : `--largeur 600 --hauteur 168 --cadre "0,175,1344" --total 200 --chaudes 30 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image panoramique peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Composition cinémascope extrêmement large : TOUTE la scène importante (les deux lits, les tables de chevet, les lampes, le coffre, la fenêtre centrale avec la balançoire, les deux affiches, l'armoire, et le bord du tapis) tient dans la bande horizontale médiane de l'image, car le haut du plafond et le bas du premier plan seront rognés pour faire une bande 3,5:1 qui glissera lentement de gauche à droite.

On reprend exactement la chambre d'enfant des images jointes, vue du seuil en un large panorama intérieur :
- à gauche, le lit d'enfant à la couette étoilée, la table de chevet avec sa lampe éteinte, l'affiche de la fusée au mur ;
- au centre, le coffre à jouets en bois sous la grande fenêtre fermée à quatre carreaux (guirlande de Noël éteinte et rideaux autour) ;
- à droite, la deuxième table de chevet et lampe éteinte, le lit d'enfant à la couette étoilée entièrement VIDE (NE PAS dessiner de chat sur le lit : il sera posé par le code !), l'affiche du dinosaure au mur, et la grande armoire en bois tout à droite ;
- devant, le parquet et le tapis rond.

Choix de couleurs capital : TOUTE la chambre (murs, lits, couettes, affiches, bois, tapis, lampes, guirlande, rideaux) est entièrement en NIVEAUX DE GRIS doux et argentés (noir et blanc mélancolique mais lisible et finement nuancé). SEULE la vue par la fenêtre centrale est en COULEURS ÉCLATANTES : la nuit de Noël bleu roi profond étoilée, la neige bleutée et blanche (#eeeeff) sur le parc, la balançoire à deux sièges, et les résidences aux fenêtres chaudes dorées (#ffcc22, #ffe066) au loin.

Pixel art 16 bits finement peint, tramage ordonné Amiga 1200, fort contraste poétique entre la chambre grise silencieuse et la nuit colorée derrière la vitre, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB4. Le poste radio (`arrivee/poste`, lot G2)

Références jointes : `assets/sources/hub-poste-gemini.jpg`, `assets/sources/ville-chat-gemini.jpg`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,120,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (le poste radio, le chat, les mains qui approchent) est regroupé dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour faire une bande 2,7:1.

Gros plan cinéma chaleureux et tendre :
- au centre gauche, posé sur le coffre en bois devant la fenêtre de nuit enneigée (guirlande de Noël douce en arrière-plan flou), EXACTEMENT le poste radio d'enfant de la première image jointe : boîtier plastique crème debout avec grande poignée en haut, façade bleue à lames horizontales, cadran sombre horizontal à traits blancs fins et aiguille rouge (aucune lettre ni chiffre ni marque), deux curseurs orange en haut, micro bleu posé à côté avec son fil noir en spirale ;
- juste à droite du poste, assis sur le coffre et regardant doucement vers le poste de trois quarts, le vieux chat en peluche gris anthracite de la deuxième image jointe : oreille légèrement recousue, bande frontale et plastron blancs avec une petite couture sombre en forme de cœur vide au milieu de la poitrine, yeux jaunes doux et paisibles (jamais effrayants) ;
- venant d'en bas à gauche, les deux mains nues d'un adulte (manches bleu nuit) qui s'avancent délicatement vers la poignée du poste pour le prendre.

Lumière ambrée douce qui commence à poindre dans le cadran du poste (#ffcc22, #ffe066) face au bleu nuit enneigé dehors. Pixel art 16 bits richement peint, tramage ordonné Amiga 1200, couleurs éclatantes, aucun flou, aucun texte, aucune lettre, aucun chiffre, aucune marque, aucune signature. Format paysage 16:9.
```

### AB5. Le retour des étangs (`retours/etangs`, lot G3)

Références jointes : `assets/sources/hub-chambre-canva.png`, `assets/chambre/regard-1.png`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,220,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Vue rapprochée basse dans la chambre d'enfant des images jointes, par une nuit claire étoilée (la lune et la neige du parc se voient doucement par la fenêtre au fond).
- Au premier plan centre-gauche, posé sur le tapis rond arc-en-ciel aux couleurs éclatantes sur le parquet en bois chaud (en couleur), une toupie en métal peinte (rouge vif, or, bleu ciel) tourne encore tout doucement, légèrement inclinée.
- TRÈS IMPORTANT : à DROITE sur le tapis, laisser un large espace vide bien dégagé sur le tapis (NE PAS DESSINER DE CHAT NI D'ANIMAL nulle part dans l'image : le chat sera ajouté par le code).
- En arrière-plan, la pièce reprend les meubles des images jointes : le coffre, les deux lits, le papier peint et les jouets pas encore revenus (le dinosaure et la navette) restent en niveaux de gris doux argentés, seule la fenêtre de nuit claire avec la lune, le parquet chaud, le tapis rond et la toupie sont en couleurs vives et chaleureuses.

Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB6. Le retour de la plaine (`retours/plaine`, lot G3)

Références jointes : `assets/sources/hub-chambre-canva.png`, `assets/sources/hub-jouets-canva.png`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,220,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Vue rapprochée chaleureuse de la chambre d'enfant des images jointes, à L'AUBE (par la fenêtre centrale au fond, le ciel est violet, rose et orange doux sur le parc enneigé, les fenêtres des résidences éteintes).
- Sur le tapis rond arc-en-ciel, à gauche du centre, le jouet dinosaure vert au long cou portant sa capsule argentée à bulle de verre (identique à la deuxième image jointe) est paisiblement COUCHÉ sur le ventre, endormi, les yeux fermés.
- Les deux petites lampes de chevet de la chambre sont ALLUMÉES d'une douce et chaude lumière dorée (#ffcc22, #ffe066) qui réchauffe le bois et les murs proches.
- TRÈS IMPORTANT : à DROITE sur le tapis à côté du dinosaure couché, laisser un espace vide bien dégagé (NE PAS DESSINER DE CHAT NI D'ANIMAL nulle part dans l'image : le chat sera posé par le code).
- En couleur vive : le parquet, le tapis, la toupie, le coffre, le dinosaure, les deux lampes allumées et la fenêtre à l'aube. Le lit de gauche, les rideaux et la navette spatiale restent plus ternes ou en niveaux de gris.

Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, ambiance apaisante et rassurante, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB7. Le retour de l'évasion (`retours/evasion`, lot G3)

Références jointes : `assets/sources/hub-chambre-canva.png`, `assets/sources/hub-jouets-canva.png`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,120,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Vue cinéma rapprochée sur la fenêtre centrale de la chambre d'enfant des images jointes, au MATIN DE NOËL (derrière les carreaux fermés, un ciel bleu clair lumineux, un soleil bas d'hiver rayonnant, de longues ombres bleutées sur le parc enneigé et la balançoire à deux sièges).
- Posée sur le rebord intérieur en bois de la fenêtre, côté GAUCHE, exactement la navette spatiale blanche aux ailes delta et canons orange vif de la deuxième image jointe, le nez gris tourné vers la fenêtre ensoleillée comme prête à s'envoler.
- TRÈS IMPORTANT : à DROITE sur le large rebord en bois (ou le dessus du coffre collé juste dessous), laisser un espace vide bien dégagé face à la fenêtre lumineuse (NE PAS DESSINER DE CHAT NI D'ANIMAL nulle part dans l'image : le chat assis de dos sera ajouté par le code).
- La chambre est presque toute en couleurs vives : papier peint crème chaud à petits motifs, affiche de la fusée à gauche, bois du coffre et de la fenêtre, navette blanche, soleil d'hiver ; seuls les rideaux verts et la guirlande tout autour restent encore un peu gris et éteints.

Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, lumière dorée du matin de Noël, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB8. Le cœur du chat (`fin/coeur`, lot G4)

Références jointes : `assets/sources/ville-chat-gemini.jpg`, `assets/sources/chat-peluche.jpg`.
Conversion : `--largeur 456 --hauteur 168 --cadre "0,145,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (le visage du chat, sa poitrine, les mains tenant la sphère de lumière) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Gros plan cinéma extrêmement doux, chaleureux et émouvant :
- au centre, vu de face, le vieux chat en peluche gris anthracite des deux images jointes : oreille recousue, bande frontale et plastron blanc, yeux jaunes très doux, apaisés et confiants (jamais effrayants), la petite couture en forme de cœur sur sa poitrine est entrouverte, prête à recevoir la lumière ;
- juste devant et légèrement au-dessus de son cœur, les deux mains nues d'un adulte (poignets de manteau bleu nuit) posées en coupe tiennent délicatement une sphère rayonnante de lumière dorée et blanche (#fff4b0, #ffe066, #ffcc22), chaude comme un petit soleil de Noël.

La lumière dorée éclaire doucement le poil gris du chat, les plis des mains et fait briller la chambre en arrière-plan d'un doux halo bleu nuit et or. Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, couleurs éclatantes, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB9. La chambre inondée de lumière (`fin/chambre-lumiere`, lot G4 — en attente, quota bloqué)

Références jointes : `assets/sources/hub-chambre-canva.png`, `assets/chambre/regard-3.png`.
Fichier source attendu : `assets/sources/sequences/fin-chambre-lumiere-gemini.jpg`.
Conversion prévue : `npm run images -- assets/sources/sequences/fin-chambre-lumiere-gemini.jpg assets/sequences/fin/chambre-lumiere --largeur 600 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image panoramique peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Composition cinémascope extrêmement large : TOUTE la scène importante (les deux lits, les tables de chevet, les lampes, le coffre, la fenêtre centrale avec la balançoire au soleil, les affiches, l'armoire, le tapis et les jouets) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront rognés pour faire une bande 3,5:1 qui glissera lentement.

On reprend exactement la chambre d'enfant des images jointes, vue en large panorama intérieur, AU MATIN DE NOËL, INONDÉE DE LUMIÈRE ET DANS TOUTES SES COULEURS ÉCLATANTES :
- par la grande fenêtre centrale, un ciel bleu clair radieux, le soleil bas d'hiver rayonnant sur la neige étincelante du parc, la balançoire à deux sièges et les résidences ;
- la guirlande de Noël autour de la fenêtre est allumée de lumières multicolores et dorées, les deux lampes de chevet diffusent un halo d'or chaud ;
- les deux lits étoilés bleu vif (à gauche) et rouge vif (à droite), les affiches de la fusée et du dinosaure, le papier peint crème chaud, le parquet brillant, le grand tapis arc-en-ciel avec la toupie et le dinosaure vert qui dort, la boule à neige et le petit poste radio crème et bleu sur le coffre, la navette spatiale blanche sur le rebord de la fenêtre ;
- assis sur le lit de droite, le vieux chat en peluche gris anthracite rayonne doucement d'une petite lumière dorée sur le cœur de sa poitrine, baignant toute la chambre d'un sentiment de paix, de chaleur et de joie.

Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, couleurs éclatantes et saturées, rayons de soleil dorés dans la pièce, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB10. Les mains qui tiennent la feuille (`fin/mains`, lot G4 — en attente, quota bloqué)

Références jointes : `assets/sources/main-lettre-canva.png`, `assets/sources/hub-chambre-canva.png`.
Fichier source attendu : `assets/sources/sequences/fin-mains-gemini.jpg`.
Conversion prévue : `npm run images -- assets/sources/sequences/fin-mains-gemini.jpg assets/sequences/fin/mains --largeur 456 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (les deux mains et la feuille tenue) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Gros plan cinéma chaleureux et paisible : les deux mains nues d'un homme adulte (poignets de manteau bleu nuit, inspirées de la première image jointe mais sans gants, peau chaude éclairée par le matin) tiennent délicatement par les bords une feuille de cahier d'écolier un peu froissée, papier crème (#f3ecd6) avec de fines lignes horizontales bleu pâle et une marge verticale rouge. La feuille est ENTIÈREMENT VIERGE : aucun texte, aucune lettre, aucun mot, aucun dessin, aucune signature (le jeu tracera la lettre par le code).

En arrière-plan, hors de la mise au point en gros pixels doux et tramés, la chambre d'enfant chaude baignée de la lumière dorée du matin de Noël. Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, lumière rassurante et douce, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```

### AB11. Le quai de Saarburg au matin (`fin/saarburg`, lot G4 — en attente, quota bloqué)

Références jointes : `assets/sources/marche-sarre-gemini.jpg`, `assets/sources/marche-pont-gemini.jpg`, `assets/sources/peter-poses-canva.png`.
Fichier source attendu : `assets/sources/sequences/fin-saarburg-gemini.jpg`.
Conversion prévue : `npm run images -- assets/sources/sequences/fin-saarburg-gemini.jpg assets/sequences/fin/saarburg --largeur 456 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0`.

```text
Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (Peter avec son sapin sur le quai, la rivière, la grande maison et sa fenêtre ouverte avec le chat) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

Plan large cinéma lumineux et apaisant sur le quai enneigé de Saarburg (repris des deux premières images jointes : maisons à colombages d'Allemagne, muret de pierre, rivière Sarre qui coule au premier plan bas, pont de pierre et cascade étincelante au fond) AU MATIN CLAIR DE NOËL : ciel bleu pâle et or rose d'hiver, soleil bas doux qui fait scintiller la neige fraîche blanche (#eeeeff) sur les toits et le quai.

- Au premier plan à gauche sur le quai enneigé, Peter (exactement comme la troisième image jointe : manteau bleu nuit, bonnet bordeaux, écharpe verte, pantalon gris, bottes brunes) se relève et reprend son petit sapin de Noël saupoudré de neige sur l'épaule, de profil vers la droite, l'air serein.
- Sur la droite, bien visible dans la bande médiane, la grande maison à colombages en bois brun et crème : les volets de bois d'une grande fenêtre à l'étage sont GRANDS OUVERTS sur la lumière chaude intérieure, et un petit chat gris anthracite (pelage gris, plastron blanc, regard doux) est assis calmement sur le rebord enneigé de la fenêtre, tourné vers la rue.

Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, couleurs éclatantes et fraîches du matin de Noël, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
```



