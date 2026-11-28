# Yönetimcell ekran analizi - Bölüm 2 (11.54.52 - 12.01.36)

Kaynak: Burak'ın demo panelinden aldığı 35 ekran görüntüsü, 28-11-2026. Panel: "ÇİMEN APT" sahte sitesi, 8 daire/kapı, malik + kiracı. Kişi adı, telefon, e-posta bu raporda yer tutucuyla yazıldı. Bu rapor yalnızca görsellerden çıkarılabilenleri içerir; çıkarım ise "(tahmin)" yazılıdır.

Ortak çerçeve (her ekranda): Üst şerit: site adı + "Yönetimcell Site Yönetim Programı". Sağ üstte 6 ikon: takvim, zil (rozet 25), senkron/yenile (rozet 21), ayarlar çarkı, "A" ikonu (sarı, "Yeni" rozeti), zarf, çift ok (geçiş). Ana menü (8 öğe): Giriş, Üyeler, Giderler (Ödeme), Kasalar, Raporlar, Borçlandır, Hukuki, Tanımlar (hepsi açılır). Sağ altta sabit "Kampanyalar" (hediye ikonu) ve "Canlı Destek" düğmeleri. Sağ kenarda gizli "+" kenar çubuğu sekmesi. Her sayfada sağ üstte "Yardım" bağlantısı. Altbilgi: "[ ÇİMEN APT Aidat ve Gider Takip Programı © 2010 YONETIMCELL ]" + şirket unvanı ve destek hattı. Adres çubuğu: tek sayfa uygulama (hash yönlendirme, `yonetimcell.html#/app/...`). Tüm sayfalarda ortak desen: koyu gri başlıklı tablo, üstte filtre satırı, yeşil "Sorgula" düğmesi, kırmızı "Yazdır / E-Posta Gönder" düğmesi, yeşil "Kaydet".

---

### 11.54.52 — Hukuki > Karar Defteri (yazdırma önizleme penceresi)
- Menü yolu: Hukuki > Karar Defteri (URL `.../app/hukuki/karardefteri`).
- Arka planda form: Karar (Sıra) No, Toplantı Tarihi, Gündem ("ÖNEMLİ KARAR"), Evrak No, Evrak Tarihi, Evrağı Gönderen.
- Önizleme penceresi: sayfa gezgini (1/1, önceki/sonraki), 8 araç ikonu (sayfa ekle, yeni pencerede aç, taşı, sütun, satır ekle, zarf, PDF, sil), "Yazdır", "Kapat".
- Önizleme içeriği resmî karar defteri tablosu: "KARAR SIRA NO", "KARARA ESAS OLAN EVRAĞIN (TARİH / NO / EVRAĞI GÖNDEREN)", "GÜNDEM", "TOPLANTI TARİHİ", "BAŞKAN", "ÜYELER", "KARAR METNİ".
- Alt düğmeler: Sil, "Yazdır / E-Posta Gönder", Kaydet. Sayfa başlığı "Karar Defteri", sağda "...ar Ekle" (Karar Ekle) bağlantısı; liste sütunu "Sıra No".
- Dikkat çeken: Karar, noter/resmî deftere uygun tablo biçiminde basılıyor; hazır PDF çıktısı var. Karar metni serbest metin (şablon/AI yardımı görünmüyor).

### 11.55.17 — Hukuki > Antetli Evrak
- Üstte "Yeni Antetli Evrak" açılır listesi (kayıtlı evrak seçimi), Başlık alanı ("Başlık yazabilirsiniz.."), zengin metin editörü.
- Editör araçları: geri/ileri al, Boyut, kalın, altı çizili, italik, üstü çizili, yazı rengi, arka plan rengi, biçim temizle, girinti azalt/artır, hizalama, yatay çizgi, madde listesi, tablo, bağlantı, kaynak kodu (</>).
- Düğmeler: "Yazdır / E-Posta Gönder", "Sil", "Kaydet".
- Boş durum: "Metin Giriniz..". Serbest metin; şablon alanı yok.

### 11.55.33 — Hukuki > Antetli Evrak (önizleme)
- Aynı sayfada yazdır önizlemesi: üstte site adı, site adresi satırı, [telefon], [e-posta], sağda "Tarih: 28-11-2026" (otomatik), altında çizgi, ortalı altı çizili başlık (ANTET) ve metin.
- Önizleme araç çubuğu karar defteriyle aynı (sayfa gezgini, 8 ikon, Yazdır, Kapat).
- Dikkat çeken: Antet bilgisi (site adı, iletişim) program ayarlarından otomatik çekiliyor; tek tık yazdırma/e-posta.

### 11.55.58 — Hukuki > Adres Etiket Yazdır
- Ayar tablosu: "Etiket Türü" (2 X 4 seçili), "Alt Üst Boşluğu (Mm)" (0), "Telefon Bilgisi" (Evet/Hayır, Hayır seçili), "Yazdır" düğmesi.
- Uyarılar: tarayıcı yazdırma ayarlarında kenar boşluklarını sıfırlama, önce boş kağıda deneme.
- Alt liste: üstte tümünü seç onay kutusu, blok süzgeci "TÜM BLOKLAR", "No", tür süzgeci "Malikler", "Ad Soyad", "Mevcut Adres" (başlıkta tümünü seç kutusu), "Kayıtlı Ev Adresi". Satırlarda onay kutuları (Çimen / 01..04 / Malik / [kişi adı]).
- Dikkat: Toplu zarf/etiket basımı; kişi bazında mevcut adres mi kayıtlı ev adresi mi seçilebiliyor.

