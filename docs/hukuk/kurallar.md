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
| Kuruş artığı kuralı | Yöntem: kuruşa çevir, her bölüm payını `floor`, artık kuruşları kesir (kalan) büyükten küçüğe dağıt. Beraberlikte: yalnız bağımsız bölüm (daire) sırası (A-1 önce; A-1 < A-2 ...); arsa payı beraberlik ölçütü değildir (onaylı metin: ONAY-07/17). Artık kuruş, ilgili giderin **dağıtımına dahil bölümler** arasında dağıtılır; ayrı bir "yuvarlama kasası"na yazılmaz. Toplam her zaman gider tutarına eşit. Hukuki dayanak bulunmuyor, yazılım kuralıdır; avukat onayı gerekir (ONAY maddesi önerilir). |
| Değişiklik | **Değişiklik 2026-12-04: ONAY-07/ONAY-17, KR-10** — beraberlik kuralı "arsa payı büyük, sonra daire sırası"ndan "yalnız daire sırası (A-1 önce)"na çevrildi; kod commit 4af8c22. |
| Belirsizlik | Site isterse "yönetici hesabına yuvarlama" alternatifi (hukuken tartışmalı, önerilmez). |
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

# Genel Kurul Kural Kartları (G-28) — K-13..K-22

**Kaynak durumu (G-28):** mevzuat.gov.tr PDF'i bu oturumda yine okunamadı (sıkıştırılmış akış). Aşağıdaki madde içerikleri yalnızca ikincil kaynaklardan (lexpera.com.tr özeti, hukukihaber.net, arama özetleri; alomaliye .doc çıktısı bozuk) görüldü. Bu nedenle **tüm sayısal eşikler (15 gün, 7 gün, %5, 40 bölüm, 1 ay/6 ay, 4/5, 1/3) DOĞRULANMADI**; kod bu değerleri sabit değil **ayar (config)** olarak tutmalı. Doğrulama: mevzuat.gov.tr 634 sayılı Kanun m.28-34 + 5711 sayılı Kanun (14.11.2007) değişiklik hükümleri. "Kat malikleri kurulu" = ürün dilinde "genel kurul".

**Nisap modeli (sihirbazın ortak varsayımı, ONAY-GK-1):** oy birimi = bağımsız bölüm (demo: 48 oy; "sayı"). Arsa payı = pay/payda (demo: payda 12000). Paylı mülkiyette bölüm başına tek oy (K-18). Hesap saf fonksiyon, tam sayı pay karşılaştırması (Decimal/float yok; kesir yok: "yarıdan fazla" = `2*x > toplam`).

## K-13 — Olağan toplantı zamanı ve olağanüstü toplantı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.29 (ikincil kaynak; fıkra no DOĞRULANMADI) |
| Kural | Kurul, yönetim planında gösterilen zamanda, plan göstermemişse her takvim yılının ilk ayı içinde, yılda en az bir kez toplanır. Toplu yapılarda aralığın iki yıla kadar uzayabildiği ikincil kaynakta geçiyor (DOĞRULANMADI). Olağanüstü toplantı: önemli sebep halinde yönetici, denetçi veya kat maliklerinin üçte biri istemesiyle (DOĞRULANMADI). |
| Ürüne çevirisi | `tur=olagan`: sihirbaz tarih seçilince "yönetim planındaki zaman / ocak ayı" uyarısı gösterir (site ayarı `olaganToplantiAyi`, varsayılan 1). Ocak dışı seçimde engel değil **uyarı**. `tur=olaganustu`: gerekçe alanı zorunlu + "talep eden" (yönetici/denetçi/malik sayısı ≥ N/3) alanı. |
| İstisna | Yönetim planı farklı zaman koyabilir; toplu yapılarda farklı aralık. |
| Durum | DOĞRULANMADI |

