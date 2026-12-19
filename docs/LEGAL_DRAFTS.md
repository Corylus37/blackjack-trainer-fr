# Documents juridiques — brouillons de travail

> **Statut : brouillons internes, non prêts à publier.** Ces textes ne constituent pas un avis juridique ni une validation de conformité. Les champs entre crochets doivent être complétés et les points de contrôle vérifiés avant publication.

Dernière revue technique du code : **19 décembre 2026**.

## 1. Inventaire technique vérifié

Sur la version examinée :

- Le site est une application statique publiée avec GitHub Pages.
- Aucun compte utilisateur, formulaire d'inscription, paiement, dépôt ou retrait d'argent réel n'a été identifié dans les fichiers examinés. Les champs présents servent aux exercices et aux réglages de simulation, pas à recueillir une identité.
- Les préférences, la langue, le solde fictif, la session de jeu, les statistiques et la progression sont enregistrés dans le stockage local du navigateur (localStorage). Les clés observées comprennent `bjfr-language`, `bjfr-progress-v1`, `bjfr-session-v1`, `bjfr-bankroll` et les clés `bjfr-*` de configuration des règles et du mode avancé. Aucune synchronisation cloud de ces éléments n'a été identifiée.
- Un service worker existant met en cache les ressources statiques du site et ne traite que les requêtes GET de même origine. Le cache du navigateur et le stockage local peuvent être effacés par l'utilisateur dans les réglages du navigateur.
- Aucun outil d'analyse d'audience, pixel publicitaire, SDK publicitaire, appel `fetch` applicatif ou SDK tiers n'a été identifié dans les scripts et le HTML examinés. Les scripts et feuilles de style référencés par la page sont des fichiers locaux au site.
- Les textes utilisent des piles de polices système (sans-serif, monospace et serif). Aucun fournisseur de polices externe n'est appelé par la feuille de style examinée.
- GitHub indique que les visites d'un site GitHub Pages entraînent l'enregistrement et la conservation de l'adresse IP du visiteur pour des raisons de sécurité. Le propriétaire du site ne doit pas présenter cela comme un stockage local.

Le stockage local n'est pas un coffre-fort chiffré : les scripts exécutés sur la même origine peuvent y accéder. L'application ne doit pas y enregistrer de données sensibles. Cet inventaire doit être refait après chaque ajout de service, connecteur, publicité, formulaire, mesure d'audience ou fonctionnalité de compte.

## 2. Politique de confidentialité — proposition de texte

Traductions de travail : [English](./PRIVACY_POLICY_DRAFT_EN.md) · [Español](./PRIVACY_POLICY_DRAFT_ES.md). Le français reste le texte maître ; les traductions ne sont pas validées par des juristes ou locuteurs natifs.

### Responsable du traitement

Le service est édité par **[nom légal complet / raison sociale]**, établi à **[adresse professionnelle ou adresse de contact légalement appropriée]**.

Contact relatif aux données personnelles : **[adresse électronique dédiée à créer ou à confirmer]**.

Délégué à la protection des données : **[coordonnées si un DPO a été désigné ; sinon supprimer cette mention après vérification]**.

### Fonctionnement du service et données enregistrées localement

Blackjack Trainer est un outil pédagogique de simulation. Il ne propose ni compte utilisateur, ni mise d'argent réel, ni dépôt, retrait ou paiement dans l'application.

Pour assurer les fonctions demandées par l'utilisateur, l'application peut enregistrer dans le navigateur :
- la langue choisie ;
- le profil de règles et les paramètres de simulation ;
- la session et l'état du sabot simulé ;
- le solde en crédits fictifs ;
- les statistiques, l'expérience et la progression pédagogique ;
- le choix d'activer ou non le mode avancé.