### 11.56.31 — Hukuki > Bilgi Bankası (liste)
- İki sütun: tür ("Bilgi Bankası" / "Örnek Yazışmalar") ve başlık. Alfabetik sıralı uzun liste.
- Görünen başlıklar: Genel Kurul Toplantılarında Kararlar Nasıl Alınır; Genel Kurul Vekaletname; Gider Ve Avans Nedir, Nasıl Belirlenir; Hakimin Müdahalesi; Hangi Mahkemelerde Dava Açılır; Hangi Şartlarda Mahkemeye Başvurulur; Hem Sayı Hem Arsa Payı Çoğunluk Şartı Aranan Kararlar Hangileridir? (Kmk Madde 34,41,42); Hizmet Sözleşmesi (Belirsiz Süreli); Isı Sayacı Periyodik Muayene Başvuru Kılavuzu (5 kez tekrar - veri tekrarı); İbraname Örneği; İfraz (Ayırma) Nedir; İntifa Hakkı.
- Dikkat: Hukuki derinlik "bilgi makalesi + örnek dilekçe/sözleşme" şeklinde statik içerik. Arama/filtre kutusu bu görüntüde yok. Aynı başlığın 5 kez listelenmesi kalite sorunu.

### 11.56.44 — Hukuki > Bilgi Bankası (İbraname Örneği penceresi)
- Modal: "Bilgi Bankası" başlığı, "Kapat". İçerik: İbraname Örneği (iş sözleşmesi sonrası işçi ibraname metni; 4857 sayılı İş Kanunu atfı), Tarih / Adı Soyadı / İmza / İşyeri Unvanı / İşyeri Adresi alanları.
- Dikkat: Metin salt okunur, düzenleme/yazdırma/Word indirme düğmesi görünmüyor (tahmin: kaydırınca alt kısımda olabilir).

### 11.58.02 — Raporlar > Genel Durum Raporu
- Sorgu tarih aralığı (01-11-2026 / 28-11-2026) + "Sorgula".
- Üç tablo bloğu: Gelirler (Alacaklar): satırlar "Aidat", "Avans (Erken Ödeme Yapanlar)", (Toplam); sütunlar Devreden, Tahakkuk Eden, Mahsup Edilen, Tahsil Edilen, Kalan (Alacak). Giderler (Ödemeler): Devreden, Tahakkuk Eden, İade, Ödenen, Kalan (Borç). "Firmalar": aynı sütunlar. Aşağıda en az bir blok daha (devamı kesik).
- Örnek: Aidat devreden 1.000,00 ₺, avans -100,00 ₺, toplam 900,00 ₺.
- Dikkat: Avans (peşin ödeme) ayrı kalem; "Mahsup Edilen" sütunu var. Grafik yok, salt tablo.

### 11.58.09 — Raporlar > Tahsilat Raporu
- Filtreler: Tahsilat Türleri (TÜMÜ), Bloklar, Tahsilat Grupları, Tahsilat Seçenekleri, Kasa (TÜMÜ), Makbuz No, Açıklama, Sorgu Tarih Aralığı, "Sorgula".
- Sonuç sütunları: Tarih (sıralanabilir), Makbuz, Kasa, Açıklama, Tutar, İşlem; (Toplam) satırı.
- Boş durum: sadece 0,00 ₺ toplam satırı; boş durum mesajı/yönlendirme yok.

### 11.58.14 — Raporlar menüsü ve "Ödeme (Gider) Raporu" alt menüsü
- Raporlar açılır menüsü: Genel Durum Raporu; Tahsilat Raporu; Ödeme (Gider) Raporu (>); Gelir-Gider Raporları (>); Kurul Raporları (>); Taşınmaz Raporları (>); Üye Raporları (>); Üye Borçlandırma Raporları (>); Muhasebe Raporları (>); Kullanıcı Raporları (>); Dosya Arşivi.
- Ödeme (Gider) Raporu alt menüsü: Detaylı Gider Raporu; Gider Grubu Raporu.
- Arka plandaki sayfa: Tahsilat Raporu. 2 seviyeli menü, 3 tıkla rapora ulaşılıyor.

### 11.58.18 — Gelir-Gider Raporları alt menüsü ve "Ödeme (Gider) Raporu" sayfası
- Gelir-Gider Raporları alt menüsü: Özet Durum (Gelir-Gider); Dönemsel Gelir-Gider Tablosu; Mizan (Genel Kurul Raporu); İşletme Defteri; Genel Bilanço; Günlük Bilanço; Aylık Bilanço; Aylık Özet Bilanço; Bütçe Raporları; İşletme Projesi.
- Arka planda Ödeme (Gider) Raporu: Borç Türleri (TÜMÜ) filtresi, Kasa, Makbuz No, Açıklama, tarih aralığı; sonuç sütunları Tarih, Makbuz, Kasa, ..., İşlem.
- Dikkat: Türk site yönetiminin resmî raporlarının (işletme defteri, bütçe, işletme projesi, bilanço) tamamı hazır. Bütçe raporı ve işletme projesi KMK madde 31/35 ile uyumlu bir yaklaşım (tahmin).

