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

### 8.1 Gövdede tutar yazılabilir mi (değerlendirme ve öneri)

Öneri: Gövdede TUTAR, ay sayısı ve "borç" rakamı YAZILMAZ; "ekteki hesap özetinde" denir. Gerekçe:
- E-posta kişiye özel olsa da yanlış adrese/yanlış kişiye gitme, adres defterinde otomatik tamamlama ve iletme (forward) riski elle gönderimde yüksektir; tutar gövdede olursa bildirim önizlemesinde ve e-posta arşivinde de görünür. Ek PDF'de ise parola ve dosya adı önlemleri (bölüm 4) uygulanabilir.
- SMS'te tutar yasağı (ONAY-22) ruhuyla tutarlıdır; kanallar arası tek kural ürünü ve denetimi sadeleştirir.
- Tutar bilgisi tek yerde (PDF) durur; gövde ile PDF arasında tutarsızlık (ödeme sonrası farklı tutar) riski azalır.
Alternatif (onaylanırsa): yönetici gönderim öncesi ad/daire/adres eşleşmesini onaylıyorsa gövdede tutar yazılabilir. Bu bir ONAY maddesidir (bölüm 8.7).

Ortak kurallar (yazılım): (a) gövdede tutar, ay sayısı, "icra/hukuki/ihtar/tazminat" sözcükleri olmaz (8.5 ve 8.3 hariç, orada yalnız belirtilen cümle); (b) tek alıcı, "Kime" alanında yalnız o kişi, BCC/CC ile toplu gönderim yok; (c) kiracıya giden e-posta ve ekinde gecikme tazminatı ifadesi/satırı olmaz (bölüm 5); (d) konu satırında ad ve tutar yok; (e) "Ödeme yaptıysanız dikkate almayınız" dip notu 8.2-8.4'te zorunlu; (f) uygulama "gönderildi" yazmaz, yönetici "elle gönderdim" işaretlerse DenetimIzi'ne yalnız olay (içerik değil) yazılır.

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

### 8.3 Şablon 2: Nazik hatırlatma (1-2 ay gecikme)

Konu: `{site} — {daire} hesap durumu hatırlatması`

Gövde:
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte paylaşıyoruz. {tarih} tarihli kayıtlarımızda bazı kalemlerin vadesinin geçmiş göründüğünü, ayrıntıların ekteki özette yer aldığını bilgilerinize sunarız. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Uygun olduğunuzda ödemenizi yapabilir veya size uygun bir ödeme düzeni için bizimle görüşebilirsiniz. Ödeme yaptıysanız bu e-postayı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

### 8.4 Şablon 3: Ciddi hatırlatma (3+ ay; tehdit yok)

Konu: `{site} — {daire} vadesi geçmiş ödemeler hakkında bilgilendirme`

Gövde:
Sayın {ad},

{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette görüleceği üzere vadesi geçmiş ödemeler birkaç aydır devam etmektedir. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Konuyu en kısa sürede birlikte çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Bu e-posta bir ihtar niteliğinde değildir. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz. Sorunu dostane biçimde çözebilmeyi umuyoruz.

Kapanış/imza:
Saygılarımızla,
{yonetici}
{site} Yönetimi
{iletisim}

Notlar: Süre verme, "yasal yollara başvurulacaktır", icra/dava/masraf/ipotek ifadesi, tutar ve tazminat YOK (bölüm 2.3 hukuk notu geçerli). "Bu e-posta bir ihtar niteliğinde değildir" cümlesi avukat onayına tabidir (ihtar niteliği sorusu bölüm 7/1). Kiracıya giden sürümde tazminat ifadesi ve malik borcu hiç geçmez.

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

Not: Bu e-posta borç/hesap bilgisi içermez; PDF eki yalnız duyuru belgesi (örn. gündem) olabilir, kişiye özel hesap PDF'i eklenmez. Genel kurul çağrısı olarak kullanılacaksa çağrı usulü (süre, yöntem, tebliğ) ayrı şablon ve KMK hükümlerine tabidir (DOĞRULANMADI); bu e-posta tek başına çağrı sayılmaz, avukat teyidi gerekir. Toplu duyuruda her alıcıya ayrı e-posta (BCC değil) önerilir.

### 8.6 KVKK kontrolü: aydınlatma metni ve e-posta kanalı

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

1. Gövdede tutar yazılmaması (öneri) mı, yönetici onayıyla tutar mı?
2. Şablon 3'te "ihtar niteliğinde değildir" cümlesi kalsın mı (avukat teyidi)?
3. Aydınlatma metnine e-posta kanalı ek cümlesi ve §4 e-posta hizmet sağlayıcısı satırı eklensin mi?
4. Kiracı sürümlerinin otomatik ayrımı (sıfat KIRACI ise tazminat ifadesi yasak) yazılım denetimi olarak uygulansın mı?
5. Toplu duyuruda her alıcıya ayrı e-posta (BCC değil) kuralı kabul mü?
6. Yöneticinin kişisel e-posta hesabı kullanımı için uyarı/tavsiye (site için ayrı kurumsal adres) eklensin mi?
