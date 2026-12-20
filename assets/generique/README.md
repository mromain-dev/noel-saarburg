# Le générique : les jeux de l'époque, et ceux qui les ont faits

Décidé par Mathieu le 20 décembre 2026. Voir `CLAUDE.md`, « Droits ».

**Ces images ne sont pas à nous.** Les captures et les photos restent à leurs auteurs. Elles ne sont pas sous la licence des contenus (CC BY-NC-SA 4.0) et ne se vendent pas. Chaque jeu est crédité à l'écran.

## Ce qu'on voit

Le générique défile lentement de bas en haut, sur trois colonnes invisibles :

```
 ┌──────────────── 456 ────────────────┐
 │ ┌────────┐                          │
 │ │capture │   PILOTE DE NAVETTE      │
 │ │ du jeu │      Prénom Nom    ┌────┐│  ← la photo commence
 │ │160×128 │                    │photo││    30 lignes plus bas
 │ └────────┘   GARDIEN DES      │dév.││
 │ Titre, 1989  FLOCONS          │    ││
 │                 Prénom Nom    └────┘│
 │                                     │
```

- **À gauche** : la capture d'un jeu, réduite de moitié (160 × 128 ; la réduction par deux garde les pixels nets). Dessous, en lettres pâles : le titre, le studio, l'année.
- **Au centre** : des rôles imaginaires, comme un vrai générique (« PILOTE DE NAVETTE », « GARDIEN DU CHAT EN PELUCHE »…), chacun suivi d'un nom. Décidé par Mathieu le 20 décembre : les noms sont ceux des vrais développeurs en photo, mêlés à des personnages imaginaires connus de la pop culture (par exemple « PILOTE DE NAVETTE : Han Solo », « GARDIEN DES FLOCONS : » le nom du développeur en photo). Les photos sont de vraies personnes, avec l'accord de Mathieu, en sachant que le dépôt est public.
- **À droite** : la photo d'un développeur, au même gabarit. Elle commence **30 lignes plus bas** que la capture : les deux montent l'une après l'autre.
- Un bloc (une capture, ses rôles, une photo) toutes les 180 lignes environ. Le défilement : un demi-pixel par pas, 25 pixels par seconde, soit environ sept secondes par jeu.
- À la fin, l'équipe du jeu, puis le noir.
- La musique : celle de l'intro, « O Tannenbaum » (`music/sapin-de-saarburg.mod`). Elle revient à la fin, comme une boucle qui se ferme.
- Une image manquante : un cadre vide à sa place. Le générique défile quand même.

## Où mettre les images

- Les fichiers de départ, tels quels, dans `assets/sources/generique/` :
  - les captures : `jeu-<nom>.png` (par exemple `jeu-turrican-2.png`), de préférence en 320 × 256 ou 320 × 200 ;
  - les photos : `dev-<nom>.jpg` (par exemple `dev-prenom-nom.jpg`), cadrées sur le visage, carrées si possible.
- La conversion, sans aviver les couleurs (elles doivent rester celles du souvenir) : `npm run images -- assets/sources/generique/<fichier> assets/generique/<nom> --eclat 0`.

## Les lignes du générique

Une ligne par bloc, dans l'ordre où ils passeront. La session N6 en fera `credits.json`.

| Capture | Titre | Studio | Année | Rôles imaginaires et leurs noms (au centre) | Photo (nom du développeur) |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

Les jeux dont on a parlé, à compléter (studios et années à vérifier) : Shadow of the Beast (Reflections / Psygnosis, 1989), Shadow of the Beast II (1990), Lotus Esprit Turbo Challenge (Magnetic Fields / Gremlin, 1990), Lotus Turbo Challenge 2 (1991), Lotus III (1992), Spindizzy Worlds (Activision, 1990), Dune (Cryo / Virgin, 1992), Dune II (Westwood / Virgin, 1993), Dynablaster (Hudson Soft / Ubi Soft, 1991), Turrican 2 (Factor 5 / Rainbow Arts, 1991), Les Voyageurs du Temps (Delphine Software, 1989), Monkey Island (Lucasfilm Games, 1990), Monkey Island 2 (LucasArts, 1991).