### 11.58.26 — Raporlar > Gelir-Gider > Mizan (Genel Kurul Raporu)
- Sayfa `/app/raporlar/bilanco/mizan`. Üst: Gelirler tablosu (Aidat, Avans). Alt: "Üyeler" tablosu, sütunlar Devreden, Tahakkuk Eden, Tahsil Edilen, Kalan (Alacak).
- Satır biçimi: "(Çimen/01) [kişi adı] (Malik)" ve "(Çimen/01) [kişi adı] (Kiracı)" — malik ve kiracı ayrı cari. Malik -100,00 ₺ (avans), kiracı 1.000,00 ₺ borç.
- Dikkat: Genel kurul için üye bazlı borç dökümü tek ekranda.

### 11.58.38 — Raporlar > Gelir-Gider > Denetim Raporu (bilanço)
- Sayfa `/app/raporlar/bilanco/denetimraporu`. Bölümler: GELİRLER (Gelirler (Alacaklar): Aidat; Diğer Gelirler: Avans), GİDERLER (Giderler (Ödemeler): "Üyelere Borçlar").
- Sütunlar: Devreden, Tahakkuk Eden, Mahsup Edilen, Tahsil Edilen, Kalan.
- Dipnot: "(Not: Gelir Tablosunda Henüz Tahsil Edilmemiş Gecikme Tazminatları Gösterilmemektedir.)" — tahakkuk eden ama tahsil edilmemiş gecikme tazminatı gelire yazılmıyor (nakit esaslı yaklaşım, tahmin).
- Dikkat: Avans, üyelere borç olarak gider/yükümlülük tarafında da görünüyor (çift taraflı mantık).

### 11.58.49 — Raporlar > Üye Borçlandırma Raporları > Taşınmaz Borç
- Sayfa `/app/raporlar/uyeborc/tasinmaz_borc`.
- Filtreler: blok (TÜM BLOKLAR), iki "TÜMÜ.." seçici, "GECİKME BEDELİ EKLENMİŞ TOPLAM BORÇ TUTARI" (borç gösterim türü seçici), "Sorgula".
- Seçenekler: "Dönem Esaslı Göster" / "Tarih Esaslı Göster" (radyo), "Avans Ödemelerini Göster", "İcradaki Borçları Dahil Et" (işaretli).
- Sütunlar: Blok, No, Devreden, Aidat, Yakıt, Demirbaş, Toplam; borç/alacak (B)/(A) işareti; (Toplam) satırı. Borçlu satır kırmızı.
- Düğme: "Yazdır / E-Posta Gönder".
- Dikkat: Borç türü sütunları ayrı (Aidat, Yakıt, Demirbaş); "icradaki borç" kavramı sistemde ayrı izleniyor; dönem esaslı / tarih esaslı seçeneği.

### 11.58.56 — Raporlar > Muhasebe Raporları > Muhasebe Tahakkuk Fişleri
- Sorgu Tarihi (tek tarih) + Sorgula. Sütunlar: Fiş No, Hesap Kodu, Açıklama, Borç, Alacak; Toplam. "Yazdır / E-Posta Gönder".
- Dikkat: Hesap kodlu yevmiye fişi çıkarma = muhasebe programına aktarım için (tahmin). Başka bir muhasebe yazılımı entegrasyonu bu görüntüde görünmüyor.

### 11.59.04 — Kasalar > Genel Kasa Durumu
- Sayfa `/app/kasalar/kasa`. Kart özetleri: Tahsilat Toplamı, Ödeme Toplamı, Kasa Durumu (hepsi 0,00 ₺).
- "Alacaklar (Üye Borçları) Toplamı": Ana Para, Gecikme, Toplam (1.000,00 ₺). "Borçlar (Ödenecek) Toplamı". "Kasaların Durumu" (genişlet ikonu): Nakit Kasa, Banka-1, Banka-2, Toplam.
- Dikkat: Ana sayfa niteliğinde kasa panosu; grafik yok, yalnızca sayı kartları. Gecikme ana paradan ayrı gösteriliyor.

### 11.59.08 — Kasalar > Kasalar Arası Para Transferi (Virman)
- Form: Tarih, Paranın Alınacağı Kasa (NAKİT KASA), Paranın Aktarılacağı Kasa, Açıklama (isteğe bağlı), Tutar, Kaydet.
- Rapor: Kasa (Çıkan), Kasa (Giren), Açıklama, tarih aralığı, Sorgula; sonuç sütunları Tarih, Kasa (Çıkan), Kasa (Giren), Açıklama, Çıkan, Giren, Sil, Mkb (makbuz), Fiş.
- Dikkat: Form ve rapor aynı sayfada; kayıt başına makbuz ve muhasebe fişi.

### 11.59.13 — Kasalar > Harici Tahsilat Girişi
- Form: Tarih, Makbuz No (otomatik 1), Kasa (NAKİT KASA), Tahsilat Grubu (REKLAM GELİRLERİ; yanında "+" ile hızlı grup ekle), Açıklama, Tutar, "Tahsil Et".
- Rapor: Sorgu Tarih Aralığı (01-01-2026 - 28-11-2026), Kasa, Tahsilat Grubu, Açıklama; sonuç: Tarih, Makbuz No, Kasa, Tahsilat Grubu, Açıklama, Tutar, Sil, Mkb, Fiş.
- Dikkat: Aidat dışı gelirler (reklam, kira vb.) için ayrı giriş; varsayılan grup "REKLAM GELİRLERİ" hazır tanımlı.

