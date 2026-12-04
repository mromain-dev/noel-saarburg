# La route (niveau 2, le poste radio)

Le design du niveau. Demandé par Mathieu le 2 décembre 2026, avec deux ajouts : **un cycle du jour et de la nuit**, et **une météo au hasard, qui change pendant la course**.
Le plan de programmation, étape par étape : [PLAN_ROUTE.md](../PLAN_ROUTE.md). Les prompts des images : partie N de [prompts-gemini.md](prompts-gemini.md).
D'où l'on vient : la chambre ([hub.md](hub.md)). Pourquoi une course : [mondes.md](mondes.md).

Rien n'est programmé. Tout ce qui suit est **proposé par Claude**, sauf ce qui est marqué « décidé ».

## Décidé par Mathieu

- Le poste radio de la chambre mène à un niveau ([hub.md](hub.md)).
- La mission : voyager à travers le temps, retrouver l'enfant.
- Le niveau a un cycle du jour et de la nuit.
- La météo est tirée au hasard et change pendant la course.
- Les images et les lutins se testent d'abord dans Gemini, prompt par prompt.

## En bref

Une course contre la montre, vue de derrière la voiture, sur une route d'hiver qui descend de la montagne vers Saarburg.
Cinq étapes. À chaque point de contrôle, l'année recule de dix ans : 2026, 2016, 2006, 1996, 1986.
Le jour et la nuit tournent. La météo change sans prévenir : neige, grosse neige, brouillard, verglas, éclaircie.
À la dernière étape, le soir du 24 décembre 1986, une voiture noire roule devant, phares allumés. Peter la suit jusqu'à la grande maison.

Durée : dix minutes environ, deux minutes par étape. Personne n'est blessé : un choc fait perdre de la vitesse, donc du temps.

## Ce qu'on fait

| Geste | Effet |
| --- | --- |
| Accélérer, freiner | La voiture monte jusqu'à sa vitesse de pointe, qui dépend de la météo. |
| Tourner | La voiture glisse de côté. Dans un virage, la route la pousse vers l'extérieur. |
| Sortir de la route | Dans la neige du bas-côté : la vitesse tombe. Un sapin, une congère : arrêt net, deux secondes perdues. |
| Toucher une autre voiture | Un coup de frein, un peu de temps perdu. |
| Passer un point de contrôle | Du temps est rendu. L'année recule de dix ans. |
| Le temps tombe à zéro | L'écran « Guru Meditation », puis reprise au dernier point de contrôle. |

**Le chronomètre compte des années.** En haut de l'écran, l'année en cours, en grand, et le temps qui reste. Le temps est ce qui sépare Peter de l'enfant.

**La voix.** Le poste est posé à l'avant. La voix de l'enfant s'écrit en une ligne, en bas (« Attention, ça glisse ! », « Ils tournent à gauche, après le pont ! »). Elle annonce la météo qui vient et les virages durs. Elle dit « tu ».

## Les cinq étapes

| Étape | Année | Le décor au loin | Sur la route | Ce qui la rend à part |
| --- | --- | --- | --- | --- |
| 1 | 2026 | La montagne, les sapins | Voitures d'aujourd'hui, phares blancs | On apprend à conduire. Météo douce. Peter roule dans la voiture de 2026 ; elle change à chaque étape (voir « Questions »). |
| 2 | 2016 | La montagne, plus loin | Voitures des années 2010 | Premiers virages serrés. |
| 3 | 2006 | Les collines, un village | Voitures des années 2000 | Première grosse neige. |
| 4 | 1996 | Les collines, la vallée | Voitures des années 90, phares jaunes | Verglas, brouillard. |
| 5 | 1986 | La vallée de la Sarre, puis Saarburg | Voitures des années 80 ; la voiture noire | La poursuite. Le soir tombe pour de bon. |

Au bord de la route, tout vieillit à rebours : les panneaux, les lampadaires, les abris de bus. Les phares passent du blanc au jaune : en France, ils étaient jaunes jusqu'en 1993.

