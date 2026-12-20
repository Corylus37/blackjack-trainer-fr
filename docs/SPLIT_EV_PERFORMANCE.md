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


## Expériences complémentaires — 20 décembre 2026

Deux variantes exactes de mise en cache des issues du croupier ont été évaluées sur le solveur hole-card/peek de séparation initiale. Elles ne sont pas intégrées à `main`.

### Cache de distribution indépendant des mains joueur

La première variante remplace la mémorisation d'une EV scalaire par une distribution complète des issues du croupier (naturel, bust et totaux), puis règle les mains joueur contre cette distribution. Les tests de syntaxe, règles, matrices, EV de référence, intégration et accessibilité passent.

Mesures sur le scénario hole-card six jeux :

- référence `main` : environ 559 ms, fallback explicite `split-cap` ;
- cache de distribution : environ 790 ms, même fallback ;
- cache de distribution avec suppression de la classe du nombre de cartes après peek réussi : environ 699 ms, même fallback.

La suppression de cette classe est mathématiquement sûre dans ce solveur : le peek réussi a déjà exclu toute carte fermée qui compléterait un blackjack naturel. Elle n'a toutefois pas suffi à rendre la variante plus rapide que la référence.

### Profil des réutilisations

Sur la variante avec cache de distribution et compteurs temporaires, le scénario hole-card six jeux a produit :

| Mesure | Valeur |
|---|---:|
| Appels à la distribution du croupier | 432 535 |
| Hits du cache | 182 674 |
| Misses du cache | 249 861 |
| Distributions stockées avant plafond | 249 857 |

Environ 42,2 % des appels réutilisent une distribution déjà calculée. Cependant, le nombre d'états uniques atteint toujours le plafond de 250 000 et le coût de stockage/parcours des vecteurs de probabilités annule le bénéfice. La variante instrumentée a pris environ 799 ms.

### Décision

Aucune des variantes n'est fusionnée. Le plafond, les EV et le fallback de `main` restent inchangés. La prochaine piste doit réduire le nombre d'états uniques ou le coût de leur représentation sans augmenter arbitrairement le plafond. Toute nouvelle formulation devra être confrontée à une référence indépendante sur cartes physiques avant intégration.


### Essai temporaire à un million d'états — 20 décembre 2026

Un essai CI a porté les quatre plafonds des solveurs de séparation initiaux et de table à 1 000 000 états, sans changer les règles, les probabilités ni le comportement de fallback. La validation a rejeté cette variante :

- séparation hole-card/peek six jeux : 2 737 ms, toujours `split-cap` ;
- séparation ENHC six jeux : 3 317 ms, toujours `split-cap`, au-delà du garde-fou de trois secondes ;
- les contrôles mathématiques exécutés avant le benchmark ont réussi, mais la suite CI a échoué sur ce garde-fou de performance.

Le plafond d'un million n'a donc pas rendu disponible une EV exacte supplémentaire sur les cas complets testés. Il augmente le temps de calcul et n'est pas fusionné. Le plafond de 250 000 états reste la référence. Les tests de performance continuent à garantir qu'un calcul plafonné reste borné et ne publie jamais d'EV partielle.


### Expérience de budget limité aux états non terminaux — 20 décembre 2026

Une variante a été testée sur les quatre solveurs de séparation. Les états où toutes les mains du joueur ont busté, où le croupier a busté, où il s'arrête ou où le sabot est épuisé sont traités directement avant le budget de récursion. Les règlements terminaux des solveurs hole-card sont mutualisés par résultat des mains et résultat du croupier ; les solveurs à distribution utilisent des vecteurs terminaux partagés. Le plafond numérique reste à 250 000 états et aucune EV partielle n'est exposée.

La CI complète passe, y compris les références physiques indépendantes, les matrices S17/H17, les tests de règles, l'intégration et l'accessibilité. Pourtant, les scénarios complets six jeux atteignent encore le plafond :