Ces informations sont conservées dans le stockage local du navigateur sur l'appareil utilisé. Elles ne sont pas transmises à un serveur applicatif Blackjack Trainer par les scripts actuellement examinés et aucune synchronisation entre appareils n'est fournie. Le stockage local n'est pas chiffré par l'application et peut être accessible à tout script exécuté sur la même origine. Il ne faut donc pas y enregistrer de donnée sensible. Les informations peuvent être supprimées en effaçant les données du site dans les paramètres du navigateur ; cette opération peut faire perdre la progression et les préférences locales.

### Hébergement et services tiers

Le site est hébergé par GitHub Pages. GitHub indique enregistrer et conserver l'adresse IP des visiteurs pour des raisons de sécurité. Les traitements effectués par GitHub relèvent également de ses propres documents de confidentialité et de ses conditions de service.

Les scripts, la feuille de style, l'icône et le manifeste référencés par la page sont servis depuis le site lui-même. Les polices utilisent les polices système de l'appareil. La feuille de style examinée ne déclenche pas de requête vers un fournisseur de polices externe.

Aucun outil publicitaire ou d'analyse d'audience n'a été identifié dans la version examinée. Cette affirmation devra être revue si de tels outils sont ajoutés.

### Finalités et bases juridiques

Les enregistrements locaux servent à fournir les fonctionnalités expressément demandées : mémorisation des préférences, sauvegarde locale de la session et suivi de la progression.

**Base juridique à confirmer avant publication :** qualifier séparément les opérations de stockage local nécessaires au service, les requêtes vers les prestataires et les éventuels journaux d'hébergement. Ne pas inscrire automatiquement le consentement comme base juridique unique. Vérifier l'application de l'article 82 de la loi Informatique et Libertés aux opérations de stockage ou d'accès au terminal, ainsi que les exemptions éventuelles pour les opérations strictement nécessaires.

### Destinataires, transferts et durée de conservation

Les données de jeu et de progression décrites ci-dessus restent dans le navigateur de l'utilisateur, sauf évolution future du service.

Les requêtes de livraison du site impliquent GitHub Pages. Les lieux de traitement, éventuels transferts hors EEE, garanties applicables et durées de conservation des journaux doivent être vérifiés dans les documents contractuels et politiques à jour de GitHub. Aucune durée de conservation des journaux de GitHub n'est affirmée ici.

Les données locales restent présentes jusqu'à leur suppression par l'utilisateur, la suppression des données du site dans le navigateur ou une évolution du fonctionnement du service. Le cache du service worker est géré par le navigateur et le code du site.

### Droits des personnes

Pour toute demande relative aux données personnelles, contacter **[adresse de contact à renseigner]** en précisant la demande et le site concerné.

Selon la situation et les textes applicables, les personnes peuvent notamment demander l'accès, la rectification, l'effacement, la limitation du traitement, s'opposer à certains traitements ou exercer leur droit à la portabilité lorsque les conditions sont réunies. Elles peuvent également introduire une réclamation auprès de la CNIL.

Comme les données de jeu sont stockées localement et ne sont pas envoyées à un compte Blackjack Trainer, l'utilisateur peut les supprimer directement dans les paramètres de son navigateur. Cette suppression locale ne supprime pas les journaux techniques éventuellement détenus par le prestataire d'hébergement.

### Sécurité et évolution

L'application ne demande pas de mot de passe, de coordonnées bancaires ou de données d'identification pour fonctionner. Ne pas saisir d'informations sensibles dans les champs ou les paramètres du navigateur.

Toute évolution vers des comptes, une sauvegarde distante, des statistiques centralisées, des publicités, des dons, des paiements ou des services d'analyse nécessitera une nouvelle analyse des traitements et une mise à jour de la politique avant activation.

## 3. Conditions d'utilisation — proposition de texte

Traductions de travail : [English](./TERMS_OF_USE_DRAFT_EN.md) · [Español](./TERMS_OF_USE_DRAFT_ES.md). Le français reste le texte maître ; les traductions ne sont pas validées par des juristes ou locuteurs natifs.

### Objet du service

Blackjack Trainer est un outil pédagogique destiné à illustrer les règles du blackjack, les décisions de stratégie et le comptage Hi-Lo au moyen d'une simulation.

