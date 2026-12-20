# Les étangs gelés (épreuve 3, la toupie)

En réserve depuis le 2 décembre 2026 ([mondes.md](mondes.md)), retenue le 6 décembre 2026 pour le fil ([progression.md](progression.md)).
Lot 7 de [PLAN_FIL.md](../PLAN_FIL.md). L'étape 1 est faite : la glisse, sur un étang d'essai (`#etangs`).

## En bref

Après l'étape 3 de la route (2006, le brouillard). La nuit claire, la lune.
Des étangs gelés, reliés par des chenaux, au milieu des bouleaux et des sapins : le plateau des Mille Étangs, près de Lure.
**On joue l'enfant**, pour la première fois. Il glisse sur la glace, en patins. Pas de frein : on prend de l'élan, on se laisse porter, on vire.
Des étoiles sont tombées sur la glace. Il les ramasse. Peter est sur la rive, sa lanterne à la main : il regarde.

Durée : trois à quatre minutes. Jeu évoqué : Spindizzy Worlds (l'élan, la glisse, des tableaux reliés qu'on explore ; pas ses chutes dans le vide, ni son chronomètre).

## Le passage

La ligne de la voix, avant la disquette 4 : « Tu sais patiner ? Moi oui. Regarde ! »

## Ce qu'on fait

- **Glisser.** La direction donne une poussée, pas une vitesse. Sans rien toucher, on continue tout droit, longtemps.
- **Virer.** On tourne en penchant : plus on va vite, plus le virage est large.
- **S'arrêter.** Il n'y a pas de frein. On s'arrête contre une congère de la rive (un « pouf », de la neige qui vole), ou en tournant en rond.
- **Tournoyer.** Agir fait une pirouette : on garde son élan, on change de sens d'un coup. C'est la toupie.
- **Ramasser les étoiles** : on passe dessus. Elles tintent, chacune sa note.

**Cinq étangs**, un écran chacun, reliés par des chenaux. On passe de l'un à l'autre en glissant par le chenal : l'écran change d'un coup, comme d'un tableau à l'autre.

| Étang | Ce qu'on y apprend | Étoiles |
| --- | --- | --- |
| 1. Le petit étang | Glisser, virer, s'arrêter dans la neige. | 3 |
| 2. L'étang aux roseaux | Passer entre les touffes de roseaux. | 4 |
| 3. Le grand étang | La vitesse : de longues courbes. Une île au milieu. | 5 |
| 4. L'étang noir | La glace mince, plus sombre : elle craque, on rebondit vers la rive. | 4 |
| 5. L'étang de la lune | Un rond presque parfait. Les étoiles y sont en cercle. | 5 |

- **La glace mince** ne casse pas : elle craque, plie, et renvoie l'enfant en arrière, en riant. Personne ne tombe à l'eau.
- **On ne perd pas.** Pas de chronomètre, pas de vie, pas de Guru Meditation. C'est la seule épreuve sans défaite, avec le relais.
- **La fin** : les vingt et une étoiles ramassées, ou dix-sept au moins et un tour par le dernier étang. Elles remontent au ciel.
- **Si on traîne** (deux minutes sans étoile nouvelle) : une étoile qui reste se met à briller plus fort. Le jeu aide sans rien dire.

## Le geste et le sourire (entre nous)

- **Le geste** : jouer, pour rien. Le joueur n'a rien à sauver ni à vaincre pendant trois minutes. L'adulte, lui, tient la lanterne.
- **Ce qu'on voit** : les patins laissent un trait sur la glace. Tout le trajet reste dessiné. Peter suit l'enfant le long de la rive ; sa lanterne éclaire la glace près de lui.
- **Ce qu'on entend** : dans le poste, l'enfant rit quand il va vite, et crie « encore ! » après une pirouette.
- **Le sourire** : à la fin, la vue s'élève. On voit les cinq étangs ensemble, et les traits des patins : le dessin que le joueur a fait sans le savoir. Les étoiles remontent le long des traits.

## L'écran

