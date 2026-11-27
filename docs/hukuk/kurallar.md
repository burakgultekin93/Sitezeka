TASLAK — AVUKAT ONAYI BEKLİYOR

# Hukuki Kural Kartları (G-03) — Hesap Motoru

Hazırlayan: hukuk ajanı (yardımcı). Son onay: avukat Burak Gültekin.
Tarih: 2026-11-28.

## Kaynak doğrulama durumu (önce okunmalı)

- Birincil kaynak (mevzuat.gov.tr, 634 sayılı Kanun, `https://www.mevzuat.gov.tr/mevzuatmetin/1.5.634.pdf`) bu oturumda açıldı ancak PDF akışı sıkıştırılmış geldiği için **metin okunamadı**. Bu nedenle madde metni birincil kaynaktan **DOĞRULANMADI**.
- Gecikme tazminatı cümlesi ikincil kaynaktan (bir hukuk bürosu sayfası, `https://imer.av.tr/gayrimenkul-hukuku/aidat-gecikme-tazminati-hesaplama`) şu şekilde görüldü: "ödemede geciktiği günler için aylık yüzde beş hesabıyla gecikme tazminatı". Bu, ikincil kaynaktır; birincil metinle karşılaştırılması gerekir.
- Oranın %10'dan %5'e indirildiği ve bunun 5711 sayılı Kanunla yapıldığı bilgisi yalnızca arama sonucu özetinden geldi: DOĞRULANMADI.
- Yargıtay kararı: kural kartlarında esas/karar numarası verilebilen karar **bulunamadı**; uydurma karar yazılmamıştır. Karar araması avukat tarafından UYAP/Yargıtay karar arama ile yapılmalıdır.
- Madde numarası tutarsızlıkları (kontrol edilmeli): görev metni işletme projesini "m.37" ile, ajan tanımı "m.38-41" ile anıyor; kanuni ipotek ajan tanımında "m.22", bazı ikincil kaynaklarda kiracı sorumluluğu "m.22/1" olarak geçiyor. Her biri DOĞRULANMADI.

Durum sütunu değerleri: `taslak` (öneri, onay bekler), `DOĞRULANMADI` (mevzuat/içtihat metni teyitsiz).

---

## K-01 — Gecikme tazminatı oranı ve niteliği

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 (ikinci fıkra olduğu ikincil kaynaklarda belirtiliyor; fıkra no DOĞRULANMADI) |
| Kural | Gider ve avans payının tamamını ödemeyen kat maliki, ödemede geciktiği günler için aylık %5 hesabıyla gecikme tazminatı öder. |
| Ürüne çevirisi | `oranAylik = 0.05` (site ayarı değil, sabit varsayılan; mevzuat değişirse tek noktadan güncellenir). Yönetim planıyla daha düşük oran öngörülürse ayar olarak kabul edilebilir (planla artırılamayacağı görüşü DOĞRULANMADI). |
| İstisna | Yönetim planı/kurul kararı ile tazminattan feragat edilmesi: kurul kararı ile uygulanmama seçeneği "tazminat uygulama" bayrağı; hukuki geçerliliği DOĞRULANMADI. |
| Belirsizlik | Metnin "günler için aylık %5" biçiminde olması gün bazlı hesaba işaret eder; ancak "aylık" oranın günlere nasıl bölüneceği (30 mu, ayın gün sayısı mı) kanun metninde yazmıyor olabilir: DOĞRULANMADI. Bkz. K-02. |
| Durum | DOĞRULANMADI (birincil metin okunamadı) |

