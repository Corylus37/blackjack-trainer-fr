# Accessibilité — audit statique et points de contrôle

**État :** contrôles statiques intégrés aux tests ; vérification manuelle avec lecteurs d'écran non réalisée. Ce document ne constitue ni une certification WCAG ni un audit indépendant.

## Contrôles présents

- Lien d'évitement vers le contenu principal.
- Structure avec en-tête, navigation principale, contenu principal et pied de page.
- Boutons natifs et sélecteurs natifs utilisables au clavier.
- Indicateur de focus visible sur boutons, liens, sélecteurs et champs.
- Préférence système de réduction des animations respectée.
- Zones tactiles des actions de table d'au moins 46 px de hauteur.
- Libellés associés aux sélecteurs et champs ; noms accessibles pour les boutons statiques.
- Annonces polies pour les résultats, totaux, progression quotidienne et retours d'exercices.
- Barre de progression du défi quotidien avec valeurs ARIA.
- Contrastes de plusieurs combinaisons centrales vérifiés automatiquement dans `tests/site.test.js` selon le seuil AA de 4,5:1 pour le texte courant.

## Limites connues

- Les vérifications de contraste ne couvrent pas encore toutes les couleurs, tous les états (survol, désactivé, erreur) ni toutes les combinaisons de composants.
- Les annonces détaillées des cartes générées dynamiquement doivent encore être vérifiées avec un lecteur d'écran.
- Les parcours clavier complets, le changement de langue avec lecteur d'écran et la restitution des scénarios dynamiques n'ont pas fait l'objet d'une validation manuelle.
- Aucun test manuel à 200 % et 400 % de zoom ni en mode contraste forcé n'a été effectué.
- Aucune validation indépendante NVDA, VoiceOver ou TalkBack n'est revendiquée.

## Vérifications manuelles gratuites à effectuer

1. Parcourir chaque écran uniquement au clavier, dans l'ordre de lecture et sans piège de focus.
2. Tester les annonces avec NVDA/Firefox ou NVDA/Chrome ; compléter avec VoiceOver/Safari si un appareil Apple est disponible.
3. Vérifier les changements de langue, les cartes, l'assurance, les actions de jeu, les statistiques et les exercices.
4. Tester le zoom à 200 % puis 400 %, les fenêtres étroites et le mode contraste forcé.
5. Contrôler les états désactivés, les erreurs, les résultats et les textes secondaires.

## Garde-fous automatisés

La suite `tests/site.test.js` vérifie les noms des boutons statiques, l'association des libellés, les styles de focus, la réduction des animations et plusieurs contrastes de la palette principale. Ces contrôles sont utiles contre les régressions mais ne démontrent pas la conformité complète à WCAG 2.2 AA.
