#!/bin/sh
# SiteZeka pilot: TEK giriş noktası. Sunucuda (konteyner dışı) ve konteyner içinde aynı komutlar çalışır.
#
# SUNUCUDA (docker + pilot.env gerekir; compose dosyası/--env-file/exec -T işini bu betik yapar):
#   ./scripts/pilot.sh baslat           HTTPS dahil derle + başlat (DNS A kaydı sunucuya yayılmış OLMALI)
#   ./scripts/pilot.sh baslat-http      Caddy'siz başlat (yalnız 127.0.0.1:3000; DNS hazır değilken)
#   ./scripts/pilot.sh guncelle         git pull (yalnız ileri sarma) + baslat. ÖNCE yedek alın.
#   ./scripts/pilot.sh log              web logunu izle (Ctrl+C çıkar; konteyner çalışmaya devam eder)
#   ./scripts/pilot.sh durum            konteyner durumu
#   ./scripts/pilot.sh platform-yonetici --eposta <e-posta> --ad <ad>   ilk platform yöneticisi (şifre gizli sorulur, TOTP sırrı bir kez basılır)
#   ./scripts/pilot.sh kur|kod|sifre|kullanici-ekle|aktar|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet|vade-fisle|yk-onarim|fis-onarim|devir-onarim|rapor-teshis|platform-yonetici|site-sifirla [argümanlar]   (web konteynerinde çalışır)
#   ./scripts/pilot.sh sifre --telefon <tel> | --eposta <e> [--gecici]   kullanıcıya şifre belirle (terminalde gizli sorulur; --gecici: ilk girişte değiştirmeli)
#   ./scripts/pilot.sh kullanici-ekle --site <siteId> --ad "<Ad Soyad>" --rol YONETICI [--gecici] [--kuru]   kullanıcı ekle; telefon+şifre stdin'den (satır 1/2; terminalde gizli sorulur)
#   ./scripts/pilot.sh aktar --site <siteId|ad> --tur daireler|kisiler --dosya <yol> [--uygula]   Excel/CSV aktarımı; varsayılan KURU ÇALIŞMA (yalnız sayılar), --uygula yazar. Dosya konteynerde okunabilir olmalı (örn. /data/aktar/x.xlsx)
#   ./scripts/pilot.sh vade-fisle   vadesi gelen tahakkukların muhasebe fişini keser (idempotent; günlük cron: 10 0 * * * /opt/sitezeka/scripts/pilot.sh vade-fisle >> /var/log/sitezeka-vade-fisle.log 2>&1)
#   ./scripts/pilot.sh yk-onarim [--uygula] [--site <ad|id>]   YK-B veri onarımı; varsayılan KURU ÇALIŞMA (yalnız sayılar). ÖNCE yedek. Kayıt silinmez (ters fiş), ikinci çalıştırma iş yapmaz
#   ./scripts/pilot.sh devir-onarim [--uygula] [--site <ad|id>]   RP-7/RP4-1: açılış (devir) bakiyesini hesap motoruna işler (Tahakkuk DEVIR / Odeme kaynak DEVIR; yeni fiş yok); varsayılan KURU ÇALIŞMA (yalnız sayılar; işlem denenir ve geri alınır). ÖNCE yedek. Kayıt silinmez, DenetimIzi'ne yazar, idempotent
#   ./scripts/pilot.sh fis-onarim [--uygula] [--site <ad|id>]   RP4-2: fişsiz kalmış banka tahsilatı / fatura giderini muhasebeye bağlar; varsayılan KURU ÇALIŞMA (yalnız sayılar). ÖNCE yedek. Kayıt silinmez, DenetimIzi'ne yazar, idempotent
#   ./scripts/pilot.sh rapor-teshis [--site <id>]   RP4-6: salt-okur rapor teşhisi (defter = motor, fişsiz kayıt, siteId kontrolü); yalnız sayı yazar; çıkış 2 = [FARK] var
#   ./scripts/pilot.sh site-sifirla --site <id> [--kasa-tanim-koru false] [--ayar-koru false] [--tedarikci-koru false] [--denetim-izi-koru]   SIF-1: tek sitenin İŞLEM verisini sıfırlar (daire yapısı, kişiler, kullanıcılar, hesap planı, KVKK kayıtları KALIR). Varsayılan KURU ÇALIŞMA (yalnız sayılar; silme denenir ve geri alınır). Uygulamak: --uygula --onay "<site adı birebir>" (üçü birlikte). KALICI, İZ BIRAKMAZ; önce şifreli yedek (başarısızsa silinmez)
#   ./scripts/pilot.sh compose <argümanlar>   herhangi bir docker compose komutu (örn. compose stop web, compose restart caddy)
# KONTEYNER İÇİNDE (docker exec/compose run ile çağrılır): yalnız kur|kod|yedek|... alt komutları.
# Cron örneği (root): 15 3 * * * /opt/sitezeka/scripts/pilot.sh yedek >> /var/log/sitezeka-yedek.log 2>&1
cd "$(dirname "$0")/.." || exit 1
c="${1:-}"
ICERIDE=0
{ [ -f /.dockerenv ] || [ -n "${PILOT_KONTEYNER:-}" ]; } && ICERIDE=1

