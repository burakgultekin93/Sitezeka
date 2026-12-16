TASLAK — AVUKAT ONAYI BEKLİYOR

# Hesap Motoru Test Senaryoları (G-04)

Backend bu senaryoları birebir teste çevirir (test adı `HS-xx:` ile başlar). Tüm adlar ve tutarlar sahtedir.

## Ortak kurallar (K-02, K-03, K-04, K-11)

- Oran: aylık %5 = 0,05. Para kuruşta tamsayı; hesap Decimal; `ROUND_HALF_UP`, kuruşa.
- Yöntem A (GUN_BAZLI): `tazminat = anapara × 0,05 / 30 × gün`. **Bölen 30 sabit** (gerekçe K-02; ayın gün sayısı alternatifi varsayılan değil, DOĞRULANMADI).
- Yöntem B (BASIT_TAM_AY): `tazminat = anapara × 0,05 × tamAy`. `tamAy` = vade tarihine n takvim ayı eklendiğinde (ay sonuna kırpılır; 31 Ocak + 1 ay = 28/29 Şubat) sonuç ≤ ödeme tarihi olan en büyük n. Kesirli ay sayılmaz.
- Gün = ödeme tarihi − vade (vade günü dahil değil, ödeme günü dahil). Negatifse 0.
- Yuvarlama her dönem/kalem sonunda, toplam yuvarlanmış değerlerin toplamıdır.
- Tazminat bazı = ödenmemiş anapara; birikmiş tazminat bazdan hariç (basit).
- Dağıtım: her pay kuruşa `floor`, artık kuruşlar kalan (kesir) büyükten küçüğe; beraberlikte yalnız daire sırası (A-1 önce; ONAY-07/17, KR-10; değişiklik 2026-12-04). Toplam = gider.
- Mahsup varsayılanı (taslak): `ESKI_BORC_ONCE` + kalem içinde `TAZMINAT_ONCE`.
- Tüm beklenen değerler "bu taslağın kurallarına göre"dir; hukuki kesinlik iddiası taşımaz (DOĞRULANMADI işaretli kurallara dayanır).

---

## A. Tek borç, gecikme tazminatı

### HS-01 — Tam ay, ay sonu (Ocak 31 → Şubat 28)
- Kural kartı: K-02, K-03
- Girdi: anapara 1.000,00 ₺; vade 2026-01-31; ödeme 2026-02-28; yöntem B.
- Adımlar: 31 Ocak + 1 ay = 28 Şubat 2026 (kırpma) ≤ 28 Şubat → tamAy = 1. 1000 × 0,05 × 1 = 50.
- Beklenen: tazminat **50,00 ₺** (5000 kuruş).

### HS-02 — Aynı tarihler, gün bazlı
- Kural kartı: K-02
- Girdi: anapara 1.000,00 ₺; vade 2026-01-31; ödeme 2026-02-28; yöntem A.
- Adımlar: gün = 28. 1000 × 0,05 / 30 × 28 = 46,6666… → 46,67.
- Beklenen: **46,67 ₺** (4667 kuruş). ONAY-04 notuyla uyumlu.

### HS-03 — Vade gününde ödeme
- Kural kartı: K-03
- Girdi: anapara 1.000,00 ₺; vade 2026-03-10; ödeme 2026-03-10; yöntem A (B de aynı).
- Adımlar: gün = 0.
- Beklenen: **0,00 ₺**.

### HS-04 — Vade ertesi (1 gün)
- Kural kartı: K-03
- Girdi: anapara 1.000,00 ₺; vade 2026-03-10; ödeme 2026-03-11; yöntem A.
- Adımlar: gün = 1. 1000 × 0,05 / 30 = 1,6666… → 1,67.
- Beklenen: **1,67 ₺**. (Yöntem B: tamAy 0 → 0,00 ₺.)

### HS-05 — 31 günlük ay (Mart)
- Kural kartı: K-02
- Girdi: anapara 2.500,00 ₺; vade 2026-03-01; ödeme 2026-04-01; yöntem A.
- Adımlar: gün = 31. 2500 × 0,05 = 125; 125 / 30 = 4,16666…; × 31 = 129,1666… → 129,17.
- Beklenen: **129,17 ₺**. Not: bölen 30 olduğundan tam bir ay (31 gün) %5'ten fazla (≈%5,17) çıkar. Yöntem B aynı girdide tamAy = 1 → 125,00 ₺. Avukat onayı gerektiren yan etki.