- 320 × 256, vue de dessus, un peu penchée. Pas de vue en losange : la glisse se lit mieux à plat, et le code reste simple.
- L'enfant fait 12 × 16 pixels. Son ombre est sous lui : elle dit où il est quand il tournoie.
- En haut : les étoiles ramassées, en petites lumières. Rien d'autre.
- La glace reflète la lune et la lanterne (`src/gfx/lumiere.ts`, les reflets). Les traits des patins sont une couche à part, gardée pour tout l'étang.
- Ce qui bouge : les étoiles qui scintillent (cycle), les roseaux dans le vent, la neige des congères qui vole, un peu de brume au ras de la glace (`src/gfx/brume.ts`).
- La vue d'ensemble de la fin : les cinq étangs réduits, sur un écran.

## Les commandes

| | Pousser, virer | Tournoyer |
| --- | --- | --- |
| Clavier | les quatre flèches | Espace |
| Manette | le stick, de préférence (la croix marche) | bouton du bas |
| Doigt | toucher l'écran : l'enfant est poussé vers le doigt | toucher deux fois |
| Manette à l'écran (au doigt, à côté de l'image) | le stick | TOURNE |
| Téléphone penché (en bonus) | pencher le téléphone | toucher |

La manette et le doigt sont les meilleures façons d'y jouer. Le téléphone penché est prévu par la conception : à faire en dernier, s'il se règle bien.

## Le son

- **La musique** : `src/music/etangs.ts`, légère, à trois temps, une valse pour patiner. Glockenspiel et cordes. Elle cite l'air de la route, en majeur.
- **Les étoiles** tintent sur les notes de la gamme du morceau : en les ramassant, on joue par-dessus la musique.
- **Les bruitages**, calculés : la lame sur la glace (un bruit filtré, plus aigu quand on va vite), le « pouf » de la congère, le craquement de la glace mince.

## Ce qu'on reprend

| Brique | Où |
| --- | --- |
| Une carte en texte et ses cases | `src/ville/carte.ts` (le modèle) |
| La glisse et l'adhérence | `src/route/conduite.ts` (le volant qui glisse : le modèle, pas le code) |
| Les reflets, la lanterne | `src/gfx/lumiere.ts`, `src/ville/lumiere.ts` |
| La brume, la neige, le cycle | `src/gfx/brume.ts`, `neige.ts`, `cycle.ts` |
| Les lutins | `src/gfx/lutin.ts` |

## Les images

| Image | Taille à l'écran |
| --- | --- |
| Les cinq étangs, vus de dessus, la glace en magenta (elle est peinte par le code, avec ses reflets) | 320 × 256 chacun |
| Planche de l'enfant en patins : huit directions, la pirouette en quatre poses, le « pouf » | 12 × 16 |
| Peter sur la rive, la lanterne levée, vu de dessus | 16 × 24 |
| Les roseaux, les congères, l'île | à relever |

Palette commune aux cinq étangs. L'enfant garde ses couleurs de l'intro (cheveux châtain clair).

## Les étapes

