#!/usr/bin/env bash
# Run as the deployment user: bash deployment/deploy.sh
# Nginx/DNS/TLS setup is documented in DEPLOIEMENT-VIZYONDIGITAL.md.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if [[ ! -f .env ]]; then
    cp .env.production.example .env
    chmod 600 .env
    printf '%s\n' '.env créé : renseignez les secrets, SMTP, hCaptcha et dates, puis relancez.'
    exit 1
fi

if grep -Eq '^[[:space:]]*[^#[:space:]][^=]*=.*CHANGEME' .env; then
    printf '%s\n' 'Complétez toutes les valeurs CHANGEME de .env avant le déploiement.' >&2
    exit 1
fi

docker compose version
docker compose config --quiet
# Build sequentially to limit memory peaks on the shared VPS.
docker compose build backend
docker compose run --rm --no-deps backend node -e "require('./dist/config/env').validateEnv()"
docker compose build frontend
docker compose up -d --wait --wait-timeout 180
docker compose ps
curl --fail --silent --show-error http://127.0.0.1:5100/health
curl --fail --silent --show-error --output /dev/null http://127.0.0.1:3100/
printf '\n%s\n' \
    'Services ACE démarrés sur 127.0.0.1:3100 et 127.0.0.1:5100.' \
    'Configurer DNS, Nginx et HTTPS selon DEPLOIEMENT-VIZYONDIGITAL.md.' \
    'Site : https://ace.vizyondigital.fr — API : https://api.vizyondigital.fr/health'
