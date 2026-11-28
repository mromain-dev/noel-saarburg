# Musique

Modules ProTracker (`.mod`) composés pour le jeu : 4 voies, échantillons 8 bits, comme sur Amiga.
Aucune musique des jeux d'origine : des compositions originales, dans leur esprit.

Un fichier posé ici se joue avec `musique.jouer('nom.mod')` (`src/audio/music.ts`).

| Fichier | Morceau | Où | Tempo |
| --- | --- | --- | --- |
| `sapin-de-saarburg.mod` | Sapin de Saarburg : « O Tannenbaum » (air traditionnel, domaine public), en fa majeur, 3/4 | Écran du studio et ouverture | 80 BPM |

**Sapin de Saarburg**, dans l'esprit de David Whittaker et Tim Wright : 1. flûte de Pan, vibrato sur les notes longues · 2. nappes de cordes, accords tirés vers le mineur · 3. harpe en arpèges · 4. cloches lointaines, chœur, ou écho de la mélodie (rejouée plus bas, trois lignes plus tard).
Introduction en ré mineur, deux couplets, le pont « Du grünst nicht nur zur Sommerzeit » avec le chœur, la dernière reprise avec un si bémol sous le la tenu, et les cloches de la fonderie pour finir. Environ 54 secondes, en boucle.

Composé par code dans `src/music/noel.ts` ; `npm run musique` réécrit le fichier.
