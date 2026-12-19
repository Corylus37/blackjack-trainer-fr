# Audit technique du moteur — première revue

**État : première revue technique documentée, pas un audit indépendant ni une certification.** Les tests automatisés valident les cas couverts, mais un spécialiste externe doit encore vérifier les stratégies et les calculs.

## 1. Modèles de règles actuellement proposés

| Profil | Cartes du croupier | 17 souple | Double | DAS | Abandon | Séparation |
|---|---|---|---|---|---|---|
| France-inspired — ENHC S17 | Pas de carte fermée ; seconde carte après les décisions | Reste | Deux cartes | Oui | Non | Même valeur ; pas de re-séparation des As |
| US-style — S17 hole card | Carte fermée et peek | Reste | Deux cartes | Oui | Non | Même rang ; pas de re-séparation des As |
| US-style — H17 hole card | Carte fermée et peek | Tire | Deux cartes | Oui | Non | Même rang ; pas de re-séparation des As |

Le nombre de jeux est un paramètre indépendant (1, 2, 4, 6 ou 8), appliqué à la création du sabot. Le moteur rejette aussi directement toute valeur non prise en charge (notamment 3, 5 et 7), même si son API est appelée hors interface. Les configurations de règles restent des exemples pédagogiques précis, pas des descriptions universelles de tous les casinos d'un pays. Les As séparés ne reçoivent qu'une carte et ne peuvent pas être re-séparés dans les profils actuels.

Le profil France est inspiré du cadre français, mais les règlements intérieurs peuvent varier. Les profils US sont des configurations génériques : les règles réelles de chaque établissement doivent être vérifiées.

## 2. Distribution, peek et comptage

- Le profil France suit le modèle ENHC : le croupier n'a qu'une carte visible pendant les décisions du joueur ; sa seconde carte est tirée ensuite. Un blackjack du croupier peut donc faire perdre les mises supplémentaires.
- Les profils US distribuent une carte fermée au croupier. Avec un As ou une carte de valeur 10 visible, le moteur vérifie le blackjack avant les décisions ; l'assurance est résolue lors du choix d'assurance ou du refus.
- La carte fermée n'entre pas dans le compte Hi-Lo avant d'être révélée. Elle est comptée une seule fois à sa révélation.
- La carte fermée reste incluse dans l'estimation des cartes invisibles, même après atteinte de la carte de coupe ; elle n'entre dans le compte courant qu'à sa révélation.
- Les profils sont conservés localement. Un changement de profil est bloqué pendant une manche et démarre un nouveau sabot après la manche.

## 3. Stratégie de base

- Les recommandations tiennent compte du profil choisi : ENHC, S17/H17, peek, et conditions de séparation.
- Les différences H17 actuellement intégrées comprennent le double de 11 dur contre As, de A,7 contre 2 et de A,8 contre 6, ainsi que le tirage du croupier sur 17 souple.
- Le profil ENHC applique les décisions distinctives du tableau de référence, notamment tirer avec 8,8 contre 10/As, avec A,A contre As et avec 11 dur contre 10.
- Les stratégies restent des références pédagogiques. Le profil France utilise un tableau ENHC dont l'hypothèse de re-séparation des As diffère de la simulation. Cette différence est explicitement documentée et nécessite une validation mathématique indépendante.

## 4. Calcul d'espérance

Pour le profil France ENHC S17, le mode avancé énumère les cartes restantes sans remplacement et calcule les EV nettes de :
- rester ;
- tirer ;
- doubler.

Les valeurs sont exprimées en unités de mise initiale. Pour les profils US S17/H17, la carte fermée est traitée comme une variable latente : le solveur conserve sa distribution parmi les cartes invisibles, actualise cette distribution après chaque tirage du joueur et conditionne les profils avec peek à l'absence de blackjack du croupier. Le calcul du croupier respecte le 17 souple S17/H17. Un test de référence indépendant par rangs physiques contrôle ces EV sur des sabots réduits. Un test déterministe couvre un sabot réduit où :
- rester donne +1, car le croupier tire deux cartes de valeur 10 sur 6 et dépasse 21 ;
- tirer donne −1, car le joueur dépasse 21 ;
- doubler donne −2, car la mise est doublée avant le bust.

Les valeurs sont maintenant affichées dans l'interface quand le calcul est disponible. Le traitement du blackjack naturel du joueur distingue désormais le paiement 3:2 lorsque le croupier n'a pas de naturel et l'égalité lorsque le croupier obtient également un blackjack naturel. Le calcul reçoit aussi l'état de partage de la main : un 21 en deux cartes obtenu après séparation n'est jamais traité comme un blackjack naturel et ne reçoit pas le bonus 3:2. Le test unitaire du moteur vérifie l'EV de +1 unité pour ce cas ; le test d'intégration vérifie qu'une main séparée atteignant 21 s'arrête automatiquement, que le tour passe à l'autre main et que le règlement reste à 1:1. L'article 55-4 français précise explicitement qu'un 21 obtenu après partage d'une paire d'As ou de cartes valant 10 n'est pas un blackjack naturel et est payé à égalité. Dans ce cas, seules l'action et l'EV du naturel sont affichées : tirer et doubler ne sont pas des décisions disponibles.

