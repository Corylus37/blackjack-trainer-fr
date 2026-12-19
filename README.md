# Blackjack Trainer

Internationalisation : français, anglais et espagnol, avec mémorisation locale de la langue choisie. Trois configurations pédagogiques sont proposées (France-inspired ENHC S17, US-style S17 hole-card et US-style H17 hole-card). Le nombre de jeux (1, 2, 4, 6 ou 8) se choisit indépendamment de la configuration de règles ; avec le profil français, tout nombre différent de six est explicitement signalé comme une configuration personnalisée et non comme le cadre réglementaire français de référence. Ce catalogue n'est pas exhaustif : les règles d'une table réelle doivent être vérifiées individuellement. Les traductions nécessitent encore une relecture humaine native avant commercialisation.

Application web progressive gratuite pour apprendre le blackjack, s'entraîner à la stratégie de base et maîtriser le comptage Hi-Lo.

**Application :** https://corylus37.github.io/blackjack-trainer-fr/

## Expérience de jeu

- Table solo avec nombre de jeux configurable (1, 2, 4, 6 ou 8), cinq cartes brûlées et carte de coupe ; la réserve d'un jeu est appliquée aux sabots multi-jeux, pas au sabot d'un seul jeu.
- Distribution et déroulement selon l'article 55-4 de l'arrêté français applicable.
- Tirer, rester, doubler, séparer, assurance et refus de l'assurance.
- Mises et solde entièrement fictifs, réinitialisables à tout moment.
- Paiement du blackjack configurable indépendamment du profil : 3:2 par défaut ou 6:5 ; un 21 obtenu après partage n'est pas un blackjack naturel et reste payé à égalité (1:1) dans le profil français de référence ; assurance payée 2:1 si le croupier obtient un blackjack.
- Un 21 obtenu après partage s'arrête automatiquement ; il ne reçoit jamais la prime de blackjack naturel 3:2.
- Comptage Hi-Lo des cartes effectivement révélées et estimation du compte réel.
- Conseiller classique de stratégie de base et mode avancé activable à la demande. Pour les mains non appariées, le mode avancé calcule l'EV finie-sabot de rester, tirer et doubler en ENHC et avec carte fermée ; les profils US traitent la carte cachée comme une variable latente et conditionnent le peek à l'absence de blackjack. L'assurance est calculée séparément en hole-card/peek. En ENHC, la probabilité exacte de blackjack du croupier et l'EV de l'assurance sont également affichées lorsque le calcul fini-sabot de la politique de la main principale aboutit, y compris pour les chemins de partage et de re-partage pris en charge ; cette valeur est conditionnelle à la politique optimale de la main principale et l'assurance ne modifie pas cette politique. Si le plafond d'états ou un chemin non pris en charge empêche un résultat exact, aucune probabilité ni EV partielle n'est affichée. Pour les paires, l'EV conjointe de la séparation initiale et des re-splits est calculée en ENHC S17, y compris pour les As ; les options une carte par As et re-séparation des As sont respectées (Phase C). La séparation initiale est aussi calculée pour les profils US à carte fermée S17/H17, avec carte cachée latente et peek conditionné (Phase D1). Le conseil de re-split en cours de manche utilise l'état complet de la table en ENHC et en hole-card/peek S17/H17, avec mise à jour de la distribution de carte fermée après chaque tirage. Les cas dépassant le plafond conservent le tableau de référence sans EV partielle. Le solveur est plafonné à 250 000 états : sur un sabot complet de six jeux, ce plafond est atteint et l'application revient explicitement au tableau sans afficher d'EV partielle ; le calcul peut devenir disponible lorsque le sabot est davantage entamé.
- Académie interactive de décisions avec correction immédiate et progression en XP.
- Exercices de reconnaissance Hi-Lo et séquences de cartes sans remplacement, générées selon le nombre de jeux sélectionné.
- Scénarios de l'académie tirés sans remise d'un sabot réel : aucune carte physique ne peut apparaître deux fois dans une même situation.
- Défi quotidien, série de victoires, statistiques et progression conservés localement.

