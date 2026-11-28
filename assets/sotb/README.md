# Les instruments de Shadow of the Beast

Les instruments des musiques de Shadow of the Beast (Psygnosis, 1989), composées par David Whittaker.
Ils viennent des modules ProTracker adaptés par Jogeir Liljedahl (« beast-title », « beast-in castle »…).

**Droits.** Le porteur du projet a obtenu l'autorisation de les utiliser (message du 28 novembre 2026, dans la session de travail).
Cette autorisation porte sur les instruments seulement : jamais les mélodies, les partitions ou les noms du jeu.
Les modules d'origine ne sont donc pas dans le dépôt ; seuls leurs sons le sont.
Ces sons ne sont pas couverts par la licence des contenus du jeu (`LICENCE-CONTENUS`).

## Contenu

Un fichier `.raw` par instrument distinct : octets signés bruts, intacts, tels qu'ils sont dans le module (33 sons, 380 Ko).
`sotb.json` donne pour chacun : le module et le numéro du son, la boucle, le volume d'origine, les notes où le module le joue, et les autres modules qui l'utilisent.
Presque tous sonnent la (et non do) sur C-2 : pour entendre do 4, écrire D#2.

Lecture : `sotb('battement', volume)` (`src/audio/mod/sotb.ts`).

| Son | Ce que c'est | Où il sert |
| --- | --- | --- |
| `basse-profonde` | Grande note grave tenue, en boucle : la 0 (27,5 Hz) sur C-2, avec ses harmoniques. La profondeur de ces musiques | Sous chaque accord de cordes de « Sapin de Saarburg » (mêlée par `npm run sons`) |
| `battement` | Coup sourd, vers 58 Hz sur C-2 | Introduction de « Sapin de Saarburg » |
| `titre-1` | Voix principale du thème : son brillant tenu, la 3 sur C-2 | — |
| `chateau-7`, `fin-de-partie-1` | Nappe chaude en boucle : un accord de la mineur enregistré d'un bloc | — |
| `arbre-4`, `fin-de-partie-3` | Son presque pur, tenu (flûte douce) : la 3 sur C-2 | — |
| `chateau-5`, `final-2` | Accord pincé qui résonne | — |
| les autres | Percussions et coups (tambours, métal, souffle) | — |

Ces descriptions viennent de l'analyse des sons (hauteur, spectre, tenue), pas d'une écoute : à vérifier à l'oreille avant de s'en servir.
