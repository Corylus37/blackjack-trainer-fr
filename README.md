# Blackjack Trainer FR

Application web progressive en français, hébergée gratuitement sur GitHub Pages.

## Première version en cours

- Table de blackjack en mode solo et mises fictives.
- Sabot simulé de six jeux, cinq cartes brûlées et carte d'arrêt laissant au moins un jeu de talon.
- Distribution selon l'ordre décrit à l'article 55-4 : une carte à chaque main, une carte au croupier, puis une seconde carte à chaque main.
- Cartes distribuées face visible ; le croupier complète sa main après les joueurs.
- Tirer, rester, doubler, séparer les paires, assurance.
- Blackjack naturel payé 3:2 ; comptage Hi-Lo des cartes visibles.
- Exercice de reconnaissance des valeurs Hi-Lo.
- Solde virtuel conservé localement sur l'appareil.
- Manifest PWA, icône SVG et cache hors connexion.

## Règles françaises

Référence principale : article 55-4 de l'arrêté du 14 mai 2007 relatif à la réglementation des jeux dans les casinos.

- Six jeux de 52 cartes, cinq cartes brûlées, carte d'arrêt rouge placée pour laisser un talon d'au moins un jeu.
- Maximum légal de sept emplacements de joueurs assis ; des joueurs debout peuvent miser sur une main assise avec accord, sans donner de conseils.
- Le croupier tire jusqu'à 17 et reste à 17 ou plus ; l'As vaut 11 lorsqu'il permet d'atteindre 17 ou plus.
- Blackjack naturel : 21 en deux cartes, payé 3 pour 2.
- Une paire peut être séparée ; une nouvelle paire peut être séparée à nouveau, mais une seule paire d'As peut être séparée et chaque As séparé ne reçoit qu'une carte.
- Doubler est autorisé sur les mains de deux cartes, y compris les paires, sous réserve d'une restriction éventuelle du règlement intérieur.
- Le règlement intérieur de l'établissement peut fixer certaines modalités et restrictions prévues par le texte.

Texte officiel : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044167422

## Déploiement

Le workflow GitHub Actions publie le site sur GitHub Pages. L'adresse prévue est :
https://corylus37.github.io/blackjack-trainer-fr/

## Limites de cette version

Cette version est un prototype fonctionnel en cours de validation, pas encore un outil de stratégie optimale. Le moteur de décision mathématique doit tenir compte de la composition exacte du sabot et des règles appliquées. Les entraînements de compte réel, les statistiques détaillées, les tests automatisés du moteur et la validation sur les cas limites sont les prochaines étapes. Pas de compte cloud ni de synchronisation multi-appareils pour le moment : les données de progression restent locales.
