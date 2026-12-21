# Commandes d'images

La boîte aux lettres entre Claude et l'agent qui génère les images (Antigravity, avec Gemini).
Claude écrit les commandes ici. L'agent les fait, dépose les images, coche. Mathieu juge à l'œil.

## Pour l'agent qui génère

1. Prendre la première commande « à faire » du tableau. Une commande à la fois.
2. Lire son prompt dans [docs/prompts-gemini.md](docs/prompts-gemini.md), à la partie indiquée. Le copier **en entier** : le bloc de style, les règles des planches (partie P) et le fond magenta (partie N) quand la partie le demande.
3. Joindre l'image modèle nommée (elle est dans `assets/sources/`). Une photo de Mathieu qui n'est pas dans le dépôt : la lui demander.
4. Vérifier l'image reçue, avec la liste « À vérifier » du prompt et la partie « Avant de m'envoyer les images ». Si elle rate, la redemander avec le même prompt. Trois essais au plus, puis noter ce qui ne va pas dans la colonne État.
5. Ranger l'image dans `assets/sources/`, sous le nom exact du tableau. **Ne jamais la retoucher**, ne pas la convertir, ne toucher à aucun autre fichier. Un essai raté qu'on garde prend le suffixe `-essai1`.
6. Mettre l'état à « reçue, à juger » avec la date. Un commit par image, en français (« Le dinosaure de la plaine, reçu de Gemini »), puis pousser.

Ce que l'agent ne fait pas : la conversion (`npm run images`, `npm run couches`), le code, le choix final. Claude convertit, Mathieu choisit.

> **Exception (chantier 16/9, [PLAN_16_9.md](PLAN_16_9.md)) :** pour ce chantier seulement (branche `16-9`), l'agent génère les versions `-16x9`, les convertit en gardant les palettes existantes (`--palette` / `reprendre`), redessine `interface-cadre.png` via `npm run interface`, et adapte le code. Les images d'origine dans `assets/sources/` ne sont jamais modifiées.

Les règles de [CLAUDE.md](CLAUDE.md) valent ici. Deux comptent plus que tout : aucune marque, aucun personnage d'un jeu ou d'un jouet existant ; rien qui fasse peur à un enfant.

## Les commandes

Dans l'ordre de [PLAN_NOEL.md](PLAN_NOEL.md), partie 8.

