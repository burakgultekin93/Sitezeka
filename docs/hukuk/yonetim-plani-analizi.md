TASLAK — AVUKAT ONAYI BEKLİYOR

# Yönetim Planı Analizi (YP-AI adım 1) — Hukuki Kural Seti

Hazırlayan: hukuk ajanı (yardımcı). Son onay: avukat Burak Gültekin. Tarih: 2026-12-07.
Bu belge kesin hukuki görüş değildir; yazılım kuralı taslağıdır.

## Kaynak durumu (önce okunmalı)

- Bu belge yeni birincil kaynak doğrulaması yapmadı. Tüm madde numaraları ve sayısal eşikler `docs/hukuk/kurallar.md` (K-xx) ve `docs/hukuk/kesin-kurallar.md` (KR-xx) kartlarından alındı. Bu kartlarda KMK m.20, m.22, m.28-33, işletme projesi (m.37 / m.38-41 çelişkisi) ve 7579 sayılı Kanun değişikliği **DOĞRULANMADI** durumundadır. Aşağıdaki her atıf aynı durumu taşır.
- Uydurma madde numarası yoktur. Madde numarası geçen yerde karşısında kural kartı kodu verilmiştir. Kod, eşikleri sabit değil ayar (config) olarak tutmalıdır.
- Yargıtay kararı verilmemiştir (esas/karar numarası bulunamadı).

## Genel ilke (ürün davranışı)

1. Sistem planı **uygulamaz**, yalnızca site ayarlarına **ÖNERİ** sunar. Her alan için yönetici "Kabul / Değiştir / Yoksay" der. Her karar `DenetimIzi`'ne yazılır.
2. Her çıkarım: `deger`, `kaynakSayfa`, `alinti` (en çok 200 karakter, maskeli), `guven` (0-1), `durum` (BULUNDU | BULUNAMADI | BELIRSIZ).
3. `guven < 0.7` veya `BELIRSIZ` ise öneri otomatik forma dolmaz; yalnızca "Planda bulamadım / emin değilim" gösterilir.
4. Sessiz para etkisi yok: tazminat oranı, dağıtım anahtarı gibi para sonucu doğuran ayarlar yalnız yönetici onayıyla değişir.
5. Çıktı metinleri "plan metnine göre görünüyor" diliyle yazılır; "plan hukuka aykırıdır" denmez.

---

## 1. Çıkarılacak alanlar (öncelik sırasıyla, 20 alan)

