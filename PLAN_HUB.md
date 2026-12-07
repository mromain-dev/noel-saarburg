# Plan de la chambre (le « hub »)

Écrit le 2 décembre 2026, à la demande de Mathieu. Aucun fichier du jeu n'est modifié par ce plan.
Le design : [docs/hub.md](docs/hub.md). Les niveaux : [docs/mondes.md](docs/mondes.md). Le modèle de ce plan : [PLAN_LEVEL_1.md](PLAN_LEVEL_1.md).

## Ce qui a changé le 6 décembre 2026

La route est devenue le fil rouge ([docs/progression.md](docs/progression.md)). Ce plan est le **lot 3** de [PLAN_FIL.md](PLAN_FIL.md). Avant de suivre ses étapes, corriger ainsi ce qui suit :

- **L'avancement est fait** : `src/jeu/progression.ts` et `src/jeu/sauvegarde.ts` existent, avec leurs tests. L'étape 1 ne les crée plus. Leur contenu n'est plus celui de la partie 2 de ce plan : il n'y a plus de `PORTES` ni de `terminer`, mais `FIL`, `JOUETS`, `etatDuJouet(progression, jouet)`, `heure(progression)`, `finir`. L'état de la chambre garde une `Progression`.
- **Dix choses à toucher**, plus huit : la toupie et la boule à neige s'ajoutent ([docs/hub.md](docs/hub.md), « L'écran »). Les touches : 1 à 9, puis 0.
- **Quatre états** pour une chose qui mène à une halte : endormie, elle appelle (le poste), éveillée, ouverte ([docs/hub.md](docs/hub.md), « Les portes »). Pendant le jeu, seul le poste fait partir. Le jeu fini, toutes les choses ouvertes font partir.
- **Partir** ne passe plus par `src/jeu/mondes.ts` : c'est `lancer` et `continuer` de `src/scenes/fil.ts` (lot 1). L'écran de la disquette appartient au lot 1 : l'étape 5 ne le crée plus.
- **L'étape 7** (la partie gardée) est faite pour le code ; le choix CONTINUER du menu appartient au lot 1. Quand la chambre existe, CONTINUER y mène : une ligne à changer dans `continuer`.
- **Le gros plan du poste** (étape 6) se partage avec le relais ([docs/relais.md](docs/relais.md)) : le premier lot qui l'écrit le met dans `src/jeu/` ou `src/gfx/`, l'autre le reprend.
- **Pour les essais** : `?test&halte=route-3#chambre` ouvre la chambre comme si l'on en était à cette halte ; `halte=fin` pour le jeu fini.
- Les images à commander gagnent : la toupie, la boule à neige, leurs traces (la toupie qui tourne, la neige dans la boule), la fenêtre ouverte.

## Ce qui a changé le 7 décembre 2026

La chambre est en noir et blanc à l'arrivée et reprend des couleurs à chaque halte finie ([docs/hub.md](docs/hub.md), « Les couleurs qui reviennent »). Pour les étapes :

- **Étape 1** : la liste des retours, à côté de `JOUETS` (`src/jeu/progression.ts`), et ses tests : chaque chose revient une fois ; le jeu fini, tout est en couleur.
- **Étape 2** : le gris, par une table de correspondance de la palette (32 gris). Les remplacements dessinés par code ont aussi leur carte des choses.
- **Étape 3** : la carte des choses (à quelle chose appartient chaque pixel), relevée sur l'image gardée. Les formes de `scripts/maquette-chambre.ts` servent de départ.
- **Étape 4** : le retour d'une couleur, en tramage ou en fondu de palette. Brouillons d'abord. La rampe de teintes chaudes d'un objet éveillé disparaît.
- **Étape 5** : le regard de trois secondes après chaque épreuve (décidé par Mathieu). Il se branche sur le passage du fil (`src/scenes/fil.ts`, [PLAN_FIL.md](PLAN_FIL.md)) : la chambre sans commandes, ce qui vient d'être rendu reprend ses couleurs. Une épreuve sautée n'en a pas.
- **Le chat est sur le lit de droite** (Mathieu) : son rectangle et sa place se relèvent là, et il passe dans l'ordre du curseur après ce lit.

