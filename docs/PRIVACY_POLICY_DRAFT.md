# Politique de confidentialité — brouillon interne

> **Statut : brouillon non publiable.** À faire valider et compléter par le responsable du produit et un juriste avant toute commercialisation. Le responsable de traitement et ses coordonnées ne sont pas encore définis.

## 1. Responsable du traitement

- Éditeur / responsable du traitement : **[À COMPLÉTER : nom ou raison sociale]**
- Adresse : **[À COMPLÉTER]**
- Contact vie privée : **[À COMPLÉTER : adresse électronique]**
- DPO, si désigné : **[À COMPLÉTER ou indiquer « non désigné » après vérification]**

## 2. Fonctionnement actuel

Blackjack Trainer est actuellement une application web statique. À la date de ce brouillon, elle ne comporte pas de compte utilisateur, de paiement, de publicité intégrée, d'outil d'analyse d'audience ni de synchronisation cloud.

Les éléments suivants sont conservés dans le stockage local du navigateur, sur l'appareil de l'utilisateur :
- progression pédagogique, XP, statistiques et défi quotidien ;
- état de la partie, sabot, compte et solde fictif ;
- préférence de langue ;
- profil de règles sélectionné ;
- préférence d'activation du mode avancé.

Ces informations servent au fonctionnement et à la continuité de l'expérience. L'éditeur ne dispose pas actuellement d'un mécanisme applicatif pour consulter ces données locales. L'utilisateur peut les effacer dans les paramètres de son navigateur, ce qui peut supprimer sa progression.

## 3. Requêtes techniques et prestataires

Le site est hébergé par GitHub Pages. Lors du chargement, le navigateur adresse des requêtes aux serveurs nécessaires à la livraison du site. Les fournisseurs d'hébergement et d'infrastructure peuvent recevoir des données techniques telles que l'adresse IP, l'agent utilisateur, l'URL demandée, l'horodatage et, selon la requête, le référent. Les durées de conservation, les rôles RGPD, les sous-traitants et les éventuels transferts hors EEE doivent être vérifiés dans les documents contractuels et politiques des fournisseurs.

La feuille de style actuelle charge des polices depuis Google Fonts. Cette requête transmet des informations techniques au fournisseur de polices. Avant commercialisation, décider si cette dépendance est maintenue, documenter son traitement et ses transferts, ou héberger les polices localement.

## 4. Stockage local, cookies et traceurs

Le projet utilise le stockage local du navigateur pour mémoriser les préférences et la progression. Ce stockage n'est pas une base cloud. Son régime au regard des règles françaises relatives aux traceurs doit être examiné finalité par finalité. Ne pas présumer que toutes les données de progression bénéficient d'une exemption de consentement. La CNIL distingue notamment les traceurs strictement nécessaires et certaines personnalisations intrinsèques du service.

Aucun outil publicitaire ou de mesure d'audience n'est actuellement intégré au code connu. Toute future intégration devra faire l'objet d'une nouvelle analyse et, si nécessaire, d'un mécanisme de consentement conforme.

## 5. Finalités et bases légales

À confirmer par l'éditeur :
- fournir le simulateur et restaurer la progression locale ;
- mémoriser la langue et le profil de règles ;
- sécuriser et délivrer le site via les prestataires d'hébergement.

La base légale doit être définie pour chaque traitement. Ne pas publier de base légale générique sans analyse.

## 6. Durées de conservation

- Données locales : jusqu'à leur suppression par l'utilisateur ou l'effacement des données du site dans son navigateur.
- Journaux techniques des fournisseurs : selon leurs politiques et contrats, à vérifier avant lancement.
- Toute durée supplémentaire : **[À COMPLÉTER après cartographie des traitements]**.

## 7. Droits des personnes

Une fois l'éditeur identifié, indiquer comment exercer les droits d'accès, rectification, effacement, limitation, opposition et, le cas échéant, portabilité. Ajouter les coordonnées de contact et l'information sur le droit d'introduire une réclamation auprès de la CNIL ou de l'autorité compétente.

## 8. Transferts internationaux et sécurité

Cartographier les fournisseurs, leurs lieux de traitement, leurs sous-traitants et les mécanismes de transfert applicables. Décrire les mesures de sécurité réellement mises en place, sans promettre une sécurité absolue.

## 9. Modifications

Indiquer la date d'entrée en vigueur, l'historique des versions et le moyen par lequel les utilisateurs seront informés des changements.

## Points bloquants avant publication

1. Identifier juridiquement l'éditeur et le responsable du traitement.
2. Obtenir et examiner les conditions GitHub Pages et Google Fonts applicables.
3. Cartographier les flux, sous-traitants, transferts et durées.
4. Qualifier juridiquement le stockage local et les obligations de consentement.
5. Compléter les bases légales, droits, contacts et durées.
6. Faire valider le texte final par un professionnel compétent.

Références de travail : CNIL, bases légales et traceurs ; RGPD, principes de transparence et de responsabilité.