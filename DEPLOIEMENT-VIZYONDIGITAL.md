# ACE Antilles CyberEscape — Production sur vizyondigital.fr

## 1. État de cette version

Le projet local est adapté au VPS Hostinger existant : **Docker Compose pour l’application, Nginx installé sur l’hôte pour HTTPS**. Les modifications ci-dessous sont intégrées au dépôt de travail. Le DNS, les secrets et la configuration du serveur doivent encore être renseignés lors du déploiement.

| Service | Ancienne adresse | Nouvelle adresse |
|---|---|---|
| Site d’inscription | `https://ace.vizyondijital.fr` | `https://ace.vizyondigital.fr` |
| API | `https://api.vizyondijital.fr` | `https://api.vizyondigital.fr` |
| Jeu, à déployer séparément | `https://ctfd.vizyondijital.fr` | `https://ctfd.vizyondigital.fr` |

Le domaine racine `vizyondigital.fr` reste indépendant. Les fichiers modifiés doivent être commités et poussés sur la branche que vous clonerez sur le VPS ; un simple clone ne récupère pas des changements restés uniquement sur votre ordinateur.

## 2. Changements intégrés

| Fichier | Modification |
|---|---|
| `docker-compose.yml` | Configuration de production : frontend sur `127.0.0.1:3100`, backend sur `127.0.0.1:5100`, PostgreSQL et Redis privés, contrôles de santé et journaux bornés |
| `.env.production.example` | Modèle de production sans secrets, préconfiguré avec les nouvelles URL |
| `.env.example` | Variables SMTP corrigées pour le développement et intégration CTFd optionnelle |
| `deployment/nginx/ace-vizyondigital.conf` | Deux virtual hosts HTTP prêts pour l’ajout de TLS par Certbot |
| `deployment/deploy.sh` | Déploiement Docker avec validation, builds successifs, attente des services sains et tests HTTP locaux |
| `backend/src/server.ts` | Nouveaux domaines et correspondance exacte des origines CORS, y compris dans le gestionnaire d’erreur |
| `backend/src/config/env.ts` | Démarrage sans CTFd, validation des paramètres CTFd partiels, dates, secret JWT et configuration de production |
| `backend/src/services/ctfd.service.ts` | Pas de tentative SSO lorsque l’intégration CTFd est désactivée |
| Frontend | Exemple d’email et lien Vizyon Digital mis à jour ; message explicite si le jeu n’est pas encore configuré |
| `deployment/apache/` | Variante Apache conservée avec les nouveaux domaines et ports ; non utilisée sur ce VPS |
| `Makefile`, `package.json` | Commandes de production et de développement adaptées ; suppression des suppressions de volumes par anciens noms en dur |
| `.gitignore` | Sauvegardes SQL et dossier `backups/` exclus |
| `backend/tests/deployment-config.test.cjs` | Tests des conditions de démarrage de production |

La configuration de production utilise maintenant directement le Nginx hôte. Elle ne démarre plus le Nginx Docker et ne déclare plus de réseau externe `traefik-public`. Le Nginx Docker reste disponible dans le Compose de développement.

## 3. VPS et architecture

Le relevé transmis indique : Nginx actif sur 80/443, Apache et Caddy inactifs ; Coolify et plusieurs applications déjà en service ; ports locaux 3000/3001/3002/3020 occupés. Environ 6,1 Gio de RAM disponibles et 63 Go de disque disponibles au moment du relevé, sans swap.

```text
Internet → Nginx existant sur le VPS (80/443)
  ace.vizyondigital.fr → 127.0.0.1:3100 → frontend:3000
  api.vizyondigital.fr → 127.0.0.1:5100 → backend:5000
                                           ├── postgres:5432
                                           └── redis:6379
```

Le projet Compose s’appelle `ace-vizyondigital`. Son réseau et ses volumes portent ce préfixe et sont séparés des autres applications. Revérifier les ports 3100/5100 avec `sudo ss -ltnp` avant déploiement. Surveiller la mémoire pendant le build et pendant les essais de charge ; la capacité du VPS pour le jeu CTFd n’est pas encore validée.

## 4. Zone DNS à configurer

Effectuer ces changements chez le fournisseur qui gère les **serveurs DNS autoritaires** de `vizyondigital.fr`. Si les nameservers sont ceux de Hostinger, utiliser sa gestion de zone DNS ; sinon, utiliser le fournisseur indiqué par les nameservers.

Remplacer `IPV4_PUBLIQUE_DU_VPS` par l’IPv4 affichée dans le panneau Hostinger du VPS, pas par une adresse Docker ou une adresse privée.