1. **La glisse, sur un étang nu.** `src/etangs/glisse.ts` (l'élan, le virage, la pirouette, la congère), `etat.ts`, `tests/etangs.test.ts`. Et tout de suite un écran d'essai dessiné par code (`#etangs`), car la sensation ne se teste pas : elle se règle à la main, avec Mathieu.
   - Sans commande, l'enfant garde 90 % de sa vitesse après une seconde.
   - Une congère l'arrête ; il ne sort jamais de la glace.
   - La même graine et les mêmes actions donnent le même trajet.
2. **Les cinq étangs.** `carte.ts`, `etoiles.ts`, les chenaux, la glace mince, la fin, l'aide.
   - Chaque étoile peut être atteinte (un joueur de test les ramasse toutes).
   - On ne peut être bloqué nulle part.
3. **L'écran complet, dessiné par code** : les traits des patins, Peter sur la rive, la vue d'ensemble de la fin.
4. **La lumière, les reflets, la brume.** Des brouillons d'abord pour la glace ([effets.md](effets.md)).
5. **Les images.**
6. **Le son, la musique, la fin** : `halteFinie(this, 'etangs')`.

## Questions pour Mathieu

- **Des patins, ou des bottes** qui glissent ? Les patins font un plus beau trait.
- **Un vrai étang** des Mille Étangs à faire reconnaître ?
- **Le téléphone penché** : on essaie ?

## Où en est la programmation

**Étape 1, faite le 10 décembre 2026 (session D1)** : la glisse, sur un étang nu, et son écran d'essai dessiné par code.

- **L'adresse** : `#etangs` (Échap ramène à l'écran titre). `?banc#etangs` ouvre le banc de la glisse : des curseurs pour régler la sensation à la main, le temps de calcul de l'image, « Copier mes réglages » pour les renvoyer. `?graine=42` donne un autre étang.
- **La glisse** (`src/etangs/glisse.ts`) : tous les réglages dans `GLISSE`. La direction pousse ; sans commande, on garde 92 % de sa vitesse après une seconde (`garde`). Pousser de côté tourne la vitesse sans la perdre : le rayon vaut vitesse² / `virage`, plus large quand on va vite. Pousser à l'envers retient un peu (`retenue`), ce n'est pas un frein. La pirouette garde l'élan et part dans l'autre sens, ou vers où l'on pousse ; deux tours en une demi-seconde, un petit saut.
- **La congère** : une bande de neige tassée sur le bord de la glace (`neige`, 10 pixels). Elle amortit d'autant plus qu'on s'y enfonce (`amorti`) : on s'arrête en un quart de seconde environ, jamais d'un coup, jamais de rebond. Un « pouf » de neige vole au-dessus de `vitessePouf`. Le bord ne se passe jamais. On repart en poussant vers la glace.
- **L'état** (`src/etangs/etat.ts`) : l'étang (un ovale bosselé tiré de la graine), l'enfant, les traits des patins (une couche de 320 × 256 gardée pour tout l'étang), la neige qui vole (un réservoir de 48 flocons).
- **Les commandes** (`src/etangs/commandes.ts`) : les flèches ou Z Q S D, Espace ; le stick en continu, la croix, le bouton du bas ; le doigt pousse l'enfant vers lui, deux touches rapides font la pirouette. Le clavier et les boutons passent par `src/input/actions.ts`.
- **L'image d'essai** (`src/etangs/rendu.ts`) : la neige et les sapins au clair de lune, la congère, la glace et le reflet de la lune, quelques fêlures, les deux traits des patins, l'enfant (quatre poses de 12 × 16, dessinées par code) et son ombre, il penche dans les virages. Le fond se fait une fois ; les traits s'y ajoutent au fur et à mesure.
- **La mesure** (navigateur sans fenêtre, 10 décembre) : 0,05 ms par image en moyenne, 1,4 ms au pire ; aucune mémoire jetée par l'image (2 000 images d'affilée).
- **Les tests** (`tests/etangs.test.ts`) : les 90 %, la poussée qui n'est pas une vitesse, la vitesse la plus grande, le virage plus large quand on va vite, la pirouette, la congère qui arrête en douceur, on repart de la congère, jamais hors de la glace (6 000 pas au hasard, et les réglages les plus forts du banc), même graine même trajet, les traits, les commandes, l'image sous 256 couleurs par ligne.
**Étape 2 réduite, faite le 20 décembre 2026 (session N5 de [PLAN_NOEL.md](../PLAN_NOEL.md))** : les trois étangs, les chenaux, les treize étoiles, l'aide discrète et la fin.