## Installation et confidentialité

- Fonctionne dans un navigateur moderne sur téléphone, tablette et ordinateur.
- Application installable (PWA) et utilisable hors ligne après le premier chargement.
- Progression et solde conservés sur l'appareil via le stockage local du navigateur.
- Aucun compte utilisateur, aucun suivi publicitaire, aucun paiement et aucune synchronisation cloud.
- La progression, le solde et les préférences sont stockés localement dans le navigateur. Effacer les données du site peut les supprimer.
- Le site est hébergé par GitHub Pages. Les textes utilisent les polices système de l'appareil ; la feuille de style n'appelle pas de fournisseur de polices externe. L'hébergement peut néanmoins traiter des données techniques de connexion selon les conditions de GitHub.

## Règles françaises modélisées

Référence : article 55-4 de l'arrêté du 14 mai 2007 relatif à la réglementation des jeux dans les casinos.

- Six jeux de 52 cartes, cinq cartes brûlées, carte d'arrêt laissant au moins un jeu de talon.
- Cartes distribuées face visible et ordre de distribution réglementaire.
- Croupier tirant à 16 ou moins et restant à 17 ou plus.
- Blackjack naturel en deux cartes payé 3 pour 2.
- Assurance lorsque le croupier montre un As.
- Séparation des paires, y compris les nouvelles paires, avec paramètres indépendants de tirage et de re-séparation des As et limite globale de mains.
- Double autorisé sur deux cartes, y compris après partage, sous réserve du règlement intérieur de l'établissement.

Texte officiel : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000044167422

## À propos de la stratégie

Le mode classique affiche un tableau pédagogique de référence six jeux / S17 / double après partage / sans abandon par défaut. L'abandon peut être activé sur les profils ENHC et à carte fermée, uniquement sur la main initiale de deux cartes avant toute action ; en ENHC, il n'est proposé que si la carte visible du croupier n'est pas un As, tandis qu'avec carte fermée il intervient après un peek sans blackjack. Il restitue 50 % de la mise. En mode avancé, son EV exacte (−0,5 mise initiale) est comparée aux EV rester/tirer/doubler sur les mains non appariées. Pour les paires, l'EV de split est comparée en mode avancé dans le périmètre ENHC S17, As compris ; l'EV initiale et le conseil de re-split en cours de manche tiennent compte des re-splits d'As selon les réglages indépendants. L'abandon n'est pas proposé sur les paires. Ce tableau doit être interprété avec prudence : les procédures de distribution (notamment hole card ou European no-hole-card), les règles de double et les variantes locales peuvent modifier les décisions. Une source publique spécialisée confirme notamment que 11 contre As et A-8 contre 6 changent selon S17/H17. Le mode avancé, désactivé par défaut et mémorisé sur l'appareil, évalue par espérance mathématique les choix rester/tirer/doubler à partir de la composition exacte du sabot restant, sans approximation par le seul compte Hi-Lo. Il fonctionne pour le profil France ENHC et les profils US à carte fermée. Dans ces derniers, la carte cachée reste une variable inconnue pour le joueur et le calcul est conditionné à un peek sans blackjack lorsque la carte visible est un As ou une carte de valeur 10. L'EV de l'assurance en hole-card/peek reste séparée de l'EV de la main principale. En ENHC, la probabilité exacte et l'EV d'assurance sont affichées lorsqu'une politique finie-sabot exacte est disponible ; elles sont conditionnelles à la politique optimale de la main principale et n'influencent pas son choix. Pour les paires, le mode avancé compare l'EV conjointe de séparation aux actions sans split en ENHC S17, y compris les As, les restrictions de tirage et les re-splits configurés. Les profils hole-card/H17 disposent désormais de l'EV exacte de la séparation initiale avec peek et carte cachée latente ; les profils hole-card/peek S17/H17 disposent aussi du conseil exact en cours de manche ; les calculs dépassant le plafond conservent le tableau de référence sans EV partielle. Les décisions avancées utilisent le sabot simulé et les règles S17/H17 du profil ; elles ne constituent ni une garantie de gain ni une certification de casino. Le compte Hi-Lo reste également disponible comme outil pédagogique.

