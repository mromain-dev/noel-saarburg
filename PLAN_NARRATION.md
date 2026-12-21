# Plan de la narration : les fragments de lumière, le chat, les séquences

Décidé par Mathieu le 21 décembre 2026. Ce plan dit comment le jeu raconte son histoire d'un bout à l'autre.
L'histoire : [docs/histoire.md](docs/histoire.md). Le storyboard, plan par plan, les lignes du chat et la seconde lettre : [docs/sequences.md](docs/sequences.md).
Il ne change pas la façon de jouer des niveaux. Il change ce qui les relie.

## En bref

- **L'histoire tient en une phrase.** Peter retrouve, d'époque en époque, les fragments d'une lumière ; entière, elle disperse les ombres.
- **Le chat en peluche est le gardien.** Il mène Peter dans la chambre, il est dans chaque séquence, il reçoit la lumière sur son cœur.
- **Chaque épreuve rend un fragment.** C'est ce que l'enfant y reçoit ([docs/progression.md](docs/progression.md), « Les gestes »).
- **La fin est une seconde lettre.** La même feuille, une autre histoire. C'est la révélation qui libère.
- **Les séquences entre les niveaux** sont de grandes images peintes, à la façon des intros de l'Amiga.
- **Un moteur de séquences** les joue toutes : `src/sequence/`.
- **Trois pistes en même temps** : l'écriture (Claude), les graphismes (Antigravity), la programmation (Antigravity).

## 1. Ce qui est décidé

| Sujet | Décision de Mathieu (21 décembre 2026) |
| --- | --- |
| Les ombres | Elles sont l'image des blessures que l'enfant subit. Le jeu ne le dit pas avant la fin. |
| Le chat | On ne sait pas si c'est une peluche ou un vrai animal. Gardien discret, patient et fidèle. Il rappelle le grand-père : la stabilité, la sécurité. |
| Le grand-père | L'enfant s'imaginait avec lui : son seul repère stable. La première lettre ne change pas. |
| Les fragments | Un par niveau. À la fin, Peter pose la lumière entière sur le cœur du chat. |
| Les voitures | Elles guident Peter d'une époque à l'autre. |
| La fin | La chambre inondée de lumière, toutes ses couleurs. Puis les mains de l'homme, la même lettre, une autre histoire. |
| La seconde lettre | Elle dit les choses : c'est la seule exception à « vécu, jamais dit ». |
| Qui parle | Les séquences sont au chat. La voix de l'enfant reste dans le poste, sur la route. |
| Comment on entend l'enfant | Par un seul objet : le poste radio de la chambre. Peter l'emporte ; c'est lui qu'on voit dans chaque voiture. Le chat parle sans appareil. |
| Les intros | Plus courtes : avant le menu, et avant la ville. |
| Le style | Les intros de l'Amiga : Wolfchild, Premiere, Lionheart, et les exemples déjà donnés. |

## 2. Le fil, avec ses fragments

| Halte | Le fragment | Comment il se montre | Séquence |
| --- | --- | --- | --- |
| La ville | Le chat. Sur son cœur, une couture vide. | Il ouvre un œil quand Peter le prend. | S1, l'arrivée |
| La route (cinq étapes) | Aucun : elle mène au suivant. | Une lueur au loin, au dernier point de contrôle. | |
| Le relais | La voix nette. | Une étincelle sort du poste. | S2 |
| Le chalet | La braise du poêle. | Une braise monte par la cheminée. | S3 |
| Les étangs | Les treize étoiles, fondues en une. | Elles remontent le long des traits des patins. | S4 |
| La plaine | Le premier rayon de l'aube. | Il touche la bulle du dinosaure. | S5 |
| L'évasion | Le soleil du matin. | La navette entre dans la lumière. | S6 |
| Le parc | Le rire à deux. | La balançoire à deux sièges. | S7 |
| La fin | La lumière entière. | Posée sur le cœur du chat. | S8 |

