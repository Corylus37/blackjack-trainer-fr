# Audit technique du moteur — première revue

**État : première revue technique documentée, pas un audit indépendant ni une certification.** Les tests automatisés valident les cas couverts, mais un spécialiste externe doit encore vérifier les stratégies et les calculs.

## 1. Modèles de règles actuellement proposés

| Profil | Cartes du croupier | 17 souple | Double (défaut) | DAS | Abandon (défaut) | Séparation |
|---|---|---|---|---|---|---|
| France-inspired — ENHC S17 | Pas de carte fermée ; seconde carte après les décisions | Reste | Deux cartes | Oui | Non | Même valeur ; As : une carte par défaut ; re-séparation désactivée par défaut (option activable) |
| US-style — S17 hole card | Carte fermée et peek | Reste | Deux cartes | Oui | Non | Même rang ; As : une carte par défaut ; re-séparation désactivée par défaut (option activable) |
| US-style — H17 hole card | Carte fermée et peek | Tire | Deux cartes | Oui | Non | Même rang ; As : une carte par défaut ; re-séparation désactivée par défaut (option activable) |

Le nombre de jeux (1, 2, 4, 6 ou 8), le paiement du blackjack (3:2 par défaut ou 6:5), les conditions du double (deux premières cartes par défaut, totaux durs 9–11 ou 10–11), le DAS (oui/non), le maximum de mains après partage (2, 3 ou 4), le traitement des As séparés (une carte par As par défaut ou mains jouables) et la re-séparation des As (désactivée par défaut, activable) sont des paramètres indépendants du profil. Le moteur rejette directement toute valeur non prise en charge, même si son API est appelée hors interface. Les configurations restent des exemples pédagogiques précis, pas des descriptions universelles des casinos d'un pays. Par défaut, chaque As séparé reçoit une seule carte et la main est verrouillée. Une option indépendante permet de jouer normalement les mains issues d'un split d'As. La re-séparation, également indépendante, n'est possible que si un nouvel As est distribué et reste soumise à la limite globale de mains. Les EV des splits et re-splits d'As sont maintenant calculées en ENHC S17 et hole-card/peek S17/H17 ; les solveurs respectent le verrouillage après une carte, la limite de mains et la capacité restante avant une re-séparation.

Le profil France est inspiré du cadre français, mais les règlements intérieurs peuvent varier. Les profils US sont des configurations génériques : les règles réelles de chaque établissement doivent être vérifiées.

## 2. Distribution, peek et comptage

- Le profil France suit le modèle ENHC : le croupier n'a qu'une carte visible pendant les décisions du joueur ; sa seconde carte est tirée ensuite. Un blackjack du croupier peut donc faire perdre les mises supplémentaires.
- Les profils US distribuent une carte fermée au croupier. Avec un As ou une carte de valeur 10 visible, le moteur vérifie le blackjack avant les décisions ; l'assurance est résolue lors du choix d'assurance ou du refus.
- La carte fermée n'entre pas dans le compte Hi-Lo avant d'être révélée. Elle est comptée une seule fois à sa révélation.
- La suite de tests vérifie la classification Hi-Lo complète (2–6 : +1, 7–9 : 0, 10–As : −1), la somme nulle d'un jeu complet et l'ajout unique de la carte fermée au compte lors de sa révélation, y compris après franchissement de la carte de coupe.
- Le compte réel divise le running count par le nombre exact de cartes inconnues (carte fermée comprise, carte de coupe exclue) ; aucun plancher artificiel de 0,25 jeu n'est appliqué. Lorsque le sabot ne contient plus de carte inconnue, le compte réel est indisponible.
- La carte fermée reste incluse dans l'estimation des cartes invisibles, même après atteinte de la carte de coupe ; elle n'entre dans le compte courant qu'à sa révélation.
- Les profils sont conservés localement. Un changement de profil est bloqué pendant une manche et démarre un nouveau sabot après la manche.

## 3. Stratégie de base

