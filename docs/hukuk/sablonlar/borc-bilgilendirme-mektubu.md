TASLAK — AVUKAT ONAYI BEKLİYOR

# Hesap Durumu / Borç Bilgilendirme Mektubu (kişiye özel PDF)

Bu belge İHTAR DEĞİLDİR; nazik bilgilendirmedir. Hukuki atıflar DOĞRULANMADI (mevzuat.gov.tr / Resmî Gazete metninden avukat teyidi gerekir). Metin "kesin hukuki görüş" değildir.

## 1. PDF iskeleti (alanlar)

Üst bilgi: `{{SITE_ADI}}` + logo | Tarih: `{{TARIH}}` (hazırlanma tarihi = kayıtların esas tarihi)

Sayın `{{AD_SOYAD}}`,
Bağımsız bölüm: `{{DAIRE_KODU}}` (örn. A-2) | Dönem: `{{DONEM}}` | Sıfatınız: `{{MALIK|KIRACI}}`

`{{TON_METNI}}` (bkz. bölüm 2)

Tablo A, vadesi geçmiş kalemler:

| Dönem | Kalem | Tutar | Vade | 
|---|---|---|---|
| `{{donem}}` | `{{kalem}}` | `{{tutar}}` | `{{vade}}` |
| Gecikme tazminatı (ayrı satır, yalnız malik için, bkz. bölüm 5 ve 6) | | `{{tazminat}}` | |

- Toplam vadesi gelmiş borç: `{{TOPLAM_VADESI_GELMIS}}`
- Yaklaşan (vadesi gelmemiş) tutar: `{{YAKLASAN}}`, ayrı gösterilir, "borç" toplamına katılmaz
- Varsa avans / alacak bakiyesi: `{{ALACAK}}`, "fazla ödeme alacak bakiyesi olarak görünür; kendiliğinden mahsup edilmemiştir"

