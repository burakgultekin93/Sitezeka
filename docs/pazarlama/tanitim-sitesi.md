# Doku Yönetim — dokuyonetim.com tanıtım sitesi: kurgu ve tüm metin (WEB-1)
Tarih: 2026-12-07 · Hazırlayan: pazarlama · Durum: ÖNERİ, yayınlanmadı (Burak onayı şart).
Önceki taslak (SiteZeka ad seçenekleri) yerine geçer; ad kararı verildi: **Doku Yönetim**.

Kurallar (metne uygulandı): rakip adı yok (ONAY-31) · ölçülmemiş süre/oran iddiası yok, "hedefler" dili (ONAY-32) · "%100 uyum/garanti" yok · gerçek müşteri/referans/yorum yok · uydurma istatistik yok · hukuki çıktılar "taslak" diye anılır, "avukat onaylı" denmez.
Fiyatlar sayfada **veritabanından** gelir; bu dosyadaki rakamlar örnektir (kaynak: docs/pazarlama/fiyat-planlari.md, 2026-12-06). Tutarlar KDV hariçtir.

---

## 1. Sayfa kurgusu (tek sayfa, 10 bölüm)

| # | Bölüm | Amaç | Görsel / animasyon önerisi |
|---|---|---|---|
| 1 | Hero | 5 saniyede "ne bu, bana ne" | Logodaki katmanlı plaka ikonu: 3 katman (lacivert, turkuaz, açık turkuaz) ayrı ayrı süzülür, kaydırınca üst üste oturup tek plaka olur (aidat + gider + hukuk = tek düzen). Sağda `02-panel-masaustu.png` tarayıcı çerçevesinde |
| 2 | Sorun → çözüm | "Bu benim hayatım" tanıması | 4 kart; solda dağınık (Excel, WhatsApp, defter simgeleri), kaydırınca sağda tek kart. Görsel gerekmez |
| 3 | Özellikler | Kapsamı hızlı göstermek | 8 kart; üstüne gelince ilgili ekran görüntüsü açılır: `03-borclandir-masaustu.png`, `06-iletisim-masaustu.png`, `07-genel-kurul-masaustu.png`, `08-raporlar-masaustu.png` |
| 4 | Nasıl çalışır | Başlamanın kolay olduğunu göstermek | 3 adım yatay; adımlar kaydırınca sırayla yanar. Adım 3 için `docs/qa/marka/giris-masaustu.png` değil, Excel aktarım ekranı (yeni ekran görüntüsü gerekir) |
| 5 | Sakin portalı (vay be bölümü) | Yöneticinin en çok istediği: telefon trafiğini azaltma | Telefon çerçevesinde `docs/qa/marka/sakin-mobil.png`; yanında masaüstü `sakin-masaustu.png`. Mobil görünüm: `m-panel-390.png` |
| 6 | Güven | Veri ve hukuk kaygısını gidermek | 5 madde ikonlu; arkada hafif katman deseni |
| 7 | Fiyat | Tek paket, şeffaf, hesaplanabilir | Aylık/yıllık düğmesi, daire sayısı kaydırıcısı, canlı tutar |
| 8 | SSS | Son itirazları kapatmak | Akordeon, 10 soru |
| 9 | Son çağrı | Kayıt | Koyu lacivert zemin, katmanlar birleşmiş ikon, tek düğme |
| 10 | Altbilgi | Hukuki bağlantılar, iletişim | Sade, 3 sütun |

Ek görsel notları: `docs/qa/pilot-temizlik` görüntüleri pilot sırasında alındı; yayın öncesi **sahte verili** yeni çekim gerekir (gerçek site/kişi verisi görünmemeli, QA doğrulasın). `04-bilgi-bankasi-masaustu.png` ve `05-bilgi-madde-masaustu.png` "hukuk derinliği" kartında ve Güven bölümünde kullanılır. `docs/qa/marka/menu-mobil.png` mobil menü vurgusu için. Animasyonlar `prefers-reduced-motion` ayarına saygı göstermeli.

---

## 2. Hero

**Başlık alternatifleri**
1. **Ay sonu, artık bir dert değil.**
2. **Site yönetimini tek düzende toplayın.** (logodaki katman fikri)
3. **Aidat, gider, hukuk. Hepsi tek yerde, hepsi kayıtlı.**

**Öneri: 1.** Kısa, yöneticinin en büyük acısına değiyor ve süre vaadi içermiyor. (2. numara yedek; katman animasyonuyla en uyumlu olanı odur.)