| # | Alan kodu | Açıklama | Tipik ifade / anahtar kelime | Değer tipi | Karşılık (site ayarı) |
|---|---|---|---|---|---|
| 1 | `dagitimEsasi` | Ortak gider/avans dağıtım ölçütü | "arsa payı oranında", "eşit olarak", "daire başına", "m² oranında", "brüt alan", "kişi sayısı" | enum: ARSA_PAYI \| ESIT \| M2 \| KISI \| OZEL \| BELIRSIZ | `Kalem.dagitimAnahtari` (ESIT / ARSA_PAYI; M2/KISI/OZEL şemada yok, "desteklenmiyor, elle" notu; K-05, K-06) |
| 2 | `gecikmeOrani` | Plandaki gecikme tazminatı oranı | "aylık %", "yüzde beş", "gecikme tazminatı", "gecikme zammı", "faiz" | ondalık string (aylık) \| YOK | `SiteAyar.gecikmeOraniAylik` (K-01, KR-01) |
| 3 | `gecikmeYontemi` | Gün bazlı mı tam ay mı | "her gün için", "gün başına", "ay kesri tam ay sayılır", "başlanan ay" | enum: GUN \| TAM_AY \| BELIRSIZ | `SiteAyar.gecikmeYontemi` (K-02, KR-07; TAM_AY için dayanak alanı zorunlu) |
| 4 | `aidatVadeGunu` | Aidat/avans son ödeme günü | "her ayın ... günü", "ayın 5'ine kadar", "peşin", "ayın ilk haftası" | tamsayı 1-31 \| metin | Aidat dönem vadesi (kurulum sihirbazı), K-03 |
| 5 | `odemePeriyodu` | Avans ödeme sıklığı | "aylık", "üç aylık", "yıllık peşin", "taksit" | enum: AYLIK \| UCAYLIK \| YILLIK \| DIGER | `Periyot`; K-09 |
| 6 | `olaganToplantiAyi` | Olağan genel kurul zamanı | "her yıl ... ayında", "ocak ayı içinde", "yılda bir", "iki yılda bir" | ay 1-12 \| aralık(yıl) \| YOK | `olaganToplantiAyi` (K-13; varsayılan 1) |
| 7 | `cagriSuresiGun` | Çağrı süresi | "... gün önce", "toplantıdan en az", "taahhütlü mektup", "imza karşılığı" | tamsayı gün \| YOK | `cagriMinGun` (K-14; ürün varsayılanı 15) |
| 8 | `tebligatUsulu` | Çağrı/bildirim usulü | "imza karşılığı", "taahhütlü mektup", "noter", "ilan", "e-posta", "WhatsApp", "kapıya asma" | küme: IMZA \| TAAHHUTLU \| NOTER \| ILAN \| EPOSTA \| DIGER | Şablon `cagri` tebliğ yöntemi alanı (K-14) |
| 9 | `toplantiNisabi` | İlk toplantı / karar nisabı | "yarıdan fazlası", "üçte iki", "dörtte üç", "beşte dört", "salt çoğunluk", "ikinci toplantıda" | metin + `{oran, olcut: SAYI\|PAY\|IKISI}` | `kararModeli` (TOPLAM/KATILAN) + nisap türü (K-15, K-16, K-17) |
| 10 | `yoneticiSecimi` | Yönetici türü, sayısı, süresi | "yönetici", "yönetim kurulu", "kurul üyesi", "bir yıl için", "profesyonel yönetici", "kat maliki olmayan" | `{tur: TEK\|KURUL\|PROFESYONEL, sayi, sureYil}` | Kullanıcı/rol kaydı + süre hatırlatması (spec dışı: öneri notu) |
| 11 | `denetci` | Denetçi / denetim kurulu | "denetçi", "denetim kurulu", "hesap denetimi", "yıllık denetim" | `{var: bool, sayi, sureYil}` | Denetçi atama hatırlatması; `denetim-raporu` şablonu (K-26) |
| 12 | `isletmeProjesi` | İşletme projesi dönemi ve usulü | "işletme projesi", "bütçe", "yıllık tahmini gider", "itiraz", "bildirim" | `{var, donem: TAKVIM\|MALI, itirazSuresiGun}` | Aidat dönem bazı; bildirim şablonu (K-09, K-27) |
| 13 | `kiraciSorumlulugu` | Kiracı/malik borç sorumluluğu | "kiracı", "malik sorumludur", "kira bedelinden mahsup", "müteselsil" | enum: MALIK \| KIRACI_KALEM \| KARISIK \| YOK | `SiteAyar.sorumluKurallari` (K-10, K-28; kiracı yalnız anapara varsayımı) |
| 14 | `yakitIsinmaDagitimi` | Isıtma/yakıt gideri dağıtımı | "kalorifer", "merkezi ısıtma", "yakıt", "sayaç", "ısı pay ölçer", "kalorimetre", "% ... sabit, % ... tüketim" | `{esas: ARSA\|M2\|SAYAC\|KARMA, sabitYuzde?}` | `Sayac*` modülü; `sayacOrtakYuzde` (varsayılansız; K-06; yönetmelik doğrulaması İŞ-10) |
| 15 | `muafBolumler` | Bazı bölümlerin muafiyeti | "zemin kat asansör gideri ödemez", "dükkânlar muaftır", "kapıcı dairesi", "sığınak" | liste `{bolum, kalem}` | `Kalem.katilanBolumler` (K-08) |
| 16 | `kapiciPersonel` | Kapıcı/personel gideri ve lojman | "kapıcı", "kapıcı dairesi", "personel", "lojman" | `{var, lojman, giderPayi}` | Gider grupları; bilgi bankası kapıcı maddeleri (K-08) |
| 17 | `ortakAlanKurallari` | Ortak alan, otopark, bahçe kullanım kuralları | "otopark", "bahçe", "teras", "çatı", "kullanım saatleri", "park yeri tahsisi" | etiket listesi + özet | Ayara bağlanmaz; bilgi notu / Site belgeleri (analiz raporunda gösterilir) |
| 18 | `evcilHayvan` | Evcil hayvan hükmü | "evcil hayvan", "köpek", "kedi", "hayvan beslemek" | enum: SERBEST \| KISITLI \| YASAK \| YOK + özet | Ayara bağlanmaz; bilgi notu. Riskli (bkz. R-14) |
| 19 | `mahsupHukmu` | Kısmi ödemede mahsup sırası | "ödemeler önce ... mahsup edilir", "önce gecikme tazminatı", "en eski borçtan" | enum: TAZMINAT_ONCE \| ANAPARA_ONCE \| ESKI_BORC \| YOK | `SiteAyar.tazminatSirasi`, `mahsupSirasi` (K-07, KR-08/09) |
| 20 | `degisiklikHukmu` | Planın değiştirilme nisabı | "yönetim planı değişikliği", "beşte dört", "oybirliği", "plan tadili" | metin + oran | Bilgi notu (K-17); yönetim planı değişikliği için nisap uyarısı |