## K-14 — Çağrı usulü ve süresi

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.29 (DOĞRULANMADI; 5711 sayılı Kanun m.14 değişiklik notu ikincil kaynakta görüldü) |
| Kural | Çağrı, toplantıdan en az 15 gün önce, imza karşılığı çağrı belgesiyle veya taahhütlü mektupla yapılır; çağrıda gündem, yer, gün, saat bulunur; ilk toplantıda yeter sayı sağlanamazsa ikinci toplantının yeri ve tarihi de çağrıda belirtilir. İlk ve ikinci toplantı arasında en az 7 gün bulunması ikincil kaynakta geçiyor. Gündem dışı konu karara bağlanamaz görüşü (Yargıtay uygulaması; esas/karar no BULUNAMADI). |
| Ürüne çevirisi | Çağrı tarihi ≤ toplantı tarihi − 15 gün kontrolü (`cagriMinGun=15`; gün sayım yöntemi: tam gün, çağrı ve toplantı günü dahil mi — ONAY-GK-2). İkinci toplantı tarihi ≥ ilk + 7 gün (`ikinciToplantiMinGun=7`) ve zorunlu alan. Şablon cagri.md ikinci toplantıyı içerir. Tebliğ yöntemi alanı: imza karşılığı / taahhütlü mektup (e-posta/SMS tek başına yeterli sayılmaz uyarısı; geçerliliği DOĞRULANMADI). Kararlar çağrıdaki gündem maddelerine bağlı; "gündem dışı" madde girişi engellenir/uyarılır. |
| İstisna | Yönetim planı daha uzun/kısa süre veya usul koyabilir (DOĞRULANMADI). Kat maliklerinin tamamı toplantıda hazır ve gündemi kabul ederse çağrı eksikliği sorunu (görüş; DOĞRULANMADI). |
| Durum | DOĞRULANMADI |

