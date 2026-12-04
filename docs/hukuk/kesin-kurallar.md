TASLAK — AVUKAT ONAYI BEKLİYOR

# Kesin Kurallar (backend'in kodda kesinleştireceği liste) — KR-01 … KR-50

Tarih: 2026-12-04. Hazırlayan: hukuk ajanı. Son onay: avukat Burak Gültekin.
Dayanak: ONAY-17 (Burak, 2026-12-04): `avukat-sorulari.md` varsayımları (ONAY-04/07/09/14 ve ihtar eşiği ≥3 ay dahil) **ürün varsayılanı** oldu. Bu, ürünün hesap/öneri davranışının kesinleşmesidir; **kanun metni doğrulandı anlamına gelmez**. Mevzuat atıflarının (KMK m.20, m.22, m.29-33, m.37-41; TBK m.100, m.101, m.117, m.147; İİK m.58, m.68) birincil metin teyidi hâlâ DOĞRULANMADI (`kurallar.md`, `avukat-sorulari.md` "Mevzuat teyidi"). Kod bu nedenle her eşiği **ayar (config)** olarak tutar; değer değişirse tek noktadan güncellenir.
Bu belge kesin hukuki görüş değildir; yazılım kuralı özetidir.

Okuma: "Ayarla değişir mi" = site yöneticisi/yönetici ekranından değişebilir mi. "Sabit" = yalnız kod/ONAY ile değişir.
Para: Decimal, `ROUND_HALF_UP`, kuruşa. Tarih: Europe/Istanbul takvim günü. Tüm adlar/tutarlar sahtedir.
Test eşleme: mevcut HS-01…HS-24 ve GK-01…GK-06 `test-senaryolari.md` içinde durur; **yeni senaryolar HS-25'ten devam eder ve bu dosyanın bölüm 6'sında tam metniyle yazılıdır**; backend ikisini de birebir test eder (test adı `HS-xx:` / `GK-xx:`).

---

## 1. Gecikme tazminatı ve hesap (K-01…K-12, ONAY-04/06/07)

### KR-01 — Oran
- Kural: Gecikme tazminatı oranı aylık %5 (`oranAylik = 0.05`).
- Varsayılan: 0,05. Ayarla: **Hayır** (mevzuat sabiti; tek noktadan güncellenir). Yönetim planıyla daha düşük oran: ayar adayı, varsayılan kapalı (DOĞRULANMADI).
- Kaynak: K-01, ONAY-04, S-H01. Mevzuat: KMK m.20 (DOĞRULANMADI, güncel/7579 metni teyit bekliyor).
- Test: HS-02 (1.000 ₺, 28 gün → 46,67 ₺).

### KR-02 — Gün bazlı kıst formülü
- Kural: `tazminat = anapara × 0,05 ÷ 30 × gün`; sonuç kuruşa ROUND_HALF_UP.
- Varsayılan: yöntem `GUN_BAZLI` (A). Ayarla: **Evet** (A/B, KR-07), varsayılan A.
- Kaynak: K-02, ONAY-04 (C yapısı, varsayılan A).
- Test: HS-02, HS-04 (1 gün → 1,67), HS-08, HS-10, HS-11, HS-12 (0,5 kuruş → 0,01).

### KR-03 — Bölen 30 sabit
- Kural: Bölen her zaman 30 (ayın gün sayısı kullanılmaz). Yan etki: 31 günlük ay ≈ %5,17.
- Varsayılan: 30. Ayarla: **Hayır** (ONAY-07; `AY_GUN` alternatifi koda konmaz).
- Kaynak: K-02, ONAY-07, S-H02.
- Test: HS-05 (2.500 ₺, 31 gün → 129,17 ₺), HS-06, HS-07.

### KR-04 — Gün sayımı ve vade
- Kural: `gün = max(0, ödemeTarihi − vade)`; vade günü gecikme sayılmaz, ödeme günü dahil. Vade resmî tatile/hafta sonuna denk gelirse **kaymaz**.
- Varsayılan: kayma yok (`vadeTatilKaydir=false`). Ayarla: parametre var ama **varsayılan kapalı; kullanıcı ekranında sunulmaz** (ONAY-07).
- Kaynak: K-03, ONAY-07, S-H04.
- Test: HS-03, HS-04, HS-22, **HS-27** (vade Cumartesi).

### KR-05 — Basit hesap (tazminata tazminat yok)
- Kural: Baz = ödenmemiş anapara; birikmiş tazminat bazdan hariç.
- Varsayılan: basit. Ayarla: **Hayır**.
- Kaynak: K-04, S-H05 (TBK m.121 atfı DOĞRULANMADI).
- Test: HS-13, HS-14, **HS-28**.

### KR-06 — Yuvarlama zamanı
- Kural: Her dönem/kalem sonunda kuruşa yuvarla; toplam = yuvarlanmış değerlerin toplamı.
- Varsayılan: dönem/kalem sonu. Ayarla: **Hayır**.
- Kaynak: K-11, ONAY-07.
- Test: HS-12, HS-15 (90,00 + 104,00 + 9,00 = 203,00 ₺).

