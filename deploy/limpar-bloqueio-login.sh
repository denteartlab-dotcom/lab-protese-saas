#!/usr/bin/env bash
# Remove o bloqueio temporário de login (3 senhas erradas / 30 min).
# Uso na VPS: bash deploy/limpar-bloqueio-login.sh
set -euo pipefail

if ! command -v redis-cli >/dev/null 2>&1; then
  echo "ERRO: redis-cli não encontrado. Instale com: sudo apt install redis-server"
  exit 1
fi

if ! redis-cli PING >/dev/null 2>&1; then
  echo "ERRO: Redis não respondeu em 127.0.0.1:6379."
  exit 1
fi

removidos=0
while IFS= read -r chave; do
  [[ -z "$chave" ]] && continue
  redis-cli DEL "$chave" >/dev/null
  removidos=$((removidos + 1))
done < <(redis-cli --scan --pattern "rl:login:*")

echo "Bloqueios temporários de login removidos: ${removidos}"