## K-15 — Toplantı nisabı (ilk toplantı) ve karar nisabı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.30, m.32 (DOĞRULANMADI) |
| Kural | Kurul, kat maliklerinin sayı **ve** arsa payı bakımından yarıdan fazlasıyla toplanır. Karar nisabı: ikincil kaynaklarda "oy çokluğu" deniyor; kararın toplam üzerinden mi (sayı ve arsa payı çoğunluğu), yoksa katılanlar üzerinden mi hesaplanacağı net DOĞRULANMADI. |
| Ürüne çevirisi | Fonksiyon `toplantiNisabi(katilanOy, katilanPay, N, T)`: `2*katilanOy > N` VE `2*katilanPay > T`. Karar: `kararModeli` ayarı: `TOPLAM` (kabul oy ve kabul payı, N ve T'nin yarısından fazla; **varsayılan, daha sıkı/güvenli**) veya `KATILAN` (kabul, katılanın yarısından fazla). Sihirbaz hem hazır sayı hem arsa payı toplamını canlı gösterir; iki ölçüt birlikte sağlanmazsa "toplantı yapılamaz/ikinci toplantı gerekir" ve "karar nisabı sağlanmadı" uyarısı. Her ikisi de hesaplanıp UI'de yan yana verilir; fark varsa uyarı. |
| İstisna | Yönetim planı/kanun daha ağır nisap öngörebilir (K-16). |
| Belirsizlik | ONAY-GK-3: karar modeli (TOPLAM mı KATILAN mı); "çoğunluk" eşitlikte (tam yarı) = sağlanmaz varsayımı. |
| Durum | DOĞRULANMADI |

## K-16 — İkinci toplantı nisabı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.30 (DOĞRULANMADI) |
| Kural | İlk toplantıda yeter sayı sağlanamazsa ikinci toplantıda toplantı nisabı aranmaz (hazır bulunanlarla yapılır); kararlar katılanların çoğunluğuyla verilir. İkinci toplantının ilk toplantıdan en az 7 gün sonra, (ikincil kaynakta) en geç 15 gün içinde yapılması: DOĞRULANMADI. Bazı konularda (ör. nitelikli çoğunluk gerektiren) ikinci toplantı kolaylığı geçerli değildir (K-17). |
| Ürüne çevirisi | `toplanti.sira = 1|2`. sıra=2 ise toplantı nisabı kontrolü atlanır, karar `KATILAN` modeli: kabul oy > katılan oy/2 ve kabul pay > katılan pay/2 (sayı ve pay birlikte; birlikte aranması DOĞRULANMADI). Madde "nitelikli" işaretliyse ikinci toplantı kolaylığı uygulanmaz. Not: ikinci toplantı otomasyonu spec dışı; sihirbaz yalnızca ikinci tarihi çağrıya yazar ve "ikinci toplantı yap" modunda nisap hesaplar. |
| Belirsizlik | ONAY-GK-4: ikinci toplantıda ölçüt sayı ve arsa payı birlikte mi, yalnızca oy sayısı mı. |
| Durum | DOĞRULANMADI |

## K-17 — Oybirliği / nitelikli çoğunluk gerektiren konu örnekleri

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.19 (ortak yerlerde değişiklik, 4/5 yazılı rıza), m.28 (yönetim planı değişikliği, 4/5), diğerleri; her biri DOĞRULANMADI. Oybirliği gerektiren işlemler (ör. ortak yerlerin amacı dışına çıkan değişiklik, kat mülkiyetinin devri/kaldırılması) için madde no BULUNAMADI. |
| Kural (örnek liste, kesin değil) | Beşte dört (sayı ve arsa payı): yönetim planı değişikliği; ortak yerlerde yapı/tesis/dış boya değişikliği (ikincil kaynaklarda m.19; 4/5 "yazılı rıza"). Oybirliği: çok sınırlı; avukat listesi gerekir. Basit çoğunluk: yönetici seçimi, işletme projesi, denetçi, ortak giderle ilgili olağan kararlar. |
| Ürüne çevirisi | Gündem maddesi şablonunda `nisapTuru`: `BASIT` / `DORTTE_BIR_BES` (`>= ceil(4N/5)` oy VE `>= 4T/5` pay) / `OYBIRLIGI` (tüm N ve T). Demo gündem listesi yalnızca BASIT madde sunar; nitelikli madde elle eklenirse sihirbaz "nisap türü avukat onayına tabi" uyarısı verir ve ikinci toplantı kolaylığını kapatır. 4/5 maddelerde yazılı rıza yöntemi (toplantı dışı) ürün dışı. |
| Durum | DOĞRULANMADI |

## K-18 — Oy hakkı ve paylı mülkiyet

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.31 (DOĞRULANMADI) |
| Kural | Her kat maliki arsa payına bakılmaksızın bir oya sahiptir; birden çok bağımsız bölümü olan her bölüm için ayrı oy kullanır (toplam oy üzerinde bir sınır olabilir: ikincil kaynakta "üçte bir", DOĞRULANMADI). Bir bölümün birden çok maliki varsa içlerinden birini temsilci seçer; bölüm için tek oy. Karardan doğrudan ilgili malik görüşebilir ama oy kullanamaz (ikincil kaynak, DOĞRULANMADI). |
| Ürüne çevirisi | Oy birimi = bağımsız bölüm (demo: 48). Paylı bölümde (demo: 2) iki malik kaydı, ama tek oy: katılımda `temsilciMalikId` zorunlu; yalnız bir paydaş gelir ve temsil yetkisi yoksa oy **sayılmaz + uyarı** (ONAY-GK-5). Bir malikin birden çok bölümü varsa her bölüm ayrı oy, sihirbaz "malik başına üst sınır" ayarı (`maxOyOrani`, boş=kapalı) ile uyarı verir. Hazirun cetvelinde paylı bölümler tek satır grubu: paydaşlar alt satır, oy ve pay bölüm düzeyinde. Karardan doğrudan ilgili malik (ör. kendi aleyhine husumet) için "oy dışı" işareti. |
| Durum | DOĞRULANMADI |

## K-19 — Vekâlet ve vekâlet sınırı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.31 (DOĞRULANMADI) |
| Kural | Kat malikleri kurula vekil aracılığıyla katılabilir; vekâlet yazılı olmalıdır. Sınır (ikincil kaynak, DOĞRULANMADI): bir kişi, toplam oy sayısının yüzde beşinden fazlasını vekil sıfatıyla kullanamaz; 40 ve daha az bağımsız bölümlü yapılarda bir kişi en fazla iki kat malikine vekâlet edebilir. Yüzde beş sınırının tam sayıya yuvarlanma yöntemi ve vekilin kendi oyunun dahil olup olmadığı DOĞRULANMADI. |
| Ürüne çevirisi | `vekilSiniri(N)`: N ≤ 40 ise 2; aksi halde `floor(N*5/100)` (48 için 2; yuvarlama ONAY-GK-6; sıfır çıkarsa en az 1 varsayımı DOĞRULANMADI). Sihirbaz vekil adına göre sayar; sınır aşımında fazla vekâletler **toplam dışı bırakılır + uyarı** (hangisinin dışarıda kalacağı kullanıcıya seçtirilir). Vekâletname/yetki belgesi no alanı. Vekil de malik ise kendi oyu ayrı sayılır (varsayım). Vekil adı şablonlara {{vekil_ad}} olarak yazılır. |
| Durum | DOĞRULANMADI |

## K-20 — Kiracının ve diğer kişilerin katılımı

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.31 / m.29 çevresi (DOĞRULANMADI); kiracı oy hakkı konusunda madde no BULUNAMADI |
| Kural | Kiracı kat maliki değildir; oy hakkı yoktur. Malikin yazılı vekâletiyle (kiracı vekil olarak) oy kullanabileceği görüşü: DOĞRULANMADI (K-19 sınırlarına tabi). Yönetim planı kiracıya danışma/dinleme hakkı verebilir. |
| Ürüne çevirisi | Hazirunda "kiracı" kategorisi yok; kiracı yalnızca "vekil" olarak eklenebilir ve vekâlet kuralına girer. "Dinleyici" satırı (oy dışı) şablonda isteğe bağlı. Kiracı verisi (12 kayıt) hazirunda gösterilmez (KVKK, veri azaltımı). |
| Durum | DOĞRULANMADI |

## K-21 — Karar defteri, tasdik ve imza

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.32 (DOĞRULANMADI) |
| Kural | Kararlar, noterce onaylı, sayfaları numaralı karar defterine yazılır; toplantıya katılan kat malikleri (karşı oy verenler gerekçesini yazarak) imzalar. Çağrı/tutanak/hazirun cetvelinin defterde saklanması uygulaması: DOĞRULANMADI. |
| Ürüne çevirisi | Ürün karar defterini **üretmez, noterce onaylı deftere yazılacak metni üretir** ("karar-defteri.md"). Çıktı sonunda "noter onaylı deftere elle geçirilir" uyarısı; dijital defter/e-GKS ürün dışı. Karar metni sırası, madde no, sonuç (kabul/ret, sayı ve pay), muhalefet şerhi alanı (`muhalifAd[]`, `muhalefetGerekce`). İmza alanları katılan bölüm sayısı kadar. |
| Durum | DOĞRULANMADI |

## K-22 — Kararın bildirimi ve iptal davası süresi

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.33 (DOĞRULANMADI) |
| Kural | Kurul kararına karşı kat maliki, yönetim planı veya kanuna aykırılık nedeniyle sulh hukuk mahkemesinde iptal davası açabilir. İkincil kaynak: aykırı oy veren için karar tarihinden itibaren bir ay, toplantıda bulunmayan için kararı öğrenme tarihinden itibaren bir ay, her halde karar tarihinden altı ay; yok/mutlak butlan hallerinde süre aranmaz: **DOĞRULANMADI**. Toplantıya katılmayanlara kararın bildirilmesi yükümü ve yöntemi (yönetici/tebliğ; ilan): DOĞRULANMADI. |
| Ürüne çevirisi | Sihirbaz "kararın bildirim son tarihi" ve "iptal davası süre bitişi" hatırlatma tarihi üretir (karar tarihi + 1 ay; ayarlanabilir `iptalDavaSuresiAy=1`, `azamiSureAy=6`), yalnızca hatırlatma, hukuki hesap iddiası yok. Ayrıca katılmayan malik listesine "karar bildirimi" taslağı (borç hatırlatma gibi dışarı giden; ONAY gerekir). Süre ve başlangıç avukat onayına kadar "bilgi" etiketiyle gösterilir. |
| Durum | DOĞRULANMADI |

---

# Defter, Rapor, Sorumluluk Kural Kartları (V2-00H) — K-23..K-29

Ayrıntı ve kaynak notları: `docs/hukuk/defter-rapor.md`. **Birincil metin (mevzuat.gov.tr) bu görevde de okunamadı; tüm madde no ve süreler DOĞRULANMADI.** Madde numarası çelişkisi (karar defteri m.32 / m.36; işletme projesi m.37 / m.38-41) kodda sabitlenmez. 7579 sayılı Kanun (RG 22.05.2026) işletme projesi değişikliği tek ikincil kaynaktan: DOĞRULANMADI.

## K-23 — Karar defteri ve yılsonu kapanış

| Alan | İçerik |
|---|---|
| Kaynak | KMK karar defteri hükmü (m.32 veya m.36; DOĞRULANMADI) |
| Kural | Noterce onaylı, sayfaları numaralı defter; ikincil kaynakta takvim yılı bitiminden itibaren 1 ay içinde noterde kapattırma (DOĞRULANMADI). |
| Yazılım karşılığı | Resmî defter üretilmez; kayıt metni üretilir (K-21). `defterKapanisHatirlatma = yilSonu + 1 ay` (ayar). |
| İstisna | Yönetim planı ek usul koyabilir. |
| Durum | DOĞRULANMADI |

## K-24 — İşletme/gelir-gider defteri ve saklama süresi

| Alan | İçerik |
|---|---|
| Kaynak | Yöneticinin hesap tutma ve hesap verme görevi (DOĞRULANMADI); kanunda "işletme defteri" tasdik zorunluluğu doğrulanamadı |
| Kural | Gelir-gider kaydı belgeye dayalı tutulur; saklama süresi kanunda doğrulanamadı. |
| Yazılım karşılığı | Rapor `isletme-defteri` (alanlar defter-rapor.md §5.2); `saklamaYil` ayar, varsayılan 10 (öneri, ONAY); tasdik alanları opsiyonel. |
| İstisna | KVKK saklama-imha politikası (kişisel veri) ayrıca. |
| Durum | taslak + DOĞRULANMADI |

## K-25 — Hesap verme ve faaliyet raporu

| Alan | İçerik |
|---|---|
| Kaynak | KMK hesap verme (m.39 civarı; DOĞRULANMADI) |
| Kural | Hesap, plandaki zamanda, yoksa her takvim yılının ilk ayında verilir; kat maliklerinin yarısının isteğiyle zaman dışında da istenebilir (ikincil). |
| Yazılım karşılığı | `hesapVermeAyi=1`; rapor dönemi parametreli; faaliyet raporu şablonu; "yarısı istemişse" için `olaganustuHesapIstegi` bayrağı. |
| İstisna | Yönetim planı. |
| Durum | DOĞRULANMADI |

## K-26 — Denetçi ve denetim raporu

| Alan | İçerik |
|---|---|
| Kaynak | KMK denetim hükmü (m.41 civarı; DOĞRULANMADI) |
| Kural | Denetçi seçimi zorunlu değil; plan süre koymamışsa denetim 3 ayda bir; rapor taahhütlü mektupla gönderilir (ikincil). |
| Yazılım karşılığı | `denetim.donemAy=3` (ayar), `denetciVarMi`; rapor şablonu; gönderim yöntemi ve tarihi alanı. |
| Durum | DOĞRULANMADI |

## K-27 — İşletme projesi: içerik, tebliğ, itiraz, kesinleşme

| Alan | İçerik |
|---|---|
| Kaynak | KMK işletme projesi (m.37 veya m.38-41; DOĞRULANMADI); İİK m.68/1 (belge niteliği; DOĞRULANMADI); 7579 değişikliği DOĞRULANMADI |
| Kural | Eski rejim (ikincil): bildirimden itibaren 7 gün itiraz; itirazlar birlikte değerlendirilir; kesinleşen proje icra takibinde belge sayılır. 7579 sonrası onay yetkisi kat malikleri kurulunda, geçici proje (tek kaynak). |
| Yazılım karşılığı | `tebligTarihi`, `itirazGun=7` (ayar), `itirazSonTarihi = tebligTarihi + itirazGun`, `durum: TASLAK→TEBLIG_EDILDI→ITIRAZ_SURESI→KESINLESTI/ITIRAZLI`; kesinleşme tarihi manuel + hatırlatma. Bildirim yöntemi alanı. |
| Durum | DOĞRULANMADI (ONAY-1) |

## K-28 — Malik/kiracı borç sorumluluğu (gider türüne göre)

K-10'u genişletir. Tablo: `defter-rapor.md` §4. Özet: aidat → malik birincil, kiracı müteselsil ve kira/oturma süresiyle sınırlı, kiracı ödemesi kira borcundan düşer (iç ilişki); demirbaş/yatırım → malik; yakıt → varsayılan malik, `KIRACI_BIRINCIL` yalnızca ayar+dayanakla; gecikme tazminatı → aidat borçlusu; devir → eski borç otomatik yeni malike yansıtılmaz.

| Alan | İçerik |
|---|---|
| Kaynak | KMK m.20, m.22 (DOĞRULANMADI; kiracı hükmünün numarası çelişkili) |
| Yazılım karşılığı | `GiderTuru.sorumluTur` (MALIK varsayılan); makbuzda `odeyenSifat`, `adinaOdenen`; kiracı tahsilatı malik hesabına işlenir; mahsup hesaplanmaz. |
| İstisna | Yönetim planı; kira sözleşmesi (yönetime karşı etkisiz, ikincil kaynak). |
| Durum | DOĞRULANMADI (ONAY-3, ONAY-4, ONAY-5) |

## K-29 — Tahsilat makbuzu, ihtar, icra ön bilgi

| Alan | İçerik |
|---|---|
| Kaynak | Tahsilat belgesi için ürün gereği; ihtarın noter yoluyla gönderimi (Noterlik Kanunu ilgili hükümleri; madde DOĞRULANMADI); ilamsız takip (İİK m.58 vd.; DOĞRULANMADI) |
| Kural | Makbuz ödeme kanıtıdır; noter ihtarı delil değeri yüksek gönderim, ürün yalnızca metin üretir. İcra takibi avukat işlemidir. |
| Yazılım karşılığı | Şablonlar `makbuz`, `ihtar-toplu`, `icra-takip-on-bilgi`; ihtar/ön bilgi dışarı giden belge: ONAY gerekir; ürün otomatik gönderim yapmaz (demo: yalnızca önizleme). |
| Durum | taslak + DOĞRULANMADI |

**Yargıtay:** Genel kurul konusunda esas/karar numarası verilebilen karar bu oturumda doğrulanamadı; uydurma yok. İkincil kaynakta anılan örnek (Yargıtay 18. HD, 2005/2688 E.) karar numarası/tarihi eksik olduğundan **kullanılmadı**. Avukat UYAP/Yargıtay karar aramasıyla "genel kurul, çağrı, gündem dışı karar, nisap" kararlarını eklemelidir.

---

## Açık hukuki sorular (ONAY adayları)

1. K-02: Bölen 30 mu ayın gün sayısı mı; B'de "tamamlanan ay" mı "başlanan ay" mı; yönetim planı ile yöntem seçimi.
2. K-03: Vadenin tatile denk gelmesi; tebliğ/ihtarla başlangıç.
3. K-06: Kuruş artığının dağıtım sırası ve beraberlik kuralı.
4. K-07: Gecikme tazminatı TBK m.100 anlamında "faiz" sayılır mı; varsayılan mahsup sırası.
5. K-08: Muafiyet, kapıcı dairesi, sığınak, blok bazlı giderlerde pay.
6. K-09/K-10: Madde numaralarının (m.22, m.37/m.38) birincil metinden teyidi; devirde sorumluluk.
8. Genel kurul (G-28): ONAY-GK-1..6 — oy birimi (bölüm/malik), sayım yöntemi (15 gün), karar modeli (TOPLAM/KATILAN), ikinci toplantı ölçütü, paylı mülkiyette temsilci, vekâlet yüzde beş yuvarlaması. K-13..K-22 birincil metinden doğrulanmalı.
7. Birincil metin (mevzuat.gov.tr) okunarak K-01, K-05, K-06 doğrulanmalı; 5711 sayılı Kanun değişikliği ve olası sonraki değişiklikler (ör. 7579) Resmî Gazete'den kontrol edilmeli.
