TASLAK — AVUKAT ONAYI BEKLİYOR

# İlgili Kişi (Sakin) Başvurusu — Yanıt Şablonları

Dayanak: KVKK m.11 (haklar), m.13 (başvuru; en geç 30 gün, kural olarak ücretsiz), m.14 (Kurula şikâyet); Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ (RG 10.03.2018) — hepsi DOĞRULANMADI.

## 0. İş akışı (ürün)
1. Başvuru gelir (yazılı, KEP, kayıtlı e-posta, portal). Tarih kaydedilir; **30 gün sayacı** başlar.
2. Kimlik doğrulama: başvurandaki bilgiler sistemdeki kayıtla eşleşiyor mu? Eşleşmiyorsa Y-4.
3. Başvuru türü seçilir: bilgi alma / düzeltme / silme / itiraz / zarar.
4. Yanıt şablonu seçilir, yönetici düzenler, onaylar. Yanıt **başvuranın kendisine** gider; başka kişi verisi içermez.
5. Yanıt ve ekler S-12 süresince saklanır.

---

## Y-1 Bilgi verme (verileriniz işleniyor mu, nedir?)
```
TASLAK — AVUKAT ONAYI BEKLİYOR

Sayın {{basvuran_ad}},

{{basvuru_tarihi}} tarihli ve {{basvuru_kanali}} yoluyla ilettiğiniz başvurunuz, 6698 sayılı Kanun m.13 uyarınca incelenmiştir.

{{site_adi}} Yönetimi, {{blok}}/{{daire_kodu}} bağımsız bölümüyle ilgili olarak aşağıdaki kişisel verilerinizi işlemektedir:
{{#kategoriler}}- {{kategori}}: {{ornek}} — amaç: {{amac}} — hukuki sebep: {{hukuki_sebep}}
{{/kategoriler}}
Verileriniz şu alıcı gruplarına aktarılmaktadır: {{alicilar}}.
Verilerinizin bir dökümü ekte sunulmuştur ({{ek_adi}}).

Aydınlatma metnimizin güncel sürümüne {{aydinlatma_baglanti}} adresinden ulaşabilirsiniz.

Saygılarımızla,
{{yonetici_ad}} — {{site_adi}} Yönetimi
```

## Y-2 Düzeltme talebi kabul
```
Sayın {{basvuran_ad}},

{{basvuru_tarihi}} tarihli başvurunuzda belirttiğiniz {{duzeltilen_alan}} bilginiz "{{eski_deger_maskeli}}" yerine "{{yeni_deger_maskeli}}" olarak düzeltilmiştir. Bu bilgi aktarıldığı {{bildirilen_alicilar}} tarafına da bildirilmiştir (KVKK m.11/1-f).

Saygılarımızla,
{{site_adi}} Yönetimi
```
<!-- Not: Borç/tahsilat kaydına itiraz bir KVKK düzeltmesi değildir; hesap itirazıdır. Bu durumda Y-5 kullanılır ve kayıt "ters fiş" usulüyle düzeltilir, silinmez. -->

## Y-3 Silme talebi — kısmen/tamamen ret
```
Sayın {{basvuran_ad}},

{{basvuru_tarihi}} tarihli silme talebiniz incelenmiştir.

{{#silinen_var}}Aşağıdaki verileriniz silinmiştir/anonim hale getirilmiştir: {{silinenler}}.{{/silinen_var}}

Aşağıdaki verileriniz ise belirtilen sebeplerle şu an silinememektedir:
{{#saklananlar}}- {{veri}}: {{sebep}} (saklama süresi: {{sure}})
{{/saklananlar}}
Örnek sebepler: ortak gider ve tahsilat kayıtlarının kanuni saklama/zamanaşımı süresi; kat malikleri kurulu kararlarının kalıcı niteliği; devam eden alacak takibi.

Bu süreler dolduğunda verileriniz ayrıca bir talebe gerek olmaksızın silinecek veya anonim hale getirilecektir.

Yanıtımızı yeterli bulmazsanız, yanıtı öğrendiğiniz tarihten itibaren 30 gün ve her halde başvuru tarihinden itibaren 60 gün içinde Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsiniz (KVKK m.14).

Saygılarımızla,
{{site_adi}} Yönetimi
```

## Y-4 Kimlik doğrulanamadı / eksik başvuru
```
Sayın Başvuran,

{{basvuru_tarihi}} tarihli başvurunuzda yer alan bilgiler, kayıtlarımızdaki bilgilerle eşleştirilememiştir. Kişisel verilerin üçüncü kişilere açıklanmaması için başvurunuzu sonuçlandırabilmemiz adına {{istenen_bilgi}} bilgisinin yazılı olarak, kayıtlı e-posta adresinizden veya KEP ile iletilmesini rica ederiz. 30 günlük süre, eksiklik tamamlandığında yeniden değerlendirilecektir.

Saygılarımızla,
{{site_adi}} Yönetimi
```
<!-- AVUKAT NOTU: Eksiklik halinde sürenin durup durmadığı / yeniden başlayıp başlamadığı DOĞRULANMADI (S-K10). Metin "yeniden değerlendirilecektir" diye nötr bırakıldı. -->

## Y-5 Borç kaydına itiraz (KVKK başvurusu olarak geldiğinde)
```
Sayın {{basvuran_ad}},

Başvurunuzda belirttiğiniz {{itiraz_konusu}} hususu, kişisel veri düzeltmesi değil, bağımsız bölümünüze ait hesap kaydına itiraz niteliğindedir. Talebiniz hesap incelemesine alınmış olup sonucu {{inceleme_suresi}} içinde ayrıca bildirilecektir. İnceleme sonunda kayıtta hata tespit edilirse düzeltme kaydı yapılacak ve güncel ekstre tarafınıza iletilecektir.

Kişisel verilerinize ilişkin diğer talepleriniz için {{basvuru_eposta}} adresine başvurabilirsiniz.

Saygılarımızla,
{{site_adi}} Yönetimi
```

## Y-6 Başka bir kişinin verisini isteme (ör. "borçlu komşuların listesi")
```
Sayın {{basvuran_ad}},

KVKK m.11 kapsamındaki başvuru hakkı, yalnızca başvuranın kendi kişisel verilerine ilişkindir. Diğer bağımsız bölüm maliklerinin borç durumu ve iletişim bilgileri tarafınıza açıklanamamaktadır.
Kat maliki sıfatıyla yönetim hesaplarını incelemek isterseniz, toplu gelir-gider ve tahsilat bilgileri {{hesap_inceleme_yolu}} yoluyla sunulmaktadır.

Saygılarımızla,
{{site_adi}} Yönetimi
```
<!-- AVUKAT NOTU: Kat malikinin denetim/hesap inceleme hakkı ile diğer maliklerin borç bilgisinin açıklanması arasındaki denge S-K08'de soruldu. -->
