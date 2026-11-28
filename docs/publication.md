# Publication

Le jeu est publié sur GitHub Pages, en accès libre : un lien suffit pour jouer, sur PC, Android ou iPhone.
Adresse, une fois activée : **https://mromain-dev.github.io/noel-saarburg/**

## Comment ça marche

À chaque envoi sur `main`, l'action GitHub `.github/workflows/ci.yml` :

1. installe le projet, vérifie les types, lance les tests et compile le jeu ;
2. si le dépôt est public, publie le dossier `dist/` sur GitHub Pages. Le lien est à jour une à deux minutes plus tard.

Sur les autres branches, l'action vérifie seulement : rien n'est publié.

## Réglages à faire une seule fois

Avec un compte GitHub gratuit, GitHub Pages ne publie que les dépôts publics.

1. **Settings → General → Danger Zone → Change visibility → Make public.**
   Le code, les images et les textes deviennent lisibles par tous.
2. **Settings → Pages → Build and deployment → Source : « GitHub Actions ».**

Ensuite, relancer la dernière action (onglet **Actions**, « Re-run all jobs ») ou envoyer un nouveau commit sur `main`.

## Si un jour le jeu doit rester discret

Repasser le dépôt en privé arrête la publication. Une autre voie : publier sur Cloudflare Workers (fichiers statiques gratuits) depuis le dépôt privé, avec une clé d'accès Cloudflare rangée dans les secrets du dépôt.
L'adresse reste alors connue des seuls destinataires du lien.

## iPhone

Safari ne met pas une page en plein écran. Pour jouer sans les barres du navigateur : Partager → « Sur l'écran d'accueil ».