Ödeme bilgileri: Hesap adı `{{SITE_HESAP_ADI}}` | Banka `{{BANKA}}` | IBAN `________` (demo/belge şablonunda boş; pilotta site hesabı IBAN'ı yönetici girer) | Açıklama: lütfen ödeme açıklamasına **`{{DAIRE_KODU}}`** yazınız.

İletişim: `{{YONETICI_ADI_UNVANI}}`, `{{SITE_TELEFON_VEYA_EPOSTA}}` (site genel iletişim; kişisel numara yazılmaz).

Dip not (zorunlu, her tonda): "Bu yazı `{{TARIH}}` tarihindeki kayıtlara göre hazırlanmıştır. Ödeme yaptıysanız bu yazıyı dikkate almayınız; farklılık olduğunu düşünüyorsanız lütfen bize bildiriniz."

## 2. Ton seçenekleri

Ton seçimi önerisi (yazılım kuralı): girdi = bağımsız bölümün vadesi geçmiş açık aidat ay sayısı (n). Çıktı: n=0 veya tutar çok düşük → Bilgilendirme; n=1-2 → Nazik; n≥3 → Ciddi. Yönetici varsayılanı değiştirebilir. Eşik "3 ay" proje varsayımıyla (ONAY-24/25) uyumludur. "Tutar çok düşük" eşiği: ONAY maddesi (bölüm 7).

### 2.1 Bilgilendirme (borcu yok/az; yaklaşan hatırlatma)

Konu: `{{SITE_ADI}} — {{DONEM}} hesap durumunuz hakkında bilgi`

Metin:
Sitemizdeki `{{DAIRE_KODU}}` numaralı bağımsız bölümünüze ilişkin hesap durumunuzu bilgilerinize sunarız. Kayıtlarımıza göre vadesi gelmiş bir borcunuz bulunmamaktadır (veya aşağıdaki tabloda gösterilen küçük bir tutar bulunmaktadır). Yaklaşan dönem için tahakkuk eden tutar ve vade tarihi tabloda yer almaktadır. Ödemelerinizi vade tarihinde yapmanız, site giderlerinin düzenli yürütülmesine katkı sağlayacaktır.

Kapanış: İlginiz ve katkınız için teşekkür eder, iyi günler dileriz.

### 2.2 Nazik hatırlatma (1-2 ay gecikmiş)

Konu: `{{SITE_ADI}} — {{DAIRE_KODU}} hesap durumu hatırlatması`

Metin:
Kayıtlarımıza göre `{{DAIRE_KODU}}` numaralı bağımsız bölümünüze ait aşağıdaki kalemlerin vadesi geçmiş görünmektedir. Gözden kaçmış olabileceğini düşünerek bilgilendirmek istedik. Ayrıntılar tabloda yer almaktadır. Uygun olduğunuzda ödemenizi yapabilir veya ödeme planı konusunda bizimle görüşebilirsiniz. Ödeme yaptıysanız bu yazıyı dikkate almayınız.

Kapanış: Anlayışınız ve iş birliğiniz için teşekkür ederiz.

### 2.3 Ciddi hatırlatma (3+ ay; ihtarnamenin ön adımı, tehdit dili yok)

Konu: `{{SITE_ADI}} — {{DAIRE_KODU}} vadesi geçmiş borç bilgilendirmesi`

Metin:
Kayıtlarımıza göre `{{DAIRE_KODU}}` numaralı bağımsız bölümünüze ait vadesi geçmiş borçlar birkaç aydır devam etmektedir; ayrıntılar tabloda yer almaktadır. Bu durum, site giderlerinin karşılanmasında diğer sakinlerimizi de etkilemektedir. Konuyu mümkün olan en kısa sürede birlikte çözmek istiyoruz; ödeme yapabilir ya da size uygun bir ödeme planı için bizimle iletişime geçebilirsiniz. Bu yazı bir ihtar niteliğinde değildir; ancak borcun uzun süre devam etmesi hâlinde ileride hukuki süreçlerin de gündeme gelebileceğini nazikçe bilgilerinize sunarız.

Kapanış: Sorunu birlikte, dostane biçimde çözebilmeyi umuyor, iletişime açık olduğumuzu belirtmek istiyoruz.

Hukuk notu (ton 3): "yasal yollara başvurulacaktır", "icra takibi başlatılacaktır", süre verme, ek masraf/vekâlet ücreti tehdidi, ev/eşya/ipotek atfı kasıtlı olarak YOK. "Gündeme gelebileceği" ifadesi bile avukat onayına tabidir; avukat isterse cümle tamamen çıkarılır (alternatif A: cümleyi çıkar).

## 3. WhatsApp eşlik mesajı (tutar YOK, ONAY-22 ruhu)

- Bilgilendirme: "Merhaba, `{{SITE_ADI}}` yönetimi olarak hesap durumunuza ilişkin bilgilendirme belgenizi ekte paylaşıyoruz. İyi günler dileriz."
- Nazik: "Merhaba, `{{SITE_ADI}}` yönetimi olarak hesap durumunuza ilişkin kısa bir hatırlatma belgesini ekte paylaşıyoruz. Ödeme yaptıysanız dikkate almayınız. Teşekkürler."
- Ciddi: "Merhaba, `{{SITE_ADI}}` yönetimi olarak hesap durumunuza ilişkin bilgilendirme belgenizi ekte paylaşıyoruz. Dilerseniz birlikte görüşüp bir çözüm bulabiliriz."

Kural: mesajda tutar, ay sayısı, "borç", "icra/hukuki" sözcükleri geçmez. Hitapta yalnız birinci ad veya hiç ad kullanılmaz. Gruba/toplu sohbete gönderilmez (yalnız bire bir). Demo/pilotta uygulama göndermez; yönetici elle gönderir (simülasyon etiketi).

## 4. KVKK değerlendirmesi (taslak)

PDF'de OLMASI gerekenler: ad soyad, daire kodu, dönem, yalnız o daireye ait kalemler, site banka hesabı bilgisi (kurum hesabı), veri sorumlusu olarak site yönetimi adı, "kayıtlara göre" notu.

PDF'de OLMAMASI gerekenler:
- TCKN, doğum tarihi, adres, telefon, e-posta (kişiye ait)
- Sakinin kendi IBAN'ı (tam IBAN hiçbir tabloda tutulmaz, ürün kuralı); yalnız site hesabı IBAN'ı yazılır
- Başka sakin/daire adı, başkalarının borcu, site geneli borç sıralaması veya oranı
- İhtar/icra dosya numarası, hukuk dosyası bilgisi, dava/icra iç notları
- Yönetici özel notları ve davranış yorumları
- Başka dairelerin ödeme bildirimleri

Risk ve önlemler: borç bilgisi yanlış kişiye gitmesi veri ihlali olabilir; (a) gönderim öncesi ad ve daire eşleşmesi önizlemesi, (b) PDF'ye parola (örn. daire kodu + yönetimde bilinen ve sakinle ayrıca paylaşılan bilgi) önerisi avukat/Burak kararı, (c) toplu indirmede ZIP, "yalnız site yöneticisine" yetki (yetki.ts), (d) indirme DenetimIzi'ne yazılır, içerik yazılmaz. Aydınlatma metninde "borç bilgilendirme" amacı ve hukuki sebep (sözleşme/hukuki yükümlülük/meşru menfaat) ayrıca belirtilmelidir, DOĞRULANMADI.

Dosya adı: ad içermeyen, `{{DAIRE_KODU}}_hesap-durumu_{{YYYY-AA}}.pdf` (örn. `A-2_hesap-durumu_2026-12.pdf`). Daire kodundaki boşluk/eğik çizgi `-` yapılır; Türkçe karakter ve boşluk yok. Toplu ZIP adı: `hesap-durumu_{{YYYY-AA}}.zip` (site adı da içermesi gerekmez). PDF meta verisinde (yazar/başlık) kişi adı yazılmaz.

## 5. Kiracı / malik ayrımı

Proje varsayımı (ONAY, hukuk onaylı 2026-12-04): kiracı yalnız anaparadan sorumludur. Öneri: kiracıya giden PDF'de gecikme tazminatı satırı OLMAZ, toplamlar yalnız anapara üzerinden gösterilir; tazminat yalnız malik PDF'sinde (ayrı satır) yer alır. Borcun malik ve kiracı arasındaki iç ilişkisi (kira sözleşmesi) ürün kapsamı dışıdır ve metinde yorumlanmaz. Her kişi için ayrı PDF üretilir; kiracı PDF'sinde malik adı/borcu, malik PDF'sinde kiracı bilgisi yer almaz. Kiracı ödemesinin malik borcunu düştüğü durumlar için bölüm 7'ye bakınız. Bu ayrımın yasal dayanağı (KMK m.20/m.22 ilgili hükümleri) DOĞRULANMADI.

## 6. Gecikme tazminatı ifadesi

Önerilen ifade (tabloda satır etiketi + dipnot):
Satır: "Gecikme tazminatı (hesaplama tarihi itibarıyla)".
Dipnot: "Gecikme tazminatı, Kat Mülkiyeti Kanunu'nun giderlere katılmayı düzenleyen 20. maddesi ile site yönetim planındaki esaslara göre, `{{HESAPLAMA_YONTEMI}}` yöntemiyle hesaplanmış olup bilgi amaçlıdır; kesinleşmiş bir talep değildir."

DOĞRULANMADI: m.20 numarası ve "aylık %5" oranı güncel metinden (mevzuat.gov.tr, 634 sayılı Kanun; 7579 dahil son değişiklikler) teyit edilmeli. Ürün varsayılanı: gün bazlı (aylık %5 ÷ 30 × gün); tam ay yalnız yönetim planı/kurul dayanağıyla. Hesaplama yöntemi PDF'de açık yazılır. Mahsup ve tazminat öncelik sırası ayarı (ESKI_BORC_ONCE + TAZMINAT_ONCE) PDF kalem sırasını etkiler.

## 7. Avukata açık sorular

1. Ton 3'teki "ileride hukuki süreçlerin gündeme gelebileceği" cümlesi kabul edilebilir mi, çıkarılmalı mı? Bu yazı ihtar sayılabilir mi, süre/temerrüt etkisi doğurur mu?
2. Gecikme tazminatı bilgilendirme PDF'sinde gösterilebilir mi, yoksa yalnız ihtarda mı gösterilmeli? Kiracıya tazminat satırı hiç gösterilmemeli mi (varsayım: gösterilmez)?
3. Kiracı yalnız anaparadan sorumlu varsayımının dayanağı ve kiracıya "malik borcu" gösterilip gösterilmeyeceği; malik/kiracı ödemesinin mahsup etkisi.
4. Borç bilgisini sakine WhatsApp/e-posta ile bire bir göndermek KVKK açısından uygun mu; hukuki sebep (m.5/2-c, f meşru menfaat, açık rıza gerekir mi)? PDF parolası zorunlu mu?
5. Aydınlatma metnine bu işleme amacı eklenmeli mi; PDF'de veri sorumlusu ibaresi ve saklama süresi nasıl yazılmalı?
6. "Tutar çok düşük" ton eşiği ve "3+ ay" eşiği uygun mu? Gecikme günlerinde "ödemeniz alındı" ile PDF arasındaki zaman farkı için sorumluluk reddi ibaresi yeterli mi?
7. Yaklaşan (vadesi gelmemiş) tutarın "borç" toplamından ayrı gösterilmesi ve avans/alacak bakiyesinin gösterimi uygun mu?
8. Ödeme açıklamasında daire kodu rica edilmesi (mahsup kolaylığı) yeterli mi; ödeme sonrası sistemde otomatik eşleştirme yapılmayacağı belirtilmeli mi?

Müdür'e ONAY maddeleri: ton eşikleri, PDF parolası, kiracıya tazminat satırı, "gündeme gelebileceği" cümlesi, hesaplama yöntemi dipnotu.

## 8. E-posta metinleri

TASLAK — AVUKAT ONAYI BEKLİYOR. Bu bölüm "kesin hukuki görüş" değildir.

Bağlam: Sistem e-posta GÖNDERMEZ. Yönetici, üye listesinden seçtiği kişiye ekrandaki metni kopyalayıp kendi e-posta programından elle gönderir; ek olarak o kişiye ait hesap durumu PDF'i (cari, borçlandırmalar, tahsilatlar, kalan borç) eklenir. Ekranda "kopyala" düğmesi ve gönderim öncesi uyarı gösterilir. Yer tutucular: `{ad}`, `{daire}`, `{site}`, `{tarih}`, `{yonetici}`, `{iletisim}`.

Güncelleme (2026-12-15, ONAY-81, Burak kararı): (1) gövdede tutar yok; (2) Nazik ve Ciddi hatırlatma e-postaları İHTAR NİTELİĞİNDEDİR, Bilgilendirme ve Genel duyuruda ihtar cümlesi yoktur; önceki "ihtar niteliğinde değildir" önerisi kaldırılmıştır; (3) herkese ayrı e-posta, BCC ile toplu gönderme yok; (4) gönderen yönetimin kurumsal adresi önerilir; (5) aydınlatma metni eki şimdilik yok (8.6 ertelendi).

### 8.1 Gövdede tutar yazılabilir mi (karar: YAZILMAZ, ONAY-81/1)

Karar: Gövdede TUTAR, ay sayısı ve "borç" rakamı YAZILMAZ; "ekteki hesap özetinde" denir. İhtar şablonlarında da bu kural geçerlidir: borç kalemi ve dönemi ekteki hesap özetinde yer alır (ihtarın içeriği ekle tamamlanır; ispat ve yeterlilik yönünden avukat teyidi gerekir, bölüm 8.8). Gerekçe:
- E-posta kişiye özel olsa da yanlış adrese/yanlış kişiye gitme, adres defterinde otomatik tamamlama ve iletme (forward) riski elle gönderimde yüksektir; tutar gövdede olursa bildirim önizlemesinde ve e-posta arşivinde de görünür. Ek PDF'de ise parola ve dosya adı önlemleri (bölüm 4) uygulanabilir.
- SMS'te tutar yasağı (ONAY-22) ruhuyla tutarlıdır; kanallar arası tek kural ürünü ve denetimi sadeleştirir.
- Tutar bilgisi tek yerde (PDF) durur; gövde ile PDF arasında tutarsızlık (ödeme sonrası farklı tutar) riski azalır.
Ortak kurallar (yazılım): (a) gövdede tutar ve ay sayısı olmaz; "ihtar" sözcüğü yalnız ihtar niteliğindeki şablonlarda (8.3, 8.4) geçer, 8.2 ve 8.5'te geçmez; "icra/dava/ipotek/masraf" sözcükleri hiçbir şablonda geçmez, "yasal yollara başvurulabileceği" ifadesi yalnız 8.4'te yer alır; "tazminat" yalnız malik sürümü 8.4'te geçer; (b) tek alıcı: "Kime" alanında yalnız o kişi, BCC/CC ile toplu gönderim yok (herkese ayrı e-posta, ONAY-81/3); ekranda "Birden çok kişiye tek e-postada BCC ile göndermeyin: her alıcı için ayrı e-posta oluşturun" uyarısı; (c) kiracıya giden e-posta ve ekinde gecikme tazminatı ifadesi/satırı olmaz (bölüm 5); (d) konu satırında ad ve tutar yok; (e) "Ödeme yaptıysanız dikkate almayınız" dip notu 8.2-8.4'te zorunlu; (f) uygulama "gönderildi" yazmaz, yönetici "elle gönderdim" işaretlerse DenetimIzi'ne yalnız olay (içerik değil) yazılır; (g) ihtar şablonlarında (8.3, 8.4) hesap özeti eki (borç kalemi/dönem) olmadan "elle gönderdim" işaretlenemez ve kopyalama uyarısı "ekli hesap özeti bu yazının ayrılmaz parçasıdır" gösterir; (h) ihtar şablonlarında süre `{sure_gun}` = 7 gün varsayılan (ONAY'a bağlı), yönetici değiştirebilir (en az 1); (i) gönderen: yönetimin kurumsal/ortak e-posta adresi (ör. `yonetim@...`) önerilir; kişisel (ücretsiz) hesap kullanılırsa ekranda uyarı (bölüm 8.6).