- split ENHC de référence : environ 705 ms, résultat `split-cap` ;
- split hole-card/peek : environ 1 062 ms, résultat `split-cap`.

Les durées varient selon le runner et ne sont pas des garanties. Le fait que le plafond soit encore atteint après exclusion des états terminaux indique que ceux-ci ne constituent pas le levier suffisant : le volume des états non terminaux reste lui-même supérieur au budget. La variante n'est pas fusionnée, car elle ne rend pas les EV complètes disponibles et n'établit pas de gain de performance par rapport à la référence.

**Décision :** conserver le moteur de `main` et le plafond de 250 000 états. Les prochaines optimisations doivent réduire les états non terminaux réellement distincts, pas simplement modifier leur comptabilisation.


### Optimisation ENHC exacte à budget différencié — 20 décembre 2026

Une nouvelle variante du solveur de séparation initial ENHC S17 a été testée et validée par la CI complète. Elle combine plusieurs optimisations exactes :

- clé de distribution compacte, sans tableau temporaire de comptages ;
- mutation/restauration en place des comptages pendant la récursion ;
- vecteur de sept issues (naturel, bust, 17 à 21) lorsque le nombre de cartes restantes garantit que le croupier ne peut pas épuiser le sabot avant de terminer ; les sabots plus courts conservent le vecteur complet ;
- résolution directe des tirages qui conduisent immédiatement au bust, au naturel ou à l'arrêt, sans créer d'état récursif terminal ;
- regroupement dans la clé des seules cartes qui provoqueraient immédiatement un bust sur une main dure ;
- stockage des distributions dans des blocs typés alloués à la demande, au lieu d'un objet typed-array par état.

Le seuil de six cartes pour le vecteur compact est exact et conservateur : dans le cas le plus défavorable (As visible et six As consécutifs), le croupier atteint 17 souple au plus tard à l'épuisement du sabot ; cette issue est représentée par le vecteur compact. Toute autre composition de six cartes atteint 17 ou dépasse 21 au moins aussi tôt. Le test physique dédié compare le seuil de six cartes et le cas de quatorze cartes à une énumération indépendante sur cartes physiques, avec tolérance de \\(10^{-10}\\).

**Budget et résultats mesurés sur le runner CI :**

| Configuration | Résultat | Durée |
|---|---|---:|
| Six jeux, ENHC, 8,8 contre 6, limite de quatre mains | split-cap, sans EV partielle | 670 ms |
| Même situation, limite de deux mains | split-composition, EV finie calculée par le DP exact | 2 822 ms |
| Six jeux, hole-card/peek, split initial | split-cap, solveur distinct inchangé | 922 ms |

Le plafond ENHC est donc différencié : 250 000 états lorsque la limite configurée est de quatre mains ou plus, et 1 000 000 lorsque la limite est inférieure à quatre. Ce choix garde le fallback quatre mains rapide tout en permettant le calcul exact du scénario deux mains dans le budget de réactivité testé. Les durées CI dépendent du runner et ne sont pas des garanties sur tous les appareils.

**Limite importante :** le cas complet à quatre mains du profil France reste plafonné et n'affiche aucune EV de split. Cette modification ne résout donc pas encore le cas maximal du profil français par défaut. Elle ne modifie ni les règles, ni les probabilités, ni les résultats de règlement ; aucune approximation n'est présentée comme exacte. Le solveur hole-card et le solveur de table en cours de manche ne sont pas remplacés par cette optimisation.


### État du moteur après les optimisations de décembre 2026

Les optimisations exactes fusionnées depuis le diagnostic initial comprennent désormais :

- un vecteur compact à sept issues utilisable dès six cartes restantes, avec vérification par énumération physique indépendante au seuil et sur sabot plus long ;
- le règlement des mains séparées sans copie ni tri préalable, l'ordre des mains n'affectant pas la somme des paiements ;
- des bornes supérieures mathématiques pour écarter des actions de tirage ou de double qui ne peuvent pas battre la meilleure action déjà connue ;
- une table de mémoïsation du croupier en tableaux typés, avec comparaison complète des clés après chaque correspondance de hash ;
- un hash Zobrist déterministe des dix catégories de valeurs blackjack, sans modification de l'égalité exacte des états.