### 11.59.17 — Kasalar > Kasa Raporu
- Sayfa `/app/kasalar/kasaraporu`. Üst: Nakit Kasa Bakiye (0,00 ₺). Filtre: Hareket Türü (TÜMÜ), Makbuz No, Açıklama, tarih aralığı.
- Sütunlar: Tarih, Makbuz, Hareket, Açıklama, Giren, Çıkan, Bakiye, İşlem; (Toplam) satırı.
- Dikkat: Kasa defteri tarzı yürüyen bakiye.

### 11.59.23 — Kasalar > Banka Eft/Havale Talimatı Oluştur
- Form: İşlem Tarihi, İşlemin Yapılacağı Banka (BANKA-1), "Eft/Havale Yapılacak Hesap Bilgileri" ("Firma Seç", "Personel Seç" bağlantıları), Hesap Adı, IBAN (TR maskeli giriş), Açıklama, Tutar, "Talimat Oluştur".
- Liste "Talimatlar": Sıra, Hesap/Iban, Açıklama, Tutar, Sil; (Toplam Tutar); "Yazdır / E-Posta Gönder".
- Dikkat: Banka işlemine gönderilecek toplu EFT talimat listesi (banka dosyası/yazdırılabilir talimat); doğrudan banka API'siyle ödeme görünmüyor (tahmin: bankaya elle verilecek talimat).

### 11.59.28 — Kasalar > Banka Entegrasyonu ile Gelen Hareketler
- Sayfa `/app/kasalar/bankaentegrasyonu`. Filtre: Hareket Türleri (TÜMÜ), Seçim ("BEKLEYEN HAREKETLER"), tarih aralığı, Sorgula.
- Sütunlar: Tarih / Kasa, Eşleşen / İşlem Detayı, Tutar, Bakiye, İşlem.
- Boş durum: "Seçilen Tarih Aralığında Gelen Hareket Yok!".
- Dikkat: Banka hareketleri otomatik gelip üye ödemesiyle eşleştirilen "bekleyen hareketler" kuyruğu mantığı var (hangi bankalar desteklenir bu görüntüden anlaşılmıyor).

### 11.59.39 — Üyeler > Üye Listesi (Cari Listesi)
- Sayfa `/app/uyeler/carilistesi`. Filtre satırı: Blok (TÜM BLOKLAR), No, Durumu (Aktif Malik ve Kiracı), Ad Soyad (arama: "Ad Soyad, tc, telefon bilgisine göre arama yapabilirsiniz.."), Bakiye (TÜMÜ), İşlem (TÜMÜ).
- Sütunlar: Blok, No, Durumu (Malik/Kiracı), Ad Soyad (sıralanabilir), Bakiye ("100,00 ₺ (A)" / "1.000,00 ₺ (B)"), İşlem (3 ikon: ekstre/belge, grafik (hesap hareketleri), "+" ile tahsilat/işlem ekle).
- Dikkat: Borçlu satır kırmızı; bakiye (A)lacak/(B)orç harfli; satır başı 3 ikon eylemi, çoklu seçim/toplu işlem kutusu görünmüyor.

### 11.59.43 — Üyeler > Taşınmaz Listesi
- Sütunlar: Blok, Kapı No, Malik, Kiracı, Bakiye, İşlem (3 ikon); filtreler aynı. (Sorgu Toplamı) 900,00 ₺ (B).
- Dikkat: Daire bazlı görünüm: malik + kiracı yan yana, bakiye dairede toplanıyor.

### 11.59.48 — Üyeler > Üye TC Kimlik Numarası Listesi
- Filtreler: Blok, Kapı No, Durumu (Oturanlar (Aktif Üyeler)), Ad Soyad arama. Sütunlar: Blok, Kapı No, Durumu, Ad Soyad, Tc Kimlik No (bu demoda boş).
- Dikkat: TCKN toplu liste olarak ekrana/rapora çıkabiliyor (KVKK açısından hassas bir özellik; erişim yetkisi/loglama görüntüde yok).

### 12.00.04 — Üyeler > Toplu SMS Gönderim Ekranı > Metin Girerek SMS Gönder
- Sayfa `/app/uyeler/carilistesi_sms_metin`. Üstte 4 sekme düğmesi: "Metin Girerek Sms Gönder", "Üyelere Borç Durumu Bildir", "Maliklere Kiracı Borcu Bildir", "Site Sakini Şifrelerini Gönder".
- Mesaj alanı sayaçlı: "(0/0 SMS)" + "Mevcut Sms : 0" (kalan SMS kredisi). "Hazır Mesajlardan Seç ...".
- Parametreler: <adsoyad>, <aidattutari>, <kapino>. "Hazır Mesaj olarak kaydet" onay kutusu, "Gönder".
- Seçenekler: blok, "Harici Liste" (işaretli), "SMS'i ileri tarihli gönder:" (gg.aa.yyyy ss:dd).
- Alt liste: Aktif Malik ve Kiracı / Tümü süzgeci, Blok/Kapı, Ad Soyad, Telefon 1 ve Telefon 2 (başlıkta tümünü seç kutuları), satırda kişi onay kutuları ([telefon]).
- Dikkat: SMS kredi sistemi (satın alınan SMS paketi); karakter/SMS adedi canlı sayılır.

