# ApartSoft — ekran analizi (G-51b)

Kaynak: Burak'ın sahte site ("çimen apt") ile kayıt olup aldığı 13 ekran görüntüsü, 28.11.2026, `docs/arastirma/apartsoft/`.
Kural: kişi adı/telefon/e-posta rapora yazılmadı. Görünmeyen şeyler "(tahmin)" ile işaretli.

ÖNEMLİ NOT: İlk görsel (12.03.13) ApartSoft değil, **apsiyon.com ana sayfası**. Aşağıda ayrı bölüm olarak (rakip AI sinyali) verildi. Görüntülenen tüm ApartSoft panelleri boş/yeni hesap durumunda; dolu veri, rapor, mobil uygulama ve ödeme ekranı görülmedi.

---

### 12.03.13 — (ApartSoft DEĞİL) Apsiyon ana sayfası, "Yapay Zekâ Asistanınız ADA"
- Sayfa: apsiyon.com ana sayfa (tarayıcıda, ApartSoft kaydıyla aynı oturumda bakılmış rakip sitesi).
- Üst menü (aynen): Kimler İçin? (açılır), Ürünler (açılır), Çözümler (açılır), Kampanyalar, Akademi (açılır), Yapay Zekâ (açılır), "Giriş Yap" düğmesi.
- Turuncu şerit: "Apartman veya siteniz için yönetim firması mı arıyorsunuz? ApsiyonBulur!" (yönetim firması eşleştirme/pazar yeri hizmeti).
- Ana başlık: "Yapay Zekâ Asistanınız ADA ile Tanışın!" Alt metin: "Aramaları karşılar, belgeleri dijitale aktarır, toplantıları özetler, içerik üretir ve çok dilli iletişimi kolaylaştırır." Düğme: "Hemen Keşfedin".
- Görseldeki kartlar (ADA yetenekleri): Çağrı Merkezi (gelen arama, örnek cümle: "Bakiyenizi söylüyorum, ödeme bağlantısını gönderiyorum"), Dil Engeli Yok (90+ dilde iletişim), WhatsApp (ekstre paylaşıldı), E-Posta (gelen soru yanıtlandı), Sesli Arama (tüm sakinler aranıyor). Alt sekmeler: Operasyon, Veri Stüdyosu, İris Belge Tanıma, Toplantı Notları.
- Sağ kartlar: "Kart ve QR geçişli rezervasyon sistemi", "Tur Kontrol Sistemi ile çalışanların turlarını yönetin!", "Toplu yaşam alanlarının dijital asistanı!".
- Alt: çerez bandı (Özelleştir / Reddet / Kabul Et).
- Fiyat/paket: yok.
- UX: AI ana sayfada birinci sınıf mesaj; ses/WhatsApp/e-posta çok kanallı "asistan" vaadi. Bu, SiteZeka AI mesajı için doğrudan rakip sinyal. (Not: bu sayfa yalnızca pazarlama vaadi; ürün içinde gerçekten ne kadar çalıştığı ekrandan doğrulanamaz.)

### 12.05.16 — Cep Telefonu Doğrulama (kayıt)
- Sayfa: apartsoft.com/Member/RegisterSMSValidation.
- Alanlar: "Doğrulama Kodu"; bağlantı: "Yeniden Kod Gönder"; düğme: "Gönder".
- İşlem: kayıtta SMS ile telefon doğrulama (zorunlu adım).
- UX: sade, tek amaçlı kart, logo + başlık. Çerez simgesi sol altta.
- Fiyat: yok.

### 12.05.45 — Siteler (giriş sonrası ilk ekran)
- Sayfa: /Administration/Welcome. Üst bar koyu lacivert, logo sol, sağda kullanıcı adı avatarı ("[kişi adı]") ve açılır menü.
- Başlık: "Siteler". Düğmeler (iki kez, üstte ve ortada): "Mevcut Bir Siteye Katıl", "Yeni Site Ekle". Boş durum: "Henüz bir siteye üye değilsiniz."
- Alt bilgi: "Tüm hakları saklıdır. ApartSoft © 2026 . Tasarım ve Geliştirme ApartSoft".
- Gözlem: kullanıcı önce hesap, sonra site oluşturuyor; "mevcut siteye katıl" (davet/kod ile) var → çoklu site/rol modeli (yönetici + sakin aynı kullanıcı hesabı olabilir (tahmin)).

