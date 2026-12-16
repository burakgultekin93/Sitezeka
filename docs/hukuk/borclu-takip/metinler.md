TASLAK — AVUKAT ONAYI BEKLİYOR

# Borçlu Takip Metinleri (M-0 … M-4)

Akış ve eşikler: `README.md`. Yer tutucular Mustache benzeri (`../sablonlar/README.md` kuralları). IBAN yerine demo/taslakta `________` kullanılır; ödeme yalnızca **site hesabına** yapılır (kişisel IBAN yok).
Ortak yer tutucular: `{{site_adi}} {{malik_ad}} {{blok}} {{daire_kodu}} {{hesap_tarihi}} {{donemler}} {{anapara}} {{tazminat}} {{toplam}} {{odeme_yolu}} {{iletisim}} {{aydinlatma_baglanti}} {{yonetici_ad}}`.
`{{odeme_yolu}}` örneği: "Site hesabı — IBAN: ________ — açıklama: {{blok}}/{{daire_kodu}} aidat".

Her metnin ilk satırı ürün içinde `TASLAK — AVUKAT ONAYI BEKLİYOR` olarak kalır; avukat onayından sonra site bazında yönetici onaylı sürüme geçilir (başlık kararı: G-37 açık sorusu, S-B07).

---

## M-0 Vade bilgilendirmesi (K-0, opsiyonel)

**SMS (kısa)**
```
{{site_adi}}: {{donem}} aidatınızın son ödeme günü {{vade}}. Tutar ve ödeme bilgisi: {{portal_baglanti}}
```
**Portal / e-posta**
```
Sayın {{malik_ad}},
{{blok}}/{{daire_kodu}} bağımsız bölümünüze ait {{donem}} dönemi aidat/avans payı {{tutar}} olup son ödeme günü {{vade}}'dir.
Ödeme yolu: {{odeme_yolu}}.
Ödemenizi yaptıysanız bu mesajı dikkate almayınız.
{{site_adi}} Yönetimi
```

---

## M-1 Nazik hatırlatma (K-1)
Tam metin: `../hatirlatma-incelemesi.md` §4 **NAZIK** (değişiklik yok). SMS kısa sürümü:
```
{{site_adi}}: {{blok}}/{{daire_kodu}} için kayıtlarımızda ödenmemiş aidat görünmektedir. Ayrıntı ve ödeme bilgisi: {{portal_baglanti}} — Ödediyseniz dikkate almayınız.
```

---

## M-2 İhtar öncesi nezaket yazısı (K-2)
```
TASLAK — AVUKAT ONAYI BEKLİYOR

Sayın {{malik_ad}},

Konu: {{blok}}/{{daire_kodu}} bağımsız bölümüne ait ödenmemiş aidat/avans payları hakkında

{{site_adi}} yönetimi olarak, ortak giderlerin zamanında karşılanmasının tüm kat maliklerinin yararına olduğunu biliyor, durumunuzu birlikte çözmek istiyoruz.

Kayıtlarımıza göre {{hesap_tarihi}} itibarıyla bağımsız bölümünüze ait {{donemler}} dönemlerine ilişkin ödenmemiş tutarlar şöyledir:
- Anapara: {{anapara}}
- Gecikme tazminatı: {{tazminat}} (634 sayılı Kat Mülkiyeti Kanunu'nun ilgili hükmü uyarınca hesaplanmıştır)
- Toplam: {{toplam}}
Tutarlar bilgilendirme amaçlıdır; gecikme tazminatı ödeme tarihine kadar işlemeye devam eder.

Ödemede güçlük yaşıyorsanız sizinle bir **ödeme planı** konuşmaya hazırız. {{gorusme_son_tarih}} tarihine kadar {{iletisim}} üzerinden bize ulaşmanız yeterlidir. Kayıtlarımızda bir hata olduğunu düşünüyorsanız, ödeme belgenizi aynı kanaldan iletmeniz halinde kayıtlar yeniden kontrol edilecektir.

Ödeme yolu: {{odeme_yolu}}

Bu yazı yalnızca bağımsız bölüm maliki olarak size gönderilmiştir. Kişisel verilere ilişkin bilgilendirme: {{aydinlatma_baglanti}}

Saygılarımızla,
{{yonetici_ad}}
{{site_adi}} Yönetimi
```
Kullanılmayan ifadeler: ihtar, icra, dava, avukat, yasal yol, son uyarı, derhal.

---