**La fin.** La voiture noire entre dans Saarburg. Le pont, la cascade, la grande maison. Elle s'arrête. Peter s'arrête plus loin. Une fenêtre s'allume en haut. Noir, un coup de cloche, la chambre.

## Le jour et la nuit

Une horloge du ciel tourne pendant la course. Elle ne s'arrête jamais et ne dépend pas de la météo.

| Heure | Le ciel (copper) | La route | Les lumières |
| --- | --- | --- | --- |
| Le jour | bleu clair, blanc à l'horizon | neige blanche, ombres bleues | aucune |
| Le soir | orange, rose, violet | neige rose, ombres longues | les fenêtres s'allument (cycle) |
| La nuit | bleu roi, étoiles, lune | bleu sombre | phares, lampadaires, fenêtres |
| L'aube | violet, rose, or | neige mauve | tout s'éteint |

- **Un tour du ciel dure une étape** (deux minutes). Chaque étape commence à une heure tirée au hasard, sauf la dernière.
- **La dernière étape** commence l'après-midi et finit à la nuit tombée : c'est le soir du 24 décembre. Imposé, pour l'histoire.
- **Comment.** Le ciel est une liste copper, une teinte par ligne, mêlée entre quatre ciels. Le décor et les lutins sont dessinés de jour ; une table par heure donne à chaque teinte sa teinte du soir, de la nuit, de l'aube. C'est la méthode du « soir qui tombe » de la marche (`teintesDuSoir`, `src/marche/decor.ts`), poussée à quatre heures.
- **Les phares et les lampes** : voir « La lumière calculée », juste dessous.

### La lumière calculée

Demandée par Mathieu le 3 décembre 2026 : la nuit par simple teinte ne convainc pas. La lumière est donc calculée par le code, image par image. C'est permis : les effets de lumière font partie de ce que le code a le droit de dessiner ([effets.md](effets.md)).

![La nuit par teinte, puis la nuit éclairée](route-nuit.png)

À gauche, l'ancienne nuit. À droite, l'essai : `node scripts/essai-nuit-route.mjs` (il écrit aussi une version qui bouge dans `essais/route/`).

**Le principe.** La scène se peint en teintes de jour. Chaque pixel reçoit une quantité de lumière, de 0 à 1. À la fin, il va de sa teinte de nuit à sa teinte éclairée, par **six paliers plats** ; la trame ne joue que sur le liseré entre deux paliers. Pas de dégradé lisse : l'essai tient 213 teintes au plus sur une ligne. Depuis le 4 décembre 2026, les effets calculés n'ont plus de limite de couleurs : un dégradé lisse est permis. Les paliers deviennent un choix, à comparer au lisse sur les brouillons.

**Ce qui éclaire :**

- les phares de Peter : deux faisceaux qui s'ouvrent et faiblissent avec la distance, et qui suivent la voiture dans les virages ;
- les voitures d'en face : deux points qui grossissent, leur halo, et la neige qu'ils éclairent autour d'eux ;
- les feux arrière : rouges, ils bavent un peu sur la route ;
- la lune et son halo ; elle éclaire à peine les neiges de la montagne ;
- plus tard : les lampadaires, les fenêtres des chalets, le portique, les éclairs de la cloche.

**Ce qui prend la lumière :** la route, la neige du bas-côté, les lutins (un sapin s'allume quand le faisceau l'atteint), et les flocons, qui brillent en traversant le faisceau. C'est ce dernier point qui fait le plus croire à la lumière.