La CI complète de la PR #199 a réussi : tests de règles, matrices de stratégie, EV contre énumération indépendante, intégrité du site et intégration de jeu. Les mesures sur le runner CI pour le commit testé sont :

| Cas six jeux | Résultat | Durée mesurée |
|---|---|---:|
| ENHC, split initial, limite quatre mains | `split-cap`, sans EV partielle | 397 ms |
| Hole-card/peek, split initial | `split-cap`, sans EV partielle | 523 ms |
| ENHC, solveur exact de séparation à deux mains | `split-composition` | 1 032 ms |

Ces temps sont des mesures de runner CI, pas des garanties sur les appareils. Le cas ENHC à quatre mains reste donc non résolu : le moteur retourne explicitement `split-cap` et n'affiche pas d'EV de split partielle. Les optimisations réduisent le temps d'attente et conservent le calcul exact pour les cas qui terminent, mais elles ne permettent pas encore de terminer le scénario maximal du profil français.

Les hausses expérimentales du plafond jusqu'à 2,5 millions d'états ont été rejetées : elles n'ont pas permis de terminer ce cas et ont seulement accru la latence. Le plafond de 250 000 états pour les profils à quatre mains ou plus est conservé ; le budget inférieur à quatre mains reste celui défini dans le moteur. Les variantes d'internement des issues terminales et de réordonnancement des actions ont également été rejetées après régression de performance.


## Mesures étendues du cas quatre mains — 20 décembre 2026

Le scénario de référence difficile est la séparation initiale de 8,8 contre 6, six jeux, avec un maximum de quatre mains, sur le sabot complet ENHC/S17. Des branches diagnostiques isolées ont temporairement augmenté le plafond et compté les états distincts. Aucune de ces hausses n'a été fusionnée.

| Plafond diagnostique | États atteints | États croupier | États joueur | Durée observée | Résultat |
|---:|---:|---:|---:|---:|---|
| 300 000 | 300 001 | 261 748 | 38 253 | 679 ms | plafond atteint |
| 1 000 000 | 1 000 001 (déduit du résultat plafonné) | non instrumenté | non instrumenté | 1 465 ms | plafond atteint |
| 2 000 000 | 2 000 001 | 1 762 392 | 237 609 | 2 317 ms | plafond atteint |
| 4 000 000 | 4 000 001 | 3 064 172 | 935 829 | 9 182 ms | plafond atteint |

Les mesures démontrent que le dépassement n'est pas marginal : même quatre millions d'états ne suffisent pas à terminer le calcul initial. Le budget de production de 250 000 états est donc conservé pour éviter un blocage prolongé de l'interface.

### Optimisations supplémentaires évaluées puis rejetées

Une variante a resserré la borne supérieure des actions hit/double en tenant compte des mains déjà bustées, terminées, encore doublables et des places de split restantes. Une autre a évalué le re-split avant hit/double. Les deux variantes ont passé les tests de référence indépendants, mais n'ont pas réduit suffisamment le graphe d'états ni amélioré le temps du scénario maximal ; elles ont été fermées sans fusion.

La variante avec borne resserrée a encore atteint 4 000 001 états en 11 514 ms (2 967 958 états croupier et 1 032 043 états joueur). La variante re-split-first a pris 625 ms pour atteindre le fallback de production, contre environ 397 ms sur la référence mesurée. Ces résultats ne justifient pas de modifier le moteur livré.

### Recherche d'un algorithme publié

