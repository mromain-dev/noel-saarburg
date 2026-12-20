# Plan du fil : qui fait quoi, dans quel ordre

Écrit le 6 décembre 2026, à la demande de Mathieu, pour être repris par d'autres sessions, une par lot.
Le design du fil : [docs/progression.md](docs/progression.md). À lire en premier, toujours.

**Jusqu'au 25 décembre 2026, [PLAN_NOEL.md](PLAN_NOEL.md) passe avant ce plan** : trois épreuves pour Noël (les étangs, la plaine, le vol), la chambre, le passage, la fin ; le reste après Noël. Les lots ci-dessous gardent leur détail.

## Pour la session qui arrive

**Un lot par session.** Mathieu te dit lequel. Tu ne fais que lui.

À lire avant, dans cet ordre :

1. `CLAUDE.md`.
2. [docs/progression.md](docs/progression.md) : le fil, les gestes, le contrat d'une halte.
3. Le document de ton lot (colonne « À lire » du tableau).
4. [docs/effets.md](docs/effets.md) si tu fais un effet ; [docs/composer.md](docs/composer.md) si tu composes.
5. Le code de la ville comme modèle : `src/ville/etat.ts`, `piece.ts`, `rendu.ts`, `src/scenes/VilleScene.ts`.

Les règles qui ne se discutent pas :

1. **Une étape par session**, dans l'ordre du document du lot. Chaque étape se fusionne seule dans `main` sans casser le jeu publié.
2. **La logique sans Phaser**, testée. L'écran Phaser reste mince.
3. **Les quatre règles fixes** : 320 × 256, 256 couleurs par ligne pour le pixel art, le pas de 1/50 de seconde, le hasard à graine (`generateur`, `src/core/hasard.ts`). Aucun `Math.random`, aucun `Date` dans la logique.
4. **Une image manquante ne bloque rien** : un remplacement dessiné par code d'abord, les images ensuite.
5. **Tu ne touches pas au code des autres haltes.** Les fichiers communs permis sont listés plus bas.
6. Après chaque changement : `npm run typecheck`, `npm test`, `npm run build`, puis une capture regardée à l'œil (`?test#<nom>`).
7. Tout en français : code, commentaires, tests, commits. Phrases courtes.
8. **Le thème ne s'écrit nulle part dans le jeu** ([docs/progression.md](docs/progression.md), « Vécu, jamais dit »). Les textes du jeu sont proposés à Mathieu avant d'être gardés.
9. Aucun nom, musique ou niveau des jeux d'origine dans le jeu. Leurs images sont permises depuis le 20 décembre 2026, d'abord pour le générique, créditées (`CLAUDE.md`, « Droits »).
10. En fin de session : le tableau des lots ci-dessous, le document du lot (« Où en est la programmation ») et `CLAUDE.md` (« Où sont les choses ») sont à jour ; tout est fusionné dans `main`.

Ce qu'il ne faut pas faire : ajouter une dépendance ; dessiner avec les objets de Phaser (tout passe par le tampon de pixels) ; écrire un second moteur pour ce qui existe (la lumière, la neige, les dialogues, l'inventaire, les lutins) ; refaire le design sans le dire à Mathieu.

## Les lots

| Lot | Quoi | À lire | Dépend de | État | Pour Noël ([PLAN_NOEL.md](PLAN_NOEL.md)) |
| --- | --- | --- | --- | --- | --- |
| 0 | **Le socle** : le fil et la partie gardée, sans Phaser | ce plan, partie « Le socle » | | **fait** (6 décembre 2026) | fait |
| 1 | **Le passage** : la disquette, la cloche, le fil branché sur la ville, la route et l'écran titre | ce plan, partie « Lot 1 » | 0 ; la route fusionnée dans `main` | **fait** (10 décembre 2026) | fait (A1) |
| 2 | **La route dans le fil** : s'arrêter au bout de chaque étape, la voix qui change | [PLAN_ROUTE.md](PLAN_ROUTE.md), étape 11 | 1 | **fait** (19 décembre 2026) | fait (N1) |
| 3 | **La chambre** | [docs/hub.md](docs/hub.md), [PLAN_HUB.md](PLAN_HUB.md) | 0 (1 pour son étape 5) | à faire | oui, simplifiée (A3 à A6) |
| 4 | **La plaine** | [docs/plaine.md](docs/plaine.md) | 0 | en cours : étapes 1 et 2 faites (10 décembre 2026) | oui (B1 à B4) |
| 5 | **L'évasion, le vol** | [docs/evasion.md](docs/evasion.md), partie B | 0 | **fait** (20 décembre 2026) : le vol entier, dans le fil (C1, N3, N4, N7) | fait (C1 à C4) |
| 6 | **Le relais** | [docs/relais.md](docs/relais.md) | 0 | à faire | après Noël |
| 7 | **Les étangs gelés** | [docs/etangs.md](docs/etangs.md) | 0 | étape 1 faite (10 décembre 2026) | oui (D1 à D4) |
| 8 | **L'évasion, à pied** | [docs/evasion.md](docs/evasion.md), partie A | 5 | à faire | après Noël |
| 9 | **Le parc** | [docs/parc.md](docs/parc.md) | 0 | à faire | après Noël ; la fin le montre sans le jouer |
| 10 | **Le chalet** | [docs/chalet.md](docs/chalet.md) | 0 | à faire | après Noël |
| 11 | **La fin** | [docs/histoire.md](docs/histoire.md), quand Mathieu l'aura écrite | 9 | à écrire | oui, sans le parc (A7) |