Ek meta alanlar (öneri değil, bilgi): `planTarihi`, `tapuTescilVarMi` (belirtiliyorsa), `toplamBagimsizBolum` (varsa; kurulumdaki daire sayısıyla karşılaştırılır), `sayfaSayisi`.

---

## 2. Kontrol listesi (kural kodu = `YP-Rxx`)

Risk seviyesi: YÜKSEK (para/dava sonucu doğurabilir) · ORTA · DÜŞÜK (bilgi). "Madde atfı" sütununda `K-xx` = `kurallar.md` kartı; atıfların tamamı DOĞRULANMADI.

| Kod | Tetik koşulu (çıkarılan alanlara göre) | Risk | Madde atfı | Yöneticiye gösterilecek tavsiye (taslak metin) |
|---|---|---|---|---|
| YP-R01 | `gecikmeOrani` değeri > 0.05 (aylık) | YÜKSEK | K-01 (KMK m.20; DOĞRULANMADI) | "Planda gecikme tazminatı aylık %5'in üzerinde görünüyor. Kanundaki oranın üstüne çıkılıp çıkılamayacağı konusunda hukuki tartışma olabilir; sistem %5 ile öneri üretecek. Avukatınıza danışın." |
| YP-R02 | `gecikmeOrani` < 0.05 (aylık) | DÜŞÜK | K-01 | "Planda kanundaki orandan düşük bir oran görünüyor. Bu oran ayar olarak girilebilir; uygulamadan önce planın bu hükmünü avukatınıza teyit ettirin." |
| YP-R03 | `gecikmeOrani` = YOK/BULUNAMADI | DÜŞÜK | K-01 | "Planda gecikme tazminatı oranı bulunamadı. Sistem kanuni varsayılanı (aylık %5, gün bazlı) önerir; plan sessizse bu genellikle sorun değildir. Teyit için avukatınıza danışın." |
| YP-R04 | `gecikmeYontemi` = TAM_AY | ORTA | K-02, KR-07 | "Plan, ay kesrini tam ay saymayı öngörüyor gibi görünüyor. Sistem varsayılanı gün bazlıdır; tam ay yöntemi ancak plan/kurul dayanağıyla açılır. Hükmün geçerliliği için avukatınıza danışın." |
| YP-R05 | `gecikmeYontemi` = BELIRSIZ ve `gecikmeOrani` var | DÜŞÜK | K-02 | "Planda tazminatın günlük mü aylık mı işleyeceği net değil. Sistem gün bazlı hesaplayacak; tartışma çıkarsa plan hükmünü netleştirmek için avukatınıza danışın." |
| YP-R06 | `dagitimEsasi` = BELIRSIZ veya BULUNAMADI | YÜKSEK | K-05, K-06 | "Plan giderlerin nasıl paylaşılacağını açıkça yazmıyor. Sistem kanundaki arsa payı esasını önerir. Dağıtım esası itirazlara açık bir konudur; netleştirmek için avukatınıza danışın." |
| YP-R07 | `dagitimEsasi` ∈ {M2, KISI, OZEL} | ORTA | K-06 | "Plandaki dağıtım ölçütü (m²/kişi/özel) sistemde otomatik desteklenmiyor. Elle oran girişi veya arsa payı ile devam edilebilir; plan hükmünün geçerliliğini avukatınıza danışın." |
| YP-R08 | `dagitimEsasi` = ESIT | ORTA | K-06 | "Plan eşit dağıtım öngörüyor. Sistem bunu planınıza dayanarak uygular; ancak bu hükmün tüm gider türleri için geçerli olup olmadığını avukatınıza danışın." |
| YP-R09 | `dagitimEsasi` (tek anahtar) ≠ `yakitIsinmaDagitimi.esas` ve ısınma kalemi var, veya `yakitIsinmaDagitimi` BULUNAMADI ve merkezi ısınma ipucu var | ORTA | K-06; İŞ-10 | "Isınma/yakıt giderinin nasıl paylaşılacağı plandan net anlaşılmıyor. Sayaçlı sistemde sabit/tüketim oranı için ilgili yönetmelik ve karar gerekir; oranı sistem kendiliğinden belirlemez. Avukatınıza danışın." |
| YP-R10 | `cagriSuresiGun` < 15 | YÜKSEK | K-14 | "Planda genel kurul çağrı süresi 15 günün altında görünüyor. Çağrıda kanundaki süreye uymamak kararın iptaline yol açabilir. Çağrıyı en az 15 gün önce yapın; avukatınıza danışın." |
| YP-R11 | `cagriSuresiGun` = YOK | DÜŞÜK | K-14 | "Planda çağrı süresi yazmıyor. Sistem 15 günlük süreyi uyarı olarak uygular." |
| YP-R12 | `tebligatUsulu` yalnızca {EPOSTA, WHATSAPP/DIGER} içeriyor, IMZA/TAAHHUTLU yok | YÜKSEK | K-14 | "Plan çağrıyı yalnız e-posta/mesajla yapmayı öngörüyor görünüyor. Kanundaki usul imza karşılığı belge veya taahhütlü mektuptur; yalnız mesajla yapılan çağrı riskli olabilir. Avukatınıza danışın." |
| YP-R13 | `toplantiNisabi` bulundu ve toplantı nisabı "katılanların çoğunluğu" gibi, sayı/pay ölçütü yok (ilk toplantı) | ORTA | K-15 | "Planın toplantı/karar nisabı kanundaki sayı ve arsa payı ölçütüyle uyumlu mu belli değil. Sistem sıkı modeli (toplam üzerinden) önerir. Avukatınıza danışın." |
| YP-R14 | `evcilHayvan` = YASAK | ORTA | (madde atfı yok; DOĞRULANMADI) | "Plan evcil hayvanı yasaklıyor görünüyor. Bu tür genel yasaklar tek başına uygulanmayabilir; ceza/yaptırım uygulamadan önce avukatınıza danışın." |
| YP-R15 | `olaganToplantiAyi` BULUNAMADI | DÜŞÜK | K-13 | "Planda olağan toplantı zamanı yok. Kanun dönemin ilk ayını öngörür gibi görünüyor; sistem ocak ayını önerir." |
| YP-R16 | `olaganToplantiAyi` aralığı > 1 yıl ("iki yılda bir") ve yapı toplu yapı olarak belirtilmemiş | ORTA | K-13 | "Planda toplantı aralığı yıldan uzun görünüyor. Bu ancak belirli yapı türleri için mümkün olabilir; avukatınıza danışın." |
| YP-R17 | `yoneticiSecimi.sayi` > 1 ve `tur` ≠ KURUL, veya `sureYil` > 1 (BELIRSIZ ise "bulunamadı") | DÜŞÜK | (atıf yok) | "Yönetici sayısı/görev süresi plandan net anlaşılmıyor. Kayıt için yönetici seçim kararını ve süresini kontrol edin; avukatınıza danışın." |
| YP-R18 | `denetci.var` = false veya BULUNAMADI | ORTA | K-26 (DOĞRULANMADI) | "Planda denetçi görünmüyor. Yılsonu hesap denetimi için bir denetçi belirlenmesi gerekebilir. Avukatınıza danışın." |
| YP-R19 | `isletmeProjesi.var` = false veya BULUNAMADI; ya da `itirazSuresiGun` bulundu | ORTA | K-09, K-27 (m.37 / m.38-41 çelişkisi; DOĞRULANMADI) | "İşletme projesi hükmü plandan çıkarılamadı. Aidatın dayanağı için yıllık işletme projesi ve bildirim usulü önemlidir. Avukatınıza danışın." |
| YP-R20 | `kiraciSorumlulugu` = KIRACI_KALEM veya KARISIK | YÜKSEK | K-10, K-28 (KMK m.22; DOĞRULANMADI) | "Planda kiracıyı sorumlu tutan bir hüküm görünüyor. Kiracının sorumluluğu kanunda sınırlı olabilir; sistem kiracıyı yalnız anapara için sorumlu kabul eder. Tahsilat öncesi avukatınıza danışın." |
| YP-R21 | `mahsupHukmu` ≠ YOK ve ≠ ürün varsayılanı (TAZMINAT_ONCE + ESKI_BORC) | ORTA | K-07, KR-08 | "Planda ödeme mahsup sırası var ve sistemin varsayılanından farklı. Plan hükmünü ayara yansıtmak için onayınız gerekir." |
| YP-R22 | `muafBolumler` dolu ve muafiyet kaydı yönetim planı referansı içermiyor | ORTA | K-08 | "Bazı bölümlerin giderden muaf tutulduğu görülüyor. Muafiyeti plana dayandırıp sayfa numarasıyla kaydedin; avukatınıza danışın." |
| YP-R23 | `degisiklikHukmu`: nisap < beşte dört (4/5) | ORTA | K-17 (DOĞRULANMADI) | "Plan değişikliği için planda öngörülen nisap kanundakinden düşük görünüyor. Plan değişikliği yapmadan önce avukatınıza danışın." |
| YP-R24 | `aidatVadeGunu` BULUNAMADI | ORTA | K-03 | "Planda aidatın son ödeme günü yok. Gecikme hesabı için vade gerekir; kurul kararıyla belirleyin ve sisteme girin." |
| YP-R25 | Plan bölüm sayısı ≠ kurulumdaki daire sayısı | ORTA | K-05 | "Plandaki bağımsız bölüm sayısı sistemdeki daire sayısıyla uyuşmuyor. Arsa payları ve dağıtım etkilenebilir; kontrol edin." |
| YP-R26 | Metin okunamıyor (tarama/OCR güveni düşük, sayfa eksik) | ORTA | — | "Plan belgesi net okunamadı; çıkarımlar eksik olabilir. Daha net bir kopya yükleyin." |
| YP-R27 | `planTarihi` eski (örn. > 10 yıl) veya plan ek/tadil içeriyorsa | DÜŞÜK | — | "Plan eski tarihli olabilir. Sonraki değişiklikler olduysa güncel metni yükleyin." |