## K-02 — Hesap yöntemi: gün bazlı mı, tam ay mı (ONAY-04 değerlendirmesi)

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 ("geciktiği günler için aylık %5 hesabıyla"; DOĞRULANMADI). Yargıtay: numaralı karar bulunamadı. |
| Kural | Ödemede gecikilen **gün** esas alınır; aylık %5 günlüğe çevrilir. |
| Ürüne çevirisi | `yontem`: **A = GUN_BAZLI (varsayılan, öneri)**: `tazminat = anapara × 0,05 / 30 × gün`. **B = BASIT_TAM_AY**: `tazminat = anapara × 0,05 × tamAySayisi` (kesirli ay sayılmaz; ay sayımı: vade tarihine takvim ayı eklenir, ay sonuna kırpılır, ödeme tarihini aşmayan ay sayısı — HS-01 ile uyumlu). **C = site ayarı** ile iki yöntem seçilebilir. |
| Bölen | **30 sabit** (öneri). Gerekçe: (i) kanun "aylık %5" der, ticari/hukuki uygulamada ay 30 gün kabul edilir (TBK ve faiz hesaplarında ay=30 gün alışkanlığı; DOĞRULANMADI), (ii) ayın gün sayısı bölen olursa Şubat'ta günlük oran artar, 31 günlü ayda azalır; aynı gecikme farklı sonuç verir, (iii) hesap motoru ve test basitliği. Sonuç: 31 günlük bir ay tam gecikirse tazminat %5,1667 olur (HS-05); bu, 30 bölenin bilinen yan etkisidir ve avukat onayına sunulur. Alternatif bölen = ayın gün sayısı: parametre `bolen: 30 | AY_GUN` olarak tasarlanabilir ama varsayılan değildir. |
| Gün sayımı | `gün = ödemeTarihi − vade` (vade günü dahil değil, ödeme günü dahil). Bkz. K-03. |
| Değerlendirme A | Metne ("günler için") en yakın okuma. Avantaj: kısmi ay adil, kısmi ödemede mahsupla uyumlu. Dezavantaj: bölen tartışmalı. |
| Değerlendirme B | Uygulamada bazı yönetimler her başlanmış/tamamlanmış ayı tam sayar. "Günler için" ifadesiyle çelişme riski; yönetici aleyhine ya da malik aleyhine kesinti yaratabilir (tamamlanmayan ay 0 sayılır, bkz. HS-09). Kıst yoktur, süreksizlik oluşur. Hukuki dayanağı zayıf görünüyor (DOĞRULANMADI). |
| Değerlendirme C | Esnek, ama site başına farklı sonuç = tutarlılık ve itiraz riski. Yönetim planı/kurul kararı ile belirlenen yöntemin dayanak olarak kaydı gerekir. |
| **ÖNERİ (ONAY-04)** | **C yapısı, varsayılan A (GUN_BAZLI, bölen 30)**. B yalnızca site ayarıyla açılabilir ve rapor çıktısında "yönetim planı/kurul kararı dayanağı" alanı zorunlu olsun. |
| Belirsizlik | Bölen 30/AY_GUN; B'de "tamamlanan ay" mı "başlanan ay" mı (burada tamamlanan ay varsayıldı, başlanan ay alternatifi ayrıca onay ister); tutar kuruşa yuvarlama zamanı (her dönem sonunda mı, toplamda mı; bu taslakta her dönem/kalem sonunda). |
| Durum | taslak + DOĞRULANMADI |

## K-03 — Gecikmenin başlangıcı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 (ödemede "geciktiği günler"); vade için yönetim planı / işletme projesi / kurul kararı (m.28, m.38 vd.; madde no DOĞRULANMADI). İkincil kaynakta: vade tarihinden sonraki gün başlar. Başka bir ikincil kaynak özeti, bazı Yargıtay kararlarında tazminatın en az ödeme emri tebliğinden itibaren başlayabileceğini söylüyor (karar no/tarih bulunamadı: DOĞRULANMADI, uygulama yönü belirsiz). |
| Kural | Son ödeme günü (vade) dahil gecikme sayılmaz; gecikme vade ertesi günden başlar. Vade gününde ödeme: tazminat 0. |
| Ürüne çevirisi | `gun = max(0, ödemeTarihi − vade)` (takvim günü, Europe/Istanbul). Vade tatil gününe denk gelirse ertesi iş gününe kayma (TBK m.93 / Resmî Tatil kanunu): **uygulanmaz** varsayılan; `vadeTatilKaydir` parametresi (varsayılan kapalı). DOĞRULANMADI. |
| Belirsizlik | Vade belirlenmemişse (yönetim planı sessiz) hangi tarih? Ürün: vade zorunlu alan; yoksa tahakkuk oluşmaz. İhtar/tebliğ tarihi ile başlangıç (uyuşmazlıkta mahkeme) ürün dışı. |
| Durum | taslak + DOĞRULANMADI |

