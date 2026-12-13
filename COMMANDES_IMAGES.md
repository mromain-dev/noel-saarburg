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

Les commandes 14 à 16 refont les 9 à 11 en plus étrange (Mathieu, 13 décembre : « jouons avec l'étrangeté »). Les premières images sont bonnes et restent en place : ne pas les écraser. Joindre la première image pour garder le même style, la même taille et la même disposition, et relire le prompt, qui a changé. L'herbe (8) ne se refait pas : ses lucioles seront faites par le jeu.

Les commandes 8 à 13 n'attendent pas les 6 et 7 (qui demandent une photo de Mathieu) : elles peuvent se faire tout de suite. Leurs prompts sont complets, à copier tels quels. Pour la plaine, relire d'abord « L'ambiance » dans [docs/plaine.md](docs/plaine.md) : un monde étrange, mais qui réconforte. **La peur, non ; l'étrangeté, oui.** Une image qui fait peur est ratée, même belle. Une image trop sage, sans rien d'étrange, est ratée aussi.

## À venir

Leurs prompts ne sont pas encore écrits (sessions B3, C2 et D3 du plan) : les décors du vol, les cinq étangs, les jouets volants, la fin.
