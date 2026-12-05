#!/bin/sh
# Konteyner/sunucu içinde pilot komutları: ./scripts/pilot.sh kur|kod|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet [argümanlar]
# Örn: docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh kod 05xxxxxxxxx
cd "$(dirname "$0")/.." || exit 1
c="$1"
case "$c" in
  kur|kod|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json "scripts/pilot-$c.ts" "$@" ;;
  *) echo "Kullanım: $0 kur|kod|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet [argümanlar]" >&2; exit 1 ;;
esac
