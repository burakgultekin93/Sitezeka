TASLAK — AVUKAT ONAYI BEKLİYOR

# ONAY-24 doğrulaması: "Borç" (vadesi gelmiş) / "Yaklaşan" (kesin, vadesi gelmemiş)
Tarih: 2026-12-05. Kesin hukuki görüş değildir. Mevzuat atıfları (KMK m.20/22/29-33, TBK m.100/101) DOĞRULANMADI. Sahte veri.
Tanım: `muaccel = vade < hesapTarihi`. Vade günü gecikme sayılmaz (KR-04).

## 1. Mevcut kurallarla uyum
- KR-01/02/04 (tazminat): UYUMLU. Gün = max(0, ödeme − vade); vadesi gelmemiş kalem zaten gün 0. Kural: matrah = yalnız muaccel kalan anapara; Yaklaşan kalem matrahta yok. Vadesi gelince kendi vade gününden işler.
- KR-05 (basit hesap): UYUMLU. Yaklaşan tutar tazminat tazminatını etkilemez.
- KR-20/Q-5 (ihtar eşiği): NETLEŞTİRİLMELİ. `toplamKalanAnapara` ve "başlamış ay" metni yalnız muaccel kalemleri saymalı; Yaklaşan hiçbirine girmez. `ihtarEsikTutar = 2 × SON DÖNEM AİDATI` korunur; ek bütçe taksiti aidat tabanını değiştirmez. KR-20 metnine "yalnız vadesi gelmiş" eklenmeli.
- KR-09/08 (mahsup): UYUMLU, bir boşluk var. ESKI_BORC_ONCE yalnız muaccel kalemler arasında çalışır. Önerilen sıra: (1) borçlunun açık belirlemesi (KR-08, TBK m.100 atfı DOĞRULANMADI) → (2) muaccel kalemler, kalem içinde tazminat önce → (3) artan tutar KR-13 gereği alacak bakiyesi (otomatik mahsup yok). Yaklaşana yalnız açık beyan veya yönetici işlemiyle mahsup.
- KR-16/17/18 (kiracı): Kiracı sorumluluğu kira süresiyle kesişen dönemlerin muaccel kalan anaparasıdır. Yaklaşan tutar kiracı sorumluluğuna vade gelince girer. Ek bütçe taksitinin "aidat" sınıfında sayılıp sayılmadığı KR-18'de yok → Soru S-3.
- KR-15 (devir): Yaklaşan tutar "eski borç" değildir; devir tarihinde kime ait olacağı kuralda yok → Soru S-4.
- KR-37/dönem kilidi: ONAY-24 2-A ile uyumlu; kilitli döneme sonradan kayıt yazılmaz (bkz. HS-57).

## 2. Genel kurul ek bütçe taksiti
- Öneri (taslak): taksit, ancak (a) tutar, vade, dağıtım anahtarı (arsa payı) kararda yazılı ve (b) karar tutanağı/karar defteri kaydı tamam ise "kesin" sayılır. Muaccel = taksit vadesi geçtiğinde; karar tarihi tek başına muacceliyet doğurmaz. Vade yazılmamışsa kayıt "kesin" olmaz, uyarı verilir.
- Karar iptal davası süresi (KMK m.33, DOĞRULANMADI; KR-35 yalnız hatırlatma) içinde "kesin" mi "kesinleşmemiş" mi → S-1.
- Dağıtım: KMK m.20 arsa payı (DOĞRULANMADI) + KR-10 kuruş artığı; her taksit ayrı dağıtılır.
- Sakin dili: "Vadesi gelmiş borcunuz: 0,00 ₺. Yaklaşan (kesinleşmiş) ödeme: 15.01.2027 vadeli 300,00 ₺ — Genel Kurul Kararı 2026/X, 1/3. taksit. Vadesine kadar gecikme tazminatı işlemez." Yasak: "toplam borç" diye Borç + Yaklaşan toplamak; "borcunuz var/ödemediniz" demek; Yaklaşanı kırmızı/gecikmiş göstermek. Karar iptal/ihtilaf varsa "Karar süreci devam ediyor" notu.

