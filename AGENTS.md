# Consignes pour les agents (Antigravity, Gemini, Codex…)

Ce fichier est lu par les agents autres que Claude. Les règles du projet sont les mêmes pour tous.

1. **Lire [CLAUDE.md](CLAUDE.md)** avant toute tâche : les règles fixes, la méthode de travail, les commandes, où sont les choses. Ces règles valent pour tous les agents, pas seulement pour Claude.
2. **Lire [docs/moteur.md](docs/moteur.md)** avant de toucher au code : le jeu a son propre moteur, et Phaser ne fait que la plomberie. Cette page dit ce qu'est chaque pièce et ce qu'il ne faut pas faire.
3. Tout s'écrit en français : textes du jeu, documents, commentaires, messages de commit.
4. **Pour générer des images** : les commandes sont dans [COMMANDES_IMAGES.md](COMMANDES_IMAGES.md). Les faire dans l'ordre, déposer chaque image dans `assets/sources/` sans la retoucher, mettre son état à jour.
5. **Pour le chantier du 16/9** : le brief complet est dans [PLAN_16_9.md](PLAN_16_9.md). Pour ce chantier seulement, l'agent convertit aussi les images et touche au code, sur la branche `16-9`, sans fusionner dans `main`.
6. **Pour le chantier de l'écran titre** (une image peinte à la place de la fenêtre givrée, un logo, le menu refait) : le brief complet est dans [PLAN_ECRAN_TITRE.md](PLAN_ECRAN_TITRE.md). Pour ce chantier seulement, l'agent convertit aussi les images et touche au code, sur la branche `ecran-titre`, sans fusionner dans `main`.
