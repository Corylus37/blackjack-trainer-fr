# Conception du solveur d'espérance des séparations

**Statut au 19 décembre 2026 : Phase A intégrée ; Phase B1 (prise en compte des re-splits non As futurs dans l'EV d'une séparation initiale ENHC S17) implémentée et en validation CI. La Phase B2 (conseil de re-split en cours de manche à partir de l'état complet de la table) reste à développer. Aucun EV de split universel ou certifié n'est revendiqué.**

## Objectif

Remplacer progressivement le conseil de séparation issu uniquement du tableau de stratégie par une comparaison d'espérance qui respecte la composition finie du sabot et toutes les règles actives. Le solveur ne doit jamais afficher une valeur partielle comme une EV complète.

## Contrat mathématique

- Convention : EV nette en unités de la mise initiale ; chaque main issue d'une séparation porte sa mise propre.
- Les cartes connues (mains du joueur, carte visible du croupier et carte fermée éventuelle) sont exclues du sabot restant exactement une fois.
- Les tirages du joueur, y compris les tirages de toutes les mains séparées, sont sans remise et partagent le même sabot.
- Le croupier ne joue qu'une fois, après la résolution de toutes les mains du joueur ; son résultat est commun à toutes les mains.
- Le paiement d'un blackjack naturel ne s'applique jamais à une main issue d'une séparation.
- Les décisions doivent respecter le double, DAS, maximum de mains, re-séparation, traitement des As, carte unique après split d'As, peek/ENHC et paiement configurés.
- Le surrender tardif n'est disponible que sur la main initiale admissible ; il ne s'applique pas aux mains séparées.
- Une action interdite n'entre jamais dans le maximum d'EV.

## Architecture proposée

1. **État de table immuable** : composition du sabot, profil, carte visible, carte fermée latente si applicable, mises et mains ordonnées. Les transitions produisent de nouveaux états afin d'éviter les mutations partagées entre branches.
2. **Solveur de tour joueur** : explore les actions légales sur la main active. Hit et double tirent sans remise ; stand termine la main ; split remplace une main par deux mains et distribue les cartes dans l'ordre exact de la table. Le solveur continue ensuite sur les mains suivantes.
3. **Distribution des résultats joueur** : conserve les états terminaux nécessaires au règlement commun contre le croupier. Ne pas additionner des EV de mains calculées indépendamment : cela ignorerait la dépendance créée par le sabot partagé.
4. **Solveur croupier** : applique S17/H17, peek et carte fermée/ENHC ; calcule le résultat du croupier une seule fois par état terminal puis règle simultanément toutes les mains.
5. **Optimisation** : compare les actions légales à chaque décision, avec mémoïsation sur une clé canonique complète. Les arrondis ne servent qu'à l'affichage, jamais à la sélection.
6. **Limites de calcul** : plafonds explicites de profondeur/états et résultat « indisponible » si le calcul exact ne peut être achevé. Aucun fallback silencieux vers un chiffre approximatif.

## Ordre de livraison

- **Phase A — intégrée** : ENHC S17, paires non As, deux mains maximum, sans re-séparation. Le solveur optimise rester/tirer/doubler sur les deux mains en partageant le même sabot et règle les deux mains contre un seul résultat du croupier. Le DAS et les restrictions de double configurées sont pris en compte. Une référence exhaustive séparée sur cartes physiques compare plusieurs sabots réduits. Un plafond de 250 000 états évite un blocage prolongé ; au-delà, l'interface conserve le tableau et n'affiche aucune EV partielle. Le test du sabot complet de six jeux atteint ce plafond : l'EV n'est donc pas toujours disponible en début de sabot.
- **Phase B1 — implémentée, validation en cours** : lors du calcul de l'EV d'une séparation initiale, le solveur explore aussi les re-splits non As qui peuvent survenir ensuite, dans la limite configurée de deux, trois ou quatre mains. Chaque transition remplace la main active par deux mains ordonnées, distribue leurs cartes depuis le même sabot sans remise, conserve les mises et poursuit l'optimisation conjointe jusqu'au règlement unique du croupier. Une référence physique indépendante couvre un scénario de re-split effectif. Cette phase ne fournit pas encore de conseil de re-split en cours de manche : l'API actuelle ne reçoit pas les autres mains déjà jouées ni l'index de la main active ; dans ce cas, le tableau de référence est conservé sans EV isolée.
- **Phase B2 — prochaine étape** : exposer un solveur de table recevant toutes les mains du tour, leurs cartes/mises/états (`done`, `fromSplit`, `splitAce`), l'ordre de jeu, la main active, la carte visible du croupier et le sabot restant. Il devra recalculer une décision de re-split en tenant compte des autres mains et du règlement commun du croupier. Les As restent exclus ; `resplitAces` ne doit pas être interprété comme pris en charge par le solveur.
- **Phase C** : As séparés, carte unique, re-split d'As et traitement du 21 après split.
- **Phase D** : modèles hole-card/peek S17 puis H17, avec la carte fermée latente et mise à jour bayésienne après chaque tirage du joueur.
- **Phase E** : interactions avec l'assurance ; elle reste une décision distincte tant qu'une optimisation conjointe n'est pas implémentée.

Chaque phase doit ajouter des tests de moteur, d'intégration et de référence indépendante avant d'être activée dans l'interface.

## Tests indispensables

- Split contre dealer bust déterministe ; split perdant déterministe ; égalité et dealer natural.
- Deux mains partageant le même sabot : comparer à une énumération physique brute, pas à la somme de deux EV indépendantes.
- Double autorisé/interdit après split (DAS).
- Split par valeur ENHC versus même rang hole-card.
- Limite de mains et re-split activé/désactivé.
- As séparés : une carte, mains jouables, re-split d'As et 21 après split payé à égalité.
- Hole-card : peek réussi, exclusion des cartes naturelles du croupier et carte fermée conservée dans la composition invisible.
- Paiements 3:2 et 6:5 pour les seuls naturels non issus d'un split.
- Comparaison de chaque EV et de l'action optimale à une implémentation de référence indépendante, sur cartes physiques non regroupées.

## Règle de publication

Pour les configurations Phase A dont le calcul termine sous le plafond, l'interface peut afficher l'EV exacte de séparation dans le périmètre annoncé. Pour les décisions de re-split en cours de manche, les As, les profils hole-card/H17, les autres configurations et tout dépassement du plafond, elle doit conserver le tableau de référence et ne jamais afficher d'EV partielle. Ne jamais annoncer une stratégie optimale pour une combinaison de règles non validée.
