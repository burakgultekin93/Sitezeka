TASLAK — AVUKAT ONAYI BEKLİYOR

# Defterler, Raporlar, Malik/Kiracı Sorumluluğu (V2-00H)

Hazırlayan: hukuk ajanı (yardımcı). Son onay: avukat Burak Gültekin. Tarih: 2026-11-28. Kural kartları: `kurallar.md` K-23..K-29.

## 0. Kaynak durumu (önce okunmalı)

- Birincil kaynak (mevzuat.gov.tr 634 sayılı Kanun; alomaliye 22.05.2026 tarihli .doc) bu oturumda yine **okunamadı** (sayfa menü içeriği / bozuk metin). Aşağıdaki **tüm madde numaraları, süreler ve sayılar DOĞRULANMADI**; ikincil kaynaklardan (hukuk bürosu sayfaları) derlenmiştir.
- Madde numarası çelişkisi: bir ikincil kaynak karar defterini m.36, işletme projesini m.37, yönetici sorumluluğunu m.38, hesap vermeyi m.39, denetimi m.41 olarak anıyor; kurallar.md K-21 karar defterini m.32 ile anıyor; ajan tanımı işletme projesi için m.38-41 diyor. **Hepsi DOĞRULANMADI**; kodda madde numarası sabitlenmez, `mevzuatRef` alanı metin olarak tutulur.
- Güncel değişiklik uyarısı: tek bir ikincil kaynak (uygulama rehberi), 7579 sayılı Kanun (RG 22.05.2026) ile işletme projesi usulünün değiştiğini (onay yetkisinin kat malikleri kuruluna geçtiği; kurulca kabul edilmiş proje yoksa yöneticinin geçici proje hazırladığı) söylüyor. **DOĞRULANMADI; Resmî Gazete 22.05.2026 metninden teyit edilmeden §3'teki işletme projesi akışı kesin sayılmamalıdır.** Eski rejimde (ikincil kaynak): yönetici/kurul hazırlar, bildirimden itibaren 7 gün itiraz, itirazlar süre sonunda birlikte değerlendirilir.
- Yargıtay: bu görevde esas/karar numarası verilebilen karar bulunamadı; uydurma yok. İkincil kaynaklarda "Yargıtay şunu kabul etmiştir" biçiminde geçen görüşler numarasız olduğundan kullanılmadı.

## 1. Defterler

| Defter | Dayanak (DOĞRULANMADI) | Tasdik / kapanış | Saklama | Not |
|---|---|---|---|---|
| Karar defteri | KMK karar defteri hükmü (m.32 veya m.36; numara çelişkili) | Noterce onaylı, sayfaları numaralı (ikincil kaynak); yılsonu kapanış: ikincil kaynakta "takvim yılı bitiminden itibaren 1 ay içinde noterde kapattırma" (DOĞRULANMADI) | Kanunda açık süre bulunamadı: DOĞRULANMADI. Öneri: yönetim süresince + en az 10 yıl (TBK genel zamanaşımı 10 yıl varsayımı; DOĞRULANMADI) | Kararlar katılan malikler tarafından imzalanır (K-21). Ürün yalnızca deftere yazılacak metni üretir. |
| İşletme defteri (gelir-gider) | Yöneticinin hesap tutma/hesap verme görevi (m.35, m.39 civarı; DOĞRULANMADI). Kanunda "işletme defteri" adıyla zorunlu ve noterce tasdikli defter olduğu **doğrulanamadı** | Noter tasdiki zorunluluğu: DOĞRULANMADI. Ürün: tasdik alanı opsiyonel (`tasdikNoter`, `tasdikTarihi`, `tasdikYevmiye`) | Öneri 10 yıl; DOĞRULANMADI. TTK ticari defter 10 yıl kuralı (TTK m.82; DOĞRULANMADI) kat mülkiyeti için doğrudan uygulanmaz, kıyas olarak not | Yönetim planı ek defter/usul koyabilir. Rakiplerde (Biyos, Apartmind) işletme defteri raporu standart. |
| Ortak gider/aidat kayıtları, makbuzlar, faturalar, banka hareketleri | Hesap verme için dayanak belge (DOĞRULANMADI) | Yok | Öneri 10 yıl; VUK 5 yıl (VUK m.253 civarı, ticari işletme yoksa uygulanırlığı DOĞRULANMADI) | KVKK saklama-imha politikası ile birlikte (ayrı belge) tanımlanır. |
| Hazirun cetveli, çağrı belgesi, vekâletnameler, tutanak | Genel kurul usul belgeleri (K-14, K-19, K-21) | Karar defterinde saklanması uygulaması DOĞRULANMADI | Karar defteri ile aynı | Vekâletname asılları saklanır (K-19). |

