# La ville, la nuit (premier niveau)

Peter vient de lire la lettre. Il cherche dans Saarburg la grande maison où l'enfant était enfermé.
Vue subjective, case par case. Le plan complet, ses étapes et les choix de Mathieu : [PLAN_LEVEL_1.md](../PLAN_LEVEL_1.md).

Où on en est : **étape 1 faite** (la carte et l'état de la partie). Pas encore d'écran ni d'image : tout se vérifie par les tests (`tests/ville-carte.test.ts`).

## La carte

16 × 12 cases, écrite en texte dans `src/ville/carte.ts`. x va vers l'est, y vers le sud.

```
    x 0123456789012345
 y 0  ################
   1  #####.#######N##
   2  #####.#######.##
   3  #*##...######.##
   4  #.............##
   5  ~~~#X#~....*####
   6  ~~~###~....#####
   7  ~~~##E~##.*#####
   8  ~~~##P.##.######
   9  ~~~##.....######
  10  ~~~#############
  11  ################
```

| Signe | Case | On y entre ? |
| --- | --- | --- |
| `.` | rue | oui |
| `#` | façade | non |
| `~` | eau (la Sarre, la cascade) | non |
| `P` | porte de la cour | seulement ouverte (avec la clé, étape 3) |
| `X` | porte condamnée de la grande maison | jamais |
| `*` | tas de neige | non : on se met devant pour prendre de la neige |
| `N` | nid des corbeaux | non : on se met devant pour le fouiller |
| `E` | la pièce de l'enfant | oui, par la porte de la cour |

Une seconde grille, de même taille, nomme les lieux :

```
    x 0123456789012345
 y 1       f       h
   2       f       h
   3   q  ppp      h
   4   qqqpppmmmmhhh
   5      g  mmmmh
   6         mmmm
   7       e   rm
   8       kk  r
   9       kkcrr
```

`q` quai, `p` pont, `f` rue de la fonderie, `m` place du marché, `h` rue haute, `g` grande maison (sa porte condamnée), `r` ruelle, `c` la case du chien, `k` cour, `e` la pièce.

### Ce que la carte raconte

- **Le départ** : sur le quai, en (1, 4), face à l'est. La Sarre longe le quai au sud ; on ne passe pas.
- **Le pont** passe au-dessus de la cascade. Au nord, la rue de la fonderie et le fondeur au fond. Au sud, la porte condamnée de la grande maison.
- **La cascade** (`~` en x = 6) tombe entre la grande maison et la place. La pièce de l'enfant (`E`) est juste à côté : sa fenêtre donne sur la cascade. C'est la maison de la fenêtre de l'intro.
- **La place** : quatre cases sur trois, la marchande, un tas de neige au sud.
- **La rue haute** part de la place vers l'est, puis monte au nord jusqu'au nid. Un tas de neige en chemin.
- **La ruelle** descend de la place, puis tourne à l'ouest. Sa dernière case, en (7, 9), est celle du chien : le seul passage vers la cour.
- **La cour** est derrière la grande maison. Sa porte (`P`) mène à la pièce, seul accès.

## L'état de la partie

`EtatDeLaVille` (`src/ville/etat.ts`) tient toute la partie, en données simples :

- la case de Peter (`x`, `y`) et sa direction (`nord`, `est`, `sud`, `ouest`) ;
- sa vie, de 0 à 12 (`VIE_MAX`) ;
- le mode : `marche`, `dialogue`, `piece`, `defaite`, `fini` ;
- les drapeaux de ce qui a eu lieu (pour l'instant : `porteDeLaCourOuverte`) ;
- le journal, en lignes de 53 lettres au plus ;
- la graine du hasard (au départ, `25121986`) et le compteur de pas fixes.

`etatDeDepart()` rend un état neuf à chaque appel. Le hasard passe par `generateur(graine)` (`src/core/hasard.ts`), commun à tout le jeu ; la neige de l'ouverture le réexporte.

## Fonctions de la carte

- `caseEn(x, y)` : le type de la case ; hors de la carte, une façade.
- `lieuEn(x, y)`, `casesDuLieu(lieu)` : les lieux nommés.
- `franchissable(etat, x, y)` : rue et pièce, oui ; porte de la cour, si elle est ouverte ; le reste, non. Le chien et les habitants s'y ajouteront.
- `DEPART`, `CASE_DU_CHIEN`, `ENTREE_DE_LA_RUELLE`, `PAS_DE` (le pas d'une case dans chaque direction).

## Les images

Aucune pour l'instant. La liste à commander est dans la partie 5 du plan.

## À faire

- Étape 2 : se déplacer, voir, les commandes (`?ville`).
- Étape 3 : les objets et l'inventaire.
- Étape 4 : les habitants et les dialogues. Leur place prévue : le veilleur en (6, 3) sur le pont, le fondeur en (5, 1), la marchande sur la place. Aucune de ces cases ne coupe un chemin.
- Étape 5 : les corbeaux, le chien, la vie.
- Étape 6 : la pièce, le chat en peluche, la sortie.