Une seconde implémentation de référence énumère les cartes physiques restantes sans regrouper les cartes valant 10. La CI compare ses EV de rester, tirer et doubler ainsi que l'action optimale aux résultats du moteur sur plusieurs mains dures, souples, à plusieurs cartes, naturelles et sur un 21 après partage. C'est un contrôle croisé interne au dépôt, pas une validation externe indépendante.

## 5. Limites mathématiques identifiées

1. **EV des splits absente** : la décision de séparation vient du tableau stratégique ; les branches complètes des mains séparées ne sont pas comparées mathématiquement.
2. **EV avec carte fermée** : le mode avancé calcule désormais les EV de rester, tirer et doubler pour les profils US lorsque la carte fermée est fournie comme carte invisible. Le calcul intègre la carte cachée comme variable latente, met à jour sa distribution conditionnelle après chaque carte tirée par le joueur et exclut les cartes donnant un blackjack au croupier après un peek réussi. Il respecte S17/H17. Les paires restent renvoyées vers le tableau stratégique ; l'EV des splits n'est pas calculée.
3. **Assurance** : le mode avancé calcule désormais sa probabilité exacte et son EV pour la composition finie des cartes invisibles. Le calcul inclut explicitement la carte fermée encore cachée dans les profils US et utilise la carte suivante du sabot en ENHC. L'EV est affichée en unités de mise initiale (l'assurance représentant la moitié de cette mise). Cela évalue uniquement le pari d'assurance ; cela ne calcule pas l'EV complète de la main ni une stratégie optimale globale avec assurance.
4. **Pas d'abandon** : les profils actuels ne proposent pas l'abandon ; les décisions associées ne sont donc pas calculées.
5. **Pas d'indices de comptage** : le Hi-Lo et le compte réel sont pédagogiques ; aucun système complet d'indices de variation de stratégie n'est revendiqué.
6. **Variantes non couvertes** : H17 sans carte fermée, règles européennes à double limité à 9–11, re-séparation des As, limites de doubles, abandon, paiements atypiques (dont 6:5) et combinaison libre des règles ne sont pas encore proposés. Le nombre de jeux est configurable, mais cela ne rend pas les tableaux de stratégie optimaux pour chaque nombre de jeux.
7. **Pas de validation externe** : les tests actuels sont écrits dans le dépôt et ne remplacent pas une implémentation indépendante ou une revue par un spécialiste.

## 6. Tests automatisés

La CI vérifie :
- syntaxe JavaScript des scripts ;
- tests du moteur et décisions de stratégie ;
- intégrité de l'interface ;
- simulation d'une manche avec séparation et double ;
- peek US, assurance et règlement d'un blackjack du croupier ;
- comportement H17 sur un 17 souple ;
- sélection et persistance du profil ;
- EV déterministe du sabot réduit ;
- comparaison des EV ENHC à une seconde implémentation exhaustive sur cartes physiques, sans regroupement des cartes de valeur 10 ;
- comparaison des EV US avec carte fermée et peek réussi à une référence indépendante sur 13 rangs physiques, en S17 et H17 ;
- blackjack naturel du joueur : égalité contre le naturel du croupier et paiement 3:2 lorsque le croupier ne fait pas naturel ;
- 21 en deux cartes après partage : gain normal à 1:1, sans prime de blackjack naturel ;
- affichage spécifique du blackjack naturel sans valeurs artificielles de tirage ou de double ;
- affichage des limites de l'EV des splits.
- arrêt automatique des mains séparées atteignant 21 et règlement à 1:1 ;
- dénominateur du compte réel incluant la carte fermée après atteinte de la carte de coupe ;
- rejet des sessions restaurées sans carte visible du croupier ou avec un état de carte de coupe incohérent ;
- scénarios de l'académie sans doublon physique et séquences Hi-Lo utilisant le nombre de jeux sélectionné.

Les tests ne prouvent pas à eux seuls que tous les tableaux de stratégie sont optimaux pour chaque règle. Il faut une validation indépendante avant toute revendication de précision certifiée.

## 7. Travaux techniques recommandés ensuite

1. Construire un solveur indépendant pour les EV des splits.
2. Ajouter un calcul exact des EV avec hole-card et peek, conditionné à l'absence de blackjack du croupier.
3. Recalculer les tableaux France avec la règle exacte de non-re-séparation des As.
4. Ajouter des profils européens à double limité et d'autres variantes uniquement après modélisation complète.
5. Comparer les résultats à un second moteur ou à des tables de référence indépendantes.
6. Compléter les tests probabilistes, tests de propriété et scénarios limites.

Référence réglementaire du traitement du 21 après partage : [arrêté du 14 mai 2007, article 55-4 (Légifrance)](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044167422). Références stratégiques détaillées : voir [STRATEGY_REFERENCES.md](STRATEGY_REFERENCES.md).