Une épreuve sans écran est sautée, comme aujourd'hui. La lumière du chat ne se compte donc pas en morceaux : elle grandit d'une part égale à chaque épreuve faite. Elle est entière quand toutes les épreuves **qui ont un écran** sont faites.

## 3. Ce qui change dans le jeu

1. **L'intro avant le menu** passe de 2 minutes 12 à 55 secondes (fait). L'intro entière reste dans « REVOIR L'INTRO ».
2. **La bouteille** passe de 83 à 58 secondes, le texte de la lettre entier (fait).
3. **Après la ville** : la séquence S1, à la place du saut vers la route.
4. **Après chaque épreuve** : la séquence du retour (S2 à S7) remplace le regard de trois secondes. Elle reprend son fondu des couleurs.
5. **Après la dernière épreuve** : la fin (S8), puis le générique. La seconde lettre, son troisième plan, est faite et joue déjà la fin.
6. **Dans les épreuves** : rien, sauf leur dernière image, qui montre le fragment.
7. **Sur la route** : une lueur au bout de chaque étape (faite). Les lignes du poste sont vérifiées ([docs/sequences.md](docs/sequences.md), « Le poste »).

## 4. Le moteur de séquences

Il vit dans `src/sequence/`, sans Phaser, testé. Un écran mince le joue : `SequenceScene`, ouvert seul par `?nom=arrivee#sequence`.
Il réutilise ce qui existe : les cycles (`src/gfx/cycle.ts`), le copper, la police, les lutins, la neige, le moteur vectoriel pour la lettre.

Une séquence est un fichier de données, `src/sequence/sequences/<nom>.ts` :

```ts
interface Sequence {
  nom: string;
  musique?: string;          // un module de music/
  plans: Plan[];
}
interface Plan {
  nom: string;
  duree: number;             // en pas de 1/50 s ; Infinity : attend un appui
  entree: 'coupe' | 'noir' | 'blanc';   // fondus par la palette
  sortie: 'coupe' | 'noir' | 'blanc';
  bande: { haut: number; hauteur: number };   // l'image, entre deux bandes noires
  couches: Couche[];         // du fond vers l'avant
  lutins?: Lutin[];          // ce qui bouge : poses, place, moments
  cycles?: string[];         // cycles de couleurs de la palette du plan
  effets?: Effet[];          // neige, lueur, éclat (src/gfx/effets.ts)
  lignes?: Ligne[];          // le texte du bas, lettre à lettre
  sons?: { pas: number; son: string }[];
}
interface Couche { image: string; x: number; y: number; glisse?: { dx: number; dy: number }; profondeur?: number }
interface Ligne { pas: number; texte: string; qui?: 'chat' | 'enfant' | 'recit' }
```

Ses règles :

- **Les quatre règles fixes** tiennent : 456 × 256, 256 couleurs par ligne, le pas de 1/50 s, le hasard à graine.
- **Une image absente** est remplacée par un dessin fait par code : un aplat, le nom du plan écrit dessus.
- **Un appui** passe au plan suivant. Deux appuis vite : toute la séquence.
- **Clavier, manette et doigt**, par `src/input/actions.ts`.
- **Chaque plan a sa palette** (`assets/sequences/<nom>/<plan>.palette.json`). Un test compte les couleurs par ligne.
- **Un test par séquence** : elle se joue jusqu'au bout, aucune ligne ne dépasse 53 lettres, aucun mot interdit (sauf S8, la lettre).

## 5. Les trois pistes

Chacune a ses dossiers. Deux pistes ne touchent jamais le même fichier.

