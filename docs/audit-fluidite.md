# Audit de fluidité — *This Old Dream*

> **Objectif** : faire tourner l'ensemble du jeu à pleine fluidité (50 Hz logique / 60+ ips affichage sur PC et téléphone), sans casser les quatre règles fixes du moteur ([moteur.md](moteur.md)) ni le rendu visuel.

## 1. État des lieux (base commit `b0b048f`)

### Ce qui est déjà fait (ne pas refaire)
- `814a91c` : cache du fond et du cadre bois dans la ville, calcul du sol ligne par ligne, grille `EAU` précalculée, `niveauDuMur` sorti de la boucle pixel de la parallaxe.
- `36bd3fa` : retrait des ombres du relief dans la ville (invisibles, jusqu'à 5 ms/image).
- `src/route/rendu.ts` et `src/evasion/vol/rendu.ts` sont déjà écrits en zéro-allocation et avec `tableDesFaisceaux()` précalculée.

### Mesures de référence ([recette.md](recette.md), 20 déc. 2026)
Budget : **20 ms** par image (= 1 pas de 1/50 s). « Téléphone » = Pixel 7 + CPU × 4 sous Playwright.

| Écran | PC (ms) | Tél (ms) | IPS tél | Constat |
| --- | ---: | ---: | ---: | --- |
| **La ville** | 10 (15 avant) | **41** (72 avant) | **21** (13 avant) | **Priorité 1** (2× hors budget tél) |
| **L'écran titre** *(mesuré avant `cb69039`)* | 7 | **35** | **25** | **Priorité 3** (à re-mesurer sur le nouveau menu) |
| **La bouteille** | 5 | **31** | **28** | **Priorité 3** |
| **La route (étapes 1–4)** | 5–6 | **19–23** | **37–43** | **Priorité 2** (à la limite du budget tél) |
| **La marche** | 4 | 18 | 43 | À surveiller |
| **Le studio** | 3 | 13 | 55 | OK (bénéficiera des gains transverses) |
| **La route (étape 5)** | 3 | 11 | 59 | OK |
| **Passage (regard / disquette)** | 1–3 | 5–10 | 59–60 | OK |
| **Les étangs / La plaine / Le vol / Générique** | 1 | 2–4 | 60 | Excellents (référence interne) |

**Point clé** : les épreuves récentes écrites en `Uint32Array` zéro-allocation (`etangs`, `plaine`, `evasion`) tiennent **1 ms PC / 2–4 ms tél (60 ips)**. Le ralentissement ne vient donc pas du concept de moteur logiciel, mais de causes transverses et de quelques boucles précises.

**Note** : [recette.md](recette.md) date d'avant `cb69039` (nouvel écran titre peint) et des séquences `S1`/`S4–S6`/`S8` (`b6738c4` → `b0b048f`). Il faudra re-mesurer ces écrans.

---

## 2. Causes transverses (pourquoi ça rame *plus qu'avant*)

### T1. Passage au 16/9 (`320 × 256` → `456 × 256`)
- **+42,5 % de pixels** (116 736 vs 81 920) à calculer côté CPU et à uploader à chaque image sur tous les écrans plein cadre (`MenuScene`, `BouteilleScene`, `RouteScene`, `SequenceScene`, `EvasionScene`, `PlaineScene`, `EtangsScene`, `MarcheScene`…).

### T2. Redessin à la fréquence de l'écran même sans pas de logique
- Les 18 scènes de `src/scenes/` qui dessinent un canvas appellent `this.dessiner()` (donc `ctx.putImageData()` + `surcouche.refresh()`) à **chaque** `update()` (`requestAnimationFrame`), même quand `this.horloge.avancer()` retourne `0`.
- Sur un écran **120 Hz ou 144 Hz**, le jeu recalcule et uploade **2,4× à 2,9× plus d'images** que le rythme de 50 Hz.
- Sur les **13 scènes qui n'utilisent pas `horloge.fraction`** (`TitreScene`, `MarcheScene`, `MonteeScene`, `OuvertureScene`, `MenuScene`, `BouteilleScene`, `PassageScene`, `SequenceScene`, `PauseScene`, `GuruScene`, `HubScene`, `LettreScene`, `GeneriqueScene`), ces images supplémentaires sont **strictement identiques** aux précédentes.
- **Correction** :
  - Pour les 13 scènes **sans** `horloge.fraction` : ne redessiner que si `this.horloge.avancer(...) > 0` (ou si un état d'entrée/UI change, ex. `survol` / `touche` sur `MenuScene`).
  - Pour les 5 scènes **avec** `horloge.fraction` (`VilleScene`, `RouteScene`, `EtangsScene`, `PlaineScene`, `EvasionScene`) : garder le lissage, ou vérifier le coût réel sur écran 120 Hz.

### T3. Double copie CPU → Canvas2D → WebGL à chaque image
- [src/main.ts](../src/main.ts) (ligne 37) utilise `type: Phaser.AUTO` (WebGL par défaut), alors que chaque écran n'affiche qu'une unique texture canvas mise à jour pixel par pixel.
- À chaque image, `ctx.putImageData(this.pixels, 0, 0)` (canvas créé avec `{ willReadFrequently: true }`, donc CPU) est suivi de `surcouche.refresh()`, ce qui force un `gl.texImage2D` complet vers le GPU.
- Sur certains navigateurs/GPU (et surtout sur mobile ou écrans à haut taux de rafraîchissement), cet aller-retour représente un coût fixe important par frame.
- **Piste à tester et mesurer** : comparer `Phaser.CANVAS` vs `Phaser.AUTO` avec `npm run recette` (et vérifier sur Android/Safari que `image-rendering: pixelated` reste net).

---

## 3. Goulets d'étranglement écran par écran

### Priorité 1 — La ville (`10 ms PC / 41 ms tél, 21 ips`)

Fichiers : [src/ville/rendu.ts](../src/ville/rendu.ts), [src/ville/lumiere.ts](../src/ville/lumiere.ts), [src/scenes/VilleScene.ts](../src/scenes/VilleScene.ts).

1. **Tout est recalculé même quand Peter est immobile** *(plus gros gain potentiel)*
   - Dans un jeu case par case, la caméra, les murs, le sol, la parallaxe (`parallaxe()` dans [src/gfx/relief.ts](../src/gfx/relief.ts), lignes 161–166), les normales et les creux ne changent pas tant que `etat.x`, `etat.y`, `etat.direction`, `etat.mouvement`, les ennemis et `neigeTombee` ne bougent pas.
   - Mettre en cache le `TamponDeLumiere` (géométrie + `base` + `normales` + `voile` + `ref` + `u`/`v` + `creux` + `debouts`) tant que la scène est statique, et garder la neige/eau/sapin en couche dynamique par-dessus.
   - De même, `faireLeHalo()` ([src/ville/lumiere.ts](../src/ville/lumiere.ts), lignes 476–506 — 4 passes de flou en boîte sur le rectangle de tout ce qui brille) peut être mis en cache tant que le tampon statique n'a pas changé.
2. **Closures et allocations à chaque image**
   - [src/ville/rendu.ts](../src/ville/rendu.ts) (lignes 355–373) : création de `poserEcran`, `poser`, `dansLaVue`, `fini` à chaque frame, puis appel de closure pour **chaque pixel**.
   - [src/ville/rendu.ts](../src/ville/rendu.ts) (lignes 446–453 et 675–688) : `volants()` alloue un tableau + objets à chaque frame ; `casesVues(cam)` et `this.neige.vus(...)` sont parcourus à chaque frame.
   - [src/ville/rendu.ts](../src/ville/rendu.ts) (lignes 725–739) : `lumineux()` alloue une closure par sprite debout et appelle `tampon.debout()` (qui alloue deux `Float32Array(LUMIERES)` + un objet et fait `enUnPoint` × 2 × 4 lumières).
   - [src/ville/lumiere.ts](../src/ville/lumiere.ts) (lignes 548–561) : `vacilles = LAMPES_FIXES.map(...)`, `rects: number[] = []`, `rectangleDeLaLampe()` alloue un objet par lampe, `lanterneDePeter()` alloue un objet.
   - [src/ville/lumiere.ts](../src/ville/lumiere.ts) (lignes 643–673) : `recevoir()` passe par un objet partagé, mais avec des appels de fonction et `Math.sqrt` répétés pour chaque pixel éclairé par la lune, la lanterne et chaque lampe fixe.
3. **Écritures pixel octet par octet**
   - `sortie` est écrite en 4 affectations (`r`, `g`, `b`, `a`) partout dans `RenduDeLaVille` et `eclairer()`. Passer en `Uint32Array` sur `pixels.data.buffer` (comme `etangs`, `plaine`, `evasion`) divise les écritures mémoire.
4. **Coût de `eclairer()` sur les mobiles**
   - Si après cache géométrique + zéro-alloc + `Uint32Array`, la ville reste au-dessus de 20 ms sur téléphone simulé : envisager (comme déjà noté dans [recette.md](recette.md)) de ne recalculer l'éclairage complet qu'un pas sur deux (ou seulement quand la caméra/lanterne/vacillement bouge au-delà d'un seuil), en gardant la neige et l'eau fluides à chaque image.

---

### Priorité 2 — La route (`5–6 ms PC / 19–23 ms tél, 37–43 ips`)

Fichier : [src/route/rendu.ts](../src/route/rendu.ts).
Le code est déjà remarquablement propre côté allocations. Restent quelques gains propres :

1. **Pliage de lumière et emballage dans `couleurs()`** (lignes 1618–1638)
   - La boucle `for (let q = 0; q < 3; q++)` exécute le pliage quadratique + `Math.round` + `Math.min/Math.max` 3 fois par pixel (soit ~200 000+ itérations sur la zone sol/objets).
   - Remplacer par une table `PLIEE` précalculée (identique à celle de [src/ville/lumiere.ts](../src/ville/lumiere.ts), lignes 512–515) et `(v + 0.5) | 0` (vérifier l'identité visuelle ou tolérance ±1).
2. **Dérivation de normale `GENRE.rond`** (lignes 1502–1505)
   - `Math.sqrt` par pixel ; sur des valeurs `cote`/`pente` quantifiées en `Int8`, c'est un petit gain si remplacé ou mis en cache.
3. **Boucle `couleurs()` — `d < PORTEE_DES_LUMIERES`** (lignes 1555–1597)
   - Quand `nbLampes > 0`, `this.recuDesLampes` est réécrit et parcouru sur 3 sortes à chaque pixel : sortir directement quand `vg === 0 && vt === 0 && vl === 0`.
4. **Petites allocations résiduelles à nettoyer**
   - `poseDuVolant()` (lignes 105–110) : `.filter((s) => ...).length` appelé à chaque image (remplacer par une boucle simple).
   - `lesLueurs()` (lignes 1908–1950) : tableaux littéraux créés par frame (`phare`, `rouge`, `orange`, `[-1, 1]`, `[255, 196, 96]`, `[255, 240, 200]`).
   - `faisceauxDansLAir()` (lignes 1653–1672) : `cible = [...]` et boucle `while (k < n && ...)` ; ne rien faire si `densite <= 0`.

---

### Priorité 3 — Écrans à cycles (`MenuScene`, `BouteilleScene`, `MarcheScene`, `SequenceScene`)

1. **`EcranAnime.rendre()` et `EcranAnime.poser()`** ([src/gfx/cycle.ts](../src/gfx/cycle.ts), lignes 169–235)
   - Font `this.cycles.map(...)` à chaque appel (allocation) et écrivent 4 octets séparés par pixel.
   - Sur `MenuScene` (456 × 256 = 116 736 pixels), ajouter un tampon de teintes `Uint32Array` (une seule écriture 32 bits par pixel au lieu de 4) et un tableau `pas` pré-alloué accélère **tous** les écrans qui passent par `EcranAnime` (`MenuScene`, `SequenceScene`, `MarcheScene`, `OuvertureScene`, `MonteeScene`).
2. **La bouteille (`5 ms PC / 31 ms tél, 28 ips`)** — [src/bouteille/rendu.ts](../src/bouteille/rendu.ts)
   - `dessinerRiviere()` (lignes 152–177) appelle `e.registre(sx, y, t)` pour chacun des 116 736 pixels — ce qui recalcule `Math.floor(t * vitesse)` + `modulo` par pixel. Sortir `pas[]` hors de la boucle et écrire en `Uint32Array`.
   - `brume.voiler()` ([src/gfx/brume.ts](../src/gfx/brume.ts), lignes 321–338) est appelée 2 fois par frame (`derriere` et `devant`) : lit/écrit octet par octet, et appelle `rangDeLaTeinte()` + une division `(code / 5) | 0` et un modulo `% 5` par pixel masqué. Pré-calculer une table `Int16Array` directe ou passer en `Uint32Array` en court-circuitant quand `masque[k] === 0`.
   - `lumieresFloues()` (lignes 354–369, plan lettre) : calcule `melanger(rgb('#060a24'), rgb('#161c4a'), y / H)` pour chaque ligne et `Math.hypot` × 9 lumières × 116 736 pixels (> 1 million de `Math.hypot`/image). Remplacer `Math.hypot(dx, dy) / r < 1` par `dx * dx + dy * dy < r * r` (voire précalculer le fond des lumières floues dans un tampon `Uint32Array`, car seule une légère dérive verticale `derive` bouge).
   - `feuille()` (lignes 394–423) : appelle `dansLaTache(x, y)` (avec `Math.hypot` + `bruit`) pour **chaque pixel de la feuille**, alors que la tache n'occupe qu'un petit coin en bas. Restreindre le test à la boîte englobante de la tache + auréole.
3. **L'écran titre (`MenuScene`)** — [src/menu/rendu.ts](../src/menu/rendu.ts)
   - `dessinerLogo()` (lignes 273–321) : écriture octet par octet ; passer en `Uint32Array` (et sortir `if (refletX > -900)` de la boucle interne quand aucun reflet ne traverse le logo, soit ~86 % du temps).
   - `appliquerLumiere()` (lignes 419–435) : uniquement pendant les fondus, OK.
   - Bénéficiera surtout de **T2** (ne redessiner qu'au pas fixe de 50 Hz) et du passage `Uint32Array` d'`EcranAnime.rendre()`.

---

### Priorité 4 — Gels ponctuels aux transitions (`SequenceScene`)

Fichiers : [src/scenes/SequenceScene.ts](../src/scenes/SequenceScene.ts), [src/sequence/rendu.ts](../src/sequence/rendu.ts).

1. **Freeze à l'entrée de chaque séquence (`S1`, `S4`, `S5`, `S6`, `S8`)**
   - `construireBanque()` (lignes 162–207) parcourt **toutes** les textures `sequence-*` du jeu entier et appelle `createElement('canvas')` + `drawImage` + `getImageData` + `indexer()` sur chacune, **à chaque lancement de `SequenceScene`**.
   - **Correction** : ne lire/indexer que les images référencées par la séquence courante (`sequence.plans`), ou mettre en cache la banque indexée au niveau module (comme `dessinsDuJeu` dans [src/scenes/RouteScene.ts](../src/scenes/RouteScene.ts), ligne 40).
2. **Boucle `dessiner()` de `RenduDeSequence`**
   - [src/sequence/rendu.ts](../src/sequence/rendu.ts) (lignes 333–334) : `sortie.fill(0)` + boucle sur tous les octets alpha (116 736 itérations), suivi des lignes 410–429 qui réécrivent les bandes noires en boucle octet par octet. En `Uint32Array`, `sortie32.fill(0xff000000)` fait le tout en une seule opération native.
   - `dessinerEclat()` (lignes 544–568) et `dessinerPhares()` (lignes 570–592) : appellent `Math.sqrt` et `this.poserDansBande()` pour chaque pixel de toute la bande, même loin des rayons concernés (à restreindre aux boîtes englobantes).
   - `appliquerPalette()` (lignes 258–296) : recalculée à chaque image même quand `fonduForce === 0` et `partCouleur === 1`.
   - `dessinerLueur()` (lignes 513–542) et `dessinerPhares()` passent par `bayer()` et `poserDansBande()` octet par octet.

---

### Note sur le chargement initial (`BootScene`)
- `BootScene.preload()` ([src/scenes/BootScene.ts](../src/scenes/BootScene.ts), lignes 52–83) charge toutes les assets du jeu d'un coup (~12 Mo convertis hors `assets/sources/` et `assets/disquettes/`). Ce n'est pas la cause du ralentissement *en jeu*, mais si on observe des gels mémoire sur téléphone, vérifier la taille totale décodée en RAM (textures Phaser + caches `ImageIndexee`).

---

## 4. Plan d'action recommandé

À faire **par lots séparés**, chacun mesuré avant/après avec `npm run build && npm run recette` (en ajoutant aussi les nouvelles scènes `sequence` et `lettre` / le nouvel écran titre dans le tableau de [recette.md](recette.md)).

1. **Lot 1 — Mesure de référence actuelle + T2 (garde de redessin à 50 Hz)**
   - Re-lancer `npm run recette` sur `main` pour obtenir les vrais chiffres post-`cb69039` et post-séquences.
   - Ne plus redessiner quand `horloge.avancer(...) === 0` sur les 13 scènes sans `horloge.fraction` (gain immédiat énorme sur écrans 120/144 Hz et sur la batterie mobile).
   - Tester `Phaser.CANVAS` vs `Phaser.AUTO` dans `src/main.ts` et garder le meilleur selon les chiffres PC et téléphone (en vérifiant la netteté des pixels).
2. **Lot 2 — `EcranAnime` + `SequenceScene` + `BouteilleScene` + `MenuScene`**
   - Passer `EcranAnime.rendre()`/`poser()` en `Uint32Array` sans `cycles.map()`.
   - Corriger `SequenceScene.construireBanque()` (ne pas ré-indexer toutes les séquences à chaque lancement) et `sortie32.fill(0xff000000)`.
   - Corriger `dessinerRiviere()`, `lumieresFloues()` (finir les > 1 M `Math.hypot`/image) et la boîte de `dansLaTache()` dans `src/bouteille/rendu.ts`.
   - Objectif : **menu & bouteille < 10 ms tél** (60 ips).
3. **Lot 3 — La ville (`src/ville/rendu.ts` & `src/ville/lumiere.ts`)**
   - Cache du tampon de géométrie (et du halo) quand Peter est immobile.
   - Suppression des closures et allocations par image (`poser`, `dansLaVue`, `volants`, `rects`, `vacilles`, `lumineux`).
   - Écriture finale en `Uint32Array`.
   - Vérifier **octet par octet** contre les rendus avant optimisation (même méthode que `814a91c`).
   - Si encore > 20 ms en téléphone simulé : éclairage une image sur deux.
   - Objectif : **ville < 16–20 ms tél** (50–60 ips).
4. **Lot 4 — La route (`src/route/rendu.ts`)**
   - Table `PLIEE` précalculée dans `couleurs()` + `(v + 0.5) | 0`.
   - Sortie anticipée quand `vg === 0 && vt === 0 && vl === 0`.
   - Nettoyage des petites allocations résiduelles dans `poseDuVolant()`, `lesLueurs()`, `faisceauxDansLAir()`.
   - Objectif : **route < 15 ms tél** sur les 5 étapes.

## 5. Rappel des vérifications obligatoires
- `npm run typecheck`, `npm test`, `npm run build` après chaque lot.
- `npm run recette` (PC + téléphone simulé CPU × 4) pour prouver chaque gain chiffré.
- Pour la ville et `EcranAnime` : comparer les pixels produits avant/après sur un jeu d'images (0 régression visuelle).
- Mettre à jour le tableau de [recette.md](recette.md) et valider sur un vrai appareil (Android + écran 120 Hz PC si disponible).
