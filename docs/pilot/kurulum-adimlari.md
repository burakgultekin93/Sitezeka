# Pilot kurulum adımları (sunucu) — PIL-A · 2026-12-05
Hedef: Türkiye'de tek bir VPS (Radore vb.), Docker, kalıcı disk, SQLite, günlük şifreli yedek. **Demo kurulumdan ayrıdır** (ayrı imaj, ayrı veritabanı, seed yok). Mevcut `Dockerfile` / `render.yaml` demo içindir, değişmez.

> **Komut kuralı (tek yol):** sunucuda tüm işler `/opt/sitezeka` içinde `./scripts/pilot.sh <alt komut>` ile yapılır. Betik `docker compose -f docker-compose.pilot.yml --env-file pilot.env` kısmını kendisi ekler (Caddy'deki `${ALAN_ADI}` yalnız `--env-file` ile okunur; elle `docker compose` yazarsanız her komuta eklemeyi unutmayın). Alt komutlar: `baslat` · `baslat-http` · `guncelle` · `log` · `durum` · `kur` · `kod` · `yedek` · `yedek-dogrula` · `yedek-yas` · `gunluk-ozet` · `geri-yukle` · `compose <...>`. Adım adım, Burak için hazırlanmış sürüm: `docs/pilot/radore-kurulum-rehberi.md`.

> Gerçek kişisel veri girilmeden önce: aydınlatma metni avukat onayı (taslak), ERISIM_SIFRE + HTTPS açık, yedek bir kez geri yüklenmiş olmalı (adım 7).

## 0. Önkoşul
- Ubuntu 22.04/24.04 (ya da benzeri), 2 vCPU / 2 GB RAM / 20 GB disk yeter. SSH erişimi.
- Bir alan adı (örn. `yonetim.ornek.com`) ve DNS **A kaydı → sunucu IP**.
- Güvenlik duvarı: yalnız 22, 80, 443 açık (3000 dışarı açılmaz; compose zaten `127.0.0.1`'e bağlar).

## 1. Docker kur
Docker'ın resmi Ubuntu adımları (apt deposu; `get.docker.com` betiği kullanılmaz). Sayfadaki güncel komut farklıysa resmi sayfa esastır (docs.docker.com/engine/install/ubuntu):
```sh
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER   # sonra çıkıp yeniden bağlanın (exit, ssh)
docker compose version
docker ps                       # sudo'suz çalışmalı
```

## 2. Kodu al
```sh
sudo apt-get install -y git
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

`DEMO_MODE=false`, `DATABASE_URL=file:/data/sitezeka.db`, `YEDEK_DIZIN=/data/yedek`, `LOG_DIZIN=/data/log` (hata kaydı, 30 gün), `TZ=Europe/Istanbul` **compose içinde sabittir; `pilot.env`'e yazmayın.** `ANTHROPIC_API_KEY` **koymayın** (AI kapalı; hazır metinler çalışır, veri dışarı gitmez).

## 4. Ayağa kaldır (HTTPS dahil)
**Önce DNS:** `dig +short <alan-adı>` sunucu IP'nizi döndürmeden `baslat` çalıştırmayın. DNS yayılmadan başlatırsanız Caddy sertifikayı alamaz, sürekli yeniden dener ve Let's Encrypt'in hatalı deneme sınırına takılıp bir süre beklemeniz gerekebilir. DNS hazır değilse `./scripts/pilot.sh baslat-http` (Caddy'siz; site yalnız sunucuda `127.0.0.1:3000`'de açılır, dışarıdan görünmez) kullanın; DNS yayılınca `baslat` çalıştırın.
```sh
./scripts/pilot.sh baslat
./scripts/pilot.sh log        # "migration uygulanıyor" + "Ready" görünmeli; Ctrl+C yalnız log ekranını kapatır
./scripts/pilot.sh durum      # sitezeka-pilot ve sitezeka-caddy "running"
```
Açılışta `prisma migrate deploy` çalışır (yalnız eksik migration'ları ekler; veri silmez). Ortam eksikse `[pilot] Ortam hatalı…` yazıp çıkar ve yeniden denemez-döngüye girer: log'a bakın.
Caddy sertifikayı kendisi alır (80/443 açık + DNS hazır olmalı). Tarayıcıdan `https://<alan-adı>` → erişim şifresi sorar → giriş ekranı.

## 5. İlk kurulum (boş veritabanı: site + ilk yönetici)
`pilot:kur` siteyi, blok/daireleri, kalemleri, hesap planını, Nakit Kasa'yı ve ilk YÖNETİCİ kullanıcıyı yazar. Kişisel veri parametreyle verilir (repoda yok).
```sh
./scripts/pilot.sh kur \
  --site "<Site adı>" --il "<İl>" --ilce "<İlçe>" \
  --bloklar 24,18 \
  --aidat "1.250,00" --aidat-yontem sabit --arsa-payi sonra \
  --yonetici-ad "<Ad Soyad>" --yonetici-tel "<05xx xxx xx xx>"
echo $?     # 0 olmalı
```
- `--bloklar 24,18` = blok başına daire sayısı (A, B, …). Tek blok için `--bloklar 24`. Parametre vermezseniz terminalde sorar (`exec -it`).
- Değerlerde boşluk varsa (ad, telefon) tırnak kullanın. Verilmeyen parametreyi terminal sorar (`kur` terminalde etkileşimli çalışır).
- **Aidat tutarı** Türk biçimiyle yazılır; `1.250,00` ve `1250,00` ikisi de aynı (125.000 kuruş) sayılır. Belgelerde tek örnek `1.250,00`.
- **Arsa payı:** varsayılan "sonra girilir" (`--arsa-payi sonra`). `esit` seçerseniz daireler 1/N ile dolu sayılır ve Excel/elle girişteki gerçek arsa payları **sessizce atlanır** — gerçek paylar girilecekse `esit` seçmeyin.
- **Arsa payına göre aidat (Pim 6 için önerilen yol):** `--arsa-payi sonra` verin ve `--aidat` parametresini hiç vermeyin (sabit aidat grubu açılmaz; terminal sorarsa Enter'a basın). Kurulumdan sonra Daireler ekranından daire/malik/arsa paylarını girin, ardından Borçlandır → "Arsa payı" yöntemi ile aylık toplam tutarı dağıtın. **Arsa payı girilmemiş (0) daire varsa borçlandırma ENGELLENİR** ("Arsa payı girilmemiş daire: ..."); kısmi giriş de engellenir, yani girilen dairelere fazla borç yazılmaz. Aynı kural m² yöntemi için de geçerlidir.
- `--aidat-yontem arsa_payi` yalnız `--arsa-payi esit` ile kabul edilir (`sonra` ile verilirse komut hata verir ve hiçbir şey yazmaz). Gerçek paylarda bu yolu kullanmayın; yukarıdaki öneriyi izleyin.
- **Tekrar çalıştırma:** veritabanında zaten site varsa `pilot:kur` REDDEDER ve hiçbir şey yazmaz (`--zorla` yoktur). Kurulum tek işlemdir; yarım kalmaz. Yanlış parametreyle kurulduysa Müdür'e danışın; kendiniz volume'ü silmeyin. (`--ek-site` yalnız bilerek ikinci site içindir; pilotta kullanmayın.)

## 6. Giriş kodu (SMS yok)
Pilotta SMS gönderilmez. Kullanıcı telefonunu yazar; kodu **siz üretip WhatsApp ile iletirsiniz**:
```sh
./scripts/pilot.sh kod 05xxxxxxxxx          # 15 dk geçerli
./scripts/pilot.sh kod 05xxxxxxxxx --dakika 30
```
Kod tek kullanımlıktır, veritabanında düz metin saklanmaz (HMAC), 5 hatalı denemede kilitlenir; yeni kod üretince eskisi düşer. Sakin/diğer kullanıcıları yönetici ekranından (Ayarlar → Kullanıcılar) ekleyin, sonra aynı komutla kod üretin.

## 7. Yedek (günlük) + geri yükleme denemesi
Elle bir yedek:
```sh
./scripts/pilot.sh yedek
./scripts/pilot.sh compose exec web ls -la /data/yedek
```
Yedek = SQLite çevrimiçi anlık görüntü (`VACUUM INTO`, uygulama çalışırken güvenli) → bütünlük denetimi → gzip → AES-256-GCM (parola `YEDEK_PAROLA`). Dosya adı `sitezeka-<UTC damga>.db.gz.enc`. Son 30 gün tutulur (en yeni 7 her durumda kalır).

**Yüklenen dosyalar da yedeklenir:** yönetim planı dosyaları (`<DB klasörü>/yonetim-planlari/…`, pilotta `/data/yonetim-planlari`; `YONETIM_PLANI_KOK` ile değişirse o kök) her yedekte ayrı, aynı zaman damgalı şifreli arşive alınır: `sitezeka-<UTC damga>.dosyalar.enc` (tar + gzip + aynı AES-256-GCM/`YEDEK_PAROLA`; imajdaki `tar` kullanılır). Klasör yoksa/boşsa arşiv üretilmez, yedek yine tamamdır. **İki dosya birlikte** saklanır/silinir; `pilot:yedek-dogrula` arşivi de çözüp dosya sayısını yazar; `pilot:geri-yukle <sitezeka-….db.gz.enc>` yanındaki `.dosyalar.enc` varsa dosyaları da açar (var olan klasör silinmez, `yonetim-planlari.onceki-<damga>` olarak kenara alınır). Uzak kopya (`pilot-uzak-kopya.sh`, `YEDEK_UZAK_KOMUT` kancası) iki dosyayı da gönderir; elle dışarı alırken ikisini de indirin (`ls -t /data/yedek/*.enc | head -2`). Test: `pnpm yedek-dosya:duman`.

**Günlük cron** (**root crontab**: `sudo crontab -e`; docker erişimi ve `/var/log` yazma izni gerekir; tüm cron satırları bu dosyada ve loglar `/var/log/sitezeka-*.log` altındadır; her gece 03:15):
```
15 3 * * * /opt/sitezeka/scripts/pilot.sh yedek >> /var/log/sitezeka-yedek.log 2>&1
```
Betik terminalsiz (cron) çağrıda otomatik `exec -T` kullanır ve kendi klasörüne geçer; ayrıca `cd` gerekmez.
Çıkış kodu: 0 tamam · 1 yedek alınamadı · 2 yedek alındı ama uzak kopya başarısız. Log'u haftalık kontrol edin.

### 7a. Uzak kopya (ŞART — disk kaybı = veri kaybı)
Yedekler zaten AES-256-GCM şifrelidir; ikinci sunucuya güvenmeniz gerekmez (parola yalnız sizde). **Pazartesi ilk iş: aşağıdaki "elle dışarı alma"yı yapın; ilk hafta içinde otomatik kopyayı kurun.**

**Seçenek A (önerilen, imaj değişmez): sunucu cron'u + rsync/SSH.** İkinci bir Türkiye sunucusunda (ya da başka bir VPS) yedek için bir kullanıcı açın.
```sh
# Yedek sunucusunda: kullanici "yedek", klasör /srv/sitezeka-yedek. Ana sunucuda (root) bu iş için ayrı, parolasız anahtar üret:
sudo apt-get install -y rsync   # ana sunucuda yoksa
sudo ssh-keygen -t ed25519 -N "" -f /root/.ssh/sitezeka_yedek -C sitezeka-yedek
sudo cat /root/.ssh/sitezeka_yedek.pub        # çıktıyı yedek sunucusunda ~yedek/.ssh/authorized_keys'e ekleyin
sudo ssh -i /root/.ssh/sitezeka_yedek yedek@yedek.ornek.com true   # parmak izini bir kez onaylayın (StrictHostKeyChecking açık)
# Ana sunucuda: sudo crontab -e   (yedek 03:15'te alınır, kopya 03:40'ta)
40 3 * * * UZAK_HEDEF=yedek@yedek.ornek.com:/srv/sitezeka-yedek/ UZAK_SSH_ANAHTAR=/root/.ssh/sitezeka_yedek /opt/sitezeka/scripts/pilot-uzak-kopya.sh >> /var/log/sitezeka-uzak.log 2>&1
```
`scripts/pilot-uzak-kopya.sh` yalnız tamamlanmış yedek dosyalarını ekler (hedefte var olanı ezmez, silmez; hedefte eskileri siz temizlersiniz, örn. `find /srv/sitezeka-yedek -mtime +90 -delete`). Hata verirse çıkış kodu 1 ve log'a yazar. Daha sıkı güvenlik için yedek sunucusunda anahtarı `restrict,command="rrsync -wo /srv/sitezeka-yedek"` ile kısıtlayın (yalnız yazma).

**Seçenek B: kanca (`YEDEK_UZAK_KOMUT`).** Komut konteyner içinde çalışır; imajda `ssh`/`rsync` yoktur, bu yüzden hazır komut ancak imaj paketi (openssh-client) eklenirse çalışır (Burak onayı gerekir). Dosya yolu `$YEDEK_DOSYA`, adı `$YEDEK_ADI`. Örnekler: `scp -i /data/ssh/anahtar -o StrictHostKeyChecking=yes "$YEDEK_DOSYA" yedek@yedek.ornek.com:/srv/sitezeka-yedek/` · `rsync -a -e "ssh -i /data/ssh/anahtar" "$YEDEK_DOSYA" yedek@yedek.ornek.com:/srv/sitezeka-yedek/` · `rclone copy "$YEDEK_DOSYA" uzak:sitezeka-yedek/`.

**Elle dışarı alma (ilk gün, sonra haftada bir — kendi bilgisayarınızdan).** Önce yeni bir yedek alın, sonra en yenisini doğrudan indirin (sunucuda ara kopya kalmaz):
```sh
ssh <kullanici>@<SUNUCU_IP> '/opt/sitezeka/scripts/pilot.sh yedek'
ssh <kullanici>@<SUNUCU_IP> 'docker exec sitezeka-pilot sh -c "ls -t /data/yedek/*.enc | head -1 | xargs cat"' > sitezeka-son-yedek-$(date +%F).db.gz.enc
ls -l sitezeka-son-yedek-*.db.gz.enc    # boyutu 0 olmamalı
```
İndirdiğiniz dosya şifrelidir; `YEDEK_PAROLA` olmadan açılmaz (parolayı dosyayla aynı yerde saklamayın).

### 7b. Yedek doğrulama (haftalık) ve yedek yaşı
Yedeğin gerçekten açılabildiğini kanıtlar: en son yedeği geçici klasöre çözer, `PRAGMA integrity_check` + tablo sayısı (canlı veritabanıyla karşılaştırır) denetler, geçici dosyayı siler; canlı veriye dokunmaz.
```sh
./scripts/pilot.sh yedek-dogrula        # çıkış 0 tamam · 1 başarısız
./scripts/pilot.sh yedek-yas            # son yedek >26 saat ise UYARI, çıkış 1
```
Cron (root crontab; pazar 04:00 doğrulama, her sabah 07:00 yaş):
```
0 4 * * 0 /opt/sitezeka/scripts/pilot.sh yedek-dogrula >> /var/log/sitezeka-yedek-dogrula.log 2>&1
0 7 * * * /opt/sitezeka/scripts/pilot.sh yedek-yas >> /var/log/sitezeka-yedek-yas.log 2>&1
```
Yedek ya da doğrulama log'unda `UYARI` / `BAŞARISIZ` görürseniz aynı gün müdahale edin (disk dolu mu, `YEDEK_PAROLA` değişti mi, `logs web`).

**Geri yükleme denemesi (kurulumdan sonra bir kez, sonra ayda bir):**
```sh
# 1) deneme: başka bir dosyaya aç ve içeriği say (canlı DB'ye dokunmaz)
./scripts/pilot.sh geri-yukle /data/yedek/<dosya>.enc --hedef /tmp/deneme.db
# 2) gerçek geri yükleme (felaket): önce uygulamayı durdur
./scripts/pilot.sh compose stop web
./scripts/pilot.sh compose run --rm --no-deps web ./scripts/pilot.sh geri-yukle /data/yedek/<dosya>.enc --onayla
./scripts/pilot.sh compose start web
```
`--onayla` olmadan var olan DB ezilmez; ezerken eski dosya `.onceki-<damga>` olarak saklanır. Parola yanlışsa/dosya bozuksa açmayı reddeder.

## 7c. Hata kaydı ve günlük özet
Uygulama, yakalanmamış sayfa/route/server action hatalarını **JSON satırı** olarak hem konteyner çıktısına (`./scripts/pilot.sh log`) hem `/data/log/sitezeka-YYYY-MM-DD.jsonl` dosyasına yazar (günlük dosya, 30 gün tutulur). Alanlar: `zaman` (UTC), `seviye`, `yol` (sorgu atılır; `/d/<davet>` ve uzun sayılar `*`), `kullanici` (rol + kısaltılmış kimlik; ad/telefon yok), `mesaj`, `iz` (hata iz kimliği; ekranda görünen "digest" ile aynıdır), `tur`, `ad`, `konum`. Telefon, TCKN, IBAN, e-posta, oturum jetonu desenleri `[TEL]`, `[TCKN]` vb. ile maskelenir (testli). Not: veritabanı hata metinleri ad/soyad gibi desene uymayan veriyi nadiren içerebilir; log dosyasını paylaşmadan önce göz atın.
```sh
./scripts/pilot.sh gunluk-ozet   # son 24 saat: hata sayısı, en sık 5 hata, yedek yaşı, disk
```
Çıkış kodu 1 = kritik (yedek >26 saat/yok ya da disk >%85); hata sayısı yalnız metne yansır. Cron (root crontab; her sabah 07:30; e-posta/WhatsApp gönderimi sonra eklenecek, şimdilik dosyaya yazar):
```
30 7 * * * /opt/sitezeka/scripts/pilot.sh gunluk-ozet >> /var/log/sitezeka-ozet.log 2>&1
```
Tek bir hatayı izlemek için: `./scripts/pilot.sh compose exec -T web sh -c 'grep "<iz kimliği>" /data/log/*.jsonl'`.

## 7d. Güvenlik başlıkları
Uygulama her yanıtta `Content-Security-Policy` (betikler istek başına nonce ile; `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (kamera/mikrofon/konum kapalı) gönderir; `Strict-Transport-Security` yalnız Caddy'den (HTTPS) gelir. Kontrol: `curl -sI -u x:<ERISIM_SIFRE> https://<alan-adı>/giris`.

## 8. Güncelleme (yeni sürüm)
```sh
cd /opt/sitezeka && ./scripts/pilot.sh yedek && ./scripts/pilot.sh guncelle
```
Veri `sitezeka-data` volume'ünde kalır; migration açılışta uygulanır. **Önce yedek alın.** `./scripts/pilot.sh compose down -v` ve `docker volume rm` **YAPMAYIN** (veriyi siler).

## 9. Sorun giderme
- Açılmıyor / yeniden başlıyor: `./scripts/pilot.sh log` → `[pilot] Ortam hatalı` varsa `pilot.env` eksik.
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

### Yönetici kullanıcı ekleme (KUL-CLI)
`printf '%s\n%s\n' "<telefon>" "<şifre>" | ./scripts/pilot.sh kullanici-ekle --site <siteId> --ad "<Ad Soyad>" --rol YONETICI [--gecici] [--kuru]` (terminalde `printf` yerine komutu yalnız yazın; telefon ve şifre gizli sorulur, argümanla verilmez, geçmişe düşmesin diye `printf` yerine tercih edin).
Telefon kayıtlıysa yeni kullanıcı açılmaz, o siteye rol eklenir; rolü zaten varsa bilgi verilir, değiştirilmez. `--gecici`: ilk girişte şifre değiştirilir; `--kuru`: hiçbir şey yazmaz. Çıktı yalnız kullanıcı/site/rol/yeni|mevcut içerir; iz `pilot:kullanici-ekle` kaynağıyla DenetimIzi'ne yazılır.
