MONSUIVI PWA 2.1

Contenu : journal de santé général, calendrier, bilans locaux, export/import, mode hors connexion.

IMPORTANT : cette version n'enregistre pas d'activité sexuelle et ne collecte pas de détails intimes. Elle ne pose aucun diagnostic.

INSTALLATION / LANCEMENT
Une PWA doit être servie depuis une adresse HTTPS (ou localhost). Ouvrir index.html directement depuis un gestionnaire de fichiers ne permet pas l'installation PWA complète.
1. Décompresser le dossier.
2. Publier le contenu du dossier sur un hébergement HTTPS statique de confiance, ou lancer un serveur local de développement.
3. Ouvrir l'adresse HTTPS dans Chrome/Edge/Firefox compatible.
4. Utiliser le menu du navigateur « Installer l'application » ou « Ajouter à l'écran d'accueil ».

DONNÉES ET LIMITES
- Les entrées sont stockées dans localStorage du navigateur sur cet appareil.
- Aucun compte, API distante ou IA externe n'est configuré.
- Le bilan hebdomadaire est une synthèse locale par règles, pas une IA générative.
- Il se recalcule à l'ouverture/actualisation de l'application. Le navigateur ne garantit pas une exécution automatique chaque dimanche lorsque l'app est fermée.
- Exporter régulièrement une sauvegarde JSON. Effacer les données du navigateur peut supprimer le journal.