Ürün kuralı: ürün **resmî defteri ikame etmez**. Çıktı "noter onaylı deftere geçirilir / ek olarak saklanır" uyarısı taşır. Dijital kayıt = yardımcı kayıt.

## 2. Hesap verme, faaliyet raporu, denetim raporu

| Konu | İkincil kaynakta geçen kural (DOĞRULANMADI) | Ürün karşılığı |
|---|---|---|
| Hesap verme zamanı | Yönetim planında gösterilen zamanda; plan göstermemişse her takvim yılının ilk ayında; kat maliklerinin yarısı isterse zaman dışında da hesap istenebilir (m.39 civarı) | `hesapVermeAyi` (varsayılan 1, site ayarı); rapor dönemi = yönetim yılı; "olağanüstü hesap isteği" dönemi serbest tarih aralığı |
| Yönetim faaliyet raporu | KMK'da biçimi tarif edilmiş "faaliyet raporu" formu bulunamadı: DOĞRULANMADI. Hesap verme yükümlülüğünün pratik çıktısı; genel kurulda okunur ve ibra gündemi (K-13 standart gündem md.2) | `faaliyet-raporu.md` şablonu; içerik zorunlu alanları §5 |
| Denetçi/denetim | Denetçi seçimi zorunlu değil (ikincil); plan süre öngörmüyorsa denetim 3 ayda bir (ikincil: m.41 civarı); rapor taahhütlü mektupla gönderilir; denetçi genel kurulda rapor sunar | `denetim.donemAy` varsayılan 3 (ayar); `denetciVarMi` bayrağı yoksa "denetçi yok" ibaresi; rapor şablonu `denetim-raporu.md` |
| Yönetici sorumluluğu | Vekâlet hükümlerine tabi (TBK m.502 vd. ikincil kaynakta); zamanaşımı 5 yıl ikincil kaynakta (DOĞRULANMADI) | Raporlar "yönetici beyanı" taşır; ibra kararı karar defteri kaydına bağlanır |
| Defter tutmama | Defter tutmama/kapattırmama yükümlülük ihlali sayılıyor (ikincil) | Defter kapanış hatırlatması (yıl sonu + 1 ay; ayar) |

## 3. İşletme projesi

Eski rejim (ikincil kaynak; 7579 değişikliği sonrası geçerliliği DOĞRULANMADI):
- **İçerik (öneri, madde ayrıntısı DOĞRULANMADI):** dönem; tahmini gelirler; gider kalemleri (ortak giderler, yönetici/personel, yakıt, bakım-onarım, sigorta, yedek akçe varsa); toplam; bölüm başı avans payı (dağıtım anahtarı K-05/K-06); ödeme planı ve vadeler.
- **Hazırlayan:** yönetici (veya yönetim kurulu); 7579 sonrası: kurulca kabul edilmiş proje yoksa yönetici geçici proje (tek kaynak, DOĞRULANMADI).
- **Tebliğ:** her kat malikine bildirim (usul: ikincil kaynakta tebligat/ taahhütlü mektup / imza karşılığı; kesin usul DOĞRULANMADI). Tebliğ tarihi kayıt altına alınır.
- **İtiraz süresi:** bildirimden itibaren **7 gün** (ikincil; DOĞRULANMADI); itirazlar süre sonunda birlikte değerlendirilir; karar yönetim kurulu/kat malikleri kurulu (7579 sonrası kim: DOĞRULANMADI).
- **Kesinleşme:** itiraz edilmezse veya itirazlar reddedilip karar kesinleşirse proje kesinleşir; ikincil kaynakta kesinleşen projenin İİK m.68/1 kapsamında "belge" sayıldığı geçiyor (DOĞRULANMADI) → ilamsız takipte itirazın kaldırılması için dayanak. Ürün: `kesinlesmeTarihi`, `tebligTarihi`, `itirazSonTarihi = tebligTarihi + itirazGun (ayar, 7)`.
- **İtiraz sonuçlanmamış proje:** aidat tahsil edilebilirliği ONAY maddesi (K-09).

