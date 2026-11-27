# QA Turu 1 (G-15) — Aşama 1 kapanışı

**Tarih:** 2026-11-28 (demo referans tarihi) · **Kapsam:** kurulum, DB, lint, birim test, build, e2e, panel sayıları, ekran kontrolü, kişisel veri taraması · **Kod değişikliği:** yok · **Commit:** yok

**Özet: 37 test geçti, 0 kaldı, 7 hata (0 kritik, 2 orta, 5 düşük).** Otomatik kontroller yeşil; hatalar panel sayılarının demo beklentisiyle uyuşmamasında ve seed/veri tutarsızlığında.

## 1. Geçti / kaldı tablosu

| Kontrol | Komut | Sonuç |
|---|---|---|
| Bağımlılıklar | `pnpm install` | Geçti (Done, lock güncel) |
| Migrate | `pnpm db:migrate` | Geçti (Prisma Client üretildi, hata yok) |
| Seed | `pnpm db:seed` | Geçti: 48 daire, 62 kişi, 384 tahakkuk, 269 ödeme, 1009 mahsup, 200 banka hareketi, 46 yükümlülük |
| Kontrol script | `pnpm exec tsx prisma/kontrol.ts` | Geçti: "KONTROL TAMAM", motor-DB fark 0 kuruş |
| Lint | `pnpm lint` (tsc --noEmit) | Geçti |
| Birim test | `pnpm test` | Geçti: 30/30 (para.test.ts 3, hs.test.ts 27) |
| Build | `pnpm build` | Geçti (Next.js 15.5.29, 9 sayfa) |
| E2E | `pnpm test:e2e` | Geçti: 7/7 (anasayfa, menü, B-3/B-7 bakiye, 48 daire, grafik, mobil menü, ekran görüntüleri) |
| Panel sayısı "48 gecikmiş" | Demo beklentisi 16 | **Kaldı** (QA-01) |
| Toplam alacak 68.994,41 ₺ | Daire borç toplamı | Geçti (aşağıda) |
| Kalem toplamı = birleşik | Tüm dairelerde | Geçti (fark 0) |
| Tahsilat oranı %88 | Yeniden hesap | Hesap doğru, yöntem notu var (QA-02 değil, bkz. §3) |
| Kasım tahakkuku 120.000 ₺ | Kalem dökümü | Geçti (açıklandı) |
| Ekran: Türkçe karakter, para biçimi | Görüntüler | Geçti |
| Ekran: "DEMO · sahte veri" rozeti | Görüntüler | Geçti (panel, daireler, bakiye) |
| Ekran: mobil taşma (390px) | Görüntüler | Taşma yok; küçük sorunlar var (QA-04, QA-05) |
| Kişisel veri taraması | TCKN, IBAN, telefon, e-posta | Geçti: gerçek veri yok |

## 2. Panel "48 gecikmiş" teşhisi

**Gerçek sayı:** Motor (`bakiyeHesapla`) ile tüm 48 dairede `anaparaKurus > 0` ve `vade < 2026-11-28` olan borç var. Panel sayısı (48) motorla tutarlı. Beklenen 16 değil.

**Sayım kodu:** `apps/web/src/lib/veri/daireler.ts` satır 56:
`gecikmis: bakiye.borclar.some((b) => b.anaparaKurus > 0 && b.vade < BUGUN)`
`apps/web/src/lib/veri/panel.ts` satır 44: `gecikenDaire: daireler.filter((d) => d.gecikmis).length`

Kod, verilen tanımı birebir uyguluyor. `anaparaKurus` motorda "kalan" anapara (bkz. `packages/hesap/src/mahsup.ts`), yani ödenmiş kalemler sayılmıyor.

**Kök neden:** Kasım 2026 yakıt tahakkuku (vade **15.11.2026**, 48 daire, toplam 48.000 ₺) tüm dairelerde kısmen açık kalıyor. Açık kalan tutarlar 11,93 ₺ (C-14) ile 1.560,73 ₺ (B-3, hiç ödeme yok) arasında. Örnek: A-1 yakıt açık 37,20 ₺; B-16 yakıt açık 592,28 ₺.

Motorda bu kalıntı şu mekanizmadan oluşuyor: ödeme önce gecikme tazminatını kapatıyor (`tazminatSirasi: TAZMINAT_ONCE`, `mahsupSirasi: ESKI_BORC_ONCE`). Örneğin A-1 için 07.11.2026 ödemesi (256.906 ₺) Kasım aidatının 2 gün gecikmiş tazminatını ve eski borç tazminatlarını önce kapatıyor; 81 kuruş tazminat ve 3.720 kuruş anapara yakıtta kalıyor.

Demo JSON (`demo-dosyalar/demo-veri/odemeler.json`) ise A-1 yakıtını **tam ödenmiş** gösteriyor (102.706 kuruş). Yani veri üreticisi tazminatı hesaba katmamış, DB ise motor çıktısını kullanmış. Bu da QA-02'nin kaynağı.

