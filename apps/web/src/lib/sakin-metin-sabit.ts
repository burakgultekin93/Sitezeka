// P1-1-B: sakin portalı sabit metinleri. Kaynak: docs/hukuk/sakin-portali-metinleri.md .
// Kurallar (U1): SMS'te tutar/borç/daire no/ad-soyad YOK; yalnız site yönetimi adı + bağlantılar. Karaktersiz (GSM-7) varsayılan.
export const HUKUK_TASLAK_ETIKETI = "Bu metin genel bilgilendirme amaçlıdır; somut durumunuz için hukuki destek alın.";

/** Yer tutucular: {{site_adi}} {{davet_baglanti}} {{aydinlatma_baglanti}}. */
export const DAVET_SMS_SABLONU = "{{site_adi}} sakin portali daveti. Giris: {{davet_baglanti}} Bilgi: {{aydinlatma_baglanti}}";
export const OTP_SMS_SABLONU = "{{site_adi}} giris kodu: {{kod}} ({{gecerlilik_dk}} dk gecerli). Kimseyle paylasmayin.";
export const SMS_KARAKTER_HEDEFI = 160;
export const SITE_ADI_AZAMI = 25;
export const DAVET_BAGLANTI_AZAMI = 30;

/** Ekstre alt notu (hukuk §2). {{yonetim_iletisim}}, {{tarih}}, {{saat}} doldurulur. */
export const EKSTRE_ALT_NOTU =
  "Bu ekstre bilgi amaçlıdır; resmî hesap ekstresi, ibraname veya borç ikrarı yerine geçmez. Kayıtlara itirazınız için site yönetimine başvurabilirsiniz ({{yonetim_iletisim}}). Düzenlenme: {{tarih}} {{saat}} itibarıyla.";

/** Belge paylaşım notu (hukuk §3). Madde atıflarını kaynağından kontrol edin. */
export const BELGE_NOTU = [
  "Bu belge, site yönetimi tarafından size {{tarih}} tarihinde bilgi amacıyla açılmıştır; yalnızca kendi dairenizle ilgili kullanım içindir.",
  "Üçüncü kişilere ait kişisel veriler (ad-soyad, TCKN, telefon, IBAN, daire bazlı borç/ödeme bilgisi) maskelenmiştir; maskeyi kaldırmaya veya başkalarına dağıtmaya çalışmayınız.",
  "Bu paylaşım, Kat Mülkiyeti Kanunu'ndaki kat maliki bilgi/inceleme hakkının (kurul kararları, defter ve hesapların incelenmesi; madde numarasını kaynağından kontrol edin) yerine geçmez ve onu sınırlamaz; kapsamlı inceleme için yönetime yazılı başvurabilirsiniz.",
  "Belge bilgi amaçlıdır; resmî suret değildir. Aslı/onaylı örnek için yönetime başvurunuz.",
  "Kişisel verilerinizin işlenmesine ilişkin bilgi: {{aydinlatma_baglanti}}.",
];

export const yerTutucuDoldur = (metin: string, d: Record<string, string>): string => metin.replace(/\{\{(\w+)\}\}/g, (m, k: string) => d[k] ?? m);