**Alt başlık:** Doku Yönetim; aidat takibini, banka eşleştirmeyi, gideri, muhasebeyi ve sakin iletişimini tek ekranda toplar. Yapay zekâ taslağı hazırlar, siz onaylarsınız. Ay sonu işinizi dakikalara yaklaştırmayı hedefler.

**Düğmeler:** birincil **30 gün ücretsiz başla** · ikincil **Nasıl çalışır?** (3. bölüme kaydırır)
**Düğme altı not:** Kart bilgisi gerekmez. İstediğiniz zaman bırakın, verinizi dışa aktarın.

---

## 3. Sorun → çözüm

**Başlık:** Tanıdık geliyor mu?

| Acı | Çözüm |
|---|---|
| **Aidat takibi.** Kim ödedi, kim geciktirdi, kimin ne kadar borcu var? Ay sonu hep aynı hesap. | Her daire için borç kalem kalem tutulur. Gecikme tazminatı hesaplanır, tahsilat borca otomatik düşer. Bakiye tek yerden okunur. |
| **Excel karmaşası.** Bir dosya sizde, bir dosya muhasebecide, üçüncüsü kimde belli değil. | Tek kayıt, tek doğru. Banka ekstresini yükleyin, hareketler dairelerle eşleşsin; siz onaylayın. İsterseniz mevcut Excel'inizi içe aktarın. |
| **Sakin şikâyeti.** "Borcum ne kadar?" "Ödedim, görünmüyor." Telefon susmuyor. | Sakin kendi ekstresini görür, ödeme bildirimini kendisi gönderir, duyuruları ve belgeleri portaldan alır. Siz bildirimi onaylarsınız. |
| **Hukuki belirsizlik.** Genel kurul çağrısı kaç gün önce? İhtar nasıl yazılır? Hata yapmaktan korkuyorsunuz. | Süre ve nisap kontrolleri yerleşik. İhtar ve tutanak taslakları hazır. Her metin taslaktır; son kararı ve hukuki görüşü siz ve avukatınız verirsiniz. |

---

## 4. Özellikler (8 kart)

| # | Başlık | Cümle | İkon önerisi |
|---|---|---|---|
| 1 | Aidat ve tahsilat | Sabit, arsa payı veya m² esasıyla borçlandırın; makbuz ve ekstre otomatik çıksın. | cüzdan / makbuz |
| 2 | Banka eşleştirme | Ekstreyi yükleyin; yapay zekâ her hareketi bir daireyle eşleştirir, nedenini gösterir, siz toplu onaylarsınız. | bağlantı / çift ok |
| 3 | Gider ve fatura | Faturanın fotoğrafını yükleyin, bilgiler okunsun; gideri dairelere dağıtın. | belge + tarama |
| 4 | Muhasebe ve 13 rapor | Çift taraflı kayıt, mizan, defterler ve hazır raporlar; Excel'e tek tıkla. | grafik / defter |
| 5 | Gecikme tazminatı | Ayarladığınız kurala göre kalem ve gün bazında hesaplanır; nasıl hesaplandığı açıkça görünür. | takvim + yüzde |
| 6 | Sakin portalı | Ekstre, ödeme bildirimi, belgeler ve duyurular sakinin cebinde. | telefon |
| 7 | Genel kurul ve hukuk | Çağrı süresi, nisap, oy ve tutanak; ihtar ve icra takibi için taslaklar. | terazi |
| 8 | Yapay zekâ asistan | "Bu ay kimler borçlu?" diye sorun. Ay sonu paketini hazırlasın; siz kontrol edip onaylayın. | kıvılcım |

Alt not (kartların altında): Yapay zekâ çıktıları öneridir; para işlemleri yalnız sizin onayınızla yapılır.

---

## 5. Nasıl çalışır (3 adım)

**Başlık:** Üç adımda başlayın.

1. **Kayıt olun.** E-posta ve şifre yeter. Kart bilgisi istemiyoruz.
2. **Sitenizi 2 dakikada kurun.** Site adı, blok sayısı, aidat kuralı. Sihirbaz adım adım yönlendirir.
3. **Dairelerinizi ekleyin.** Tek tek girin ya da Excel'den aktarın. Aktarım ücretsizdir.

Bitiş satırı: Hazır olduğunuzda ilk borçlandırmayı yapın. 30 gün boyunca her şeyi deneyin.

(Not: "2 dakika" yalnız site kurulum sihirbazı için; QA süreyi ölçüp doğrulamadan yayına çıkmaz. Ölçülemezse "Sitenizi hızla kurun" yazılır.)

