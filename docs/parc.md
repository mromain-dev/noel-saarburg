# Le parc (l'épilogue, la fenêtre)

Conçu le 2 décembre 2026 ([mondes.md](mondes.md)), précisé le 6 décembre 2026 pour le fil ([progression.md](progression.md)).
Lot 9 de [PLAN_FIL.md](../PLAN_FIL.md). Rien n'est encore programmé.

## En bref

Après l'évasion. Le matin de Noël.
Le parc qu'on voit depuis le début par la fenêtre de la chambre : la balançoire à deux sièges, les buissons, la clôture de piquets.
Une arène vue de dessus, en cases, pour **deux joueurs sur le même écran** : une bataille de boules de neige. Seul, on joue avec l'enfant, mené par le jeu.
Ce n'est pas un combat contre un méchant : c'est une partie, un matin de Noël.

Durée : trois manches, trois à quatre minutes. Jeu évoqué : Dynablaster (l'arène en cases, la boule qui éclate en croix, les bonus, à plusieurs sur un écran ; ni ses personnages, ni ses niveaux).

## Le passage

Pas de voix dans le poste : l'enfant est là. Avant la disquette 7, une ligne du journal : « Le matin. Dehors, quelqu'un t'attend. »

## Ce qu'on fait

**L'arène** : 15 × 11 cases de 16 pixels (240 × 176), au milieu de l'écran. Autour, le parc.

| Case | Ce que c'est |
| --- | --- |
| Le piquet | Un piquet de clôture : il ne bouge pas. Un sur deux, en damier, comme dans le jeu évoqué. |
| Le tas de neige | Il barre le passage. Une boule qui éclate le fait fondre. Parfois, un bonus dessous. |
| Le bonhomme de neige | Comme un tas, mais il tombe en trois morceaux, et son chapeau roule. |
| La balançoire | Au milieu, deux cases. On passe dessous. |

- **Poser une grosse boule de neige** : elle gonfle deux secondes, puis éclate en croix, sur deux cases de chaque côté.
- **Être pris dans l'éclat** : on est couvert de neige, on se secoue pendant une seconde et demie. L'autre marque un point. Personne n'est éliminé.
- **Une manche** dure soixante secondes. Celui qui a le plus de points la gagne. Trois manches.
- **Les bonus**, sous la neige :

| Bonus | Effet |
| --- | --- |
| La moufle | Une boule de plus à la fois. |
| L'écharpe | L'éclat va une case plus loin. |
| Les patins | On marche plus vite. |
| La luge | On pousse une boule devant soi. |
| Le bonnet à l'envers | Pendant dix secondes, les commandes sont à l'envers. C'est le mauvais tour : il fait rire, il ne fait pas perdre. |

**Seul.** L'enfant est mené par le jeu. Il joue bien, mais il n'est pas méchant : il rit quand il est pris, il attend qu'on se soit secoué. Qu'on gagne ou qu'on perde les manches, l'épreuve est finie : pas de défaite, pas de Guru Meditation.

**À deux.** Le premier joueur est Peter, le second est l'enfant. Deux manettes, ou le clavier partagé, ou un écran tactile à deux mains.

**Ensuite.** Le jeu fini, le parc reste ouvert par la fenêtre de la chambre : on y revient jouer à deux quand on veut. On y choisit alors le nombre de manches.

## Le geste et le sourire (entre nous)

- **Le geste** : jouer à deux. C'est tout. Il n'y a plus rien à sauver.
- **Ce qu'on voit** : Peter et l'enfant ont la même taille à l'écran, 16 × 16 pixels. Depuis le haut, on ne sait plus lequel est le grand.
- **Le sourire** : celui qui vient d'être pris se secoue comme un chien. Et le mauvais tour du bonnet.
- **Après la troisième manche** : aucun tableau des scores triomphant. Les deux vont s'asseoir sur la balançoire. Elle bouge. C'est là que commence la fin, à écrire par Mathieu ([histoire.md](histoire.md)).

## L'écran

- 320 × 256. L'arène au milieu ; en haut, les points de chacun (des boules de neige alignées) et le temps de la manche (un bonhomme de neige qui fond).
- Autour de l'arène : le parc de la photo, le toboggan, la cabane, les résidences au fond. Le soleil bas passe entre les branches : des ombres longues sur la neige, celles de l'heure 3 de la chambre ([hub.md](hub.md)).
- Les traces de pas restent dans la neige pendant la manche.

## Les commandes

| | Marcher | Poser une boule |
| --- | --- | --- |
| Joueur 1, clavier | les quatre flèches | Entrée |
| Joueur 2, clavier | Z, Q, S, D | Espace |
| Manettes | croix ou stick | bouton du bas |
| Doigt, seul | une croix à gauche | un bouton à droite |
| Doigts, à deux | une croix et un bouton dans chaque coin du bas, un joueur de chaque côté | |

`src/input/actions.ts` ne connaît qu'un joueur : il faut une lecture par joueur (`lireLesActions` par manette et par moitié du clavier). C'est le seul ajout aux commandes communes ; il ne change rien pour les autres écrans.

## Le son

- **La musique** : `src/music/parc.ts`, vive, joyeuse, en majeur, à sifflet. L'air de la route en fête.
- **Les bruitages**, calculés : la boule qui gonfle, l'éclat (un « pof » sourd, pas une explosion), la neige qui fond, le bonus, les rires (deux hauteurs : un par joueur).

## Ce qu'on reprend

| Brique | Où |
| --- | --- |
| Une carte en texte et ses cases | `src/ville/carte.ts` (le modèle) |
| La boule de neige, son icône | `src/ville/combat.ts`, `lutins.ts` |
| Le parc et ses images | `assets/hub/` (quand la chambre les aura) |
| Les ombres longues, la lumière du matin | `src/gfx/lumiere.ts`, `src/gfx/relief.ts` |
| Les manettes | `src/input/gamepad.ts` |

## Les images

| Image | Taille à l'écran |
| --- | --- |
| Le parc vu de dessus, le matin, l'arène laissée en neige unie | 320 × 256 |
| Les cases : le piquet, le tas de neige (trois états), le bonhomme (trois états), la balançoire | 16 × 16 |
| Planche de Peter et planche de l'enfant, vus de dessus : quatre directions, poser, se secouer, rire | 16 × 16 |
| La grosse boule (trois tailles), l'éclat (centre, bras, bout), les cinq bonus | 16 × 16 |
| Les deux assis sur la balançoire, de dos | 48 × 48 |

Palette : celle de la chambre, pour que ce soit le même parc.

## Les étapes

1. **La logique, sans image.** `src/parc/arene.ts` (la carte, tirée de la graine, toujours jouable), `etat.ts`, `parc.ts` (`avancer(etat, actionsDe1, actionsDe2)`), `boules.ts` (l'éclat en croix, les chaînes), `bonus.ts`, `tests/parc.test.ts`.
   - Les deux coins de départ sont libres ; chaque joueur peut toujours poser une boule et s'en écarter.
   - L'éclat s'arrête aux piquets ; il fait fondre le premier tas, pas le suivant.
   - Une boule prise dans un éclat éclate à son tour.
   - Personne n'est éliminé ; une manche dure soixante secondes, au pas près.
   - La même graine et les mêmes actions donnent la même manche.
2. **L'enfant mené par le jeu.** `src/parc/enfant.ts` : il fuit les éclats, cherche les bonus, pose des boules. Il ne pose jamais une boule sur un joueur qui se secoue.
   - Sur cent graines, il ne se prend presque jamais dans son propre éclat.
   - Un joueur de test qui ne fait rien n'est pas harcelé : pas plus d'un point pris toutes les dix secondes.
3. **L'écran, dessiné par code**, à un et à deux joueurs. `src/parc/rendu.ts`, `src/scenes/ParcScene.ts`, l'adresse `#parc` (`?joueurs=2`).
4. **La lumière du matin, les traces, les images.**
5. **Le son, la musique, la balançoire** : `halteFinie(this, 'parc')`.

## Questions pour Mathieu

- **Est-ce bien le jeu** que vous vous disputiez ? Un souvenir précis à y mettre (un bonus, un mauvais tour, une façon de tricher) ?
- **Qui est le joueur 2** à l'écran : l'enfant, toujours ?
- **La fin** sur la balançoire : à écrire par toi.

## Où en est la programmation

Rien n'est fait.