- Les recommandations tiennent compte du profil choisi : ENHC, S17/H17, peek, et conditions de séparation.
- Les différences H17 actuellement intégrées comprennent le double de 11 dur contre As, de A,7 contre 2 et de A,8 contre 6, ainsi que le tirage du croupier sur 17 souple.
- Le profil ENHC applique les décisions distinctives du tableau de référence, notamment tirer avec 8,8 contre 10/As, avec A,A contre As et avec 11 dur contre 10.
- Les stratégies restent des références pédagogiques. Le tableau ENHC de référence suppose la re-séparation des As, alors que le profil France la désactive par défaut. Un paramètre indépendant permet de l'activer. Les EV de split sont modélisées en ENHC S17 et en hole-card/peek S17/H17, y compris les As dans ENHC et les décisions de re-split en cours de manche pour les deux familles de profils. Le plafond de 250 000 états peut rendre l'EV indisponible sur les sabots trop complets ; aucune EV partielle n'est affichée. Aucune stratégie universelle n'est revendiquée.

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

1. **EV des splits — ENHC et hole-card/peek** : Phases A à C couvrent les splits/re-splits initiaux et en cours de manche en ENHC S17 ; Phases D1/D2 couvrent les EV initiales et les décisions de table hole-card/peek S17 et H17, avec carte fermée latente, peek conditionné et mise à jour bayésienne après chaque tirage. Les références physiques indépendantes et la CI valident le périmètre testé. Les calculs dépassant le plafond de 250 000 états conservent le tableau de référence sans EV partielle.
2. **Assurance distincte de l'EV de la main** : en hole-card/peek, le mode avancé calcule exactement la probabilité et l'EV du pari d'assurance à partir de la carte fermée latente. En ENHC, le moteur propage la probabilité de blackjack du croupier sur l'arbre exact de la politique de la main principale, y compris les décisions de rester, tirer, doubler, abandonner, bust, séparation et re-séparation lorsque ces chemins sont résolus exactement. Le champ `insuranceProbability` est conditionné par la politique de main principale optimale retenue par le moteur ; il n'est pas une probabilité instantanée calculée sur le sabot initial. La décision d'assurance reste additive à l'EV de la main et ne modifie pas la politique principale. L'interface calcule l'EV nette d'assurance par mise initiale selon `(3 × p − 1) / 2` et n'affiche aucun résultat partiel lorsque le plafond de calcul ou une limite de prise en charge est atteint.
3. **Abandon facultatif** : disponible sur la main initiale de deux cartes avant toute action. En ENHC, il n'est proposé que si la carte visible du croupier n'est pas un As ; avec carte fermée, il intervient après un peek sans blackjack. Il restitue 50 % de la mise ; son EV de règlement est exactement −0,5 mise initiale. Le mode avancé la compare aux EV rester/tirer/doubler sur les mains non appariées. Pour les paires non As, la Phase A calcule l'EV conjointe initiale en ENHC S17 ; la Phase B1 intègre les re-splits non As futurs dans l'EV d'une séparation initiale, avec référence physique indépendante et CI réussies. Le solveur de table complet Phase B2/C couvre les re-splits non As et As en ENHC S17. Les Phases D1/D2 calculent l'EV initiale et les décisions de jeu/re-split en cours de manche en hole-card/peek S17 et H17, avec carte fermée latente et conditionnement après chaque tirage.
4. **Pas d'indices de comptage** : le Hi-Lo et le compte réel sont pédagogiques ; aucun système complet d'indices de variation de stratégie n'est revendiqué.
5. **Variantes non couvertes** : H17 sans carte fermée, restrictions de double autres que les modes pris en charge (deux premières cartes, totaux durs 9–11 ou 10–11), abandon anticipé, paiements atypiques autres que 3:2 et 6:5, ainsi que combinaison libre de tous les paramètres ne sont pas encore proposés. La re-séparation des As est configurable et son EV est modélisée en ENHC S17 et hole-card/peek S17/H17 ; les règles de chaque profil (carte unique, nombre maximal de mains et cartes disponibles) sont appliquées. Le nombre de jeux est configurable, mais cela ne rend pas les tableaux de stratégie optimaux pour chaque nombre de jeux.
6. **Pas de validation externe** : les tests actuels sont écrits dans le dépôt et ne remplacent pas une implémentation indépendante ou une revue par un spécialiste.

### Optimisations et mesures de plafond (19 décembre 2026)

Le solveur ENHC de séparation canonicalise désormais le nombre de cartes du croupier en trois états : 1 carte, 2 cartes, puis 3 cartes ou plus. À partir de trois cartes, un blackjack naturel est impossible ; le nombre exact de cartes n'affecte donc plus la distribution future. Dans les branches où toutes les mains du joueur ont busté, le règlement principal est déjà fixé : le solveur évite la récursion complète du croupier et calcule exactement la probabilité d'assurance comme la proportion de cartes de valeur 10 restantes, uniquement lorsque la carte visible est un As. Cette optimisation ne change ni l'EV principale ni la politique d'action.