## En bref

Peter touche le chat en peluche, à la fin de la ville. Il arrive dans une chambre d'enfant, en 1986.
Une vue fixe, huit choses à toucher. Trois objets mènent aux niveaux : le poste radio, le dinosaure, la navette.
La fenêtre donne sur un parc et sa balançoire. Elle dit l'heure de l'aventure : la nuit, la nuit claire, l'aube, le matin de Noël.

Sept étapes. Les cinq premières donnent une chambre complète, d'où l'on part vers des niveaux encore vides (« À suivre »).

## 1. Ce qui existe, ce qui manque

### Ce qu'on reprend

| Brique | Où | Ce qu'on en fait |
| --- | --- | --- |
| Une vue fixe à zones, son curseur, sa bande de journal | `src/ville/piece.ts`, `renduDeLaPiece.ts`, `interface.ts` | Le modèle de la chambre. On ne touche pas à la pièce : elle marche et elle est testée. |
| Les actions, par le clavier, la manette et le doigt | `src/input/actions.ts` | Telles quelles (`choix-1` à `choix-8`, `agir`, gauche et droite). |
| Le moteur des dialogues | `src/jeu/dialogue.ts` | La voix de l'enfant dans le poste. |
| L'écran de dialogue (gros plan, réplique, réponses) | `src/ville/renduDuDialogue.ts` | Le modèle du gros plan du poste. |
| L'inventaire | `src/jeu/inventaire.ts` | Il suit Peter d'un niveau à l'autre. |
| Les lutins, le cycle de couleurs, le copper | `src/gfx/lutin.ts`, `cycle.ts`, `copper.ts` | Les objets, la guirlande, les fenêtres, le ciel. |
| La neige en profondeur | `src/gfx/neige.ts` | La neige derrière la vitre. |
| Les voiles par table de correspondance | `src/gfx/brume.ts` | Le modèle des heures du parc. |
| La cloche | `assets/bruitages/`, `src/audio/audio.ts` | Le bruit du passage. |
| Le hasard à graine, le pas fixe | `src/core/hasard.ts`, `src/core/pasFixe.ts` | Tels quels. |
| Le compte des couleurs par ligne | `tests/couleurs.ts` | Tel quel. |

### Ce qui manque

- **L'avancement du jeu** : quels niveaux sont faits. Commun à tout le jeu : `src/jeu/progression.ts`.
- **La partie gardée** dans le navigateur : `src/jeu/sauvegarde.ts`. Le jeu n'a encore aucune sauvegarde.
- **La chambre** : sa logique, son image, son écran : `src/hub/`.
- **Le passage vers un niveau** : l'éclat, la cloche, l'écran de la disquette.
- **Les niveaux** eux-mêmes : hors de ce plan. Chacun aura le sien.

### Le principe