## 3. Hesap motoru test senaryoları (HS-51…HS-58; yöntem A, bölen 30, ROUND_HALF_UP)
- HS-51 Yaklaşan tazminat 0: taksit 300,00; vade 2027-01-15; hesap 2026-12-05 → borç 0,00; yaklaşan 300,00; tazminat 0,00; muhasebe fişi 0.
- HS-52 Vade günü/ertesi: aynı taksit. Hesap 2027-01-15 → tazminat 0,00 (öneri S-2: vade günü Borç 300,00 olur, tazminat işlemez); 2027-01-16 → 1 gün = 300×0,05÷30 = 0,50 ₺ (Borç 300,00); 2027-01-17 → 2 gün = 1,00 ₺.
- HS-53 Erken ödeme, beyan yok: aidat 1.000,00 (vade 2026-11-01) + taksit 300,00 (vade 2027-01-15). Ödeme 2026-12-01: 2.000,00. Gün 30 → tazminat 50,00. Beklenen: tazminat 50,00 + anapara 1.000,00 kapanır; kalan 950,00 = alacak bakiyesi; taksit 300,00 hâlâ Yaklaşan (otomatik mahsup yok); Borç 0,00.
- HS-54 Kısmi erken ödeme: aynı kalemler; ödeme 300,00. (a) beyan yok: tazminat 50,00 + anapara 250,00; kalan anapara 750,00; Yaklaşan 300,00 aynen. (b) borçlu "taksit-1" beyan: Yaklaşan 0,00 (kapanır); aidat 1.000,00 + tazminat 50,00 kalır (beyan geçerliliği S-5).
- HS-55 İhtar eşiği: aidat 1.000,00 Ocak/Şubat/Mart 2026 (vade ayın 1'i), ödeme yok; hesap 2026-03-02; yaklaşan ek taksit 10.000,00 (vade 2026-06-01); ihtarEsikTutar = 2×1.000 = 2.000,00. Beklenen: başlamış ay 3; toplamKalanAnapara (muaccel) 3.000,00 ≥ 2.000 → K-3; eşik 2.000,00 (ek taksit tabanı değiştirmez). Karşı: her aya 900,00 ödenmiş (kalan 100,00×3 = 300,00) + aynı Yaklaşan 10.000,00 → muaccel 300,00 < 2.000 → K-2 (Yaklaşan eklenseydi 10.300 ≥ 2.000 ve K-3 çıkardı; test bunu yakalar).
- HS-56 Kiracı/malik: HS-31 verisi (Oca-Şub-Mar 1.000,00; kira 2026-02-15…2026-12-31) + taksit 300,00 (vade 2026-04-15). Hesap 2026-03-02: malik 3.000,00; kiracı en çok 2.000,00; Yaklaşan 300,00 malik carisinde, kiracı sorumluluğu dışı. Hesap 2026-04-16, ek taksit ödenmemiş: Borç 300,00 ve tazminat 300×0,05÷30×1 = 0,50; kiracı sınırına katılıp katılmayacağı S-3'e bağlı (öneri: aidat sınıfı değilse katılmaz; test iki ayar değerini ayrı sınar).
- HS-57 Dönem kilidi: Kasım 2026 dönemi kilitli, Aralık açık. (a) karar 2026-12-05, taksit vade 2027-01-15 → kesin tahakkuk kaydı Aralık'a yazılır, fiş yok; Yaklaşan 300,00. (b) hesap 2027-01-15 → 120/603 fişi vade tarihli (Ocak, açık) 1 adet, tutar 300,00; ikinci çalıştırmada tekrar fiş yok (idempotent). (c) karar 2026-12-05, taksit vadesi 2026-11-15 (geçmiş, kilitli) → `DONEM_KILITLI` hatası, fiş/kayıt yazılmaz; kilitli döneme otomatik geri yazma yok (S-6).
- HS-58 Ek bütçe dağıtımı: taksit 30.000,00; arsa payı A-1 1/7, A-2 3/7, A-3 3/7. 3.000.000 kuruş: floor 428.571 + 1.285.714 + 1.285.714 = 2.999.999; artık 1 kuruş, en büyük kalan A-1 (0,4286 > 0,2857) → A-1 4.285,72; A-2 12.857,14; A-3 12.857,14; toplam 30.000,00. Üç taksit için aynı; her biri ayrı vadede Yaklaşan.

## 4. Burak'a soru
- S-1: Karar iptal davası süresi (m.33, DOĞRULANMADI) dolmadan taksit "kesin" ve tahsil edilebilir mi, yoksa süre sonunda mı kesinleşir?
- S-2: Vade günü: muaccel mi (Borç, tazminat 0) yoksa Yaklaşan mı? Öneri: vade günü Yaklaşan'dan Borç'a geçer, tazminat ertesi gün başlar. HS-52 buna göre yazıldı, onay ister.
- S-3: Ek bütçe taksiti "aidat" sınıfında mı (kiracı sorumluluğu, ihtar "başlamış ay" sayımı, KR-18 gider türü)? Öneri: ihtar "ay" sayımına ve eşik tabanına girmez; kiracı sorumluluğu ayrı karar.
- S-4: Devirde Yaklaşan taksit kime yazılır (vade tarihindeki malike mi, karar tarihindekine mi)? Öneri: malik değişikliği tarihinde yeni karar ve avukat uyarısı.
- S-5: Borçlunun yaklaşana mahsup beyanı bağlayıcı mı? Öneri: yalnız yönetici kaydıyla, varsayılan kapalı.
- S-6: Kilitli döneme düşen geçmiş vadeli taksit (HS-57c) nasıl işlenir (açık döneme düzeltme fişi mi)? Muhasebe uzmanı görüşü gerek.
- S-7: Erken/avans ödemenin alacak bakiyesinden Yaklaşana vadede otomatik mahsubu açılsın mı (KR-13 ayarı)?
