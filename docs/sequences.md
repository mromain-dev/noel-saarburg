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

Écrites dans le code le 21 décembre 2026 (`src/route/voix.ts`). « Là-bas ! Ça brille ! » se dit à 300 mètres du bout des étapes 1 à 4 ; à la cinquième, c'est la grande maison. Le mot « chat » ne se hache jamais. La lueur se voit aussi (le même jour) : un halo doré au-dessus de la route, au bout des étapes 1 à 4, à partir de 600 mètres (`LUEUR_DU_BOUT`, `src/route/rendu.ts`).

## L'intro courte, avant le menu (55 secondes) : faite le 21 décembre 2026

Avant : 2 minutes 12 ([storyboard.md](storyboard.md)). L'intro entière reste dans « REVOIR L'INTRO », et repasse quand personne ne touche à rien. Aucune image neuve.

| Plan | Durée | Contenu | Ce qui est coupé |
| --- | --- | --- | --- |
| 1. Le studio | 18 s | Le logo, lettre à lettre, et la fanfare. | Le rappel de « O Tannenbaum » (6 s). |
| 2. La marche | 11 s | Du quai au pont. Peter lève les yeux. | Le début de la rue, l'arrêt devant la fonderie et sa cloche. |
| 3. La montée | 5 s | La fin de la montée, la vitre vue du dehors. | Le bas de la façade. |
| 4. La fenêtre | 5 s | Le garçon apparaît. | Le givre qui fond, le porteur sur le pont, l'étoile filante. |
| 5. Minuit | 16 s | Deux coups : il sourit et s'efface. Le troisième : le givre illuminé. Le calme, le titre. | Neuf coups. |

- **Le studio fait 18 secondes, pas 6** : ses lettres tombent sur les temps de sa fanfare. La raccourcir demande de la récrire.
- **Comment c'est fait** : l'intro courte est un montage de l'intro entière. Une seule table, `TRANCHES` (`src/ouverture/musique.ts`), dit les mesures gardées à l'image. Seize mesures, 36 secondes. Depuis le 22 décembre 2026, la musique n'est plus un montage : elle joue l'air en entier, une fois, d'un trait (`music/sapin-de-saarburg-court.mod`).
- **L'image et l'air se répondent** : la marche sur le premier couplet, la montée et le garçon sur le deuxième, les trois coups de minuit sur le pont, le titre sur le dernier couplet. Le troisième coup est le douzième de l'intro entière : le plus fort.
- **À écouter par Mathieu** : `npm run ecoute -- music/sapin-de-saarburg-court.mod 72 2.25 --intro`. Aucune mesure ne creuse ni ne saute ; l'oreille doit dire si l'air tient.

## La bouteille resserrée, avant la ville (58 secondes) : faite le 21 décembre 2026

Avant : 83 secondes ([bouteille.md](bouteille.md)). Aucune image neuve.

- **Les quatre plans restent**, plus serrés : la bouteille arrive en 4 secondes, la main la prend, la lettre se lit plus vite.
- **Le texte de la lettre reste entier.** Le chalet et le grand-père comptent pour la fin : l'enfant s'imaginait avec lui. Trente secondes auraient demandé de les couper.
- Un appui passe au plan ou au paragraphe suivant, comme avant.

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

**Programmée le 21 décembre 2026** (`src/fin/`, `LettreScene`, adresse terminée par `#lettre`). Elle joue déjà la fin du jeu, seule, avant le générique : le jeu a une fin même si le reste de S8 n'est pas prêt.

- Elle sort du blanc. La feuille de la bouteille, ses premiers mots. Ils pâlissent et s'effacent ; la date reste.
- Les nouveaux mots s'écrivent lettre à lettre, en quatre arrêts. Un dessin se trace après le deuxième et le troisième : la famille main dans la main, puis la glace, lui et le chat.
- Derrière la feuille, la nuit bleue devient un matin doré, pendant toute la lettre.
- À la fin, les mains baissent la feuille, tout devient lumière, puis le générique. Elle dure 57 secondes ; un appui finit ce qui s'écrit, puis passe à l'arrêt suivant. Deux appuis rapides ne sautent rien ici, contrairement aux autres séquences (`sansSaut`).
- Sous elle : la boîte à musique de l'écran titre, « O Tannenbaum », doucement.
- **Pour le lot P4** : la fin entière (S8) reprend cet écran comme son troisième plan. Elle lance `lettre` après le plan 2, et la lettre mène au plan 4 au lieu du générique.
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
