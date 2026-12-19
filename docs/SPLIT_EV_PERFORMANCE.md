# Diagnostic de performance du solveur de séparation

**Date : 19 décembre 2026**  
**Périmètre :** instrumentation temporaire exécutée par GitHub Actions sur le commit de référence `ed550bbc10284f01a0526927ca2a400bce51b310`. Les compteurs ont été retirés après mesure ; ils ne font pas partie du moteur livré.

## Résultat mesuré

Le plafond commun est de 250 000 états. Le premier état au-delà du plafond déclenche le fallback explicite ; aucune EV partielle n'est exposée.

| Cas de test six jeux | États joueur manqués | États croupier manqués | Total au déclenchement |
|---|---:|---:|---:|
| ENHC S17, séparation initiale | 138 | 249 863 | 250 001 |
| Hole-card, séparation initiale | 140 | 249 861 | 250 001 |

Les deux solveurs passent donc presque tout leur budget dans la distribution du croupier, pas dans la recherche des décisions du joueur. Sur les cas testés, augmenter la réduction des états joueur ne traiterait pas le goulot d'étranglement.

Les tests complets de la CI ont réussi avec l'instrumentation : syntaxe, règles, matrices de stratégie, références EV physiques indépendantes, intégration de jeu, intégrité du site et contrôles d'accessibilité. Le contrôle de publication Pages a été ignoré, car la PR était expérimentale et ne visait pas `main`.

## Conséquence pour la suite

La prochaine optimisation doit porter sur le calcul exact de la distribution du croupier, tout en conservant :

- le tirage sans remise et la composition exacte du sabot ;
- la distinction blackjack naturel / total 21 ordinaire / bust ;
- S17 et H17 ;
- le traitement correct des As souples ;
- le partage du même sabot entre les mains du joueur ;
- une sortie explicitement indisponible en cas de dépassement, jamais une EV tronquée.

Le cache actuel est déjà indexé par la composition du sabot regroupée par valeur blackjack, le total du croupier, son statut souple et la classe de nombre de cartes nécessaire à la détection du naturel. Les dix valeurs blackjack sont donc déjà les catégories de base ; les fusionner davantage sans démonstration mathématique serait incorrect.

## Pistes d'étude, non encore implémentées

1. **Mesure par profondeur** : compter les états de croupier par nombre de cartes tirées et par total brut, afin d'identifier les couches dominantes.
2. **Distribution compacte** : mesurer le coût mémoire et CPU du vecteur complet des issues (naturel, bust, totaux) par rapport à une représentation compacte, sans changer les probabilités.
3. **Réutilisation inter-états joueur** : vérifier si plusieurs états terminaux conduisent à la même composition résiduelle du sabot et au même état initial du croupier ; le cache existant devrait déjà capturer ces équivalences, à confirmer par les mesures.
4. **Formulation combinatoire** : étudier une somme exacte sur les multisets de cartes et les ordres d'arrêt du croupier. Toute formule doit traiter les préfixes qui arrêtent le croupier, en particulier les As et H17. Une simple loi hypergéométrique sur la somme finale n'est pas suffisante, car elle ignore le moment où le croupier aurait dû s'arrêter.

Aucune de ces pistes ne doit être fusionnée avant comparaison à l'énumération indépendante sur cartes physiques et vérification de l'invariance aux permutations du sabot.

## Décision

Ne pas augmenter le plafond arbitrairement et ne pas remplacer le résultat exact par une approximation. Le comportement actuel — tableau de stratégie de référence et absence d'EV complète au-delà du plafond — reste la solution de repli correcte tant qu'une optimisation exacte n'a pas passé les tests.