Une publication pertinente a été identifiée : John A. Nairn, *Exact Calculation of Expected Values for Splitting Pairs in Blackjack* (2019), accompagnée du projet C++ [Blackjack](https://github.com/nairnj/Blackjack) sous licence MIT.

L'article décrit une méthode de pré-énumération des mains uniques et de mise en cache des probabilités du croupier. Elle réduit fortement les répétitions de séquences de cartes : pour certains cas, de nombreuses séquences distinctes aboutissent à seulement quelques milliers de mains uniques. L'auteur rapporte une réduction de cinq ordres de grandeur par rapport à une récursion directe, mais les calculs exacts publiés portent sur un jeu à un seul paquet ; l'article précise que les calculs exacts multi-paquets n'ont pas été réalisés et demanderaient davantage de temps de calcul.

**Limite d'adaptation :** la méthode de pré-énumération de l'article calcule la valeur exacte d'une stratégie de jeu déterminée (sa politique de base), et non l'optimum composition-dépendant recherché par le solveur de Blackjack Trainer. Elle ne peut donc pas remplacer directement le solveur actuel ni être présentée comme une EV optimale. Le code source externe est sous licence MIT ; toute adaptation substantielle devra conserver l'avis de copyright et les conditions de cette licence.

Références :
- Article : https://www.cof.orst.edu/cof/wse/faculty/Nairn/papers/splitting.pdf
- Code source : https://github.com/nairnj/Blackjack
- Licence MIT du projet source : https://github.com/nairnj/Blackjack/blob/master/LICENSE

### Décision actuelle

Le solveur conserve son plafond de 250 000 états pour les profils à quatre mains ou plus, le fallback explicite sans EV partielle et les références indépendantes existantes. Le travail de recherche se poursuit sur une réduction du graphe compatible avec une stratégie optimale composition-dépendante ; aucune approximation issue de la littérature ne sera présentée comme un résultat exact.


## Vérification selon le nombre de jeux

Une seconde campagne a comparé 1, 2, 4, 6 et 8 jeux, toujours sur 8,8 contre 6, ENHC/S17, DAS, quatre mains maximum. Les plafonds étaient diagnostiques uniquement ; les compteurs incluent les états joueur et croupier.

| Jeux | Plafond | États croupier atteints | États joueur atteints | Durée diagnostique | Résultat |
|---:|---:|---:|---:|---:|---|
| 1 | 4 000 000 | 1 244 603 | 2 755 398 | 27,3 s | plafond dépassé |
| 2 | 2 000 000 | 1 641 944 | 358 057 | 3,64 s | plafond dépassé |
| 4 | 2 000 000 | 1 754 840 | 245 161 | 3,03 s | plafond dépassé |
| 6 | 2 000 000 | 1 762 493 | 237 508 | 3,18 s | plafond dépassé |
| 8 | 2 000 000 | 1 762 556 | 237 445 | 3,16 s | plafond dépassé |

Ces durées proviennent d'une CI instrumentée et ne sont pas des benchmarks de navigateur. Les valeurs sont des bornes inférieures, pas le nombre total d'états requis. Le cas à un jeu est particulièrement coûteux côté joueur ; les cas de 4 à 8 jeux présentent des volumes très proches à ce stade du graphe. Augmenter le plafond en fonction du seul nombre de jeux ne résout donc pas le problème.

### Modèles de stratégie après split étudiés

Les outils spécialisés distinguent plusieurs modèles :
- **CDZ-** : stratégie composition-dépendante calculée sans split, puis réutilisée pour les mains issues d'un split. C'est une politique jouable, mais elle n'est pas l'optimum global lorsque les cartes tirées sur les autres mains sont prises en compte.
- **CDP / CDPN** : modèles qui font dépendre les décisions d'informations supplémentaires sur les cartes retirées pendant le tour de split. Leur EV peut être calculée pour ces modèles, mais certaines décisions nécessitent de connaître des cartes ou un nombre de cartes qui ne sont pas encore observables au moment de jouer la main. Ils ne doivent donc pas être présentés comme une stratégie directement exécutable sans préciser cette limite.
- **Optimum global composition-dépendant** : chaque décision tient compte de la composition réellement restante après les cartes déjà vues sur les mains précédentes. C'est le modèle visé par le solveur actuel et celui qui provoque l'explosion d'états.

Aucun modèle CDZ-/CDP/CDPN n'a été substitué silencieusement au solveur exact. Une éventuelle option CDZ- devra être nommée et expliquée explicitement, avec son EV exacte sous cette politique, sans la qualifier d'optimum global. Les modèles CDP/CDPN ne seront pas utilisés comme conseils de jeu directement exécutables.

Références complémentaires :
- [Discussion technique sur CDZ- et CDP](https://www.blackjackinfo.com/community/threads/software-update-with-new-split-evs.22710/page-2)
- [Limites pratiques des stratégies CDP/CDPN](https://www.blackjacktheforum.com/showthread.php?44513-Unplayable-splitting-strategies=)
- [Code source MGP BJCA](https://github.com/Neurobaby/MGPs-BJ-CA) (licence BSD-3-Clause)


## Recherche complémentaire — programmation rétrograde

Une architecture BFS suivie d'une résolution rétrograde a été étudiée le 20 décembre 2026. Elle vise l'optimum global composition-dépendant, mais les graphes publiés atteignent plusieurs centaines de millions d'états et plusieurs gigaoctets. Le code de référence est sous GPL et son ordre de distribution après split doit être adapté. Aucun code externe n'a été repris et aucune modification du moteur de production n'est justifiée à ce stade. L'analyse et le plan de prototype sont consignés dans [SPLIT_EV_RETROGRADE_RESEARCH.md](SPLIT_EV_RETROGRADE_RESEARCH.md).

### Compression exacte de la clé du cache croupier — 20 décembre 2026

La PR #218 remplace les dix octets de compteurs par entrée du cache croupier par deux mots de 32 bits. Les neuf valeurs 1 à 9 occupent chacune six bits (maximum 32 cartes par valeur avec huit jeux) ; le groupe des cartes de valeur dix occupe huit bits (maximum 128). L'encodage est donc sans perte pour tous les nombres de jeux pris en charge. L'égalité complète compare les deux mots, les métadonnées du total/statut souple/mode compact et le nombre canonique de cartes qui font immédiatement bust. Le hash Zobrist reste un simple index ; une collision ne peut pas fusionner deux états distincts.

La CI complète passe, y compris les références physiques indépendantes, les tests de stratégie et d'intégration, ainsi qu'un test de frontière à huit jeux qui exerce le compteur de 128 cartes de valeur dix.

Mesures sur le runner GitHub Actions, avant/après la compression (les durées restent dépendantes du runner) :

| Scénario | Avant | Après |
|---|---:|---:|
| Six jeux, ENHC, quatre mains, fallback | 493 ms | 486 ms |
| Un jeu, ENHC, quatre mains, fallback | 662 ms | 572 ms |
| Six jeux, hole-card, quatre mains, fallback | 784 ms | 647 ms |
| Six jeux, ENHC, deux mains, EV exacte | 1 387 ms | 1 254 ms |
| Huit jeux, ENHC, quatre mains, fallback | — | 436 ms |

Cette optimisation réduit le stockage de compteurs du cache de 10 à 8 octets par case et accélère les comparaisons de clés. Elle ne réduit pas le nombre mathématique d'états et ne résout pas le scénario quatre mains : celui-ci retourne toujours `split-cap` sans EV partielle. Aucun plafond n'a été augmenté.

Deux expériences connexes ont été rejetées :
- **Clé joueur BigInt (PR #217)** : tous les tests passaient, mais l'EV exacte deux mains régressait de 1 387 à 2 261 ms. Non fusionnée.
- **Hash direct des mots packés (PR #219)** : tous les tests passaient, mais quatre des cinq mesures comparables régressaient par rapport au hash Zobrist. Non fusionnée.

La version livrée est donc la clé croupier packée de la PR #218, avec hash Zobrist et égalité exacte des deux mots. Le problème central — terminer l'optimum composition-dépendant à quatre mains sur les sabots complets — reste ouvert.