### 8.2 Şablon 1: Hesap durumu bilgilendirme (borcu yok/az)

Konu: `{site} — {daire} hesap durumunuz hakkında bilgi`

Gövde:
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte bilgilerinize sunuyoruz. Özet, {tarih} tarihindeki kayıtlara göre hazırlanmıştır ve borçlandırmaları, tahsilatları ve kalan durumu içermektedir. Kayıtlarımıza göre vadesi gelmiş önemli bir kalem görünmemektedir; varsa yaklaşan dönem tahakkuku ve vade tarihi ekte yer almaktadır. Ödemelerin vade tarihinde yapılması, site giderlerinin düzenli yürütülmesine katkı sağlamaktadır. Ödeme yaptıysanız ya da kayıtlarla ilgili bir farklılık gördüyseniz lütfen bize bildiriniz. İlginiz için teşekkür ederiz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

### 8.3 Şablon 2: Nazik hatırlatma (1-2 ay gecikme) — İHTAR NİTELİĞİNDE (ONAY-81/2)

Konu: `{site} — {daire} vadesi geçmiş ödeme hakkında hatırlatma ve ihtar`

Gövde (MALİK sürümü):
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinizin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi rica eder; aksi hâlde gecikme tazminatının işlemeye devam edeceğini ve alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Size uygun bir ödeme düzeni için de bizimle görüşebilirsiniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.