### KR-07 — Tam ay yöntemi (yalnız ayarla açılır)
- Kural: `tazminat = anapara × 0,05 × tamAy`; tamAy = vadeye n takvim ayı eklenince (ay sonuna kırpılır) ödeme tarihini aşmayan en büyük n (tamamlanan ay; başlanan ay yok).
- Varsayılan: kapalı (yöntem A). Ayarla: **Evet**; B seçilirse "yönetim planı/kurul kararı dayanağı" alanı **zorunlu** (boşsa doğrulama hatası).
- Kaynak: K-02, ONAY-04, ONAY-07, S-H03.
- Test: HS-01, HS-07, HS-08, HS-09, HS-10, **HS-30** (dayanak zorunlu).

### KR-08 — Mahsup: kalem içi sıra
- Kural: Kısmi ödeme önce o kalemin birikmiş gecikme tazminatını, sonra anaparayı kapatır (`TAZMINAT_ONCE`). Borçlunun ödemede açık belirlemesi (alan doluysa) ayardan önce uygulanır. Ekranda "yönetim planınızı da kontrol edin" uyarısı (ayar metni: `ayar-mahsup-metinleri.md`, `ayar-metni-mahsup.md`).
- Varsayılan: `TAZMINAT_ONCE`. Ayarla: **Evet** (`ANAPARA_ONCE`).
- Kaynak: K-07, ONAY-06, S-H06 (TBK m.100/101; tazminatın "faiz" sayılması DOĞRULANMADI).
- Test: HS-13, HS-14, HS-16, **HS-28**.

### KR-09 — Mahsup: kalemler arası sıra
- Kural: Birden çok kalemde önce vadesi en eski kalem (`ESKI_BORC_ONCE`); aynı vadede kalem sırası Aidat > Yakıt > Demirbaş > diğer.
- Varsayılan: `ESKI_BORC_ONCE`. Ayarla: **Evet** (`KALEM_SIRASI`).
- Kaynak: K-07, ONAY-06.
- Test: HS-16, **HS-29** (iki ayar yan yana).

### KR-10 — Kuruş artığı (largest remainder)
- Kural: Paylar kuruşa `floor`; artık kuruşlar kalan (kesir) büyükten küçüğe; beraberlikte **daire sırası (A-1 önce)**; toplam = gider tutarı. Artık, dağıtıma dahil bölümlerde kalır (yuvarlama kasası yok).
- Varsayılan: daire sırası. Ayarla: **Hayır**.
- Kaynak: K-06, ONAY-07, S-H08. Beraberlikte yalnız daire sırası onaylıdır (ONAY-07/17); K-06 ve test-senaryolari 2026-12-04'te buna göre güncellendi. Fark yalnız arsa payları farklı ve kalanlar eşit olduğunda görünür; **HS-25** ayırt eder. Q-1 KAPANDI.
- Test: HS-17, HS-18, HS-19, **HS-25**.

### KR-11 — Muafiyet ve katılan bölümler
- Kural: Kalem başına `katilanBolumler`; muaf bölüm dağıtım dışı, payda = katılanların toplam arsa payı; muaf kayıt için yönetim planı referansı zorunlu.
- Varsayılan: muafiyet yok. Ayarla: **Evet** (kalem düzeyinde).
- Kaynak: K-08, S-H09 (kapıcı/sığınak/blok payı: varsayılan yok, DOĞRULANMADI).
- Test: HS-20.

### KR-12 — Sıfır, erken ve negatif girdi
- Kural: Anapara 0 → tazminat 0; ödeme < vade → gün 0; negatif anapara/ödeme → doğrulama hatası (hesap yapılmaz).
- Varsayılan: sabit. Ayarla: **Hayır**.
- Kaynak: K-12.
- Test: HS-21, HS-22, HS-23.

### KR-13 — Fazla ödeme
- Kural: Ödeme > borç → fazlası alacak bakiyesi olarak tutulur; ileri dönem mahsubu veya iade yöneticinin açık işlemiyle yapılır (otomatik mahsup yok).
- Varsayılan: alacak bakiyesi, otomatik mahsup yok. Ayarla: **Evet** (otomatik mahsup seçeneği ayar adayı; hukuki sonuç doğurduğu için DOĞRULANMADI).
- Kaynak: K-12.
- Test: HS-24.

### KR-14 — Devir (açılış) bakiyesine tazminat işletilmez
- Kural: Açılış/devir bakiyesi olarak girilen kalem (`devir=true`) tazminat doğurmaz; bakiye düz anapara taşınır.
- Varsayılan: işletilmez. Ayarla: **Hayır**.
- Kaynak: S-H07 (ONAY-17 onaylı varsayım).
- Test: **HS-26**.

---

## 2. Malik / kiracı sorumluluğu (K-10, K-28, ONAY-14)

### KR-15 — Devirde eski borç
- Kural: Bağımsız bölüm devrinde eski borç **otomatik yeni malike yansıtılmaz**; önceki malik carisinde kalır. Devir kaydı: devir tarihi, kapanış bakiyesi. Ekranda uyarı: "Devirde yeni malikin sorumluluğu avukata danışılmalı" (kanun hükmü DOĞRULANMADI, S-M04/S-M05).
- Varsayılan: yansıtma yok. Ayarla: **Hayır** (varsayılan davranış; istisna ayar yok).
- Kaynak: K-10, K-28, ONAY-14, S-M04.
- Test: **HS-34**.