## M-3 İhtar kapak notu (K-3)
İhtarın kendisi: `../sablonlar/ihtar-toplu.md` (değişiklik önerisi aşağıda). Bu kapak notu, ihtardan önce/aynı gün **e-posta veya portalda** bilgilendirme olarak gönderilir; ihtarın yerini tutmaz.
```
TASLAK — AVUKAT ONAYI BEKLİYOR

Sayın {{malik_ad}},

{{hatirlatma_tarihleri}} tarihlerinde tarafınıza iletilen hatırlatmalara rağmen {{blok}}/{{daire_kodu}} bağımsız bölümüne ait ortak gider borcu ödenmemiş görünmektedir. Bu nedenle, kat malikleri kurulu adına borç durumunu resmî olarak bildiren yazımız {{gonderim_yontemi}} ile adresinize gönderilmiştir.

Yazıda belirtilen süre içinde ödeme yapmanız veya ödeme planı için {{iletisim}} üzerinden bizimle görüşmeniz halinde başka bir işlem yapılmayacaktır. Kayıtlara itirazınız varsa belgelerinizle birlikte iletebilirsiniz.

Saygılarımızla,
{{site_adi}} Yönetimi
```

### `ihtar-toplu.md` için değişiklik önerileri (avukat onayına)
1. Ödeme planı cümlesi eklenmesi: "Süre içinde ödeme planı talep etmeniz halinde talebiniz değerlendirilecektir."
2. "hukuki yollara başvurulabileceğini" cümlesi korunur; "ek yargılama ve takip giderleri" ifadesi korunur ama **tutar** yazılmaz.
3. Kiracıya kopya bloğu ONAY-4 kararına kadar ürün tarafından kapalı tutulur.
4. Son satıra aydınlatma atfı.

---

## M-4 İcra öncesi bilgilendirme (K-4)
```
TASLAK — AVUKAT ONAYI BEKLİYOR

Sayın {{malik_ad}},

Konu: {{blok}}/{{daire_kodu}} — {{ihtar_tarihi}} tarihli bildirimimiz hakkında

{{ihtar_tarihi}} tarihli ve {{ihtar_no}} sayılı yazımızla bildirilen ve {{odeme_suresi_gun}} günlük süre içinde ödenmesi rica edilen ortak gider borcunuz, kayıtlarımıza göre {{hesap_tarihi}} itibarıyla hâlâ ödenmemiş görünmektedir:
- Anapara: {{anapara}}
- Gecikme tazminatı: {{tazminat}}
- Toplam: {{toplam}}

Kat malikleri kurulunun ortak giderleri karşılayabilmesi için, borcun tahsili amacıyla dosyanın {{#avukat_var}}yönetimin avukatına{{/avukat_var}}{{^avukat_var}}hukuki değerlendirme için{{/avukat_var}} iletilmesi planlanmaktadır. Bu aşamada da ödeme yapmanız veya {{plan_son_tarih}} tarihine kadar {{iletisim}} üzerinden ödeme planı talep etmeniz halinde dosya iletilmeyecektir.

Ödeme yaptıysanız dekontunuzu iletmenizi, kayıtlara itirazınız varsa gerekçesiyle bildirmenizi rica ederiz.

Ödeme yolu: {{odeme_yolu}}

Kişisel verilere ilişkin bilgilendirme: {{aydinlatma_baglanti}}

Saygılarımızla,
{{yonetici_ad}}
{{site_adi}} Yönetimi
```
Kullanılmayan ifadeler: icra dairesi, ödeme emri, dosya no, haciz, "mal varlığınız", tahmini takip masrafı tutarı, "son uyarı".
<!-- AVUKAT NOTU: "{{^avukat_var}}" ters blok sözdizimi README'de "ayrılmış" olarak geçiyor; kod tarafında desteklenmesi gerekir (Müdür'e not). -->

---

## Ek: Ödeme planı mutabakat notu (K-2/K-4'ten sonra kullanılabilir)
```
TASLAK — AVUKAT ONAYI BEKLİYOR

{{blok}}/{{daire_kodu}} bağımsız bölümü maliki {{malik_ad}} ile {{site_adi}} Yönetimi arasında, {{hesap_tarihi}} itibarıyla {{toplam}} tutarındaki borcun aşağıdaki plana göre ödenmesi konusunda mutabakat sağlanmıştır:
{{#taksitler}}- {{taksit_no}}. taksit: {{taksit_tutar}} — son ödeme {{taksit_vade}}
{{/taksitler}}
Plana uyulduğu sürece yeni bir hatırlatma/bildirim yapılmayacaktır. Taksitlerden birinin {{tolerans_gun}} günden fazla gecikmesi halinde kalan borç için genel usul uygulanır.
Gecikme tazminatının plan süresince işleyip işlemeyeceği: {{plan_tazminat_durumu}}.

Malik: {{malik_ad}} (imza)        Yönetici: {{yonetici_ad}} (imza)        Tarih: {{tarih}}
```
<!-- AVUKAT NOTU: Planın borç ikrarı / zamanaşımını kesme etkisi ve tazminattan feragat yetkisinin yöneticide olup olmadığı S-B06. -->