Gövde (KİRACI sürümü; tazminat ifadesi YOK):
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini rica eder; aksi hâlde alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

### 8.4 Şablon 3: Ciddi hatırlatma (3+ ay) — İHTAR NİTELİĞİNDE (ONAY-81/2); ciddi ama tehdit/hakaret yok

Konu: `{site} — {daire} vadesi geçmiş ödemeler hakkında ihtar`

Gövde (MALİK sürümü):
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerinizin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde, gecikme tazminatı işlemeye devam edecek ve alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.

Gövde (KİRACI sürümü; tazminat ifadesi YOK):
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

Notlar (8.3 ve 8.4): Önceki "ihtar niteliğinde değildir" önerisi KALDIRILDI (ONAY-81/2). Yazılım: ihtar cümlesi ("Bu yazı ihtar niteliğindedir."), süre cümlesi ve sonuç cümlesi şablonun sabit parçasıdır, yönetici silemez; icra/dava/masraf/ipotek ifadesi, tutar, tehdit ve aşağılayıcı ifade YOK; "yasal yollara başvurulabilir" ifadesi bir hak hatırlatmasıdır, kesin bir işlem taahhüdü değildir. Kiracı sürümünde tazminat ifadesi ve malik borcu hiç geçmez (sıfat KIRACI ise malik sürümü üretilemez). İhtarın içeriği (borç kalemi/dönem eki, süre, sonuç) ve yeterliliği avukat onayına tabidir (bölüm 8.8). Bölüm 2.3 ve 7/1'deki "ihtar sayılabilir mi" sorusu bu karar doğrultusunda "ihtar olarak kabul edilen metnin unsurları yeterli mi" biçiminde okunmalıdır.