**Tazminat-only daire sayısı:** 0. Tüm dairelerde açık anapara var.

**Vade tarihleri:**
- Kasım 2026 aidatı: vade **05.11.2026** (tahakkuk, `tahakkuklar.json` ve DB). 28.11'den önce, dolayısıyla vadesi geçmiş.
- Kasım yakıt: 15.11.2026. Eylül demirbaş: 30.09.2026.

**Sayılar (motor, 28.11.2026):**

| Tanım | Daire sayısı |
|---|---|
| Vadesi geçmiş açık anapara (panelin kullandığı) | 48 |
| Açık aidat anaparası olan daire | 12 (A-2, A-8, A-10, A-12, B-3, B-7, B-11, B-13, B-14, B-15, C-13, C-15) |
| Yalnızca tazminat açık | 0 |
| README "borçlu" listesi (aidat ve kısmi ödemeler dahil) | 16 |

Demo README'deki 16 listesi aidat tabanlıdır; yakıt kalıntısını dikkate almaz. Panel ise tüm kalemleri sayar.

## 3. Ek kontroller

- **Toplam alacak 68.994,41 ₺:** 48 dairenin `bakiyeHesapla().borcBakiyesiKurus` toplamı = 6.899.441 kuruş. Eşit. Kalem bazlı toplamlar da birleşik toplamla eşit (fark 0).
- **B-3 kalem bazlı:** aidat 16.372,20 + yakıt 1.594,55 + demirbaş 274,58 = 18.241,33 ₺ (birleşik ile eşit). Ana borç 14.040,00 + 1.560,73 + 250,00 = 15.850,73 ₺. Gecikme 2.390,60 ₺. README ile birebir.
- **Tahsilat oranı %88:** `panel.ts` satır 47. Son 6 ayda ay bazlı tahsil toplamı / tahakkuk toplamı = 43.438.807 / 49.200.000 kuruş = %88,29, yuvarlanarak 88. Yöntem notu: pay, ödeme tarihine göre pencere içi tahsilatın pencere içi tahakkuka oranıdır; gecikme tazminatını ve pencere öncesi borçları içermez. Yüzde ile "Hedefte" rozetinin hedef değeri kodda doğrulanamadı.
- **Kasım tahakkuku 120.000 ₺:** aidat 72.000 ₺ (48 × 1.500 ₺) + yakıt 48.000 ₺ = 120.000 ₺. Diğer aylar yalnızca aidat (72.000 ₺). Eylül 84.000 ₺ = aidat + demirbaş 12.000 ₺. Yüksekliğin nedeni yakıt, beklenen davranış.
- **Kasım tahsil:** 100.783,07 ₺ (grafik etiketi ile eşleşiyor).
- **Eksik yükümlülük 4:** `yukumlulukler.json` Kasım'da yapılmayan kayıtlar YK-01, YK-02, YK-03, YK-07 = 4. Panel doğru.
- **Banka bekleyen 200:** 200 banka hareketinin tamamı `YENI` durumunda. Eşleştirme henüz yapılmamış; demo açısından anlamlı ama panelde "200" büyük bir alarm gibi görünüyor.

## 4. Ekran kontrolü (demo-ekran/g19)

- Türkçe karakterler doğru: Gösterge, Özgüven, Güneşli, Kasım, Eylül, İşle, Ağu.
- Para biçimi doğru: 68.994,41 ₺, 18.241,33 ₺, 1.560,73 ₺, 120.000,00 ₺.
- "DEMO · sahte veri" rozeti panel, daireler ve bakiye ekranlarında var.
- Mobil menü (hamburger) açılıyor, e2e ile doğrulandı.
- 390px genişlikte yatay taşma görülmüyor.

## 5. Kişisel veri taraması

- TCKN (11 haneli, 1-9 ile başlayan): **bulunmadı** (demo-dosyalar, prisma/seed.ts, kontrol.ts).
- IBAN (TR + 24 hane): **bulunmadı**. `schema.prisma` ve `seed.ts` içinde tckn/iban alanı yok.
- Telefon: tüm 05xx kalıpları `0555 000 00 xx` biçiminde, sahte.
- E-posta: tüm adresler `ornek.test` alan adında.
- Sonuç: **gerçek kişisel veri yok**.

