# Déploiement ACE Website

Le guide de production à jour est [DEPLOIEMENT-VIZYONDIGITAL.md](DEPLOIEMENT-VIZYONDIGITAL.md).

Il couvre le DNS, le VPS existant, Docker Compose, Nginx, HTTPS, SMTP, hCaptcha, CTFd et les sauvegardes.

```bash
cp .env.production.example .env
chmod 600 .env
nano .env
bash deployment/deploy.sh
```

Le script démarre l’application sur `127.0.0.1:3100` et `127.0.0.1:5100`. Configurer ensuite les virtual hosts et certificats en suivant le guide. Le contrôle de santé public est `https://api.vizyondigital.fr/health`.