### 8.5 Şablon 4: Genel duyuru/bilgilendirme (borçla ilgisiz; PDF eki opsiyonel)

Konu: `{site} — {tarih} tarihli bilgilendirme` (örn. toplantı çağrısı ise: `{site} — Genel kurul toplantısı hakkında bilgi`)

Gövde:
Sayın {ad},

{site} yönetimi olarak sakinlerimizi aşağıdaki konuda bilgilendirmek istiyoruz: [KONU: toplantı tarihi/saati/yeri veya bakım çalışması, kapsamı ve süresi]. Konuya ilişkin ayrıntılar [ekte / duyuru panosunda] yer almaktadır. Çalışma ya da toplantı kapsamında değişiklik olması hâlinde ayrıca bilgi verilecektir. Soru ve görüşleriniz için aşağıdaki iletişim bilgilerinden bize ulaşabilirsiniz. Anlayışınız için teşekkür eder, iyi günler dileriz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

Not: Bu e-posta borç/hesap bilgisi içermez; PDF eki yalnız duyuru belgesi (örn. gündem) olabilir, kişiye özel hesap PDF'i eklenmez. Genel kurul çağrısı olarak kullanılacaksa çağrı usulü (süre, yöntem, tebliğ) ayrı şablon ve KMK hükümlerine tabidir (DOĞRULANMADI); bu e-posta tek başına çağrı sayılmaz, avukat teyidi gerekir. Toplu duyuruda her alıcıya ayrı e-posta gönderilir, BCC ile tek e-postada toplu gönderim yapılmaz (ONAY-81/3). Bu şablonda ihtar cümlesi, süre, tutar ve tazminat ifadesi YOKTUR (ONAY-81/2).