### 12.00.12 — Toplu SMS > Site Sakini Şifrelerini Gönder
- Sayfa `.../carilistesi_sms_sifre`. Hazır metin: "Sn. <adsoyad>, ödeme ve borç dökümlerinize [web adresi] internet adresinden ve ... mobil uygulaması üzerinden ulaşabilirsiniz. Şifre Oluşturma Linki: <sifre> ÇİMEN APT (DEMO)" (209 karakter / 2 SMS).
- Parametreler: <adsoyad>, <sifre>. Telefon 1 / Telefon 2 seçimi, Şifre sütunu, blok seçici.
- Dikkat: Sakin uygulaması/web girişine davet SMS'i tek tıkla toplu gider; bir "mobil uygulama" vardır (adı: Aidat Takip Sistemi).

### 12.00.14 — Toplu SMS > Maliklere Kiracı Borcu Bildir
- Hazır metin: "Sn. <malsahibi>, Kiracınız <kiraci>'ın <donem> itibarıyla <borc> borcu bulunmaktadır. (<blok>/<kapino>) ÇİMEN APT (DEMO)" (126/1 SMS).
- Parametreler: <malsahibi> <kiraci> <donem> <borc> <blok> <kapino>. Seçenek: "İcraya verilen borçları toplama dahil et." Liste: Blok, Kapı, Malik, Kiracı, Telefon 1, Bakiye.
- Dikkat: Malik-kiracı ayrımına özel iş akışı (kiracı borcunu malike bildirme) — Türkiye'ye özgü, pratik özellik.

### 12.00.17 — Toplu SMS > Üyelere Borç Durumu Bildir
- Hazır metin: "Sn. <adsoyad>, <donem> itibarıyla <borç> borcunuz bulunmaktadır. (<blok>/<kapino>) ÇİMEN APT (DEMO)" (102/1 SMS).
- Parametreler: <adsoyad> <donem> <borc> <blok> <kapino>. Seçenekler: "Aynı kişiye giden sms'leri (tutarları) birleştir.", "İcraya verilen borçları toplama dahil et." Liste: Blok, Kapı, Durumu, Ad Soyad, Telefon 1, Telefon 2, Borç Bakiye.
- Dikkat: Borçlulara toplu hatırlatma tek ekranda; mesaj şablonu düzenlenebilir ama AI/ton seçimi yok.

### 12.00.20 — Toplu SMS > Metin Girerek SMS Gönder (kaydırılmamış görünüm)
- 12.00.04 ile aynı ekranın üst kısmı: sekmeler, 0/0 SMS sayacı, parametre satırı, "TÜM BLOKLAR", "Harici Liste", ileri tarihli gönderim, liste filtreleri (Aktif Malik ve Kiracı, Tümü). Yeni bilgi yok.

### 12.00.30 — Üyeler > Toplu E-Posta Gönderim Ekranı > Metin Girerek E-Posta Gönder
- Sayfa `.../carilistesi_eposta_metin`. Sekmeler: "Metin Girerek E-Posta Gönder", "Üyelere Hesap Özeti Gönder", "Üyelere Borç Dökümü Gönder", "Üyelere Web Şifrelerini Gönder".
- E-posta başlık alanı + zengin metin editörü (SMS/Antetli evrak editörüne ek olarak görsel ekleme ikonu).
- Alt: blok seçici, "Harici Liste", "Gönder". Liste: Aktif Malik ve Kiracı / TÜMÜ süzgeçleri, Ad Soyad, E-Posta 1, E-Posta 2.
- Dikkat: Hesap özeti ve borç dökümünü e-postayla toplu gönderme hazır; e-posta ücretsiz (SMS gibi kredi göstergesi yok, tahmin).

### 12.00.41 — Toplu E-Posta > Üyelere Web Şifrelerini Gönder
- Hazır metin: "Sn. <adsoyad>, Ödeme ve borç dökümlerinize [web adresi] internet adresinden ve ... mobil uygulaması üzerinden ulaşabilirsiniz. Şifre Oluşturma Linki: <sifre> ÇİMEN APT (DEMO)".
- Liste altında "0 Kişi Listelendi" (e-posta tanımlı kişi yok → boş durum sayacı).

### 12.00.51 — Sakin portalı (harici site: aidattakipsistemi.com)
- Yeşil şerit: "Aidattakipsistemi.com Yönetimcell kullanıcısı Site/Apartman Yönetimleri için Site Sakini Aidat Sorgulama ve Kredi Kartı ile Ödeme Ekranıdır." "Kredi Kartı ile Aidat Ödemesi Yapabilirsiniz".
- Ana ekran: "Site Sakini Girişi Yapmak İçin Sitenizin Bulunduğu İl'i Seçiniz" + tıklanabilir Türkiye haritası.
- Dikkat: Sakin girişi il → site → üye şeklinde 3 adım; ortak (tüm müşteriler için tek) sakin portalı, site markasız (tahmin). Kredi kartı ile ödeme var.

