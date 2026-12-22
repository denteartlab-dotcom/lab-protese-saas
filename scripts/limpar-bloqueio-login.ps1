# Limpa o bloqueio temporário de login na VPS (3 senhas erradas / 30 min).
# Uso no PowerShell:
#   .\scripts\limpar-bloqueio-login.ps1
#
# Destino SSH: variável VPS_SSH, senão root@187.127.40.175
# O SSH pede a senha da VPS. Não use pipe: a senha precisa do teclado.

$ErrorActionPreference = "Stop"

$alvo = $env:VPS_SSH
if ([string]::IsNullOrWhiteSpace($alvo)) {
  $alvo = "root@187.127.40.175"
}

$remoto = 'mapfile -t ks < <(redis-cli --scan --pattern "rl:login:*"); n=${#ks[@]}; if (( n > 0 )); then redis-cli DEL "${ks[@]}" >/dev/null; fi; echo Bloqueios temporarios de login removidos: $n'

Write-Host "Limpando bloqueio de login em $alvo ..."
Write-Host "Se pedir, digite a senha da VPS."
ssh -t -o StrictHostKeyChecking=accept-new $alvo "bash -lc `"$remoto`""
if ($LASTEXITCODE -ne 0) {
  Write-Host "Falhou. Se o usuario SSH nao for root, defina antes:"
  Write-Host '  $env:VPS_SSH = "usuario@187.127.40.175"'
  Write-Host "Depois rode de novo: .\scripts\limpar-bloqueio-login.ps1"
  exit $LASTEXITCODE
}