### Crédits fictifs et absence de jeu d'argent

Toutes les mises et tous les soldes affichés sont fictifs et servent uniquement à la simulation. Le service ne permet pas de miser, déposer, retirer ou gagner de l'argent réel, ni d'obtenir un prix ayant une valeur monétaire.

Le service n'est pas un casino, un opérateur de jeux d'argent ou un service de conseil en investissement ou en paris.

### Limites pédagogiques

Les tableaux de stratégie et les résultats dépendent du profil de règles sélectionné. Le calcul exact des décisions de partage est disponible uniquement dans les périmètres explicitement pris en charge : ENHC S17, ainsi que les profils américains à carte fermée avec peek S17/H17. Ces solveurs prennent en compte le sabot fini, les mises de toutes les mains et un règlement commun du croupier ; les profils à carte fermée conservent la carte cachée comme variable latente et actualisent sa distribution après chaque tirage. Les profils américains distinguent les 13 rangs pour respecter la règle de séparation par rang exact. Les décisions de split 21 sont réglées comme des victoires ordinaires à 1:1, pas comme un blackjack naturel.\n\nLe calcul est plafonné à 250 000 états. Si ce plafond est atteint, ou si une règle n'est pas prise en charge, aucune EV partielle n'est affichée : l'application revient au conseil du tableau de référence. L'assurance est évaluée séparément ; l'EV de split des profils à carte fermée est conditionnelle à un peek réussi (absence de blackjack du croupier) et ne doit pas être additionnée naïvement à l'EV d'assurance pré-peek.

Les calculs disponibles ne garantissent aucun résultat et ne prédisent pas les résultats d'une partie réelle. Ils ne constituent ni une promesse de gain, ni une recommandation de miser de l'argent réel, ni une certification de casino. Ils ne sont pas une stratégie universelle : leur validité dépend des règles et du périmètre explicitement pris en charge. Aucun audit indépendant ou certification de stratégie n'est revendiqué.

L'utilisateur doit vérifier les règles réelles de toute table et la réglementation applicable dans son pays. Les règles peuvent varier selon l'établissement, le règlement intérieur et la juridiction.

### Utilisation acceptable

L'utilisateur s'engage à ne pas détourner le service pour faciliter une activité illégale, contourner les règles d'un opérateur ou présenter les crédits fictifs comme de l'argent réel. Il est interdit de prétendre que l'application est certifiée, approuvée ou affiliée à un casino sans autorisation écrite.

### Disponibilité et propriété intellectuelle

Le service est fourni en l'état, sous réserve des garanties qui ne peuvent être exclues par la loi applicable. Des interruptions, erreurs ou modifications peuvent survenir.

Titulaire des droits, licence du code, réutilisation des contenus et attribution : **[vérifier le fichier LICENSE, les droits sur les ressources graphiques, les polices et les dépendances, puis compléter cette section]**.

### Contact, droit applicable et médiation

Contact de l'éditeur : **[coordonnées à renseigner]**.

