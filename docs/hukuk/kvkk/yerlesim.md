TASLAK — AVUKAT ONAYI BEKLİYOR

# KVKK Metinleri — Liste ve Üründeki Yerleşim

Tarih: 2026-12-04. Hazırlayan: hukuk ajanı. Kesin hukuki görüş değildir; atıflar (6698 m.5, m.10, m.11, m.13; Aydınlatma ve Başvuru Tebliğleri) DOĞRULANMADI (bkz. `README.md`). Rol ayrımı: site yönetimi = veri sorumlusu, SiteZeka = veri işleyen; yalnız yönetici hesabı/faturalama/analitik için SiteZeka ayrıca veri sorumlusu (S-K02).
Mevcut ekranlar: `/giris` (giriş), `/sakin` ve `/sakin/[daire]` (sakin portalı), yönetici paneli `/ayarlar/...`. **Ayarlar > KVKK sayfası henüz yok** (öneri rota: `/ayarlar/kvkk`).

## 1. Metin listesi

| No | Metin | Dosya | Kim görür | Durum |
|---|---|---|---|---|
| KV-1 | Sakin/malik/kiracı aydınlatma metni (site yönetimi adına) | `aydinlatma-metni.md` | Sakin, yönetici | Var, TASLAK |
| KV-2 | SiteZeka kullanıcı (yönetici) aydınlatma metni | bu dosya §3 | Yönetici | **Bu dosyada tamamlandı**, TASLAK |
| KV-3 | Açık rıza R-1 Komşu rehberi | `acik-riza.md` §3 | Sakin | Var, TASLAK |
| KV-4 | Açık rıza R-2 Ticari ileti | `acik-riza.md` §3 | Sakin (yalnız kullanılırsa; demoda kapalı) | Var, TASLAK |
| KV-5 | Açık rıza R-3 Özel nitelikli veri | `acik-riza.md` §3 | Sakin (ürün tutmuyor; kapalı) | Var, TASLAK |
| KV-6 | İlgili kişi başvuru bilgilendirmesi ve formu metni | bu dosya §4 | Sakin | **Bu dosyada tamamlandı**, TASLAK |
| KV-7 | Başvuru yanıt şablonları Y-1…Y-6 | `basvuru-yanit.md` | Yönetici (Başvurular ekranı) | Var, TASLAK |
| KV-8 | Saklama ve imha tablosu / politikası özeti | `saklama-imha.md` | Yönetici; özet sakine | Var, TASLAK |
| KV-9 | Veri işleme sözleşmesi (yönetim ↔ SiteZeka) | `veri-isleyen-sozlesmesi.md` | Yönetici (kabul/indirme) | Var, TASLAK |
| KV-10 | Borç hatırlatma/ihtar metinlerindeki tek satır aydınlatma atfı | `../borclu-takip/README.md` §5, `{{aydinlatma_baglanti}}` | Alıcı | Var (atıf), TASLAK |

Not: Aydınlatma, açık rızadan **ayrı** gösterilir; "okudum" kaydı rıza değildir (README, `acik-riza.md` §4). Rıza kutuları önceden işaretsizdir.

## 2. Yerleşim tablosu