Le même que la ville. Toute la chambre tient dans un état (`EtatDeLaChambre`) et une fonction, `avancer(etat, action)`, appelée à chaque pas fixe.
Elle rend les événements du pas (« le curseur bouge », « le poste s'ouvre », « on part »). L'écran Phaser les joue.
La logique ne connaît ni Phaser, ni le son, ni l'horloge de l'écran : une suite d'actions rejoue toujours la même visite.

## 2. La chambre, en données

### L'avancement (`src/jeu/progression.ts`)

```ts
/** Les trois portes de la chambre, dans l'ordre de la mission : retrouver, protéger, libérer. */
export const PORTES = ['poste', 'dinosaure', 'navette'] as const;
export type Porte = (typeof PORTES)[number];

export interface Progression {
  /** Les niveaux finis. */
  faits: Porte[];
  /** Peter est déjà venu dans la chambre : l'arrivée ne se rejoue pas. */
  arrive: boolean;
}

export type EtatDeLaPorte = 'endormie' | 'eveillee' | 'faite';

etatDeLaPorte(progression, porte)   // la première porte pas encore faite est éveillée
heure(progression)                  // 0 à 3 : le nombre de niveaux faits
terminer(progression, porte)        // un niveau fini ; sans effet s'il l'est déjà, ou si sa porte dort
enTexte(progression), depuisLeTexte(texte)   // pour la partie gardée ; un texte abîmé rend une partie neuve
```

Les portes portent le nom de leur objet, pas de leur niveau : si Mathieu change l'appariement, le code ne bouge pas.

### L'état (`src/hub/etat.ts`)

- `mode` : `arrivee`, `chambre`, `poste` (le gros plan), `depart` (l'éclat vers un niveau), `retour` (le chat, vers le présent), `parti`.
- `curseur` : la chose sous le curseur, de 0 à 7.
- `progression` : voir plus haut.
- `eveil` : les pas fixes depuis qu'un objet s'est éveillé, ou null.
- `dialogue` : la voix du poste en cours (nœud, lettres écrites, réponse choisie).
- `destination` : la porte choisie, pendant le départ.
- `chatTouche` : une première fois, le journal ; une seconde, le retour.
- `journal`, `pas`, `graine` (25121986, comme la ville).

### Les événements

`arrive`, `curseur`, `regarde`, `refus` (un objet endormi), `eveil`, `poste` (le gros plan s'ouvre), `parle`, `depart`, `cloche`, `parti` (avec la porte), `retour`, `quitte`.

## 3. Les étapes

Chaque étape se fusionne seule dans `main` sans casser le jeu publié.
Jusqu'à l'étape 5, on entre dans la chambre par l'adresse terminée par `#chambre` ; la fin de la ville mène encore à « À suivre ».
À chaque étape : `npm run typecheck`, `npm test`, `npm run build`, puis une capture regardée à l'œil (`?test#chambre`).
Chaque étape tient à jour `docs/hub.md`, `CLAUDE.md` (« Où sont les choses ») et la partie 6 de ce plan.

### Étape 1 : l'avancement et la chambre, sans image

Tout se vérifie par les tests.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/jeu/progression.ts` | créer | Voir la partie 2. |
| `src/hub/zones.ts` | créer | Les huit choses, leur rectangle, `choseEn(x, y)` (l'objet avant le meuble), `actionDuToucher`. |
| `src/hub/etat.ts` | créer | `EtatDeLaChambre`, `etatDeDepart(progression)`. |
| `src/hub/chambre.ts` | créer | `avancer(etat, action)` pour le mode `chambre` : le curseur, toucher une chose, les textes du journal, l'objet endormi qui refuse. |
| `src/hub/textes.ts` | créer | Toutes les lignes du journal ([docs/hub.md](docs/hub.md), « Les textes »). |
| `tests/progression.test.ts`, `tests/hub.test.ts` | créer | Voir les critères. |

Critères de validation :

- À l'arrivée, seul le poste est éveillé. Une porte ne s'éveille que si la précédente est faite.
- `terminer` deux fois de suite ne change rien ; terminer une porte endormie non plus.
- `depuisLeTexte(enTexte(p))` rend `p` ; un texte vide ou abîmé rend une partie neuve, sans erreur.
- Les huit rectangles tiennent dans 320 × 224 ; chaque chose se touche au doigt ; le chat passe avant le lit.
- Le curseur fait le tour des huit choses dans les deux sens ; 1 à 8 touchent directement.
- Toucher un objet endormi écrit sa ligne et rend `refus` ; on ne part pas.
- Chaque ligne fait 53 lettres au plus ; tous les signes sont dans la police ; aucun prénom, aucune marque, pas de « vous ».
- La même suite d'actions donne deux fois le même état.

### Étape 2 : l'écran, avec une chambre dessinée par code

Le premier écran visible. Les images viendront à l'étape 3.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/hub/rendu.ts` | créer | `RenduDeLaChambre.dessiner(etat, pixels)` : l'image, les objets, le curseur, la bande du journal. `chambreDessinee`, `objetDessine` : les remplacements par code, repris de `scripts/maquette-chambre.ts`. |
| `src/scenes/HubScene.ts` | modifier | Devient l'écran mince de la chambre : tampon, `PasFixe`, commandes, sons des événements. |
| `src/scenes/SuiteScene.ts` | créer | L'écran « À suivre » d'aujourd'hui, sorti de `HubScene`. |
| `src/core/depart.ts` | modifier | `#chambre` (et `#hub`) ouvre la chambre. Pour les essais : `?test&fait=poste,dinosaure`. |
| `src/main.ts`, `src/scenes/BootScene.ts` | modifier | La nouvelle scène ; les images de la chambre, si elles existent. |
| `scripts/maquette-chambre.ts` | supprimer | Son dessin est passé dans `src/hub/rendu.ts`. Les images de `docs/` restent. |
| `tests/hub-rendu.test.ts` | créer | Voir les critères. |

Critères de validation :

- L'image fait 320 × 256, sans pixel vide, avec 256 couleurs au plus par ligne, dans les quatre états d'avancement.
- Clavier, manette, souris et doigt touchent la même chose pour le même geste.
- La ville mène toujours à « À suivre » : rien ne change pour le joueur.
- À l'œil : capture de la chambre par `?test#chambre`, aux quatre avancements.

### Étape 3 : les images

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `assets/sources/hub-*.png` | créer | Les images de départ (partie M de `docs/prompts-gemini.md`). |
| `assets/hub/couches.json` | créer | La chambre fixe la palette (200 couleurs, avec `#eeeeff` et huit teintes chaudes) ; le parc, les objets et le chat la reprennent. |
| `assets/hub/` | créer | Les images converties : `npm run couches -- assets/hub/couches.json`. |
| `src/hub/zones.ts` | modifier | Les rectangles, relevés sur l'image. |
| `src/hub/rendu.ts` | modifier | Les vitres magenta deviennent transparentes ; le parc se peint derrière. |
| `docs/prompts-gemini.md`, `docs/hub.md` | modifier | L'état de chaque image. |

Critères de validation :

- Toutes les images de l'écran partagent une palette ; 256 couleurs au plus par ligne.
- Chaque image manquante garde son remplacement par code : les tests passent avec ou sans images.
- Chaque objet tient dans son rectangle ; le chat tient sur le lit.
- À l'œil, à la taille du jeu : deux conversions de la chambre côte à côte, par moyenne et par vote ([docs/effets.md](docs/effets.md)). Mathieu choisit.

### Étape 4 : la fenêtre vivante

Avant de coder, des brouillons : `npm run brouillons -- fenetre` ([docs/effets.md](docs/effets.md)).

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/hub/fenetre.ts` | créer | Les quatre heures : le ciel copper, la table de correspondance de chaque heure, la lune, le soleil bas, les ombres longues. |
| `src/hub/parc.ts` | créer | La neige derrière la vitre (`src/gfx/neige.ts`, découpée, posée sur le rebord, la poutre et la clôture), les sièges de la balançoire, les fenêtres des résidences et le lampadaire (cycle), les événements rares. |
| `src/hub/rendu.ts` | modifier | La guirlande (cycle), les halos des lampes, le clignement du chat. |
| `scripts/brouillons.ts` | modifier | Les variantes de la fenêtre. |
| `tests/hub-fenetre.test.ts` | créer | Voir les critères. |

Critères de validation :

- Rien ne bouge hors de la fenêtre, de la guirlande, des lampes et du chat.
- Aucune teinte hors palette n'entre dans une ligne, à aucune des quatre heures ; 256 couleurs au plus par ligne pendant que tout bouge.
- La neige ne tombe qu'à l'heure 0 ; les fenêtres ne s'allument qu'aux heures 0 et 1.
- Le même instant donne la même image (hasard à graine).
- À l'œil : les quatre heures côte à côte ; Mathieu juge la balançoire et la neige.

### Étape 5 : arriver, partir, revenir

L'étape qui branche la chambre sur le jeu.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/hub/passages.ts` | créer | L'arrivée (la cloche, la chambre qui sort du blanc), l'éveil d'un objet, le départ (l'objet grandit, l'éclat), le retour par le chat. Minutage en pas fixes. |
| `src/hub/disquette.ts`, `src/scenes/DisquetteScene.ts` | créer | L'écran « Insère la disquette 2 » : une disquette dessinée par code, son numéro, un appui. Commun aux trois niveaux. |
| `src/jeu/mondes.ts` | créer | Pour chaque porte : sa scène, son numéro de disquette. Tant qu'un niveau n'existe pas : `suite`. |
| `src/scenes/VilleScene.ts` | modifier | À la fin : la chambre, au lieu de « À suivre ». |
| `src/scenes/SuiteScene.ts` | modifier | Un appui ramène à la chambre, pas à l'écran titre. |
| `src/audio/audio.ts` | modifier | Bruitages calculés : le grésillement du poste, l'éveil d'un objet, le grincement de la balançoire. |
| `docs/ville.md`, `docs/ecran-titre.md`, `docs/histoire.md` | modifier | La suite de la ville, l'ordre des écrans. |
| `tests/hub-passages.test.ts` | créer | Voir les critères. |

Critères de validation :

- L'arrivée ne se joue qu'une fois ; ensuite, la chambre s'ouvre tout de suite.
- Toucher un objet éveillé mène à son niveau ; un objet fait aussi ; un objet endormi, jamais.
- Un niveau qui n'existe pas ne marque rien comme fait.
- Le chat, touché deux fois, ramène à l'écran titre.
- **La visite entière** : une suite d'actions enregistrée va de l'arrivée au départ par le poste. Rejouée, elle donne le même état.
- À l'œil : la séquence complète, du chat de la ville à la disquette, sur PC et sur téléphone.

### Étape 6 : le poste, de près

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/hub/poste.ts` | créer | Le dialogue de la voix (`src/jeu/dialogue.ts`) : un départ par avancement ; la voix hachée à l'arrivée ; la réponse qui lance la route. |
| `src/hub/renduDuPoste.ts` | créer | Le gros plan (320 × 160), le cadran qui s'allume, l'aiguille qui tremble, la réplique lettre à lettre, les réponses. |
| `assets/hub/gros-plan-poste.png` | créer | L'image, avec sa palette. |
| `tests/hub-poste.test.ts` | créer | Voir les critères. |

Critères de validation :

- Le dialogue n'a aucun défaut (`defauts`) ; chaque réplique tient en trois lignes ; quatre réponses au plus.
- Aucun prénom ; la voix dit « tu » ; le cartouche dit « La voix ».
- La réponse qui lance la route n'existe que si le poste est éveillé ou fait.
- L'écran garde 256 couleurs au plus par ligne.
- Le juke-box (réécouter les musiques par le cadran) vient après, si Mathieu le veut.

### Étape 7 : la partie gardée

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/jeu/sauvegarde.ts` | créer | `garder(progression)`, `reprendre()`, dans le navigateur (`localStorage`). Tout est protégé : sans stockage (fenêtre privée), le jeu marche, sans rien garder. |
| `src/menu/menu.ts`, `src/scenes/MenuScene.ts` | modifier | Le choix CONTINUER, seulement s'il y a une partie gardée ; il mène à la chambre. |
| `src/scenes/HubScene.ts` | modifier | Garde la partie à l'arrivée et à chaque retour d'un niveau. |
| `docs/ecran-titre.md` | modifier | Le nouveau choix. |
| `tests/sauvegarde.test.ts`, `tests/menu.test.ts` | créer, modifier | Voir les critères. |

Critères de validation :

- Sans partie gardée, le menu ne change pas.
- Une partie gardée puis reprise rend le même avancement.
- Un stockage qui refuse ou qui rend n'importe quoi ne casse rien.
- Le menu n'ajoute aucune teinte (son test le vérifie déjà).

## 4. À côté des étapes : la musique

Elle ne dépend d'aucune étape. Sans elle, la chambre joue en silence, avec le vent derrière la vitre.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/music/chambre.ts` | créer | « La chambre » : une boîte à musique en majeur, avec `SongBuilder`. À lire avant : [docs/composer.md](docs/composer.md). |
| `scripts/exporter-musique.ts` | modifier | Écrit `music/la-chambre.mod`. |
| `music/README.md` | modifier | Le morceau, ses voies, ses instruments. |
| `tests/musique.test.ts` | modifier | Relu sans perte, du son sans trou, des graves et du corps, seules les notes de la partition. |

Mesurer avec `npm run ecoute`, faire écouter par Gemini, puis l'avis de Mathieu.

## 5. Les images à commander

Prompts et état : partie M de [docs/prompts-gemini.md](docs/prompts-gemini.md).

| Image | Étape | Taille à l'écran | Palette |
| --- | --- | --- | --- |
| La chambre, vitres en magenta, sans jouet (une ébauche existe : `assets/sources/hub-chambre-canva.png`) | 3 | 320 × 224 | elle la fixe |
| Le parc, de jour, ciel magenta (une ébauche existe : `assets/sources/hub-parc-canva.png`) | 3 | environ 96 × 80 | celle de la chambre |
| Planche : le poste, le dinosaure, la navette (une ébauche existe : `assets/sources/hub-jouets-canva.png`) | 3 | environ 26 × 18, 56 × 44, 64 × 44 | celle de la chambre |
| Le chat tout neuf, yeux ouverts et fermés | 3 | 22 × 33 | celle de la chambre |
| Planche : les sièges de la balançoire, trois poses | 4 | environ 8 × 20 | celle de la chambre |
| Planche des traces : micro décroché, dinosaure couché | 5 | comme les objets | celle de la chambre |
| Le poste en gros plan | 6 | 320 × 160 | la sienne |

Règles :

- Aucune marque, aucune lettre, aucun logo sur les jouets ([docs/hub.md](docs/hub.md), « Les droits »).
- La chambre se demande sans personnage, sans peluche, sans jouet : ils sont des lutins.
- Les objets se demandent sur fond magenta uni.
- Une image n'est gardée qu'avec l'accord de Mathieu, vue dans l'écran du jeu.

## 6. Décidé par Mathieu

Le 2 décembre 2026 :

- **La chambre** : deux lits d'enfant, à gauche et à droite ; entre eux, une fenêtre sur un parc avec une balançoire ; une résidence au milieu d'autres.
- **Les objets** : le chat, un petit poste radio pour enfant avec son micro, une armoire contre un mur du côté du lit de droite, deux jouets (une navette spatiale blanche, un dinosaure qui porte une capsule).
- **Les portes** : les deux jouets et le poste mènent aux niveaux.
- **La mission** : voyager à travers le temps et les façons de jouer ; retrouver l'enfant, le protéger, puis le libérer.
- **La saison** : l'hiver, partout.
- **Le passage** : on se transporte vraiment ailleurs. La pièce de la ville est un portail vers le monde de l'enfant et le passé.
- **Un type de jeu par niveau**, justifié par le scénario ([docs/mondes.md](docs/mondes.md)).

## 7. À décider avant de commencer

Les questions sont à la fin de [docs/hub.md](docs/hub.md) et de [docs/mondes.md](docs/mondes.md). Trois comptent pour le code :

1. **L'ordre des portes** : imposé (proposé), ou libre après le poste. Le code de l'étape 1 change peu.
2. **L'armoire** : un simple meuble (proposé pour commencer), ou une porte de plus.
3. **La fin** : le parc, à deux, par la fenêtre (proposé). La fenêtre devient alors une quatrième porte.

L'étape 1 peut commencer sans ces réponses : elle ne les fige pas.
