#!/usr/bin/env bash
# =====================================================================
# Cabin Crew — instalação/atualização em servidor com CloudPanel
#
# Pré-requisito: no CloudPanel, o site cabincrew.com.br criado como
# "Node.js Site" (Node 22, App Port 3000).
#
# Rodar logado como o USUÁRIO DO SITE (não como root):
#   ssh cabincrew@IP-DO-SERVIDOR
#   bash ~/htdocs/cabincrew.com.br/deploy/cloudpanel.sh
#
# Ou, como root no console da Hostinger, em uma linha:
#   su - cabincrew -c "SB_URL=https://xxxx.supabase.co SB_KEY=sb_publishable_... bash <(curl -fsSL https://raw.githubusercontent.com/eretzmarketing/cabincrew/main/deploy/cloudpanel.sh)"
#
# Rodar de novo atualiza o site.
# =====================================================================
set -euo pipefail

PASTA="$HOME/htdocs/cabincrew.com.br"
REPO="https://github.com/eretzmarketing/cabincrew.git"
PORTA="${PORTA:-3000}"
DOMINIO="cabincrew.com.br"

if [ "$(id -u)" = "0" ]; then
  echo "Rode como o usuário do site (ex.: cabincrew), não como root."; exit 1
fi

# Node instalado pelo CloudPanel (nvm do usuário do site)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
NODE_MAJOR="$(node -v 2>/dev/null | cut -d. -f1 | tr -d v || echo 0)"
if [ "${NODE_MAJOR:-0}" -lt 20 ]; then
  echo "Node.js 20+ não encontrado. Crie o site como 'Node.js Site' (Node 22) no CloudPanel."; exit 1
fi

cd "$PASTA"

# Código: sempre a versão mais recente do GitHub (funciona com a pasta vazia ou não)
echo "==> Baixando a versão mais recente do GitHub"
if [ ! -d .git ]; then
  git init -q
  git remote add origin "$REPO"
fi
git fetch -q --depth 1 origin main
git reset -q --hard FETCH_HEAD

if [ ! -f .env.local ]; then
  echo "==> Configurando variáveis (Supabase › Project Settings › API)"
  # Podem vir prontas no comando (SB_URL=... SB_KEY=... bash cloudpanel.sh)
  [ -n "${SB_URL:-}" ] || read -rp "Project URL do Supabase (https://xxxx.supabase.co): " SB_URL
  [ -n "${SB_KEY:-}" ] || read -rp "Publishable key do Supabase (sb_publishable_...): " SB_KEY
  printf 'NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\nNEXT_PUBLIC_SITE_URL=https://%s\n' \
    "$SB_URL" "$SB_KEY" "$DOMINIO" > .env.local
  chmod 600 .env.local
fi

echo "==> Instalando dependências e compilando"
npm ci
npm run build

echo "==> Iniciando com PM2 na porta $PORTA"
command -v pm2 >/dev/null || npm install -g pm2
if pm2 describe cabincrew >/dev/null 2>&1; then
  pm2 reload cabincrew --update-env
else
  pm2 start npm --name cabincrew -- start -- -p "$PORTA"
fi
pm2 save

# Volta sozinho depois de reiniciar o servidor
LINHA="@reboot . $NVM_DIR/nvm.sh && pm2 resurrect"
# Loja: confere as entregas no SuperFrete às 9h, 14h e 19h (horário de Brasília)
LINHA_RASTREIO="23 9,14,19 * * * . $NVM_DIR/nvm.sh && PORTA=$PORTA node $PASTA/scripts/rastreio-loja.mjs >> $HOME/rastreio-loja.log 2>&1; tail -n 500 $HOME/rastreio-loja.log > $HOME/rastreio-loja.tmp && mv $HOME/rastreio-loja.tmp $HOME/rastreio-loja.log"
# Lembretes para quem parou de estudar: de hora em hora, das 9h às 19h (liga/desliga em Admin › Lembretes)
LINHA_LEMBRETES="37 9-19 * * * . $NVM_DIR/nvm.sh && PORTA=$PORTA node $PASTA/scripts/lembretes.mjs >> $HOME/lembretes.log 2>&1; tail -n 500 $HOME/lembretes.log > $HOME/lembretes.tmp && mv $HOME/lembretes.tmp $HOME/lembretes.log"
{ crontab -l 2>/dev/null | grep -v "pm2 resurrect" | grep -v "rastreio-loja" | grep -v "lembretes.mjs" || true
  echo "CRON_TZ=America/Sao_Paulo"; echo "$LINHA"; echo "$LINHA_RASTREIO"; echo "$LINHA_LEMBRETES"
} | awk '!(/^CRON_TZ=/ && seen++)' | crontab - || echo "Aviso: não foi possível agendar as tarefas automáticas (crontab)."

echo
echo "Pronto! Teste em https://$DOMINIO"
echo "Ver erros: pm2 logs cabincrew"