### 8.6 KVKK kontrolü: aydınlatma metni ve e-posta kanalı — ERTELENDİ (ONAY-81/5)

Durum: ERTELENDİ. Aydınlatma metni eki / metne e-posta kanalı cümlesi şimdilik YOK (Burak kararı, 2026-12-15); aşağıdaki öneriler arşiv niteliğindedir, uygulanmaz. Gönderen adresi için ONAY-81/4 geçerlidir: yönetimin kurumsal e-posta adresi önerilir; yönetici kişisel/ücretsiz hesap kullanıyorsa ekranda tavsiye uyarısı gösterilir (e-posta sunucusunun yurt dışında olabileceği, m.9 yönünden DOĞRULANMADI).

`docs/hukuk/kvkk/aydinlatma-metni.md` kontrol sonucu (taslak, DOĞRULANMADI):
- §2 "İletişim: telefon, e-posta, tebligat adresi" işlenen veri olarak sayılmış; e-posta adresinin işlenmesi kapsanıyor.
- §3 "Gecikme tazminatı hesabı ve borç hatırlatmaları" ve "duyuru ve bilgilendirme mesajları" amaçları var; borç hatırlatması e-posta ile yapılması amaç olarak engellenmiyor, ancak İLETİŞİM KANALI olarak e-posta/WhatsApp/SMS açıkça yazılmamış.
- §4 bir aktarım tablosudur, iletişim kanalı listesi değildir. "SMS/e-posta" ifadesi yalnız yazılım sağlayıcının alt hizmet sağlayıcıları (veri işleyen) bağlamında geçer. Bu akışta e-posta SiteZeka'dan değil yöneticinin kendi e-posta hesabından gittiği için e-posta hizmet sağlayıcısı (yöneticinin kullandığı posta servisi) listede yer almıyor ve veri sorumlusu/yönetici tarafında ayrı bir işleme söz konusu olabilir.
- §3 son satırlardaki "Borç bilgileriniz ortak alanlarda paylaşılmaz" cümlesi ile uyumludur.

Ek cümle önerisi (§3 sonuna, avukat onayına tabi):
"Hesap durumu, borç hatırlatması ve duyuru bilgilendirmeleri, kayıtlı iletişim bilgilerinize (telefon, e-posta) yönelik olarak site yönetimi tarafından, yalnızca ilgili kişiye özel ve gerekli ölçüde, yönetimin kendi e-posta hesabı üzerinden elle gönderilebilir; bu iletilerde ticari tanıtım yapılmaz. E-posta adresinizin bu amaçla kullanılmasını yönetime yazılı olarak bildirerek sınırlandırabilirsiniz."
Ek §4 satırı önerisi: "E-posta hizmet sağlayıcıları (yönetimin kullandığı posta hizmeti) | İletilerin iletilmesi". Yönetici ayrı kişisel/ücretsiz e-posta hesabı kullanıyorsa, verinin yurt dışı sunucudan geçmesi (m.9) ayrı değerlendirme gerektirir, DOĞRULANMADI.

