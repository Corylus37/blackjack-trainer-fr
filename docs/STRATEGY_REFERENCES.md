# Références de stratégie et périmètre des profils

Ce document identifie les références utilisées pour établir les premiers profils. Les tableaux sont des références pédagogiques à valider indépendamment ; ils ne constituent pas une certification.

## France — ENHC, six jeux, S17, DOA, DAS

- Le cadre réglementaire français décrit six jeux, cinq cartes brûlées, un talon d'au moins un jeu, la distribution d'une seule carte au croupier avant les décisions du joueur, le maintien à 17 ou plus, le paiement du blackjack à 3:2, la séparation des cartes de même valeur, une seule séparation de paire d'As avec une carte par As, et le double sur les deux premières cartes. Le règlement intérieur peut prévoir des restrictions supplémentaires.
- Source réglementaire : arrêté du 14 mai 2007 relatif à la réglementation des jeux dans les casinos, article 55-4 : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000044167422
- Référence stratégique ENHC utilisée comme point de départ : UK-21, tableau six jeux, S17, double sur deux cartes (DOA), double après séparation (DAS), avec re-séparation des As : https://www.uk-21.org/BJ-ENHC-BS-TABLE.shtml
- **Différence à valider** : le tableau UK-21 indique la re-séparation des As, tandis que le profil France de l'application la désactive par défaut, conformément au cadre retenu. Un paramètre indépendant permet de l'activer ; les conséquences stratégiques de chaque réglage doivent être vérifiées indépendamment avant de présenter le tableau comme optimal pour cette configuration.

## États-Unis — six jeux, hole card, peek, S17

- Référence de base : Wizard of Odds, stratégie 4 à 8 jeux, tableaux S17/H17 : https://wizardofodds.com/games/blackjack/strategy/4-decks/
- Le profil applicatif retient six jeux, carte fermée et peek, S17, DOA, DAS, sans abandon et sans re-séparation des As par défaut (option activable indépendamment). Les décisions de surrender du tableau source restent écartées des matrices de référence, car celles-ci décrivent le profil sans abandon par défaut. L'application propose un abandon facultatif sur les profils ENHC et à carte fermée : en ENHC uniquement si la carte visible du croupier n'est pas un As ; avec carte fermée après un peek sans blackjack. En mode avancé, son EV de règlement exacte (−0,5 mise initiale) est comparée aux autres actions pour les mains non appariées ; elle n'est pas proposée sur les paires. L'EV de split et de re-split est calculée en ENHC S17 pour les paires non As et les As ; la carte unique, le verrouillage et la limite de re-séparation sont appliqués à l'EV initiale comme au conseil en cours de manche (Phases A à C). Les profils hole-card/peek S17 et H17 disposent également de l'EV exacte de la séparation initiale et des décisions en cours de manche grâce à la carte fermée latente et à la mise à jour de sa distribution postérieure après chaque tirage (Phases D1/D2). Le plafond de 250 000 états et les règles prises en charge s'appliquent ; les dépassements ne produisent aucune EV partielle.

## États-Unis — six jeux, hole card, peek, H17

- Même référence générale que ci-dessus. Les différences stratégiques H17 appliquées sont notamment : hard 11 contre As doublé, A,7 contre 2 doublé et A,8 contre 6 doublé, en plus du tirage du croupier sur 17 souple.
- Source complémentaire sur les probabilités du croupier après peek : Wizard of Odds, dealer odds under U.S. rules : https://wizardofodds.com/games/blackjack/dealer-odds-blackjack-us-rules/

## Contrôle automatisé des tableaux de stratégie

Une matrice de non-régression compare les décisions du moteur aux tableaux publiés pour les configurations couvertes : ENHC S17 DOA/DAS sans abandon, puis hole-card S17 et H17 DOA/DAS sans abandon. Pour le profil ENHC, la référence secondaire est la section UK-style ENHC de https://blackjackstrategy.it.com/european-blackjack-strategy/ ; elle distingue bien les règles DOA des tableaux européens à double limité. Pour les profils américains, la référence principale est le tableau 4–8 jeux de Wizard of Odds : https://wizardofodds.com/games/blackjack/strategy/4-decks/ . Les cases de surrender des matrices de référence restent exclues des comparaisons de base ; le mode avancé compare séparément l'EV exacte de l'abandon tardif sur les mains non appariées, sans prétendre résoudre les branches de split.