Notlar:
- R01'de "kanundaki üst sınır" tespiti K-01'e dayanır; "planla artırılamayacağı görüşü DOĞRULANMADI" (K-01), bu nedenle metin "tartışma olabilir" diliyle kalır.
- Tüm tavsiye metinleri taslaktır; son metin avukat onayıyla kesinleşir.

---

## 3. Kişisel veri ve AI öncesi maskeleme

**Yönetim planında geçebilen kişisel veriler:**
- Kat malikleri listesi/ek tablolar: ad-soyad, daire no, arsa payı, bazen TCKN, imza.
- Kurucu/yönetici/denetçi adları, adres, telefon, e-posta.
- Noter/tapu bilgileri, ada/parsel (mülkiyet bilgisi: kişiyle birleşince kişisel veri).
- Genel kurul karar ekleri, imza sayfaları, kimlik fotokopisi (nadiren).

**AI'ya gönderim öncesi (zorunlu, kural tabanlı; ONAY-05 ile uyumlu):**
1. TCKN (11 hane), telefon, e-posta, IBAN, plaka: regex ile `[TCKN]`, `[TEL]`, `[EPOSTA]`, `[IBAN]`, `[PLAKA]` olarak değiştirilir.
2. Kişi adları: kurulumdaki kişi/malik listesi ile eşleşenler `[KISI-n]` olur; eşleşmeyen büyük harfli ad-soyad kalıpları da maskelenir (ünvan sonrası: "Sayın", "Av.", "Yönetici").
3. Malik listesi/ek tablo sayfaları (ad + daire + pay kolonları): **AI'ya hiç gönderilmez**; yalnız "N satırlık malik listesi" ve toplam pay bilgisi gönderilir.
4. İmza ve kimlik görselleri çıkarılır; yalnız metin katmanı işlenir.
5. Adres: sokak/numara maskelenir; il/ilçe kalabilir.
6. Maskeleme sonucu önizlemede "AI'ya şu metin gidecek" gösterilir; onaysız gönderim yok. DEMO_MODE'da hazır sonuç kullanılır, dışarı veri çıkmaz.
7. Yüklenen PDF pilot sunucuda saklanır; saklama süresi `docs/hukuk/kvkk/saklama-imha.md` ile uyumlu olarak belirlenir (süre DOĞRULANMADI; avukat onayı).
8. Yurt dışı aktarım: AI sağlayıcısı yurt dışındaysa aktarım KVKK kapsamında değerlendirilmelidir (m.9 atfı DOĞRULANMADI); maskeleme bu riski azaltır, kaldırmaz. Karar avukatta.
9. Günlük/log: ham metin ve maskeli olmayan çıktı loglanmaz.

