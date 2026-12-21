#!/usr/bin/env bash
# Fase 6 — Deploy multi-empresa em VPS Linux local
#
# Uso (no servidor):
#   bash deploy/atualizar-producao.sh
#   — ou —
#   chmod +x deploy/deploy-vps-local.sh
#   APP_DIR=/opt/lab-protese-saas ./deploy/deploy-vps-local.sh
#
# Pré-requisitos: Node 20+, PostgreSQL, .env configurado (copie deploy/env.vps.example)
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "$APP_DIR"

echo "==> Fase 6 — Deploy multi-empresa"
echo "    Diretório: $APP_DIR"
echo "    SO: $(uname -s) $(uname -m)"

if [[ ! -f .env ]]; then
  echo "ERRO: arquivo .env não encontrado em $APP_DIR"
  echo "Copie: cp deploy/env.vps.example .env && nano .env"
  exit 1
fi

echo ""
echo "==> Dependências..."
# --no-audit/--no-fund: o relatório de CVE/deprecated não é erro e assusta no log.
if [[ -f package-lock.json ]]; then
  npm ci --include=dev --no-audit --no-fund || npm install --include=dev --no-audit --no-fund
else
  npm install --include=dev --no-audit --no-fund
fi
echo "    dependências OK (avisos amarelos de pacote deprecated não param o deploy)"

if [[ ! -f node_modules/tsx/dist/cli.mjs ]]; then
  echo "ERRO: tsx não instalado. Rode: npm install --include=dev"
  exit 1
fi

echo ""
echo "==> Preparação banco legado (single-tenant → multi-empresa)..."
npm run db:preparar-legado

echo ""
echo "==> Schema Postgres (prisma db push)..."
npm run db:push

echo ""
echo "==> Migração multi-tenant (fases 1 + 5)..."
npm run db:migrar-empresa

echo ""
echo "==> Validação VPS (fase 6)..."
npm run vps:validar

echo ""
echo "==> Build produção..."
# O site continua no ar durante o build. A compilação vai para .next-staging.
bash "$APP_DIR/deploy/garantir-swap.sh"
RAM_MB="$(awk '/^MemTotal:/{printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 2048)"
SWAP_MB="$(awk '/^SwapTotal:/{printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 0)"
if [[ -z "${NODE_OPTIONS:-}" ]] || [[ "$NODE_OPTIONS" != *max-old-space-size* ]]; then
  if [[ "$RAM_MB" -lt 2048 ]]; then
    # Precisa de swap; heap maior que a RAM física.
    export NODE_OPTIONS="--max-old-space-size=2304"
  elif [[ "$RAM_MB" -lt 4096 ]]; then
    export NODE_OPTIONS="--max-old-space-size=3072"
  else
    export NODE_OPTIONS="--max-old-space-size=4096"
  fi
fi
BUILD_ID="$(git rev-parse --short HEAD)"
echo "$BUILD_ID" > .build-id
export NEXT_PUBLIC_APP_BUILD_ID="$BUILD_ID"
export NODE_ENV=production
export SKIP_TYPECHECK=1
export CLEAN_NEXT=1
export NEXT_BUILD_WORKERS=1
export NEXT_TELEMETRY_DISABLED=1
export NEXT_DIST_DIR=.next-staging
rm -rf .next-staging
echo "    RAM: ${RAM_MB} MB | Swap: ${SWAP_MB} MB | NODE_OPTIONS=$NODE_OPTIONS"
echo "    SKIP_TYPECHECK=$SKIP_TYPECHECK | CLEAN_NEXT=$CLEAN_NEXT | NEXT_BUILD_WORKERS=$NEXT_BUILD_WORKERS"
echo "    NEXT_DIST_DIR=$NEXT_DIST_DIR — o .next em uso permanece até o build terminar."
free -h 2>/dev/null || true
npm run build
unset NEXT_DIST_DIR
echo "    buildId: $BUILD_ID"

echo ""
echo "==> Pasta de backups..."
BACKUP_DIR="${BACKUP_AUTOMATICO_PATH:-$APP_DIR/backups}"
mkdir -p "$BACKUP_DIR"
chmod 755 "$BACKUP_DIR" 2>/dev/null || true
echo "    $BACKUP_DIR"

echo ""
echo "==> Variáveis de ambiente..."
if [[ -f .env ]] && grep -q '^RESEND_API_KEY=.\+' .env 2>/dev/null; then
  echo "    RESEND_API_KEY: configurada"
else
  echo "    AVISO: RESEND_API_KEY ausente no .env — recuperação de senha por e-mail não funcionará."
fi

echo ""
echo "==> Trocando a versão compilada..."
if [[ ! -f .next-staging/dev-server.cjs ]]; then
  echo "ERRO: build não gerou .next-staging/dev-server.cjs. O site que está no ar permanece."
  exit 1
fi
if command -v pm2 >/dev/null 2>&1; then
  pm2 stop lab-protese lab-protese-whatsapp 2>/dev/null || true
elif systemctl is-active --quiet lab-protese 2>/dev/null; then
  sudo systemctl stop lab-protese
fi
rm -rf .next-anterior
if [[ -d .next ]]; then
  mv .next .next-anterior
fi
mv .next-staging .next
echo "    .next-staging passou a ser .next"

echo ""
echo "==> Reiniciando aplicação..."
if command -v pm2 >/dev/null 2>&1; then
  export APP_DIR
  pm2 delete lab-protese lab-protese-whatsapp 2>/dev/null || true
  pm2 start deploy/ecosystem.config.cjs
  pm2 save
  pm2 status lab-protese lab-protese-whatsapp
elif systemctl is-active --quiet lab-protese 2>/dev/null; then
  sudo systemctl start lab-protese
  sudo systemctl status lab-protese --no-pager || true
else
  echo "PM2/systemd não encontrado. Inicie manualmente:"
  echo "  cd $APP_DIR && NODE_ENV=production HOSTNAME=0.0.0.0 npm run start"
fi
rm -rf .next-anterior

echo ""
echo "==> Nginx sem página de espera"
NGINX_SITE="/etc/nginx/sites-available/denteartlab"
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

echo ""
echo "==> Diagnóstico Socket.IO (aguarde 3s)..."
sleep 3
curl -sf "http://127.0.0.1:${PORT:-3000}/api/health" && echo "" || echo "AVISO: /api/health indisponível — confira se npm run start está ativo."

echo ""
echo "==> Teste de isolamento (opcional)..."
npm run db:testar-isolamento || echo "AVISO: teste de isolamento falhou — revise os logs."

echo ""
echo "Deploy concluído."
echo ""
echo "Acesso: ${NEXT_PUBLIC_APP_URL:-http://SEU_IP:3000}/app/${EMPRESA_SLUG_PADRAO:-denteart}"
echo ""
echo "Cron de backup (recomendado no VPS):"
echo "  0 3 * * * cd $APP_DIR && npm run backup:diario >> /var/log/lab-protese-backup.log 2>&1"
echo ""
echo "Sem HTTPS ainda? Garanta COOKIE_SECURE=false no .env até configurar SSL."