**Les deux faisceaux** (refaits le 3 décembre 2026, d'après une vue de dessus donnée par Mathieu). Ils partent des phares eux-mêmes, étroits, à 62 cm de part et d'autre du milieu de la voiture ; ils s'ouvrent, se recouvrent et se fondent en une seule nappe, qui faiblit avec la distance. Ils sont calculés au sol, en mètres, vus de dessus, puis projetés : dans un virage, la route tourne et les faisceaux vont tout droit, comme en vrai.

**Tout l'essai est en mètres** : la route, les objets du bord, la voiture d'en face, les flocons. Ils avancent donc tous à la même vitesse, celle de la voiture. Les premiers essais, posés à l'œil, ne faisaient pas vrai : c'est la remarque de Mathieu. La session qui programmera la route doit garder cette règle : une seule caméra, une seule projection, pour tout ce qui est à l'écran.

**Les particules** (retravaillées le 3 décembre 2026) : la neige sur trois plans, chaque flocon avec son poids au vent et son balancement ; tout près, les flocons deviennent des traits ; derrière les roues arrière, une gerbe de poudreuse, rosie par les feux ; sur la chaussée, les traces de pneus. Le détail et l'exemple qui a servi : [effets.md](effets.md).

**À régler avec Mathieu**, sur des brouillons : la portée des faisceaux, sa teinte (blanche en 2026, jaune en 1986), le nombre de paliers, ou le lisse.
- **Ce que la nuit change au jeu** : on voit moins loin. Les voitures se voient d'abord à leurs feux.

## La météo

Elle est tirée au hasard, par la graine de la partie. La même graine donne la même course : c'est ce qui permet de la tester.

| Temps | À l'écran | Au volant |
| --- | --- | --- |
| Éclaircie | ciel net, soleil ou lune | adhérence pleine, vitesse de pointe |
| Neige | flocons sur trois plans, qui filent vers nous | adhérence un peu moindre |
| Grosse neige | beaucoup de flocons, en traits ; la route blanchit | vitesse de pointe réduite ; on voit moins loin |
| Brouillard | le lointain se fond par paliers, comme dans la ville | on ne voit qu'à quelques secondes |
| Verglas | la route brille, des plaques bleues | la voiture glisse : elle répond en retard |
| Vent | la neige de travers, les sapins qui penchent | la voiture est poussée de côté par rafales |

- **Elle change toutes les vingt à quarante secondes.** Le passage dure trois secondes : la neige s'épaissit, le brouillard monte.
- **Pas n'importe comment.** Un tableau dit ce qui peut suivre quoi : après l'éclaircie, la neige ; après la grosse neige, le brouillard ou le verglas ; jamais deux fois le verglas de suite.
- **Elle prévient.** Cinq secondes avant, la voix l'annonce et le ciel change au loin.
- **Elle monte avec les étapes.** L'étape 1 ne tire que l'éclaircie et la neige ; le verglas n'arrive qu'à l'étape 4.
- **Le bruit suit l'image** : le même calcul donne le vent qu'on voit et celui qu'on entend, comme dans la ville (`audio.vent`).

## L'écran

```
 ┌────────────────────────────────────────┐
 │ 2016          TEMPS 47        86 KM/H  │  le haut : l'année, le temps, la vitesse
 │                                        │
 │        le ciel copper, le lointain     │  le lointain : deux plans qui glissent dans les virages
 │ ─────────────── horizon ───────────────│  l'horizon monte et descend avec les côtes
 │            \     route     /           │
 │   sapins    \             /   panneau  │  la route : une ligne d'écran par distance
 │              \   voiture /             │
 │               \  [====] /              │  la voiture de Peter, vue de dos
 ├────────────────────────────────────────┤
 │ « Ils tournent à gauche, après le pont »│  la voix, une ligne
 └────────────────────────────────────────┘
```

- La vue : 320 × 232. Une bande de deux lignes en bas pour la voix, comme dans la chambre.
- La route est dessinée ligne par ligne, du fond vers nous. Chaque ligne a sa largeur, son décalage (le virage) et sa hauteur (la côte).
- Les bandes de la route alternent tous les trois mètres : c'est ce qui donne la vitesse.
- Les lutins du bord (sapins, panneaux, voitures) sont réduits au plus proche pixel selon la distance, comme dans la ville.

## Les commandes

| | Tourner | Accélérer | Freiner |
| --- | --- | --- | --- |
| Clavier | flèches gauche et droite, ou Q et D | flèche haut, Z ou Espace | flèche bas ou S |
| Manette | croix ou stick | bouton du bas, ou gâchette droite | bouton de gauche, ou gâchette gauche |
| Doigt | toucher la moitié gauche ou droite de l'écran | automatique | toucher le bas de l'écran, à deux doigts |

Au doigt, la voiture accélère seule : on ne fait que tourner et freiner. Pencher le téléphone viendra peut-être plus tard.

Les commandes de la ville rendent une action par appui. Ici, il faut savoir ce qui est **tenu** : une nouvelle lecture, `src/input/conduite.ts`, à côté de `actions.ts`.

## Le son

- **La musique** sort du poste : un morceau rapide, à écrire ([composer.md](composer.md)). Proposé : elle change de couleur à chaque décennie, sur le même air.
- **Les bruitages**, calculés : le moteur (sa hauteur suit la vitesse), les pneus sur la neige, le dérapage, le choc, le vent, le point de contrôle (un coup de cloche), le grésillement du poste avant la voix.

## Les images

Toutes sur une palette, celle de la route, dessinées **de jour** : les heures viennent des tables. Détail et prompts : partie N de [prompts-gemini.md](prompts-gemini.md).

| Image | Taille dans le jeu |
| --- | --- |
| La montagne au loin, deux plans | 640 × 80 chacun |
| Les collines et le village, deux plans | 640 × 80 |
| La vallée et Saarburg au loin | 640 × 80 |
| La voiture de Peter, de dos, en deux versions (d'après l'Elise, d'après l'Emira) : droite, tourne à gauche, tourne à droite | environ 64 × 38 |
| Les voitures des cinq époques, de dos et de face | environ 56 × 36 au plus près |
| La voiture noire, de dos | environ 60 × 38 |
| Le bord de la route : sapins, panneaux, bornes, lampadaires, abri de bus, congère, maison | de 16 à 96 de haut |
| La fin : Saarburg, le pont, la grande maison | reprise de la marche |

Chaque image a un remplacement dessiné par code : le niveau se joue avant d'avoir une seule image.

## Les droits

On reprend le genre : la course à points de contrôle, la météo. Aucun nom, circuit, image ou musique de Lotus.
Les voitures évoquent une époque, pas un modèle : aucune marque, aucun logo, aucune plaque lisible.
Une exception voulue par Mathieu : la voiture de Peter reprend la forme de deux vraies voitures de sport, l'Elise et l'Emira. C'est un clin d'œil au jeu évoqué. La forme d'une voiture est protégée : sans logo ni nom, dans un jeu offert et sans commerce, le risque est faible, mais il existe. À Mathieu de le garder en tête si le jeu est publié plus largement.

## Questions pour Mathieu

- **D'où part la route ?** Proposé : de la montagne (Lure, les Vosges) vers Saarburg. Un col, un village, un pont à y mettre ?
- **La voiture de Peter** : décidé le 2 décembre 2026, deux versions, d'après la Lotus Elise et d'après la Lotus Emira. Puis, le même jour : une voiture par époque, une Lotus chaque fois. Proposé : l'Emira en 2026, l'Evora en 2016, l'Exige en 2006, l'Elise en 1996, l'Esprit Turbo en 1986. On change de voiture au point de contrôle, dans un éclat blanc. Restent à trancher : les couleurs.
- **La voiture noire** : une grosse berline des années 80, sans marque. Un souvenir précis ?
- **Le jour et la nuit** : un tour par étape (deux minutes), comme proposé ? Ou un seul tour pour toute la course ?
- **La météo et l'histoire** : la dernière étape doit-elle finir sous la neige, quoi que tire le hasard ? Proposé : oui.
- **La pluie** : elle manque à la liste, c'est l'hiver. La veux-tu, en neige fondue ?
- **À deux** : l'écran partagé de Lotus 2 n'est pas prévu. Le parc sera le niveau à deux ([mondes.md](mondes.md)).
