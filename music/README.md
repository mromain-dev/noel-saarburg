# Musique

Modules ProTracker (`.mod`) composés pour le jeu : 4 voies, échantillons 8 bits, comme sur Amiga.
Aucune musique des jeux d'origine : des compositions originales, dans leur esprit.

Un fichier posé ici se joue avec `musique.jouer('nom.mod')` (`src/audio/music.ts`).

| Fichier | Morceau | Où | Tempo |
| --- | --- | --- | --- |
| `sapin-de-saarburg.mod` | Sapin de Saarburg : « O Tannenbaum » (air traditionnel, domaine public), en fa majeur, 3/4 | Écran du studio et ouverture | 80 BPM |

**Sapin de Saarburg**, dans l'esprit de David Whittaker et Tim Wright : 1. flûte, vibrato sur les notes longues · 2. nappes de cordes, accords tirés vers le mineur · 3. harpe en arpèges · 4. cloches tubulaires lointaines, chœur, ou écho de la mélodie (rejouée plus bas, trois lignes plus tard).
Introduction en ré mineur, deux couplets, le pont « Du grünst nicht nur zur Sommerzeit » avec le chœur, la dernière reprise avec un si bémol sous le la tenu, et les cloches de la fonderie pour finir. Environ 54 secondes, en boucle.

Composé par code dans `src/music/noel.ts` ; `npm run musique` réécrit le fichier.

## Instruments

De vrais enregistrements, passés en 8 bits comme sur l'Amiga : on garde le grain et la taille d'un module de l'époque (310 Ko), avec des timbres bien plus riches que des sons calculés.
Seulement des enregistrements dans le domaine public (CC0 1.0) : aucune condition, aucun son tiré d'un autre jeu ou d'un synthétiseur du commerce.

| Échantillon | Enregistrement | Source |
| --- | --- | --- |
| `flute` | Flûte, la 4 tenu sans vibrato (le vibrato est ajouté par la partition) | [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) |
| `harpe` | Harpe de concert, ré 4 | VSCO 2 Community Edition |
| `cordes-F`, `-Dm`, `-C`, `-Bb`, `-Gm` | Accords mélangés à partir des pupitres de violoncelles, altos et violons (une note enregistrée par voix, accordée au plus près) | VSCO 2 Community Edition |
| `cloche` | Cloche tubulaire, do 5 | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) |
| `choeur` | Un groupe d'une vingtaine de voix chante « ah » sur un fa | [Freesound n° 763910](https://freesound.org/people/ShangusBurger/sounds/763910/), Shane Vincent, GameSoundCon 2024 |

`npm run sons` (demande ffmpeg) retélécharge ces enregistrements dans `assets/sources/sons/` (hors du dépôt), à des adresses figées sur une version précise, puis écrit `assets/sons/` : un `.wav` 8 bits par échantillon (il s'ouvre dans OpenMPT ou MilkyTracker) et `sons.json` (boucles, sources).
Chaque échantillon est accordé pour une note de la partition, par sa fréquence d'enregistrement : la harpe et les cordes sont enregistrées une octave plus haut que les autres, pour garder leurs aigus ; elles s'écrivent donc une octave au-dessus du son entendu.

Pas encore trouvé : une vraie flûte de Pan dans le domaine public, de bonne qualité et dans le bon registre. La flûte traversière la remplace.