### KR-16 — Kiracı müteselsil sorumluluk (dönemle sınırlı)
- Kural: Aidat borcunda malik birincil sorumludur. Kiracı **müteselsil** sorumlu, ancak **yalnız kira süresiyle kesişen aidat dönemleri** için ve bu dönemlerin kalan anaparası ile sınırlı: `kiracıSorumluTutar = Σ kalanAnapara(dönem) ; dönem takvim ayı ile [kiraBaşı, kiraSonu] kesişiyorsa`. Kiracıdan talep edilebilir tutar bu sınırı, hiçbir halde toplam alacağı aşamaz. Tazminat kiracı sorumluluğuna dahil değildir; hesap yalnız anapara üzerindedir (Q-2 KAPANDI, ONAY-18).
- Varsayılan: müteselsil + dönemle sınırlı. Ayarla: **Hayır** (kiracı sorumluluğunu kapatma/genişletme ayarı yok).
- Kaynak: K-10, K-28, ONAY-14, S-M01 (hükmün numarası m.20 son fıkra mı m.22 mi: DOĞRULANMADI).
- Test: **HS-31**.

### KR-17 — Kiracı ödemesi malik carisine işlenir
- Kural: Kiracının ödemesi "malik adına ödeme" olarak malik carisine; `odeyenSifat=KIRACI`; kiracı sorumluluk bakiyesi azalır; kiracı ile malik arasındaki kira mahsubu ürün dışı (makbuza not). Dönem beyanı yoksa ödeme **önce kira dönemiyle kesişen dönemlere** mahsup edilir (`kiraciOdemeMahsup=KIRA_DONEMI_ONCE`, ONAY-18).
- Varsayılan: `KIRA_DONEMI_ONCE`. Ayarla: **Evet** (`CARI_SIRASI` = cari mahsup sırası).
- Kaynak: K-10, K-28, ONAY-14.
- Test: **HS-32**.

### KR-18 — Gider türüne göre varsayılan sorumlu
- Kural: Aidat → MALIK birincil (KR-16); demirbaş/yatırım → MALIK; yakıt → varsayılan MALIK; `KIRACI_BIRINCIL` yalnızca site ayarı **ve** dayanak (yönetim planı/kurul kararı metni) dolu ise; dayanak boşsa doğrulama hatası.
- Varsayılan: MALIK. Ayarla: **Evet** (yalnız yakıt, dayanakla).
- Kaynak: K-28, ONAY-14, S-M02.
- Test: **HS-33**.

---

## 3. İhtar ve takip eşikleri (borclu-takip/README.md, K-29, ONAY-17)

"Başlamış ay" = vadesi **geçmiş** (vade ertesi günden itibaren) ve kalan anaparası > 0 olan aidat dönemi sayısı.

### KR-19 — K-1 / K-2 öneri kademesi
- Kural: K-1 (nazik hatırlatma): ≥1 başlamış ay **ve** en eski açık vade + 7 gün geçmiş. K-2: ≥2 başlamış ay. K-0 (vade öncesi bilgi) ayar `k0Aktif`, varsayılan kapalı. K-2 için "K-1'den 30 gün sonra hâlâ açık" tetiği ayrıca ayar `k2KaldiGun=30`.
- Varsayılan: `k1Gun=7`, `k2Ay=2`. Ayarla: **Evet** (`k1Gun`, `k2Ay`, `k0Aktif`).
- Kaynak: borclu-takip/README §2 (ürün önerisi, kanundan gelmez), S-B01, ONAY-17.
- Test: **HS-36**.

### KR-20 — İhtar öneri eşiği (≥3 başlamış ay)
- Kural: K-3 (ihtar önerisi) = `başlamışAy ≥ 3` **VE** `toplamKalanAnapara ≥ ihtarEsikTutar`; `ihtarEsikTutar` varsayılanı = 2 × güncel aylık aidat. İkisinden biri eksikse en fazla K-2 önerilir ve "İhtar yine de hazırlanabilir" notu çıkar.
- Varsayılan: `k3Ay=3`, `ihtarEsikTutar = 2 × aylık aidat`. Ayarla: **Evet** (`k3Ay`, `ihtarEsikTutar`).
- Kaynak: borclu-takip/README §2, S-B01 ⭐, ONAY-17.
- Test: **HS-35**, **HS-36**, **HS-37**.

### KR-21 — İhtar ne zorunlu ne engelli
- Kural: "İhtar hazırla" düğmesi her kademede, her dairede açıktır; eşik altında yalnız bilgi notu. Her ihtar yönetici onayından geçer, otomatik gönderilmez. Bilgi notu: "Ödeme günü belli aidatta temerrüt için ihtar gerekmeyebilir; yine de delil ve uzlaşma için çekilebilir. Net bilgi için avukatınıza danışın. — DOĞRULANMADI."
- Varsayılan: açık. Ayarla: **Hayır** (Burak kararı 2026-11-30, S-B02).
- Test: UI/e2e (hesap testi yok): eşik altında düğme `enabled`.

### KR-22 — Yalnız tazminat borcunda ihtar önerilmez
- Kural: `toplamKalanAnapara = 0` ve tazminat > 0 ise K-3 ve sonrası önerilmez.
- Varsayılan: önerilmez. Ayarla: **Hayır** (S-B03).
- Test: **HS-38**.

