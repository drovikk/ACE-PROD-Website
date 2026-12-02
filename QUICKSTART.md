# Démarrage rapide ACE Website

## Production sur le VPS Hostinger

Suivre [DEPLOIEMENT-VIZYONDIGITAL.md](DEPLOIEMENT-VIZYONDIGITAL.md), qui contient la zone DNS, les étapes de clonage, les variables à remplir et la configuration Nginx/HTTPS.

```bash
cp .env.production.example .env
chmod 600 .env
nano .env
bash deployment/deploy.sh
```

Le Compose par défaut est destiné à la production : ports privés 3100/5100 et Nginx sur l’hôte.

## Développement local

Prérequis : Docker avec le plugin Compose v2 et npm pour les raccourcis.

```bash
cp .env.example .env.local
```

Dans `.env.local`, remplacer les valeurs `CHANGEME`, notamment les secrets PostgreSQL/JWT et les identifiants administrateur. Reporter le même mot de passe dans `POSTGRES_PASSWORD` et `DATABASE_URL`. Pour hCaptcha en développement uniquement, les clés de test figurent dans les commentaires du modèle. Choisir les dates de l’événement pour le scénario de test.

Conserver `NODE_ENV=development`, les URL sur `localhost` et `SMTP_HOST=mailhog` / `SMTP_PORT=1025`. Les paramètres CTFd peuvent rester vides.

```bash
npm run dev:detach
# Ou directement :
docker compose --env-file .env.local -f docker-compose.dev.yml up -d --build
```

Accès locaux :

- Site : http://localhost:3000
- API : http://localhost:5000/api ; santé : http://localhost:5000/health
- Nginx Docker : http://localhost:8080
- Boîte de réception MailHog : http://localhost:8025

Pour consulter les logs et arrêter ce projet de développement :

```bash
docker compose --env-file .env.local -f docker-compose.dev.yml logs -f --tail=100
docker compose --env-file .env.local -f docker-compose.dev.yml down
```

Le premier démarrage crée le compte administrateur indiqué dans l’environnement. Tester ensuite l’inscription, l’email reçu dans MailHog, la validation du compte et les équipes. Les volumes sont conservés à l’arrêt ; ne pas ajouter `-v` si les données doivent être gardées.