| Piste | Qui | Ses dossiers |
| --- | --- | --- |
| **E. L'écriture** | Claude | `docs/`, `PLAN_NARRATION.md`, les textes dans `src/sequence/sequences/`, `src/passage/textes.ts`, `src/route/voix.ts` |
| **G. Les graphismes** | Antigravity, session 1 | `assets/sources/sequences/`, `assets/sequences/`, `docs/prompts-gemini.md` (une partie neuve) |
| **P. La programmation** | Antigravity, session 2 | `src/sequence/` (sauf les textes), `src/scenes/SequenceScene.ts`, `src/scenes/fil.ts`, `tests/` |

Le lien entre G et P : le storyboard ([docs/sequences.md](docs/sequences.md)). Chaque plan y a son nom, sa taille, ses couches. G livre des images à ces noms ; P les attend à ces noms.

## 6. Les lots

Les lots d'une même ligne avancent en même temps.

| Ordre | E. L'écriture | G. Les graphismes | P. La programmation |
| --- | --- | --- | --- |
| 1 | **E1** (fait, 21 déc.) : ce plan, l'histoire, le storyboard, les lignes du chat, le brouillon de la seconde lettre. | **G1** (fait, 21 déc.) : le chat. Une planche de 12 poses (`assets/sequences/chat/`, 36 couleurs, ≤ 48 × 48). | **P1** : le moteur. Les plans, les couches, les fondus de palette, le texte, les dessins de remplacement. `SequenceScene`, `#sequence`. Tests. |
| 2 | **E2** (fait, 21 déc.) : les deux intros courtes. Le minutage de `src/ouverture/musique.ts`, la musique (`src/music/noel.ts`), la bouteille (`src/bouteille/sequence.ts`). | **G2** (fait, 21 déc.) : S1, l'arrivée (`assets/sequences/arrivee/` : `oeil`, `chambre`, `poste`). | **P2** : S1 jouée par le moteur. `SCENES.chambre` la lance. Après elle : la route. |
| 3 | **E3** (fait, 21 déc.) : les deux lignes du poste retouchées. La lueur au bout des étapes. | **G3** (fait, 21 déc.) : les retours S4, S5, S6 (`assets/sequences/retours/` : `etangs`, `plaine`, `evasion`, sans le chat). | **P3** : les retours. Le passage lance la séquence à la place du regard ; le fondu des couleurs de `regard.ts` y entre comme un effet. |
| 4 | **E4** (fait, 21 déc. : `src/fin/`, `LettreScene`, `#lettre` ; elle joue déjà la fin, avant le générique) : la seconde lettre (le texte de Mathieu est dans [docs/sequences.md](docs/sequences.md)), dans le moteur vectoriel (`src/bouteille/lettre.ts` sert de modèle). | **G4** (en partie, 21 déc. : `fin/coeur` fait ; 3 images bloquées par le quota Gemini, voir partie 11) : la fin, S8 (quatre images). | **P4** : la fin. `SCENES.fin` joue S8, puis le générique. Le dernier fragment dans la dernière image de chaque épreuve. |
| 5 | **E5** : la recette de la narration. Jouer tout le fil, lire chaque ligne, les deux questions de la règle la plus importante. | **G5** : les retours S2, S3, S7 (après Noël, avec leurs épreuves). | **P5** : les retouches après la recette. |

**La musique** : les séquences reprennent des airs qui existent. S1 : la boîte à musique de l'intro. Les retours : l'air de l'épreuve, qui s'éteint. S8 : « O Tannenbaum », puis le générique. Un air neuf pour S8 se décide après la recette.

## 7. Le calendrier

Le gel reste le 24 décembre : après lui, seule une correction qui bloque le jeu entre dans `main`.

| Jour | Ce qui doit être fusionné |
| --- | --- |
| lun. 21 | E1. G1 et P1 lancés. |
| mar. 22 | P1, G1, G2, E2. P2 : l'arrivée se joue. |
| mer. 23 | G3, G4, P3, P4, E4. Le soir : E5, la recette. |
| jeu. 24, matin | P5. Puis le gel. |

