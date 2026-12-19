# Préparation commerciale — audit interne

**État au 19 décembre 2026 : non prêt à commercialiser.** Cette liste organise les travaux ; elle ne constitue ni une certification ni un avis juridique.

## Produit et expérience

- [x] Simulateur solo et mises fictives.
- [x] Exercices de comptage Hi-Lo et académie initiale.
- [x] Langues FR / EN / ES intégrées.
- [x] Premiers profils pédagogiques France ENHC S17, US S17 et US H17.
- [ ] Faire relire toutes les traductions par des natifs.
- [ ] Tester l'ergonomie et la lisibilité sur petits écrans, tablettes, ordinateurs et plusieurs navigateurs.
- [ ] Audit d'accessibilité (clavier, lecteur d'écran, contrastes, focus, zoom).
- [ ] Vérifier les performances, les erreurs console et les comportements en cas de stockage indisponible.
- [ ] Faire une revue graphique complète et définir une identité de marque internationale.
- [ ] Prévoir un support utilisateur et un canal de signalement des erreurs.

## Mathématiques et règles

- [ ] Validation indépendante des stratégies pour chaque profil, y compris les restrictions exactes de partage des As.
- [ ] Comparer les tableaux avec des références publiées et des calculs indépendants.
- [x] Implémenter une première EV conjointe des splits pour les paires non As en ENHC S17, deux mains maximum et sans re-séparation ; afficher un fallback sans EV partielle hors périmètre ou à la limite d'états.
- [ ] Étendre la modélisation aux re-splits, aux As et aux profils hole-card/H17.
- [ ] Faire valider indépendamment le solveur de split et ses hypothèses.
- [ ] Compléter la modélisation des règles ENHC et hole-card dans tous les calculs, notamment les interactions entre peek, assurance, doubles et splits.
- [x] Vérifier l'abandon facultatif : en ENHC uniquement si la carte visible du croupier n'est pas un As ; en hole-card après peek sans blackjack ; main initiale de deux cartes avant toute action ; restitution de 50 % ; EV exacte de −0,5 mise initiale comparée en mode avancé sur les mains non appariées ; comparaison omise sur les paires faute d'EV complète des splits.
- [ ] Vérifier les EV, les paiements 3:2/6:5, les variantes avec/sans DAS, les conditions du double (deux cartes, hard 9–11, hard 10–11), les limites de partage 2/3/4 mains, le traitement des As séparés (une carte par As ou mains jouables), la re-séparation des As avec/sans option, l'assurance, les résultats et les cas limites pour chaque profil.
- [ ] Ajouter des jeux de tests de référence indépendants et des tests probabilistes.
- [ ] Faire examiner les profils par un spécialiste du blackjack.
- [ ] Ne revendiquer aucune certification ou validation casino sans preuve.

## Confidentialité et conformité numérique

- [ ] Identifier l'éditeur et le responsable de traitement.
- [ ] Cartographier le stockage local, les requêtes GitHub Pages et Google Fonts.
- [ ] Vérifier les rôles, contrats, durées de conservation, transferts et sous-traitants des fournisseurs.
- [ ] Évaluer les règles CNIL relatives aux cookies et autres traceurs, y compris le stockage local, par finalité.
- [ ] Compléter et faire valider la politique de confidentialité.
- [ ] Déterminer les éventuelles obligations RGPD et tenir la documentation appropriée.
- [ ] Auditer les licences et droits sur le code, les polices et les éléments graphiques.

## Commercialisation et droit de la consommation

- [ ] Choisir le modèle : gratuit, achat ponctuel, abonnement ou autre.
- [ ] Définir l'entité éditrice, les coordonnées, l'immatriculation et les mentions légales.
- [ ] Définir prix, taxes, facturation, paiement, remboursement et support.
- [ ] Finaliser les CGU/CGV et les informations précontractuelles.
- [ ] Examiner la garantie légale de conformité des contenus et services numériques.
- [ ] Examiner le droit de rétractation et ses exceptions éventuelles pour contenu numérique.
- [ ] Prévoir le médiateur de la consommation si nécessaire.
- [ ] Définir les marchés de lancement et vérifier localement les règles relatives aux jeux, à l'âge et à la publicité.
- [ ] Faire qualifier le produit par un conseil juridique dans chaque marché ciblé.
- [ ] Vérifier les marques, noms de domaine et droits de propriété intellectuelle.

## Décision de lancement

Pas de commercialisation avant la clôture des points bloquants ci-dessus, une validation mathématique indépendante, une revue juridique adaptée au modèle choisi, des tests utilisateurs et une vérification graphique réelle sur appareils.

## Références officielles à examiner

- CNIL — bases légales et traceurs : https://www.cnil.fr/fr/prendre-en-compte-les-bases-legales-dans-limplementation-technique
- CNIL — cookies et traceurs : https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/comment-mettre-mon-site-web-en-conformite
- Code de la consommation — informations précontractuelles, art. L.221-5 : https://www.legifrance.gouv.fr/codes/id/LEGISCTA000032221319
- Code de la consommation — rétractation, art. L.221-28 : https://www.legifrance.gouv.fr/codes/id/LEGIARTI000044563170
- Code de la consommation — conformité des contenus numériques, art. L.224-25-12 et suivants : https://www.legifrance.gouv.fr/codes/id/LEGISCTA000044132865

Les références doivent être revérifiées à la date et dans chaque pays de commercialisation.