if [ "$ICERIDE" = 1 ]; then
  case "$c" in
    kur|kod|sifre|kullanici-ekle|aktar|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet|vade-fisle) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json "scripts/pilot-$c.ts" "$@" ;;
    yk-onarim) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/yk-onarim.ts "$@" ;;
    fis-onarim) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/fis-onarim.ts "$@" ;;
    devir-onarim) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/devir-onarim.ts "$@" ;;
    rapor-teshis) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts "$@" ;;
    site-sifirla) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/site-sifirla.ts "$@" ;;
    platform-yonetici) shift; exec node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/platform-yonetici.ts "$@" ;;
    *) echo "Kullanım (konteyner içi): $0 kur|kod|sifre|kullanici-ekle|aktar|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet|vade-fisle|yk-onarim|fis-onarim|devir-onarim|rapor-teshis|platform-yonetici|site-sifirla [argümanlar]" >&2; exit 1 ;;
  esac
fi

# ---- sunucu (konteyner dışı)
command -v docker >/dev/null 2>&1 || { echo "[pilot] docker bulunamadı. Docker kurulu mu, kullanıcı docker grubunda mı (çıkıp girin)?" >&2; exit 1; }
[ -f pilot.env ] || { echo "[pilot] pilot.env yok. Önce: cp pilot.env.example pilot.env ve değerleri doldurun." >&2; exit 1; }
dc() { docker compose -f docker-compose.pilot.yml --env-file pilot.env "$@"; }
case "$c" in
  baslat) dc --profile https up -d --build ;;
  baslat-http) dc up -d --build ;;
  guncelle) git pull --ff-only && dc --profile https up -d --build ;;
  log) dc logs -f --tail=100 web ;;
  durum) dc --profile https ps ;;
  compose) shift; dc --profile https "$@" ;;
  kur|kod|sifre|kullanici-ekle|aktar|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet|vade-fisle|yk-onarim|fis-onarim|devir-onarim|rapor-teshis|platform-yonetici|site-sifirla)
    shift
    t=""; [ -t 0 ] || t="-T"   # cron/ssh komutu gibi terminalsiz çağrıda TTY istenmez; etkileşimli kur için terminal gerekir
    dc exec $t web ./scripts/pilot.sh "$c" "$@" ;;
  *) echo "Kullanım: $0 baslat|baslat-http|guncelle|log|durum|compose ...|kur|kod|sifre|kullanici-ekle|aktar|yedek|geri-yukle|yedek-dogrula|yedek-yas|gunluk-ozet|vade-fisle|yk-onarim|fis-onarim|devir-onarim|rapor-teshis|platform-yonetici|site-sifirla [argümanlar]" >&2; exit 1 ;;
esac