### 12.01.09 — Giriş > Web Sitesi (Genel Ayarlar)
- Sayfa `/app/giris/websitesi/websitesi`. Üst sekmeler: Genel Ayarlar, Sayfa Yapısı, İçerik Düzenleme, Duyurular, Yorumlar, Ziyaretçiler (bazıları soluk = pakete dahil değil/aktif değil, tahmin).
- Sol menü: Web Bilgileri, İletişim Bilgileri, Site Sakini Ayarları; "Ön izleme ATS", "Ön İzleme Web".
- Alanlar: Aidat Takip Sistemi (web adresi), Sayfa Başlığı, Site Adı (Başlık), Alt Satır (Slogan), "İngilizce Dil Desteği" onay kutusu ve İng. karşılıkları, Kaydet.
- Dikkat: Müşteriye site başına web sitesi + duyuru/yorum modülü sunuluyor (ücretli ek paket; bkz. 12.01.33).

### 12.01.25 — Giriş > Ayarlar (Program/Abonelik bilgileri)
- Sayfa `/app/giris/ayarlar/ayarlar`. Alanlar: Program Durumu ("DEMO (SON 30 GÜN)", kırmızı), Lisans Bitiş Tarihi, Site/Apartman Tanımı, Fatura Başlığı, Yetkili (Ad Soyad), Vergi Dairesi, Cep telefonu, Vergi Numarası, Sabit Telefon, Fatura Adresi, E-Posta Adresi, Kullanılacak Para Birimi (TL), Adres (Kargo Teslimat Adresi), Site Sakinleri ile Paylaşılacak Banka Hesap Adı, Paylaşılacak IBAN. Düğmeler: "Abonelik Bilgileri", "Kaydet".
- Fiyat/paket: Demo süresi 30 gün (kayıt anında kredi kartı istenmiyor gibi, tahmin). "Kargo teslimat adresi" fiziksel gönderim (ör. defter/kitapçık) olduğunu düşündürür (tahmin).

### 12.01.33 — Yönetimcell > Satın Alma İşlemleri Ekranı (web sitesiz)
- Sayfa `/app/yonetimcell/satinal`. Satır: Program "Yeni Satış"; Üye Sayısı açılır liste (görünen "8-30"); Süre ("1 YIL"); Hediye SMS (90); Web Sitesi onay kutusu "Web sitesi ile birlikte satın al."; Toplam.
- FİYAT: 8-30 üye, 1 yıl, web sitesiz = 7.078,80 ₺ (ekranda KDV durumu yazmıyor; web sitesi satırından "TL + KDV" ifadesi ve aradaki fark hesabına göre 5.899 ₺ + %20 KDV olduğu çıkarılabilir, tahmin).
- Web sitesi paketi tanımı: program ile entegre, program ekranından yönetilir, dinamik; site sakinleri şifreyle girip hesap özetine ulaşır ve borç öder; İngilizce dil desteği; "alan adı + barındırma + web sitesi + kurumsal e-posta" dahil; "7.000,00 TL + KDV".
- Düğme: "Kredi Kartı İle Öde". Altında ödeme kuruluşu logoları: enpara.com, KuveytTürk, DenizBank, VakıfBank (devamı kesik) — yani banka sanal POS/ödeme altyapısı seçenekleri.
- Dikkat: Fiyat üye sayısı kademesine göre; açık ve ekranda hesaplanıyor (şeffaf). Yıllık peşin ödeme. 90 hediye SMS.

### 12.01.36 — Yönetimcell > Satın Alma İşlemleri Ekranı (web siteli)
- Aynı ekran, "Web sitesi ile birlikte satın al." işaretli: Toplam 15.478,80 ₺ (7.078,80 + 8.400,00; 8.400 = 7.000 + %20 KDV, hesaplanmıştır).
- Dikkat: Web sitesi paketi yıllık program ücretinden büyük (yaklaşık 1,2 katı); yan ürün gelir kalemi.

---

## Menü ağacı (bu görsellerden)

Üst bar (8): Giriş | Üyeler | Giderler (Ödeme) | Kasalar | Raporlar | Borçlandır | Hukuki | Tanımlar
Not: Yalnızca Raporlar menüsü açık görüntülendi; diğerlerinin alt öğeleri bu setten doğrudan okunmadı, aşağıdakiler sayfa başlıklarından/URL'lerden çıkarıldı (bu yüzden eksik olabilir).

- Giriş
  - Web Sitesi (Genel Ayarlar, Sayfa Yapısı, İçerik Düzenleme, Duyurular, Yorumlar, Ziyaretçiler; Web Bilgileri, İletişim Bilgileri, Site Sakini Ayarları)
  - Ayarlar (program/abonelik/fatura bilgileri, para birimi, paylaşılacak banka hesabı/IBAN, Abonelik Bilgileri)
- Üyeler
  - Üye Listesi (cari listesi)
  - Taşınmaz Listesi
  - Üye TC Kimlik Numarası Listesi
  - Toplu SMS (Metin Girerek / Üyelere Borç Durumu Bildir / Maliklere Kiracı Borcu Bildir / Site Sakini Şifrelerini Gönder)
  - Toplu E-Posta (Metin Girerek / Üyelere Hesap Özeti Gönder / Üyelere Borç Dökümü Gönder / Üyelere Web Şifrelerini Gönder)
- Giderler (Ödeme): bu görsellerde açık görünmedi
- Kasalar
  - Genel Kasa Durumu
  - Kasalar Arası Para Transferi (Virman)
  - Harici Tahsilat Girişi
  - Kasa Raporu
  - Banka Eft/Havale Talimatı Oluştur
  - Banka Entegrasyonu ile Gelen Hareketler
