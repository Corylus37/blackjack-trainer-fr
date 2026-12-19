# Conception du solveur d'espérance des séparations

**Statut au 19 décembre 2026 : Phases A, B1, B2 et C intégrées en ENHC S17 ; Phases D1/D2 intégrées en hole-card/peek S17 et H17. Les références physiques indépendantes, l'intégration et la CI valident le périmètre testé. Aucun EV universel ou certifié n'est revendiqué.**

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
5. **Optimisation** : compare les actions légales à chaque décision, avec mémoïsation sur une clé canonique complète. Les arrondis ne servent qu'à l'affichage, jamais à la sélection. La clé canonise le préfixe des mains déjà terminées en multiensemble de total final et de mise (tous les busts sont équivalents) ; elle conserve l'ordre et tous les attributs des mains actives ou à jouer. Pour le hole-card, la clé conserve le vecteur commun des tirages joueurs et les catégories de carte fermée encore possibles ; à partir de la composition initiale, cela détermine les comptes de chaque scénario et les poids postérieurs, sans sérialiser les tableaux redondants ni leurs représentations flottantes. Pour les profils hole-card avec peek, le nombre de cartes du croupier est omis de la clé : le peek exclut les combinaisons de blackjack naturel. Les profils ENHC conservent ce nombre, car le naturel reste possible après les décisions du joueur. Les solveurs de composition à main unique réutilisent eux aussi une distribution des issues du croupier, partagée entre les totaux du joueur. Les solveurs de partage ENHC (décision initiale et table en cours) mémorisent la distribution des issues du croupier indépendamment des mains du joueur ; le règlement conjoint des mains est calculé ensuite à partir de cette distribution. Les issues possibles distinguent blackjack naturel, bust et total final. Les états de règlement du croupier canonisent les résultats terminaux. Les clés de mémoïsation réduisent également le nombre d'As à un indicateur de présence et représentent les mains par total final + statut souple/dur : le total brut compte déjà chaque As comme 1 et seul un As pouvant encore compter 11 modifie le statut. Le nombre de cartes est normalisé en trois classes (1, 2, 3 ou plus), car seules les deux cartes exactes autorisent double et re-séparation ; les mises, les possibilités de séparation et l'état de verrouillage restent conservés. L'ordre réel de jeu et les tirages partagés restent inchangés.
6. **Limites de calcul** : plafonds explicites de profondeur/états et résultat « indisponible » si le calcul exact ne peut être achevé. Aucun fallback silencieux vers un chiffre approximatif.

## Ordre de livraison

- **Phase A — intégrée** : ENHC S17, paires non As, deux mains maximum, sans re-séparation. Le solveur optimise rester/tirer/doubler sur les deux mains en partageant le même sabot et règle les deux mains contre un seul résultat du croupier. Le DAS et les restrictions de double configurées sont pris en compte. Une référence exhaustive séparée sur cartes physiques compare plusieurs sabots réduits. Un plafond de 250 000 états évite un blocage prolongé ; au-delà, l'interface conserve le tableau et n'affiche aucune EV partielle. Le test du sabot complet de six jeux atteint ce plafond : l'EV n'est donc pas toujours disponible en début de sabot.
- **Phase B1 — intégrée** : lors du calcul de l'EV d'une séparation initiale, le solveur explore aussi les re-splits non As qui peuvent survenir ensuite, dans la limite configurée de deux, trois ou quatre mains. Chaque transition remplace la main active par deux mains ordonnées, distribue leurs cartes depuis le même sabot sans remise, conserve les mises et poursuit l'optimisation conjointe jusqu'au règlement unique du croupier. Une référence physique indépendante couvre un scénario de re-split effectif. Le conseil de re-split en cours de manche est ajouté par la Phase B2 via l'état complet de la table.
- **Phase B2 — intégrée** : `recommendTableComposition` reçoit toutes les mains du tour (cartes, mises, état terminé/verrouillé, origine du split), l'index actif, la carte visible du croupier et le sabot restant. Il compare rester/tirer/doubler/re-séparer sur la main active, optimise les mains suivantes et règle toutes les mains contre un résultat unique du croupier. Les mises sont normalisées sur celle de la main active pour comparer les actions sans perdre l'exposition des autres mains.
- **Phase C — intégrée, ENHC S17** : les solveurs initial et table prennent en charge les paires d'As. Avec une carte unique, une main d'As est verrouillée après sa distribution ; si un As forme une nouvelle paire et que la re-séparation est autorisée et qu'une place reste disponible, le solveur impose la re-séparation. Sans la restriction d'une carte unique, la main redevient jouable et peut rester/tirer/doubler ; une re-séparation reste une action optionnelle lorsque configurée. Les 21 après split sont réglés comme des gains ordinaires à 1:1, jamais comme un blackjack naturel. La limite globale est contrôlée après chaque séparation. Une référence physique indépendante couvre les EV initiales et les re-splits forcés en cours de manche.
- **Phase D1 — intégrée** : EV de la séparation initiale en hole-card/peek S17 et H17. La carte fermée est conservée comme variable latente parmi les cartes invisibles ; un peek réussi exclut les cartes donnant un blackjack naturel, et chaque tirage du joueur met à jour la distribution postérieure avant les décisions suivantes. Les EV de toutes les mains séparées sont réglées contre le même résultat du croupier, avec son unique carte fermée.
- **Phase D2 — intégrée** : `recommendHoleCardTableComposition` reçoit toutes les mains en cours, les mises, les états terminés/verrouillés, la main active, la carte visible, la carte fermée latente et le sabot restant. Il compare rester/tirer/doubler/re-séparer pour la main active, met à jour le posterior après chaque tirage et règle toutes les mains contre un seul résultat du croupier. Les profils S17 et H17 sont couverts. Le solveur de séparation initiale conserve une catégorie distincte pour le rang exact qui peut reformer la paire (ou pour toute la valeur de paire dans un profil qui sépare par valeur) ; les autres rangs sont regroupés par valeur blackjack, car ils ne peuvent plus modifier une décision de re-séparation. Cela réduit le nombre de branches sans approximation. Dans la récursion finale du croupier, les catégories de même valeur sont également agrégées dans une branche pondérée par leur effectif cumulé. Le solveur de table en cours de manche conserve, lui, les 13 rangs pendant les décisions et la mise à jour du posterior, car son état peut contenir plusieurs paires de rangs différents.
- **Phase E — propagation ENHC intégrée** : l'assurance reste un pari latéral distinct. La probabilité exacte de blackjack du croupier est propagée en parallèle de l'EV principale sur les politiques de main simple et de split/re-split résolues exactement. La politique d'action est toujours choisie sur l'EV de la main principale seule ; l'assurance n'influence pas ce choix. L'interface expose la probabilité et l'EV nette par mise initiale uniquement si la récursion est complète ; les dépassements de plafond ne produisent aucun résultat partiel.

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

Pour les configurations modélisées dont le calcul termine sous le plafond, l'interface peut afficher l'EV exacte de séparation dans le périmètre annoncé : ENHC S17 (Phases A à C, As compris) et hole-card/peek S17/H17 (Phases D1/D2, avec treize rangs distincts pour les règles américaines par rang). Pour les autres configurations non modélisées et tout dépassement du plafond, elle doit conserver le tableau de référence et ne jamais afficher d'EV partielle. Ne jamais annoncer une stratégie optimale pour une combinaison de règles non validée.