## Qualité et déploiement

Chaque mise à jour passe par une vérification automatique de la syntaxe JavaScript, des règles et décisions du moteur, de l'intégrité HTML/PWA, puis le déploiement GitHub Pages.

Les tests automatisés couvrent les totaux avec As, les mains souples, les valeurs Hi-Lo, les décisions de stratégie usuelles, les résultats et la composition du sabot. Une seconde implémentation exhaustive sur cartes physiques compare les EV simples et les splits sur plusieurs sabots finis ; ce contrôle croisé interne ne constitue pas un audit indépendant. Ces tests ne remplacent pas une certification réglementaire ou un audit indépendant de casino.

## Avertissement et périmètre commercial

Blackjack Trainer est un outil d'apprentissage et de simulation avec crédits fictifs. Il ne permet pas de miser de l'argent réel, n'est affilié à aucun casino et ne garantit aucun résultat. Les règles et restrictions d'âge dépendent du pays et de l'établissement : chaque utilisateur doit vérifier les exigences applicables avant toute activité de jeu. Le contenu ne constitue ni un conseil financier, ni un conseil juridique, ni une incitation à jouer.

Le projet ne revendique aucune certification réglementaire, validation par un casino ou audit mathématique indépendant. Avant une commercialisation, il reste nécessaire de faire relire les traductions, valider chaque profil de règles et stratégie par un spécialiste indépendant, vérifier les obligations légales locales et formaliser les conditions d'utilisation et la politique de confidentialité adaptées à l'entité éditrice.

## Licence

Projet pédagogique gratuit. Aucun argent réel ni aucune connexion à un opérateur de jeu.


## Profils de règles disponibles

