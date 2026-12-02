# Déployer ACE sur le VPS

Voir le guide complet [DEPLOIEMENT-VIZYONDIGITAL.md](../DEPLOIEMENT-VIZYONDIGITAL.md).

- Site : `https://ace.vizyondigital.fr`
- Santé API : `https://api.vizyondigital.fr/health`
- Modèle d’environnement : `.env.production.example` à copier en `.env` à la racine.
- Depuis la racine : `bash deployment/deploy.sh`.
- Nginx hôte : `deployment/nginx/ace-vizyondigital.conf`, puis Certbot pour HTTPS.
- La variante Apache est conservée à titre alternatif ; elle n’est pas utilisée sur ce VPS.
- ACE-CTF-Platform doit être déployé séparément pour les jeux et le SSO.