## K-04 — Tazminata tazminat işletilmez (basit hesap)

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 metninde bileşik/faize faiz hükmü bulunmadığı yorumu; TBK m.121 (faize faiz yasağı; madde no DOĞRULANMADI). İkincil kaynak: hesap basit esastadır, tazminat anaparaya eklenmez. |
| Kural | Gecikme tazminatı yalnızca anapara üzerinden işler; birikmiş tazminat tekrar tazminat doğurmaz. |
| Ürüne çevirisi | Tazminat bazı = ödenmemiş anapara. Tahakkuk etmiş tazminat bakiyesi bazdan hariç. Kısmi ödemede kalan anapara üzerinden devam (bkz. K-07). |
| İstisna | Yok (öneri). Mahkeme/icra safhasında temerrüt faizi ayrı rejimdir; ürün kapsamı dışı. |
| Belirsizlik | Dönem sonunda yuvarlanan tazminatın "anapara" sayılmaması test edilir (HS-13, HS-14). |
| Durum | taslak + DOĞRULANMADI |

## K-05 — Gider dağıtımı: arsa payı esası

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20/1 (a, b bentlerinin içeriği ve numaralandırma DOĞRULANMADI): kat malikleri, ortak giderlere ve avansa **arsa payı oranında** katılır; aksine kanun/yönetim planı hükmü yoksa. |
| Kural | Malik payı = gider × (maliğin arsa payı / katılan bölümlerin toplam arsa payı). |
| Ürüne çevirisi | `dagitimAnahtari = ARSA_PAYI` (varsayılan). Pay hesabı kuruş cinsinden; kalan kuruşlar **largest remainder** ile dağıtılır; toplam = gider (K-06). |
| İstisna | Bkz. K-06 (yönetim planı) ve K-08 (özel durumlar). |
| Belirsizlik | Arsa payı kesri (pay/payda) yerine ondalık girilirse kesinlik kaybı: ürün **pay/payda tamsayı** olarak saklasın (öneri). |
| Durum | DOĞRULANMADI |

## K-06 — Yönetim planında farklı dağıtım; eşit dağıtım; kuruş artığı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20/1 (yönetim planı aksi hüküm; DOĞRULANMADI), m.28 yönetim planı (DOĞRULANMADI). Ayrıca kat irtifakı/mülkiyeti devamında yönetim planı değişikliği oyu m.28 (DOĞRULANMADI). |
| Kural | Yönetim planında farklı bir dağıtım ölçütü (eşit, m², kişi sayısı, sayaç) varsa o uygulanır; plan, kanunun emredici hükmüne aykırı olamaz (hangi hükümlerin emredici olduğu DOĞRULANMADI). |
| Ürüne çevirisi | Anahtar: `ARSA_PAYI | ESIT | M2 | KISI | SAYAC | OZEL_ORAN`, kalem bazında; kayıtta "yönetim planı hükmü" metni/madde ref zorunlu (ESIT dahil, varsayılan dışındaki her anahtar için). |
| Kuruş artığı kuralı | Yöntem: kuruşa çevir, her bölüm payını `floor`, artık kuruşları kesir (kalan) büyükten küçüğe dağıt. Beraberlikte: önce arsa payı büyük, sonra bağımsız bölüm sırası (A-1 < A-2 ...). Artık kuruş, ilgili giderin **dağıtımına dahil bölümler** arasında dağıtılır; ayrı bir "yuvarlama kasası"na yazılmaz. Toplam her zaman gider tutarına eşit. Hukuki dayanak bulunmuyor, yazılım kuralıdır; avukat onayı gerekir (ONAY maddesi önerilir). |
| Belirsizlik | Beraberlik kırma sırası; site isterse "yönetici hesabına yuvarlama" alternatifi (hukuken tartışmalı, önerilmez). |
| Durum | taslak + DOĞRULANMADI |

## K-07 — Kısmi ödemede mahsup sırası

