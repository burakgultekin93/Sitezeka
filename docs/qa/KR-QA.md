# KR-QA: Yeni site ilk kurulum (kurulum sihirbazı) turu

**Tarih:** 2026-12-11 · **Sahip:** qa · **Ürün kodu değiştirilmedi.**

**Özet:** pnpm test geçti (birim ve duman, çıkış 0) · pnpm lint 0 hata · pnpm build başarılı · e2e (ACIK_KAYIT=true): kurulum/kayıt ilgili 5 spec geçti, 1 ilgisiz kök-alan testi kaldı · KR-QA turu: 24 kontrol, 1 KRİTİK, 2 YÜKSEK, 4 ORTA, 1 DÜŞÜK bulgu.

**Kurulum tamamlanıp ilk aidat borçlandırılabildi mi: EVET** (11 daire, sabit 1.250,00 ₺, önizleme ve uygulama 13.750,00 ₺, fiş no 1). Not: bakiye ekranında tutarın görünmesi tur sırasında ekran görüntüsüyle doğrulanmadı; ayrıca bkz. #9.

## Test koşuları

| Koşu | Sonuç | Not |
|---|---|---|
| pnpm test (birim/duman, tüm paketler) | Geçti (çıkış 0) | packages/* ve apps/web testleri yeşil |
| pnpm lint | 0 hata | |
| pnpm build | Başarılı | |
| e2e b3-b5 (kayıt -> sihirbaz -> panel, ek site) | Geçti (ACIK_KAYIT=true) | ACIK_KAYIT olmadan atlandı |
| e2e v211 (kurulum -> başlarken) | Geçti | |
| e2e pilot-f (arsa payı ipucu, kurulum uyarısı) | 3/3 geçti | |
| e2e v206 (Excel aktarım) | Geçti (ACIK_KAYIT=true) | ACIK_KAYIT olmadan 54 sn sonra "esleme-daire" bulunamadı; ortam bağımlı, izlenmeli |
| e2e web2-tanitim | 5/6 | Kalan: "kök alan: /" testi, beklenen 200, gelen 307 (kurulum dışı, doğrulanmadı) |
| e2e qa-kurulum-tur (bu tur, 4 senaryo) | Geçti (son koşu, çıkış 0) | Tur, ürün kodunu değiştirmeden ekran görüntüsü ve bulgu toplar |

Tur dosyası: `/Users/burak/Sitezeka/apps/web/e2e/qa-kurulum-tur.spec.ts` (geçici, QA amaçlı; silinebilir).
Ham bulgular: `/private/tmp/claude-501/s/483147725322/scratchpad/kr-qa.jsonl`.
Ekran görüntüleri: `/Users/burak/Sitezeka/demo-ekran/kr-qa/` (1440: `T1-*-1440.png`, `00…14…-1440.png`; 390: `T2-*-390.png`, `05-panel-ilk-390.png`).

## Bulgular

| # | Adım | Ne yaptım | Beklenen | Olan | Önem | Ekran görüntüsü | Sahibi ajan |
|---|---|---|---|---|---|---|---|
| 1 | Sihirbaz adım 3 | Sitesiz yeni kullanıcı, adım 3'te "Excel'den yükle" bağlantısına tıkladı | /aktarim açılsın ya da sihirbaz bozulmadan kalsın | URL /kurulum'a döndü, sihirbaz adım 1'e sıfırlandı ("Sitenizi kuralım"). Bilinen hata 1 doğrulandı | KRİTİK | `demo-ekran/kr-qa/11-excel-baglantisi-sonucu-1440.png` | frontend (link), backend (middleware: `sitesizYolu`, /aktarim izni) |
| 2 | Sihirbaz adım 3 | "Arsa payına göre" aidat + varsayılan "Sonra gireceğim" ile Devam | Arsa payı girilebilsin ya da net bir çözüm yolu gösterilsin | Hata: "Arsa payına göre aidat için arsa paylarının girilmiş olması gerekir. Paylar eşitse 'Eşit dağıt'ı seçin; değilse 'Sabit tutar'ı seçin." Sihirbazda pay girme alanı yok. Bilinen hata 2 doğrulandı. Ticari modda varsayılan "Sonra" olduğu için kullanıcı bu hataya çoğu zaman düşer | YÜKSEK | `demo-ekran/kr-qa/T1-03b-arsa-hata-1440.png` | frontend (sihirbaz), spec kararı (Müdür) |
| 3 | Sihirbaz (her adım) | Adım 2'de 2 blok girdi, F5 ile sayfayı yeniledi | Girilen değerler ya da adım korunsun (ya da bilinen davranış) | Adım 1'e döndü, site adı boş. Tüm sihirbaz durumu tarayıcıda, yenilemede kayboluyor | YÜKSEK | `demo-ekran/kr-qa/12-f5-sonrasi-1440.png` | frontend |
| 4 | Sihirbaz adım 2 → 3 → geri | Adım 3'ten Geri ile adım 2'ye dönüş | Blok sayısı korunur | Korundu (blok=1) | - (OK) | - | - |
| 5 | Sihirbaz adım 4 → panel | Özet, sonra "Siteyi oluştur" | Site ve daireler oluşsun, panel açılsın | Oluştu, /panel açıldı, sunucu hatası yok. Özet: 2 blok, 11 daire, Eşit dağıtılacak, 1.250,00 ₺ sabit | - (OK) | `T1-04-ozet-1440.png`, `05-panel-ilk-1440.png` | - |
| 6 | Sihirbaz adım 4 metni / Daireler | Kurulum sonrası Daireler ekranı | Özet metni: her dairede "Malik bilgisi girilmedi" görünür | 11 daire (A-1..A-6, B-1..B-5) doğru. Malik sütunu "—", "Malik bilgisi girilmedi" metni hiçbir dairede yok | ORTA | `06-daireler-1440.png` | frontend (metin ya da rozet) |
| 7 | Kurulum sonrası Daireler / Borçlandır / Bakiye | Her ekranda açılan sarı banner | Yeni site için demo uyarısı çıkmamalı | "QA Test Sitesi seçili, ama bu ekran şimdilik demo siteyi gösteriyor" bandı yeni sitede de görünüyor (Daireler, Borçlandır). Veriler yeni siteye ait; bant yanıltıcı. Demo ortamında (DEMO_MODE) mı, pilotta da mı çıktığı doğrulanmalı | ORTA | `06-daireler-1440.png`, `07-borclandir-1440.png` | frontend (demo bandı koşulu) |
| 8 | Sitesiz kullanıcı | Vazgeç düğmesi, /daireler'e doğrudan gidiş | Vazgeç pasif; /daireler /kurulum'a yönlensin | Vazgeç pasif (OK); /daireler → /kurulum (OK) | - (OK) | `00-kayit-sonrasi-1440.png` | - |
| 9 | Borçlandır (ilk aidat) | Borçlandır: Aidat, Tüm site (11 daire), 1.250,00 ₺, Önizle, Uygula, Onayla | 11 × 1.250,00 = 13.750,00 ₺, borç yazılır | Önizleme 13.750,00 ₺, sonuç "Borçlandırıldı: 11 daire, toplam 13.750,00 ₺, Muhasebe fiş no 1". Bakiye ekranında tutar görünürlüğü otomatik assert edilmedi (T1 son koşusunda bakiye ekran görüntüsü alındı, sayı kontrolü yok) | - (OK; doğrulama eksik) | `13-borclandir-onizle-1440.png`, `14-borclandir-uygulandi-1440.png` | - |
| 10 | Kayıt (aynı test oturumu, 4. kayıt denemesi) | Kısa sürede tekrar kayıt | Kayıt ya da anlaşılır Türkçe hata | POST /api/kayit 429 (Too Many Requests); sonra GET /kayit 404. Kullanıcıya gösterilen mesaj doğrulanmadı; 404 nedeni bilinmiyor | ORTA | - | backend (kayıt hız sınırı mesajı), frontend (/kayit 404 doğrulaması) |
| 11 | Sihirbaz adım 3 aidat | Aidat "abc" ve "-5" | Sayı zorunlu uyarısı; negatif için ayrı mesaj | "abc" ve "-5" için aynı mesaj: "Tutarı rakamla yazın. Örnek: 1.250,00". Negatif için net mesaj yok | DÜŞÜK | `T1-03-arsa-aidat-1440.png` | frontend |
| 12 | Sihirbaz adım 1 | Boş site adı ve il ile Devam | Zorunlu alan uyarısı | İki uyarı birden: "Site adını yazın (en az 2 harf)…", "İli yazın. Örnek: Ankara." Türkçe, OK | - (OK) | `T1-01-site-1440.png` | - |
| 13 | Sihirbaz adım 2 | Blok sayısı boş, 27 | 1-26 aralığında uyarı | "Blok sayısı 1 ile 26 arasında olmalı. Tek binaysa 1 yazın." Her iki durumda da (OK) | - (OK) | `T1-02-bloklar-1440.png` | - |
| 14 | Sihirbaz adım 2 önizleme | A: 3 kat × 2, B: toplam 5 | Önizleme 11 daire | "Önizleme · toplam 11 daire; A Blok A-1…A-6 (6); B Blok B-1…B-5 (5)" (OK) | - (OK) | `T1-02-bloklar-1440.png` | - |
| 15 | Sihirbaz adım 3 | Eşit dağıt + "Arsa payına göre" (eşit) ile Devam | Geçmeli | Geçti (OK) | - (OK) | - | - |
| 16 | Mevcut yönetici /kurulum | Kurulu siteyle aynı kullanıcı "yeni site ekle" yolu | "Yeni site kur", Vazgeç açık | Başlık "Yeni site kur", Vazgeç açık (OK) | - (OK) | `10-ek-site-1440.png` | - |
| 17 | Mobil 390 (tam akış) | Adım 1-4 ve panel, 390 px | Yatay taşma yok, düğmeler erişilebilir | Yatay taşma 0 px (özet ve panel). Ekran görüntüleri alındı | - (OK) | `T2-01…04-390.png`, `05-panel-ilk-390.png` | - |
| 18 | Konsol ve sunucu hataları | Tüm turda console.error, pageerror, HTTP 4xx/5xx | Hata yok | Kurulum akışında JS pageerror ve 5xx yok. Tek kayıt: 429 (#10) ve 404 /kayit (#10) | - | - | - |
| 19 | Sihirbaz adım 2 blok "aynı" | Kutu işaretliyken yalnız tek blok formu, kutu kaldırılınca bloklar ayrı | Bloklar ayrı girilebilsin | Kutu kaldırılınca iki blok ayrı girildi (OK). Tek kutuyla iki blok sayılmıyor, ürün davranışı doğru | - (OK) | - | - |
| 20 | Sihirbaz adım 3 arsa payı seçenekleri | Excel bağlantısı, "Sonra", "Eşit", "Arsa payına göre" | Her seçenek açıklanmış | Excel seçeneği #1 hatası ile birlikte ele alındı; diğer açıklamalar OK | - | - | - |
| 21 | Ticari varsayılan (ACIK_KAYIT) | Adım 3 varsayılan arsa payı | Açık varsayılan ve uyarı | Varsayılan "Sonra gireceğim" (ticari); "Eşit dağıt"ı seçmeden arsa payına göre aidat hata verir (#2) | (#2 ile birlikte) | - | - |
| 22 | Kurulum e2e: sitesiz kayıt | b3-b5 (ACIK_KAYIT=true) | Geçmeli | Geçti | - (OK) | - | - |
| 23 | e2e: web2 kök alan | "/" beklenen 200 | 200 | 307 (kurulum dışı; sitesiz kayıt yolu ile ilişkisi doğrulanmadı) | ORTA (ilgisiz, izlenmeli) | - | frontend/arge (tanıtım sayfası) |
| 24 | e2e: v206 Excel aktarım | ACIK_KAYIT olmadan koşu | Geçmeli | ACIK_KAYIT olmadan başarısız (esleme-daire), ACIK_KAYIT=true ile geçti. Ortam bağımlı | ORTA (izlenmeli) | - | qa |

## Notlar ve sınırlar

- Test ortamı ACIK_KAYIT=true, DEMO_MODE açık. Demo bandı (#7) bu koşuldan gelmiş olabilir; pilot ortamında (DEMO_MODE=false) doğrulanmalı.
- Sihirbaz kayıt sonrası ticari modda çalışıyor. Demo modunda (ACIK_KAYIT kapalı) varsayılan "Eşit dağıt" olduğu için #2 orada görünmez.
- Ekran görüntüleri fullPage alındı; modal arkaplanı tam sayfayı kaplamıyor (test artefaktı, ürün hatası değil).
- Bulgu #10 ve #23-24 için ayrı tekrar koşusu önerilir; bu turda kök neden incelenmedi (ürün koduna dokunulmadı).

## En kritik 5 madde

1. **KRİTİK #1:** Sihirbaz adım 3'teki "Excel'den yükle" bağlantısı sitesiz kullanıcıyı /kurulum'a geri atıyor, sihirbaz sıfırlanıyor.
2. **YÜKSEK #2:** "Arsa payına göre" aidat seçildiğinde sihirbazda pay girme yeri yok; hata mesajı çözüm yolu gösteremiyor.
3. **YÜKSEK #3:** F5 ile yenilemede kurulum sihirbazı tüm girdiyi kaybediyor.
4. **ORTA #7:** Yeni sitede "demo siteyi gösteriyor" bandı çıkıyor; yanıltıcı.
5. **ORTA #6:** Özet ekranı "Malik bilgisi girilmedi" diyor, Daireler ekranında bu metin yok.

Kurulum tamamlanıp ilk aidat borçlandırılabildi mi: **evet**.
