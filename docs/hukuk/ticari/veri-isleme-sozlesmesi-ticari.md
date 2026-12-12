TASLAK — AVUKAT ONAYI BEKLİYOR

# Veri İşleme Sözleşmesi (Ticari Sürüm)

**Veri sorumlusu:** Müşteri (site yönetimi, kat malikleri kurulu adına) — [MÜŞTERİ ADI/SİTE] · **Veri işleyen:** [UNVAN], [ADRES], VKN [VKN], MERSİS [MERSİS] (Doku Yönetim).
Bu sözleşme, Kullanım Koşulları kabulüyle elektronik ortamda kurulan abonelik sözleşmesinin ayrılmaz ekidir. Madde atıfları 6698 sayılı KVKK'ya aittir, [kontrol edilmeli]. Mevcut pilot taslağı (`docs/hukuk/kvkk/veri-isleyen-sozlesmesi.md`) esas alınmıştır.

## 1. Roller
Sakin/malik/kiracı/kurul/personel/tedarikçi verilerinde **Müşteri veri sorumlusu, Doku Yönetim veri işleyendir.** Müşterinin hesap, fatura ve iletişim verilerinde Doku Yönetim kendi adına veri sorumlusudur (Platform Aydınlatma Metni). Aydınlatma yükümlülüğü ve işleme sebebinin varlığı (m.5/m.6) sakin verisi bakımından Müşteriye aittir; Doku Yönetim aydınlatma şablonu sağlar.

## 2. Kapsam (Ek-1)
- **Konu/amaç:** Site yönetim yazılımı hizmetinin sunulması (aidat, tahsilat, gider, muhasebe, genel kurul, iletişim, raporlama).
- **İlgili kişiler:** malik, kiracı, sakin, vekil, yönetici/kurul/denetçi, personel, tedarikçi yetkilisi.
- **Veri kategorileri:** kimlik (ad-soyad, maskeli TCKN [teyit]), iletişim, daire/arsa payı, finansal (borç, ödeme, banka hareketi — tam IBAN tutulmaz, maske), hukuki işlem (ihtar/icra kaydı, kurul kararı), kullanıcı ve işlem kayıtları. Özel nitelikli veri hedeflenmez; Müşteri serbest metin alanlarına özel nitelikli veri girmemeyi taahhüt eder.
- **Süre:** abonelik süresi + §10. **Yöntem:** otomatik, yazılım üzerinden.

## 3. Talimata bağlılık
Doku Yönetim kişisel verileri yalnız Müşterinin yazılı talimatı (sözleşme, yazılım ayarları ve kullanımı) doğrultusunda işler; kendi amacı (reklam, profilleme, satış, model eğitimi) için kullanmaz. Talimatı hukuka aykırı görürse Müşteriyi bilgilendirir.

## 4. Gizlilik
Verilere erişen personel ve yetkili kişiler gizlilik taahhüdü altındadır; bu yükümlülük sözleşme bittikten sonra da sürer. Erişim "bilmesi gereken" ilkesiyle sınırlıdır.

## 5. Güvenlik tedbirleri (Ek-2) (m.12)
Şifreli iletim (TLS) ve **şifreli yedekler** (günlük, ayrı konumda, geri yükleme provası); rol ve kişi bazlı yetkilendirme; hassas verinin maskelenmesi ve TCKN görüntüleme kaydı; **denetim izi** (kayıt silinmez, düzeltme izlenir); site bazlı veri ayrımı (çok kiracılı mimari, siteler arası erişim engeli); giriş hız sınırı ve kötüye kullanım önlemleri; güvenlik başlıkları; olay kayıtları; **Türkiye'de (İstanbul veri merkezi) barındırma**; personele erişim kayıtları. Tedbirler teknolojiye göre güncellenir; düşürülmez. Müşteri de kullanıcı yetkilerini, şifre güvenliğini ve hesap devrini yönetmekle yükümlüdür.