Ürün önlemi (öneri): Kopyalama ekranında gönderim öncesi kontrol listesi: alıcı adresi doğru mu, tek alıcı mı, ek PDF bu kişiye mi ait, PDF'te parola/dosya adı kuralı uygulandı mı.

### 8.7 Müdür'e ONAY maddeleri (bölüm 8)

Karara bağlananlar (ONAY-81, Burak, 2026-12-15): tutar gövdede yok; hatırlatma şablonları ihtar niteliğinde; herkese ayrı e-posta (BCC uyarısı); kurumsal gönderen adresi önerisi; aydınlatma eki yok (ertelendi). Kalan açık maddeler:
1. İhtar süresi varsayılanı 7 gün (`{sure_gun}`) kabul mü; alt sınır ve yönetici değiştirebilsin mi?
2. Kiracı sürümlerinin otomatik ayrımı (sıfat KIRACI ise tazminat ifadesi üretilemez) yazılım denetimi olarak uygulansın mı (öneri: evet)?
3. İhtar şablonlarında "elle gönderdim" işaretlemesi için hesap özeti ekinin zorunlu olması (8.1 ortak kurallar, madde g) kabul mü?
4. E-postayla ihtarın ispat gücü sorusu (8.8) avukata iletilsin mi; sonuca göre tebliğ yöntemi (KEP/noter) ürün metnine eklensin mi?
5. Aydınlatma metni e-posta cümlesi (8.6) ertelendi; pilot sonrası yeniden değerlendirme tarihi?

### 8.8 E-postayla ihtarın ispat gücü (not) ve avukata soru — DOĞRULANMADI

Not (kesin görüş değildir): Alacaklının ihtarının borçluya ulaştığını ve ne zaman ulaştığını ispat yükü genellikle ihtarı gönderen tarafta olur; elle gönderilen sıradan bir e-posta, okunduğuna/ulaştığına dair otomatik veya yazılı bir teyit yoksa tebliğ ve tarih yönünden tartışmaya açık olabilir. Noter ihtarnamesi ve KEP (kayıtlı elektronik posta) ise gönderim ve ulaşma konusunda resmî/kayıtlı bir iz bıraktığı için genel olarak daha güçlü ispat aracı kabul edilir; e-postada ise gönderim kaydı, sunucu başlığı ve alıcının yanıtı gibi deliller değerlendirmeye girer. Bu nedenle ürün, e-posta ihtarını "hatırlatma ve ihtar niteliğinde bilgilendirme" olarak sunmalı, temerrüt/icra gibi sonuçlar doğuracak durumlarda noter/KEP gibi yöntemlerle teyit edilmesini önermelidir. İlgili hükümlerin (TTK m.18/3, HMK elektronik delil hükümleri, 7201 sayılı Tebligat Kanunu elektronik tebligat, KEP düzenlemeleri) madde numaraları ve kapsamı DOĞRULANMADI; mevzuat.gov.tr'den teyit edilmeli. Yargıtay içtihadı bu notta kullanılmadı.

Avukata sorular:
1. KMK kapsamında yönetici/kurulun borçluya yönelik ihtarı için hangi şekil zorunlu veya yeterli; e-posta ihtarı gecikme tazminatı ve temerrüt bakımından süre başlatır mı?
2. Yönetim planında e-posta adresine bildirim kabulü varsa e-posta tebliği geçerli sayılabilir mi; bu durumda sakinin e-posta adresini bildirmesi/kabulü nasıl belgelenmeli?
3. "Tebliğinden itibaren 7 gün" ifadesi e-posta için uygun mu; yoksa "bu yazının size ulaşmasından itibaren" mi yazılmalı; süre makul mü?
4. Ulaşma ispatı için e-postaya "okundu bilgisi", yanıt isteme veya aynı içeriğin KEP/noter/taahhütlü mektupla ayrıca gönderilmesi tavsiye edilmeli mi; ürün ekranında bu uyarı gösterilsin mi?
5. Hesap özeti eki ihtarın borç kalemi/dönem unsurunu karşılar mı; yoksa gövdede tutar zorunlu olur mu (ONAY-81/1 ile çelişme riski)?
6. Kiracıya yönelik ihtarın dayanağı ve malik adına gönderilen ihtardan farkı.