| Alan | İçerik |
|---|---|
| Kaynak | TBK m.100 (kısmi ifa/ mahsup sırası: önce masraf, sonra faiz, sonra anapara; madde ve sıra DOĞRULANMADI), TBK m.101 (borçlunun belirleme hakkı; madde no DOĞRULANMADI). Yargıtay: numaralı karar bulunamadı. |
| Kural | Borçlu ödeme sırasında hangi borca ödediğini belirtmemişse, kanuni sıra: masraf, faiz (burada gecikme tazminatı), anapara. Birden çok borç varsa belirleme yoksa en eski/ en ağır borç gibi ölçüler TBK m.101'de düzenlenir (içeriği DOĞRULANMADI). Gecikme tazminatının "faiz" sayılıp sayılmayacağı tartışmalıdır: DOĞRULANMADI. |
| Ürüne çevirisi | Site ayarı `tazminatSirasi`: `TAZMINAT_ONCE` (varsayılan öneri, TBK m.100 yorumu) \| `ANAPARA_ONCE`. Çıktı: satır satır hangi ödeme hangi kalemin tazminat/anaparasını kapattı. Ödemede belirleme (borçlu beyanı) alanı opsiyonel; doluysa ayardan önce uygulanır. |
| Mahsup sırası | Site ayarı `mahsupSirasi`: `ESKI_BORC_ONCE` \| `KALEM_SIRASI`. |
| Çoklu kalem sırası | Önce kalem seçimi (`ESKI_BORC_ONCE`: vade sırası; `KALEM_SIRASI`: Aidat > Yakıt > Demirbaş...), kalem içinde tazminat → anapara. |
| Belirsizlik | Yönetim planında mahsup hükmü varsa onun önceliği; yok ise hangi varsayılan? Ürün önerisi `ESKI_BORC_ONCE` + kalem içinde `TAZMINAT_ONCE`. ONAY gerekir. |
| Durum | taslak + DOĞRULANMADI |

## K-08 — Özel durumlar: muafiyet, kapıcı/sığınak, ortak yer kullanımı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 ve yönetim planı; Yargıtay uygulamasında asansör, kalorifer vb. giderlere bazı bölümlerin (ör. zemin kat) yönetim planı ile muaf tutulabilmesi: karar no bulunamadı, DOĞRULANMADI. Sığınak/kapıcı dairesinin giderlerdeki konumu: DOĞRULANMADI. |
| Kural | Giderin niteliğine göre (genel / blok / kullanıma bağlı) katılan bölümler ve oranlar yönetim planıyla belirlenebilir; kapıcı dairesi ve sığınak gibi ortak yerler ayrı bağımsız bölüm değilse dağıtımda yer almaz, ayrı bağımsız bölümse arsa payı varsa pay alır (bu yorum DOĞRULANMADI). |
| Ürüne çevirisi | Kalem başına `katilanBolumler` listesi (muaf bölümler hariç tutulur), pay paydası = katılanların toplam arsa payı. Muaf bölüm kaydı yönetim planı referansı ister. Blok bazlı giderde blok içi dağıtım. |
| Belirsizlik | Muafiyet olan bölümün başka kalemlerdeki durumu; dükkân/ticari bölüm oranı. |
| Durum | DOĞRULANMADI |

## K-09 — Avans/aidat ve işletme projesi bağı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20 (avans payı), işletme projesi m.38-41 (ajan tanımı) / m.37 (görev metni): numara DOĞRULANMADI. İşletme projesine itiraz ve süresi: DOĞRULANMADI. |
| Kural | Yıllık işletme projesi tahmini giderleri belirler; kat malikleri bu bütçeden hesaplanan avans payını öder; proje onaylanmamış/itiraz edilmişse hâkim müdahalesi (m.33) yolu: DOĞRULANMADI. |
| Ürüne çevirisi | `aidat = işletme projesi toplam gideri × dağıtım anahtarı payı / dönem sayısı` (aylık ise 12). Dönem bazı vade kuralı yönetim planından. Proje dönemi sonunda gerçekleşen/proje farkı kapanış mahsubu: ürün özelliği ayrıca spec (kapsam dışı bu kartta). Kuruş artığı K-06. |
| Belirsizlik | Proje yokken aidatın dayanağı (kurul kararı); itiraz edilmiş projede aidatın tahsil edilebilirliği. Bildirim usulü ve süre ayrı şablon/risk konusu. |
| Durum | DOĞRULANMADI |