### 12.06.03 — Site Kurulum Sihirbazı, Adım 1 Site Bilgileri
- Sayfa: /Administration/SiteSetupWizard/Step1. İlerleme: "%0 tamamlandı".
- 5 adım: 1 Site Bilgileri, 2 Banka Kasası, 3 Blok ve Daire, 4 Kişiler, 5 Hesap Hareketleri.
- Alanlar: Ülke* (Türkiye), İl* (İstanbul), İlçe* (Şişli), Site Adı*, Telefon, Site Yönetim Şirketi, Vergi Dairesi, Vergi No, Para Birimi (TL), Adres.
- Düğmeler: "Kaydet ve devam et →", "Vazgeç". Açıklama: "Sitenizin adını ve konumunu girin. Site oluşturduktan sonra kasa, borç türleri, daireler ve kişiler adım adım tanımlanacak."
- UX: klasik adım adım sihirbaz; 5 adım ve sıra zorunlu. Para birimi seçimi ve "Site Yönetim Şirketi" alanı → profesyonel yönetici kullanımı düşünülmüş.

### 12.06.49 — Panel (kurulum devam ediyor)
- Sayfa: /Administration/Dashboard. Sol menü (aynen, yukarıdan): Panel, Site Kurulum Sihirbazı, Tanımlar (>), Kişiler, Daireler, Toplu Borçlandırma, Otomatik Borçlandırma, Banka İşlemleri (>), Şirketler, Hukuki Takip (>), Giderler (>), Demirbaş (>) (alt kısımda daha fazlası var).
- Üst kart: "Site Kurulumunuz Devam Ediyor", "%20 kuruldu". Tamamlanmamış adımlar: Adım 2 — Banka Kasası (aktif); Adım 3 Blok ve Daire, Adım 4 Kişiler, Adım 5 Hesap Hareketleri kilitli ("önce Adım 2"). Düğmeler: "Kaldığın yerden devam et", "Kurulumu bitir".
- Kartlar: "Özet Mali Durum": Borçlandırma Tutarı (Kasım 2026), Tahsilat (Kasım 2026), Borçlarım, Alacaklarım (hepsi 0,00 TL). "Kasalar" toplam 0,00 TL, listede "Sanal Pos 0,00 TL" (varsayılan sanal pos kasası → online tahsilat altyapısı).
- Alt: "Takvim" bölümü başlığı görünüyor, sağında mor düğme (yazı kesik).
- UX: yoğun menü, koyu yan menü; kilitli adımlar sıra zorunluluğu yaratıyor (kullanıcıyı yavaşlatabilir (tahmin)).

### 12.06.58 — Tanımlar > Bloklar
- Sayfa: /Administration/SiteBlock. Tanımlar alt menüsü (aynen): Bloklar, Borç Türleri, Aidat Tipleri, Kasalar, Personeller, Tesisler, Mesaj Şablonları, Ödeme Kaynağı. Altında: Kişiler, Daireler, Toplu Borçlandırma.
- Filtre: Blok Adı, durum (Aktif), "Arama"; düğme "Yeni Blok Ekle".
- Sütunlar: Sıra, Blok, Daire, Doluluk, Düzenle, Aktif/Pasif. Sayfalama 200 satır, "Sonuç yok".
- UX: blok başına doluluk göstergesi var; ızgara (grid) tipi klasik masaüstü arayüz. "Tesisler" (ortak alan/rezervasyon (tahmin)) ve "Mesaj Şablonları" ayrı tanım olarak sunulmuş.

### 12.07.00 — Kişiler
- Sayfa: /Administration/ApartmentResident. Üst bar: hamburger, "Hızlı Erişim" (açılır), arama simgesi; sağda "Destek" (turuncu), "Hemen Süreyi Uzat", "SMS Satın Al" (yeşil), zil, site adı açılır menüsü. Breadcrumb: çimen apt > Kişiler.
- Düğme: "Kişi Ekle". Filtreler: Ad, Soyad, Tüm Daireler, Telefon, durum (Güncel), onay kutusu "Sadece Borçlular", "Arama".
- Menü: "İşlemler" (açılır). Sütunlar: seçim kutusu, Sıra, Muhasebe Kod, İsim Soyisim, E-Mail, Telefon, Daireler, Üyelik, Bakiye, İŞL., Aktif/Pasif, Excel. Alt düğme: "E-Posta Ekstre Gönder".
- Gözlem: kişi bazında muhasebe kodu (muhasebe entegrasyon/dışa aktarım odaklı (tahmin)), "Üyelik" sütunu (sakin portal üyeliği (tahmin)). "Hemen Süreyi Uzat" üst barda → deneme/abonelik süresi sınırlı ve sürekli hatırlatılıyor; fiyat sayfası bu görsellerde yok.