- Raporlar
  - Genel Durum Raporu
  - Tahsilat Raporu
  - Ödeme (Gider) Raporu > Detaylı Gider Raporu; Gider Grubu Raporu
  - Gelir-Gider Raporları > Özet Durum (Gelir-Gider); Dönemsel Gelir-Gider Tablosu; Mizan (Genel Kurul Raporu); İşletme Defteri; Genel Bilanço; Günlük Bilanço; Aylık Bilanço; Aylık Özet Bilanço; Bütçe Raporları; İşletme Projesi (+ Denetim Raporu sayfası "bilanco" altında)
  - Kurul Raporları (>)
  - Taşınmaz Raporları (>)
  - Üye Raporları (>)
  - Üye Borçlandırma Raporları (>) (içinde: Taşınmaz Borç)
  - Muhasebe Raporları (>) (içinde: Muhasebe Tahakkuk Fişleri)
  - Kullanıcı Raporları (>)
  - Dosya Arşivi
- Borçlandır: bu görsellerde açık görünmedi
- Hukuki
  - Karar Defteri
  - Antetli Evrak
  - Adres Etiket Yazdır
  - Bilgi Bankası (Bilgi + Örnek Yazışmalar)
- Tanımlar: bu görsellerde açık görünmedi
- Üst ikonlar: takvim, bildirimler (25), yenile/senkron (21), ayarlar, "A" (Yeni), zarf, geçiş
- Yönetimcell > Satın Al (URL `/app/yonetimcell/satinal`)
- Sabit: Kampanyalar, Canlı Destek, Yardım (sayfa başı)
- Ayrı site: aidattakipsistemi.com (sakin portalı)

## Özellik listesi (modül bazında)

**Aidat / Tahakkuk / Borç**
- Malik ve kiracı ayrı cari; daire (taşınmaz) bazlı toplam bakiye
- Borç türleri: Aidat, Yakıt, Demirbaş; devreden
- Avans (erken ödeme) takibi
- Gecikme (tazminat) ayrı kalem; ana para/gecikme ayrımı
- İcradaki borçlar ayrı işaret; raporlara dahil et/etme
- Dönem esaslı / tarih esaslı gösterim
- Mahsup kavramı

**Tahsilat / Kasa / Banka**
- Çoklu kasa (Nakit Kasa, Banka-1, Banka-2); genel kasa panosu
- Kasalar arası virman; makbuz ve fiş
- Harici tahsilat (aidat dışı, tahsilat grubu tanımlı, hızlı grup ekleme)
- Makbuz numarası, tahsilat türü/grubu/seçenekleri filtreleri
- Banka entegrasyonu: bekleyen hareketler, eşleşme kuyruğu
- Banka EFT/Havale talimatı (firma/personel seçerek), yazdırma
- Kredi kartı ile sakin ödemesi (sakin portalı)

**Gider / Firma / Personel**
- Ödeme (gider) raporları (detaylı, gider grubu); Firmalar tablosu; "Üyelere borçlar"
- Talimatta Firma Seç / Personel Seç (personel kaydı var)
- (Giderler menüsünün kendisi görüntülenmedi)

**Raporlar / Muhasebe / Resmî defterler**
- Genel durum, tahsilat, gider raporları
- Mizan, işletme defteri, genel/günlük/aylık/aylık özet bilanço, dönemsel gelir-gider, bütçe, işletme projesi, denetim raporu
- Muhasebe tahakkuk fişleri (hesap kodlu borç/alacak)
- Kurul, taşınmaz, üye, kullanıcı raporları; dosya arşivi
- Her raporda yazdır / e-posta gönder

**İletişim**
- Toplu SMS (4 mod, parametreli şablon, hazır mesaj, ileri tarihli gönderim, SMS kredisi, Telefon 1/2)
- Borç durumu SMS'i (aynı kişiye giden tutarları birleştir seçeneği)
- Kiracı borcunu malike bildirme SMS'i
- Sakin şifre/davet SMS'i ve e-postası
- Toplu e-posta (zengin metin, görsel, hesap özeti, borç dökümü)
- "Harici liste" seçeneği (üye dışı alıcı)

**Hukuki / Belgeler**
- Karar defteri (resmî tablo çıktı, PDF)
- Antetli evrak (zengin metin editörü, otomatik antet)
- Adres etiketi yazdırma (2x4 vb.)
- Bilgi bankası: KMK/İş hukuku makaleleri ve örnek yazışmalar (ibraname, hizmet sözleşmesi, vekaletname, genel kurul vb.)

**Üye yönetimi**
- Cari liste, taşınmaz listesi, TC kimlik listesi; arama (ad, TC, telefon); blok/durum/bakiye filtreleri; satır bazlı 3 ikon işlem

**Sakin uygulaması / Web**
- Sakin portalı (il seçimi → site girişi, kredi kartıyla ödeme, hesap özeti)
- Mobil uygulama ("Aidat Takip Sistemi", SMS/e-posta metninden anlaşılıyor)
- Opsiyonel site web sitesi (alan adı, barındırma, kurumsal e-posta, duyuru, yorum, ziyaretçi sayacı, İngilizce)

**Ayarlar / Hesap**
- Program/abonelik/lisans durumu, fatura bilgileri, para birimi, sakinlerle paylaşılacak banka hesabı/IBAN
- Demo 30 gün

