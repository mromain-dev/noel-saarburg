# La défaite : l'écran « Guru Meditation »

Fait le 29 novembre 2026, à la demande de Mathieu. Le rituel Amiga prévu dans [conception.md](conception.md) : quand Peter perd, la machine « plante ».
Une première version, dessinée dans la ville (noir, cadre rouge, reprise seule au bout de cinq secondes), est venue avec l'étape 5 le même jour. L'écran a maintenant le sien, avec sa neige, son étoile filante et ses sons ; il en garde le texte « ERREUR DE PETER » et la phrase sur la neige.

## Ce qu'on voit

- **En haut, le cadre rouge** qui clignote, comme le vrai : allumé la première moitié de chaque seconde, éteint l'autre. La seconde est aussi une noire de la musique.
- **Le message**, en rouge, en deux lignes, comme sur l'Amiga (« Software Failure. Press left mouse button to continue. »), mais en français et au joueur. C'est Peter qui a planté :

  ```
  ERREUR DE PETER.    APPUIE POUR CONTINUER.
      GURU MEDITATION #25121986.00000001
  ```

  Le numéro de l'erreur est la date de la lettre de l'enfant. Le second nombre compte les défaites, en hexadécimal, comme l'adresse d'une tâche : `00000001`, puis `00000002`… Rien ne l'explique.