Droit applicable, juridiction compétente et éventuelles modalités de médiation : **[à déterminer selon le statut de l'éditeur, le public visé et les règles impératives applicables]**.

## 4. Message de jeu responsable — proposition multilingue

**Français**

> Blackjack Trainer est un outil pédagogique avec des crédits entièrement fictifs. Aucun argent réel ne peut être misé ou gagné. Les résultats et les stratégies ne garantissent aucun gain. N'utilise pas ces simulations comme raison de jouer ou de miser de l'argent réel. Si le jeu d'argent devient une difficulté, recherche une aide adaptée dans ton pays.

**English**

> Blackjack Trainer is an educational tool using entirely fictional credits. No real money can be wagered or won. Results and strategies do not guarantee winnings. Do not use these simulations as a reason to gamble or wager real money. If gambling becomes a problem, seek appropriate support in your country.

**Español**

> Blackjack Trainer es una herramienta educativa que utiliza créditos totalmente ficticios. No se puede apostar ni ganar dinero real. Los resultados y las estrategias no garantizan ganancias. No utilices estas simulaciones como motivo para jugar o apostar dinero real. Si el juego de azar se convierte en un problema, busca ayuda adecuada en tu país.

## 5. Checklist avant publication

- [ ] Identifier le responsable du traitement : statut, nom légal, adresse et contact joignable.
- [ ] Décider si un DPO est requis ou volontairement désigné ; ne pas publier de coordonnées fictives.
- [ ] Vérifier les rôles, conditions, transferts et durées de conservation de GitHub Pages.
- [x] Vérifier que les polices utilisent des piles système et qu'aucune requête Google Fonts n'est présente dans la feuille de style.
- [ ] Qualifier le stockage local et le cache du service worker au regard de l'article 82 de la loi Informatique et Libertés ; documenter pourquoi une exemption de consentement s'applique ou mettre en place le mécanisme nécessaire.
- [ ] Confirmer l'absence de cookies, pixels, analytics et publicités après chaque nouvelle dépendance.
- [ ] Déterminer les bases juridiques, durées et destinataires pour chaque traitement, sans inventer de durée prestataire.
- [ ] Mettre en place une adresse de contact et une procédure de réponse aux demandes RGPD.
- [ ] Vérifier le fichier de licence, les droits sur les polices et les ressources visuelles.
- [ ] Faire vérifier la qualification réglementaire du simulateur pour chaque marché visé, notamment avant d'ajouter argent réel, prix, compétitions, publicité ou paiements.
- [ ] Vérifier les obligations de droit de la consommation, de médiation, d'accessibilité et d'information applicables au statut réel de l'éditeur.
- [ ] Faire relire les traductions juridiques par une personne compétente dans chaque langue avant publication.
- [ ] Remplacer les mentions de brouillon par des documents finalisés et afficher les liens de manière visible sur le site.

## 6. Checklist réglementaire par marché

> Cette grille sert à organiser les vérifications, pas à conclure qu'une activité est autorisée ou exemptée. Refaire l'analyse avant toute mise à jour du modèle économique ou des fonctionnalités.

### France

- [ ] Décrire précisément le service réel : simulation gratuite, crédits fictifs, absence de mise financière, de prix, de dépôt et de retrait dans l'application.
- [ ] Vérifier la qualification au regard des critères rappelés par l'ANJ (offre au public, espérance de gain, hasard, sacrifice financier). Ne pas assimiler automatiquement un simulateur à un opérateur agréé.
- [ ] Vérifier séparément les règles applicables si ajout de concours, classement avec récompense, droit d'entrée, mise réelle, affiliation vers un opérateur ou publicité pour des jeux d'argent.
- [ ] Pour la partie pédagogique, distinguer la reproduction d'un règlement de casino (par exemple l'article 55-4) de toute autorisation d'exploiter un jeu d'argent.
- [ ] Vérifier RGPD, loi Informatique et Libertés, article 82 pour le stockage/accès au terminal, droit de la consommation et obligations d'information selon le statut de l'éditeur.

