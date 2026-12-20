# Recherche — programmation rétrograde du solveur de split

**Statut : étude algorithmique, non intégrée au moteur de production.**  
**Date : 20 décembre 2026.**

## Résumé

Une architecture indépendante de la récursion DFS actuelle mérite un prototype : construire le graphe des états atteignables par parcours en largeur (BFS), puis calculer les valeurs en ordre inverse de profondeur (programmation dynamique rétrograde). Cette méthode conserve le maximum global composition-dépendant si, et seulement si, l'état représente toutes les informations publiques qui influencent les actions futures et si les transitions reproduisent exactement l'ordre de distribution des cartes.

La publication de référence est l'article de blog « Optimal strategy maximizing expected value for splitting pairs » (30 décembre 2024), accompagné d'un code C++ public. L'auteur décrit explicitement ces deux passes : exploration BFS, puis évaluation depuis les feuilles vers la racine. Il décrit aussi une représentation compacte de 16 octets par état et un hash map spécialisé. La publication rapporte plus d'un demi-milliard d'états dans certains cas et un hash map de l'ordre de 12 Go avec le paramétrage illustré. Cette architecture réduit les revisites DFS, mais matérialise un graphe potentiellement beaucoup plus grand que le sous-ensemble visité par une recherche récursive avec élagage.

Références :
- Article et description de l'algorithme : https://possiblywrong.wordpress.com/2024/12/30/optimal-strategy-maximizing-expected-value-for-splitting-pairs/
- Dépôt source étudié : https://github.com/possibly-wrong/blackjack
- Fichier de référence : https://github.com/possibly-wrong/blackjack/blob/master/src/pdf/blackjack_split.h

## Modèle mathématique

Un état de décision contient :
- la composition des cartes déjà sorties du sabot (les dix valeurs blackjack) ;
- l'ensemble ordonné des mains du tour, avec distinction entre main active et mains terminées ;
- le total dur/souple et la classe du nombre de cartes de la main active ;
- les mises des mains terminées (notamment après double) ;
- les droits de split/re-split encore disponibles et les attributs particuliers des As ;
- le profil de règles et la carte visible du croupier.

Pour un état non terminal, la valeur est le maximum des valeurs des actions légales. Une action de tirage ou de double est l'espérance pondérée des valeurs des états fils, avec les probabilités conditionnelles exactes du sabot restant. Une action split produit l'état correspondant à la distribution réglementaire des cartes de remplacement et à la nouvelle structure de mains. Un état terminal est évalué par la distribution exacte du croupier et le règlement conjoint de toutes les mains.

Le graphe est acyclique si chaque transition consomme au moins une carte ou fait progresser strictement le nombre de mains terminées / l'index de décision. Le parcours BFS peut alors enregistrer les états par profondeur ; le calcul rétrograde résout chaque état après ses descendants.

## Adaptations indispensables à Blackjack Trainer

Le code public étudié ne peut pas être copié ni branché tel quel :

1. **Licence** — le README du dépôt source annonce GNU GPL v3 ou ultérieure. Le projet Blackjack Trainer ne doit pas intégrer ce code sans décision explicite de compatibilité de licence. Cette étude ne reprend que le principe algorithmique ; aucune portion du code source GPL n'est incorporée.
2. **Distribution des cartes après split** — le moteur de Blackjack Trainer tire les cartes de remplacement de toutes les mains créées avant de commencer à jouer la première main. Le prototype rétrograde doit conserver exactement cet ordre, y compris lors d'un re-split. L'état de départ doit donc contenir les deux cartes de remplacement, et non deux mains réduites à leur seule carte de paire.
3. **Sabot commun** — chaque carte visible dans une main modifie la composition partagée utilisée par les autres mains et par le croupier. Il est interdit de factoriser les mains en EV indépendantes.
4. **Règles** — les transitions doivent couvrir DAS, restrictions de double, nombre maximal de mains, re-split d'As, As verrouillés, carte unique après split d'As, ENHC, hole-card/peek et règlement associé.
5. **Information disponible** — pour le hole-card/peek, le posterior de la carte fermée après le peek et les tirages publics doit rester dans l'état. Le modèle ENHC ne peut pas être utilisé comme substitut.
6. **Terminal** — l'issue naturelle du croupier, le bust, les mises doublées et le règlement de toutes les mains doivent rester distincts.

## Compression d'état candidate

Une implémentation indépendante peut reprendre les principes généraux de compression, mais pas les structures ni le code GPL :
- compteurs compacts des dix valeurs, avec largeur choisie selon le nombre de jeux et validation de débordement ;
- totaux terminaux canonisés uniquement lorsque leur distinction n'a plus d'effet sur une action future ;
- représentation explicite du nombre de cartes lorsque double, split ou verrouillage en dépendent ;
- état actif séparé des mains terminées, ces dernières pouvant être triées uniquement si l'addition des paiements est démontrée commutative ;
- hash rapide suivi d'une comparaison complète des champs, jamais d'une égalité fondée sur le hash seul ;
- stockage contigu et indexé des états et de leurs valeurs pour limiter les allocations.

Toute canonisation doit être prouvée par équivalence des actions légales, probabilités de transition et paiements futurs.

## Pourquoi le BFS complet n'est pas encore une solution de production

La programmation rétrograde évite de recalculer les descendants, mais doit conserver les états atteignables avant de les résoudre. Le travail publié rapporte des graphes de plusieurs centaines de millions d'états et un besoin mémoire de plusieurs gigaoctets. Ce profil est incompatible avec une exécution directe dans l'interface web sur des appareils modestes.

Surtout, le BFS exhaustif génère les descendants de toutes les actions légales. Il ne bénéficie pas automatiquement des bornes admissibles qui permettent à la récursion actuelle d'écarter une branche lorsqu'elle ne peut plus battre la meilleure action connue. Une adaptation hybride devrait démontrer qu'elle réduit le nombre d'états réellement nécessaires sans perdre une action optimale.

Les résultats publiés ne démontrent pas que le graphe du profil français (six jeux, ENHC, S17, DAS, jusqu'à quatre mains) tient dans un budget mémoire/temps web. Les mesures de la publication ne sont pas des benchmarks de ce dépôt et ne doivent pas être comparées directement aux temps CI existants.

## Plan de prototype propre au projet

1. Implémenter hors production un état compact qui reproduit l'ordre de distribution de Blackjack Trainer.
2. Commencer par un sabot artificiel réduit et une limite de deux mains, puis comparer EV et action à l'énumération exhaustive indépendante sur cartes physiques.
3. Ajouter re-split non-As, puis quatre mains, puis les As verrouillés.
4. Ajouter ENHC et le règlement des mains contre une unique distribution du croupier.
5. Ajouter le modèle hole-card/peek séparément, avec posterior explicite.
6. Mesurer nombre d'états, profondeur, temps, mémoire et coût de génération des transitions.
7. Comparer le BFS rétrograde à la DFS actuelle sur les mêmes cas et le même runner.
8. Ne proposer une intégration que si le prototype est exact, reproductible et améliore un cas de production sans dépasser un budget web réaliste.

## Décision actuelle

Ne pas remplacer le solveur de production par le BFS publié et ne pas augmenter les plafonds. Le principe rétrograde reste une piste de prototype, mais son coût mémoire publié, son absence d'élagage équivalent aux bornes actuelles et les différences d'ordre de distribution interdisent de le qualifier de solution validée.

Le comportement de production reste celui documenté dans [SPLIT_EV_PERFORMANCE.md](SPLIT_EV_PERFORMANCE.md) : EV complète uniquement lorsque le calcul exact termine ; sinon fallback explicite sans EV partielle.