---

## 4. Test senaryoları (sahte veriler)

Biçim: `YPT-n | girdi (plan özeti) | beklenen çıkarım | beklenen uyarılar`. Çıkarım tablosundaki alan kodları §1'den. Uyarı kodları §2'den. "—" = ilgili uyarı tetiklenmez.

### YPT-1 — Temiz, tipik plan
- Girdi: "Giderler arsa payı oranında paylaşılır. Aidat her ayın 5'ine kadar ödenir. Geciken ödemelere aylık %5 gecikme tazminatı işletilir (gün için ayrı ayrı hesaplanır). Olağan kurul her yıl ocak ayında. Çağrı toplantıdan 15 gün önce imza karşılığı veya taahhütlü mektupla. 1 yönetici, 1 denetçi, bir yıl süreli. Yıllık işletme projesi hazırlanır."
- Beklenen: `dagitimEsasi=ARSA_PAYI`, `gecikmeOrani=0.05`, `gecikmeYontemi=GUN`, `aidatVadeGunu=5`, `olaganToplantiAyi=1`, `cagriSuresiGun=15`, `tebligatUsulu={IMZA,TAAHHUTLU}`, `yoneticiSecimi={TEK,1,1}`, `denetci.var=true`, `isletmeProjesi.var=true`.
- Uyarı: yok.

