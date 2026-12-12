#!/bin/sh
# SUNUCUDA (konteyner dışı, root cron) şifreli yedekleri ikinci bir sunucuya rsync/ssh ile kopyalar. Yeni paket gerekmez (rsync + ssh sunucuda hazır olur).
# Yedekler zaten AES-256-GCM şifreli (YEDEK_PAROLA): hedef sunucuya güvenmek gerekmez. Hedefte yalnız eklenir, silme YAPILMAZ (hedefte saklama süresini siz yönetirsiniz).
#   UZAK_HEDEF=kullanici@yedek.ornek.com:/srv/sitezeka-yedek/   (zorunlu)
#   UZAK_SSH_ANAHTAR=/root/.ssh/sitezeka_yedek                   (isteğe bağlı; parolasız, yalnız bu iş için üretilmiş anahtar)
#   YEDEK_KAYNAK=/var/lib/docker/volumes/sitezeka_sitezeka-data/_data/yedek   (isteğe bağlı; yoksa docker volume inspect ile bulunur)
# Çıkış kodu: 0 tamam · 1 hata. Örnek cron (03:40; yedek 03:15'te alınır):
#   40 3 * * * UZAK_HEDEF=yedek@x.example:/srv/sitezeka-yedek/ UZAK_SSH_ANAHTAR=/root/.ssh/sitezeka_yedek /opt/sitezeka/scripts/pilot-uzak-kopya.sh >> /var/log/sitezeka-uzak.log 2>&1
set -eu
: "${UZAK_HEDEF:?UZAK_HEDEF tanımlı olmalı (kullanici@sunucu:/yol/)}"
kaynak="${YEDEK_KAYNAK:-}"
if [ -z "$kaynak" ]; then
  hacim="${YEDEK_HACIM:-sitezeka_sitezeka-data}"
  kaynak="$(docker volume inspect "$hacim" --format '{{.Mountpoint}}')/yedek"
fi
[ -d "$kaynak" ] || { echo "[uzak-kopya] HATA: kaynak klasör yok: $kaynak" >&2; exit 1; }
ls "$kaynak"/sitezeka-*.db.gz.enc >/dev/null 2>&1 || { echo "[uzak-kopya] HATA: kaynakta yedek dosyası yok: $kaynak" >&2; exit 1; }
ssh_komut="ssh -o BatchMode=yes -o StrictHostKeyChecking=yes${UZAK_SSH_ANAHTAR:+ -i $UZAK_SSH_ANAHTAR}"
# --ignore-existing: hedefteki dosya asla ezilmez (-a izinleri korur: dosyalar 600). DB yedeği ve (varsa) dosya arşivi; yalnız tamamlanmış yedekler (.kismi/.gecici hariç).
rsync -a --ignore-existing --include='sitezeka-*.db.gz.enc' --include='sitezeka-*.dosyalar.enc' --exclude='*' -e "$ssh_komut" "$kaynak"/ "$UZAK_HEDEF"
echo "[uzak-kopya] tamam: $(date -u +%FT%TZ) -> $UZAK_HEDEF"