---

## 6. Güven

**Başlık:** Verileriniz için sağlam zemin.

- **Veriler Türkiye'de.** İstanbul'daki veri merkezinde tutulur. (Veri merkezi ISO 27001 belgelidir; yayın öncesi sağlayıcı belgesi teyit edilip metne yazılır.)
- **Günlük şifreli yedek.** Her gün yedeklenir, yedekler şifrelenir.
- **KVKK araçları.** Aydınlatma metni, açık rıza ve başvuru takibi için hazır araçlar. Yapay zekâya isim gönderilmez; daire kodu gibi maskeli veri kullanılır.
- **Rol ve yetki.** Kim neyi görsün, kim neyi onaylasın siz belirlersiniz. Yönetici, muhasebeci, kurul üyesi, görüntüleyici.
- **Her değişiklik kayıtlı.** Kayıt silinmez; düzeltme ters kayıtla yapılır. Kim, ne zaman, ne yaptı görünür. Onaylı döneme dokunmak için düzeltme talebi akışı vardır.

Alt not: Hukuki metin ve çıktılarımız taslak niteliğindedir; sitenizin özel durumu için avukatınıza danışın. Kurucu ekibimizde avukat bakışı vardır.

---

## 7. Fiyat

**Başlık:** Tek paket. Her şey içinde.
**Alt başlık:** Daire başı ödersiniz. Sakinlerden ücret alınmaz. Gizli kalem yok.

**Aylık / Yıllık düğmesi:** `Aylık` · `Yıllık (2 ay bedava)`

**Profesyonel kartı**
- Aylık plan: **18 ₺** / daire / ay · Yıllık plan: **15 ₺** / daire / ay (yıllık peşin ödenir; 2 ay bedava) *(örnek, fiyat veritabanından)*
- Aylık taban: 600 ₺ (yıllık planda taban 6.000 ₺/yıl) *(örnek)*
- Tahsilat, aidat ve borçlandırma (sabit, arsa payı, m²)
- Banka eşleştirme (yapay zekâ önerili)
- Gider, fatura okuma, muhasebe ve 13 rapor
- Gecikme tazminatı hesabı
- Sakin portalı ve ödeme bildirimi onayı
- Genel kurul, hukuk/icra takibi ve ihtar taslakları, KVKK araçları
- Yapay zekâ asistan ve ay sonu paketi (adil kullanım)
- Rol/yetki ve düzeltme talebi akışı
- Excel içe/dışa aktarım, ücretsiz veri taşıma
- E-posta destek
- Düğme: **30 gün ücretsiz başla**

**Kademe notu:** 51-200 daire arası dairelerde %15, 201 ve üzeri dairelerde %25 indirim uygulanır. İndirim, o kademeye düşen dairelere uygulanır.

**Hesaplayıcı metni** (kaydırıcı: 10-500 daire)
- Etiket: **Kaç daireniz var?** `[ 100 ]` daire
- Sonuç: **100 daire için aylık ~1.665 ₺** (KDV hariç)
- Yıllık seçiliyken: **100 daire için aylık ~1.388 ₺ (yıllık ödeme)**
- Altında: Daire başı yaklaşık 16,65 ₺/ay. Tutar kademe indirimini içerir.
- Taban altına düşerse: "Bu daire sayısı için taban ücret uygulanır: 600 ₺/ay."
- Örnek doğrulama (aylık, bu dosyadaki oranlarla): 30 daire = taban 600 ₺ (30×18=540 tabana tamamlanır) · 100 daire = 50×18 + 50×15,30 = 1.665 ₺ · 250 daire = 50×18 + 150×15,30 + 50×13,50 = 3.870 ₺.

**Firma kutusu:** **Yönetim firmasısınız, birden fazla siteyi mi yönetiyorsunuz?** Size özel koşullarla destek veriyoruz. **Bizimle görüşün.** (düğme: "Görüşme talep et")

**Notlar (kartın altında, küçük yazı):**
- Tüm fiyatlar **KDV hariçtir.**
- 30 gün ücretsiz deneme; kart bilgisi gerekmez. Deneme bitince otomatik ücret çekilmez.

---

## 8. Sık sorulan sorular (10)