| Type | Nom / hôte | Cible | TTL |
|---|---|---|---|
| A | `ace` | `IPV4_PUBLIQUE_DU_VPS` | 300 secondes ou minimum proposé |
| A | `api` | `IPV4_PUBLIQUE_DU_VPS` | 300 secondes ou minimum proposé |
| A | `ctfd` | Même IPv4 si le jeu sera sur ce VPS ; créer au déploiement du jeu | 300 secondes |

- Certains panneaux attendent le nom complet (`ace.vizyondigital.fr`) au lieu du nom court (`ace`). Vérifier le nom final affiché.
- Modifier les entrées A existantes pour ces noms si nécessaire. Un CNAME ne peut pas coexister avec un A au même nom.
- Ne pas modifier les entrées du domaine racine, `www`, les MX ou les autres sites pour faire fonctionner les sous-domaines ACE.
- Ne publier un AAAA que si l’IPv6 du VPS fonctionne réellement pour ces services. Retirer/corriger un ancien AAAA qui pointerait ailleurs.
- Si un proxy DNS/CDN est proposé, commencer en mode DNS seul pour valider l’accès direct au VPS et les certificats.
- Si des entrées CAA existent, vérifier qu’elles autorisent Let's Encrypt (`letsencrypt.org`).

Vérifier la résolution avant Certbot :

```bash
dig +short A ace.vizyondigital.fr
dig +short A api.vizyondigital.fr
dig +short AAAA ace.vizyondigital.fr
dig +short AAAA api.vizyondigital.fr
```

Les deux requêtes A doivent retourner l’IPv4 du VPS. La propagation dépend des TTL précédents. Les ports 80 et 443 doivent être autorisés par les pare-feu Hostinger et système. Conserver l’accès SSH existant sur **9070** ; il n’est pas nécessaire d’ouvrir 3100, 5100, PostgreSQL ou Redis sur Internet.

## 5. Cloner et préparer le serveur

Préconditions : Git, Docker Engine avec le plugin Compose v2 récent (support de `--wait`), curl et Nginx opérationnels. Utiliser un utilisateur qui peut lancer Docker et utiliser `sudo` pour Nginx. Le script ne doit pas être lancé globalement avec `sudo` si cet utilisateur possède déjà les droits Docker.

```bash
ssh -p 9070 UTILISATEUR@IPV4_PUBLIQUE_DU_VPS
sudo mkdir -p /opt/ace-website
sudo chown "$(id -un):$(id -gn)" /opt/ace-website
git clone URL_REELLE_DU_DEPOT /opt/ace-website
cd /opt/ace-website
# Si nécessaire : git switch NOM_DE_LA_BRANCHE_PUBLIEE
git rev-parse HEAD
docker compose version
cp .env.production.example .env
chmod 600 .env
nano .env
```

Renseigner toutes les valeurs `CHANGEME`. Le script refusera de continuer si elles sont encore présentes.

### Secrets et dates

```bash
openssl rand -hex 24
openssl rand -hex 32
openssl rand -base64 24
```

- Premier secret : mot de passe PostgreSQL, à reporter **identiquement** dans `POSTGRES_PASSWORD` et dans `DATABASE_URL`. Utiliser l’hexadécimal pour éviter les problèmes d’encodage dans l’URL.
- Deuxième : `JWT_SECRET`, au moins 32 caractères aléatoires.
- Troisième : mot de passe administrateur ; renseigner aussi une vraie adresse `ADMIN_EMAIL`. Laisser `ADMIN_HASH` vide sauf besoin explicite.
- Renseigner les trois dates `EVENT_START_TIME`, `EVENT_END_TIME`, `RESULTS_RELEASE_TIME` au format UTC ISO 8601, avec début < fin ≤ publication. Pour des horaires en Guadeloupe/Martinique (UTC−4), ajouter quatre heures pour obtenir l’UTC ; par exemple 09:00 locale correspond à `13:00:00Z` le même jour.

### SMTP et hCaptcha