| Ekran | KV | Nasıl gösterilir | Kayıt |
|---|---|---|---|
| **Giriş (`/giris`)** | KV-1 bağlantısı, KV-2 bağlantısı | Giriş düğmesinin altında tek satır: "Giriş yaparak kişisel verilerinizin [aydınlatma metni]ne göre işlendiğini okuduğunuzu bildirirsiniz." Onay kutusu **yok** (rıza değil). Yönetici girişinde bağlantı KV-2, sakin girişinde KV-1. Demoda ek şerit: "Demo: sahte veri." | Yok (yalnız bağlantı) |
| **Sakin portalı, ilk giriş (`/sakin`)** | KV-1 | Tam ekran/modal: metin özeti + "Metnin tamamını oku" + **"Okudum"** düğmesi. Kapatılana kadar portal içeriği gösterilmez. Sürüm değişince yeniden gösterilir. | `AydinlatmaOkundu`: kimlik, metin sürümü, tarih-saat |
| **Sakin portalı, Profil/Gizlilik** | KV-1, KV-3, KV-6, KV-8 özeti | "Gizlilik ve verilerim" bölümü: aydınlatma metni, rıza kutuları (R-1 yalnız; R-2/R-3 demoda hiç gösterilmez), geri alma, "KVKK başvurusu yap" bağlantısı, saklama süresi özeti | `RizaKaydi` (rıza ve geri alma ayrı kayıt, silinmez) |
| **Sakin portalı, alt bilgi (her sayfa)** | KV-1, KV-6 | "Aydınlatma metni · KVKK başvurusu" iki bağlantı | — |
| **Ayarlar > KVKK (`/ayarlar/kvkk`, yönetici; yeni sayfa)** | KV-1 (düzenlenebilir alanlar), KV-2, KV-7, KV-8, KV-9 | Sekmeler: (1) **Aydınlatma metni**: yer tutucular (`site_adi`, `veri_sorumlusu_temsilci`, `site_adres`, `surum`, `yururluk_tarihi`) formu + önizleme + "Sakinlere yayınla" (sürüm artırır); (2) **Rıza ve ticari ileti**: R-1…R-3 durumu, rıza istatistiği (kişi bazlı değil, adet); (3) **Başvurular**: gelen başvurular, 30 günlük sayaç, Y-1…Y-6 şablonları, yönetici onayı; (4) **Saklama ve imha**: S-1…S-14 süreleri (`SiteAyar`), imha öneri listesi; (5) **Veri işleme sözleşmesi**: önizleme/indirme, kabul tarihi; (6) **Erişim kayıtları**: TCKN görüntüleme `DenetimIzi` listesi. Sayfa üstü: TASLAK şeridi. | `DenetimIzi`, `KvkkBasvuru`, `SiteAyar` |
| **Ayarlar > Hesap (yönetici)** | KV-2 | Profil altında "SiteZeka aydınlatma metni" bağlantısı | — |
| **Borçlu takip / İhtar önizleme** | KV-10 | Metin sonuna `{{aydinlatma_baglanti}}` tek satır; SMS'te yalnız kısa bağlantı | Gönderim kaydı |
| **Genel kurul belgeleri** | — | Aydınlatma ayrı; hazirun/çağrı yalnız ad, daire, pay (K-20; TCKN/telefon yok) | — |
| **Yapay zekâ özellikleri** | KV-1 §5 | AI kullanımı bölümü aydınlatmada; her AI ekranında "Kişisel veri maskelenerek işlenir (ONAY-05 A)" notu; rıza kutusu **yok** (tek başına çözüm değil, S-K05) | — |

## 3. KV-2 — SiteZeka Kullanıcı (Yönetici) Aydınlatma Metni (TASLAK, kısa)

<!-- AVUKAT NOTU: S-K02. SiteZeka burada kendi adına veri sorumlusudur (hesap, faturalama, güvenlik, ürün iyileştirme). Unvan, adres, VERBİS durumu (S-K04) ve iletişim doldurulacak. Madde atıfları DOĞRULANMADI. -->

**{{sitezeka_unvan}} — Kullanıcı Aydınlatma Metni** · Sürüm {{surum}}

1. **Veri sorumlusu:** {{sitezeka_unvan}} ({{sitezeka_adres}}, {{sitezeka_iletisim}}). Bu metin yalnız yönetici/kullanıcı hesabınıza ilişkin verileri kapsar. Sitenizin sakinlerine ait veriler bakımından {{sitezeka_unvan}} veri işleyendir; veri sorumlusu site yönetimidir (ayrı aydınlatma metni).
2. **İşlenen veriler:** ad soyad, e-posta, telefon, rol/yetki, oturum ve işlem kayıtları (IP, tarih), abonelik ve fatura bilgisi, destek yazışmaları.
3. **Amaçlar ve hukuki sebepler (KVKK m.5; DOĞRULANMADI):** hesabın açılması ve hizmetin sunulması (sözleşmenin kurulması/ifası); faturalama ve muhasebe (kanuni yükümlülük); bilgi güvenliği ve denetim izi (meşru menfaat/hukuki yükümlülük); ürün iyileştirme için toplu, kişiye indirgenmeyen kullanım istatistiği (meşru menfaat; avukat teyidi).
4. **Aktarım:** barındırma, e-posta/SMS aracı, ödeme ve yedekleme hizmet sağlayıcıları; yurt dışı aktarım varsa KVKK m.9 güvenceleriyle (DOĞRULANMADI). Ticari ileti yalnız ayrı onayla.
5. **Saklama:** sözleşme süresi + yasal saklama süreleri; sonra silme/anonimleştirme.
6. **Haklarınız (m.11) ve başvuru:** {{sitezeka_basvuru_eposta}} üzerinden yazılı başvuru; en geç 30 gün içinde yanıt (m.13; DOĞRULANMADI).