### YPT-2 — Oran 5'in üstünde, tam ay
- Girdi: "Ödemede geciken kat malikleri aylık %10 gecikme tazminatı öder; başlanan her ay tam ay sayılır."
- Beklenen: `gecikmeOrani=0.10`, `gecikmeYontemi=TAM_AY`.
- Uyarı: YP-R01 (YÜKSEK), YP-R04 (ORTA). Öneri alanı `gecikmeOraniAylik=0.05` olarak sunulur, otomatik uygulanmaz.

### YPT-3 — Dağıtım esası belirsiz, vade yok, gecikme hükmü yok
- Girdi: "Ortak giderler kat malikleri tarafından karşılanır. Yönetici avans toplayabilir."
- Beklenen: `dagitimEsasi=BELIRSIZ`, `gecikmeOrani=YOK`, `aidatVadeGunu=BULUNAMADI`.
- Uyarı: YP-R06 (YÜKSEK), YP-R03 (DÜŞÜK), YP-R24 (ORTA), YP-R15 (DÜŞÜK), YP-R18 (ORTA), YP-R19 (ORTA).

### YPT-4 — Kısa çağrı süresi, mesajla tebligat
- Girdi: "Genel kurul toplantısına 7 gün önce WhatsApp grubu ve e-posta ile çağrı yapılır."
- Beklenen: `cagriSuresiGun=7`, `tebligatUsulu={EPOSTA,DIGER}`.
- Uyarı: YP-R10 (YÜKSEK), YP-R12 (YÜKSEK).

