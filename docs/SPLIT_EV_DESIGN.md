# Conception du solveur d'espérance des séparations

**Statut : spécification technique, aucun EV de split complet n'est encore revendiqué.**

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

- Phase A : solveur ENHC S17 sans re-split, puis tests déterministes sur sabots minuscules.
- Phase B : doubles après split et comparaison indépendante par énumération physique des cartes.
- Phase C : re-splits, limite de mains et règle de séparation par valeur/rang.
- Phase D : As séparés, carte unique, re-split d'As et cas de 21 après split.
- Phase E : modèles hole-card/peek S17 puis H17, avec la carte fermée latente et mise à jour bayésienne après chaque tirage du joueur.
- Phase F : intégration de l'assurance et tests de cohérence des interactions ; l'assurance reste une décision distincte tant qu'une optimisation conjointe n'est pas implémentée.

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

Tant qu'une phase n'est pas testée et intégrée, l'interface doit conserver le libellé explicite indiquant que les splits utilisent le tableau de référence et que leur EV complète n'est pas calculée. Ne jamais annoncer une stratégie optimale pour une combinaison de règles non validée.
