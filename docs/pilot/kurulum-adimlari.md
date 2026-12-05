# Pilot kurulum adımları (sunucu) — PIL-A · 2026-12-05
Hedef: Türkiye'de tek bir VPS (Radore vb.), Docker, kalıcı disk, SQLite, günlük şifreli yedek. **Demo kurulumdan ayrıdır** (ayrı imaj, ayrı veritabanı, seed yok). Mevcut `Dockerfile` / `render.yaml` demo içindir, değişmez.

> Gerçek kişisel veri girilmeden önce: aydınlatma metni avukat onayı (taslak), ERISIM_SIFRE + HTTPS açık, yedek bir kez geri yüklenmiş olmalı (adım 7).

## 0. Önkoşul
- Ubuntu 22.04/24.04 (ya da benzeri), 2 vCPU / 2 GB RAM / 20 GB disk yeter. SSH erişimi.
- Bir alan adı (örn. `yonetim.ornek.com`) ve DNS **A kaydı → sunucu IP**.
- Güvenlik duvarı: yalnız 22, 80, 443 açık (3000 dışarı açılmaz; compose zaten `127.0.0.1`'e bağlar).

## 1. Docker kur
```sh
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # çık-gir
docker compose version
```

## 2. Kodu al
```sh
sudo mkdir -p /opt/sitezeka && sudo chown $USER /opt/sitezeka
git clone <repo-adresi> /opt/sitezeka && cd /opt/sitezeka
git checkout claude/project-thread-3y2mkz     # pilot dalı (Müdür belirtir)
```

## 3. Ortam dosyası (gizliler)
```sh
cp pilot.env.example pilot.env
nano pilot.env       # hepsini doldur; her biri için: openssl rand -hex 24
chmod 600 pilot.env
```
| Değişken | Anlamı |
|---|---|
| `OTURUM_GIZLI` | oturum imzası (>=16). Yoksa uygulama **başlamaz**. Değişirse herkes çıkış yapar. |
| `ERISIM_SIFRE` | siteyi açan herkese sorulan kapı şifresi (>=8). Yoksa uygulama **başlamaz**. |
| `YEDEK_PAROLA` | yedek şifreleme parolası (>=16). **Sunucu dışında da saklayın**; kaybolursa yedekler açılmaz. |
| `ALAN_ADI` | HTTPS için alan adı (Caddy). |
| `YEDEK_UZAK_KOMUT` | (ileride) uzak kopya komutu; hedef belirlenince doldurulur. |
`DEMO_MODE=false`, `DATABASE_URL=file:/data/sitezeka.db`, `TZ=Europe/Istanbul` compose içinde sabittir. `ANTHROPIC_API_KEY` **koymayın** (AI kapalı; hazır metinler çalışır, veri dışarı gitmez).

## 4. Ayağa kaldır (HTTPS dahil)
```sh
docker compose -f docker-compose.pilot.yml --profile https up -d --build
docker compose -f docker-compose.pilot.yml logs -f web     # "migration uygulanıyor" + "Ready" görünmeli
```
Açılışta `prisma migrate deploy` çalışır (yalnız eksik migration'ları ekler; veri silmez). Ortam eksikse `[pilot] Ortam hatalı…` yazıp çıkar ve yeniden denemez-döngüye girer: log'a bakın.
Caddy sertifikayı kendisi alır (80/443 açık + DNS hazır olmalı). Tarayıcıdan `https://<alan-adı>` → erişim şifresi sorar → giriş ekranı.

## 5. İlk kurulum (boş veritabanı: site + ilk yönetici)
`pilot:kur` siteyi, blok/daireleri, kalemleri, hesap planını, Nakit Kasa'yı ve ilk YÖNETİCİ kullanıcıyı yazar. Kişisel veri parametreyle verilir (repoda yok).
```sh
docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh kur \
  --site "<Site adı>" --il <İl> --ilce <İlçe> \
  --bloklar 24,18 \
  --aidat "1.250,00" --aidat-yontem sabit \
  --yonetici-ad "<Ad Soyad>" --yonetici-tel <05xx xxx xx xx>
```
- `--bloklar 24,18` = blok başına daire sayısı (A, B, …). Tek blok için `--bloklar 24`. Parametre vermezseniz terminalde sorar (`exec -it`).
- **Arsa payı:** varsayılan "sonra girilir" (`--arsa-payi sonra`). `esit` seçerseniz daireler 1/N ile dolu sayılır ve Excel/elle girişteki gerçek arsa payları **sessizce atlanır** — gerçek paylar girilecekse `esit` seçmeyin.
- Aidat yöntemi `arsa_payi` ise `--arsa-payi esit` gerekir (ya da payları girdikten sonra tahakkuk edilir; ayrıntı rapor).
- Aynı veritabanında ikinci kez çalıştırılırsa reddeder (`--ek-site` ile bilerek yeni site).

## 6. Giriş kodu (SMS yok)
Pilotta SMS gönderilmez. Kullanıcı telefonunu yazar; kodu **siz üretip WhatsApp ile iletirsiniz**:
```sh
docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh kod 05xxxxxxxxx          # 15 dk geçerli
docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh kod 05xxxxxxxxx --dakika 30
```
Kod tek kullanımlıktır, veritabanında düz metin saklanmaz (HMAC), 5 hatalı denemede kilitlenir; yeni kod üretince eskisi düşer. Sakin/diğer kullanıcıları yönetici ekranından (Ayarlar → Kullanıcılar) ekleyin, sonra aynı komutla kod üretin.

## 7. Yedek (günlük) + geri yükleme denemesi
Elle bir yedek:
```sh
docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh yedek
docker compose -f docker-compose.pilot.yml exec web ls -la /data/yedek
```
Yedek = SQLite çevrimiçi anlık görüntü (`VACUUM INTO`, uygulama çalışırken güvenli) → bütünlük denetimi → gzip → AES-256-GCM (parola `YEDEK_PAROLA`). Dosya adı `sitezeka-<UTC damga>.db.gz.enc`. Son 30 gün tutulur (en yeni 7 her durumda kalır).

**Günlük cron** (sunucuda `crontab -e`, her gece 03:15):
```
15 3 * * * cd /opt/sitezeka && docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek >> /var/log/sitezeka-yedek.log 2>&1
```
Çıkış kodu: 0 tamam · 1 yedek alınamadı · 2 yedek alındı ama uzak kopya başarısız. Log'u haftalık kontrol edin.

**Uzak kopya (ŞART — disk kaybı = veri kaybı).** Hedef henüz belirlenmedi; belirlenince `pilot.env` içine örn. `YEDEK_UZAK_KOMUT='rclone copy "$YEDEK_DOSYA" uzak:sitezeka-yedek/'` yazın (yedek betiği her yedekten sonra çalıştırır). O zamana kadar yedekleri elle sunucu dışına alın: `docker cp sitezeka-pilot:/data/yedek ./yedek-kopya`.

**Geri yükleme denemesi (kurulumdan sonra bir kez, sonra ayda bir):**
```sh
# 1) deneme: başka bir dosyaya aç ve içeriği say (canlı DB'ye dokunmaz)
docker compose -f docker-compose.pilot.yml exec web ./scripts/pilot.sh geri-yukle /data/yedek/<dosya>.enc --hedef /tmp/deneme.db
# 2) gerçek geri yükleme (felaket): önce uygulamayı durdur
docker compose -f docker-compose.pilot.yml stop web
docker compose -f docker-compose.pilot.yml run --rm --no-deps web ./scripts/pilot.sh geri-yukle /data/yedek/<dosya>.enc --onayla
docker compose -f docker-compose.pilot.yml start web
```
`--onayla` olmadan var olan DB ezilmez; ezerken eski dosya `.onceki-<damga>` olarak saklanır. Parola yanlışsa/dosya bozuksa açmayı reddeder.

## 8. Güncelleme (yeni sürüm)
```sh
cd /opt/sitezeka && git pull && docker compose -f docker-compose.pilot.yml --profile https up -d --build
```
Veri `sitezeka-data` volume'ünde kalır; migration açılışta uygulanır. **Önce yedek alın.** `docker compose down -v` ve `docker volume rm` **YAPMAYIN** (veriyi siler).

## 9. Sorun giderme
- Açılmıyor / yeniden başlıyor: `docker compose -f docker-compose.pilot.yml logs web` → `[pilot] Ortam hatalı` varsa `pilot.env` eksik.
- Tarih yanlış: konteyner `TZ=Europe/Istanbul`; uygulama "bugün"ü İstanbul saatine göre hesaplar ve gece yarısında kendini yeniler (30 sn).
- Giriş kodu "hatalı": telefon numarası aynı mı, kod süresi dolmadı mı, `OTURUM_GIZLI` değişmedi mi? Yeni kod üretin.
- Disk dolu: `docker system df`; eski yedekler otomatik silinir (30 gün).

## Bilinen kısıtlar (pilot)
SQLite tek yazar: 1 site, birkaç eşzamanlı kullanıcı için yeterli; ikinci site ya da gerçek ödeme entegrasyonundan önce PostgreSQL'e geçilir. SMS/e-posta **gitmez** (iletişim ekranı simülasyondur). AI kapalı. `demo sıfırla` ve örnek veri düğmeleri DEMO_MODE=false'ta çalışmaz (kodla engelli).