## 4. KV-6 — İlgili Kişi Başvuru Bilgilendirmesi ve Form Metni (TASLAK)

<!-- AVUKAT NOTU: Başvuru Tebliği (RG 10.03.2018) başvuru yöntemleri DOĞRULANMADI. Portal formunun yöntem olarak yeterliliği ve kimlik doğrulama düzeyi avukat teyidi ister (S-K10 eksik başvuruda süre). -->

**KVKK Başvurusu — {{site_adi}} Yönetimi**

Kişisel verilerinizle ilgili aşağıdaki talepleri iletebilirsiniz: verilerimin işlenip işlenmediğini öğrenme; işlenmişse bilgi talep etme; amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme; aktarıldığı kişileri öğrenme; eksik/yanlış işlenmişse düzeltilmesini isteme; silinmesini veya yok edilmesini isteme; itiraz ve zararın giderilmesini talep etme.

**Nasıl başvurulur:** Bu form, {{basvuru_eposta}} (kayıtlı e-posta), KEP adresi {{kep_adresi}} veya yazılı olarak {{site_adres}} adresine ıslak imzalı dilekçe ile. Talebiniz **en geç 30 gün içinde** sonuçlandırılır ve kural olarak ücretsizdir (m.13; DOĞRULANMADI).

**Form alanları:** ad soyad; bağımsız bölüm (blok/daire); iletişim bilgisi (yanıt için); talep türü (liste); açıklama. **TCKN istenmez**; kimliğinizi portal girişiniz doğrular, yetmezse ek doğrulama istenebilir.

**Not:** Başka kişilerin kişisel verileri (ör. borçlu komşuların listesi) bu yolla verilemez (Y-6). Borç kaydına itirazınız için Y-5 yanıtı uygulanır.

**Onay cümlesi (rıza değildir):** "Başvurumun değerlendirilmesi için yukarıdaki bilgilerimin yönetim tarafından işleneceğini bildirimle okudum."

## 5. Yerleşimin gerektirdiği yeni iş kalemleri (Müdür görev açar; kod bu görevde yok)
1. `/ayarlar/kvkk` sayfası ve menü girişi (altı sekme, §2).
2. Sakin portalı ilk giriş "Okudum" kapısı + `AydinlatmaOkundu` tablosu (siteId, kişi, sürüm, tarih).
3. `RizaKaydi` tablosu (R-1…R-3, sürüm, tarih, geri alma; silinmez).
4. `KvkkBasvuru` tablosu (tarih, tür, durum, 30 gün sayacı, yanıt şablonu) + sakin portalı başvuru formu.
5. Giriş sayfasına aydınlatma bağlantı satırı; tüm KVKK sayfalarında TASLAK şeridi.
6. Demoda tüm kayıtlar sahte veriyle; gerçek e-posta/KEP gönderimi yok (ONAY kuralı).

## 6. Açık sorular
- **Q-1:** Sakin portalında KV-1 "Okudum" kapısı mı, yoksa yalnız alt bilgi bağlantısı mı yeterli? (Aydınlatma yükümlülüğünün ispatı için kapı önerildi.)
- **Q-2:** KV-2 için SiteZeka unvanı, VERBİS durumu ve başvuru kanalı; ayrıca yönetici ile SiteZeka arasındaki sözleşmede KV-9 kabulünün zorunlu olup olmadığı.
- **Q-3:** Başvuru için portal formu tek başına yeterli yöntem mi (S-K10, Tebliğ yöntemleri DOĞRULANMADI)?
- **Q-4:** Giriş sayfasındaki "giriş yaparak okuduğunuzu bildirirsiniz" cümlesi yeterli mi, yoksa onay kutusuna gerek var mı (rıza ile karışmaması için önerilmedi)?
