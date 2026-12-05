#!/bin/sh
# Pilot konteyner girişi: migration'ları uygula (veriyi silmez), sonra uygulamayı başlat. Ortam eksikse uygulama zaten başlamaz (instrumentation.ts).
set -e
cd /app
: "${DATABASE_URL:?DATABASE_URL tanımlı olmalı (file:/data/sitezeka.db)}"
[ "$DEMO_MODE" = "false" ] || { echo "[pilot] DEMO_MODE=false olmalı; çıkılıyor." >&2; exit 1; }
mkdir -p "$(dirname "${DATABASE_URL#file:}")"
echo "[pilot] migration uygulanıyor: ${DATABASE_URL}"
node_modules/.bin/prisma migrate deploy
cd /app/apps/web
exec node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