## 6. Alt işleyenler (Ek-3)
Müşteri, aşağıdaki alt işleyenlerin kullanımına **genel yazılı izin** verir:
| Alt işleyen | Faaliyet | Konum |
|---|---|---|
| Radore Veri Merkezi Hizmetleri [tam unvan] | Barındırma, sunucu | Türkiye (İstanbul) |
| [E-posta sağlayıcı — ileride] | Sistem e-postaları | [konum] |
| [SMS sağlayıcı — ileride] | Bilgilendirme SMS | [konum] |
| [Yapay zekâ sağlayıcı — ileride; mevcut taslak Claude API] | Yalnız maskeli/isimsiz veri ile asistan özellikleri | **Yurt dışı olabilir** |
| [Fatura entegratörü — ileride; yalnız Müşteri hesabı] | Faturalama | Türkiye |

**Değişiklik usulü:** Yeni veya değişen alt işleyen en az **[30] gün önce** e-posta/panel ile bildirilir; Müşteri makul gerekçeyle itiraz edebilir; çözülemezse Müşteri itirazlı özelliği kapatabilir veya sözleşmeyi feshedip §10 uyarınca veriyi alabilir. Alt işleyenlere bu sözleşmedeki yükümlülükler aktarılır; Doku Yönetim onların faaliyetlerinden sorumludur.
**Yurt dışı aktarım/yapay zekâ:** Yurt dışı bir alt işleyen devreye girmeden önce m.9 değerlendirmesi yapılır (yeterlilik kararı / uygun güvenceler / standart sözleşme ve gerekli bildirim — [2024 değişikliği sonrası kontrol edilmeli; kimin bildireceği avukatla netleşmeli]). Yapay zekâ özelliği Müşteri tarafından **ayarlardan kapatılabilir**; kapalıyken bu alt işleyene veri gönderilmez. Her durumda kişi adı gönderilmez.

## 7. Veri ihlali bildirimi
Doku Yönetim, ihlali öğrendiğinde Müşteriye **gecikmeksizin ve en geç 72 saat içinde** bildirir [kısa süre — örn. 24 saat — daha güvenli olabilir; avukat kararı]. Müşteri, Kurul'a ve ilgili kişilere bildirim yükümlülüğünü kendi kanuni süresine göre yerine getirir (m.12/5, Kurul kararına göre 72 saat [kontrol edilmeli]); Doku Yönetim bunun için gerekli bilgiyi sağlar (ne oldu, hangi veri, kaç kişi, alınan önlem, iletişim). Yanlış alarm ve sonuç raporu da paylaşılır.

## 8. İlgili kişi başvurularına destek
İlgili kişiden gelen başvuru, Doku Yönetim'e ulaşırsa 2 iş günü içinde Müşteriye yönlendirilir; doğrudan yanıtlanmaz. Yazılım, dışa aktarma, düzeltme ve silme için araç sağlar.

## 9. Denetim
Müşteri, yılda bir kez, makul önceden bildirimle, bu sözleşmeye uyumu doğrulamak için bilgi/belge (güvenlik özeti, alt işleyen listesi, test raporu) isteyebilir. Yerinde denetim, gizlilik ve çalışma düzenine uygun planlanır; masrafı talep edene aittir [Burak/avukat].

## 10. Sona erme: iade ve silme
Sözleşme/abonelik bitince hesap salt-okunur kalır; Müşteri tüm verisini Excel/PDF alabilir. Kullanım Koşulları §11'deki süreye uygun olarak (salt-okunur 90. gün uyarısı + [30] gün) veri silinir; yedeklerden en geç [35] gün içinde temizlenir; talep halinde **imha tutanağı** verilir. Müşterinin yasal saklama yükümlülükleri (ör. aidat/gider kayıtları) Müşteriye aittir ve dışa aktarım bu amaçladır. Yönetici değişiminde hesap yeni yöneticiye devredilebilir (kurul kararı kanıtıyla).

## 11. Sorumluluk
Doku Yönetim, talimat dışı işleme veya güvenlik tedbirlerini almamasından doğan zarardan, kanunen veri sorumlusuyla müştereken sorumlu olabilir (m.12/2 [kontrol edilmeli]); iç ilişkide rücu ve Kullanım Koşulları §8'deki sınırlar saklıdır. Bu sınırların kişisel veri ihlallerinde geçerliliği/kapsamı avukat tarafından özellikle değerlendirilmelidir.

## 12. Hukuk ve yetki
Türk hukuku; İstanbul mahkemeleri ve icra daireleri (tüketici saklı).