- **Les trois étangs** (`src/etangs/carte.ts`, `src/etangs/glisse.ts`) : le petit étang (3 étoiles, chenal est à `y = 104`), le grand étang avec son île centrale enneigée (5 étoiles, chenaux ouest à `y = 104` et est à `y = 168`) et l'étang de la lune, presque rond (5 étoiles en cercle, chenal ouest à `y = 168`). Pas de glace mince dans la version de Noël. La géométrie réutilise une distance signée unifiée (`profondeur`) avec union douce des chenaux et soustraction de l'île.
- **Les treize étoiles, l'aide et la fin** (`src/etangs/etoiles.ts`, `src/etangs/etat.ts`) : les étoiles se ramassent au passage (chacune avec sa note `0` à `7`). Aucune défaite possible. Après deux minutes sans étoile nouvelle (`DELAI_AIDE = 6000` pas), une étoile restante brille plus fort (et si elle est sur un autre étang, un scintillement doré apparaît à l'entrée du chenal qui y mène). La fin (`fini`) se déclenche avec les 13 étoiles, ou avec 11 étoiles au moins dont les 5 de l'étang de la lune. Les traits des patins sont gardés dans un tampon par étang (`traitsParEtang`).
- **L'affichage d'essai** (`src/etangs/rendu.ts`, `src/scenes/EtangsScene.ts`) : le fond est repeint au changement d'étang, l'île porte deux sapins, les étoiles scintillent sur la glace et un bandeau de treize petites lumières tient en haut de l'écran (bande dégagée de sapins). `?etang=0|1|2` permet d'ouvrir directement un étang (`?test&etang=1#etangs`). Les étangs ne sont pas encore dans `SCENES` (c'est la session N8).
- **Les tests** (`tests/etangs.test.ts`, 24 tests) : structure des trois étangs et des treize étoiles en glace libre, traversée des chenaux dans les deux sens (`0 → 1 → 2 → 1 → 0`) avec conservation des traits par étang, joueur de test autonome qui ramasse les treize étoiles sur plusieurs graines (`1986`, `42`, `7`), fin réduite (11 étoiles dont les 5 de la lune), absence de blocage sur une grille dense de points de chaque étang, aide discrète, et rendu des trois étangs sous 256 couleurs par ligne et tous opaques.
- **Les prompts** (`docs/prompts-gemini.md`, partie Y, correspondant à la partie T du plan de Noël) : deux planches entières sur fond magenta pur `#ff00ff` (les trois étangs vus de dessus avec la glace en magenta uni, et douze sujets de bords : arbres, congères/rocher et Peter sur la rive avec sa lanterne en quatre directions).
- **Vérifications** : `npm run typecheck`, `npm test` (59 fichiers, 731 tests passés) et `npm run build` OK ; les trois étangs vérifiés à l'œil dans Chrome sans fenêtre (`?test&etang=0|1|2#etangs`).
- **La suite** : l'écran complet, les traits de la vue d'ensemble, l'enfant en images, le son et l'entrée dans `SCENES` (session N8).

- **Les images intégrées (20 décembre 2026)** : `npm run couches -- assets/etangs/couches.json` convertit les trois planches sur la palette de la marche (`assets/marche/marche.palette.json`, 200 couleurs) : l'enfant en 13 poses (8 directions, 4 poses de pirouette, le « pouf »), les 8 éléments de berge (petit sapin, grand sapin, bouleau, duo de sapins, deux congères, buisson, rocher enneigé) et Peter sur la rive avec sa lanterne en 4 directions (plus `etang-petit.png`, `etang-grand.png`, `etang-lune.png` convertis en réserve). `src/etangs/images.ts` les prépare sans Phaser ; `BootScene` les charge ; `RenduDesEtangs` les pose (les rives et la glace restent calculées par `profondeur` pour coller exactement à la physique ; `?dessins#etangs` garde les dessins faits par code). Vérifié à l'œil sur les trois étangs (`?test&etang=0|1|2#etangs`) et par un test sur les vrais PNG (25/25 tests, sous 256 couleurs par ligne et tous opaques).

**Pour Mathieu** : essayer la glisse, les images et le passage entre les trois étangs (`#etangs`, `?etang=1#etangs`, `?etang=2#etangs`), et comparer avec `?dessins#etangs`. Dis-moi si tu veux garder les bouleaux ou retoucher la taille de Peter.
