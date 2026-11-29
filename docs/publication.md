# Publication

Le jeu est publié sur GitHub Pages, en accès libre : un lien suffit pour jouer, sur PC, Android ou iPhone.
Adresse : **https://mromain-dev.github.io/noel-saarburg/**
La séquence titre du studio, à part : **https://mromain-dev.github.io/noel-saarburg/titre.html**

## Comment ça marche

À chaque envoi sur `main`, l'action GitHub `.github/workflows/ci.yml` :

1. installe le projet, vérifie les types, lance les tests et compile le jeu ;
2. si le dépôt est public, remplace le contenu de la branche `gh-pages` par le dossier `dist/`.

GitHub Pages sert cette branche. Le lien est à jour une à deux minutes après l'envoi.
La branche `gh-pages` ne contient que le jeu compilé, en un seul commit réécrit à chaque fois. On n'y travaille jamais.

Sur les autres branches, l'action vérifie seulement : rien n'est publié.

## Réglages

Avec un compte GitHub gratuit, GitHub Pages ne publie que les dépôts publics. Le dépôt l'est.
La publication s'est activée d'elle-même au premier envoi de la branche `gh-pages`.
Si elle se désactive un jour : **Settings → Pages → Source : « Deploy from a branch », branche `gh-pages`, dossier `/`.**

## Si un jour le jeu doit rester discret

Repasser le dépôt en privé arrête la publication. Une autre voie : publier sur Cloudflare Workers (fichiers statiques gratuits) depuis le dépôt privé, avec une clé d'accès Cloudflare rangée dans les secrets du dépôt.
L'adresse reste alors connue des seuls destinataires du lien.

## iPhone

Safari ne met pas une page en plein écran. Pour jouer sans les barres du navigateur : Partager → « Sur l'écran d'accueil ».
