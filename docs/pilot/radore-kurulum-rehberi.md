# Radore kurulum rehberi (pilot, Burak'ın takip listesi)

> Kişisel takip içindir. Komutlar `docs/pilot/kurulum-adimlari.md` ile aynıdır (iki belge birlikte güncellenir).
> **Tek komut yolu:** adım 5'ten sonra sunucuda her şey `/opt/sitezeka` içinde `./scripts/pilot.sh <alt komut>` ile yapılır. Betik `docker compose -f docker-compose.pilot.yml --env-file pilot.env` kısmını kendisi ekler; `docker compose ...` elle yazmayın.
> `<...>` yer tutucudur. Gerçek IP, şifre, telefon, parola bu dosyaya ve sohbete **yazılmaz**.

Yer tutucular: `<SUNUCU_IP>` (panel IP'si), `<alan-adi>` (ör. `ornek.com`), `<kullanici>` (sunucu kullanıcınız), `<site adı>`, `<il>`, `<ilçe>`, `<bloklar>`, `<aidat>`, `<yönetici ad soyad>`, `<05xx ...>`.

---

## 0. Sipariş

1. Radore **Disk-Advance**: 2 Core / 4 GB / 200 GB NVMe (liste yaklaşık 17 USD/ay; KDV durumu teyit edilmeli). İşletim sistemi: **Ubuntu 24.04**.
2. Siparişten önce satıştan **yazılı** cevap alın: KVKK veri işleyen sözleşmesi (metni isteyin); snapshot/yedek ücreti; fiyatın KDV hariç olup olmadığı; hesap açılış süresi (aynı gün mü); ISO 27001 kapsamı.
3. Root bilgisini şifre yöneticisine kaydedin. Şifreyi kimseyle ve sohbete paylaşmayın.

✅ Panelde sunucu "çalışıyor" görünür ve IP adresi listelenir.
⛔ Takılırsan Müdür'e şunu yapıştır: "Radore sipariş adımında takıldım. Ekran metni: <metin>. Şifre/IP yapıştırmıyorum."

---

## 1. İlk bağlantı ve güncelleme

```sh
ssh root@<SUNUCU_IP>
apt update && apt upgrade -y
reboot
```
Yeniden başlatmadan 1-2 dakika sonra `ssh root@<SUNUCU_IP>` ile tekrar bağlanın.

✅ `cat /etc/os-release` çıktısı `Ubuntu 24.04` içerir; `apt upgrade` hatasız biter.
⛔ Takılırsan Müdür'e şunu yapıştır: "apt güncellemesinde hata: <metin>."

---

## 2. Güvenlik

**2a. Kullanıcı oluşturma (root'tan):** Ad/telefon alanlarını boş bırakın.
```sh
adduser <kullanici>
usermod -aG sudo <kullanici>
```

**2b. SSH anahtarı (Mac Terminal'den):**
```sh
ssh-keygen -t ed25519 -C "sitezeka-pilot-mac"
ssh-copy-id -i ~/.ssh/id_ed25519.pub <kullanici>@<SUNUCU_IP>
ssh <kullanici>@<SUNUCU_IP>
```
`~/.ssh/id_ed25519` zaten varsa `ssh-keygen` sırasında başka bir ad verin. Anahtara parola koyun ve şifre yöneticisine kaydedin.

**2c. Parola ile girişi kapatma (YALNIZ anahtarla girişi VE `sudo -v` komutunun çalıştığını doğruladıktan sonra):** Açık oturumu kapatmayın; yeni bir terminal sekmesinde `ssh <kullanici>@<SUNUCU_IP>` ile girebildiğinizi görmeden bu oturumu bırakmayın.
```sh
sudo nano /etc/ssh/sshd_config
```
Şu iki satırı ayarlayın: `PasswordAuthentication no` ve `PermitRootLogin no`. Ubuntu 24.04 bulut kurulumlarında `/etc/ssh/sshd_config.d/` altındaki dosyalar (ör. `50-cloud-init.conf`) bu ayarı ezebilir; aşağıdaki doğrulama `yes` gösterirse o dosyadaki `PasswordAuthentication yes` satırını `no` yapın. Kaydedip:
```sh
sudo sshd -t && sudo systemctl restart ssh
```

**2d. Güvenlik duvarı (22'yi açmadan etkinleştirmeyin):**
```sh
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```
3000 portu açılmaz.

**2e. Otomatik güvenlik güncellemeleri:**
```sh
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```
Açılan soruda "Yes" seçin.

**2f. fail2ban:**
```sh
sudo apt install -y fail2ban
sudo systemctl enable --now fail2ban
sudo fail2ban-client status sshd
```

✅ `sudo ufw status` 22, 80, 443 için ALLOW gösterir, 3000 yoktur. `sudo sshd -T | grep -E 'passwordauthentication|permitrootlogin'` çıktısı `no` değerlerini gösterir. `fail2ban-client status sshd` hata vermez.
⛔ Takılırsan Müdür'e şunu yapıştır: "Güvenlik adımında <2a-2f> sırasında <metin> çıktı. Kilitlendim mi: <evet/hayır>."

---

## 3. Docker (resmi apt deposu)

Komutları Docker'ın resmi Ubuntu sayfasıyla karşılaştırın; sayfadaki güncel komut farklıysa resmi olan esas alınır.
```sh
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```
Sonra **çıkıp yeniden bağlanın** (`exit`, sonra `ssh <kullanici>@<SUNUCU_IP>`).
```sh
docker compose version
docker ps
```

✅ `docker compose version` sürüm numarası yazar; `docker ps` sudo olmadan "permission denied" vermez.
⛔ Takılırsan Müdür'e şunu yapıştır: "Docker kurulumunda <adım> hatası: <metin>. Docker grubunda mıyım: <evet/hayır>."

---

## 4. Alan adı (DNS A kaydı)

1. DNS panelinde A kaydı ekleyin: Ad `yonetim` · Tür `A` · Değer `<SUNUCU_IP>`. Alan adınız yoksa mevcut bir alan adının alt adını kullanın.
2. Mac'ten yayılmayı kontrol edin (dakikalar ya da saatler sürebilir):
```sh
dig +short yonetim.<alan-adi>
```
`dig` yoksa: `nslookup yonetim.<alan-adi>`

✅ Komut `<SUNUCU_IP>` değerini döndürür.
⛔ Takılırsan Müdür'e şunu yapıştır: "DNS çıktısı: <çıktı>. Beklenen IP eşleşmiyor."

---

## 5. Kodu sunucuya alma

Depo: `burakgultekin93/Sitezeka`, dal: `claude/project-thread-3y2mkz`.

**Depo halka açıksa:**
```sh
sudo apt-get install -y git
sudo mkdir -p /opt/sitezeka && sudo chown $USER /opt/sitezeka
git clone https://github.com/burakgultekin93/Sitezeka.git /opt/sitezeka
cd /opt/sitezeka && git checkout claude/project-thread-3y2mkz
```

**Depo özelse (deploy key):** sunucuda kendi kullanıcınızla (önce `sudo apt-get install -y git`):
```sh
ssh-keygen -t ed25519 -N "" -f ~/.ssh/github_deploy -C "sitezeka-pilot-deploy"
cat ~/.ssh/github_deploy.pub
```
1. Çıktıyı GitHub'da depo → Settings → Deploy keys → Add deploy key ile ekleyin. **"Allow write access" kapalı kalsın.**
2. Sunucuda:
```sh
cat >> ~/.ssh/config <<'EOF'
Host github.com
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
```
3. GitHub dokümanındaki sunucu parmak izini doğrulayıp `~/.ssh/known_hosts` dosyasına ekleyin (doğrulamadan `ssh-keyscan` kullanmayın).
4. `ssh -T git@github.com` "successfully authenticated" yazar; çıkış kodu 1 olması bu durumda beklenendir. Ardından:
```sh
sudo mkdir -p /opt/sitezeka && sudo chown $USER /opt/sitezeka
git clone git@github.com:burakgultekin93/Sitezeka.git /opt/sitezeka
cd /opt/sitezeka && git checkout claude/project-thread-3y2mkz
```

✅ `git branch --show-current` çıktısı `claude/project-thread-3y2mkz`; `ls` içinde `docker-compose.pilot.yml`, `Caddyfile.pilot`, `pilot.env.example`, `scripts` görünür.
⛔ Takılırsan Müdür'e şunu yapıştır: "Git klonlamada hata: <metin>. Depo özel mi: <evet/hayır>."

---

## 6. Ortam dosyası (`pilot.env`)

```sh
cd /opt/sitezeka
cp pilot.env.example pilot.env
nano pilot.env
chmod 600 pilot.env
```
Her gizli değer için ayrı üretin, çıktıyı dosyaya yapıştırın ve şifre yöneticisine kaydedin:
```sh
openssl rand -hex 24
```

| Değişken | Ne işe yarar | Ne yazılır |
|---|---|---|
| `OTURUM_GIZLI` | Oturum imzası (en az 16). Yoksa uygulama başlamaz. Değişirse herkes çıkar. | Üretilen değer |
| `ERISIM_SIFRE` | Siteyi açanların kapı şifresi (en az 8). Yoksa başlamaz. | Üretilen değer (kullanıcılara ayrıca iletilir) |
| `YEDEK_PAROLA` | Yedek parolası (en az 16). Kaybolursa yedekler açılmaz. | Üretilen değer; **sunucu dışında da saklayın** |
| `ALAN_ADI` | HTTPS için alan adı (boş bırakılırsa hiçbir komut çalışmaz) | `yonetim.<alan-adi>` |
| `YEDEK_UZAK_KOMUT` | Konteyner içi kanca (isteğe bağlı) | Boş bırakın (bkz. 10c) |
| `YEDEK_SAKLA_GUN` | Yerel yedek saklama süresi | `30` |

**Ticari sürüm (isteğe bağlı, Pim 6 pilotu için DOKUNMAYIN):** `ACIK_KAYIT`, `DENEME_GUN`, `GUNLUK_KAYIT_TAVANI`. `ACIK_KAYIT` boşken (pilot) kayıt kapalıdır ve `ERISIM_SIFRE` kapısı eskisi gibi tüm yollarda çalışır. `ACIK_KAYIT=true` yapılırsa herkese açık kayıt açılır ve **kapı uygulama ekranlarına artık uygulanmaz: oturum yeterlidir** (`ERISIM_SIFRE` yok sayılır, zorunlu da olmaz); oturumsuz yalnız karşılama, giriş, kayıt, fiyat ve yasal sayfalar açık kalır. Bunu yalnız Burak kararıyla (ONAY-40) ve lansman günü açın. Telefon+kod girişi her iki durumda çalışır.

**Tanıtım sitesi (WEB-2, isteğe bağlı; lansman günü):** `pilot.env` içine `KOK_ALAN_ADI=dokuyonetim.com` (ana alan; `www.` otomatik), `UYGULAMA_URL=https://app.dokuyonetim.com` ve `ACIK_KAYIT=true` ekleyin; `ALAN_ADI` uygulama alanı (`app.dokuyonetim.com`) olarak kalır. Sunucuda yapılacaklar: (1) DNS: `dokuyonetim.com`, `www.dokuyonetim.com` ve `app.dokuyonetim.com` için A kaydı sunucu IP'sine; (2) `git pull` sonrası `./scripts/pilot.sh baslat` (imaj yeniden derlenir, Caddy yeniden okunur); (3) kontrol: `https://dokuyonetim.com` karşılama sayfası, `https://www.dokuyonetim.com` 301 ile köke, `https://app.dokuyonetim.com` giriş ekranı. `KOK_ALAN_ADI` boş bırakılırsa tanıtım sitesi kapalıdır, hiçbir şey değişmez.

`DEMO_MODE`, `DATABASE_URL`, `YEDEK_DIZIN`, `LOG_DIZIN` (`/data/log`), `TZ` `docker-compose.pilot.yml` içinde sabittir; `pilot.env`'e eklemeyin. `ANTHROPIC_API_KEY` **eklemeyin** (AI kapalı, veri dışarı gitmez).

✅ `ls -l pilot.env` çıktısı `-rw-------` ile başlar; `OTURUM_GIZLI`, `ERISIM_SIFRE`, `YEDEK_PAROLA`, `ALAN_ADI` boş değildir.
⛔ Takılırsan Müdür'e şunu yapıştır: "pilot.env'de <değişken> için karar veremedim. Değer yapıştırmıyorum."

---

## 7. Başlatma (HTTPS)

**Önce DNS:** adım 4'teki `dig` çıktısı `<SUNUCU_IP>` döndürmeden bu adıma geçmeyin. DNS yayılmadan başlatırsanız Caddy sertifikayı alamaz, sürekli yeniden dener ve Let's Encrypt'in hatalı deneme sınırına takılıp bir süre beklemeniz gerekebilir. DNS henüz hazır değilse yalnız uygulamayı Caddy'siz başlatın: `./scripts/pilot.sh baslat-http` (site dışarıdan görünmez; yalnız sunucuda `127.0.0.1:3000`). DNS hazır olunca aşağıdaki `baslat` komutunu çalıştırın.
```sh
cd /opt/sitezeka
./scripts/pilot.sh baslat
./scripts/pilot.sh log
```
İlk derleme birkaç dakika sürer. Ctrl+C log ekranını kapatır; konteynerler çalışmaya devam eder.

✅ Logda "migration" ve "Ready" satırları görünür; `./scripts/pilot.sh durum` içinde `sitezeka-pilot` ve `sitezeka-caddy` "running" durumundadır.
⛔ Takılırsan Müdür'e şunu yapıştır: "Başlatmada log: <satırlar>. Caddy durumu: <running/exited>." (Hatada `[pilot] Ortam hatalı` satırı dışında değer yapıştırmayın.)

---

## 8. Site kurulumu (bir kez)

```sh
cd /opt/sitezeka
./scripts/pilot.sh kur \
  --site "<site adı>" --il "<il>" --ilce "<ilçe>" \
  --bloklar <bloklar, örn. 24,18> \
  --aidat "1.250,00" --aidat-yontem sabit \
  --arsa-payi sonra \
  --yonetici-ad "<yönetici ad soyad>" --yonetici-tel "<05xx xxx xx xx>"
echo $?
```
- `--bloklar`: blok başına daire sayısı, virgülle (A, B, ... sırasıyla). Tek blok: `24`.
- İçinde boşluk olan her değer (ad, telefon) tırnak içinde yazılır.
- `--aidat`: Türk biçimi; `1.250,00` ve `1250,00` aynı sayılır, belgelerde `1.250,00` kullanılır.
- **Arsa payı:** `--arsa-payi sonra` bırakılır; gerçek paylar uygulamada sonradan girilir. Gerçek paylar girilecekse **`esit` seçilmez**; `esit` daireleri 1/N ile doldurur ve gerçek paylar sessizce atlanır.
- **Pim 6 (arsa payına göre aidat) için önerilen yol:** `--arsa-payi sonra` verin, `--aidat ... --aidat-yontem sabit` kısmını **yazmayın** (terminal sorarsa Enter'a basın; sabit aidat grubu açılmaz). Sonra uygulamada: Daireler ekranından daire/malik/arsa paylarını girin (adım 11, madde 3), ardından Borçlandır → "Arsa payı" yöntemi ile aylık toplam tutarı dağıtın (madde 4). Arsa payı girilmemiş (0) daire varsa borçlandırma **engellenir** ("Arsa payı girilmemiş daire: ..."); kısmi giriş de engellenir. Sabit aidatlı sitede yukarıdaki komut olduğu gibi kullanılır.
- `--aidat-yontem arsa_payi` yalnız `--arsa-payi esit` ile kabul edilir; `sonra` ile verirseniz komut hata verir ve hiçbir şey yazmaz. Gerçek paylarda kullanmayın.
- **Tekrar çalıştırma:** komut yalnız bir kez çalışır. Veritabanında zaten site varsa **reddeder** ("zaten 1 site var") ve hiçbir şey yazmaz; `--zorla` seçeneği yoktur. `--ek-site` bayrağını kullanmayın (ikinci site içindir). Yanlış parametreyle kurulduysa Müdür'e danışın; volume'ü kendiniz silmeyin.
- Parametre vermezseniz sorular gelir (terminalde etkileşimli çalışır).

✅ Komut hatasız biter ve `echo $?` çıktısı `0` olur.
⛔ Takılırsan Müdür'e şunu yapıştır: "Site kurulumunda hata: <metin>. Parametreleri yapıştırmıyorum."

---

## 9. Giriş kodu ve ilk giriş

Pilotta SMS gitmez; kodu siz üretip WhatsApp ile iletirsiniz.
```sh
cd /opt/sitezeka
./scripts/pilot.sh kod 05xxxxxxxxx
```
Kod 15 dakika geçerlidir; süre için `--dakika 30` ekleyin. Kod tek kullanımlıktır, 5 hatalı denemede kilitlenir, yeni kod eskisini geçersiz kılar.

Tarayıcıda `https://<alan-adi>` açın → `ERISIM_SIFRE` girin → telefon ve kod ile giriş yapın. Diğer kullanıcıları Ayarlar → Kullanıcılar üzerinden ekleyin; kodları şimdilik üretmeyin (bkz. adım 11).

✅ Yönetici adı ekranda görünür; adres çubuğunda kilit simgeli `https://` bulunur.
⛔ Takılırsan Müdür'e şunu yapıştır: "Giriş ekranında <metin> çıktı. Kod üretildi mi: <evet/hayır>."

---

## 10. Yedek

**10a. Elle ilk yedek:**
```sh
cd /opt/sitezeka
./scripts/pilot.sh yedek
./scripts/pilot.sh compose exec web ls -la /data/yedek
```
✅ `sitezeka-<tarih>.db.gz.enc` dosyası listelenir.
⛔ Takılırsan Müdür'e şunu yapıştır: "Yedek alınamadı: <metin>. Çıkış kodu: <kod>."

**10b. Günlük cron (root crontab; docker erişimi ve `/var/log` yazma izni için):** `sudo crontab -e` ile şu satırları ekleyin (ilk açılışta editör sorarsa `nano` seçin). Betik cron'da terminalsiz çalıştığını kendisi anlar ve kendi klasörüne geçer:
```
15 3 * * * /opt/sitezeka/scripts/pilot.sh yedek >> /var/log/sitezeka-yedek.log 2>&1
0 4 * * 0 /opt/sitezeka/scripts/pilot.sh yedek-dogrula >> /var/log/sitezeka-yedek-dogrula.log 2>&1
0 7 * * * /opt/sitezeka/scripts/pilot.sh yedek-yas >> /var/log/sitezeka-yedek-yas.log 2>&1
30 7 * * * /opt/sitezeka/scripts/pilot.sh gunluk-ozet >> /var/log/sitezeka-ozet.log 2>&1
```
Çıkış kodu: yedek 0 tamam · 1 alınamadı · 2 yedek var ama uzak kopya başarısız. `yedek-yas` ve `gunluk-ozet` 1 dönerse kritik.

✅ `sudo crontab -l` dört satırı gösterir; ertesi sabah loglarda `UYARI`/`BAŞARISIZ` yoktur.
⛔ Takılırsan Müdür'e şunu yapıştır: "Cron log'unda şu satır var: <satır>."

**10c. Uzak kopya (ŞART, ilk hafta):** Yedek sunucusu hazırken ana sunucuda `sudo apt-get install -y rsync` (yoksa), sonra `sudo ssh-keygen -t ed25519 -N "" -f /root/.ssh/sitezeka_yedek -C sitezeka-yedek` ile anahtar üretin, `sudo cat /root/.ssh/sitezeka_yedek.pub` çıktısını yedek sunucusundaki `~yedek/.ssh/authorized_keys` dosyasına ekleyin, `sudo ssh -i /root/.ssh/sitezeka_yedek yedek@<yedek-sunucu> true` ile parmak izini onaylayın. Sonra root crontab'a (`sudo crontab -e`) ekleyin (kopya 03:40):
```
40 3 * * * UZAK_HEDEF=yedek@<yedek-sunucu>:/srv/sitezeka-yedek/ UZAK_SSH_ANAHTAR=/root/.ssh/sitezeka_yedek /opt/sitezeka/scripts/pilot-uzak-kopya.sh >> /var/log/sitezeka-uzak.log 2>&1
```
✅ Onay komutu şifre sormadan biter; ertesi gün yedek sunucusunda yeni dosya görünür.
⛔ Takılırsan Müdür'e şunu yapıştır: "Uzak kopyada <adım> hatası: <metin>."

**10d. Geri yükleme denemesi (kurulumdan sonra bir kez, sonra ayda bir):** Canlı veriye dokunmaz.
```sh
./scripts/pilot.sh geri-yukle /data/yedek/<dosya>.enc --hedef /tmp/deneme.db
```
`<dosya>` yerine 10a'daki `ls` çıktısındaki gerçek adı yazın. `--onayla` parametresini **kullanmayın**; gerçek geri yükleme Müdür ile birlikte yapılır.
✅ Komut hatasız biter ve kayıt özeti görünür.
⛔ Takılırsan Müdür'e şunu yapıştır: "Geri yükleme denemesinde hata: <metin>. Parola hatası mı: <evet/hayır>."

**10e. Yedeği Mac'e indirme (Mac Terminal'den; sunucuda ara kopya kalmaz):**
```sh
ssh <kullanici>@<SUNUCU_IP> '/opt/sitezeka/scripts/pilot.sh yedek'
ssh <kullanici>@<SUNUCU_IP> 'docker exec sitezeka-pilot sh -c "ls -t /data/yedek/*.enc | head -1 | xargs cat"' > sitezeka-son-yedek-$(date +%F).db.gz.enc
ls -l sitezeka-son-yedek-*.db.gz.enc
```
Dosya şifrelidir; `YEDEK_PAROLA` olmadan açılmaz. Parolayı dosyayla aynı yerde saklamayın.
✅ Mac'te `sitezeka-son-yedek-<tarih>.db.gz.enc` dosyasının boyutu 0'dan büyüktür.
⛔ Takılırsan Müdür'e şunu yapıştır: "Yedek indirme hatası: <metin>."

**10f. Günlük özet (elle):**
```sh
cd /opt/sitezeka
./scripts/pilot.sh gunluk-ozet
```
✅ Çıktıda yedek yaşı ve disk satırları görünür.
⛔ Takılırsan Müdür'e şunu yapıştır: "Günlük özet çıktısı: <kişisel veri olmadan çıktı>."

---

## 11. Pazartesi kullanılmayacaklar ve ilk gün

**Kullanılmayacaklar:**
- İletişim ekranı (SMS/e-posta): simülasyondur, gerçek gönderim yapmaz. Duyuruyu WhatsApp ya da elle iletin.
- Sakin daveti ve sakin portalı: açmayın; davet SMS'i gitmez. Yalnız yönetici (ve gerekirse kurul) girer.
- AI anahtarı: eklenmez.
- Demo düğmeleri (demo sıfırla, örnek veri) denenmez.
- Aydınlatma ve KVKK metinleri TASLAK'tır; sakinlere gösterilmez.

**İlk gün kontrol listesi:**
1. Nakit Kasa açılış bakiyesi.
2. Banka hesabı ekleme.
3. Daire ve malik elle giriş; arsa payına göre aidat olacaksa arsa payları da (kurulumda "sonra" bırakıldı; girilmeden arsa payı borçlandırması engellenir).
4. Aidat borçlandırma (tahakkuk): sabit aidatta "Aidat grubu", arsa payına göre ise "Arsa payı" yöntemi.
5. Avans tahsilatı.

✅ Beş madde pilot kayıtlarında tek tek görünür; yanlış kayıt yoktur.
⛔ Takılırsan Müdür'e şunu yapıştır: "İlk gün kontrolünde <madde>: ekranda <metin> çıktı."

---

## 12. Sorun giderme

| # | Belirti | Olası neden | Çözüm |
|---|---|---|---|
| 1 | HTTPS açılmıyor; Caddy logunda sertifika hatası | DNS yayılmadı ya da A kaydı yanlış IP | Adım 4'teki `dig` çıktısını kontrol edin; düzeltin, bekleyin, `./scripts/pilot.sh compose restart caddy` |
| 2 | Dışarıdan siteye bağlanılmıyor | 80 ya da 443 kapalı | `sudo ufw status`; eksikse `sudo ufw allow 80/tcp` ve `443/tcp`. Radore panelindeki ek güvenlik kurallarına bakın |
| 3 | `permission denied ... docker.sock` | Docker grubunda değilsiniz ya da oturum yenilenmedi | `sudo usermod -aG docker $USER`, çıkıp girin |
| 4 | Uygulama başlamıyor, döngüde | `pilot.env` eksik ya da değer kısa | `./scripts/pilot.sh log` içinde `[pilot] Ortam hatalı` satırı; adım 6'yı tamamlayıp adım 7'yi yeniden çalıştırın (`./scripts/pilot.sh baslat`) |
| 5 | Disk doldu | Yedek ve loglar birikti | `df -h /`, `docker system df`. Eski yedekler 30 gün sonra otomatik silinir. Silmeden önce Müdür'e danışın. `./scripts/pilot.sh compose down -v` ve `docker volume rm` YAPMAYIN |
| 6 | Tarih/saat yanlış | Sunucu saat dilimi | Uygulama `TZ=Europe/Istanbul` ile çalışır. Sunucu için: `sudo timedatectl set-timezone Europe/Istanbul` |

⛔ Bu tabloda çözülmeyen durumda Müdür'e şunu yapıştır: "Sorun giderme <numara> numaralı belirtide çözülemedi. Log satırı (kişisel veri olmadan): <satır>."
