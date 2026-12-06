# Les étangs gelés (épreuve 3, la toupie)

En réserve depuis le 2 décembre 2026 ([mondes.md](mondes.md)), retenue le 6 décembre 2026 pour le fil ([progression.md](progression.md)).
Lot 7 de [PLAN_FIL.md](../PLAN_FIL.md). Rien n'est encore programmé.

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

Rien n'est fait.