Le sélecteur ne représente pas des règles nationales exhaustives. Il propose trois configurations de référence :
- **France-inspired — ENHC S17** : modèle sans carte fermée, S17, DOA, DAS, sans abandon par défaut (abandon facultatif si la carte visible du croupier n'est pas un As, selon le règlement intérieur) ; séparation par valeur, une carte par As et sans re-séparation des As par défaut.
- **US-style — S17 hole card** : carte fermée avec peek, S17, DOA, DAS, sans abandon par défaut (abandon tardif activable) ; séparation par rang, une carte par As et sans re-séparation des As par défaut.
- **US-style — H17 hole card** : mêmes paramètres que la configuration US-style S17, mais le croupier tire sur 17 souple.

Le nombre de jeux (1, 2, 4, 6 ou 8), le paiement du blackjack (3:2 ou 6:5), les conditions du double (deux premières cartes, totaux durs 9–11 ou 10–11), le DAS (oui/non), le maximum de mains après partage (2, 3 ou 4) et le traitement des As séparés (une carte par As par défaut ou mains jouables), ainsi que la re-séparation des As (désactivée par défaut, activable), sont des paramètres indépendants du profil et sont mémorisés localement. Les configurations de règles et le nombre de jeux sont appliqués à la simulation ; les tableaux de stratégie classiques restent des références six jeux et ne sont pas recalculés pour toutes les combinaisons. Le mode EV par composition tient compte du sabot réel pour les mains non appariées en ENHC et en hole-card. Pour les profils US, la carte fermée reste une variable latente et le calcul est conditionné au peek sans blackjack. L'EV des séparations initiales est calculée en ENHC S17 et pour les profils hole-card S17/H17, As compris, avec mise à jour bayésienne de la carte fermée après chaque tirage. Les décisions de re-split en cours de manche hole-card utilisent désormais l'état complet de la table et le posterior de la carte fermée (Phase D2). Un éditeur libre de profils et les autres variantes ne sont pas encore proposés.

## Préparation commerciale — état non prêt à commercialiser

Le projet n'est pas encore prêt à être vendu. Il reste notamment à réaliser :
- validation indépendante des tableaux de stratégie pour chaque profil, y compris les restrictions exactes de partage des As ;
- validation mathématique indépendante du moteur et des probabilités, puis EV des splits ;
- tests de bout en bout et contrôle visuel sur appareils et navigateurs réels ;
- relecture native des traductions et harmonisation terminologique ;
- définition de l'éditeur (personne ou société), coordonnées, mentions légales et contact ;
- validation juridique de la politique de confidentialité, des conditions d'utilisation et des informations précontractuelles selon le modèle de vente ;
- étude des obligations françaises et européennes applicables aux contenus/services numériques, au droit de la consommation et à la protection des données ;
- vérification des règles locales et de la qualification réglementaire du produit dans chaque marché ciblé ;
- politique de support, gestion des incidents, mises à jour et continuité du service.

Les profils actuels sont des configurations pédagogiques précises, pas un catalogue exhaustif des casinos ou juridictions. Toute règle non représentée doit être explicitement signalée.

La présente liste est une préparation interne et ne constitue pas un avis juridique.


Documents de préparation interne : [audit du moteur](docs/ENGINE_AUDIT.md), [références stratégiques](docs/STRATEGY_REFERENCES.md), [brouillon de confidentialité](docs/PRIVACY_POLICY_DRAFT.md), [brouillon des conditions d'utilisation](docs/TERMS_DRAFT.md) et [préparation commerciale](docs/COMMERCIAL_READINESS.md). Ces documents ne sont pas publiables sans validation juridique.


Le mode EV avancé affiche les EV nettes par mise initiale pour rester, tirer et doubler lorsque le calcul fini-sabot est disponible (profil France ENHC S17 et profils US hole-card S17/H17). Pour les profils US, la carte fermée est traitée comme une variable latente et le calcul est conditionné à un peek sans blackjack. L'EV de l'assurance est affichée séparément en hole-card/peek et, en ENHC, lorsqu'une politique exacte de la main principale est calculable ; la probabilité et l'EV affichées sont conditionnelles à cette politique. Pour les paires, l'EV conjointe de séparation initiale et les décisions de re-séparation en cours de manche sont prises en charge en ENHC S17 et en hole-card/peek S17/H17, As compris selon les réglages modélisés. Le calcul peut toutefois atteindre le plafond de 250 000 états ou sortir du périmètre exact ; dans ce cas, le tableau de référence est conservé et aucune EV partielle n'est affichée. Le blackjack naturel est traité séparément : paiement 3:2 hors égalité avec un naturel du croupier, auquel cas la main pousse.

La variante France est un profil pédagogique précis inspiré du cadre réglementaire français ; elle ne prétend pas représenter toutes les tables françaises. Le règlement intérieur de chaque établissement peut modifier les possibilités de séparation, d'abandon ou de double.


## Interface et accessibilité

L'interface utilise une direction visuelle sombre, inspirée d'une table de blackjack contemporaine : feutre vert profond, accents laiton, cartes à fort contraste et surfaces de contenu différenciées. La mise en page s'adapte aux écrans mobiles, tablettes et ordinateurs. Les contrôles clavier disposent d'un indicateur de focus visible, un lien d'évitement mène au contenu principal et les animations respectent la préférence système de réduction des mouvements.

Le rafraîchissement visuel ne modifie pas les règles du moteur, les montants fictifs, la progression ni les données locales. Les contrôles de non-régression de l'interface vérifient la présence des repères d'accessibilité et des règles CSS correspondantes. Un contrôle visuel manuel sur un parc d'appareils réels reste à effectuer ; aucune validation visuelle multi-navigateurs n'est revendiquée.