Mesures observées sur le runner GitHub Actions pour le scénario de référence 8,8 contre 6 sur un sabot ENHC de six jeux (valeurs indicatives, non garanties sur d'autres machines) :
- Plafond de 250 000 états : fallback explicite conservé ; les deux derniers contrôles CI mesurent environ 624 à 790 ms sur le scénario ENHC six jeux, toujours avec le résultat `split-cap`.
- Essai temporaire à 300 000 états : toujours plafonné ; environ 824 ms.
- Essai temporaire à 500 000 états : toujours plafonné ; environ 1 896 ms.
- Une canonicalisation expérimentale supplémentaire des mains terminales a été écartée car elle ralentissait les benchmarks concernés.

Le plafond de 250 000 états est donc conservé. Aucune EV partielle n'est retournée. Les essais à 300 000 et 500 000 états n'ont pas été fusionnés, car ils augmentaient le coût sans supprimer le fallback du scénario complet.

### Transmission du nombre de cartes restantes (PR #153 à #157)

Les solveurs de séparation initiaux et les solveurs de continuation de table transmettent désormais le nombre de cartes restantes dans leurs récursions ENHC et hole-card/peek, y compris dans les branches de tirage du croupier. Le compteur est décrémenté d'une carte après un tirage, de deux après la distribution des deux cartes d'une séparation, et reste inchangé lorsqu'on passe à une autre main. Les probabilités utilisent ce compteur transmis ; les compositions de cartes, les postérieurs de carte fermée, les clés de mémoïsation et le plafond de 250 000 états restent inchangés. Le solveur de séparation partagé distingue aussi explicitement dans sa clé de mémoïsation les mains verrouillées (notamment les As limités à une carte) des mains jouables ; ces états ne sont pas interchangeables. Les mains futures déjà terminées sont également réduites à leur total final plafonné à 22 et à leur mise dans les clés des solveurs ENHC et hole-card ; l'ordre des mains non terminales est conservé. Quand aucune re-séparation n'est encore possible (limite de mains atteinte, sabot trop court ou re-séparation des As désactivée), le marqueur de paire est également omis des clés, car il ne peut plus modifier les actions disponibles. Le nombre de cartes d'une main n'est conservé que lorsqu'il conditionne encore un double ou une re-séparation ; dans les autres cas, il est neutralisé dans la clé.

Cette modification supprime des recomptages répétés dans les tableaux de cartes. Elle ne réduit pas, à elle seule, le nombre d'états distincts explorés et ne constitue donc pas une preuve d'accélération du solveur complet. Sur le runner GitHub Actions, le dernier benchmark six jeux observé a renvoyé le fallback exact `split-cap` en environ 704 ms pour le split ENHC 8,8 contre 6, et en environ 721 ms pour le split hole-card US S17. Ces durées sont indicatives ; le plafond n'a pas été augmenté et aucune EV partielle n'est affichée.

La réduction du nombre d'états réellement explorés sur sabot complet reste le chantier prioritaire.

## 6. Tests automatisés

La CI vérifie :
- syntaxe JavaScript des scripts ;
- tests du moteur et décisions de stratégie ;
- intégrité de l'interface ;
- simulation d'une manche avec séparation et double ;
- peek US, assurance et règlement d'un blackjack du croupier ;
- probabilité exacte d'assurance ENHC sous politique de main optimale, vérifiée sur des sabots finis pour les actions rester/tirer, le blackjack naturel du joueur et les chemins de split/re-split, avec référence physique indépendante ;
- rejet des états hole-card incohérents après peek réussi : carte de valeur 10 impossible contre un As visible et As impossible contre une carte visible de valeur 10 ;
- comportement H17 sur un 17 souple ;
- sélection et persistance du profil ;
- EV déterministe du sabot réduit ;
- EV de composition complète sur un sabot de six jeux en hole-card/peek, après retrait des cartes connues du joueur, de la carte visible et de la carte fermée ;
- dépassement explicite du plafond de 250 000 états pour une séparation ENHC sur un sabot physiquement cohérent de six jeux, avec fallback `split-cap` et aucune EV partielle ;
- dépassement explicite du même plafond pour une séparation hole-card/peek US S17 sur un sabot physiquement cohérent de six jeux, avec fallback `split-cap` et aucune EV partielle ;
- benchmark de séparation US S17 hole-card sur six jeux avec la limite standard de quatre mains : le moteur reste borné et retourne le fallback explicite plutôt qu'une EV partielle lorsque le plafond est atteint ;
- factorisation exacte de la distribution finale du croupier pour le solveur ENHC de partage ; un scénario de re-séparation à sabot fini précédemment plafonné est maintenant calculé exactement, tandis que le benchmark à six jeux conserve le fallback explicite ;
- canonicalisation exacte des états du croupier en 1 carte / 2 cartes / 3+ cartes dans le solveur ENHC de partage ; sur les états où toutes les mains ont busté, calcul direct de la probabilité de blackjack comme part des cartes de valeur 10 restantes, sans distribution terminale du croupier ;
- factorisation identique ajoutée au solveur de table ENHC en cours de manche, avec validation par les références physiques indépendantes ;
- les solveurs de table ENHC et hole-card complètent désormais dynamiquement une main d'As verrouillée lorsqu'un tirage antérieur laisse moins de deux cartes, ou lorsque la limite de mains/règle de re-séparation ne permet plus d'action ; les deux profils sont couverts par des tests de régression ;
- les solveurs de séparation initiaux ENHC et hole-card/peek complètent également une main d'As verrouillée si les re-splits précédents atteignent la limite globale de mains ou laissent moins de deux cartes ; des cas S17 sont comparés à l'énumération indépendante des cartes physiques ;
- distributions du croupier également mutualisées pour les EV de composition à main unique ; les tests vérifient les compositions complètes à six jeux en ENHC et hole-card/peek ;
- comparaison des EV ENHC à une seconde implémentation exhaustive sur cartes physiques, sans regroupement des cartes de valeur 10 ;
- comparaison des EV US avec carte fermée et peek réussi à une référence indépendante sur 13 rangs physiques, en S17 et H17 ;
- blackjack naturel du joueur : égalité contre le naturel du croupier et paiement 3:2 lorsque le croupier ne fait pas naturel ;
- 21 en deux cartes après partage : gain normal à 1:1, sans prime de blackjack naturel ;
- affichage spécifique du blackjack naturel sans valeurs artificielles de tirage ou de double ;
- EV de split conjointe sur ENHC S17, As compris ; re-splits non As et As, limite de deux à quatre mains et traitement carte unique configuré ;
- comparaison de l'EV de split à une référence exhaustive indépendante sur cartes physiques, avec risque de blackjack naturel ENHC, DAS activé/désactivé et restrictions de double ;
- re-séparation des cartes de valeur 10 entre elles dans le profil France (10/J/Q/K), comparée à une énumération physique indépendante ; les profils hole-card conservent la séparation par rang exact ;
- invariance de l'EV de règlement du croupier à la permutation des mains déjà terminées, en ENHC et hole-card ; les signatures de ces états terminaux sont canonisées avant mémoïsation ;
- invariance de l'EV lorsque le total d'une main déjà bustée varie (par exemple 22 ou 25), en ENHC et hole-card ; seul l'état « bust » est pertinent pour le règlement du croupier ;
- invariance de l'EV terminale du croupier lors du remplacement d'une carte de valeur 10 par 10/J/Q/K, en ENHC et hole-card ; la carte fermée latente est également couverte, une fois toutes les décisions du joueur terminées ;
- dans le solveur hole-card de séparation initiale, conservation du rang (ou de la valeur, selon la règle) qui peut reformer la paire et regroupement des autres rangs par valeur blackjack pendant les décisions du joueur ; agrégation par valeur dans les états terminaux du croupier. Le solveur hole-card de table en cours de manche conserve les 13 rangs, car plusieurs paires de rangs peuvent y rester actives ;
- la comparaison à l'énumération physique indépendante et les tests de scénarios de partage/table restent exécutés après cette agrégation ;
- affichage explicite du périmètre Phase A et fallback sans EV en cas de configuration non prise en charge ou de dépassement du plafond d'états ;
- contrôles métamorphiques d'invariance des EV exactes : permutation de l'ordre des cartes pour les compositions ENHC, hole-card S17 et split ENHC, puis permutation de l'ordre des mains et du sabot pour les solveurs de table ENHC et hole-card S17/H17 ; ces tests de propriété internes complètent les références physiques, sans constituer une validation indépendante ;
- abandon ENHC autorisé uniquement si la carte visible du croupier n'est pas un As, avec restitution exacte de 50 % de la mise.
- arrêt automatique des mains séparées atteignant 21 et règlement à 1:1 ;
- dénominateur du compte réel incluant la carte fermée après atteinte de la carte de coupe ;
- rejet des sessions restaurées sans carte visible du croupier ou avec un état de carte de coupe incohérent ;
- scénarios de l'académie sans doublon physique et séquences Hi-Lo utilisant le nombre de jeux sélectionné.

Les tests ne prouvent pas à eux seuls que tous les tableaux de stratégie sont optimaux pour chaque règle. Il faut une validation indépendante avant toute revendication de précision certifiée.

## 7. Travaux techniques recommandés ensuite

1. Réduire les dépassements du plafond d'états des splits sur sabots complets sans EV partielle ni approximation, puis mesurer les effets sur ENHC et hole-card/peek.
2. Ajouter des profils européens à double limité et d'autres variantes uniquement après modélisation complète de toutes leurs interactions et validation de la matrice stratégique correspondante.
3. Comparer les résultats à un second moteur ou à des tables de référence indépendantes, au-delà des contrôles internes existants.
4. Compléter les tests probabilistes, tests de propriété et scénarios limites.
5. Étudier les performances du solveur sur sabots complets et dégradés, sans dépasser le plafond ni afficher de résultats partiels.

Référence réglementaire du traitement du 21 après partage : [arrêté du 14 mai 2007, article 55-4 (Légifrance)](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044167422). Références stratégiques détaillées : voir [STRATEGY_REFERENCES.md](STRATEGY_REFERENCES.md).

### Essai temporaire à un million d'états (20 décembre 2026)

Un essai CI a augmenté temporairement les plafonds des quatre solveurs de séparation à 1 000 000 états. Le scénario hole-card six jeux a encore retourné `split-cap` en 2 737 ms ; le scénario ENHC six jeux a encore retourné `split-cap` en 3 317 ms et dépassé le garde-fou de trois secondes. Aucun résultat exact supplémentaire n'a été obtenu. La variante a été rejetée et le plafond de 250 000 états est conservé. Aucune EV partielle n'est affichée.


### Expérience de sortie anticipée des états terminaux (20 décembre 2026)

Les quatre solveurs de séparation ont été testés avec un budget ne comptant que les états qui développent encore la récursion. Les règlements terminaux sont calculés directement et mutualisés sans inclure la composition du sabot dans leur clé de règlement. La CI complète et les références physiques indépendantes passent. Les scénarios complets six jeux atteignent néanmoins toujours le plafond de 250 000 états (environ 705 ms ENHC et 1 062 ms hole-card/peek sur le runner mesuré). Cette variante n'est pas intégrée : elle ne supprime pas le fallback et aucun gain de performance n'est établi. Le moteur livré conserve le plafond et le comportement de repli existants.


### Optimisation ciblée du solveur ENHC de séparation initiale (20 décembre 2026)

La CI valide une optimisation exacte du solveur ENHC S17 de séparation initiale : distributions compactes lorsque la profondeur du sabot le permet, transitions terminales résolues directement, regroupement des cartes immédiatement bustantes sur les mains dures, récursion en place et stockage des distributions dans des blocs typés. Une référence physique indépendante sur sabot fini valide le vecteur compact et l'assurance à \(10^{-10}\).

Le budget est adapté à la limite de mains configurée : 250 000 états pour une limite de quatre mains ou plus, 1 000 000 en dessous. Sur six jeux, 8,8 contre 6 :
- limite de quatre mains : fallback explicite split-cap en 670 ms, sans EV partielle ;
- limite de deux mains : EV complète split-composition en 2 822 ms sur le runner CI.

Le solveur hole-card/peek reste distinct et conserve son fallback sur le scénario complet six jeux (922 ms). Le profil France par défaut, limité à quatre mains dans cette configuration, ne dispose donc toujours pas d'EV complète pour ce cas extrême. La modification améliore le périmètre deux mains sans revendiquer que le chantier du solveur de split est terminé. Les références physiques et la suite CI complète passent ; il ne s'agit pas d'une certification indépendante.