### KR-23 — Muhatap ve kiracıya kopya
- Kural: K-1/K-2 hatırlatması aidat kiracıdaysa kiracıya; **K-3 ve sonrası yalnız malike**. İhtarda kiracıya kopya varsayılan **kapalı** (`kiraciyaKopya=false`); açılması ayrı ONAY ister.
- Varsayılan: kapalı. Ayarla: **Hayır** (ONAY-14, ONAY-4/S-M03).
- Test: **HS-39**.

### KR-24 — Zamanaşımı uyarısı
- Kural: Kalemin vadesinden 4 yıl dolunca "zamanaşımı yaklaşıyor" işareti (5 yıl varsayımı); yalnız uyarı, hesap/tahsilat engellenmez.
- Varsayılan: `zamanasimiUyariYil=4`. Ayarla: **Evet**.
- Kaynak: S-B05 (TBK m.147/1 DOĞRULANMADI).
- Test: **HS-40**.

---

## 4. Genel kurul (K-13…K-22, ONAY-09)

Nisap modeli: oy birimi = bağımsız bölüm (N); arsa payı = pay/payda (T), tam sayı; "yarıdan fazla" = `2×x > toplam`; eşitlik **sağlamaz**.

### KR-25 — Çağrı süresi
- Kural: varsayılan `TAM_GUN_HARIC`: çağrı ve toplantı günü hariç tam 15 gün → `toplantı − çağrı ≥ 16` (tarih farkı). Aksi halde engel değil **uyarı**. Tebliğ: imza karşılığı / taahhütlü mektup; e-posta/SMS tek başına yeterli sayılmaz uyarısı.
- Varsayılan: `cagriMinGun=15`, `cagriSayim=TAM_GUN_HARIC` (eşik fark ≥16). Ayarla: **Evet** (`FARK` = fark ≥15).
- Kaynak: K-14, ONAY-09, ONAY-18 (Q-3 KAPANDI), S-G02 (KMK m.29 DOĞRULANMADI).
- Test: **HS-41**, GK-05.

### KR-26 — İkinci toplantı aralığı
- Kural: İkinci toplantı tarihi çağrıda zorunlu ve `ikinci − ilk ≥ 7` gün.
- Varsayılan: `ikinciToplantiMinGun=7`. Ayarla: **Evet**.
- Kaynak: K-14, K-16, ONAY-09.
- Test: **HS-42**, GK-05.

### KR-27 — Toplantı nisabı (ilk toplantı)
- Kural: `2×katılanOy > N` **VE** `2×katılanPay > T`.
- Varsayılan: sayı ve pay birlikte. Ayarla: **Hayır** (eşik oranı ayar; model sabit).
- Kaynak: K-15, ONAY-09 (KMK m.30, DOĞRULANMADI).
- Test: GK-01, GK-02(a), **HS-43** (eşitlik).

### KR-28 — Karar nisabı
- Kural: `kararModeli = TOPLAM` (varsayılan): kabul oy ve kabul pay, N ve T'nin yarısından fazla. `KATILAN`: kabul > katılanın yarısı (oy ve pay). İki model farklı sonuç verirse UI uyarı.
- Varsayılan: TOPLAM (sıkı). Ayarla: **Evet** (TOPLAM/KATILAN).
- Kaynak: K-15, ONAY-09, S-G01 ⭐ (ONAY-GK-3).
- Test: GK-01, GK-02(b).

### KR-29 — İkinci toplantıda nisap
- Kural: sıra=2 ise toplantı nisabı aranmaz; karar `KATILAN` modeliyle, sayı ve pay birlikte. Nitelikli (KR-30) maddede kolaylık yok.
- Varsayılan: `SAYI_VE_PAY` (katılan oy ve pay birlikte). Ayarla: **Hayır**.
- Kaynak: K-16, S-G01, ONAY-18 (Q-4 KAPANDI).
- Test: GK-05, **HS-46**.

### KR-30 — Nitelikli çoğunluk
- Kural: `DORTTE_BIR_BES`: `5×kabulOy ≥ 4×N` **VE** `5×kabulPay ≥ 4×T`; `OYBIRLIGI`: tümü. Bu maddelerde ikinci toplantı kolaylığı kapalı, "nisap türü avukat onayına tabi" uyarısı. Liste K-17.
- Varsayılan: demo gündemi yalnız BASIT. Ayarla: **Evet** (madde bazında `nisapTuru`).
- Kaynak: K-17, S-G05 (KMK m.19, m.28 DOĞRULANMADI).
- Test: GK-06, **HS-45**.

### KR-31 — Paylı mülkiyette oy
- Kural: Bölüm başına tek oy; paylı bölümde `temsilciMalikId` zorunlu; temsil yetkisi yoksa oy sayılmaz + uyarı. Malik başına üst sınır ayarı `maxOyOrani` (boş = kapalı).
- Varsayılan: kapalı üst sınır. Ayarla: **Evet** (`maxOyOrani`).
- Kaynak: K-18, ONAY-09, S-G03 (ONAY-GK-5).
- Test: GK-03.

### KR-32 — Vekâlet sınırı
- Kural: `vekilSiniri(N) = 2` eğer `N ≤ 40`; aksi halde `floor(N × 5 ÷ 100)`. Aşan vekâlet toplam dışı + uyarı; hangisinin düşeceğini kullanıcı seçer (varsayılan: sıradaki son). Vekilin kendi oyu ayrı sayılır.
- Varsayılan: `vekaletYuzde=5`, `kucukYapiLimit=40`, `kucukYapiVekil=2`. Ayarla: **Evet**.
- Kaynak: K-19, ONAY-09, S-G04 (KMK m.31, DOĞRULANMADI).
- Test: GK-04, **HS-44**.