### 12.07.04 — Daireler
- Sayfa: /Administration/Apartment. Düğme: "Yeni Daire Ekle".
- Filtreler: Blok Seçin, Daire No, İsim Soyisim, "Sadece Borçlular", durum (Güncel), "Arama". İkinci kart: dönem Ay (Kasım) / Yıl (2026), "Sadece Borçlular", "Yazdır" (açılır).
- Sütunlar: Sıra, Blok, Daire No, Mal Sahibi, Kiracı, Kat, m², Durumu, Bakiye, Dışarıya Aktar, Düzenle, Aktif/Pasif.
- Gözlem: mal sahibi ve kiracı ayrı sütun; m² alanı → arsa payı/m² bazlı dağıtım olasılığı (tahmin). Dönem bazlı bakiye filtresi var.

### 12.07.06 — Toplu Borçlandırma
- Sayfa: /Administration/TotalDebiting. Filtre: Borç Türü + "Arama"; düğme "Yeni Toplu Borç Ekle".
- Sütunlar: Sıra, Borç Tarihi, Borç Türü, Borç Dağıtım Şekli, Açıklama, Tutar, Dışarıya Aktar, Sil.
- Gözlem: "Borç Dağıtım Şekli" sütunu, dağıtım yöntemi seçimi var (hangi yöntemler: görünmüyor). Yeni borç ekleme penceresi görülmedi.

### 12.07.08 — Otomatik Borçlandırma
- Sayfa: /Administration/ScheduleDebiting. Filtre: "Sadece Aktifler" + "Arama". Düğmeler: "İşlem Geçmişi", "Yeni Borç Emri Ekle".
- Sütunlar: Sıra, Borç Türü, Borç, Borç Dağıtım Şekli, Borç Günü, Son Ödeme Tarihi, Bitiş Tarihi, Emir Tarihi, Son Çal.Tar., Aktif/Pasif, Düzenle. Yükleme animasyonu görünüyor.
- Gözlem: "borç emri" (zamanlanmış tekrar eden borç) + çalışma geçmişi; aylık aidat otomasyonunun çekirdeği. Bu, standart kural tabanlı otomasyon; AI değil.

### 12.07.14 — Şirketler
- Sayfa: /Administration/Supplier (breadcrumb "Şirket Yönetimi"). Filtre: Ülke Seçiniz, Şehir Seçiniz, Şirket Adı, "Arama"; düğme "Yeni Şirket Ekle".
- Sütunlar: Sıra, Muhasebe Kod, Şirket Adı, Şehir, Telefon, E-Mail, Bakiye, Düzenle, Aktif/Pasif.
- Gözlem: tedarikçi/firma carisi, bakiyeli. Muhasebe kodu burada da var.

### 12.07.18 — İş Takibi – Site Talepleri
- Sayfa: /Administration/Ticket?scope=1. Düğme: "Yeni Kayıt". Filtre: Kayıt No (örnek 128), Durum (Kapanmamış Kayıtlar), "Ara".
- Sütunlar: Kayıt No, Konu, Kategori, Durum, Öncelik, Atanan, Oluşturan, Oluşturma, Detay.
- Gözlem: talep/arıza takibi (ticket), atama + öncelik + kategori var. Sol menüde bu sayfaya karşılık gelen öğe bu görüntüde ayrı görünmüyor (menünün alt kısmında olabilir (tahmin)).

### 12.07.36 — SMS Satın Al (fiyat ekranı)
- Sayfa: /Administration/Buy/BuySMS. Breadcrumb: Genel Görünüm > SMS Satın Al. Menüde ek olarak görünen: Giderler (>), Demirbaş (>), Ek Gelirler.
- Not: "Fiyatlarımıza ÖİV ve KDV dahildir."
- Yurt içi SMS paketleri (hepsi son kullanma 27.05.2027, yani ~6 ay geçerli):
  | Paket | Fiyat | SMS başı (hesap) |
  |---|---|---|
  | 500 SMS | 270 TL | 0,54 TL |
  | 1.000 SMS | 500 TL | 0,50 TL |
  | 5.000 SMS | 1.470 TL | 0,294 TL |
  | 10.000 SMS | 2.295 TL | 0,2295 TL |
  | 50.000 SMS | 10.930 TL | 0,2186 TL |
  | 100.000 SMS | 20.250 TL | 0,2025 TL |
- Yurtdışı SMS Paketleri: aşağı ok ile açılır bölüm.
- Sağ kart "SMS Bilgi": Son Kullanma Tarihi 27.05.2027, Toplam Tutar 0 TL, "SMS satış sözleşmesini okudum, kabul ediyorum" onay kutusu, "Ödeme Yap".
- Alt form: İsim Soyisim, Kart Numarası (VISA/MasterCard simgeleri), Son Kullanma Tarihi (Ay/Yıl), Güvenlik Kodu CVC.
- Gözlem: SMS ayrı ürün, ön ödemeli kredi, son kullanma tarihli (kullanılmayan kredi yanabilir). Kart bilgisi aynı sayfada girilir. SMS başı birim fiyat hesabı tarafımızdan yapıldı (fiyat/adet).

