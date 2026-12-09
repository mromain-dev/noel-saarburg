# Les disquettes de sons ST

Les sons des disquettes ST-01 à ST-05, la bibliothèque que tous les musiciens de l'Amiga ont utilisée à partir de 1987.
Les premières viennent du Soundtracker de Karsten Obarski, puis de sa version par « Unknown of D.O.C. ».
Fichiers d'origine, intacts, tirés des archives d'Aminet : [st-01.lha](https://aminet.net/mods/inst/st-01.lha) à [st-05.lha](https://aminet.net/mods/inst/st-05.lha).

Ils se lisent avec `disquette('st-01/PanFlute', volume)` (`src/audio/mod/disquettes.ts`).
Presque tous sont des octets bruts, sans boucle : à l'époque, la boucle se réglait dans chaque module. `{ boucle: true }` en cherche une.
La plupart sonnent do 5 sur la note C-2, une octave au-dessus des autres instruments du jeu.

## Mes sons (`mes-sons/`)

Dix-neuf sons enregistrés par Mathieu : batteries (clap, caisses claires, percussions, grosse caisse, charleston), basses, leads, cuivres, nappes, guitare et piano.
Fichiers WAV d'origine, intacts. Ils se lisent comme les autres : `disquette('mes-sons/DXBass', volume)`.
À la lecture, chaque son passe en mono et en 8 bits, ramené à 16 574 Hz : il sonne à sa hauteur d'origine sur la note C-3.
Ils appartiennent au projet et suivent la licence des contenus du jeu (`LICENCE-CONTENUS`).

## Ce qui est gardé, ce qui ne l'est pas

Seulement les instruments et les batteries : 220 sons, 1,3 Mo.

- **Gardés** : ST-01 et ST-02 presque en entier ; les instruments de ST-04 et ST-05 (basses, guitares, flûtes, orgues, chœur, batteries).
- **Écartés** : toute la disquette ST-03 (extraits de disques : Yello, Kraftwerk, Depeche Mode, Jean-Michel Jarre, « Push It ») ; les voix, bruitages et extraits de jeux des autres disquettes (Vixen, Shamus, Faery Tale, « Game over », etc.).
  Ils ne nous appartiennent pas, et la règle du projet interdit tout son tiré d'un autre jeu.

## Droits

Ces sons circulent librement depuis 1987 et se trouvent dans des milliers de modules, mais aucune licence ne les accompagne.
Les auteurs sont inconnus. Une partie vient de synthétiseurs du commerce (Korg, Yamaha DX, Roland, Casio CZ) ou de banques de sons de l'époque.
Ils ne sont donc ni dans le domaine public certain, ni couverts par la licence des contenus du jeu (`LICENCE-CONTENUS`).
Un son retiré à la demande d'un ayant droit se remplace par un enregistrement CC0 de `assets/sons/`.

| Disquette | Fiche Aminet |
| --- | --- |
| ST-01 | https://aminet.net/package/mods/inst/st-01 |
| ST-02 | https://aminet.net/package/mods/inst/st-02 |
| ST-04 | https://aminet.net/package/mods/inst/st-04 |
| ST-05 | https://aminet.net/package/mods/inst/st-05 |
