TASLAK — AVUKAT ONAYI BEKLİYOR

# Sakin portalı v2a — hukuki metin taslakları (P1-1)

Kapsam: `docs/spec/sakin-portali-v2.md` §8. ONAY-21: demoda SMS yalnız önizleme+kayıt (gerçek gönderim yok); giriş = davet bağlantısı + OTP; belgeler varsayılan kapalı. Bu metinler kesin hukuki görüş değildir; mevzuat atıfları DOĞRULANMADI (mevzuat.gov.tr'den avukat/ben doğrulamadan "doğrulandı" sayılmaz).

## 1. SMS metinleri (hizmet bildirimi)

Niteleme: Davet ve OTP, kullanıcının talep ettiği/sözleşmesel hizmetin ifası için gönderilen bilgilendirme/işlem mesajıdır; reklam, kampanya, yönlendirme içermez. 6563 sayılı Kanun ve Ticari İletişim Yönetmeliği kapsamında "ticari ileti" sayılmadığı, dolayısıyla İYS onayı gerekmediği yönündeki değerlendirme DOĞRULANMADI (madde atfı yok; avukat teyidi şart).

| Ad | Metin (karaktersiz / GSM-7 hedefi) | Yer tutucular |
|---|---|---|
| Davet | `{{site_adi}} sakin portali daveti. Giris: {{davet_baglanti}} Bilgi: {{aydinlatma_baglanti}}` | site_adi (<=25 kr), davet_baglanti (kısa, <=30), aydinlatma_baglanti (kısa, <=30) |
| OTP | `{{site_adi}} giris kodu: {{kod}} ({{gecerlilik_dk}} dk gecerli). Kimseyle paylasmayin.` | kod (6 hane), gecerlilik_dk |

Türkçe karakterli varyant (ş, ğ, ı, İ vb.): "portalı daveti", "giriş kodu", "geçerli", "paylaşmayın". Bu harfler GSM-7 dışında kalabilir ve mesajı UCS-2'ye çevirip tek SMS sınırını 160'tan 70 karaktere düşürür (çok parçalıda 67); operatör/sağlayıcıya göre değişir, DOĞRULANMADI. Öneri: varsayılan karaktersiz; Türkçe karakter tercihi sağlayıcı seçilince test edilsin. Hedef: yer tutucular dolu halde en çok 160 kr; aşılırsa önizlemede uyarı.

Kurallar: marka/slogan/kampanya yok; OTP metninde tutar/borç yok; davet metninde daire no veya ad-soyad yok (yanlış numaraya gitme riski, spec §8/5); bağlantı tek kullanımlık ve süreli.

## 2. Ekstre (PDF) alt notu

> Bu ekstre bilgi amaçlıdır; resmî hesap ekstresi, ibraname veya borç ikrarı yerine geçmez. Kayıtlara itirazınız için site yönetimine başvurabilirsiniz ({{yonetim_iletisim}}). Düzenlenme: {{tarih}} {{saat}} itibarıyla.

## 3. Belge paylaşımı notu (sakine açılan karar/bilanço)

1. Bu belge, site yönetimi tarafından size {{tarih}} tarihinde bilgi amacıyla açılmıştır; yalnızca kendi dairenizle ilgili kullanım içindir.
2. Üçüncü kişilere ait kişisel veriler (ad-soyad, TCKN, telefon, IBAN, daire bazlı borç/ödeme bilgisi) maskelenmiştir; maskeyi kaldırmaya veya başkalarına dağıtmaya çalışmayınız.
3. Bu paylaşım, Kat Mülkiyeti Kanunu'ndaki kat maliki bilgi/inceleme hakkının (kurul kararları, defter ve hesapların incelenmesi; madde atfı DOĞRULANMADI) yerine geçmez ve onu sınırlamaz; kapsamlı inceleme için yönetime yazılı başvurabilirsiniz.
4. Belge bilgi amaçlıdır; resmî suret değildir. Aslı/onaylı örnek için yönetime başvurunuz.
5. Kişisel verilerinizin işlenmesine ilişkin bilgi: {{aydinlatma_baglanti}}.

## 4. Ürün ekipleri için uygulama kuralları (öneri)

| # | Kural | Gerekçe |
|---|---|---|
| U1 | SMS'te tutar, borç, gecikme bedeli, daire no, ad-soyad YOK; "ayrıntı portalda" | Telefon başkasında/numara değişmiş olabilir; borç bilgisi kişisel veri, SMS operatör ve cihazda saklanır (`borclu-takip/README.md` ile uyumlu). |
| U2 | Davet/OTP dışında SMS gönderimi bu aşamada yok; borç hatırlatma SMS'i ayrı paket kuralına tabi | Kapsam ayrımı; ticari/işlem ayrımı karışmasın. |
| U3 | Ekranda "₺", SMS'te "TL" (SMS'te tutar çıkarsa, ör. ileride vade bilgisi) | `borclu-takip/README.md` kuralı; GSM-7'de ₺ yoktur. |
| U4 | Davet öncesi yönetici telefon listesini onaylar (maskeli); ilk girişte daire kodu doğrulaması | Yanlış kişi erişimi = veri ihlali riski (spec §8/5). |
| U5 | OTP: 6 hane, 5 dk ömür, 3 yanlış denemede kilit, tekrar gönderimde bekleme (öneri; değerler Müdür/backend'e) | Kaba kuvvet ve SMS maliyeti sınırı. |
| U6 | Belgeler varsayılan kapalı; açma kararı yönetici eylemi, kayıt (kim/ne zaman/hangi belge) tutulur | ONAY-21; hesap verebilirlik. |
| U7 | Paylaşılan belgelerde üçüncü kişi verisi sunucu tarafında maskelenir (istemci tarafı gizleme yetmez) | Veri minimizasyonu. |
| U8 | Demoda gönderim kaydı sahte numara/sahte kod; gerçek numara girişi engellenir | Altın kural 5. |
| U9 | Aydınlatma bağlantısı her davet SMS'inde ve giriş ekranında bulunur | Aydınlatma yükümlülüğü (KVKK atfı DOĞRULANMADI; mevcut `docs/hukuk/kvkk/aydinlatma-metni.md` esas). |

## Burak'a soru (açık noktalar)

1. Davet/OTP'nin ticari ileti sayılmadığı görüşü avukatça teyit edilsin (İYS gerekir mi?). Pilot gerçek SMS'ten önce zorunlu.
2. Telefonu kimin sağladığı (yönetici listesi) için sakinden ayrıca aydınlatma/rıza gerekir mi; veri sorumlusu site yönetimi, SiteZeka veri işleyen — davet SMS'inde SiteZeka adı geçsin mi?
3. Ekstre notundaki "ibra/ikrar" ifadesi yeterli mi; gecikme bedeli satırı için ek not gerekir mi?
4. Belge notu madde 3'teki KMK inceleme hakkı atfının doğru maddesi (avukat belirlesin).
5. SMS'te borç/tutar hiç yazılmasın önerisini (U1) onaylıyor musunuz? Alternatif: "borcunuz var" teyidi yok, yalnız "portalda yeni bilgi var".
6. Türkçe karakterli SMS (UCS-2, 70 kr) kabul edilebilir mi, yoksa karaktersiz varsayılan mı?
