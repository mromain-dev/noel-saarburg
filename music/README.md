# Musique

Modules ProTracker (`.mod`) composés pour le jeu : 4 voies, échantillons 8 bits, comme sur Amiga.
Aucune musique des jeux d'origine : des compositions originales, dans leur esprit.

Un fichier posé ici se joue avec `musique.jouer('nom.mod')` (`src/audio/music.ts`).
Pour composer : [docs/composer.md](../docs/composer.md) (méthode, sons déjà jugés, ce qui marche et ce qui rate). Pour écouter et mesurer un module : `npm run ecoute -- music/nom.mod`.

| Fichier | Morceau | Où | Tempo |
| --- | --- | --- | --- |
| `sapin-de-saarburg.mod` | Sapin de Saarburg : « O Tannenbaum » (air traditionnel, domaine public), en fa majeur, 3/4 | Écran du studio et ouverture | 80 BPM |
| `infinite-mega-stars.mod` | Le thème du studio Infinite Mega Stars, en fa lydien : le jingle du logo, puis la version longue en boucle (environ 2 min 10) | Séquence titre du studio (`titre.html`) | 105 BPM |
| `infinite-mega-stars-jingle.mod` | Le jingle seul (18 s), puis le silence | Logo du studio au début des futurs jeux | 105 BPM |
| `infinite-mega-stars-noel.mod` | Le jingle arrangé pour This Old Dream (24 s) : la fanfare, puis le début de « O Tannenbaum » à la flûte de Pan, puis le silence | Logo du studio au début de This Old Dream | 105 BPM |

**Infinite Mega Stars**, la marque du studio (choix de Mathieu, [docs/titre.md](../docs/titre.md)). Le motif : fa, do, si, do, puis l'envol vers sol ; le si naturel, quarte augmentée, donne la couleur lydienne. 1. (gauche) basse au galop calculée et grosse caisse · 2. (droite) batterie : charleston, caisse claire, toms, cymbale, timbales, taiko ; arpèges de synthé dans la respiration · 3. (droite) cuivres (HallBrass de ST-01) · 4. (gauche) guitare saturée en accords de puissance échantillonnés (fondamentale, quinte et octave mêlées en un seul son, tiré de ElecGuitar de ST-02), et le chœur en contre-chant dans l'apogée et la respiration.
Le filtre « LED » de l'Amiga est allumé (effet E00, géré par le lecteur depuis le 29 novembre 2026) : un passe-bas à 3,3 kHz qui adoucit les aigus du 8 bits.
Retouché le 29 novembre 2026 après deux écoutes par Gemini (docs/titre.md) : plus d'arpège 0-7-12 sur la guitare saturée (il bourdonnait), plus de cuivres à l'octave haute (criards), mélodie revue sur les accords G/F, voies réparties pour équilibrer la gauche et la droite.
Le jingle est calé sur l'image : la timbale monte la gamme lydienne à chaque lettre de INFINITE, le taiko frappe MEGA et STAR, les toms dévalent, et le thème éclate sur le dernier S. La version longue : introduction (pédale de fa, appels du motif), thème (16 mesures), pont (ré mineur, si bémol, puis ré bémol, mi bémol, fa : la cadence de cinéma), thème à l'octave, respiration (arpèges et chœur), puis retour au thème.
Composé par code dans `src/music/studio.ts` ; le minutage commun avec l'image est dans `src/titre/minutage.ts`.

**Sapin de Saarburg**, dans l'esprit de David Whittaker et Tim Wright : 1. flûte de Pan, vibrato sur les notes longues · 2. nappes de cordes, accords tirés vers le mineur · 3. harpe en arpèges · 4. cloches tubulaires lointaines, chœur, ou écho de la mélodie (rejouée plus bas, trois lignes plus tard).
Introduction en ré mineur, deux couplets, le pont « Du grünst nicht nur zur Sommerzeit » avec le chœur, la dernière reprise avec un si bémol sous le la tenu, et les cloches de la fonderie pour finir. Environ 54 secondes, en boucle.

Composé par code dans `src/music/noel.ts` ; `npm run musique` réécrit le fichier.

## Instruments

Deux sources, en 8 bits comme sur l'Amiga.

- **Les disquettes ST** (`assets/disquettes/`) : les sons que tous les musiciens de l'Amiga ont utilisés. Ici, la flûte de Pan de ST-01 (`PanFlute`) pour la mélodie et l'écho. Elle sonne une octave au-dessus de la note écrite, de do 5 à ré 6. Droits : voir [assets/disquettes/README.md](../assets/disquettes/README.md).
- **De vrais enregistrements dans le domaine public** (CC0 1.0), pour tout le reste : des timbres plus riches que des sons calculés, avec le grain et la taille d'un module de l'époque.
- **Les instruments de Shadow of the Beast** (`assets/sotb/`, avec autorisation) : la basse profonde sous chaque accord de cordes, le battement sourd dans l'introduction. Droits : voir [assets/sotb/README.md](../assets/sotb/README.md).

### Le rendu

Le premier « Sapin » sonnait faible à côté des musiques de Shadow of the Beast, passées dans le même lecteur. Les mesures disaient pourquoi : presque pas de graves, et une flûte qui portait les trois quarts du son.

| | Niveau | Sous 150 Hz | 150 à 500 Hz | 500 Hz à 2 kHz | Au-dessus |
| --- | --- | --- | --- | --- | --- |
| Shadow of the Beast (7 modules) | −14 à −18 dB | 10 à 27 % | 32 à 47 % | 22 à 48 % | 5 à 12 % |
| « Sapin », première version | −18 dB | 1 % | 13 % | 59 % | 27 % |
| « Sapin », maintenant | −15 dB | 11 % | 35 % | 43 % | 10 % |

Ce qui a changé : une basse profonde et les violoncelles sous chaque accord ; des sons « tassés » comme à l'époque (niveau moyen 44 à 46 sur 127, saturation douce, `densite` dans `npm run sons`) ; un accompagnement franc et une flûte moins forte. Un test vérifie que les graves restent là.

| Échantillon | Enregistrement | Source |
| --- | --- | --- |
| `flute` | Flûte, la 4 tenu sans vibrato. Plus utilisée, gardée si la flûte de Pan doit partir | [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) |
| `harpe` | Harpe de concert, ré 4 | VSCO 2 Community Edition |
| `cordes-F`, `-Dm`, `-C`, `-Bb`, `-Gm` | Accords mélangés à partir des pupitres de violoncelles, altos et violons (une note enregistrée par voix, accordée au plus près), la fondamentale doublée par les violoncelles, et la basse profonde de Shadow of the Beast une octave en dessous | VSCO 2 Community Edition, `assets/sotb/basse-profonde` |
| `cloche` | Cloche tubulaire, do 5 | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) |
| `choeur` | Un groupe d'une vingtaine de voix chante « ah » sur un fa | [Freesound n° 763910](https://freesound.org/people/ShangusBurger/sounds/763910/), Shane Vincent, GameSoundCon 2024 |

`npm run sons` (demande ffmpeg) retélécharge ces enregistrements dans `assets/sources/sons/` (hors du dépôt), à des adresses figées sur une version précise, puis écrit `assets/sons/` : un `.wav` 8 bits par échantillon (il s'ouvre dans OpenMPT ou MilkyTracker) et `sons.json` (boucles, sources).
Chaque échantillon est accordé pour une note de la partition, par sa fréquence d'enregistrement : la harpe et les cordes sont enregistrées une octave plus haut que les autres, pour garder leurs aigus ; elles s'écrivent donc une octave au-dessus du son entendu.