## 4. Malik/kiracı borç sorumluluğu (ürün kuralı tablosu)

Genel ilke (ikincil kaynaklar; DOĞRULANMADI): ortak giderlere katılma yükümlülüğü kat malikinindir (KMK m.20). Kiracı, ortak gider ve avans payından, kira bedelini ve oturduğu süreyi aşmamak üzere kat maliki ile **müteselsil** sorumludur ve kiracının ödemesi kira borcundan düşer (KMK m.22 olduğu ikincil kaynaklarda geçiyor; bir kaynakta çelişki gözlendi; DOĞRULANMADI). Kanuni ipotek hakkı (alacağın teminatı) ayrı hüküm; madde numarası DOĞRULANMADI.

| Gider türü | Birincil sorumlu (yönetime karşı) | İkincil | Ürün davranışı | ⚠️ Belirsizlik |
|---|---|---|---|---|
| Aidat / ortak işletme gideri (avans) | Kat maliki | Kiracı: müteselsil, kira ile ve oturma süresiyle sınırlı | Borç bölüme+maliğe bağlı; kiracı ödemesi `odeyen=KIRACI`, `adinaOdenen=MALIK`; kiracının ödemesi kira mahsup bilgisi olarak işaretlenir | Mahsup kiracı-malik arası iç ilişkidir; site hesabında yalnızca kayıt. "Kira ile sınırlı"nın hesaplanması (kalan kira mı, dönem kirası mı) DOĞRULANMADI |
| Gecikme tazminatı (fer'i) | Aidat borçlusu (malik) | Kiracı: kapsamı belirsiz | Ayrı satır; kiracıya yönlendirme yok (varsayılan) | Tazminatın kiracı sorumluluğuna girip girmediği DOĞRULANMADI |
| Demirbaş / yatırım / yenileme / ek yapı (ortak yer) | Kat maliki | Kiracı: yönetime karşı sorumluluk beklenmez (ürün varsayımı) | `sorumluTur=MALIK`, kiracıya borç yansıtılmaz; kiracı ödemişse iç ilişki notu | Olağan bakım-onarım mı yatırım mı ayrımı yönetim planı/ kurul kararına bağlı; sınır DOĞRULANMADI |
| Yakıt / ısıtma / su tüketim payı (kullanıma bağlı) | Varsayılan: kat maliki (yönetime karşı) | Fiilen kullanan kiracı: iç ilişkide (kira sözleşmesi) sorumlu olabilir | Kalem başına `sorumluTur`: `MALIK` (varsayılan) \| `KIRACI_BIRINCIL` (site ayarı + yönetim planı dayanağı zorunlu); kiracı borçlandırılıyorsa maliğe bilgi | Yakıt giderinin ortak gider sayılıp kiracıya yansıtılması ve yönetimin doğrudan kiracıdan isteyebilmesi DOĞRULANMADI; TBK kira hükümleri (yan gider) atfı DOĞRULANMADI |
| Bölüm devri (satış) sonrası eski borç | Devre kadar doğmuş borç: eski malik; yeni malik ve eski malik arasında müteselsillik iddiası | Kiracı: değişmez | Devir tarihinde bakiye "kapanış bakiyesi" snapshot; yeni malike otomatik yansıtma **yok**; uyarı "avukat görüşü" | Yeni malik sorumluluğu ve kanuni ipotek etkisi DOĞRULANMADI |
| Malikler arası paylı mülkiyet | Paydaşlar müteselsil (ürün varsayımı) | — | Paydaş seçimi opsiyonel; ihtarda her paydaş ayrı satır | Müteselsillik kaynağı DOĞRULANMADI |
| Sözleşmeyle kiracıya devredilen aidat | Yönetime karşı malik sorumlu kalır (ikincil kaynak) | Kiracı: kira sözleşmesi uyarınca | Kira sözleşmesi bilgisi opsiyonel not alanı; yönetim açısından hukuki etki yok | — |

Ürün kuralları özet:
1. Borcun taşıyıcısı `Daire` + `Malik`; `Kiracı` yalnızca tahsilat yapabilen ikincil kişidir.
2. İhtar: varsayılan alıcı malik; kiracıya kopya ayrı onay (K-10, KVKK: kiracı adına işlem yönetim amacıyla; aydınlatma kapsamı).
3. Kiracı tahsilatı makbuzda `odeyenSifat=KIRACI` ve "kira bedelinden mahsup edilecektir" bilgisi; mahsupu site hesaplamaz.
4. Kalem sorumluluğu `GiderTuru.sorumluTur` alanı (MALIK varsayılan) olarak şemaya girer; değişim yönetim planı dayanak alanı ister.

## 5. Ürüne çeviri: zorunlu alanlar

Ortak başlık alanları (tüm raporlar): `siteId`, `siteAdi`, `siteAdres`, `donemBaslangic`, `donemBitis`, `uretimTarihi`, `hazirlayanYonetici`, `yoneticiUnvan`, `taslakUyarisi`, `mevzuatDurumNotu`.

### 5.1 Karar defteri kaydı
Zorunlu: `kayitSiraNo`, `toplantiTarihi`, `toplantiSirasi`, `gundemMaddesi`, `kararMetni`, `kabulOy/RetOy`, `kabulPay/RetPay`, `baskan`, `uyeler/imzalar`. Opsiyonel: `evrakNo`, `evrakTarihi`, `muhalefetSerhi`, `defterNoterBilgisi`.

### 5.2 İşletme defteri (gelir-gider)
Zorunlu: dönem; `acilisBakiyesi`; gelir satırları (tarih, belge no, kalem, daire/kaynak, kasa/banka, tutar); gider satırları (tarih, belge no/fatura, firma, kalem, tutar, ödeme şekli); `donemGelirToplam`, `donemGiderToplam`, `kapanisBakiyesi`; kasa ve banka bakiyeleri; tahakkuk/tahsilat toplamı; yönetici imzası. Opsiyonel: noter tasdik bilgisi.

### 5.3 Yönetim faaliyet raporu
Zorunlu: dönem; yönetici ve yönetim kurulu bilgisi; bölüm sayısı; toplam tahakkuk, tahsilat, tahsilat oranı; toplam gider (kalem kırılımı); dönem sonu kasa+banka; devreden borçlu sayısı ve toplam alacak; icrada dosya sayısı ve tutarı; yapılan işler (arıza/bakım/ihale: metin listesi); personel; bir sonraki dönem öngörüsü; ibra talebi cümlesi; yönetici beyanı.

### 5.4 Denetim (denetçi) raporu
Zorunlu: denetim dönemi; denetçi adı; incelenen belgeler listesi; kasa sayımı bakiyesi; banka mutabakat bakiyesi; defter-belge uyumu (evet/hayır/açıklama); bulgular; öneriler; sonuç ("hesaplar belgelere uygun / uygun değil"); tarih; imza. Dağıtım: taahhütlü mektup/imza karşılığı (ikincil; DOĞRULANMADI) → `gonderimYontemi`, `gonderimTarihi`.

### 5.5 İşletme projesi bildirimi
Zorunlu: dönem; gider kalemleri ve toplam; dağıtım anahtarı; daire bazlı avans payı tablosu; vade planı; hazırlayan; `tebligTarihi`, `tebligYontemi`; itiraz süresi ve merci (ayar); bildirim kopyası numarası. (Şablon mevcut/ayrı görev.)

### 5.6 Makbuz
Bkz. `sablonlar/makbuz.md` zorunlu/önerilen alanlar.

### 5.7 Hazirun, çağrı, tutanak
Mevcut şablon sözleşmesi (README, K-13..K-22).

### 5.8 İcra ön bilgi formu, ihtar
Alanlar şablonlarda: `ihtar-toplu.md`, `icra-takip-on-bilgi.md`.

## 6. ONAY adayları (Müdür → Burak)

1. 7579 sayılı Kanun sonrası işletme projesi akışı (onay mercii, geçici proje, itiraz mercii/süre) Resmî Gazete'den teyit; şablon ve `itirazGun` ayarı buna göre.
2. İşletme defterinin noter tasdiki zorunluluğu ve saklama süresi (varsayılan 10 yıl uygun mu).
3. Yakıt gideri için varsayılan sorumlu (MALIK) ve kiracı doğrudan borçlandırma seçeneği.
4. Kiracıya ihtar kopyası gönderimi (KVKK ve m.22 sorumluluk sınırı).
5. Devirde eski borcun yeni malike yansıtılıp yansıtılmayacağı (varsayılan: yansıtılmaz).
