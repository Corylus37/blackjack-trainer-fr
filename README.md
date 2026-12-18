# Blackjack Trainer FR

Application web progressive en français pour s'entraîner au blackjack et au comptage Hi-Lo. Aucun compte, serveur, abonnement ou argent réel requis.

## Fonctions de cette première version
- Table de simulation locale avec sabot de six jeux, brûlage initial de cinq cartes et carte d'arrêt simulée laissant au moins un jeu de talon.
- Tirer, rester, doubler, partager une paire et assurance.
- Paiement blackjack naturel 3:2, croupier restant à 17, comptage Hi-Lo des cartes visibles.
- Exercice de reconnaissance Hi-Lo.
- Règles référencées à l'article 55-4 de l'arrêté du 14 mai 2007.
- Mise en cache PWA pour une utilisation hors connexion après première visite.

## Publication
Le workflow GitHub Actions publie le site automatiquement à chaque push sur la branche principale. Dans Settings / Pages, choisir GitHub Actions comme source si nécessaire.

URL attendue : https://corylus37.github.io/blackjack-trainer-fr/

## Limites de cette première version
Ceci est un prototype fonctionnel : il ne remplace pas un moteur de stratégie optimale fondé sur l'espérance mathématique et la composition exacte du sabot. Les statistiques persistantes, les exercices de compte réel, la validation exhaustive des cas limites et le multi-joueur restent à développer. La simulation est mono-joueur.

## Référence juridique
Arrêté du 14 mai 2007, article 55-4 : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000044167422
