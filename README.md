# Blackjack Trainer

Internationalisation initiale : français, anglais et espagnol, avec mémorisation locale de la langue choisie. L'interface et l'application restent utilisables en PWA sur mobile et ordinateur. Les règles détaillées actuellement documentées restent celles du modèle français ; les règles locales d'autres pays ne sont pas encore simulées.

Application web progressive gratuite pour apprendre le blackjack français, s'entraîner à la stratégie de base et maîtriser le comptage Hi-Lo.

**Application :** https://corylus37.github.io/blackjack-trainer-fr/

## Expérience de jeu

- Table solo avec sabot de six jeux, cinq cartes brûlées et carte d'arrêt laissant un talon d'au moins un jeu.
- Distribution et déroulement selon l'article 55-4 de l'arrêté français applicable.
- Tirer, rester, doubler, séparer, assurance et refus de l'assurance.
- Mises et solde entièrement fictifs, réinitialisables à tout moment.
- Blackjack naturel payé 3:2 ; assurance payée 2:1 si le croupier obtient un blackjack.
- Comptage Hi-Lo des cartes effectivement révélées et estimation du compte réel.
- Conseiller classique de stratégie de base et mode avancé activable à la demande. Le mode avancé calcule les espérances exactes de tirer, rester ou doubler à partir des cartes restantes du sabot (paires : stratégie de base).
- Académie interactive de décisions avec correction immédiate et progression en XP.
- Exercices de reconnaissance Hi-Lo et séquences de cartes sans remplacement.
- Défi quotidien, série de victoires, statistiques et progression conservés localement.

## Installation et confidentialité

- Fonctionne dans un navigateur moderne sur téléphone, tablette et ordinateur.
- Application installable (PWA) et utilisable hors ligne après le premier chargement.
- Progression et solde conservés sur l'appareil via le stockage local du navigateur.
- Aucun compte, aucun serveur applicatif, aucun paiement, aucune publicité et aucune donnée personnelle envoyée à un service distant.
- Les polices distantes sont facultatives ; le navigateur utilise des polices de secours hors ligne.

## Règles françaises modélisées

Référence : article 55-4 de l'arrêté du 14 mai 2007 relatif à la réglementation des jeux dans les casinos.

- Six jeux de 52 cartes, cinq cartes brûlées, carte d'arrêt laissant au moins un jeu de talon.
- Cartes distribuées face visible et ordre de distribution réglementaire.
- Croupier tirant à 16 ou moins et restant à 17 ou plus.
- Blackjack naturel en deux cartes payé 3 pour 2.
- Assurance lorsque le croupier montre un As.
- Séparation des paires, y compris les nouvelles paires, avec une seule paire d'As séparée et une seule carte par As.
- Double autorisé sur deux cartes, y compris après partage, sous réserve du règlement intérieur de l'établissement.

Texte officiel : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000044167422

## À propos de la stratégie

Le mode classique affiche la stratégie de base de référence pour six jeux. Le mode avancé, désactivé par défaut et mémorisé sur l'appareil, évalue par espérance mathématique les choix rester/tirer/doubler à partir de la composition exacte du sabot restant, sans approximation par le seul compte Hi-Lo. Pour les paires, il conserve la décision de séparation de la stratégie de base : l'espérance complète des branches de partage n'est pas encore modélisée. Les décisions avancées utilisent le sabot simulé et les règles S17 ; elles ne constituent ni une garantie de gain ni une certification de casino. Le compte Hi-Lo reste également disponible comme outil pédagogique.

## Qualité et déploiement

Chaque mise à jour passe par une vérification automatique de la syntaxe JavaScript, des règles et décisions du moteur, de l'intégrité HTML/PWA, puis le déploiement GitHub Pages.

Les tests automatisés couvrent les totaux avec As, les mains souples, les valeurs Hi-Lo, les décisions de stratégie usuelles, les résultats et la composition du sabot. Ils ne remplacent pas une certification réglementaire ou un audit indépendant de casino.

## Licence

Projet pédagogique gratuit. Aucun argent réel ni aucune connexion à un opérateur de jeu.