**La règle de sûreté ne change pas** : chaque lot fusionné laisse un jeu entier. Une séquence pas prête n'est pas branchée : le jeu garde le regard d'aujourd'hui et le générique.
Un lot qui déborde le 24 passe en janvier, sans rien casser.

## 8. Le message pour Antigravity

Décidé par Mathieu le 21 décembre 2026, pour économiser le quota : **une seule session, deux temps**. D'abord toutes les images, livrées dans `main`. Ensuite les séquences animées, livrées dans `main`.
Les deux messages séparés (une session par piste) restent possibles : il suffit de couper celui-ci à « Temps 2 ».

À copier tel quel :

> Lis `CLAUDE.md`, puis `PLAN_NARRATION.md` et `docs/sequences.md`. Tu fais les pistes G puis P, dans cet ordre, seul.
>
> **Temps 1 : les images (piste G).** Fais les lots G1, G2, G3, G4, dans cet ordre. G5 attend.
> Pour chaque image du storyboard : écris son prompt dans une partie neuve de `docs/prompts-gemini.md`, génère-la, range la source dans `assets/sources/sequences/`, convertis-la dans `assets/sequences/<séquence>/` au nom et à la taille donnés par le storyboard.
> Le style : les intros de l'Amiga (Wolfchild, Premiere, Lionheart) : une grande image peinte, des couleurs éclatantes, un cadrage de cinéma. La chambre, le chat et le poste gardent le dessin de `assets/chambre/` et de `assets/ville/`. Le poste a partout le même dessin. Le chat ne fait jamais peur.
> Économise le quota : une seule génération par image, une planche plutôt que plusieurs images quand c'est possible. Ne régénère que si l'image est fausse (sujet, cadrage), pas pour un détail : note le détail dans le commit. Si le quota bloque, arrête-toi et écris dans `PLAN_NARRATION.md` ce qui manque, avec le prompt prêt à copier.
> Pendant ce temps, tu ne touches à aucun fichier de `src/`. Un commit par lot. Vérifie chaque image à la taille du jeu. **À la fin de chaque lot, fusionne dans `main` et pousse.** Note l'état du lot dans le tableau de la partie 6.
>
> **Temps 2 : les séquences (piste P).** Seulement quand G1 à G4 sont dans `main`. Fais les lots P1, P2, P3, P4, dans cet ordre.
> Lis d'abord `docs/moteur.md`. Le moteur vit dans `src/sequence/`, sans Phaser, testé ; l'écran `SequenceScene` est mince. Le modèle : `src/passage/` et `src/bouteille/`. Réutilise `src/gfx/` et `src/vectoriel/` : n'écris pas un second moteur de cycles, de police ou de lutins.
> Chaque plan garde un dessin de remplacement fait par code, pour une image absente. Les textes des séquences et la seconde lettre sont dans `docs/sequences.md` : reprends-les sans les changer. Les lignes du chat ont une autre couleur que celles de l'enfant.
> Après chaque changement : `npm run typecheck`, `npm test`, `npm run build`, puis une capture de l'écran. Une séquence n'entre dans `SCENES` que si elle se joue jusqu'au bout au clavier, à la manette et au doigt. **À la fin de chaque lot, fusionne dans `main` et pousse.** Le jeu doit rester entier après chaque fusion.
> Ne touche pas à l'intro, à la bouteille ni aux lignes du poste : une autre session s'en occupe (lots E2 et E3).

## 9. Les règles de ce chantier

1. **La règle la plus importante** ([CLAUDE.md](CLAUDE.md)) passe avant tout : le jeu console l'enfant.
2. **Rien n'est dit avant la seconde lettre.** Les lignes du chat ne nomment ni les ombres, ni les fragments, ni ce qu'ils sont.
3. **Le chat ne fait jamais peur.** Pas d'yeux qui brillent dans le noir : un regard doux, des gestes lents.
4. **Peu d'animation, bien faite** : un clignement, une lueur, la neige. Une séquence dure de dix à vingt-cinq secondes ; la fin, une minute.
5. **Aucune image, aucun nom des intros d'origine.** On reprend leur façon : la bande, le texte en bas, les fondus de palette.