Le backend lit `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. Le transport utilise STARTTLS avec `secure: false` : utiliser le port **587**. Un serveur imposant TLS implicite sur 465 demanderait une adaptation du transport.

Configurer un expéditeur autorisé chez le fournisseur SMTP. `noreply@vizyondigital.fr` est un exemple : posséder le domaine ne crée pas une boîte mail. Ajouter dans la zone DNS les enregistrements SPF/DKIM fournis par ce prestataire et une politique DMARC adaptée. Ne pas inventer les valeurs DKIM ni créer un deuxième enregistrement SPF si un existe déjà : mettre à jour l’enregistrement existant selon les instructions du prestataire.

Dans hCaptcha, autoriser `ace.vizyondigital.fr`, puis renseigner `HCAPTCHA_SECRET` et `NEXT_PUBLIC_HCAPTCHA_SITEKEY`. La clé privée reste côté backend ; la sitekey est publique.

Conserver `DISABLE_EMAILS=false` et `AUTO_VERIFY_EMAIL=false` pour la recette complète. Pour un essai supervisé sans emails, les deux peuvent être mis à `true` et les valeurs SMTP inutilisées laissées vides ; cet essai ne valide pas SMTP.

## 6. Démarrer l’application

```bash
cd /opt/ace-website
bash deployment/deploy.sh
```

Le script valide Compose, construit le backend, contrôle sa configuration, construit le frontend, puis démarre les services. Il ne stoppe pas d’abord les conteneurs existants et ne touche pas aux autres projets Docker.

```bash
docker compose ps
curl -fsS http://127.0.0.1:5100/health
curl -I http://127.0.0.1:3100/
docker compose logs --tail=100 backend frontend
```

Le contrôle de santé API est **`/health`**, pas `/api/health`. Les URL `NEXT_PUBLIC_*` sont intégrées au build : les changer exige de reconstruire le frontend. Relancer le script applique les changements de `.env` et reconstruit les images.

## 7. Configurer Nginx et HTTPS

Inspecter d’abord les inclusions et les virtual hosts existants :

```bash
sudo nginx -T
```

Les commandes suivantes supposent une installation Debian/Ubuntu qui inclut `/etc/nginx/sites-enabled/*`. Si la configuration est générée par un outil, utiliser son mécanisme de configuration persistante. Le routage fourni suppose Internet → Nginx hôte → application, sans CDN supplémentaire.

### Première installation du virtual host uniquement

```bash
sudo cp deployment/nginx/ace-vizyondigital.conf /etc/nginx/sites-available/ace-vizyondigital.conf
sudo ln -s /etc/nginx/sites-available/ace-vizyondigital.conf /etc/nginx/sites-enabled/ace-vizyondigital.conf
sudo nginx -t
sudo systemctl reload nginx
```

Ce fichier ne contient initialement que HTTP, pour permettre l’obtention des certificats. Après activation de TLS, **ne pas le recopier aveuglément** lors d’une mise à jour : cela écraserait les ajouts HTTPS de Certbot. Conserver une sauvegarde privée de la configuration Nginx effective.

### Certificat Let's Encrypt

Une fois le DNS correct et les ports 80/443 accessibles :

```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d ace.vizyondigital.fr -d api.vizyondigital.fr --redirect
sudo nginx -t
sudo systemctl reload nginx
sudo certbot renew --dry-run
systemctl list-timers --all
```

Si Certbot est déjà installé par une autre méthode, conserver cette méthode et vérifier la disponibilité du plugin Nginx. Vérifier la présence d’une tâche de renouvellement automatique (timer ou cron). Le mode `--standalone` n’est pas utilisé, car Nginx occupe déjà le port 80. Tester les connexions utilisateurs sur HTTPS : les cookies sont `Secure` en production.

## 8. Validation de production

```bash
curl -I https://ace.vizyondigital.fr/
curl -fsS https://api.vizyondigital.fr/health
curl -i -X OPTIONS https://api.vizyondigital.fr/api/auth/login \
  -H 'Origin: https://ace.vizyondigital.fr' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
docker stats --no-stream
```

Attendus : site accessible en HTTPS, santé API avec `status: "ok"`, origine CORS exactement `https://ace.vizyondigital.fr` et credentials autorisés.

Valider ensuite : connexion administrateur, inscription avec hCaptcha, réception et lien de vérification email, réinitialisation de mot de passe, création/adhésion aux équipes, créneaux, salles et classement selon les dates choisies. Contrôler aussi les autres sites hébergés après ajout du virtual host.

### CTFd : activation ultérieure

Le site peut fonctionner seul avec **tous les paramètres CTFd vides**, comme dans le modèle de production. Le bouton de jeu affiche alors un message de configuration manquante. Les parcours SSO, synchronisation et scores ne sont pas validés dans ce mode.

Lors du déploiement du projet ACE-CTF-Platform, créer le DNS `ctfd`, configurer son HTTPS et renseigner :

```dotenv
NEXT_PUBLIC_CTFD_URL=https://ctfd.vizyondigital.fr
CTFD_API_URL=https://ctfd.vizyondigital.fr
CTFD_API_TOKEN=TOKEN_REEL_CREE_DANS_CTFD
CTFD_URL=https://ctfd.vizyondigital.fr
CTFD_WEBHOOK_URL=https://ctfd.vizyondigital.fr/api/registration-sync/webhook
WEBHOOK_SECRET=SECRET_PARTAGE_ALEATOIRE
```

Configurer le même `JWT_SECRET` et le même `WEBHOOK_SECRET` côté plateforme selon le contrat d’intégration ACE, ainsi que les URL de retour et origines autorisées. Le SSO `/sso/authenticate` et le webhook sont spécifiques : un CTFd standard sans les plugins attendus ne suffit pas. Relancer le déploiement du site, puis tester le parcours complet. Si des utilisateurs/équipes ont été créés avant activation, vérifier et effectuer leur synchronisation avec les outils de la plateforme avant l’événement.

## 9. Exploitation et dépannage

```bash
docker compose ps
docker compose logs -f --tail=100 backend
docker compose logs -f --tail=100 frontend
# Arrêt de cette application seulement ; les volumes sont conservés.
docker compose down
```

| Symptôme | Vérification |
|---|---|
| `address already in use` | 3100/5100 doivent être libres |
| `502 Bad Gateway` | Services sains et réponses sur 3100/5100 ; bonnes cibles Nginx |
| Erreur CORS | Origine publique exacte, sans slash final dans `FRONTEND_URL` |
| Ancienne URL encore appelée | Variables `NEXT_PUBLIC_*`, puis rebuild du frontend |
| Email non reçu | Variables `SMTP_*`, port 587 et expéditeur autorisé |
| Backend refuse de démarrer | Logs : variables obligatoires, dates, JWT ou configuration CTFd partielle |
| Jeu indisponible | Projet CTFd séparé, DNS, certificat et plugins |
| Classement publié trop tôt | Les trois dates d’événement dans `.env` |

### Sauvegarde et mise à jour

Le backend exécute `sequelize.sync({ alter: true })` au démarrage : sauvegarder la base avant toute mise à jour. Pour les noms de base/utilisateur du modèle :

```bash
umask 077
mkdir -p backups
docker compose exec -T postgres pg_dump -U aceuser -d acedb > "backups/ace-$(date +%Y%m%d-%H%M%S).sql"
git rev-parse HEAD
docker image inspect ace-vizyondigital-backend:latest ace-vizyondigital-frontend:latest --format '{{.Id}}'
git pull --ff-only
bash deployment/deploy.sh
```

Conserver les sauvegardes hors du VPS également, ainsi que `.env`, les paramètres du volume `ace-vizyondigital_backend_data` et la configuration Nginx effective. Avant mise à jour, sauvegarder/étiqueter les images si un retour arrière rapide est nécessaire. Le retour à un ancien commit peut demander une restauration de base si son schéma a changé. Ne pas utiliser `down -v` pour un arrêt courant ni de nettoyage Docker global sur ce VPS partagé.

## 10. Vérifications locales et points à confirmer

Vérifications réalisées sur la version adaptée :

- Build TypeScript backend et build Next.js réussis.
- Construction Docker des deux images réussie avec les Dockerfiles du dépôt.
- Validation de Compose et de la syntaxe shell du script.
- Validation du virtual host avec `nginx -t` dans un conteneur Nginx.
- Cinq tests de configuration : démarrage sans CTFd, CTFd partiel, dates invalides, JWT/hCaptcha et SMTP.
- Démarrage des quatre services dans un projet Docker de test isolé, tous sains.
- Réponses du frontend et de l’API, CORS accepté pour le nouveau site et refusé pour un domaine suffixé trompeur, connexion administrateur avec cookie `Secure`.

Les ressources temporaires du test ont été supprimées. Ces tests locaux ne valident pas encore le DNS public, les certificats du VPS, l’envoi SMTP réel, hCaptcha réel ou l’intégration CTFd. Les installations npm signalent également des vulnérabilités dans les dépendances existantes ; leur mise à niveau et leur validation restent à traiter séparément.

Les mentions « ACE 2025 » et les contenus de l’ancienne édition restent à actualiser après confirmation de l’année, des horaires, partenaires et visuels par l’organisation. Le modèle de production exige de renseigner les nouvelles dates afin de ne pas réutiliser les anciennes par défaut.

Pour le retour à l’équipe, consigner le commit déployé, l’OS/version Compose, les résultats des parcours, la mémoire consommée et les éventuelles corrections supplémentaires.