**L'ordre** va du plus sûr au plus risqué : la plaine reprend le plus de code existant ; le chalet est le genre le plus neuf, et le premier à couper.
Les lots 3 à 10 ne dépendent pas les uns des autres : plusieurs sessions peuvent avancer en même temps, chacune dans son dossier.
Tant que le lot 1 n'est pas fait, une épreuve s'ouvre par son adresse (`#plaine`) et finit sur `this.scene.start('hub')`.

## Les fichiers communs

Une épreuve vit dans `src/<nom>/`, `src/scenes/<Nom>Scene.ts`, `assets/<nom>/`, `tests/<nom>*.test.ts`, `src/music/<nom>.ts`, `docs/<nom>.md`.
Hors de là, elle ne touche que ceci, par de petits ajouts :

| Fichier | Ce qu'on y ajoute |
| --- | --- |
| `src/main.ts` | Son écran dans la liste des scènes. |
| `src/core/depart.ts` | Son nom dans `ECRANS`, pour l'adresse `#<nom>`. |
| `src/scenes/BootScene.ts` | Le chargement de ses images. |
| `src/scenes/fil.ts` (après le lot 1) | Une ligne dans `SCENES` : son écran existe. |
| `scripts/exporter-musique.ts`, `music/README.md`, `tests/musique.test.ts` | Sa musique. |
| `docs/prompts-gemini.md` | Une partie à elle, pour ses images. |
| `CLAUDE.md`, ce plan | « Où sont les choses », l'état du lot. |

Si deux sessions ont touché le même fichier commun : fusionner `main` dans sa branche avant de pousser, garder les deux ajouts.

## Le socle (lot 0, fait)

| Fichier | Contenu |
| --- | --- |
| `src/jeu/progression.ts` | `FIL` (les haltes dans l'ordre), `EPREUVES`, `disquette(epreuve, existe)` (le numéro se compte, lot 1), `JOUETS`. `partieNeuve()`, `halteEnCours(p)`, `finir(p, halte)` (n'avance que si c'est la halte en cours), `sauter(p, existe)` (saute les haltes sans écran), `suivante(halte, existe)` et `finirJusqua(p, halte, existe)` (lot 1 : la route courue d'une traite finit ses étapes), `estFaite`, `jeuFini`, `etapeDeLaRoute(halte)`, `epreuveDe(halte)`, `heure(p)` (la fenêtre de la chambre, 0 à 3), `etatDuJouet(p, jouet)`, `enTexte`, `depuisLeTexte`. |
| `src/jeu/sauvegarde.ts` | `garder(p)`, `reprendre()`, `partieCommencee()`, `effacer()`, dans le `localStorage`, tout protégé. |
| `tests/progression.test.ts` | L'ordre, l'avance, les sauts, les jouets, la partie gardée, les coffres qui refusent. |

La partie tient en un nombre : le rang de la halte à jouer. La sauvegarde garde le **nom** de la halte : si le fil change, une partie gardée retombe juste.
L'inventaire de Peter (`src/jeu/inventaire.ts`) n'est pas gardé pour l'instant : aucune épreuve n'en dépend. Le relais a le sien, vide au départ.

## Lot 1 : le passage

Ce qui relie les haltes. Après lui, le jeu se joue de la ville à la fin, en sautant ce qui n'existe pas.