## K-10 — Malik / kiracı sorumluluğu ve devirde müteselsil sorumluluk

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.22 (kiracının sorumluluğu: kira ile sınırlı; yeni/eski malik sorumluluğu: DOĞRULANMADI); kanuni ipotek hakkı m.22 mi başka madde mi: DOĞRULANMADI. |
| Kural (yalnızca kural olarak) | İkincil kaynağa göre kiracı, ödemekle yükümlü olduğu kira tutarıyla sınırlı sorumludur ve ödeme kira borcundan düşer. Bağımsız bölümün devrinde eski ve yeni malikin devre kadar doğmuş borçlardan sorumluluğu ve müteselsilliği: DOĞRULANMADI. |
| Ürüne çevirisi | Borç kaydı bağımsız bölüme ve **maliğe** bağlıdır; kiracı tahsilatı "malik adına ödeme" olarak işlenir. Devirde kapanış bakiyesi ve devir tarihi kaydı; tazminat hesabı sorumlu kişi değişse de bölüm borcunda sürer. Hesap motoru tarafında kural bir bayrak/not düzeyindedir; ayrı hesap yoktur. |
| Belirsizlik | Kiracı ödemesinin mahsubu, devir öncesi borçta yeni malikin sorumluluğu — avukat görüşü. |
| Durum | DOĞRULANMADI |

## K-11 — Yuvarlama ve para temsili (teknik kural, hukuki değil)

| Alan | İçerik |
|---|---|
| Kaynak | Proje standardı (`hesap-motoru` skill). Hukuki karşılığı: kuruş altı borç doğmaz (genel ilke; DOĞRULANMADI). |
| Kural | Para kuruş (tamsayı), motor Decimal; `ROUND_HALF_UP`, kuruşa. Tazminat her dönem/kalem sonunda kuruşa yuvarlanır, yuvarlanmış değer toplanır. |
| Belirsizlik | Dönem sonu yuvarlama mı toplam yuvarlama mı: bu taslak dönem/kalem sonu. Fark en çok birkaç kuruş. Avukat/Burak onayı. |
| Durum | taslak |

## K-12 — Ödeme tarihi öncesi/negatif/sıfır durumlar

| Alan | İçerik |
|---|---|
| Kural | Anapara = 0 → tazminat 0. Ödeme tarihi < vade → gün 0, tazminat 0 (erken ödeme). Negatif anapara/ödeme girdi hatasıdır (iade/düzeltme ayrı kayıt türü). Ödeme > borç → fazlası alacak bakiyesi (ileri dönem mahsubu veya iade; hangisi site ayarı). |
| Belirsizlik | Fazla ödemenin otomatik sonraki aidata mahsubu hukuki sonuç doğurur; onay. |
| Durum | taslak |

---

## Açık hukuki sorular (ONAY adayları)

1. K-02: Bölen 30 mu ayın gün sayısı mı; B'de "tamamlanan ay" mı "başlanan ay" mı; yönetim planı ile yöntem seçimi.
2. K-03: Vadenin tatile denk gelmesi; tebliğ/ihtarla başlangıç.
3. K-06: Kuruş artığının dağıtım sırası ve beraberlik kuralı.
4. K-07: Gecikme tazminatı TBK m.100 anlamında "faiz" sayılır mı; varsayılan mahsup sırası.
5. K-08: Muafiyet, kapıcı dairesi, sığınak, blok bazlı giderlerde pay.
6. K-09/K-10: Madde numaralarının (m.22, m.37/m.38) birincil metinden teyidi; devirde sorumluluk.
7. Birincil metin (mevzuat.gov.tr) okunarak K-01, K-05, K-06 doğrulanmalı; 5711 sayılı Kanun değişikliği ve olası sonraki değişiklikler (ör. 7579) Resmî Gazete'den kontrol edilmeli.