| N° | Fichier (dans `assets/sources/`) | Prompt | Image à joindre | État |
| --- | --- | --- | --- | --- |
| 1 | `plaine-dinosaure-gemini.jpg` | partie T, T1 | `hub-jouets-canva.png` | reçue, à juger (13 décembre 2026) |
| 2 | `vol-navette-gemini.jpg` | partie T, T2 | `hub-jouets-canva.png` | reçue, à juger (13 décembre 2026, avec `-essai1`) |
| 3 | `etangs-enfant-gemini.jpg` | partie T, T3 | `garcon-v2-gemini.jpg` | reçue, à juger (13 décembre 2026) |
| 4 | `hub-balancoire-gemini.jpg` | partie M, M5 | aucune | reçue, à juger (13 décembre 2026) |
| 5 | `hub-traces-gemini.jpg` | partie M, M6 | `hub-jouets-canva.png` | reçue, à juger (13 décembre 2026) |
| 6 | `hub-poste-gemini.jpg` | partie M, M7 | la photo du poste, donnée à la main par Mathieu (jamais dans le dépôt : elle porte une marque) | reçue, à juger (13 décembre 2026) |
| 7 | `hub-poste-chambre-gemini.jpg` | partie M, M8 | la même photo, et `hub-poste-gemini.jpg` | à faire, après la 6 |
| 8 | `plaine-herbe-gemini.jpg` | partie U, U1 | aucune | reçue (13 décembre 2026) ; dans le jeu |
| 9 | `plaine-objets-gemini.jpg` | partie U, U2 | `plaine-dinosaure-gemini.jpg` | reçue (13 décembre 2026) ; gardée en réserve : la version étrange est dans le jeu |
| 10 | `plaine-lointains-gemini.jpg` | partie U, U3 | `plaine-dinosaure-gemini.jpg` | reçue (13 décembre 2026) ; gardée en réserve : la version étrange est dans le jeu |
| 11 | `plaine-nuages-gemini.jpg` | partie U, U4 | aucune | reçue (13 décembre 2026) ; gardée en réserve : la version étrange est dans le jeu |
| 12 | `plaine-lieux-gemini.jpg` | partie U, U5 | `marche-chateau-gemini.jpg` | reçue (13 décembre 2026) ; dans le jeu |
| 13 | `plaine-peter-gemini.jpg` | partie U, U6 | `porteur-canva.png` | reçue (13 décembre 2026) ; dans le jeu |
| 14 | `plaine-objets-etrange-gemini.jpg` | partie U, U2 (prompt mis à jour : la balançoire, les fruits dorés, les crayons) | `plaine-objets-gemini.jpg` | reçue (13 décembre 2026) ; dans le jeu |
| 15 | `plaine-lointains-etrange-gemini.jpg` | partie U, U3 (prompt mis à jour : la toupie, les dominos) | `plaine-lointains-gemini.jpg` | reçue (13 décembre 2026) ; dans le jeu |
| 16 | `plaine-nuages-etrange-gemini.jpg` | partie U, U4 (prompt mis à jour : les nuages en bêtes endormies) | `plaine-nuages-gemini.jpg` | reçue (13 décembre 2026) ; dans le jeu |
| 17 | `plaine-ombres-gemini.jpg` | partie U, U7 | aucune | reçue (13 décembre 2026, faite avec Gemini par Mathieu) ; dans le jeu |
| 18 | `plaine-bonhomme-gemini.jpg` | partie U, U8 | `plaine-peter-gemini.jpg` | reçue (13 décembre 2026, faite avec Gemini par Mathieu) ; dans le jeu |
| 19 | `etangs-cartes-gemini.jpg` | partie Y, Y1 | aucune | reçue (20 décembre 2026) ; convertie (en réserve) |
| 20 | `etangs-bords-gemini.jpg` | partie Y, Y2 | `peter-poses-canva.png` | reçue (20 décembre 2026) ; convertie ; dans le jeu |
| 21 | `etangs-iso-maquette-gemini.jpg` | partie Z, Z0 | aucune | reçue (20 décembre 2026) ; le modèle du dessin par code (la terre en couches, le halo de la lune, le bandeau doré) |
| 22 | `etangs-iso-matieres-gemini.jpg` | partie Z, Z1 | `etangs-iso-maquette-gemini.jpg` | reçue (20 décembre 2026) ; convertie ; la neige, le bois et la pierre dans le jeu (la glace et les tranches restent au code) |
| 23 | `etangs-iso-decor-gemini.jpg` | partie Z, Z2 | `etangs-iso-maquette-gemini.jpg`, `etangs-bords-gemini.jpg` | reçue le 20 décembre, dans le jeu (sauf les roseaux) |
| 24 | `etangs-iso-peter-gemini.jpg` | partie Z, Z3 | `etangs-iso-maquette-gemini.jpg`, `etangs-bords-gemini.jpg`, `etangs-enfant-gemini.jpg` | reçue le 20 décembre, dans le jeu |

Les commandes 21 à 24 refont les étangs en isométrique (Mathieu, 20 décembre : « c'est de l'isométrique en 2D »). Le jeu dessine lui-même les cases en losange : Gemini ne fait que des matières en carrés, le décor et les personnages. Lire d'abord le haut de la partie Z. Pousser ces images sur la branche `images-etangs-iso` (voir le message de lancement dans la partie Z), pas sur `main`.