### KR-33 — Kiracı genel kurulda
- Kural: Kiracı oy kullanamaz; yalnız vekil olarak (KR-32 sınırına tabi) veya "dinleyici" (oy dışı). Hazirunda kiracı kategorisi/verisi yok.
- Varsayılan: sabit. Ayarla: **Hayır**.
- Kaynak: K-20, S-G06.
- Test: GK-04 (vekil sayımı); kiracı verisinin hazirunda yokluğu: şablon testi.

### KR-34 — Olağan toplantı zamanı
- Kural: Olağan toplantı tarihi, ayar ayı (varsayılan Ocak) dışında ise **uyarı** (engel yok). Olağanüstü: gerekçe + talep eden zorunlu.
- Varsayılan: `olaganToplantiAyi=1`. Ayarla: **Evet**.
- Kaynak: K-13 (KMK m.29, DOĞRULANMADI).
- Test: **HS-47**.

### KR-35 — Kararın bildirimi / iptal davası süresi (yalnız hatırlatma)
- Kural: `iptalSonTarih = karar + iptalDavaSuresiAy ay`; `azamiSure = karar + azamiSureAy ay`; ay sonuna kırpılır; "hukuki hesap değildir" etiketi.
- Varsayılan: 1 ay / 6 ay. Ayarla: **Evet**.
- Kaynak: K-22, S-G07 (KMK m.33, DOĞRULANMADI).
- Test: **HS-48**.

---

## 5. İşletme projesi ve saklama (K-27, K-24, ONAY-14)

### KR-36 — İşletme projesi itiraz süresi
- Kural: `itirazSonTarihi = tebligTarihi + itirazGun` (takvim günü); 7 gün ayar; 7579 sonrası akış (onay mercii, süre) **DOĞRULANMADI** (S-D01 ⭐), kod yalnız tarih hesaplar, durum geçişleri manuel.
- Varsayılan: `itirazGun=7`. Ayarla: **Evet**.
- Kaynak: K-27, ONAY-14.
- Test: **HS-49**.

### KR-37 — Saklama süresi
- Kural: Mali kayıt/defter saklama bitişi = kaydın ait olduğu yılın sonu + `saklamaYil` yıl (varsayılan 10); karar defteri/tutanak/hazirun süresiz.
- Varsayılan: 10. Ayarla: **Evet**.
- Kaynak: K-24, ONAY-14, kvkk/saklama-imha.md S-1…S-3, S-D02.
- Test: **HS-50**.

---

## 6. Yeni test senaryoları (HS-25 …)

Ortak: yöntem A, bölen 30, `ROUND_HALF_UP`, mahsup varsayılanı `ESKI_BORC_ONCE` + `TAZMINAT_ONCE` (aksi belirtilmedikçe). Tüm veriler sahte.

### HS-25 — Kuruş artığı beraberliği, farklı arsa payı (KR-10)
- Girdi: gider 0,03 ₺ (3 kuruş); A-1 arsa payı 1/6; A-2 arsa payı 5/6.
- Adımlar: A-1 payı = 3 × 1/6 = 0,5 kuruş; A-2 = 3 × 5/6 = 2,5 kuruş. floor: 0 ve 2 = 2; artık 1; kalanlar 0,5 = 0,5 (beraberlik).
- Beklenen (varsayılan, yalnız daire sırası): A-1 **0,01 ₺**, A-2 **0,02 ₺**; toplam **0,03 ₺**.
- Eski (reddedilen) "arsa payı büyük önce" kuralı olsaydı: A-1 0,00, A-2 0,03. Q-1 KAPANDI; bu kural uygulanmaz.

### HS-26 — Devir bakiyesine tazminat işletilmez (KR-14)
- Girdi: açılış bakiyesi 2.000,00 ₺ (`devir=true`), vade 2026-01-01; hesap 2026-03-01.
- Beklenen: tazminat **0,00 ₺**; bakiye **2.000,00 ₺**.
- Karşı kontrol (`devir=false`, aynı girdi): gün = 59 (31 + 28); 2000 × 0,05 ÷ 30 × 59 = 196,6666… → **196,67 ₺**; bakiye 2.196,67 ₺.

### HS-27 — Vade hafta sonuna denk gelir, kayma yok (KR-04)
- Girdi: aidat 1.500,00 ₺; vade 2026-05-30 (Cumartesi); ödeme 2026-06-01 (Pazartesi); yöntem A.
- Adımlar: gün = 2 (kayma olmaz). 1500 × 0,05 = 75; 75 ÷ 30 = 2,5; × 2 = 5.
- Beklenen: tazminat **5,00 ₺**. (Kayma olsaydı 1 gün → 2,50 ₺; test bunu yakalar.)