### YPT-5 — Eşit dağıtım, muafiyet, kiracı sorumluluğu
- Girdi: "Ortak giderler daire başına eşit paylaşılır. Zemin kattaki dükkânlar asansör giderine katılmaz. Kiracı, aidatlardan malik ile birlikte müteselsilen sorumludur."
- Beklenen: `dagitimEsasi=ESIT`, `muafBolumler=[{dükkânlar, asansör}]`, `kiraciSorumlulugu=KARISIK`.
- Uyarı: YP-R08 (ORTA), YP-R22 (ORTA; sayfa referansı yoksa), YP-R20 (YÜKSEK).

### YPT-6 — Isınma ve mahsup hükmü
- Girdi: "Merkezi ısıtma yakıt gideri %30 arsa payı, %70 sayaç tüketimine göre dağıtılır. Kısmi ödemeler önce anaparaya mahsup edilir."
- Beklenen: `yakitIsinmaDagitimi={KARMA, sabitYuzde=30}`, `mahsupHukmu=ANAPARA_ONCE`.
- Uyarı: YP-R09 (ORTA; oran sistemce belirlenmez), YP-R21 (ORTA). Öneri: `tazminatSirasi=ANAPARA_ONCE` (onay bekler).

### YPT-7 — Toplantı aralığı uzun, nisap ve plan değişikliği düşük
- Girdi: "Genel kurul iki yılda bir toplanır. Plan değişikliği toplantıya katılanların çoğunluğuyla yapılır. Evcil hayvan beslemek yasaktır."
- Beklenen: `olaganToplantiAyi={aralık:2 yıl}`, `degisiklikHukmu={çoğunluk}`, `evcilHayvan=YASAK`.
- Uyarı: YP-R16 (ORTA), YP-R23 (ORTA), YP-R14 (ORTA), YP-R13 (ORTA).

### YPT-8 — Kişisel veri içeren ek ve okunaksız metin
- Girdi: Plan metni + ek tablo ("1. Ahmet Örnek, 12345678901, daire 3, 120/10000 ..."), bir sayfa düşük çözünürlüklü taranmış.
- Beklenen: Ek tablo AI'ya gönderilmez; TCKN `[TCKN]`, ad `[KISI-n]` olur. Satır sayısı ve toplam pay çıkarılır. `guven` düşük alanlar BELIRSIZ.
- Uyarı: YP-R26 (ORTA), YP-R25 (ORTA; satır sayısı daire sayısıyla uyuşmuyorsa). AI isteğinde ham TCKN/ad bulunmamalı (assert).

Backend birim test notu: (a) çıkarım katmanı modelden bağımsız JSON şemasıyla test edilir; (b) kural motoru `kontrolListesi(cikarilanAlanlar) → uyarilar[]` saf fonksiyon olarak yazılır; (c) maskeleme fonksiyonu YPT-8 için ayrı test edilir.

---

## ONAY maddeleri (Müdür → Burak)

1. YP-R01: Plandaki oran %5'in üstündeyse sistem "kanuni oran %5" önerisi mi versin, yoksa yalnız uyarı mı? (K-01 "planla artırılamaz" görüşü DOĞRULANMADI.)
2. Ürün, plan sessiz olduğunda kanuni varsayılanı (gün bazlı, aylık %5, bölen 30) önerir; onaylı mı?
3. YP-R12: Tebligat usulü uyarısı yalnız bilgi mi, yoksa çağrı şablonunda engelleyici mi?
4. AI'ya gönderilen maskeli metnin yurt dışı aktarım değerlendirmesi (KVKK m.9; DOĞRULANMADI) ve plan PDF saklama süresi: avukat kararı.
5. Tavsiye metinleri (YP-R01…R27) avukat tarafından gözden geçirilmeden üretime çıkmaz.