- **Au milieu de la nuit**, en pâle, ce qui est arrivé : « TU AS PERDU CONNAISSANCE DANS LA NEIGE. »
- **La neige** tombe devant tout. Elle tient sur le dessus des lettres, celles du message et celles du récit (jusqu'à trois pixels de haut), puis au pied de l'écran. Le message blanchit en une dizaine de secondes. C'est la neige du logo du studio (`NeigeQuiTient`, `src/titre/neige.ts`).
- **Derrière, la nuit** : noire sous le cadre, comme l'écran planté, puis bleu nuit vers le bas (dégradé copper). Soixante-dix étoiles scintillent.
- **Une étoile filante** traverse le ciel, de droite à gauche, en descendant, sous le cadre : la première 2,5 s après l'arrivée, puis une toutes les 6 à 10 s. Sa traîne reprend celle de l'intro (blanc, or pâle, bleu, violet). Dans l'intro, l'étoile filante est le vœu de l'enfant.
- **Repartir** : n'importe quelle touche, n'importe quel bouton de la manette, un doigt ou un clic. Pas pendant la première seconde : un bouton encore enfoncé ne fait pas repartir. Tout s'éteint alors par paliers, en 0,8 s, comme les fondus de l'Amiga.
- **L'écran attend le joueur**, comme le vrai Guru. La première version repartait seule au bout de cinq secondes : trop court pour la neige, l'étoile filante et la musique.

## Ce qu'on entend

- **« Méditation »**, au piano (`music/meditation.mod`, composé par code dans `src/music/meditation.ts`). L'air de l'intro, « O Tannenbaum », passe en ré mineur, lent (3/4, 60 à la noire), sur un piano droit : la main gauche en octaves, un accompagnement égrené en croches, la mélodie au-dessus. On reconnaît le thème du jeu, mais il a perdu sa lumière. 18 mesures, 54 s, en boucle. Détail : [music/README.md](../music/README.md).
- **Un glas en ré** (une cloche calculée, grave) au moment de la défaite, dans la ville : la tonique de la musique qui suit. La première version le sonnait en sol.
- **Le lecteur de disquette** d'un Amiga 600 qui charge, en boucle, tout bas, derrière la musique (`assets/bruitages/disquette.wav`). La tête passe de piste en piste, s'arrête deux fois, saute deux pistes d'un coup ; le moteur tourne dessous. Il monte en 2 s. Mesuré : environ 15 dB sous la musique.
- Quand on repart, la musique et la disquette s'éteignent avec l'image.

Si le son est encore bloqué par le navigateur (on arrive par l'adresse `#guru`, sans geste), le premier appui lance le son ; le suivant fait repartir.

## Les sons et leurs droits

| Son | Source | Licence |
| --- | --- | --- |
| Lecteur de disquette | [Freesound n° 628247](https://freesound.org/people/asiekierka/sounds/628247/), asiekierka : « Amiga 600 floppy drive reading from a floppy disk ». Trois passages de la tête, remontés en une boucle de 5,8 s par `npm run bruitages -- disquette` | CC0 1.0 |
| Piano | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), « Upright Nr. 1 », mezzo forte : do 1, do 2, do 4, do 5. Passé en 8 bits par `npm run sons -- piano` | CC0 1.0 |

Pourquoi pas les pianos des disquettes ST (`Steinway`, `AcoPiano`…) : ils durent moins d'une seconde, et s'arrêtent net sous une mélodie lente.

## Dans le jeu

- **Depuis la ville** : quand la vie tombe à zéro, la partie passe en mode `defaite` et compte la défaite (`recevoir`, `src/ville/combat.ts`). `VilleScene` se met en pause et lance l'écran par-dessus ; pendant ce temps, la ville ne bouge plus. Quand on repart, la ville reprend : Peter se retrouve sur la place, en (8, 4), face au sud, vie pleine, inventaire gardé ; le chien se rendort, les corbeaux restants regagnent leur perchoir (`reprendre`, même fichier). Le journal dit : « Tu reprends tes esprits sur la place. »
- **Par l'adresse** : `#guru` (ou `#defaite`) ouvre l'écran seul ; on repart vers l'écran titre.
- L'écran pourra servir à tous les mondes : il prend le nombre de défaites, et l'écran à reprendre ou celui qui suit (`DonneesDuGuru`, `src/scenes/GuruScene.ts`).

## Où sont les choses

- `src/guru/guru.ts` : le cadre, le clignotement, le message et son numéro, le récit, les étoiles, les étoiles filantes, la neige, la garde, le fondu. Sans Phaser.
- `src/guru/rendu.ts` : l'image, sans Phaser.
- `src/guru/sons.ts` : la musique, le volume et les fondus du lecteur de disquette ; lu aussi par `npm run ecoute -- --guru`.
- `src/scenes/GuruScene.ts` : les commandes et les sons.
- `tests/guru.test.ts` : le message tient dans le cadre, le récit sous le cadre, avec les seules lettres de la police ; le clignotement ; la neige ne se pose que sur les lettres et au pied de l'écran, toujours la même pour une graine ; les étoiles filantes passent sous le cadre, à leurs intervalles ; l'image (pleine, 256 couleurs par ligne au plus, cadre rouge ou noir) ; la garde et le fondu ; la ville qui attend derrière l'écran, la reprise et le compte des défaites ; la musique (fichier à jour, trois pianos, sans trou, filtre allumé, graves et corps) ; la boucle de la disquette.
- La police du jeu a gagné le signe « # » pour le numéro (`src/gfx/glyphs.ts`).

## Écouter

```sh
npm run ecoute -- music/meditation.mod 54 3          # la musique seule, mesure par mesure
npm run ecoute -- music/meditation.mod 54 6 --guru   # comme dans le jeu, avec la disquette : ecoute/meditation-guru.mp3
```

Mesures du 29 novembre 2026 (54 s) : −17,1 dB ; graves 11 %, corps 35 %, médium 41 %, aigus 13 % ; crête 0,79. Dans les cibles de Shadow of the Beast, un peu plus doux (voulu).
Pas encore écoutée par Gemini. Le prompt, avec `ecoute/meditation-guru.mp3` :

```
Tu es ingénieur du son et compositeur, spécialiste des musiques de jeux Amiga (Chris Hülsbeck, David Whittaker, Tim Wright). Je te fais écouter un MP3 rendu depuis un module ProTracker (.mod), mélangé avec un bruitage. J'ai besoin d'un retour technique précis et sans complaisance, avec des minutages. Si tu n'es pas sûr, dis-le.

CE QUE LE COMPOSITEUR VEUT OBTENIR
L'écran de défaite d'un jeu hommage à l'Amiga, façon « Guru Meditation ». Une musique au piano, mélancolique. Le thème du jeu (« O Tannenbaum », en fa majeur dans l'intro) revient ici en ré mineur, lent : on doit le reconnaître, mais triste. Derrière, un lecteur de disquette d'Amiga charge en boucle : il doit rester discret, en arrière-plan.

CONTRAINTES : 4 voies, échantillons 8 bits, ProTracker ; voies 1 et 4 à gauche, 2 et 3 à droite ; 3/4, 60 à la noire, une mesure dure 3 s ; le filtre de l'Amiga est allumé (passe-bas à 3,3 kHz).
CE QUE FAIT CHAQUE VOIE : 1. la basse du piano, en octaves, une note par accord ; 2 et 3. l'accompagnement égrené en croches, une note sur deux sur chaque voie, pour qu'elles se chevauchent comme avec la pédale ; 4. la mélodie (piano, do 5 à si bémol 5).
HARMONIE : ré mineur. Ré m, si bémol, sol m puis la, la puis ré m ; la seconde fois fa majeur à la place du si bémol ; le pont : si bémol, sol m, la 7, ré m.
PLAN ET MINUTAGES : 0 à 6 s, la main gauche seule ; 5 s, la levée ; 6 à 18 s, l'air ; 18 à 30 s, l'air, un peu plus fort, il monte vers le pont ; 30 à 42 s, le pont, le plus haut ; 42 à 54 s, l'air une dernière fois, plus doux, il finit sur ré ; puis la boucle reprend. Le lecteur de disquette tourne dès le début, monte en 2 s, en boucle de 5,8 s.
MESURES DÉJÀ FAITES : −17 dB ; sous 150 Hz 11 %, 150 à 500 Hz 35 %, 500 Hz à 2 kHz 41 %, au-dessus 13 % ; crête 0,79. Référence Shadow of the Beast : 10 à 27 %, 32 à 47 %, 22 à 48 %, 5 à 12 %. La disquette est environ 15 dB sous la musique.
LIMITE : pour toi, le fichier est mono à 16 kbps : ne juge pas la stéréo ; marque « incertain » tout avis sur les très hauts aigus ou les clics.

CE QUE JE VEUX SAVOIR
1. Impression générale : est-ce mélancolique ? Est-ce que ça sonne Amiga de 1990 ? Qu'est-ce qui trahit le « fait par ordinateur » ?
2. Le thème : reconnaît-on « O Tannenbaum » ? En mineur, tient-il ?
3. Le piano : timbre, attaque, tenue ; l'accompagnement égrené est-il fluide ou haché ?
4. Fausses notes ou frottements, avec minutage.
5. Le lecteur de disquette : discret ou gênant ? Trop fort, trop faible, au bon endroit ? Le reconnaît-on ?
6. Défauts de son : saturation, souffle, boucle audible.
7. La boucle : la reprise à 54 s est-elle naturelle ?

FORME DE LA RÉPONSE
A. Tableau des problèmes : minutage, voie, ce que tu entends, gravité.
B. Les cinq corrections les plus utiles, en termes de tracker (note, octave, Cxx, effet, instrument), ou de volume pour la disquette.
C. Ce qui fonctionne déjà, en trois lignes au plus.
Pas de compliments généraux. « Incertain » si tu ne peux pas trancher.
```

## À faire

- Faire écouter « Méditation » et la disquette par Gemini (prompt ci-dessus), corriger, consigner dans [composer.md](composer.md).
- Si la ville a un jour sa musique, la relancer au retour (aujourd'hui elle n'en a pas).