### HS-28 — Ödeme tazminatı bile kapatmaz (KR-05, KR-08)
- Girdi: aidat 1.000,00 ₺, vade 2026-03-01. Ödeme-1: 20,00 ₺ (2026-03-31). Hesap tarihi 2026-04-10. TAZMINAT_ONCE.
- Adımlar: 31 Mar: gün = 30; 1000 × 0,05 ÷ 30 × 30 = 50,00 tazminat. Ödeme 20,00 tamamı tazminata → kalan tazminat 30,00; anapara 1.000,00. 31 Mar → 10 Nis = 10 gün; baz 1.000,00 (birikmiş tazminat hariç): 1000 × 0,05 ÷ 30 × 10 = 16,6666… → 16,67.
- Beklenen: toplam tahakkuk tazminat **66,67 ₺**; ödenen tazminat 20,00; kalan tazminat **46,67 ₺**; anapara **1.000,00 ₺**; bakiye **1.046,67 ₺**.

### HS-29 — Çoklu kalem, iki mahsup ayarı (KR-09)
- Girdi: hesap/ödeme tarihi 2026-04-01; ödeme 600,00 ₺. Yakıt 2.000,00 ₺ (vade 2026-02-01); Aidat 1.000,00 ₺ (vade 2026-03-01); kalem içinde TAZMINAT_ONCE.
- Adımlar: Yakıt gün = 28 + 31 = 59: 2000 × 0,05 ÷ 30 × 59 = 196,6666… → 196,67. Aidat gün = 31: 1000 × 0,05 ÷ 30 × 31 = 51,6666… → 51,67. Toplam = 3.000 + 196,67 + 51,67 = 3.248,34; ödeme sonrası 2.648,34.
- Beklenen `ESKI_BORC_ONCE`: Yakıt: tazminat 196,67 kapanır, kalan 403,33 anaparadan → Yakıt anapara **1.596,67**, tazminat 0; Aidat **1.000,00 + 51,67 = 1.051,67**; toplam **2.648,34 ₺**.
- Beklenen `KALEM_SIRASI` (Aidat > Yakıt): Aidat tazminat 51,67 kapanır, kalan 548,33 anaparadan → Aidat anapara **451,67**, tazminat 0; Yakıt **2.000,00 + 196,67 = 2.196,67**; toplam **2.648,34 ₺**.

### HS-30 — B yöntemi dayanak zorunlu (KR-07)
- Girdi: ayar `yontem=BASIT_TAM_AY`, `yontemDayanak` boş.
- Beklenen: ayar kaydı **doğrulama hatası**. Dayanak "Yönetim planı m.X" ile doluysa kayıt kabul; HS-01 (50,00 ₺) çalışır.

### HS-31 — Kiracı sorumluluğu dönemle sınırlı (KR-16)
- Girdi: Ocak, Şubat, Mart 2026 aidatları 1.000,00 ₺'er, hiçbiri ödenmemiş (anapara). Kira süresi 2026-02-15 → 2026-12-31. Dönem = takvim ayı.
- Adımlar: Ocak kira ile kesişmez; Şubat (15-28 Şub) ve Mart kesişir. Kiracı sınırı = 1.000 + 1.000.
- Beklenen: malik sorumlu **3.000,00 ₺**; kiracıdan talep edilebilir **en çok 2.000,00 ₺**; toplam tahsil edilebilir **3.000,00 ₺** (iki tutar toplanmaz).

### HS-32 — Kiracı kısmi ödemesi (KR-17)
- Girdi: HS-31 durumu; kiracı 800,00 ₺ öder (`odeyenSifat=KIRACI`), mahsup `ESKI_BORC_ONCE`, tazminat yok sayılır (gün 0).
- **Varsayılan (a), beyan yok, `kiraciOdemeMahsup=KIRA_DONEMI_ONCE` (ONAY-18, Q-2 KAPANDI):** ödeme önce kira dönemiyle kesişen en eski döneme (Şubat) gider; Şubat 1.000 − 800 = 200,00 kalır. Beklenen: malik toplam kalan **2.200,00 ₺** (Ocak 1.000 + Şubat 200 + Mart 1.000); kiracı sorumluluğu (Şubat 200 + Mart 1.000) = **1.200,00 ₺** (≤ 2.200).
- Yol (b), kiracı ödemeyi Şubat dönemine yaptığını beyan etmiş (KR-08 belirleme önce çalışır): sonuç aynı: malik **2.200,00 ₺**; kiracı **1.200,00 ₺**.
- Eski değer (ayar `kiraciOdemeMahsup=CARI_SIRASI`, beyan yok): ödeme `ESKI_BORC_ONCE` ile Ocak'a gider (Ocak 200 kalır); malik **2.200,00 ₺**; kiracı sorumluluğu = min(Şubat + Mart 2.000, 2.200) = **2.000,00 ₺**.
- Hepsinde makbuzda `odeyenSifat=KIRACI`, `adinaOdenen=MALIK`. Backend varsayılanı ve `CARI_SIRASI` ayarını test eder.

### HS-33 — Yakıt sorumlusu (KR-18)
- Girdi (a): yakıt gider türü, ayar yok. Girdi (b): `KIRACI_BIRINCIL` seçildi, dayanak boş. Girdi (c): `KIRACI_BIRINCIL`, dayanak "Kurul kararı 2026/3" (sahte).
- Beklenen: (a) sorumlu **MALIK**; (b) **doğrulama hatası**; (c) kabul edilir, sorumlu **KIRACI_BIRINCIL**, malik ikincil.