### 8.9 Kod tarafı için düz biçim (tek blok)

Her şablon: kod, konu, gövde, hedef. Gövdedeki `\n` satır sonudur; `{imza}` = "Saygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}". Yer tutucular: `{ad}`, `{daire}`, `{site}`, `{tarih}`, `{yonetici}`, `{iletisim}`, `{sure_gun}` (varsayılan 7). Ortak denetimler: 8.1 kuralları (a-i). Metinler TASLAK — AVUKAT ONAYI BEKLİYOR; arayüzde bu başlık gösterilir.

```
KOD: EPOSTA_BILGILENDIRME
HEDEF: MALIK | KIRACI
IHTAR: HAYIR
KONU: {site} — {daire} hesap durumunuz hakkında bilgi
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte bilgilerinize sunuyoruz. Özet, {tarih} tarihindeki kayıtlara göre hazırlanmıştır ve borçlandırmaları, tahsilatları ve kalan durumu içermektedir. Kayıtlarımıza göre vadesi gelmiş önemli bir kalem görünmemektedir; varsa yaklaşan dönem tahakkuku ve vade tarihi ekte yer almaktadır. Ödemelerin vade tarihinde yapılması, site giderlerinin düzenli yürütülmesine katkı sağlamaktadır. Ödeme yaptıysanız ya da kayıtlarla ilgili bir farklılık gördüyseniz lütfen bize bildiriniz. İlginiz için teşekkür ederiz.\n\n{imza}
---
KOD: EPOSTA_NAZIK_IHTAR_MALIK
HEDEF: MALIK
IHTAR: EVET
KONU: {site} — {daire} vadesi geçmiş ödeme hakkında hatırlatma ve ihtar
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinizin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi rica eder; aksi hâlde gecikme tazminatının işlemeye devam edeceğini ve alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Size uygun bir ödeme düzeni için de bizimle görüşebilirsiniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.\n\n{imza}
---
KOD: EPOSTA_NAZIK_IHTAR_KIRACI
HEDEF: KIRACI
IHTAR: EVET
KONU: {site} — {daire} vadesi geçmiş ödeme hakkında hatırlatma ve ihtar
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini rica eder; aksi hâlde alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.\n\n{imza}
---
KOD: EPOSTA_CIDDI_IHTAR_MALIK
HEDEF: MALIK
IHTAR: EVET
KONU: {site} — {daire} vadesi geçmiş ödemeler hakkında ihtar
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerinizin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde, gecikme tazminatı işlemeye devam edecek ve alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.\n\n{imza}
---
KOD: EPOSTA_CIDDI_IHTAR_KIRACI
HEDEF: KIRACI
IHTAR: EVET
KONU: {site} — {daire} vadesi geçmiş ödemeler hakkında ihtar
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.\n\n{imza}
---
KOD: EPOSTA_GENEL_DUYURU
HEDEF: MALIK | KIRACI
IHTAR: HAYIR
KONU: {site} — {tarih} tarihli bilgilendirme
GOVDE: Sayın {ad},\n\n{site} yönetimi olarak sakinlerimizi aşağıdaki konuda bilgilendirmek istiyoruz: [KONU: toplantı tarihi/saati/yeri veya bakım çalışması, kapsamı ve süresi]. Konuya ilişkin ayrıntılar [ekte / duyuru panosunda] yer almaktadır. Çalışma ya da toplantı kapsamında değişiklik olması hâlinde ayrıca bilgi verilecektir. Soru ve görüşleriniz için aşağıdaki iletişim bilgilerinden bize ulaşabilirsiniz. Anlayışınız için teşekkür eder, iyi günler dileriz.\n\n{imza}
```

Denetim sabitleri (kod): IHTAR=EVET şablonlarında gövde "Bu yazı ihtar niteliğindedir." ve "{sure_gun} gün" içermelidir; IHTAR=HAYIR şablonlarında "ihtar", "tazminat", "yasal yol" sözcükleri bulunmamalıdır; HEDEF=KIRACI şablonlarında "tazminat" bulunmamalıdır; hiçbir şablonda rakam+TL biçimi (tutar) bulunmamalıdır (yer tutucu `{sure_gun}` ve tarih hariç).
