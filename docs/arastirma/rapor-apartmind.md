# ApartMind (MindBase Yazılım ve Danışmanlık) — Ekran Analizi Raporu

Kaynak: Burak'ın 28.11.2026 tarihli kayıt + demo panel ekran görüntüleri (21 adet, `docs/arastirma/apartmind/`). Web araştırması yapılmadı; yalnızca görsellerde görünenler yazıldı. Görselde olmayan her çıkarım "(tahmin)" ile işaretlidir. Kişi adı, telefon, e-posta, adres, doğrulama kodu rapora alınmadı.

Genel not: Panel yeni açılmış, boş bir hesapla görüldü (0 bağımsız bölüm, 0 hareket). Bu yüzden dolu veri, liste ve toplu işlem ekranları görülemedi. Ürün ve kayıt akışı Türkçe; panel adresi `app.apartmind.com.tr`.

---

## Bölüm 1 — Ekran ekran döküm

### [11:27:04] — Kayıt Ol (üst kısım)
- Sayfa: `/Auth/Register`. Tek sayfalık kayıt formu (adım adım sihirbaz değil).
- Alanlar: Ad Soyad; Telefon numarası (ülke kodu seçici +90, 10 haneli, otomatik (5##) ### ## ## biçimi; kanal seçici "Whatsapp" açılır liste; "Kod gönder" düğmesi); Doğrulama kodu (örnek 123456); Ortak Yönetim Adı (örnek: "ApartMind Ortak Yönetimi, Karanfil Apartmanı"); Şifre belirle ("En az 6 karakter"); Şifre doğrula.
- Açıklama metni: "Kod WhatsApp veya SMS ile gönderilir."
- Alt bölüm "PAKET SEÇİMİ — Paket seçiminiz hazır", düğme "Ana sayfada paketleri incele". Kart: **ApartMind Kurumsal, 1-500 BB (bağımsız bölüm), "BB başına ₺10 / ay"**.
- UX: e-posta yok, telefon + WhatsApp/SMS OTP ile kimlik doğrulama; hesap açma sürtünmesi düşük. Şifre kuralı zayıf (en az 6 karakter).
- Fiyat: BB başına 10 TL/ay (görülen tek liste fiyatı).

### [11:27:40] — Kayıt Ol (paket kartı ve seçili paket)
- Kart metni: "Daha büyük ve kapsamlı ortak yönetimler için gelişmiş paket. 1 Ay Ücretsiz. Kredi kartı istenmez. Taahhüt yok."
- "SEÇİLİ PAKET: ApartMind Kurumsal" rozeti "1 ay ücretsiz". Alan: "Bağımsız bölüm sayısı" (örnek: 48), yardım: "1 ile 500 arasında bağımsız bölüm sayısı girin." Not: "Kayıt tamamlandığında aboneliğiniz 1 ay ücretsiz olarak hemen aktif edilir."
- Altta iki kart başlığı: "İlk Kurulum Hizmeti" ve "ApartMind Asistan Hizmeti".
- UX: Kayıtta tek paket görünüyor (alternatif paket seçimi bu ekranda yok). BB sayısı kayıtta girilen sayı, fiyat ve kapasiteyi belirliyor.
- Fiyat/limit: 1-500 BB; 1 ay ücretsiz; kredi kartı yok; taahhüt yok.

### [11:27:55] — Kayıt Ol (BB sayısı girilmiş, hizmet kartları, sözleşmeler)
- BB sayısı 70 girilmiş. Hesaplanan toplam fiyat bu ekranda gösterilmiyor (70 × 10 = 700 TL/ay olur, tahmin; ekranda yazmıyor).
- "İlk Kurulum Hizmeti": "Dilerseniz sitenizin ilk kurulumunu biz yapalım: yapı ve hesap tanımlamaları, devir girişleri, otomatik işlem tanımları, aidat grupları ve yönetim tanımı tarafımızca hazırlanır. Sonraki aylarda yalnızca gelir ve gider girişlerinizi yaparak sistemi rahatça kullanabilirsiniz." **Ücretli hizmet; yıllık paket alımında hediye.** Bağlantı: "İlk Kurulum Hizmeti hakkında bilgi alın".
- "ApartMind Asistan Hizmeti": "ilk kurulum, aylık borçlandırma, ödeme ve gider takibi, bütçe yönetimi ve sakinlerle iletişim işlemlerini biz takip edelim." **Ücretli.** Bağlantı: "ApartMind Asistan Hizmeti hakkında bilgi alın". (İnsan destekli, yönetici adına işi yapan hizmet.)
- "Sözleşme onayları": Kullanıcı Sözleşmesi (onay bekliyor), KVKK Metni, vb.; her biri tıklanıp okunarak onaylanıyor (kutucuk + "Onay bekliyor" rozeti).
- Fiyat: İlk kurulum ve asistan hizmeti ücretli, tutarlar görünmüyor; yıllık pakette kurulum hediye. Yani yıllık ödeme seçeneği var (tahmin: indirimli).

### [11:28:01] — Kullanıcı Sözleşmesi (modal)
- Başlık "APARTMIND KULLANICI SÖZLEŞMESİ", son güncelleme 01.02.2026. Madde 1 "Taraflar ve Sözleşmenin Konusu", madde 2 "Tanımlar".
- Taraf: MindBase Yazılım ve Danışmanlık. Kapsam: ApartMind yazılımı + OYA (Ortak Yönetim Asistanı) yapay zekâ destekli hizmetleri; platform: web, mobil, API, WhatsApp entegrasyonu, OYA Asistan.
- Düğmeler: "Kabul etmiyorum", "Kabul ediyorum". Uyarı: "Zorunlu sözleşmeler kabul edilmeden kayıt tamamlanamaz."
- Gözlem: Mobil uygulama ve API var/vaat ediliyor (tahmin: API dış kullanıma açık mı belli değil).

### [11:28:10] — KVKK Metni (modal)
- Veri sorumlusu: MindBase Yazılım ve Danışmanlık (Ankara merkezli; adres/e-posta görselde var, rapora yazılmadı).
- İşleme amaçları: Hizmetin sağlanması (hesap, yönetim işlemleri, OYA'nın yanıt üretmesi), İletişim (WhatsApp ve diğer kanallar), Güvenlik (log kayıtları, şüpheli işlem tespiti), Yasal yükümlülükler (fatura, ticari kayıt), Sistem geliştirme (performans ölçümü, hata ayıklama).
- Not: "OYA'nın yanıt kalitesini artırmaya yönelik kişiselleştirme işlemleri yalnızca Açık Rıza Metni kapsamında" yapılır.
- Gözlem: KVKK metni AI kullanımını açıkça ayırıyor (ayrı rıza). Hukuki olgunluk iyi.

### [11:28:17] — Aydınlatma Metni / Açık Rıza Metni (modal)
- Modal başlığı "Aydınlatma Metni", içerik başlığı "APARTMIND – AÇIK RIZA METNİ: OYA (Ortak Yönetim Asistanı) – Kişiselleştirilmiş Yanıt ve Geliştirme Amaçlı Veri İşleme". Son güncelleme 01.02.2026.
- Madde 1: Kişiselleştirilmiş yanıt oluşturma, yanıt kalitesini artırma, kullanıcı deneyimini geliştirme, sık kullanılan konuların analizi, hizmet iyileştirme/geliştirme için bazı kişisel verilerin işlenmesi; "isteğe bağlı onay". "Bu rıza ApartMind'ın temel işlevleri için zorunlu değildir; ancak OYA'nın gelişmiş kişiselleştirme özellikleri için gereklidir."
- Gözlem: Kullanıcı verisiyle AI iyileştirme (analiz/eğitim benzeri) için isteğe bağlı açık rıza alıyorlar. Kayıt ekranında sonuçta dört sözleşme de onaylanmış görünüyor (bkz. 11:29:56); yani kayıt sırasında bu rıza da kutucukla alınıyor.

### [11:28:21] — İletişim Onayı (modal)
- Ticari ileti onayı kapsamı: ApartMind paket ve fiyat duyuruları; yeni özellik ve güncelleme bilgilendirmeleri; OYA Asistan ile ilgili kampanya ve kredi bilgilendirmeleri; eğitim, webinar, rehber ve öneri içerikleri; iş birliği veya sponsorluk bildirimleri.
- Not: Site/daire yönetimine ilişkin zorunlu bildirimler (aidat, arıza, yönetim duyuruları) ticari ileti sayılmaz, bu onaydan bağımsız gönderilebilir.
- Madde 3 "İleti Gönderim Kanalları": WhatsApp Business API, SMS operatörleri, e-posta altyapıları; hizmet sağlayıcıların yurt içi veya yurt dışı altyapıları üzerinden.
- Gözlem: **"OYA kredi"** ifadesi: AI kullanımı kredi (bakiye) sistemiyle ölçülüyor. WhatsApp Business API birincil kanal.

### [11:28:56] — Kayıt Ol (form dolduruldu)
- Form: Ad Soyad, telefon (WhatsApp), doğrulama kodu girilmiş (alan odakta), Ortak Yönetim Adı (sahte ad girilmiş), şifre belirlenmiş, "Şifre doğrula" boş.
- Paket bölümü yine "ApartMind Kurumsal, 1-500 BB, BB başına ₺10 / ay".
- UX: Doğrulama kodu telefondan alınıp forma elle giriliyor (OTP). Sayfa aşağı doğru uzun, tek form.

### [11:29:56] — Kayıt tamamlandı (onay penceresi)
- Dört sözleşme kutusu işaretli, her biri "Onaylandı": Kullanıcı Sözleşmesi, KVKK Metni, Açık Rıza Beyanı, İletişim Onayı. Her satırda "Metni görmek ve onaylamak için tıklayın."
- Düğme "Kaydınız işleniyor...". Tarayıcı uyarısı: "Kayıt başarılı! Ücretsiz üyeliğiniz aktif edildi. Giriş ekranına yönlendiriliyorsunuz." Düğme "Tamam". Altta "Zaten hesabınız var mı? Giriş yapın".
- UX gözlemi: Onay penceresi tarayıcının yerel `alert` kutusu (cilasız, profesyonel his az). Toplam kayıt akışı: yaklaşık 2 dakika (11:27 → 11:29). Kredi kartı yok. Dört onay ayrı ayrı tıklanıyor (toplu kabul yok, tahmin).

### [11:30:25] — Ana Sayfa (MindBOT İş Listesi)
- Menü (sol, aynen): **Ana Sayfa, Bağımsız Bölümler, Kasa / Banka, Giderler (Sair Gelir), Yönetim, Cari Hesaplar, Ayarlar, Çıkış**.
- Sol alt kutu: "ORTAK YÖNETİM [site adı]", paket "ApartMind Kurumsal", "70/70 BB", tarih 28.12.2026 (deneme bitiş / yenileme tarihi, tahmin), rozet **"OYA ₺0,00"** (AI kredi bakiyesi). Altında kullanıcı kutusu, rol "SiteOwner".
- Üst çubuk: hamburger menü, **arama/komut çubuğu "MindBOT'a yapmak istediğinizi söyleyin yeter."** + "Gönder"; altında "Neler yapabilirim..." önerisi; robot ikonu; avatar; zil (1 bildirim); yardım (?).
- Ana içerik: **"MindBOT İş Listesi"**, "Şu anda açık işiniz bulunmuyor." Düğmeler "Yenile", "Ayarları Aç". Boş durum: "Şu anda bekleyen bir iş görünmüyor."
- Alt bilgi: "Copyright MindBase", KVKK, Sözleşme, destek iletişim bilgisi.
- UX: Dashboard yerine **komut çubuğu + AI iş listesi** merkezde. Ana sayfada KPI/grafik yok. İş listesi, AI'ın hazırladığı onay bekleyen işleri tutan bir gelen kutusu gibi görünüyor (tahmin; bu hesapta boş olduğu için içerik görülemedi).

### [11:30:30] — OYA'ya Sor (`/oyachat`)
- Başlık "OYA'ya Sor — Mevzuat, aidat, bütçe ve yönetim akışlarında OYA desteğini bu sayfadan kullanabilirsiniz." Sağ üst "OYA Seçenekleri".
- "OYA Sohbeti" paneli (avatar kadın görseli). Alan "Mesajınız", yer tutucu "Asistana sorularınızı yazın...". **Yanıt modu sekmeleri: Kısa / Yorumla / Rapor** (kısa cevap, yorumlu cevap, rapor biçimi). "Neler yapabilirim..." önerisi, "Gönder".
- UX: Mevzuat soruları destekleniyor (kapsam beyanı); hangi mevzuat kaynağına dayandığı bu ekranda görünmüyor. Sohbet ayrı bir sayfa; üst çubuktaki MindBOT ise komut çubuğu (iki ayrı AI yüzeyi: OYA = bilgi/sohbet, MindBOT = işlem yapan ajan, tahmin).

### [11:30:37] — OYA Ayarları (`/Oya/Options`)
- Kartlar: **"Yanıt Davranışı"**: "OYA'nın otomatik yanıt verdiği kurallar yakında buraya taşınacak. Şimdilik görsel talepleri reddediyor ve kaydediyoruz." Düğme "Ayarları Güncelle (yakında)".
- **"Kredi Kullanımı"**: "Kredi sınırları ve uyarı eşikleri yakında buradan yönetilebilecek." Düğme "Uyarı eşiği ekle (yakında)".
- **"OYA Sohbet Geçmişi"**: "Son 20 kayıt. Mesajlar site bazında listelenir ve kaynağı gösterilir." Sütunlar: Tarih, Rol, Kaynak, **Ücret (TL)**, Conversation. "Toplam: 0 ?? 0" (biçim hatası/yerelleştirme kusuru). "Kayıt bulunamadı."
- Gözlem: **AI kullanımı mesaj başına TL ücretle faturalanıyor** (Ücret (TL) sütunu + OYA kredi bakiyesi). Ayarların çoğu "yakında" (ürün henüz olgunlaşmamış). Görsel (fotoğraf/fatura) talepleri şu an reddediliyor, yani fatura görselinden okuma yok. Sohbet geçmişinde "Kaynak" sütunu var (kaynak gösterme niyeti).

### [11:30:47] — Yönetim Özeti (`/Management/Overview`) — üst
- Başlık "Yönetim Özeti", rozetler: site adı, "[site adı] Yönetimi", "Son yükleme: 28.11.2026 11:30"; düğme "Yenile".
- 8 KPI kartı: **Tahsilat Oranı** (%0,00; Tahakkuk / Tahsilat alt satırı; kırmızımsı vurgu), **Açık Aidat Borcu** (0,00 TL; "0 bağımsız bölümde açık bakiye"), **Vadesi Geçmiş Borç** (0,00 TL), **Dönem Giderleri** (Ödenen / Açık), **Sair Gelir** (aidat dışı gelir hareketleri), **Kasa + Banka** (1 aktif kasa/banka hesabı), **Net Nakit Akışı** ("Tahsilat + sair gelir - gider"), **Eksik Belge** ("Belge adı eksik gider kaydı").
- Altta "RAPORLAR" ve "KONTROL" başlıkları (sonraki görselde açılıyor).
- UX: Renk kodlu kartlar (yeşil/kırmızı); boş hesapta tahsilat oranı kırmızı (%0 = sorun gibi görünüyor, boş durum için yanıltıcı).

### [11:30:51] — Yönetim Özeti — Raporlar ve Kontrol
- RAPORLAR: **İşletme Defteri** ("Dönem gelir, gider, tahsilat ve kasa/banka hareketleri", rozet "Kayıt bekliyor", bağlantı "Aç"); **Gelir-Gider Raporu** ("Kategori, dönem, hesap ve blok bazında gelir-gider analizi", "Kayıt bekliyor", "Aç"); **Bütçe Raporları** ("Planlanan bütçe, gerçekleşen gider ve sapma takibi", rozet "Hazır değil", "Pasif").
- KONTROL (durum kartları): **Yönetim dönemi** (Aktif; "[site adı] Yönetimi • 28.11.2026 - devam ediyor • 0 aktif üye"); **Eksik belge** (Tamam; "Gider kayıtlarında eksik belge görünmüyor"); **Bekleyen gider** (Kapalı; "Ödenmemiş gider görünmüyor"); **Denetçi bağlantısı** (Eksik; "Aktif denetçi kaydı bulunmuyor"); **Borç takibi** (Temiz; "Açık aidat borcu bulunan bağımsız bölüm görünmüyor").
- Gözlem: Hukuki/denetim yapısı var: yönetim dönemi, yönetim üyeleri, **denetçi** kaydı, işletme defteri (KMK'ya uygun yapı). Kontrol listesi "durum rozeti" mantığıyla uyarı veriyor. Bütçe raporu henüz hazır değil.

### [11:30:53] — Yönetim Özeti — Finans ve Kapsam Özeti
- "DÖNEM — Finans ve Kapsam Özeti", "28.11.2026 itibarıyla". 8 sayaç: Bağımsız Bölüm 0; Kasa/Banka Hesabı 1; Açık Gider 0 kayıt; Eksik Belge 0; Yönetim Üyesi 0; Denetçi 0; Finans Hareketi 0; Tahsilat Oranı %0,00.
- Gözlem: Kurulum tamamlanma ölçüsü gibi de çalışıyor (yönetim üyesi/denetçi/BB sayısı), kurulum rehberi (onboarding checklist) ayrı değil.

### [11:31:37] — Yönetim Özeti — Raporlar/Kontrol (tekrar)
- 11:30:51 görseliyle içerik aynıdır (İşletme Defteri, Gelir-Gider Raporu, Bütçe Raporları, Yönetim dönemi, Eksik belge, Bekleyen gider, Denetçi bağlantısı, Borç takibi). Ek bilgi yok. Dönem geçişi/yenileme sonrası aynı sayfa tekrar çekilmiş.

### [11:31:42] — Giderler (Sair Gelir) (`/Finance/Expenses`)
- Başlık "Giderler (Sair Gelir)": "Gider ve sair gelir hareketlerini tarihe göre inceleyin." Sağ üst açılır menü **"Liste ve Raporlar"** (alt görünüm geçişi; seçenekler görülmedi).
- ÖZET Toplamlar (01.11.2026 - 30.11.2026): Başlangıç Bakiyesi; Toplam Gelir (Aidat); Toplam Sair Gelir (Kira Dahil); Toplam Gider; Net. "0 hareket listelendi."
- HAREKETLER: düğmeler **"Gider Ekle"**, **"Sair Gelir Ekle"**, filtre açılır "Tümü", "Yenile". Tarih Seçimi sekmeleri **Ay / Tarih**, önceki/sonraki ok, ay seçici (Kasım 2026), "Bu Ay"; arama "AÇIKLAMA" (en az 3 karakter).
- Tablo sütunları: **Tarih, Tür, Açıklama, Hesap, Tutar, Ödenen, Kalan, İşlemler**. "Kayıt yok."
- Gözlem: Gider "Ödenen/Kalan" ayrımı var (kısmi ödeme/vadeli gider takibi). Sair gelirde kira ayrımı ("Kira Dahil"). Banka ekstresi içe aktarma düğmesi bu ekranda görünmüyor.

### [11:31:46] — Kasa / Banka (`/Finance/CashBank`)
- Başlık "Kasa / Banka": "Kasa ve banka hesaplarını, giriş/çıkış hareketlerini inceleyin." Sağ üst açılır "Liste ve Raporlar".
- Sol "HESAPLAR": "Yeni Hesap" düğmesi, "1 hesap listelendi". Varsayılan hesap kartı: "Kasa — Kasa, IBAN yok, BAKİYE 0,00", düğme "Başlangıç Bakiyesi Ekle". Altta **"Hesaplar Arası Transfer"** ("Para çekme, para yatırma ve virman işlemleri").
- Sağ "HAREKETLER — Kasa (Kasa)": "0 hareket listelendi." Sekmeler "Ay / Tarih Aralığı", 01.11.2026 - 30.11.2026; "Önceki Ay", ay seçici, "Sonraki Ay", "Bu Ay"; arama "AÇIKLAMA" (en az 3 karakter). Sütunlar: **Tarih, Tür, Açıklama, Tutar**. "Hareket bulunamadı."
- Gözlem: Hesap kartında IBAN alanı var; banka entegrasyonu (otomatik hareket çekme) bu ekranda görünmüyor. Virman, para çekme/yatırma el ile.

### [11:31:50] — Kasa / Banka (tekrar)
- 11:31:46 ile aynı ekran; ek bilgi yok (yalnızca küçük önizleme farkı).

### [11:31:56] — Bağımsız Bölümler (`/Units/UnitSummary`)
- Tarayıcı uyarısı: **"Bağımsız bölüm başlangıç bilgilerini toplu bir şekilde girmek ister misiniz?"** (İptal / Tamam) — boş hesapta toplu giriş sihirbazı öneriliyor.
- Başlık "Bağımsız Bölümler", sağ üst "Liste ve Raporlar" açılır. Filtreler: "Ad ile filtrele", "Tümü" (açılır), "Güncel" (açılır).
- Sütunlar: **Bölüm, Bölüm Durumu, Rol, Adı Soyadı, Durum, Giriş Tarihi, Borç, Çıkış Tarihi, İşlemler**.
- Düğmeler: **"Bağımsız Bölüm Tanımla"** (mavi), **"Toplu Borç Tanımlama"** (kırmızı), **"Toplu Mesaj Gönderme"** (yeşil). "Yükleniyor..."
- Gözlem: Toplu borçlandırma ve toplu mesaj birinci sınıf eylem; giriş/çıkış tarihi ile malik/kiracı geçmişi ("Rol", "Güncel" filtre = geçmiş kayıtlar da var, tahmin) tutuluyor. Toplu başlangıç girişi Excel mi, tablo girişi mi belli değil.

### [11:33:31] — Ayarlar (`/Settings`) + MindBOT sohbeti
- Üstte MindBOT Sohbeti paneli: "Arama, borç, ödeme, gider gibi bütün uygulama işlevlerini bana iletebilirsiniz." Kullanıcı komutu: "[bir isim] ismini eklemek istiyorum". Bot cevabı "Yanıt hazırlanıyor..." / "Asistan yanıtı hazırlanıyor..." durumunda (cevap görsele girmemiş). Alan "Yeni komut veya arama yazın...", "Gönder", "Kapat".
- Ayarlar: "Ortak yönetim, iletişim kanalları, yönetim dönemi ve gecikme cezası ayarları." Açılır bölümler: **Sakin erişim bağlantısı**; **Ortak Yönetim Bilgileri** ("Site adı, adres ve konum bilgilerini yönetin"). Sayfanın devamı görülmedi (iletişim kanalları, yönetim dönemi, gecikme cezası başlıkları açıklamada geçiyor).
- Gözlem: Üst çubuktaki komut çubuğuna yazılan komut açılan sohbet paneline dönüşüyor (herhangi bir sayfada, sayfadan çıkmadan). Doğal dil ile "isim ekleme" (sakin/bölüm ekleme) deneniyor; sonuç görülmedi. Sakin portalı bir "erişim bağlantısı" ile veriliyor (ayrı sakin uygulaması mı, link mi belli değil).

---

## Bölüm 2 — Menü ağacı (görülen)

```
Ana Sayfa  (MindBOT İş Listesi; üstte MindBOT komut çubuğu)
  OYA'ya Sor (/oyachat)
    OYA Seçenekleri (/Oya/Options): Yanıt Davranışı, Kredi Kullanımı, OYA Sohbet Geçmişi
Bağımsız Bölümler (/Units/UnitSummary)  [Liste ve Raporlar açılır]
  Bağımsız Bölüm Tanımla | Toplu Borç Tanımlama | Toplu Mesaj Gönderme
Kasa / Banka (/Finance/CashBank)  [Liste ve Raporlar açılır]
  Yeni Hesap | Başlangıç Bakiyesi Ekle | Hesaplar Arası Transfer
Giderler (Sair Gelir) (/Finance/Expenses)  [Liste ve Raporlar açılır]
  Gider Ekle | Sair Gelir Ekle
Yönetim (/Management/Overview = Yönetim Özeti)
  Raporlar: İşletme Defteri, Gelir-Gider Raporu, Bütçe Raporları
  Kontrol: Yönetim dönemi, Eksik belge, Bekleyen gider, Denetçi bağlantısı, Borç takibi
Cari Hesaplar  (açılmadı)
Ayarlar (/Settings)  Sakin erişim bağlantısı; Ortak Yönetim Bilgileri; iletişim kanalları, yönetim dönemi, gecikme cezası (başlıklar açıklamada)
Çıkış
Üst çubuk: menü düğmesi, MindBOT komut çubuğu, robot, avatar, bildirim (zil), yardım (?)
Sol alt: site kartı (paket adı, BB kullanımı, tarih, OYA kredi bakiyesi), kullanıcı rolü "SiteOwner"
```
Menü yalnızca 8 öğe; alt menü yok (alt görünümler sayfa içi açılır "Liste ve Raporlar" ile). Aidat/borçlandırma, toplantı/karar, arıza/talep, duyuru, belge, anket gibi modüller **ana menüde görünmüyor**.

## Bölüm 3 — Özellik listesi (modül bazında; yalnızca görülenler)

- **Kayıt/Onboarding:** Telefon + WhatsApp/SMS OTP, şifre, 1 ay ücretsiz, kredi kartsız, BB sayısına göre paket, 4 ayrı onay (Kullanıcı Sözleşmesi, KVKK, Açık Rıza, İletişim Onayı), ücretli "İlk Kurulum Hizmeti", ücretli "ApartMind Asistan Hizmeti".
- **Bağımsız bölümler:** Tanımla, ad filtresi, durum filtresi, güncel/geçmiş, rol, giriş/çıkış tarihi, borç sütunu, toplu başlangıç girişi, toplu borç tanımlama, toplu mesaj.
- **Kasa/Banka:** Çoklu hesap (IBAN alanı), başlangıç bakiyesi, hesaplar arası transfer, para çekme/yatırma/virman, hareket listesi, tarih/ay filtresi, açıklama arama.
- **Gider/Sair gelir:** Gider ekle, sair gelir ekle (kira dahil), ödenen/kalan, hesap bazlı, tür filtresi, ay/tarih seçimi, özet toplamlar.
- **Yönetim:** KPI özeti (tahsilat oranı, açık borç, vadesi geçmiş borç, dönem gideri, sair gelir, kasa+banka, net nakit akışı, eksik belge), İşletme Defteri, Gelir-Gider Raporu (kategori, dönem, hesap, blok), Bütçe raporu (planlanan, gerçekleşen, sapma; henüz pasif), yönetim dönemi, denetçi kaydı, eksik belge kontrolü, bekleyen gider, borç takibi.
- **Ayarlar:** Sakin erişim bağlantısı, ortak yönetim bilgileri, iletişim kanalları, yönetim dönemi, gecikme cezası.
- **İletişim:** WhatsApp Business API, SMS, e-posta; toplu mesaj.
- **Platform:** Web, mobil, API (sözleşmede); rol: SiteOwner (çoklu rol var, tahmin).
- **Görülmeyen/olmayan (tahmin, panel boş ve menü kısa olduğu için kesin değil):** Sakin portalı/mobil uygulama içeriği, online tahsilat (sanal pos), arıza/talep, duyuru, toplantı/genel kurul, karar defteri, hukuk şablonları, banka ekstresi eşleştirme, e-fatura/e-defter.

## Bölüm 4 — AI özellikleri

| Özellik | Nerede | Ne yapıyor | İnsan onayı | Kullanışlılık |
|---|---|---|---|---|
| **MindBOT** (komut çubuğu + sohbet paneli) | Her sayfanın üst çubuğu, "Neler yapabilirim..." önerisi | "Arama, borç, ödeme, gider gibi bütün uygulama işlevlerini bana iletebilirsiniz." Doğal dil komutuyla işlem (örn. isim/sakin ekleme denemesi) | Belirsiz. "İş Listesi" yapısı (açık işler listesi) bir onay/bekleyen iş kuyruğu gibi (tahmin); bu hesapta boş | Konsept güçlü (her ekrandan komut). Gözlemlenen tek denemede yanıt "hazırlanıyor" durumunda kaldı; çıktı kalitesi doğrulanamadı |
| **MindBOT İş Listesi** | Ana Sayfa | AI'ın hazırladığı/bekleyen işleri tutan liste, "Yenile", "Ayarları Aç" | Büyük olasılıkla onay kuyruğu (tahmin) | İçerik görülmedi |
| **OYA (Ortak Yönetim Asistanı)** | `/oyachat`, OYA Seçenekleri | Mevzuat, aidat, bütçe, yönetim akışları üzerine soru-cevap; yanıt modları **Kısa / Yorumla / Rapor** | Bilgi amaçlı; işlem yapmıyor görünüyor (tahmin). Kaynak sütunu var (kaynak gösterme niyeti) | Yanıt görülmedi. Mevzuat desteği vaadi hukuki derinlik iddiası; gerçek doğruluğu bilinmiyor |
| **OYA Sohbet Geçmişi** | `/Oya/Options` | Tarih, rol, kaynak, ücret (TL), konuşma kaydı; son 20 kayıt, site bazlı | Denetlenebilirlik (kayıt) var | Faydalı ama "Toplam: 0 ?? 0" kusuru |
| **Yanıt Davranışı / Kredi Kullanımı ayarları** | `/Oya/Options` | Otomatik yanıt kuralları; kredi sınırı, uyarı eşiği | Hepsi "yakında" | Henüz çalışmıyor |
| **Görsel talepleri** | OYA | Şimdilik reddediliyor ve kaydediliyor | n/a | Fatura/fotoğraf okuma yok (şimdilik) |
| **ApartMind Asistan Hizmeti** | Kayıt ekranı | İnsan destekli ücretli hizmet (borçlandırma, ödeme/gider takibi, bütçe, sakin iletişimi) | İnsan yapıyor | AI değil; "AI + insan" hibrit yardım. Tutar görünmedi |

AI kullanımı **kredi (TL bakiye) ile ölçülüyor** (sol alt "OYA ₺0,00"; sohbet geçmişinde "Ücret (TL)"). Açık rıza ile kullanıcı verisi AI kalitesi/analizi için işlenebiliyor.

## Bölüm 5 — Fiyatlandırma (görülen her şey)

- **ApartMind Kurumsal: 1-500 BB, BB başına ₺10 / ay** (kayıt ekranı, 28.11.2026; KDV dahil/hariç belirtilmemiş).
- **1 ay ücretsiz, kredi kartı istenmez, taahhüt yok** (28.11.2026).
- Örnek hesap (bizim): 70 BB × 10 TL = 700 TL/ay (ekranda yazmıyor, hesaplama bize ait).
- Sol kutuda "70/70 BB" ve tarih "28.12.2026" (deneme süresi sonu, tahmin).
- **İlk Kurulum Hizmeti**: ücretli; yıllık paket alımında hediye (tutar görünmüyor).
- **ApartMind Asistan Hizmeti**: ücretli (tutar görünmüyor).
- **OYA kredisi**: kullanıma göre TL ücret; kredi sınırı ve uyarı eşiği "yakında".
- Yıllık paket seçeneği var (kurulum hediyesinden çıkarım); yıllık fiyat görünmedi.
- Başka paket adı bu kayıt akışında görülmedi; "Ana sayfada paketleri incele" düğmesi var (ana sayfadaki paketler görsellere girmedi, **bakılması gerek**).
- Kıyas: Yönetimcell çıpası yılda ~10.000 TL (projeden gelen bilgi) = ayda ~833 TL; ApartMind 70 BB için 700 TL/ay = 8.400 TL/yıl (hesabımız).

## Bölüm 6 — Güçlü yönler

- Şeffaf, açık liste fiyatı (BB başına 10 TL/ay) ve 1 ay ücretsiz, kartsız, taahhütsüz deneme.
- Çok hızlı kayıt (telefon + WhatsApp OTP, yaklaşık 2 dakika).
- AI ürünün merkezinde: her ekranda komut çubuğu (MindBOT), ayrı mevzuat asistanı (OYA), iş listesi kuyruğu.
- AI için ayrı KVKK/açık rıza metni, kullanım ücreti ve sohbet geçmişi şeffaflığı.
- WhatsApp Business API ile iletişim (Türkiye'de yönetici alışkanlığına uygun).
- Yönetim özeti: tahsilat oranı, net nakit akışı, eksik belge, denetçi, yönetim dönemi gibi KMK odaklı kontrol listesi.
- İnsan destekli kurulum ve asistan hizmeti (kurulum bariyerini düşürüyor), toplu işlem düğmeleri (toplu borç, toplu mesaj).
- Sade menü (8 öğe).

## Bölüm 7 — Zayıf yönler / boşluklar

- Ürün olgunluğu düşük belirtileri: OYA ayarları "yakında", bütçe raporu "hazır değil", "Toplam: 0 ?? 0" biçim hatası, tarayıcı `alert` pencereleri, MindBOT yanıtı "hazırlanıyor" durumunda.
- Tek fiyatlı BB başı model: küçük apartmanlar için (örn. 8 daireli, 80 TL/ay) zayıf ya da tabana göre belirsiz (tahmin); minimum/tavan ücret görünmüyor.
- Görsel (fatura, dekont, ekstre) AI okuması yok ("görsel talepleri reddediyor"); banka entegrasyonu/ekstre eşleştirme görülmedi (tahmin: yok veya menüde gizli).
- AI kullanımı için ek kredi maliyeti (OYA ₺): öngörülemez gider, yönetici için sürpriz (tahmin: itiraz kaynağı).
- AI çıktısına insan onayı/geri alma akışı görünmüyor; yönetici adına yanlış işlem riski (tahmin).
- Hukuki derinlik belirsiz: mevzuat vaadi var; KMK madde atıflı karar/genel kurul/ihtar/gecikme tazminatı şablonları ana menüde görünmüyor (tahmin).
- Görünmeyen modüller (ana menüde yok): arıza/talep, duyuru, toplantı/genel kurul, anket, belge arşivi, sakin portalı (yalnızca "erişim bağlantısı" var) (tahmin: bazıları Ayarlar veya Yönetim içinde olabilir).
- Aidat/borçlandırma yeri menüde belirgin değil (Bağımsız Bölümler içinde toplu borç tanımlama).
- Ana sayfada boş durum yönlendirmesi zayıf (Tahsilat %0 kırmızı; kurulum rehberi yok; kurulumu ücretli hizmete yönlendiriyor).
- Sözleşme metinlerinde AI iyileştirme için veri işleme ve yurt dışı altyapı geçişi olasılığı (WhatsApp/e-posta); güven hassasiyeti olan yöneticiler için itiraz konusu (tahmin).
- Kayıt şifre kuralı zayıf (en az 6 karakter); 2FA bilgisi yok.

## Bölüm 8 — SiteZeka için çıkarımlar (kısa)

1. Rakip AI'ı "komut çubuğu + iş listesi + mevzuat sohbeti" olarak konumlamış; bizim farkımız AI'ın **işi yapıp insan onayına sunması** (ay sonu paketi) ve hukuk şablonlarının doğrulanmış olması olabilir.
2. Fiyat çıpası: BB başı 10 TL/ay şeffaf liste fiyatı. Fiyat önerisi (`docs/pazar/fiyat-onerisi.md`) bu çıpayla yeniden kıyaslanmalı; AI kredisi ayrı faturalanıyor, bizim pakete dahil edilmesi bir fark olabilir (karar Burak'ın).
3. 1 ay ücretsiz, kartsız, taahhütsüz deneme = piyasa standardı olacak; biz de aynısını sunmalıyız.
4. Ana sayfadaki (pazarlama) paket bölümü ve OYA/MindBOT canlı yanıt kalitesi görülmedi; **derin inceleme gerekirse Burak'ın sohbetinde yapılsın** (Müdür'e not).