| Fichier | Créer ou modifier | Contenu |
| --- | --- | --- |
| `src/passage/passage.ts` | créer | Sans Phaser. `planDuPassage(de, vers)` : la suite des temps d'un passage, en pas fixes. De la route vers une épreuve : le grésillement, la ligne de la voix, la cloche, la disquette (jusqu'à un appui), le noir. D'une épreuve vers la route : la cloche, le regard sur la chambre (trois secondes, événement `regard` ; sauté tant que la chambre n'existe pas, [docs/hub.md](docs/hub.md), « Les couleurs qui reviennent »), le noir. Sinon : un fondu. `avancer(etat, appui)` rend les événements (`gresille`, `voix`, `cloche`, `disquette`, `fini`). |
| `src/passage/textes.ts` | créer | La ligne de la voix avant chaque épreuve (une par épreuve, 53 lettres au plus). Elles sont dans chaque document d'épreuve, « Le passage ». |
| `src/passage/rendu.ts` | créer | L'écran de la disquette, dessiné par code : fond bleu nuit, une disquette 3,5 pouces en pixels, « INSÈRE LA DISQUETTE 2 », la main qui la tend en trois poses, la neige derrière. Aucune marque. Le texte s'écrit avec `src/gfx/font.ts`. |
| `src/scenes/PassageScene.ts` | créer | L'écran mince. Reçoit `{ de, vers }`. À `fini`, lance la halte `vers`. S'ouvre seul par `#passage` (de `route-1` vers `relais`). |
| `src/scenes/fil.ts` | créer | Le seul endroit qui sait quel écran joue quelle halte. `SCENES: Record<Halte, string \| null>` (null : pas encore programmée). `halteFinie(scene, halte)` : `finir`, `sauter`, `garder`, puis `PassageScene`. `lancer(scene, halte)` : démarre l'écran de la halte (pour la route, avec `{ etape, uneSeule: true }`). `continuer(scene)` : reprend la partie gardée. |
| `src/scenes/VilleScene.ts` | modifier | À la fin : `halteFinie(this, 'ville')` au lieu de `this.scene.start('hub')`. |
| `src/scenes/RouteScene.ts` | modifier | Le strict minimum : à la fin de la course, `halteFinie(this, 'route-5')`. Le reste (s'arrêter à chaque étape) est le lot 2. |
| `src/scenes/HubScene.ts` | modifier | Reste « À suivre » ; c'est l'écran de la halte `fin` tant que la fin n'existe pas, et de `chambre` tant qu'elle n'existe pas (alors elle est sautée). |
| `src/menu/menu.ts`, `src/scenes/MenuScene.ts` | modifier | Le choix CONTINUER, seulement si `partieCommencee()`. Il appelle `continuer`. JOUER efface la partie gardée et repart de la bouteille. |
| `src/core/depart.ts`, `src/main.ts` | modifier | L'écran `passage`. |
| `docs/ecran-titre.md`, `docs/ville.md` | modifier | L'ordre des écrans, le nouveau choix. |
| `tests/passage.test.ts`, `tests/menu.test.ts` | créer, modifier | Voir les critères. |

**Fait le 10 décembre 2026 (session A1).** Ce qui diffère du tableau :

- `planDuPassage(de, vers, { existe })` et `avancer(etat, appui)` rendent aussi `insere` (l'appui) et `tic` (la tête du lecteur). Avant le parc, pas de poste : la ligne du journal, sans grésillement.
- L'écran de la disquette (repris le 11 décembre 2026, à la demande de Mathieu) : la disquette est posée dans le vide, à plat : on n'en voit que la tranche. La main de l'enfant arrive, un crayon de couleur entre ses cinq doigts, le bras dans une manche de laine rouge aux proportions d'un vrai enfant, et dessine sur l'étiquette (le crayon prend la couleur du trait, il gratte, il se lève entre deux traits). La main repart ; la disquette décolle, se redresse en faisant un tour sur elle-même (on voit passer son dos et son moyeu) et vole jusqu'au-dessus du lecteur : on découvre le numéro et l'étoile coloriée. Tout cela en polygones, en perspective, éclairé selon l'angle (`src/passage/disquette3d.ts`, `src/passage/main.ts`) ; l'étiquette en traits (`src/passage/etiquette.ts`). Au-dessus du lecteur, une lueur chaude l'entoure, deux flèches montrent la fente. Un appui (un appui trop tôt presse le rituel sans rien sauter) : la disquette descend dans la fente, le voyant s'allume. L'invite dit « ENTRÉE : INSÉRER » (ou « TOUCHE POUR INSÉRER », « A : INSÉRER »). Le lecteur de l'Amiga se fait entendre trois secondes (le moteur, la tête qui file, un « clic » par piste ; `lecteurDeDisquette`, `src/audio/audio.ts`). Le minutage du rituel : `RITUEL`, `src/passage/passage.ts`.
- La route n'a lu que `etape` (pour CONTINUER) ; `uneSeule` attend le lot 2. Courue d'une traite, elle finit toutes ses étapes d'un coup (`finirJusqua`) ; une épreuve qui a son écran, en chemin, l'arrêterait et resterait à jouer.
- `halteFinie` mène toujours à `suivante(halte)` : une halte ouverte par son adresse ne change pas la partie gardée, mais le fil continue.
- `#passage` montre la disquette 2 : l'épreuve demandée compte toujours, même sans écran.
- Le temps de calcul d'une image : 1,3 ms en moyenne, 3,3 ms au pire une fois lancé (mesuré dans Node).

Critères de validation :

- Un passage vers une épreuve joue, dans l'ordre : le grésillement, la voix, la cloche, la disquette, le noir. La disquette attend un appui, et pas avant une seconde.
- Le numéro de la disquette se compte (décidé pour Noël, [PLAN_NOEL.md](PLAN_NOEL.md), partie 2) : la ville et la route sont la 1, puis chaque épreuve qui a son écran prend le numéro suivant. À Noël : 2, 3, 4. `DISQUETTE` devient une fonction de ce qui existe.
- Chaque ligne de la voix fait 53 lettres au plus, dit « tu », ne porte aucun prénom ni aucun mot interdit ([docs/progression.md](docs/progression.md), règle 6).
- L'écran de la disquette fait 320 × 256, 256 couleurs au plus par ligne.
- Une halte sans écran est sautée : avec les seules ville et route, on va du chat à « À suivre » sans voir de disquette.
- Sans partie gardée, le menu ne change pas. Avec, CONTINUER reprend à la bonne halte.
- Le même passage, rejoué, donne les mêmes événements aux mêmes pas.
- À l'œil : `?test#passage`, sur PC et sur téléphone.

## Lot 2 : la route dans le fil

Le détail est l'étape 11 de [PLAN_ROUTE.md](PLAN_ROUTE.md). En bref :

- `RouteScene` reçoit `{ etape, uneSeule }`. Avec `uneSeule`, l'étape finie rend `etape-finie` après l'éclat blanc, et l'écran appelle `halteFinie(this, 'route-N')`.
- Sans `uneSeule` (l'adresse `#route`, ou le poste une fois le jeu fini) : les cinq étapes d'affilée, comme aujourd'hui.
- La voix prend le ton de l'étape ; à l'étape 1, elle est hachée (des points à la place de mots). Tant que le relais n'existe pas, elle est nette dès l'étape 2 ([PLAN_NOEL.md](PLAN_NOEL.md), partie 2).
- En bonus : une station de plus sur le poste, l'air de la dernière épreuve finie.

**Fait le 19 décembre 2026 (session N1 de [PLAN_NOEL.md](PLAN_NOEL.md)).** Le détail : [PLAN_ROUTE.md](PLAN_ROUTE.md), partie 9, « Étape 11 ». La station de plus attend après Noël.

## La musique des épreuves

Chaque épreuve a son morceau, composé par code dans `src/music/<nom>.ts`. Il ne bloque aucune étape : sans lui, l'épreuve joue avec ses bruitages.
Avant de composer : [docs/composer.md](docs/composer.md), mesurer avec `npm run ecoute`, faire écouter.
**Un fil musical** : chaque morceau cite quelques notes de l'air de la route (`src/music/route.ts`), à sa façon. À la fin de l'épreuve, on doit pouvoir le fredonner.

## Les images

Chaque document d'épreuve liste ses images. Pour chacune : un prompt dans `docs/prompts-gemini.md`, testé par Mathieu dans Gemini ; l'image de départ dans `assets/sources/` ; la conversion par `npm run couches`.
Une image n'est gardée qu'avec l'accord de Mathieu, vue dans l'écran du jeu.

## Le message pour ouvrir une session

À coller tel quel, en changeant le numéro :

> Lis `CLAUDE.md`, puis `PLAN_FIL.md` et `docs/progression.md`. Tu fais le **lot N** de `PLAN_FIL.md`, et seulement lui : la prochaine étape pas encore faite de son document. Suis les règles de « Pour la session qui arrive ». Avant de coder, dis-moi en cinq lignes ce que tu vas faire et ce que tu attends de moi (images, textes à valider). À la fin, mets à jour l'état du lot et fusionne dans `main`.