Les commandes 14 à 16 refont les 9 à 11 en plus étrange (Mathieu, 13 décembre : « jouons avec l'étrangeté »). Les premières images sont bonnes et restent en place : ne pas les écraser. Joindre la première image pour garder le même style, la même taille et la même disposition, et relire le prompt, qui a changé. L'herbe (8) ne se refait pas : ses lucioles seront faites par le jeu.

Les commandes 8 à 13 n'attendent pas les 6 et 7 (qui demandent une photo de Mathieu) : elles peuvent se faire tout de suite. Leurs prompts sont complets, à copier tels quels. Pour la plaine, relire d'abord « L'ambiance » dans [docs/plaine.md](docs/plaine.md) : un monde étrange, mais qui réconforte. **La peur, non ; l'étrangeté, oui.** Une image qui fait peur est ratée, même belle. Une image trop sage, sans rien d'étrange, est ratée aussi.

## Chantier 16/9 (Lot 3, 19 décembre 2026)

Prompts complets dans [docs/prompts-gemini.md](docs/prompts-gemini.md), partie « 16/9 ».

| Fichier (dans `assets/sources/`) | Image du jeu | Taille | État |
| --- | --- | --- | --- |
| `fenetre-vue-canva-16x9.jpg` | `assets/ouverture/saarburg-vide.png` | 456 × 256 | reçue (19 décembre 2026) ; convertie (`saarburg.palette.json`) ; dans le jeu (branche `16-9`) |
| `riviere-canva-16x9.jpg` | `assets/bouteille/riviere.png` | 456 × 256 | reçue (19 décembre 2026) ; convertie (`riviere.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-piece-gemini-16x9.jpg` | `assets/ville/piece.png` | 456 × 224 | reçue (19 décembre 2026) ; convertie (`piece.palette.json`) ; dans le jeu (branche `16-9`) |
| `plaine-reveil-gemini-16x9.jpg` | `assets/plaine/reveil.png` | 456 × 240 | reçue (19 décembre 2026) ; convertie (`reveil.palette.json`) ; dans le jeu (branche `16-9`) |
| `plaine-reveil-chat-2-gemini-16x9.jpg` | `assets/plaine/reveil-chat-2.png` | 456 × 240 | reçue (19 décembre 2026) ; convertie (`reveil.palette.json`) ; dans le jeu (branche `16-9`) |
| `plaine-reveil-chat-3-gemini-16x9.jpg` | `assets/plaine/reveil-chat-3.png` | 456 × 240 | reçue au 2e essai (`-essai1` gardé) (19 décembre 2026) ; convertie (`reveil.palette.json`) ; dans le jeu (branche `16-9`) |
| `facade-canva-16x9.jpg` | `assets/montee/facade.png` | 456 × 553 | reçue (19 décembre 2026) ; convertie (`montee.palette.json`, sky magenta coupé) ; dans le jeu (branche `16-9`) |
| `ville-marchande-canva-16x9.jpg` | `assets/ville/gros-plan-marchande.png` | 456 × 160 | reçue (19 décembre 2026) ; convertie (`gros-plan-marchande.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-marchande-yeux-fermes-gemini-16x9.jpg` | `assets/ville/yeux-fermes-marchande.png` | 456 × 160 | reçue (19 décembre 2026) ; convertie (`gros-plan-marchande.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-veilleur-gemini-16x9.jpg` | `assets/ville/gros-plan-veilleur.png` | 456 × 160 | reçue (19 décembre 2026) ; convertie (`gros-plan-veilleur.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-veilleur-yeux-fermes-gemini-16x9.jpg` | `assets/ville/yeux-fermes-veilleur.png` | 456 × 160 | reçue (19 décembre 2026) ; convertie (`gros-plan-veilleur.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-fondeur-gemini-16x9.jpg` | `assets/ville/gros-plan-fondeur.png` | 456 × 160 | reçue (19 décembre 2026) ; convertie (`gros-plan-fondeur.palette.json`) ; dans le jeu (branche `16-9`) |
| `ville-fondeur-yeux-fermes-gemini-16x9.jpg` | `assets/ville/yeux-fermes-fondeur.png` | 456 × 160 | reçue (19 décembre 2026, faite par Mathieu dans Gemini) ; convertie (`gros-plan-fondeur.palette.json`) ; dans le jeu (branche `16-9`) |
| *(mise en page, sans IA)* | `assets/ville/interface-cadre.png` | 456 × 256 | redessinée avec `npm run interface` (19 décembre 2026) ; dans le jeu (branche `16-9`) |

## Le nouvel écran titre (21 décembre 2026)

Le brief complet : [PLAN_ECRAN_TITRE.md](PLAN_ECRAN_TITRE.md). Prompts dans [docs/prompts-gemini.md](docs/prompts-gemini.md), partie AA.

> **Exception (chantier de l'écran titre) :** pour ce chantier seulement (branche `ecran-titre`), l'agent convertit aussi les images et touche au code, sans fusionner dans `main`. Les images de `assets/sources/` ne sont jamais retouchées.

| N° | Fichier (dans `assets/sources/`) | Prompt | Image à joindre | État |
| --- | --- | --- | --- | --- |
| 25 | `ecran-titre-gemini.jpg` | partie AA, AA1 | `ville-interface-cadre-gemini-16x9.jpg`, puis `fenetre-vue-canva-16x9.jpg` | reçue (21 décembre 2026) ; convertie (`--vote 1`) ; dans le jeu (branche `ecran-titre`) |
| 26 | `ecran-titre-logo-gemini.jpg` | partie AA, AA2 | `ecran-titre-gemini.jpg` | reçue au 2e essai (21 décembre 2026) ; découpée en 12 lettres ; dans le jeu (branche `ecran-titre`) |

## À venir

Leurs prompts ne sont pas encore écrits (sessions B3, C2 et D3 du plan) : les décors du vol, les cinq étangs, les jouets volants, la fin.
