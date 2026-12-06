# Le chalet (épreuve 2, la boule à neige)

Proposé par Claude et validé par Mathieu le 6 décembre 2026 ([progression.md](progression.md)).
Lot 10 de [PLAN_FIL.md](../PLAN_FIL.md) : le dernier à faire, et le premier à couper si le temps manque. Rien n'est encore programmé.

## En bref

Après l'étape 2 de la route (2016, la nuit des crêtes). La nuit, il neige.
Un chalet au milieu des sapins : celui du premier dessin de la lettre. Dedans, le poêle faiblit. Dehors, la nuit sera longue et de plus en plus froide.
Vue de dessus, la clairière. Peter rentre du bois, ouvre des chemins dans la neige, et tient le feu jusqu'au matin.

Durée : quatre à cinq minutes. Jeu évoqué : Dune (une récolte, une échéance, des choix ; pas son désert, ni ses armées).

## Le passage

La ligne de la voix, avant la disquette 3 : « Il fait froid, ici. Chez nous, il y avait le poêle. »

## Ce qu'on fait

**La clairière** tient sur un écran : une grille de 20 × 13 cases de 16 pixels. Le chalet est au milieu. Autour : le bûcher, la forêt, la souche et sa hache, la remise.

**Une seule jauge : la fenêtre du chalet.** Elle est dorée quand il fait bon. Elle pâlit, puis bleuit quand le feu baisse. Du givre monte alors sur les bords de l'écran. Pas de chiffre.

| On fait | Comment | Ce que ça coûte |
| --- | --- | --- |
| Prendre des bûches au bûcher | agir, à côté | Le bûcher n'en a que douze. |
| Ramasser des branches en forêt | agir, à côté d'une branche | C'est loin. Une branche chauffe peu. |
| Fendre un tronc à la souche | agir, trois coups | Du temps ; un tronc donne quatre bûches. |
| Porter | on porte une à trois bûches | Plus on porte, plus on marche lentement. |
| Nourrir le poêle | agir, à la porte du chalet | Une bûche chauffe trente secondes. |
| Ouvrir un chemin | marcher dans la neige profonde la tasse | Lent la première fois, rapide ensuite. |

**La nuit en trois temps**, puis le matin :

| Temps | Durée | Ce qui change |
| --- | --- | --- |
| Le soir | 60 s | Il neige doucement. Le bûcher est plein. On apprend. |
| La nuit | 80 s | Le froid : une bûche ne chauffe plus que vingt secondes. La neige recouvre les chemins peu à peu. |
| Le vent | 80 s | Les rafales (`src/ville/neige.ts`) : elles comblent les chemins d'un coup, elles poussent Peter. Le bûcher est vide : il faut la forêt ou la souche. |
| Le matin | 20 s | Le ciel s'éclaire. Le feu a tenu. |

**Les choix** : vider le bûcher tout de suite ou le garder pour le vent ; fendre des troncs pendant qu'il fait bon ; garder un chemin ouvert vers la forêt. C'est court, mais on décide.

**La défaite** : la fenêtre devient bleue et le reste dix secondes. Guru Meditation, puis on reprend au début du temps en cours, avec le bois qu'on avait à ce moment-là.

## Le geste et le sourire (entre nous)

- **Le geste** : rentrer le bois, garder le feu. Quelqu'un veille à ce qu'il fasse chaud.
- **Ce qu'on voit** : à la fenêtre dorée, une petite silhouette regarde Peter travailler. Quand il fait bon longtemps, elle quitte la fenêtre. Au matin, par la vitre : un fauteuil, une grande silhouette assise, une petite endormie contre elle.
- **Le sourire** : au matin, la fumée monte toute droite. Sur la vitre embuée, un petit doigt dessine un soleil, comme la main dans le givre de l'intro.
- On n'entre jamais dans le chalet. On ne voit jamais les visages.

## L'écran