### HS-06 — Artık yıl Şubat (29 gün)
- Kural kartı: K-02
- Girdi: anapara 1.200,00 ₺; vade 2024-02-01; ödeme 2024-03-01; yöntem A.
- Adımlar: gün = 29. 1200 × 0,05 = 60; 60 / 30 = 2; × 29 = 58.
- Beklenen: **58,00 ₺**. Yöntem B: 01 Şubat + 1 ay = 01 Mart ≤ ödeme → tamAy = 1 → **60,00 ₺**.

### HS-07 — Şubat 28 gün (artık olmayan yıl)
- Kural kartı: K-02
- Girdi: anapara 1.200,00 ₺; vade 2025-02-01; ödeme 2025-03-01; yöntem A, ayrıca B.
- Adımlar: gün = 28. A: 2 × 28 = 56. B: tamAy = 1 → 60.
- Beklenen: A **56,00 ₺**; B **60,00 ₺**.

### HS-08 — Kıst gün (tam ay + artık gün)
- Kural kartı: K-02
- Girdi: anapara 800,00 ₺; vade 2026-01-15; ödeme 2026-03-10.
- Adımlar A: 15 Oca → 15 Şub = 31 gün; 15 Şub → 10 Mar = 13 + 10 = 23 gün; toplam 54. 800 × 0,05 / 30 = 1,3333…; × 54 = 72 (tam: 800 × 0,05 × 54 / 30 = 72).
- Adımlar B: 15 Şub ≤ 10 Mar; 15 Mar > 10 Mar → tamAy = 1 → 800 × 0,05 = 40.
- Beklenen: A **72,00 ₺**; B **40,00 ₺**.

### HS-09 — B yönteminde tamamlanmayan ay (süreksizlik)
- Kural kartı: K-02
- Girdi: anapara 1.000,00 ₺; vade 2026-01-31; ödeme 2026-02-27.
- Adımlar B: 31 Oca + 1 ay = 28 Şub > 27 Şub → tamAy = 0 → 0. A: gün = 27; 1000 × 0,05 / 30 × 27 = 45.
- Beklenen: B **0,00 ₺**; A **45,00 ₺**.

### HS-10 — İki tam ay
- Kural kartı: K-02
- Girdi: anapara 2.000,00 ₺; vade 2026-01-10; ödeme 2026-03-10.
- Adımlar B: 10 Şub, 10 Mar ≤ ödeme → tamAy = 2 → 2000 × 0,05 × 2 = 200. A: gün = 31 + 28 = 59; 2000 × 0,05 / 30 = 3,3333…; × 59 = 196,6666… → 196,67.
- Beklenen: B **200,00 ₺**; A **196,67 ₺**.

### HS-11 — Yıl geçişi
- Kural kartı: K-03
- Girdi: anapara 3.000,00 ₺; vade 2025-12-20; ödeme 2026-01-05; yöntem A.
- Adımlar: 20 Ara → 31 Ara = 11; → 5 Oca = +5; gün = 16. 3000 × 0,05 / 30 = 5; × 16 = 80.
- Beklenen: **80,00 ₺**.