Ces comparaisons automatisées réduisent les régressions mais ne constituent pas une preuve indépendante de l'optimalité mathématique de chaque stratégie, ni une validation spécifique à chaque composition de sabot. Les profils et hypothèses exacts doivent toujours être comparés avant d'utiliser un tableau.

## Calcul d'espérance

Pour le profil France ENHC S17, le moteur calcule les EV de rester, tirer et doubler en énumérant les tirages possibles sans remplacement à partir de la composition restante du sabot. Pour les profils US S17/H17, il traite la carte fermée comme une variable latente, actualise sa distribution après les tirages du joueur et conditionne le peek à l'absence de blackjack du croupier. Les valeurs sont exprimées en unités de mise initiale et respectent le S17/H17 du profil. Un contrôle indépendant sur 13 rangs physiques vérifie les calculs US sur des sabots réduits.

L'EV de l'assurance est calculée séparément à partir des cartes invisibles, carte fermée incluse pour les profils US. En ENHC, la probabilité de blackjack du croupier est propagée sur la politique optimale de la main principale, y compris les chemins exacts de split/re-split pris en charge ; l'EV nette par mise initiale est `(3 × p − 1) / 2`. Cette valeur reste conditionnelle à la politique de la main principale : l'assurance ne modifie pas les décisions de jeu et ne représente pas une optimisation conjointe différente.

Limites :
- EV du split et des re-splits calculée en ENHC S17, As compris ; le conseil en cours de manche utilise l'état complet de la table et respecte les options de traitement des As (Phases A à C) ;
- EV de séparation initiale et décisions de jeu/re-split en cours de manche calculées pour les profils hole-card/peek S17 et H17 (Phases D1/D2), avec distinction des treize rangs pour la séparation par rang exact ;
- pour les sabots dépassant le plafond de 250 000 états ou toute configuration non prise en charge, le tableau de référence est conservé sans EV partielle.
- aucun profil H17 sans carte fermée n'est actuellement fourni ;
- aucun résultat n'a été validé par un audit externe indépendant.

## Paramètre indépendant : nombre de jeux

Le sabot de simulation accepte 1, 2, 4, 6 ou 8 jeux ; le paiement du blackjack (3:2 ou 6:5), les conditions du double (deux premières cartes, totaux durs 9–11 ou 10–11), le DAS (oui/non), le maximum de mains après partage (2, 3 ou 4) le traitement des As séparés (une carte par As par défaut ou mains jouables), et la re-séparation des As (désactivée par défaut, activable) peuvent aussi être choisis indépendamment. Ces paramètres sont indépendants du nom ou du pays associé à une configuration. Le tableau de stratégie de base reste une référence six jeux : modifier ces règles ne transforme pas automatiquement le tableau en stratégie optimale. L'EV de la séparation initiale et le conseil de re-split en cours de manche incluent les re-splits non As et As en ENHC S17 (Phases A à C) ; les EV de séparation initiale hole-card/peek S17 et H17 sont modélisées en Phase D1 ; le solveur de table en cours de manche hole-card est intégré en Phase D2. Le mode permettant de jouer les As séparés au-delà d'une carte est une règle de table configurable, mais ses décisions ne sont pas couvertes par une stratégie optimale validée.

## Autres profils à étudier

Wizard of Odds décrit aussi un profil européen à six jeux, S17, ENHC, double limité aux totaux durs 9 à 11 et DAS, désormais représentable par le paramètre de double limité (la matrice de stratégie reste à valider pour cette configuration) : https://wizardofodds.com/games/blackjack/strategy/european/
Ce profil n'est pas encore proposé dans l'application. Il ne faut pas le confondre avec le profil France DOA.
