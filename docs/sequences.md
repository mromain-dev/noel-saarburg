# Les séquences : le storyboard de la narration

Écrit le 21 décembre 2026, d'après les décisions de Mathieu du même jour. Le plan de travail : [PLAN_NARRATION.md](../PLAN_NARRATION.md). L'histoire : [histoire.md](histoire.md).
Ce document est le lien entre les graphismes et la programmation : chaque plan y a son nom, sa taille et ses couches.

## Le style : les intros de l'Amiga

Les modèles donnés par Mathieu : Wolfchild et Premiere (Core Design), Lionheart (Thalion). On reprend leur façon, jamais leurs images ni leurs noms.

- **Une grande image peinte, dans une bande.** L'écran fait 456 × 256. L'image occupe 456 × 168, à 24 pixels du haut. Du noir au-dessus et en dessous.
- **Le texte en bas**, dans le noir : deux lignes au plus, 53 lettres par ligne, en capitales, lettre à lettre.
- **Des fondus par la palette** : du noir, vers le noir, ou par le blanc pour la lumière. Jamais de transparence sur le pixel art.
- **Un lent glissement** : l'image est plus large que l'écran (jusqu'à 600 × 168), ou en deux ou trois couches en parallaxe.
- **Très peu d'animation** : des yeux, une queue, une lueur, la neige, un cycle de couleurs.
- **Des couleurs éclatantes** et un cadrage de cinéma : gros plans, contre-plongées, un seul sujet par image.

## Le chat

- Le chat en peluche de la pièce ([ville.md](ville.md)). Vieux, un peu usé, une oreille cousue. Sur la poitrine, une couture en forme de cœur.
- On ne sait jamais s'il est vivant. Il est assis, immobile. Puis un clignement, la tête qui tourne, la queue qui bouge. Puis une peluche.
- Il est dans chaque séquence. Jamais dans une épreuve (sauf l'image de la défaite de la plaine, où il veille déjà).
- **Son regard montre** : le poste, la fenêtre, le jouet de l'épreuve suivante, puis Peter.
- **Son cœur** : vide au début, la couture est sombre. Une lueur dorée y grandit à chaque épreuve faite. Entière à la fin.
- Il rappelle le grand-père : celui qui reste, qui ne gronde pas, qui attend. Le jeu ne le dit pas.

### Ses lignes (gardées toutes les sept par Mathieu, le 21 décembre 2026)

Il parle peu : sept lignes dans tout le jeu, pas plus d'une par séquence. Il dit « tu ». Il ne nomme ni les ombres, ni la lumière.

| Séquence | La ligne |
| --- | --- |
| S1, l'arrivée | « Tu en as mis, du temps. » |
| S1, devant le poste | « Écoute. Il t'appelle. » |
| S4, après les étangs | « Il a ri. Tu as entendu ? » |
| S5, après la plaine | « Il dort. Parle bas. » |
| S6, après l'évasion | « Encore un peu. Je garde la place. » |
| S8, la fin | « Pose-la là. Doucement. » |
| S8, après la lumière | « Je savais que tu viendrais. » |

Pour après Noël : S2 (le relais), « Il t'entend, maintenant. » ; S3 (le chalet), « Il fait bon. Reste un peu. » ; S7 (le parc) : aucune ligne.

## Comment on entend l'enfant : un seul poste

Décidé par Mathieu le 21 décembre 2026. Pas de talkie-walkie, pas de haut-parleur : un seul objet.

- **Le poste radio de la chambre.** Dans S1, le chat le regarde ; Peter le prend et l'emporte.
- **C'est le même poste à l'avant de chaque voiture**, quelle que soit l'époque, et dans chaque passage. Il a partout le même dessin.
- **Plus Peter approche de 1986, mieux la voix passe.** Rien ne l'explique.
- **On ne montre jamais dans quoi l'enfant parle.** Il parle, le poste l'entend.
- **La voix de l'enfant grésille** : elle ne sort que du poste. Dans les épreuves, ses sons aussi (le souffle, le ronflement, le rire).
- **Le chat parle sans appareil**, sans grésillement. À l'écran, ses lignes ont une autre couleur que celles de l'enfant.

## Le poste : les lignes vérifiées

Vérifié le 21 décembre 2026, ligne par ligne (`src/route/voix.ts`, `src/passage/textes.ts`), contre la nouvelle histoire.

- **Elles collent.** L'enfant guide, prévient, s'inquiète pour Peter. Il ne parle jamais des ombres ni de sa peine. C'est juste : la seconde lettre le dira.
- **« La voiture noire ! Ne la perds pas ! »** (étape 5) : la voiture des ombres, en 1986. Elle reste.
- **« Chez nous, il y avait le poêle. »** (avant le chalet) : « chez nous », c'est le chalet du grand-père, celui qu'il s'imagine. Elle reste.
- **La voix hachée à l'étape 1, nette ensuite** : le chat a mené Peter au poste, et Peter approche. Aucune ligne ne l'explique, et c'est bien.
- **Le fondeur** (la ville) : « J'ai vu des ombres porter un enfant. Je n'ai rien dit. » Un adulte qui a vu et s'est tu : la fin lui donne tout son sens. Elle reste.

Deux retouches, acceptées par Mathieu le 21 décembre 2026, pour que le poste porte aussi le fil de la lumière, sans rien nommer :

| Où | Aujourd'hui | Proposé |
| --- | --- | --- |
| Le début de l'étape 1 | « Tu m'entends ? Suis la route, vite ! » | « Tu m'entends ? Suis la route ! Le chat sait où. » |
| L'arrivée de chaque étape (neuve) | rien | « Là-bas ! Ça brille ! » |
| Avant l'évasion | « C'est toi, en bas ? Je vois tes phares. Monte ! » | inchangée : les phares sont déjà une lumière qui vient. |

Elles restent à écrire dans le code (lot E3).

## L'intro courte, avant le menu (45 secondes)

Aujourd'hui : deux minutes ([storyboard.md](storyboard.md)). L'intro entière reste dans « REVOIR L'INTRO ». Aucune image neuve.

| Plan | Durée | Contenu | Ce qui est coupé |
| --- | --- | --- | --- |
| 1. Le studio | 6 s | Le logo, la fanfare. | Le rappel de « O Tannenbaum ». |
| 2. La marche | 15 s | Du quai au pont. Peter lève les yeux. | L'arrêt devant la fonderie, le début de la rue. |
| 3. La fenêtre | 14 s | La fin de la montée, l'enfant, sa main dans le givre. | L'étoile filante, les fumées. |
| 4. Minuit | 10 s | Trois coups (choisi par Mathieu le 21 décembre 2026), le givre s'illumine, le titre. | Neuf coups. |

La musique de l'intro suit l'image plan par plan (`src/ouverture/musique.ts`) : il lui faut une version courte, faite des mêmes phrases.

## La bouteille courte, avant la ville (30 secondes)

Aujourd'hui : quatre plans et la lettre entière ([bouteille.md](bouteille.md)). Aucune image neuve.

| Plan | Durée | Contenu | Ce qui est coupé |
| --- | --- | --- | --- |
| 1. La bouteille | 8 s | Elle flotte sous le quai ; Peter la tient. | Le sapin posé, la descente au bord de l'eau. |
| 2. La lettre | 22 s | La date. « Au secours ! Des ombres méchantes m'ont enlevé. » Le dessin des ombres. « Par ma fenêtre, je vois une cascade. » Le dessin de la fenêtre. « Venez me chercher, s'il vous plaît ! » | Le chalet, la bouteille : ils se relisent dans l'inventaire. |

Un appui fait défiler plus vite, comme aujourd'hui.

## S1. L'arrivée (après la ville, 25 secondes)

Dans la pièce de la grande maison, Peter prend le chat. Noir, la cloche.

| Plan | Durée | Image (`assets/sequences/arrivee/`) | Ce qui bouge | Texte |
| --- | --- | --- | --- | --- |
| 1. L'œil | 5 s | `oeil` : le chat en très gros plan, dans les mains de Peter. 456 × 168. | Un œil s'ouvre (deux poses). | |
| 2. La chambre | 9 s | `chambre` : la chambre de l'enfant, grise, vue du seuil. 600 × 168, glisse de gauche à droite. Seule la fenêtre est en couleur. | La neige à la fenêtre. Le chat, assis sur le lit, tourne la tête. | « TU EN AS MIS, DU TEMPS. » |
| 3. Le poste | 8 s | `poste` : le poste radio en gros plan, le chat à côté. 456 × 168. | Le cadran s'allume (cycle). La couture du cœur, sombre. Les mains de Peter prennent le poste. | « ÉCOUTE. IL T'APPELLE. » |
| 4. Les phares | 3 s | Blanc : deux phares naissent du cadran. | Fondu par le blanc. | |

Puis la route, étape 1.

## S2 à S7. Les retours (après chaque épreuve, 12 à 15 secondes)

Tous sur le même modèle. Ils remplacent le regard de trois secondes et gardent son fondu des couleurs (`src/passage/regard.ts`).

1. **Le fragment** (4 s) : la dernière image de l'épreuve. La lueur se détache et monte. Fondu par le blanc.
2. **La chambre** (8 s) : la chambre, le chat devant le jouet de l'épreuve. La lueur entre par la fenêtre et se pose sur son cœur, qui brille un peu plus. Les choses de la chambre reprennent leurs couleurs. La ligne du chat.
3. **Le regard** (2 s) : le chat tourne la tête vers le poste. Noir.

| Séquence | Après | Image (`assets/sequences/retours/`) | Le chat | Sa ligne |
| --- | --- | --- | --- | --- |
| S2 | le relais | `relais` : le micro décroché, posé sur le coffre | une patte sur le micro | « IL T'ENTEND, MAINTENANT. » |
| S3 | le chalet | `chalet` : la boule à neige, sa fenêtre dorée | couché contre la boule | « IL FAIT BON. RESTE UN PEU. » |
| S4 | les étangs | `etangs` : la toupie qui tourne encore, sur le tapis | il la suit des yeux | « IL A RI. TU AS ENTENDU ? » |
| S5 | la plaine | `plaine` : le dinosaure couché, les lampes allumées | couché en rond, comme lui | « IL DORT. PARLE BAS. » |
| S6 | l'évasion | `evasion` : la navette sur le rebord de la fenêtre, le matin | assis à la fenêtre, de dos | « ENCORE UN PEU. JE GARDE LA PLACE. » |
| S7 | le parc | `parc` : la fenêtre ouverte, la balançoire au loin | il regarde dehors | aucune |

Chaque image : 456 × 168, la chambre vue de près, à l'heure de sa fenêtre ([hub.md](hub.md), « Les quatre heures »). Ce qui n'a pas encore ses couleurs reste gris.
Pour Noël : S4, S5, S6.

## S8. La fin (après la dernière épreuve, une minute)

| Plan | Durée | Image (`assets/sequences/fin/`) | Ce qui bouge | Texte |
| --- | --- | --- | --- | --- |
| 1. Le cœur | 10 s | `coeur` : les mains de Peter, la lumière entière entre elles ; le chat, de face, la couture ouverte. 456 × 168. | La lumière descend sur le cœur. Le chat ferme les yeux. | « POSE-LA LÀ. DOUCEMENT. » |
| 2. La lumière | 12 s | `chambre-lumiere` : la chambre entière, toutes ses couleurs, le matin. 600 × 168, glisse lente. | Un éclat blanc part du chat et inonde tout. Les ombres, aux coins, se défont en neige. | « JE SAVAIS QUE TU VIENDRAIS. » |
| 3. La lettre | 28 s | `mains` : les mains de l'homme tiennent la feuille, la même. Puis la feuille seule, en vectoriel, comme la première lettre. | L'encre des vieux mots s'efface. Les nouveaux s'écrivent. Deux dessins se tracent. | la seconde lettre |
| 4. Saarburg (gardé par Mathieu le 21 décembre 2026) | 10 s | `saarburg` : le quai, la neige, le matin. Peter reprend son sapin. À la fenêtre de la grande maison, les volets sont ouverts ; un chat sur le rebord. | La neige. Le chat cligne des yeux. | |

Puis le générique.

### La seconde lettre (texte de Mathieu, 21 décembre 2026)

La même feuille, la même date, la même main d'enfant. Elle est adressée à son chat. La signature a coulé, comme la première fois : le nom ne se lit pas.

> Jeudi 25 décembre 1986
>
> Coucou Minou,
>
> Aujourd'hui j'ai eu très peur. Papa et maman ont crié très fort.
> Après ils sont revenus et ils se sont excusés.
> *(dessin : trois bonshommes qui se tiennent par la main)*
> Ça m'a fait plaisir, ils m'ont même emmené manger une glace, c'était chouette.
> *(dessin : une glace à trois boules, et le chat)*
> Depuis ils ont l'air plus gentils ensemble, je crois que ça va aller mieux maintenant.

- Le texte ne se retouche pas sans Mathieu. Les deux dessins et leur place sont proposés.
- « Minou » est le seul nom que le jeu donne au chat, et seulement ici. Dans les séquences, il n'a pas de nom.
- C'est la seule page du jeu qui dit les choses. Elle ne les explique pas : elle les raconte, avec les mots d'un enfant.
- Dans le plan 3 de S8, les vieux mots s'effacent d'abord : « À qui trouvera cette bouteille » devient « Coucou Minou ».

## Les images à faire

| Lot | Image | Taille | Notes |
| --- | --- | --- | --- |
| G1 | `chat/planche` : les poses du chat | 48 × 48 par pose | assis de face, de trois quarts, de dos ; œil ouvert et fermé ; tête tournée à gauche et à droite ; queue (trois poses) ; couché en rond ; cœur vide, à demi, plein. Fond magenta. |
| G2 | `arrivee/oeil`, `arrivee/chambre`, `arrivee/poste` | 456 × 168, 600 × 168, 456 × 168 | la chambre grise reprend le dessin de `assets/chambre/` ; le poste a le même dessin que dans le passage et sur la route |
| G3 | `retours/etangs`, `retours/plaine`, `retours/evasion` | 456 × 168 | le chat est un lutin posé par le code, pas peint dans l'image |
| G4 | `fin/coeur`, `fin/chambre-lumiere`, `fin/mains`, `fin/saarburg` | 456 × 168, 600 × 168, 456 × 168, 456 × 168 | `saarburg` reprend le quai de la marche (`assets/marche/`) |
| G5 | `retours/relais`, `retours/chalet`, `retours/parc` | 456 × 168 | après Noël |

Chaque image garde 200 couleurs au plus (`COULEURS_DECOR`), dont au moins 8 chaudes et le blanc `#eeeeff`. Le doré du cœur est le même dans toutes : celui des lampes de la chambre.