### HS-34 — Devirde eski borç yansımaz (KR-15)
- Girdi: bölüm A-3, eski malik carisi borç 1.200,00 ₺; devir tarihi 2026-06-15; yeni malik carisi açılır.
- Beklenen: eski malik carisi borcu **1.200,00 ₺** (kalır); yeni malik carisi **0,00 ₺**; bölüm borç raporunda satır "eski malik" etiketli; uyarı kodu `DEVIR_ESKI_BORC_AVUKAT` döner. Yeni malike otomatik borç aktarımı **yok**.

### HS-35 — İhtar önerisi tetiklenir (KR-20)
- Girdi: aylık aidat 1.000,00 ₺; Ocak, Şubat, Mart 2026 dönemleri (vade her ayın 1'i), ödeme yok; hesap 2026-03-02; `k3Ay=3`; `ihtarEsikTutar=2.000,00`.
- Adımlar: vadesi geçmiş dönemler 1 Oca, 1 Şub, 1 Mar → 3 başlamış ay; kalan anapara 3.000 ≥ 2.000.
- Beklenen: kademe **K-3** (ihtar önerisi); "İhtar hazırla" etkin.

### HS-36 — Başlamış ay sınırları, K-1/K-2 (KR-19, KR-20)
- Girdi: HS-35 dönemleri, ödeme yok, `k1Gun=7`, `k2Ay=2`, `k3Ay=3`.
- Beklenen (hesap tarihi → kademe):
  - 2026-01-01 → 0 ay, kademe **yok** (vade günü gecikme sayılmaz).
  - 2026-01-05 → 1 ay, vade + 7 = 01-08 henüz gelmedi → **yok** (K-0 ayarı kapalı).
  - 2026-01-09 → 1 ay, 01-08 geçti → **K-1**.
  - 2026-03-01 → Ocak ve Şubat vadesi geçmiş, Mart vade günü → 2 ay → **K-2**.
  - 2026-03-02 → 3 ay → **K-3** (HS-35).

### HS-37 — Tutar eşiği altında, 3 ay var (KR-20)
- Girdi: Ocak, Şubat, Mart aidatları 1.000,00 ₺'er; her birine 900,00 ₺ ödenmiş (kalan anapara 100,00 ₺'er); hesap 2026-03-02; `ihtarEsikTutar=2.000,00`.
- Beklenen: başlamış (açık) ay **3**; toplam kalan anapara **300,00 ₺** < 2.000 → kademe **K-2** (K-3 önerilmez); "İhtar yine de hazırlanabilir" notu; düğme etkin.

### HS-38 — Yalnız tazminat borcu (KR-22)
- Girdi: kalan anapara 0,00 ₺; kalan gecikme tazminatı 120,00 ₺; açık ay sayısı 4.
- Beklenen: kademe **önerilmez** (K-3/K-4 yok); bilgi notu "yalnızca gecikme tazminatı kaldı"; düğme etkin.

### HS-39 — Muhatap ve kiracıya kopya (KR-23)
- Girdi: aidat sorumlusu kiracı işaretli bölüm; (a) kademe K-1; (b) kademe K-2; (c) kademe K-3; ayar varsayılan.
- Beklenen: (a) muhatap **KIRACI**; (b) **KIRACI**; (c) muhatap **yalnız MALIK**; üçünde `kiraciyaKopya=false`.

### HS-40 — Zamanaşımı uyarısı (KR-24)
- Girdi: kalem vadesi 2022-03-01; `zamanasimiUyariYil=4`.
- Beklenen: hesap 2026-02-28 → uyarı **yok**; hesap 2026-03-01 → uyarı **var** ("4 yıl doldu; avukata danışın"); hesap ve tahsilat engellenmez.