**Fiyat/paket (görseller)**
- 8-30 üye / 1 yıl: 7.078,80 ₺ (+90 hediye SMS); web sitesi ilavesiyle 15.478,80 ₺; web sitesi 7.000 TL + KDV
- Kredi kartı ile ödeme; ödeme kuruluşu logoları (enpara, KuveytTürk, DenizBank, VakıfBank, ...)

**Görülmeyen / bu setten çıkarılamayan:** Sayaç/yakıt dağıtımı, rezervasyon, arıza/talep, personel maaş, anket/oylama, duyuru panosu (web sitesi sekmesi dışında), AI özellikleri, kullanıcı/rol yönetimi. Bunlar Giderler / Borçlandır / Tanımlar menülerinde olabilir; ilk set raporunda (rapor-yonetimcell-1.md) bakılmalı.

## Güçlü yönler (görsellerden)
1. Eksiksiz resmî rapor seti: mizan, işletme defteri, bilanço (günlük/aylık), bütçe, işletme projesi, denetim raporu, tahakkuk fişi. Genel kurul/denetim kuruluna hazır çıktı.
2. Türkiye'ye özgü iş akışları: malik/kiracı ayrı cari, "kiracı borcunu malike bildir" SMS'i, icradaki borç, avans, karar defteri, antetli evrak, adres etiketi.
3. İletişim: parametreli toplu SMS/e-posta, hazır mesaj, ileri tarihli gönderim, sakin davet/şifre gönderimi, tek tıkla.
4. Sakin portalı + kredi kartı ile aidat ödeme + mobil uygulama.
5. Banka entegrasyonu ve bekleyen hareket eşleştirme kuyruğu; çoklu kasa/virman.
6. Şeffaf, kademeli ve hesaplanan fiyat ekranı; 30 gün demo; hediye SMS; kart ile anında satın alma.
7. Hukuki bilgi bankası + örnek dilekçe/sözleşmeler (KMK madde atıflı).
8. Yardım bağlantısı her sayfada, canlı destek düğmesi, "Kampanyalar" düğmesi.
9. Çok tutarlı, öğrenmesi kolay tek desen (filtre satırı + tablo + Sorgula + Yazdır/E-Posta). 2010'dan beri (altbilgi) olgun ürün.

## Zayıf yönler / boşluklar (görsellerden)
1. Görünüm eski: ağır tablolar, grafik yok (genel kasa panosu bile yalnızca sayı kartı), boş durumlarda yönlendirme yok (yalnızca 0,00 ₺ satırı).
2. Yapay zekâ izine rastlanmadı: karar metni, SMS metni, antetli evrak serbest metin; hukuki bilgi bankası statik liste, arama kutusu görünmüyor (tahmin: sayfanın üstünde olabilir).
3. Bilgi bankasında tekrarlı kayıt (aynı başlık 5 kez) — içerik kalitesi/bakım zayıf.
4. Toplu işlem sınırlı: üye listesinde satır başına ikon var, toplu seç + işlem çubuğu görünmedi; rapor başına ayrı sayfa, tek bakışta özet yok.
5. Menü derin: Raporlar altında 10 grup, 2 seviye alt menü; rapor sayısı çok, "ne bakmalıyım" rehberi yok.
6. Sakin portalı ayrı alan adı ve il haritası ile giriş, site markasından bağımsız (tahmin); ek web sitesi 8.400 TL/yıl (KDV dahil) ek ücretli.
7. Bildirim ikonlarında 25 ve 21 rozetli sayaçlar anlamsız/açıklamasız (demo hesapta bile yüksek); çok sayıda ikon etiketsiz.
8. SMS kredisi sistemi: "Mevcut Sms" bakiyesi satın alınıyor; her gönderimde kredi takibi yönetici yükü (tahmin).
9. TC kimlik listesi toplu ekranda; erişim/loglama/KVKK uyarısı görünmedi (tahmin).
10. Yeni kullanıcı için sihirbaz/ilk kurulum rehberi bu görsellerde yok; demo'da veri girişi elle (Excel içe aktarma bu setten görülmedi).
11. Muhasebe fişi var ama dış muhasebe yazılımı entegrasyonu görünmüyor (tahmin).
12. Mobil/tablet uyumu bu ekranlardan değerlendirilemedi (masaüstü görüntüleri).

## SiteZeka için çıkarım (kısa, Müdür/Burak kararı için öneri)
- Rapor derinliğinde pariteye ihtiyaç var: özellikle mizan, işletme defteri, bütçe, işletme projesi, denetim raporu, tahakkuk fişi; bunlar yönetici ve genel kurul için "olmazsa olmaz".
- Kiracı borcunu malike bildirme, icra işareti, avans, borç tipi sütunları (aidat/yakıt/demirbaş) kolay kazanımlar.
- Fiyat çıpası: 8-30 üye 1 yıl = 7.078,80 ₺ (KDV dahil olduğu varsayımıyla, tahmin); web sitesi ek 8.400 ₺. Fiyat önerisinde bu görsel kaynak olarak kullanılabilir (kaynak: Yönetimcell panel ekran görüntüsü, 28-11-2026, 12.01.33 ve 12.01.36).
- Boşluk: AI ile karar/SMS metni, bilgi bankasında arama/soru-cevap, grafikli kasa panosu, boş durum yönlendirmeleri, toplu işlem çubuğu.