---

## Menü ağacı (görünen kadarıyla)
- Panel
- Site Kurulum Sihirbazı
- Tanımlar > Bloklar, Borç Türleri, Aidat Tipleri, Kasalar, Personeller, Tesisler, Mesaj Şablonları, Ödeme Kaynağı
- Kişiler
- Daireler
- Toplu Borçlandırma
- Otomatik Borçlandırma (+ İşlem Geçmişi)
- Banka İşlemleri > (alt öğeler görünmedi)
- Şirketler
- Hukuki Takip > (alt öğeler görünmedi)
- Giderler > (alt öğeler görünmedi)
- Demirbaş > (alt öğeler görünmedi)
- Ek Gelirler (altında daha fazla öğe olabilir (tahmin))
- Üst bar: Hızlı Erişim, arama, Destek, Hemen Süreyi Uzat, SMS Satın Al, bildirim zili, site menüsü
- İş Takibi – Site Talepleri (menü konumu görünmedi)

## Özellik listesi (modül bazında)
- Kurulum: 5 adımlı sihirbaz (site, banka kasası, blok/daire, kişiler, hesap hareketleri); ilerleme yüzdesi.
- Tanımlar: blok, borç türü, aidat tipi, kasa, personel, tesis, mesaj şablonu, ödeme kaynağı.
- Kişi/Daire: mal sahibi/kiracı, m², kat, doluluk, bakiye, Excel dışa aktarım, e-posta ekstre gönderimi, muhasebe kodu.
- Borçlandırma: toplu borç, otomatik (zamanlanmış) borç emri, dağıtım şekli seçimi.
- Finans: kasalar (varsayılan "Sanal Pos"), banka işlemleri, şirketler/tedarikçi cari, giderler, ek gelirler, demirbaş.
- Hukuk: "Hukuki Takip" modülü (içeriği görülmedi).
- Talep: iş takibi/ticket (kategori, öncelik, atama).
- İletişim: SMS (ön ödemeli paket), e-posta ekstre, mesaj şablonları.
- Çoklu site, siteye katılma.

## AI özellikleri
- ApartSoft panelinde AI ekranı/özelliği **görülmedi** (13 görselin hiçbirinde).
- Rakip sinyal (ApartSoft değil): Apsiyon "ADA" yapay zekâ asistanı — çağrı merkezi, sesli arama, WhatsApp, e-posta yanıtı, 90+ dil, belge tanıma (İris), toplantı notları, veri stüdyosu. Yalnızca pazarlama sayfasından; ürün içi derinliği doğrulanmadı.

## Fiyatlandırma
- Abonelik fiyatı görsellerde YOK. Üst barda "Hemen Süreyi Uzat" (deneme/abonelik süresi sınırlı) var; plan/limit bilgisi görülmedi.
- SMS: yukarıdaki tablo (KDV+ÖİV dahil, 6 ay geçerli, 0,20-0,54 TL/SMS aralığı).
- Fiyat, plan ve daire sınırı için ApartSoft fiyat sayfası ayrıca bakılmalı (bu ekranlardan çıkarılamaz).

## Güçlü yönler
- Eksiksiz muhasebe odaklı omurga: borç türü, aidat tipi, cari, gider, ek gelir, demirbaş, hukuki takip tek menüde.
- Zamanlanmış otomatik borçlandırma + işlem geçmişi.
- Sanal pos kasası varsayılan geliyor: online tahsilat baştan hazır.
- Mal sahibi/kiracı ayrımı, m² alanı, doluluk.
- Ticket (iş takibi) modülü, atama/öncelik ile.
- Kayıtta SMS doğrulaması, çoklu site ve siteye katılma.

## Zayıf yönler / boşluklar
- AI özelliği görülmedi; otomasyon kural tabanlı.
- Eski tip ızgara/masaüstü arayüz, yoğun menü, çok sayıda 200'lük sayfalı tablo; mobil uyumluluk görülmedi (tahmin: zayıf).
- Kurulum sihirbazı sıralı ve kilitli: veri taşıma (Excel/içe aktarma) bu ekranlarda gösterilmedi; "Hesap Hareketleri" adımı manuel görünüyor (tahmin).
- SMS ayrı ücretli ve son kullanma tarihli; gizli maliyet algısı (SMS başı 0,20-0,54 TL).
- Üst barda sürekli "Hemen Süreyi Uzat / SMS Satın Al" satış baskısı.
- Fiyat şeffaf görünmüyor (en azından panelde).
- Hukuk modülü adı var ama derinliği (KMK uyumu, ihtar, icra, toplantı tutanağı) doğrulanmadı.
- Boş durum ekranları yönlendirme/örnek içermiyor ("Sonuç yok" dışında yardım yok).
