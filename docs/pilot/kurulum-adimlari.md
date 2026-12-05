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
| `YEDEK_UZAK_KOMUT` | (isteğe bağlı) her yedekten sonra konteyner İÇİNDE çalışan kanca. Konteynerde `ssh`/`rsync` yoktur; önerilen yol bölüm 7a'daki sunucu cron'udur. |
| `YEDEK_SAKLA_GUN` | yerel yedek saklama süresi (varsayılan 30). |
| `LOG_DIZIN` | hata kaydı klasörü (compose'ta `/data/log`, 30 gün). |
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

### 7a. Uzak kopya (ŞART — disk kaybı = veri kaybı)
Yedekler zaten AES-256-GCM şifrelidir; ikinci sunucuya güvenmeniz gerekmez (parola yalnız sizde). **Pazartesi ilk iş: aşağıdaki "elle dışarı alma"yı yapın; ilk hafta içinde otomatik kopyayı kurun.**

**Seçenek A (önerilen, imaj değişmez): sunucu cron'u + rsync/SSH.** İkinci bir Türkiye sunucusunda (ya da başka bir VPS) yedek için bir kullanıcı açın.
```sh
# Yedek sunucusunda: kullanici "yedek", klasör /srv/sitezeka-yedek. Ana sunucuda (root) bu iş için ayrı, parolasız anahtar üret:
sudo ssh-keygen -t ed25519 -N "" -f /root/.ssh/sitezeka_yedek -C sitezeka-yedek
sudo cat /root/.ssh/sitezeka_yedek.pub        # çıktıyı yedek sunucusunda ~yedek/.ssh/authorized_keys'e ekleyin
sudo ssh -i /root/.ssh/sitezeka_yedek yedek@yedek.ornek.com true   # parmak izini bir kez onaylayın (StrictHostKeyChecking açık)
# Ana sunucuda: root crontab -e   (yedek 03:15'te alınır, kopya 03:40'ta)
40 3 * * * UZAK_HEDEF=yedek@yedek.ornek.com:/srv/sitezeka-yedek/ UZAK_SSH_ANAHTAR=/root/.ssh/sitezeka_yedek /opt/sitezeka/scripts/pilot-uzak-kopya.sh >> /var/log/sitezeka-uzak.log 2>&1
```
`scripts/pilot-uzak-kopya.sh` yalnız tamamlanmış yedek dosyalarını ekler (hedefte var olanı ezmez, silmez; hedefte eskileri siz temizlersiniz, örn. `find /srv/sitezeka-yedek -mtime +90 -delete`). Hata verirse çıkış kodu 1 ve log'a yazar. Daha sıkı güvenlik için yedek sunucusunda anahtarı `restrict,command="rrsync -wo /srv/sitezeka-yedek"` ile kısıtlayın (yalnız yazma).

**Seçenek B: kanca (`YEDEK_UZAK_KOMUT`).** Komut konteyner içinde çalışır; imajda `ssh`/`rsync` yoktur, bu yüzden hazır komut ancak imaj paketi (openssh-client) eklenirse çalışır (Burak onayı gerekir). Dosya yolu `$YEDEK_DOSYA`, adı `$YEDEK_ADI`. Örnekler: `scp -i /data/ssh/anahtar -o StrictHostKeyChecking=yes "$YEDEK_DOSYA" yedek@yedek.ornek.com:/srv/sitezeka-yedek/` · `rsync -a -e "ssh -i /data/ssh/anahtar" "$YEDEK_DOSYA" yedek@yedek.ornek.com:/srv/sitezeka-yedek/` · `rclone copy "$YEDEK_DOSYA" uzak:sitezeka-yedek/`.

**Elle dışarı alma (ilk gün, sonra haftada bir — kendi bilgisayarınızdan).**
```sh
# Sunucuda: yeni bir yedek al ve konteynerden sunucu klasörüne çıkar
docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek
docker cp sitezeka-pilot:/data/yedek ./yedek-kopya
# Kendi bilgisayarınızdan indirin (SSH ile):
scp -r kullanici@SUNUCU_IP:/opt/sitezeka/yedek-kopya ./sitezeka-yedek-$(date +%F)
# ya da tek satır: sunucudaki en yeni yedeği doğrudan indir
ssh kullanici@SUNUCU_IP 'docker exec sitezeka-pilot sh -c "ls -t /data/yedek/*.enc | head -1 | xargs cat"' > sitezeka-son-yedek.db.gz.enc
```
İndirdiğiniz dosya şifrelidir; `YEDEK_PAROLA` olmadan açılmaz (parolayı dosyayla aynı yerde saklamayın). Sunucudaki `./yedek-kopya` kopyasını indirdikten sonra silin.

### 7b. Yedek doğrulama (haftalık) ve yedek yaşı
Yedeğin gerçekten açılabildiğini kanıtlar: en son yedeği geçici klasöre çözer, `PRAGMA integrity_check` + tablo sayısı (canlı veritabanıyla karşılaştırır) denetler, geçici dosyayı siler; canlı veriye dokunmaz.
```sh
docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek-dogrula        # çıkış 0 tamam · 1 başarısız
docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek-yas            # son yedek >26 saat ise UYARI, çıkış 1
```
Cron (sunucu; pazar 04:00 doğrulama, her sabah 07:00 yaş):
```
0 4 * * 0 cd /opt/sitezeka && docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek-dogrula >> /var/log/sitezeka-yedek-dogrula.log 2>&1
0 7 * * * cd /opt/sitezeka && docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh yedek-yas >> /var/log/sitezeka-yedek-yas.log 2>&1
```
Yedek ya da doğrulama log'unda `UYARI` / `BAŞARISIZ` görürseniz aynı gün müdahale edin (disk dolu mu, `YEDEK_PAROLA` değişti mi, `logs web`).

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

## 7c. Hata kaydı ve günlük özet
Uygulama, yakalanmamış sayfa/route/server action hatalarını **JSON satırı** olarak hem konteyner çıktısına (`docker compose logs web`) hem `/data/log/sitezeka-YYYY-MM-DD.jsonl` dosyasına yazar (günlük dosya, 30 gün tutulur). Alanlar: `zaman` (UTC), `seviye`, `yol` (sorgu atılır; `/d/<davet>` ve uzun sayılar `*`), `kullanici` (rol + kısaltılmış kimlik; ad/telefon yok), `mesaj`, `iz` (hata iz kimliği; ekranda görünen "digest" ile aynıdır), `tur`, `ad`, `konum`. Telefon, TCKN, IBAN, e-posta, oturum jetonu desenleri `[TEL]`, `[TCKN]` vb. ile maskelenir (testli). Not: veritabanı hata metinleri ad/soyad gibi desene uymayan veriyi nadiren içerebilir; log dosyasını paylaşmadan önce göz atın.
```sh
docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh gunluk-ozet   # son 24 saat: hata sayısı, en sık 5 hata, yedek yaşı, disk
```
Çıkış kodu 1 = kritik (yedek >26 saat/yok ya da disk >%85); hata sayısı yalnız metne yansır. Cron (her sabah 07:30; e-posta/WhatsApp gönderimi sonra eklenecek, şimdilik dosyaya yazar):
```
30 7 * * * cd /opt/sitezeka && docker compose -f docker-compose.pilot.yml exec -T web ./scripts/pilot.sh gunluk-ozet >> /var/log/sitezeka-ozet.log 2>&1
```
Tek bir hatayı izlemek için: `docker compose -f docker-compose.pilot.yml exec -T web sh -c 'grep "<iz kimliği>" /data/log/*.jsonl'`.

## 7d. Güvenlik başlıkları
Uygulama her yanıtta `Content-Security-Policy` (betikler istek başına nonce ile; `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (kamera/mikrofon/konum kapalı) gönderir; `Strict-Transport-Security` yalnız Caddy'den (HTTPS) gelir. Kontrol: `curl -sI -u x:<ERISIM_SIFRE> https://<alan-adı>/giris`.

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

## Pazartesi KULLANMA listesi (pilot, gerçek veri)
- **İletişim ekranı (SMS/e-posta):** simülasyondur, kimseye gitmez; "gönderildi" görünmesi gerçek gönderim demek değildir. Duyuruyu WhatsApp/elle iletin.
- **Sakin daveti (Ayarlar → Davet) ve sakin portalı:** pilotta sakinlere açmayın; davet bağlantısı/OTP SMS'i gitmez. Yalnız yönetici (ve gerekirse kurul) giriş yapar.
- **AI anahtarı:** `ANTHROPIC_API_KEY` koymayın (veri dışarı gitmez; asistan hazır cevaplarla çalışır).
- Demo düğmeleri (demo sıfırla, örnek ekstre/veri) zaten kapalıdır.
- Aydınlatma/KVKK metinleri TASLAK'tır; sakinlere göstermeyin.

## Bilinen kısıtlar (pilot)
SQLite tek yazar: 1 site, birkaç eşzamanlı kullanıcı için yeterli; ikinci site ya da gerçek ödeme entegrasyonundan önce PostgreSQL'e geçilir. SMS/e-posta **gitmez** (iletişim ekranı simülasyondur). AI kapalı. `demo sıfırla` ve örnek veri düğmeleri DEMO_MODE=false'ta çalışmaz (kodla engelli).