## 10. Questions pour Mathieu

Répondu le 21 décembre 2026 : les sept lignes du chat, les deux retouches du poste, trois coups de minuit dans l'intro courte, le dernier plan à Saarburg ([docs/sequences.md](docs/sequences.md)).

- **Le « Depuis » de la seconde lettre** : gardé tel quel, sauf avis contraire. « Aujourd'hui » et « Depuis » ne sont pas du même jour.
- **Le sapin** : pour qui Peter le porte-t-il ? Une piste : pour personne au début ; à la fin, il sait où le poser.

## 11. Images manquantes de G4 (quota bloqué le 21 décembre 2026)

Le quota de génération d'images (`gemini-nano-banana-3`) a été dépassé après 8 images réussies sur 11 (délai annoncé : environ 2 h 27). Sont déjà dans `main` : G1 (`chat/`), G2 (`arrivee/`), G3 (`retours/`) et `fin/coeur` de G4.

Il reste **3 images** à générer pour terminer G4 (et pouvoir ensuite lancer le Temps 2, piste P). Les prompts sont aussi reportés dans [docs/prompts-gemini.md](docs/prompts-gemini.md) (sections AB9 à AB11). **Note** : E4 (`src/fin/`, `LettreScene`, `#lettre`) ayant déjà été livré dans `main`, la piste P pourra réutiliser `src/fin/` au lieu de réécrire la seconde lettre.

### 1. `fin-chambre-lumiere-gemini.jpg` → `assets/sequences/fin/chambre-lumiere.png` (600 × 168)

- Format : `16:9`
- Images de référence à joindre : `assets/sources/hub-chambre-canva.png`, `assets/chambre/regard-3.png`
- Conversion (ajuster `<y0>` selon le cadrage vertical de la source) :
  ```sh
  npm run images -- assets/sources/sequences/fin-chambre-lumiere-gemini.jpg assets/sequences/fin/chambre-lumiere --largeur 600 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0
  ```
- Prompt prêt à copier :
  ```text
  Une grande image panoramique peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Composition cinémascope extrêmement large : TOUTE la scène importante (les deux lits, les tables de chevet, les lampes, le coffre, la fenêtre centrale avec la balançoire au soleil, les affiches, l'armoire, le tapis et les jouets) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront rognés pour faire une bande 3,5:1 qui glissera lentement.

  On reprend exactement la chambre d'enfant des images jointes, vue en large panorama intérieur, AU MATIN DE NOËL, INONDÉE DE LUMIÈRE ET DANS TOUTES SES COULEURS ÉCLATANTES :
  - par la grande fenêtre centrale, un ciel bleu clair radieux, le soleil bas d'hiver rayonnant sur la neige étincelante du parc, la balançoire à deux sièges et les résidences ;
  - la guirlande de Noël autour de la fenêtre est allumée de lumières multicolores et dorées, les deux lampes de chevet diffusent un halo d'or chaud ;
  - les deux lits étoilés bleu vif (à gauche) et rouge vif (à droite), les affiches de la fusée et du dinosaure, le papier peint crème chaud, le parquet brillant, le grand tapis arc-en-ciel avec la toupie et le dinosaure vert qui dort, la boule à neige et le petit poste radio crème et bleu sur le coffre, la navette spatiale blanche sur le rebord de la fenêtre ;
  - assis sur le lit de droite, le vieux chat en peluche gris anthracite rayonne doucement d'une petite lumière dorée sur le cœur de sa poitrine, baignant toute la chambre d'un sentiment de paix, de chaleur et de joie.

  Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, couleurs éclatantes et saturées, rayons de soleil dorés dans la pièce, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
  ```

### 2. `fin-mains-gemini.jpg` → `assets/sequences/fin/mains.png` (456 × 168)