## 6. Hatalar

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| QA-01 | ORTA | /panel (`apps/web/src/lib/veri/panel.ts:44`, `daireler.ts:56`) | 1. `/panel` aç. 2. "dairenin ödemesi gecikmiş" kartına bak. | Demo verisine göre ~16 daire (README: aidat ve kısmi ödemeler), veya tanımın gerektirdiği sayı ve gerekçesi | 48. Hepsinde Kasım yakıtı (vade 15.11) 11,93 ₺ – 1.560 ₺ kalıntı anapara açık. Tek kalem kalıntısı da daireyi "gecikmiş" yapıyor. | backend (kural/eşik kararı), arsiv (demo veri ve README) |
| QA-02 | ORTA | `demo-dosyalar/demo-veri/odemeler.json` ↔ DB `Mahsup` (seed) | 1. `odemeler.json` içinde A-1 ödemelerini ve `mahsup` listesini incele. 2. `bakiyeHesapla` ile A-1 yakıt kalemini oku. | JSON mahsup dağılımı ile DB mahsupları aynı olmalı (ya da JSON, motorun tazminat kuralını yansıtmalı) | JSON: A-1 yakıt tam ödenmiş (102.706 kuruş). DB/motor: 98.986 kuruş ödenmiş, 3.720 kuruş anapara + 81 kuruş tazminat açık. `kontrol.ts` yalnızca motor-DB uyumunu doğruluyor, JSON-motor uyumunu değil. | arsiv (demo-veri-uret.mjs), backend (seed) |
| QA-03 | DÜŞÜK | /panel "200 banka hareketi eşleşmesi bekliyor" | 1. `/panel` aç. | Demo'da bir kısmı eşleşmiş görünmeli ya da kart açıklanmalı | 200/200 satır `YENI`. Eşleştirme hiç yapılmamış; kart büyük alarm gibi görünüyor. | backend (seed), frontend |
| QA-04 | DÜŞÜK | /panel mobil (390px), `panel-mobil.png` | 1. 390px'te `/panel` aç. | Geliştirme göstergesi içerik üzerine binmemeli (ekran görüntüsü için) | Sol alttaki Next.js geliştirme düğmesi "Toplam alacak" başlığını ve tablo satırlarını kapatıyor. Dev-only, prod'da yok; ama ekran görüntüleri demo materyali olduğu için kırpılmalı ya da düğme gizlenmeli. | frontend |
| QA-05 | DÜŞÜK | /daireler mobil (390px), `daireler-mobil.png` | 1. 390px'te `/daireler` aç. | Durum ("Gecikmiş") bilgisi mobilde de görünmeli ya da alternatifi olmalı | Mobilde "Sakin" ve "Durum" kolonları gizleniyor; gecikmiş rozeti kayboluyor. Taşma yok. | frontend |
| QA-06 | DÜŞÜK | `demo-dosyalar/demo-veri/README.md` | 1. "Eksik yükümlülükler" paragrafını oku. | Liste veriyle aynı sayıda (4) | README 5 kalem sayıyor (asansör, jeneratör, hidrofor, 6 aylık, su). Veride Kasım'da yapılmayan 4 kayıt var (YK-01, 02, 03, 07). Hidrofor ve 6 aylık aynı YK-03 olabilir; dokümanın düzeltilmesi gerek. | arsiv |
| QA-07 | DÜŞÜK | Ürün kararı: `daireler.ts:56` | 1. Kuruş seviyesinde kalıntı (ör. C-14, 11,93 ₺) olan bir daireye bak. | Gecikmiş sayılma için bir eşik ya da kalem önceliği tanımlı olmalı | Eşik yok: 0,01 ₺ bile "gecikmiş". Hukuk/ürün kararı gerekiyor (hangi tutarın "gecikme" sayılacağı). Burak onayı önerilir. | arge, hukuk (karar), backend |

## 7. Öneriler

1. **QA-01 (önerilen düzeltme, uygulanmadı):** İki seçenek. (a) `gecikmis` kuralına anapara eşiği ekle (ör. ≥ 1 ₺ ya da kalem toplamı) ve bunu hukuk/ürün kararı olarak `docs/KARARLAR.md`'ye yaz. (b) Demo verisinde yakıt tahsilatını tam yap (QA-02 ile birlikte). İkisi birlikte yapılmalı; yalnızca eşik koyarsak demo verisi hâlâ yanlış kalır.
2. **QA-02:** `demo-veri-uret.mjs` mahsup üretimine gecikme tazminatını dahil et ya da seed'i tek kaynaktan (motor) üretilen mahsupla JSON'u yeniden üret. Ardından `kontrol.ts` içine JSON-motor karşılaştırması ekle.
3. QA-03, QA-04, QA-05: demo öncesi küçük UI/veri iyileştirmeleri; kritik değil.
4. QA-06: README düzeltmesi, arsiv.
5. Tahsilat oranı için yöntem notu panelde ya da dokümanda yazılmalı (pencere içi tahsil / tahakkuk; tazminat hariç).
6. Hukuki hesap (gecikme tazminatı oranı, kalıntı eşiği, tazminat önceliği `TAZMINAT_ONCE`) avukat onayına gönderilmeli. Hesap varsayımı olduğu için `docs/ONAY.md` kapsamında.

*Tüm veriler sahtedir. Bu rapor kod değiştirmeden, yalnızca okuma ve geçici betik çalıştırılarak hazırlanmıştır.*