Références : ANJ — porteurs de projet (https://anj.fr/index.php/professionnels/porteur-de-projet) ; ANJ — marché des jeux d'argent (https://www.anj.fr/index.php/offre-de-jeu-et-marche/le-marche) ; Légifrance — article 55-4 (https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044167422).

### Union européenne / EEE

- [ ] Vérifier le RGPD et les règles nationales transposant la directive ePrivacy pour le stockage local, les traceurs et les communications.
- [ ] Identifier les lois sur les jeux applicables dans chaque État ciblé : il n'existe pas de licence unique de jeu couvrant automatiquement tout l'EEE.
- [ ] Vérifier les règles de consommation, les informations précontractuelles, la TVA et les droits de rétractation si une offre payante est ajoutée.
- [ ] Examiner les transferts de données hors EEE et les contrats des prestataires avant tout nouveau service tiers.

Références : RGPD (https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R0679) ; CNIL — premières étapes RGPD (https://www.cnil.fr/fr/passer-laction/rgpd-les-premieres-etapes).

### Royaume-Uni (Grande-Bretagne)

- [ ] Faire qualifier le service au regard du Gambling Act 2005 avant toute offre de jeu avec mise, prix ou autre valeur économique.
- [ ] Si le service fournit des installations de jeu à distance à des consommateurs de Grande-Bretagne, vérifier les catégories de licence et les exigences de la Gambling Commission.
- [ ] Vérifier UK GDPR, Data Protection Act et PECR pour les données, le stockage terminal, les communications et les traceurs.
- [ ] Vérifier les règles de consommation et de publicité pour les fonctionnalités payantes ou les partenariats.

Références : Gambling Commission — secteur à distance (https://www.gamblingcommission.gov.uk/licensees-and-businesses/sectors/sector/remote) ; Gambling Commission — licence d'exploitation (https://www.gamblingcommission.gov.uk/service/apply-for-an-operating-licence).

### Espagne

- [ ] Faire qualifier toute offre en ligne au regard de la Ley 13/2011 et des règles territoriales applicables.
- [ ] Si l'activité relève d'un jeu réglementé à portée étatique, vérifier les titres habilitants et licences générales/singulières auprès de la DGOJ avant lancement.
- [ ] Vérifier les compétences des communautés autonomes lorsque le périmètre ou l'activité relève de leur réglementation.
- [ ] Vérifier RGPD, LOPDGDD, LSSI, droit de la consommation et règles de publicité.

Références : DGOJ — licences de jeu (https://www.ordenacionjuego.es/operadores-juego/informacion-operadores/licencias-juego) ; DGOJ — jeu illégal et périmètre de la Ley 13/2011 (https://www.ordenacionjuego.es/gl/participantes-juego/juego-ilegal).

### États-Unis

- [ ] Établir une matrice par État avant d'y cibler une fonctionnalité de jeu, une compétition, un prix ou une offre payante : les règles de jeu et de promotion varient selon les États.
- [ ] Vérifier séparément les lois fédérales et étatiques sur les jeux, loteries, concours promotionnels, publicité, protection du consommateur et paiements.
- [ ] Si le service est destiné aux moins de 13 ans ou sait collecter des données personnelles d'enfants de moins de 13 ans, examiner COPPA et ses obligations avant toute collecte.
- [ ] Examiner les lois étatiques de confidentialité et les droits des consommateurs selon les États ciblés.

Référence fédérale : FTC — Children's Online Privacy Protection Rule (https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa). Cette référence ne remplace pas l'analyse des lois de chaque État.

### À refaire pour chaque évolution

- [ ] Refaire cette grille avant d'ajouter argent réel, dépôts/retraits, prix, concours, comptes, sauvegarde distante, affiliation, publicité, dons récurrents ou abonnement.
- [ ] Conserver la décision, les sources consultées, le périmètre géographique, la date et les hypothèses de l'analyse.
- [ ] En cas de doute sur la qualification, suspendre la fonctionnalité concernée jusqu'à clarification auprès de l'autorité compétente ou d'un professionnel.

## 7. Sources officielles de travail

- RGPD, article 13 (informations à fournir) : https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R0679
- CNIL, premières étapes RGPD : https://www.cnil.fr/fr/passer-laction/rgpd-les-premieres-etapes
- CNIL, cookies et autres traceurs : https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/comment-mettre-mon-site-web-en-conformite
- CNIL, droits des personnes : https://www.cnil.fr/fr/passer-laction/les-droits-des-personnes-sur-leurs-donnees
- GitHub Docs, collecte de données par GitHub Pages : https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- GitHub Privacy Statement : https://github.com/site-policy/Policies/blob/main/Policies/privacy-policies/github-general-privacy-statement.md
- Légifrance, arrêté du 14 mai 2007, article 55-4 : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044167422