- Format : `16:9`
- Images de référence à joindre : `assets/sources/main-lettre-canva.png`, `assets/sources/hub-chambre-canva.png`
- Conversion (ajuster `<y0>` selon le cadrage vertical de la source) :
  ```sh
  npm run images -- assets/sources/sequences/fin-mains-gemini.jpg assets/sequences/fin/mains --largeur 456 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0
  ```
- Prompt prêt à copier :
  ```text
  Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (les deux mains et la feuille tenue) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

  Gros plan cinéma chaleureux et paisible : les deux mains nues d'un homme adulte (poignets de manteau bleu nuit, inspirées de la première image jointe mais sans gants, peau chaude éclairée par le matin) tiennent délicatement par les bords une feuille de cahier d'écolier un peu froissée, papier crème (#f3ecd6) avec de fines lignes horizontales bleu pâle et une marge verticale rouge. La feuille est ENTIÈREMENT VIERGE : aucun texte, aucune lettre, aucun mot, aucun dessin, aucune signature (le jeu tracera la lettre par le code).

  En arrière-plan, hors de la mise au point en gros pixels doux et tramés, la chambre d'enfant chaude baignée de la lumière dorée du matin de Noël. Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, lumière rassurante et douce, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
  ```

### 3. `fin-saarburg-gemini.jpg` → `assets/sequences/fin/saarburg.png` (456 × 168)

- Format : `16:9`
- Images de référence à joindre : `assets/sources/marche-sarre-gemini.jpg`, `assets/sources/marche-pont-gemini.jpg`, `assets/sources/peter-poses-canva.png`
- Conversion (ajuster `<y0>` selon le cadrage vertical de la source) :
  ```sh
  npm run images -- assets/sources/sequences/fin-saarburg-gemini.jpg assets/sequences/fin/saarburg --largeur 456 --hauteur 168 --cadre "0,<y0>,1344" --total 200 --chaudes 60 --fixes "#eeeeff,#ffcc22,#ffe066,#e29e19" --vote 0
  ```
- Prompt prêt à copier :
  ```text
  Une grande image peinte en pixel art 16 bits, dans le style des cinématiques d'introduction de l'Amiga 1200 de 1993. Cadrage cinémascope très large : tout l'essentiel (Peter avec son sapin sur le quai, la rivière, la grande maison et sa fenêtre ouverte avec le chat) tient dans la bande horizontale médiane de l'image, car le haut et le bas seront coupés pour former une bande 2,7:1.

  Plan large cinéma lumineux et apaisant sur le quai enneigé de Saarburg (repris des deux premières images jointes : maisons à colombages d'Allemagne, muret de pierre, rivière Sarre qui coule au premier plan bas, pont de pierre et cascade étincelante au fond) AU MATIN CLAIR DE NOËL : ciel bleu pâle et or rose d'hiver, soleil bas doux qui fait scintiller la neige fraîche blanche (#eeeeff) sur les toits et le quai.

  - Au premier plan à gauche sur le quai enneigé, Peter (exactement comme la troisième image jointe : manteau bleu nuit, bonnet bordeaux, écharpe verte, pantalon gris, bottes brunes) se relève et reprend son petit sapin de Noël saupoudré de neige sur l'épaule, de profil vers la droite, l'air serein.
  - Sur la droite, bien visible dans la bande médiane, la grande maison à colombages en bois brun et crème : les volets de bois d'une grande fenêtre à l'étage sont GRANDS OUVERTS sur la lumière chaude intérieure, et un petit chat gris anthracite (pelage gris, plastron blanc, regard doux) est assis calmement sur le rebord enneigé de la fenêtre, tourné vers la rue.

  Pixel art 16 bits peint richement, tramage ordonné Amiga 1200, couleurs éclatantes et fraîches du matin de Noël, aucun flou, aucun lissage, aucun texte, aucune lettre, aucun chiffre, aucune signature. Format paysage 16:9.
  ```

