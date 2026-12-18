#!/usr/bin/env bash
# Atualiza produção no VPS em um único comando (git + dependências + build + PM2).
#
# Uso:
#   cd /opt/lab-protese-saas
#   bash deploy/atualizar-producao.sh
#
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "$APP_DIR"

echo "==> Atualizar produção em $APP_DIR"

if [[ ! -d .git ]]; then
  echo "ERRO: pasta não é um repositório git."
  exit 1
fi

echo "==> Git fetch + sincronizar main"
git fetch origin main
git checkout -- deploy/deploy-vps-local.sh deploy/atualizar-producao.sh 2>/dev/null || true
if git pull --ff-only origin main 2>/dev/null; then
  echo "    git pull OK"
else
  echo "    git pull bloqueado — reset para origin/main"
  git reset --hard origin/main
fi
echo "    HEAD: $(git log -1 --oneline)"

chmod +x deploy/deploy-vps-local.sh deploy/atualizar-producao.sh 2>/dev/null || true

APP_DIR="$APP_DIR" bash deploy/deploy-vps-local.sh

# A página "Sistema iniciando" fica no Nginx já instalado no servidor.
# A configuração do repositório encaminha direto para o login.
NGINX_SITE="/etc/nginx/sites-available/denteartlab"
echo ""
echo "==> Nginx sem página de espera"
# Certificado de origem do Cloudflare vem primeiro. Um Let's Encrypt
# antigo no disco não pode substituir o proxy que o Cloudflare já usa.
if [[ -f /etc/ssl/cloudflare/denteartlab.pem ]]; then
  echo "    Certificado Cloudflare — HTTPS 443"
  sudo cp "$APP_DIR/deploy/nginx-denteartlab-cloudflare-origin.conf" "$NGINX_SITE"
elif [[ -f /etc/letsencrypt/live/denteartlab.com.br/fullchain.pem ]]; then
  echo "    Certificado Let's Encrypt — HTTPS 443"
  sudo cp "$APP_DIR/deploy/nginx-denteartlab.conf" "$NGINX_SITE"
else
  echo "    AVISO: nenhum certificado HTTPS encontrado — Nginx não foi trocado."
fi
if [[ -f /etc/ssl/cloudflare/denteartlab.pem || -f /etc/letsencrypt/live/denteartlab.com.br/fullchain.pem ]]; then
  sudo ln -sf "$NGINX_SITE" /etc/nginx/sites-enabled/denteartlab
  sudo nginx -t
  sudo systemctl reload nginx
  echo "    Nginx recarregado. O site abre direto no login."
fi