### HS-12 — Yuvarlama beraberliği (ROUND_HALF_UP)
- Kural kartı: K-11
- Girdi: anapara 3,00 ₺ (300 kuruş); vade 2026-03-10; ödeme 2026-03-11; yöntem A.
- Adımlar: 3 × 0,05 / 30 × 1 = 0,005 ₺ = 0,5 kuruş → HALF_UP → 1 kuruş.
- Beklenen: **0,01 ₺** (banker's rounding 0,00 verirdi; test bunu yakalar).

## B. Kısmi ödeme ve mahsup

### HS-13 — Kısmi ödeme, TAZMINAT_ONCE
- Kural kartı: K-04, K-07
- Girdi: aidat 1.000,00 ₺, vade 2026-03-01. Ödeme-1: 400,00 ₺ (2026-03-11). Ödeme-2: kalanın tamamı (2026-03-31). Yöntem A, mahsup TAZMINAT_ONCE.
- Adımlar:
  1. 11 Mar: gün = 10; tazminat = 1000 × 0,05 / 30 × 10 = 16,6666… → 16,67.
  2. Ödeme 400,00: önce tazminat 16,67 kapanır; kalan 383,33 anaparadan düşer → anapara 616,67.
  3. 11 Mar → 31 Mar = 20 gün; baz 616,67: 616,67 × 0,05 / 30 × 20 = 20,5556… → 20,56.
  4. 31 Mar borç: 616,67 + 20,56 = 637,23. Ödeme-2 = 637,23 → bakiye 0,00.
- Beklenen: toplam tazminat **37,23 ₺** (16,67 + 20,56); ödeme-2 tutarı **637,23 ₺**; son bakiye **0,00 ₺**.

### HS-14 — Aynı girdi, ANAPARA_ONCE
- Kural kartı: K-04, K-07
- Girdi: HS-13 ile aynı; mahsup ANAPARA_ONCE.
- Adımlar:
  1. 11 Mar: tazminat 16,67 (tahakkuk, ödenmedi).
  2. Ödeme 400,00 tamamen anaparaya → anapara 600,00; birikmiş tazminat 16,67 açık kalır ve bazdan hariç (basit).
  3. 11 Mar → 31 Mar = 20 gün; baz 600,00: 600 × 0,05 / 30 × 20 = 20,00.
  4. 31 Mar borç: 600,00 + 16,67 + 20,00 = 636,67.
- Beklenen: toplam tazminat **36,67 ₺**; ödeme-2 tutarı **636,67 ₺**. HS-13 ile fark 0,56 ₺ (yönteme bağlılık görünür).

## C. Çoklu kalem

### HS-15 — Üç kalem, ödemesiz, birleşik bakiye
- Kural kartı: K-02, K-04
- Girdi: hesap tarihi 2026-04-10; yöntem A. Aidat 1.500,00 ₺ (vade 2026-03-05); Yakıt 2.400,00 ₺ (vade 2026-03-15); Demirbaş 600,00 ₺ (vade 2026-04-01).
- Adımlar: Aidat gün = 31 + 5 = 36: 1500 × 0,05 / 30 × 36 = 90. Yakıt gün = 31 − 5 = 26: 2400 × 0,05 / 30 × 26 = 104. Demirbaş gün = 9: 600 × 0,05 / 30 × 9 = 9.
- Beklenen: tazminat Aidat **90,00**, Yakıt **104,00**, Demirbaş **9,00**; toplam tazminat **203,00 ₺**; anapara toplamı 4.500,00 ₺; birleşik bakiye **4.703,00 ₺** (kalem toplamı = birleşik bakiye).

### HS-16 — Çok kalemde ödeme, ESKI_BORC_ONCE
- Kural kartı: K-07
- Girdi: HS-15 durumu; 2026-04-10'da 1.000,00 ₺ ödeme; mahsup ESKI_BORC_ONCE, kalem içinde TAZMINAT_ONCE.
- Adımlar: en eski vade: Aidat (05 Mar). Önce tazminat 90,00; kalan 910,00 anaparaya → Aidat anapara 590,00.
- Beklenen: Aidat bakiye **590,00** (tazminat 0); Yakıt 2.400,00 + 104,00; Demirbaş 600,00 + 9,00; toplam bakiye **3.703,00 ₺** (= 4.703,00 − 1.000,00).

## D. Gider dağıtımı

### HS-17 — Arsa payı, kuruş artığı (eşit paylar)
- Kural kartı: K-05, K-06
- Girdi: gider 100,00 ₺; A-1, A-2, A-3 arsa payı 100/300 (eşit); anahtar ARSA_PAYI.
- Adımlar: 10000 kuruş / 3 = 3333,33…; floor 3333 × 3 = 9999; artık 1 kuruş; kesirler eşit → beraberlik: bölüm sırası → A-1.
- Beklenen: A-1 **33,34**, A-2 **33,33**, A-3 **33,33**; toplam **100,00 ₺**. Artık, dağıtıma dahil bölümler arasında yazılır (beraberlik: yalnız daire sırası, ONAY-07/17; değerler eski kuralla da aynı).

### HS-18 — Arsa payı, farklı kesirler
- Kural kartı: K-05, K-06
- Girdi: gider 1.234,57 ₺ (123457 kuruş); Daire A-1: 100/1000; A-2: 250/1000; A-3: 300/1000; A-4: 350/1000.
- Adımlar (kuruş): 12345,7; 30864,25; 37037,1; 43209,95. floor: 12345; 30864; 37037; 43209 = 123455; artık 2. En büyük kesirler: 0,95 (A-4), 0,70 (A-1) → +1 kuruş.
- Beklenen: A-1 **123,46**; A-2 **308,64**; A-3 **370,37**; A-4 **432,10**; toplam **1.234,57 ₺**.

### HS-19 — Eşit dağıtım, artık kuruş
- Kural kartı: K-06
- Girdi: gider 100,01 ₺; 5 daire (A-1..A-5); anahtar ESIT (yönetim planı hükmü kaydı zorunlu).
- Adımlar: 10001 / 5 = 2000,2; floor 2000 × 5 = 10000; artık 1; kesirler eşit (0,2) → beraberlik: A-1.
- Beklenen: A-1 **20,01**; A-2..A-5 **20,00** (her biri); toplam **100,01 ₺**.

### HS-20 — Muaf bölüm hariç dağıtım
- Kural kartı: K-08
- Girdi: asansör gideri 900,00 ₺; A-1 arsa payı 200, A-2 300, A-3 500 (toplam 1000); Zemin-D1 (arsa payı 100) yönetim planıyla asansör giderinden muaf, dağıtım dışı.
- Adımlar: baz = 1000 (muaf hariç). 900 × 200/1000 = 180; 900 × 300/1000 = 270; 900 × 500/1000 = 450.
- Beklenen: A-1 **180,00**; A-2 **270,00**; A-3 **450,00**; Zemin-D1 **0,00**; toplam **900,00 ₺**.

## E. Sıfır, negatif ve uç durumlar

### HS-21 — Sıfır anapara
- Kural kartı: K-12
- Girdi: anapara 0,00 ₺; vade 2026-03-01; ödeme 2026-04-01; yöntem A.
- Beklenen: tazminat **0,00 ₺**; hata yok.

### HS-22 — Erken ödeme
- Kural kartı: K-03, K-12
- Girdi: anapara 1.000,00 ₺; vade 2026-03-10; ödeme 2026-03-05; yöntem A.
- Adımlar: gün = ödeme − vade = −5 → max(0, −5) = 0.
- Beklenen: tazminat **0,00 ₺**.

### HS-23 — Negatif girdi
- Kural kartı: K-12
- Girdi: anapara −100,00 ₺ (veya negatif ödeme); vade 2026-03-10; ödeme 2026-03-20.
- Beklenen: girdi doğrulama hatası (hesap yapılmaz, tazminat dönmez). İade/düzeltme ayrı kayıt türüdür.

### HS-24 — Fazla ödeme (alacak bakiyesi)
- Kural kartı: K-12
- Girdi: aidat 1.000,00 ₺; vade 2026-03-10; ödeme 1.100,00 ₺ aynı gün (2026-03-10).
- Adımlar: gün 0, tazminat 0; anapara kapanır; fazla 100,00.
- Beklenen: borç bakiyesi **0,00**; alacak bakiyesi **100,00 ₺** (mahsup/iade site ayarı, DOĞRULANMADI).

## F. Devir (açılış) bakiyesi (RP-7, ONAY-79 A) — TASLAK, AVUKAT ONAYI BEKLİYOR

Ortak: kalem DEVIR; varsayılan `devirTazminat=kapalı` (DEVIR tazminatsız, ONAY-79 A); açık ise vade = açılış tarihi, gün bazlı %5/30, ROUND_HALF_UP. Mahsup ESKI_BORC_ONCE + TAZMINAT_ONCE. Kaynak test: `packages/hesap/tests/rp7-devir.test.ts`. Hukuki dayanak (KMK m.20 vb.) DOĞRULANMADI; senaryolar ürün varsayımıdır. Elle doğrulama: HS-59, HS-61, HS-64 kuruşuna kadar yapıldı, test ile uyumlu.

### HS-59 — Devir borcu, ilk ödeme önce devire
- Kural kartı: K-04, K-07, ONAY-79 A
- Girdi: devir 1.250,00 ₺ (vade 2026-01-01); aidat 1.000,00 ₺ (vade 2026-02-01); 2026-02-10'da ödeme 500,00 ₺; hesap 2026-02-10; ayar kapalı.
- Adımlar: en eski borç devir, tazminatsız → 500,00 tamamı devir anaparasına (kalan 750,00); aidat 9 gün: 100000 × 0,05 / 30 × 9 = 1500 kuruş.
- Beklenen: devir kalan **750,00**; aidat anapara 1.000,00 dokunulmamış, aidat tazminatı **15,00**; borç bakiyesi **1.765,00 ₺** (176500 kuruş). Devir yokken aynı ödeme: 15,00 tazminat + 485,00 anapara → bakiye **515,00 ₺**.

### HS-60 — Devir alacağı = avans
- Kural kartı: K-12, HS-24, ONAY-24
- Girdi: açılışta alacak 752,50 ₺ (2026-01-01); aidat 1.000,00 ₺ vade 2026-02-01.
- Beklenen: borç yokken (01-15) alacak **752,50**, borç 0. 02-01 (vade günü): avans mahsup → alacak **0**, vadesi gelmiş = borç = **247,50 ₺**, tazminat 0. 01-20: avans durur (**752,50**), vadesi gelmiş 0, Yaklaşan **1.000,00 ₺**.

### HS-61 — devirTazminat ayarı
- Kural kartı: ONAY-79 A
- Girdi: devir 1.250,00 ₺, vade 2026-01-01, ödeme yok.
- Adımlar (açık): 01-01 → 06-30 = 30+28+31+30+31+30 = 180 gün; 125000 × 0,05 / 30 = 208,333…/gün × 180 = 37500.
- Beklenen: kapalı → tazminat **0**, borç **1.250,00**. Açık → tazminat **375,00**, borç **1.625,00 ₺**. Açık, vade günü **0**; ertesi gün 208,33 → **2,08 ₺**. Kapalıyken diğer kalemler (aidat) etkilenmez.

### HS-62 — Kiracıya devir yansımaz
- Kural kartı: K-09 (kiracı yalnız anapara), ONAY-79
- Girdi: kira başı 2026-01-15, sonu yok; kalanlar: DEVIR 1.250,00 (dönem 2026-01), AIDAT 500,00 (dönem 2026-02).
- Beklenen: kiracı en çok **500,00**; malik sorumlu **1.750,00**; kesişen dönemler yalnız `2026-02` (DEVIR hariç). Kalem alanı yoksa eski davranış aynı.

### HS-63 — Devir tek ödemeyle kapanır
- Girdi / Beklenen: ödeme 1.250,00 (2026-03-01) → borç **0**, alacak **0**. Ödeme 1.262,34 → borç 0, alacak **12,34 ₺** (avans). Borç ve ödeme yoksa bakiye **0**. Not: ayar kapalıyken 03-01'de devir tazminatı 0 olduğundan tam kapanır.

### HS-64 — Kısmi ödeme, ayar açık, kuruş yuvarlama
- Girdi: devir 1.250,50 ₺ (2026-01-01); 2026-01-11 ödeme 500,00 ₺; hesap 2026-01-31; ayar açık; TAZMINAT_ONCE.
- Adımlar: t1 = 125050 × 0,05 / 30 × 10 = 2084,1666… → **2084**; ödeme: önce tazminat 2084, kalan 47916 anaparaya → anapara 77134. t2 = 77134 × 0,05 / 30 × 20 = 2571,1333… → **2571** (20 gün).
- Beklenen: toplam tazminat **46,55 ₺** (4655); borç bakiyesi 771,34 + 25,71 = **797,05 ₺** (79705 kuruş).

### HS-65 — Malik devir alacağı kiracı dönem borcuna otomatik mahsup edilmez (ONAY-80 A) — TASLAK, AVUKAT ONAYI BEKLİYOR
- Kural kartı: K-09 (kiracı yalnız anapara ve kendi dönemi), HS-60, HS-62; kaynak test: `packages/hesap/tests/rp8-malik-avansi.test.ts`. Dayanak DOĞRULANMADI; ürün varsayımıdır (Burak 2026-12-15 onayı).
- (a) Girdi: malik devir alacağı 1.000,00 ₺ (2026-01-01); kiracı sorumlu aidat 800,00 ₺ vade 2026-02-01. Beklenen: 02-01'de mahsup **yok**; alacak **1.000,00** bekler, borç **800,00**; bekleyen malik avansı 1.000,00, kiracı borcuna uygulanabilir **800,00**. 02-10 (9 gün): tazminat 80000 × 0,05 / 30 × 9 = **12,00 ₺**; uygulanabilir **812,00**. Kapsamsız (eski davranış) aynı veri: avans 02-01'de aidata 800,00 düşerdi.
- (b) Aynı alacak + malik demirbaşı 600,00 (vade 02-01): demirbaşa **600,00** düşer; kalan **400,00** bekler; kiracı aidatı aynı vadede ve kalem sırasında önde olsa bile dokunulmaz (800,00 açık).
- (c) Onaylı uygulama 300,00 (02-01): kiracı borcu **500,00**, malik avansı **700,00** bekler; net (alacak − borç) değişmez (200,00). Tam uygulama 800,00: borç 0, malik avansı 200,00. 02-10'da uygulama, 12.345 kuruş aidat: tazminat 12345 × 0,05 / 30 × 9 = 185,175 → **185**; 125,30 ₺ uygulama borcu sıfırlar (önce tazminat, sonra anapara).
- (d) Uygulanan parça kiracı borcundan fazlaysa fazlası malik borcuna **gitmez** (avans olarak kalır). Ödeme ve borç yoksa tüm değerler 0.
- Muhasebe: 340 B (malik carisi) / 120 A (kiracı carisi, kalem bazlı), kasa yok; tazminat payı ONAY-65 gereği 380 B / 642 A. Geri al: ters fiş + malik devir alacağı eski tarihiyle yeniden.

---

## G. Genel kurul nisap (G-28, K-15..K-19) — TASLAK, AVUKAT ONAYI BEKLİYOR

Ortak: N = 48 oy (bölüm), T = 12000 pay (payda 12000). "Yarıdan fazla": `2*x > toplam`. Eşikler: oy ≥ 25, pay ≥ 6001. Karar modeli varsayılan `TOPLAM` (ONAY-GK-3). Tüm eşikler DOĞRULANMADI; fonksiyon bunları ayardan almalı. Girdiler tam sayı (pay birimi).

### GK-01 — İlk toplantı, sayı ve pay çoğunluğu var, karar kabul
- Kural kartı: K-15
- Girdi: sıra=1; katılan 30 oy / pay 7800; madde: kabul 26 oy / pay 6600, ret 4 oy / pay 1200.
- Beklenen: toplantı nisabı **sağlandı** (30 ≥ 25; 7800 ≥ 6001). Karar: **KABUL** (TOPLAM: 26 ≥ 25 ve 6600 ≥ 6001; KATILAN: 26 > 15 ve 6600 > 3900). İki model aynı.

### GK-02 — Sayı çoğunluğu var, arsa payı çoğunluğu yok
- Kural kartı: K-15
- Girdi (a): sıra=1; katılan 26 oy / pay 5400.
- Beklenen (a): oy 26 ≥ 25 sağlandı; pay 5400 < 6001 **sağlanmadı** → toplantı nisabı **YOK**, toplantı yapılamaz, ikinci toplantıya geçilir.
- Girdi (b): sıra=1; katılan 30 oy / pay 7000; kabul 25 oy / pay 5800, ret 5 oy / pay 1200.
- Beklenen (b): toplantı nisabı sağlandı (30; 7000). TOPLAM: oy 25 ≥ 25 sağlandı, pay 5800 < 6001 **sağlanmadı** → **KABUL EDİLMEDİ**. KATILAN: 25 > 15 ve 5800 > 3500 → kabul. Modeller **farklı**: sihirbaz uyarı göstermeli ("karar modeli avukat onayına tabi", ONAY-GK-3).

### GK-03 — Paylı mülkiyet (bir bölüm, iki malik, tek oy)
- Kural kartı: K-18
- Girdi: sıra=1; 25 bölüm temsil edilir. Bunlardan biri B-5 (sahte), iki paydaş (pay 125 + 125 = 250), ikisi de katılır, temsilci seçilmiş. Diğer 24 bölümün pay toplamı 5800.
- Beklenen (a): katılan **oy = 25** (26 malik kaydı, 25 oy); pay = 5800 + 250 = **6050**. Toplantı nisabı sağlandı (25 ≥ 25; 6050 ≥ 6001). Malik kaydı sayılırsa (26) hatalıdır: test oy sayısının bölüm bazlı olduğunu doğrular.
- Beklenen (b): yalnız bir paydaş katılır, temsil yetkisi yok → o bölüm **oy sayılmaz + uyarı**; katılan oy = 24, pay = 5800 (veya paydaş payı 125 sayılırsa 5925; her iki durumda 24 < 25) → toplantı nisabı **YOK**. (Paydaşın payının hazır sayımına girip girmemesi ONAY-GK-5.)

### GK-04 — Vekâlet sınırı aşımı
- Kural kartı: K-19
- Girdi (a): N = 48 (>40). Sınır = floor(48*5/100) = **2**. Vekil V1 (sahte) 3 malik adına vekil: B-1, B-2, B-3.
- Beklenen (a): sayılan vekâlet **2**, aşan **1** (uyarı; hangi vekâletin düşeceği kullanıcıya sorulur; varsayılan: sıradaki son). Katılan oy toplamı bu 1 oy kadar azalır.
- Girdi (b): N = 30 (≤ 40). Sınır = **2**. Vekil V2, 3 maliki temsil eder.
- Beklenen (b): sayılan **2**, aşan **1**.
- Girdi (c): N = 48, vekil V3 2 malik adına → aşım yok (2 ≤ 2), uyarı yok.
- Not: yuvarlama (floor) ve vekilin kendi oyunun dahil olup olmadığı DOĞRULANMADI (ONAY-GK-6).

### GK-05 — İkinci toplantı
- Kural kartı: K-14, K-16
- Girdi: ilk toplantı 2026-12-15 (çağrı yapıldı 2026-11-30), katılan 20 oy / pay 5000 → nisap sağlanamadı. İkinci toplantı 2026-12-22; katılan 15 oy / pay 3600; madde: kabul 9 oy / pay 2100, ret 6 oy / pay 1500.
- Beklenen: çağrı süresi: 2026-12-15 − 2026-11-30 = **15 gün** (≥ 15 sağlandı; gün sayım yöntemi DOĞRULANMADI). İlk toplantı nisabı: 20 < 25 **sağlanmadı**. İkinci toplantı: aralık **7 gün** (≥ 7 sağlandı); toplantı nisabı **aranmaz**; karar (KATILAN): 9 > 7,5 (2*9 = 18 > 15) ve 2100 > 1800 (4200 > 3600) → **KABUL**. TOPLAM modeline göre aynı karar (9 < 25) KABUL EDİLMEZ; ikinci toplantıda KATILAN uygulanır. Madde nitelikli (4/5) ise ikinci toplantı kolaylığı yok → GK-06 mantığı.

### GK-06 — Nitelikli çoğunluk (4/5) örneği
- Kural kartı: K-17
- Girdi: madde `DORTTE_BIR_BES` (örnek; hukuki dayanak DOĞRULANMADI). Eşikler: oy ≥ ceil(4*48/5) = **39**; pay ≥ 4*12000/5 = **9600**.
- Girdi (a): kabul 40 oy / pay 9500. Beklenen (a): oy sağlandı, pay 9500 < 9600 → **KABUL EDİLMEDİ**.
- Girdi (b): kabul 39 oy / pay 9600. Beklenen (b): **KABUL** (eşitlik sağlar: "beşte dördü" ≥ varsayımı, DOĞRULANMADI).
- Girdi (c): sıra=2, kabul 20 oy / pay 5000, katılan 20 / 5000. Beklenen (c): nitelikli madde için ikinci toplantı kolaylığı yok → **KABUL EDİLMEDİ**.

---

## Elle doğrulama için önerilen senaryolar (İŞ-03)

**HS-02** (gün bazlı, bölen 30), **HS-13** (kısmi ödeme + mahsup, en çok adım), **HS-18** (kuruş artığı dağıtımı). Kapsam: yöntem farkı, mahsup, dağıtım.