### HS-41 — Çağrı süresi (KR-25)
- Girdi: toplantı 2026-12-15; `cagriMinGun=15`.
- Beklenen (varsayılan `cagriSayim=TAM_GUN_HARIC`, eşik fark ≥16; ONAY-18): çağrı 2026-11-29 → fark 16 → **uygun**; çağrı 2026-11-30 → fark 15 → **uyarı** (15 tam gün olmaz: arada 14 gün); çağrı 2026-12-01 → fark 14 → **uyarı** (engel değil).
- Eski değer (ayar `cagriSayim=FARK`, eşik fark ≥15): 2026-11-30 → fark 15 → **uygun**; 2026-12-01 → fark 14 → **uyarı**.
- Elle doğrulama: 15 Aralık − 29 Kasım = 1 (Kasım 30'a) + 15 = 16; 30 Kasım için 15; 1 Aralık için 14.

### HS-42 — İkinci toplantı aralığı (KR-26)
- Girdi: ilk toplantı 2026-12-15; `ikinciToplantiMinGun=7`.
- Beklenen: ikinci 2026-12-21 → fark 6 → **uyarı**; 2026-12-22 → fark 7 → **uygun**; ikinci tarih boş → **zorunlu alan hatası**.

### HS-43 — Toplantı nisabında eşitlik (KR-27)
- Girdi: N = 48, T = 12000.
- Beklenen: katılan 24 oy / 6001 pay → `2×24 = 48 > 48` hayır → oy **sağlanmadı**; toplantı **yok**. Katılan 25 oy / 6000 pay → pay `12000 > 12000` hayır → **sağlanmadı**. Katılan 25 oy / 6001 pay → **sağlandı**.

### HS-44 — Vekâlet sınırı tablosu (KR-32)
- Girdi: N değerleri.
- Beklenen `vekilSiniri(N)`: N=30 → **2**; N=40 → **2**; N=41 → floor(205 ÷ 100) = **2**; N=48 → **2** (GK-04); N=100 → **5**; N=159 → floor(795 ÷ 100) = **7**; N=160 → **8**.

### HS-45 — Nitelikli çoğunluk, N = 41 (KR-30)
- Girdi: N = 41, T = 12000; madde `DORTTE_BIR_BES`. Eşikler: oy `5×kabul ≥ 164` → en az **33** (5×33 = 165; 5×32 = 160); pay `5×kabul ≥ 48000` → en az **9600**.
- Beklenen: kabul 33 oy / 9600 pay → **KABUL**; 32 oy / 9700 pay → **KABUL EDİLMEDİ**; 33 oy / 9599 pay (5×9599 = 47995 < 48000) → **KABUL EDİLMEDİ**.

### HS-46 — İkinci toplantıda karar, eşitlik (KR-29)
- Girdi: sıra=2; katılan 10 oy / 2400 pay; model KATILAN.
- Beklenen: kabul 5 oy / 1200 pay → `2×5 = 10 > 10` hayır → **RET/KABUL EDİLMEDİ**; kabul 6 oy / 1300 pay → 12 > 10 ve 2600 > 2400 → **KABUL**; kabul 6 oy / 1200 pay → pay `2400 > 2400` hayır → **KABUL EDİLMEDİ**.

### HS-47 — Olağan toplantı ayı uyarısı (KR-34)
- Girdi: `olaganToplantiAyi=1`; tür olağan.
- Beklenen: toplantı 2026-03-10 → **uyarı** ("yönetim planındaki zaman / Ocak ayı"); 2027-01-20 → uyarı **yok**; her iki durumda kayıt engellenmez.

### HS-48 — İptal davası süresi hatırlatması (KR-35)
- Girdi: `iptalDavaSuresiAy=1`, `azamiSureAy=6`.
- Beklenen: karar 2026-12-15 → **2027-01-15** / **2027-06-15**; karar 2026-08-31 → **2026-09-30** (ay sonuna kırpılır) / **2027-02-28**. Çıktı "hukuki hesap değildir" etiketi taşır.

### HS-49 — İşletme projesi itiraz süresi (KR-36)
- Girdi: tebliğ 2026-12-01; `itirazGun=7`.
- Beklenen: itiraz son tarihi **2026-12-08**; `itirazGun=15` ise **2026-12-16**.

### HS-50 — Saklama bitişi (KR-37)
- Girdi: gider belgesi tarihi 2026-05-10; `saklamaYil=10`. Karar defteri kaydı.
- Beklenen: belge saklama bitişi **2036-12-31** (yıl sonu + 10); karar defteri **süresiz** (imha önerilmez).

---

## 7. Mevcut senaryo eşleme özeti
| KR | Mevcut | Yeni |
|---|---|---|
| KR-01…KR-06 | HS-01…HS-12, HS-15 | HS-27, HS-28 |
| KR-07 | HS-01, 07, 08, 09, 10 | HS-30 |
| KR-08, KR-09 | HS-13, 14, 16 | HS-28, HS-29 |
| KR-10, KR-11 | HS-17…HS-20 | HS-25 |
| KR-12, KR-13 | HS-21…HS-24 | HS-26 (devir) |
| KR-15…KR-18 | — | HS-31…HS-34 |
| KR-19…KR-24 | — | HS-35…HS-40 |
| KR-25…KR-35 | GK-01…GK-06 | HS-41…HS-48 |
| KR-36, KR-37 | — | HS-49, HS-50 |

## 8. Müdür'e ONAY / açık sorular
- **Q-1 (KR-10): KAPANDI (ONAY-07 metni: yalnız daire sırası).** Kurallar.md K-06 ve test-senaryolari ortak kuralı 2026-12-04'te buna göre güncellendi. (Eski soru:) Kuruş artığı beraberlik sırası: yalnız daire sırası (ONAY-07/17 metni; bu belgede varsayılan) mı, "arsa payı büyük önce, sonra daire sırası" (K-06 ve eski test ortak kuralı) mı? Ortak kurallar bölümü ve K-06 güncellenmeli.
- **Q-2 (KR-16/17): KAPANDI (ONAY-18, 2026-12-04).** Kiracı yalnız anaparadan sorumlu; beyan yoksa kiracı ödemesi önce kira dönemine (`KIRA_DONEMI_ONCE`). Ayar `CARI_SIRASI` eski sonucu verir (HS-32).
- **Q-3 (KR-25): KAPANDI (ONAY-18).** `TAM_GUN_HARIC` (tarih farkı ≥16). Ayar `FARK` ≥15 (HS-41).
- **Q-4 (KR-29): KAPANDI (ONAY-18).** İkinci toplantıda `SAYI_VE_PAY`.
- **Q-5 (KR-20): KAPANDI (ONAY-18).** `ihtarEsikTutar` yalnız anapara; "aylık aidat" = son dönem aidatı.
- **Q-6:** Mevzuat metinleri (KMK m.20, m.29-33, m.37-41, 7579; TBK m.100, m.147; İİK) birincil kaynaktan teyit edilmediği sürece tüm kurallar "ayar + DOĞRULANMADI" etiketli kalır.
- Yargıtay kararı kullanılmadı; uydurma yok.
