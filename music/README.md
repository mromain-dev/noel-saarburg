# Musique

Modules ProTracker (`.mod`) composés pour le jeu : 4 voies, échantillons 8 bits, comme sur Amiga.
Aucune musique des jeux d'origine : des compositions originales, dans leur esprit.

Un fichier posé ici se joue avec `musique.jouer('nom.mod')` (`src/audio/music.ts`).

| Fichier | Morceau | Où | Tempo |
| --- | --- | --- | --- |
| `sapin-de-saarburg.mod` | Sapin de Saarburg : « O Tannenbaum » (air traditionnel, domaine public), en fa majeur, 3/4 | Écran du studio et ouverture | 80 BPM |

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