1. **Deneme bitince ne olur?** Verileriniz silinmez. Hesabınız salt-okunur olur; her şeyi görür, Excel'e dışa aktarabilirsiniz. Devam etmek isterseniz plan seçip kaldığınız yerden sürdürürsünüz.
2. **Kart bilgisi gerekir mi?** Deneme için hayır. Ücretli plana geçerken ödeme bilgisi istenir.
3. **Verilerim nerede tutuluyor?** Türkiye'de, İstanbul'daki veri merkezinde. Her gün şifreli yedek alınır.
4. **Mevcut Excel dosyamı aktarabilir miyim?** Evet. Daire, malik ve borç bilgilerini Excel'den içe aktarırsınız; şablon hazırdır. Veri taşıma ücretsizdir. Başka bir yazılımdan geçiyorsanız dışa aktardığınız dosya çoğunlukla işinizi görür; takıldığınızda yardım ederiz.
5. **Sakinler ücret öder mi?** Hayır. Sakin portalı sakinler için ücretsizdir; ücret yalnız siteniz (daire sayısı) üzerinden hesaplanır.
6. **İptal edebilir miyim?** Evet, istediğiniz zaman. Aylık planda sonraki ay ücret alınmaz. Yıllık planın iade koşulları kullanım koşullarında yazılacaktır. Verinizi dışa aktarabilirsiniz.
7. **Destek nasıl alırım?** E-posta ile yazın; en kısa sürede dönüş yaparız. Destek saatleri ve kanalları ayrıca yazılacaktır. *(Burak'tan teyit)*
8. **Birden fazla sitem var, kullanabilir miyim?** Evet, her site ayrı kurulur. Yönetim firmaları için çok siteli koşulları görüşme ile belirleriz.
9. **Yapay zekâ benim yerime para işlemi yapar mı?** Hayır. Eşleştirme ve taslakları önerir; tahsilat, mahsup ve gönderim yalnız sizin onayınızla olur.
10. **Hukuki metinler bağlayıcı mı?** İhtar, tutanak ve bilgi metinleri taslaktır. Sitenizin durumuna göre uyarlamanız ve gerekirse avukatınıza danışmanız gerekir.

---

## 9. Son çağrı ve altbilgi

**Başlık:** Bu ay sonu farklı olsun.
**Metin:** 30 gün ücretsiz deneyin. Kart gerekmez, taahhüt yok. Verinizi istediğiniz an dışa aktarın.
**Düğme:** 30 gün ücretsiz başla

**Altbilgi**
- Ürün: Özellikler · Nasıl çalışır · Fiyat · SSS
- Hukuki: [Kullanım koşulları](#yer-tutucu-kullanim-kosullari) · [KVKK aydınlatma metni](#yer-tutucu-kvkk) · [Çerez politikası](#yer-tutucu-cerez) *(sayfalar hukuk ajanından gelecek; yer tutucu)*
- İletişim: [e-posta: BURAK'TAN] · [telefon: BURAK'TAN] · Yönetim firmaları için görüşme formu
- Telif satırı: © 2026 Doku Yönetim *(tüzel kişi/unvan ve vergi bilgisi Burak'tan)*

---

## 10. SEO

- **Title (≤60 karakter):** Doku Yönetim | Site ve Apartman Yönetim Yazılımı
- **Meta description (≤155):** Aidat, banka eşleştirme, gider, muhasebe ve sakin portalı tek yerde. Yapay zekâ destekli site yönetim yazılımı. 30 gün ücretsiz, kart gerekmez.
- **OG başlık:** Doku Yönetim: Ay sonu artık bir dert değil
- **OG açıklama:** Site ve apartman yöneticileri için aidat, gider, hukuk ve sakin iletişimi tek ekranda. Veriler Türkiye'de. 30 gün ücretsiz deneyin.
- **OG görsel:** lacivert zemin, katmanlı plaka ikonu, 1200×630 (tasarımcıdan)
- **Anahtar kelimeler:** site yönetim yazılımı · apartman yönetim programı · aidat takip programı · site yönetimi muhasebe programı · apartman aidat takibi
- Not: Başka firma adları anahtar kelime olarak kullanılmaz (ONAY-31).

---

## Açık sorular (Burak)
1. Destek e-postası, telefon/WhatsApp ve destek saatleri.
2. Tüzel kişi/unvan ve vergi bilgisi (altbilgi, KVKK, koşullar için).
3. "ISO 27001 veri merkezi" ifadesi için sağlayıcı belgesi teyidi.
4. Profesyonel paketteki SMS kotası ve adil kullanım sınırı sayfada yazılsın mı? (Bu metinde yazılmadı.)
5. Yıllık planın iade/iptal koşulu ve deneme sonrası ödeme akışı (kullanım koşulları için hukuk).
6. Yayın için sahte verili yeni ekran görüntüleri çekimi (frontend/QA).