- 320 × 256, vue de dessus, un peu penchée : on voit le toit et la façade du chalet.
- En haut à droite : les bûches qu'on porte (une à trois icônes). Rien d'autre.
- Le ciel ne se voit pas : l'heure se lit à la teinte de la neige, par table de correspondance (la méthode des voiles, [effets.md](effets.md)).
- La lumière : la fenêtre éclaire la neige devant elle, plus ou moins loin selon le feu. Peter porte sa lanterne (`src/gfx/lumiere.ts`).
- Les traces de pas restent dans la neige, et se comblent.

## Les commandes

| | Marcher | Agir |
| --- | --- | --- |
| Clavier | les quatre flèches | Espace |
| Manette | croix ou stick | bouton du bas |
| Doigt | toucher une case : Peter y va par le plus court chemin | toucher la chose : il y va et agit |

Au doigt, c'est le « pointer » de Dune : on désigne, il fait.

## Le son

- **La musique** : `src/music/chalet.ts`, calme, boisée, à trois temps. Elle s'amincit quand le feu baisse (une voie se tait), et revient quand on le nourrit.
- **Les bruitages**, calculés : la hache, la bûche dans le poêle (un souffle chaud), les pas dans la neige profonde et dans la neige tassée, le vent (il existe), le feu qu'on entend de près.

## Ce qu'on reprend

| Brique | Où |
| --- | --- |
| Une carte en texte et ses cases | `src/ville/carte.ts` (le modèle) |
| Le vent et ses rafales, la neige qu'il pousse | `src/ville/neige.ts` |
| La lumière, les lampes, les ombres | `src/ville/lumiere.ts`, `src/gfx/lumiere.ts` |
| La neige qui tient sur les rebords | `src/gfx/relief.ts` |
| Les voiles par table de correspondance | `src/gfx/brume.ts` |
| Le givre sur l'écran | `src/ouverture/` (le givre de la fenêtre) |

## Les images

| Image | Taille à l'écran |
| --- | --- |
| La clairière vue de dessus, sans le chalet ni les arbres du premier plan | 320 × 256 |
| Le chalet, vu de trois quarts dessus, fenêtre en magenta (elle est peinte par le code) | environ 96 × 80 |
| Les sapins du premier plan, le bûcher (plein, à moitié, vide), la souche, la remise | à relever |
| Planche de Peter vu de dessus : la marche dans quatre directions, porter, fendre | 16 × 24 |
| Les deux silhouettes à la fenêtre, et celles du matin | 24 × 24 |

Palette : celle du chalet de la route (`assets/route/`) si elle convient, pour que ce soit le même chalet.

## Les étapes

1. **La logique, sans image.** `src/chalet/carte.ts`, `etat.ts`, `chalet.ts` (`avancer(etat, actions)`), `feu.ts` (la chaleur, ce que vaut une bûche à chaque temps), `neige.ts` (la profondeur par case, les chemins, les rafales), `chemin.ts` (le plus court chemin, pour le doigt), `tests/chalet.test.ts`.
   - Un joueur de test raisonnable tient jusqu'au matin ; un joueur qui ne fait rien perd pendant la nuit.
   - Le bois ne se crée pas : le compte des bûches (bûcher, troncs, branches, portées, brûlées) est toujours juste.
   - Porter trois bûches est plus lent que deux, que une.
   - Un chemin tassé est plus rapide ; une rafale le comble.
   - La même graine et les mêmes actions donnent la même nuit.
2. **L'écran, dessiné par code.** `src/chalet/rendu.ts`, `src/scenes/ChaletScene.ts`, l'adresse `#chalet`.
3. **Régler avec Mathieu** : est-ce amusant ? Les durées, la valeur d'une bûche, la place des choses. Si ce n'est pas amusant après deux réglages, on coupe l'épreuve : le fil la saute.
4. **La lumière, la neige, le givre.**
5. **Les images.**
6. **Le son, la musique, le matin** : `halteFinie(this, 'chalet')`.

## Questions pour Mathieu

- **Le grand-père** : une silhouette dans un fauteuil, au matin. Trop, pas assez ?
- **Le chalet** : un vrai lieu, près de Lure ? Un détail à y mettre (un banc, un traîneau, un chien) ?
- **La boule à neige** dans la chambre : d'accord pour ce jouet ?

## Où en est la programmation

Rien n'est fait.
