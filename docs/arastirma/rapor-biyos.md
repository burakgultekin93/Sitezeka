# Biyos — ekran analizi (G-51b)

Kaynak: Burak'ın sahte site ("ÇİMEN APT") ile açtığı Biyos hesabından 11 ekran görüntüsü, 28.11.2026, `docs/arastirma/biyos/`. Adres: app.biyos.net/25051/...
Kural: kişi adı/telefon/e-posta rapora yazılmadı. Görünmeyen şeyler "(tahmin)" ile işaretli. Tüm paneller boş (yeni hesap); ücretsiz (kısıtlı) plan üzerinde, sağ üstte "Yükseltin" düğmesi var.

Ek gözlem: para birimi simgesi tüm ekranlarda "$" görünüyor (0,00 $), oysa kasa simgesi ₺ → para birimi varsayılanı/yerelleştirme hatası olabilir (tahmin, doğrulanmalı).

---

### 11.23.10 — Genel Bakış + "Hoşgeldiniz!" blok/daire sihirbazı (modal)
- Sayfa: app.biyos.net/25051 (Genel Bakış). Sol menü: site adı kutusu "ÇİMEN APT"; Genel Bakış, Aidatlar, Giderler, Hesaplar, Kasa, Banka, Yönetim, Raporlar. Üst: hamburger, "Hesap ara" kutusu, "Yükseltin" (altın), zil, profil.
- Modal: "İlk olarak blok ve dairelerinizi oluşturmalısınız. Blok ve daire sayınızı girin, biyos sizin için oluştursun:" Alanlar: Blok Sayısı (açılır, 1), Daire Sayısı. Düğme: "Daireleri Oluştur".
- Arkada: yeşil bildirim ("Apartmanınız başarı ile oluşturuldu..."), "Tahsil Edilecekler", "Ödenecekler" kartları, 4 kısayol kartı, "Kasa ve Bankalar", "Banka Entegrasyonu".
- Sağ panel "Başlarken" (6 adım): 1 Blok ve daireleri oluşturun, 2 Kat maliki ve kiracılarınızı tanımlayın, 3 İlk aidat/borç kayıtlarınızı oluşturun, 4 İlk tahsilatınızı kaydedin, 5 İlk gider kaydınızı oluşturun, 6 Online tahsilatı aktif edin. Ödül: "Adımları tamamlayın anında 500 SMS kredisi kazanın!"
- UX: çok hızlı başlangıç: yalnızca sayı girip daireleri otomatik üretiyor (ApartSoft'taki 5 adımlı formdan çok daha kısa). Oyunlaştırma (checklist + SMS ödülü).

### 11.23.42 — Genel Bakış (kurulum sonrası)
- Bildirim: "3 blok ve 28 daire başarı ile oluşturuldu".
- "Tahsil Edilecekler": 0 $ / 0 Hesap; kırılım: Vadesi Gelmemiş, Son Gün, Geciken. "Ödenecekler": 0 $ / 0 Tedarikçi; kırılım: Vadesi Gelmemiş, Bugün Ödenecek, Geciken.
- Kısayol kartları: Destek Talepleri (/0), Tekrarlama Görevi (/0), Online Tahsilatlar (0), Yazdırılacak Makbuz (0).
- "Kasa ve Bankalar": Nakit Kasası 0 $. "Banka Entegrasyonu": "Banka hesabınızı Biyos'a bağlayın" + "Entegrasyon Ekle" düğmesi.
- UX: tek bakışta alacak/borç yaşlandırması (vade durumuna göre renk: mavi/turuncu/kırmızı); modern, sade, açık renk.

### 11.23.55 — "Oluşturma şeklini seçiniz" (hesap oluşturma modal)
- Seçenekler: "Toplu Hesap Sihirbazı", "Excelden Aktar". Düğme: "Vazgeç".
- Gözlem: Excel ile içe aktarma ilk ekrandan bulunabilir; veri taşıma kolaylığı rakibin güçlü yanı. Şablon/AI eşleştirme görünmüyor.

### 11.24.19 — Hesaplar > Toplu Hesap Ekle
- Sayfa: /hesaplar/toplu. Düğmeler: "Vazgeç", "Detaylı Görünüm" (kırmızı), "Hesapları Kaydet" (yeşil).
- Tablo: Blok, No, "Kat Maliki" grubu (Adı Soyadı, Açılış Bakiyesi [Yok/borç seçimi + tutar], Vadesi), "Kiracı" grubu (Adı Soyadı, Açılış Bakiyesi, Vadesi). Satırlar: blok b (01-08), a1 (01...) vb.
- Gözlem: excel benzeri toplu giriş ızgarası; açılış bakiyesi ve vade baştan girilebiliyor. Blok adları otomatik küçük harf kodlu (b, a1, a2) — kullanıcıya anlamlı ad üretmiyor.

### 11.24.28 — Hesaplar
- Sayfa: /hesaplar. Bildirim: "Toplu hesap ekleme işlemi yapıldı. Toplamda 0 kat maliki ve 0 kiracı oluşturuldu." (boş kayıt kaydedilmiş).
- Araçlar: görünüm düğmesi (liste), sekmeler "Borçlular", "Alacaklılar", "Süz" (filtre); düğmeler "Toplu Hesap Ekle", "Hesap Ekle" (açılır).
- Sütunlar: Hesap Adı, Hesap Tipi, Daire (sıralanabilir), Telefon, Bakiye. Boş durum: "Kayıt bulunamadı." Alt: "Tüm Kayıtlar" (açılır), "Dışa Aktar".
- Gözlem: "Hesap" modeli (kişi+cari birleşik); borçlu/alacaklı hızlı ayrımı.

### 11.24.44 — Kasa ve Bankalar + "Banka Hareketlerinizi Biyos'ta Görüntüleyin" (yükseltme modalı)
- Modal metni: banka entegrasyonu servisleri ile Türkiye'deki tüm bankalar entegre; hareketler anında aktarılır. Düğme: "Hesabınızı Yükseltin"; bağlantı: "yada 14 gün ücretsiz deneyin".
- Gözlem: **banka entegrasyonu ücretli plana kilitli**, 14 günlük ücretsiz deneme var. Fiyat gösterilmedi. "Tüm bankalar" iddiası doğrulanmadı.

### 11.24.47 — Kasa ve Bankalar (modal kapalı)
- Başlık: "Kasa ve Bankalar". Düğmeler: "Süz", "Banka Entegrasyonu" (kırmızı, vurgulu), "Kasa Ekle", "Banka Ekle". Sütunlar: Kasa / Banka Adı, Bakiye. Satır: Nakit Kasası 0,00$; toplam 0,00 $. Alt: "Tüm Kayıtlar".
- Gözlem: kasa ve banka aynı listede; entegrasyon düğmesi dikkat çekici (satış kancası).

### 11.25.00 — Yönetim > Daireler
- Sayfa: /yonetim/daireler (menü "Yönetim" seçili; alt menü başlıkları görünmedi, yalnızca bu sayfa).
- Liste (kaydırılmış): seçim kutusu, blok (a1, a2), no (01..), daire tipi ("Standart Daireler"), "Kat Maliki Ata" ve "Kiracı Ata" düğmeleri her satırda.
- Gözlem: daire tipi/grup kavramı var (büyük/küçük daire gibi farklı aidat gruplarına temel (tahmin)); toplu seçim kutusu var (toplu işlem (tahmin)). Üst filtre/düğmeler kaydırma nedeniyle görünmüyor.

### 11.25.13 — Raporlar
- Sayfa: /raporlar. Yıldız (★) işaretli olanlar muhtemelen ücretli plana özel (tahmin; yıldız yükseltme rozeti gibi).
- **Finansal Raporlar:** Kasa - Banka Ekstresi, Hesap Ekstresi, Bilanço, İşletme Defteri; Tahsilatlar, Ödemeler, Alacak - Ödeme Raporu, Borç Durumu, Alacak Durumu; İcradakiler Listesi ★, Tahakkuk Listeleri ★, Gider Paylaşımları ★, Yönetim Faaliyet Raporu ★.
- **Yönetimsel Raporlar:** Daire Listesi, Hazirun Cetveli, Hane Bilgileri; Kullanıcı Giriş Bilgileri, Personeller; Demirbaşlar ★, Son Oturum Bilgileri.
- Gözlem: rapor kataloğu geniş ve hukuki/yasal çıktılar var: Hazirun Cetveli (genel kurul), İşletme Defteri, Yönetim Faaliyet Raporu, İcradakiler Listesi. Yıldızlı raporların ücretli olması freemium kapısı.

### 11.25.26 — Aidatlar
- Sayfa: /aidatlar. Sekmeler/filtre: liste düğmesi, "Ödenen", "Ödenmeyen", "Geciken", "Süz". Düğmeler: "Borç Ekle", "Toplu Borç Ekle", "Toplu Tahsilat Ekle".
- Boş durum: "Toplayacağınız aidatları veya diğer site gelirlerinizi ekleyin". Alt: "Tüm Kayıtlar", "Dışa Aktar".
- Gözlem: "Toplu Tahsilat Ekle" (banka/nakit tahsilatları toplu işleme) var; otomatik eşleştirme/AI görünmüyor. Aidat + diğer gelirler tek ekranda.

### 11.25.32 — Genel Bakış (kaydırılmış)
- 11.23.42 ile aynı içerik, aşağı kaydırılmış: Tahsil Edilecekler/Ödenecekler halkaları, 4 kısayol kartı, Kasa ve Bankalar (Nakit Kasası 0 $), Banka Entegrasyonu ("Entegrasyon Ekle"), Başlarken listesi (1. adım tamamlandı, üstü çizili), "BUGÜN / 28 Kasım 2026" bandı.
- Yeni bilgi yok; ek: "Başlarken" adımları ilerledikçe çizilerek ilerliyor.

---

## Menü ağacı
- Genel Bakış
- Aidatlar (Ödenen / Ödenmeyen / Geciken; Borç Ekle, Toplu Borç Ekle, Toplu Tahsilat Ekle)
- Giderler (içerik görülmedi)
- Hesaplar (Borçlular / Alacaklılar; Toplu Hesap Ekle, Hesap Ekle)
- Kasa, Banka (Kasa Ekle, Banka Ekle, Banka Entegrasyonu)
- Yönetim (> Daireler görüldü; diğer alt öğeler görülmedi)
- Raporlar (Finansal Raporlar, Yönetimsel Raporlar)
- Üst: site seçici (ÇİMEN APT), Hesap ara, Yükseltin, bildirim, profil
- Genel Bakış kısayolları: Destek Talepleri, Tekrarlama Görevi, Online Tahsilatlar, Yazdırılacak Makbuz

## Özellik listesi (modül bazında)
- Kurulum: blok/daire sayısıyla otomatik üretim; Toplu Hesap Sihirbazı; Excel'den aktarım; "Başlarken" checklist.
- Hesaplar: kat maliki/kiracı, açılış bakiyesi ve vade, borçlu/alacaklı filtresi, dışa aktarım.
- Aidat/Tahsilat: borç, toplu borç, toplu tahsilat, ödenen/ödenmeyen/geciken, makbuz (yazdırılacak makbuz sayacı), online tahsilat (kurulum adımı 6).
- Finans: kasa/banka, banka entegrasyonu (ücretli), ödenecekler/tedarikçi.
- Yönetim: daire tipleri, tekrarlama görevi, destek talepleri.
- Raporlar: yaklaşık 20 rapor (bilanço, işletme defteri, hazirun cetveli, yönetim faaliyet raporu, icradakiler, gider paylaşımları...), bazıları ★ (ücretli (tahmin)).
- Plan: ücretsiz + "Yükselt" + banka entegrasyonu için 14 gün deneme.

## AI özellikleri
- Görsellerde AI özelliği veya AI ifadesi **YOK**. Akıllı eşleştirme, AI asistan, otomatik özet, belge okuma görülmedi (görünmeyen alanlarda var olabilir (tahmin)).
- "Sihirbaz" ifadeleri kural tabanlı kurulum yardımcısı, AI değil.

## Fiyatlandırma
- Fiyat görsellerde YOK. Görülen: "Yükseltin" düğmesi (her ekranda), "14 gün ücretsiz deneyin" (banka entegrasyonu), "500 SMS kredisi" kurulum ödülü (SMS'in ayrı kredi olarak satıldığına işaret (tahmin)).
- Freemium görünümü: temel işlevler ücretsiz hesapta açık, banka entegrasyonu kilitli, ★ işaretli raporlar muhtemelen ücretli (tahmin).
- Kesin fiyat/limit için Biyos fiyat sayfası ayrıca bakılmalı (Burak'ın sohbetinde, derin araştırma).

## Güçlü yönler
- En hızlı kurulum: blok+daire sayısı gir, Excel'den aktar, 6 adımlık "Başlarken" listesi.
- Modern, sade, açık arayüz; sol menüde yalnızca 7 öğe; kolay öğrenilir.
- Açık yaşlandırma görünümü (vadesi gelmemiş / son gün / geciken) ana sayfada.
- Hukuki/yönetsel rapor kataloğu geniş (hazirun, işletme defteri, faaliyet raporu).
- Banka entegrasyonu ve online tahsilat vaadi; ücretsiz giriş ile düşük sürtünme.
- Oyunlaştırma (SMS ödülü) ve yükseltme akışı net.

## Zayıf yönler / boşluklar
- AI yok (görünen ekranlarda).
- Banka entegrasyonu ücretli plana kilitli; otomatik tahsilat eşleştirmesi (AI) yok (tahmin).
- Para birimi "$" görünümü: yerelleştirme tutarsız (doğrulanmalı).
- Blok adları otomatik "b, a1, a2" gibi kodlar; kullanıcı dostu değil; boş kaydı "0 kat maliki oluşturuldu" ile kaydetme (doğrulama zayıf).
- Hukuki takip (ihtar/icra) işlem modülü görülmedi, yalnızca "İcradakiler Listesi" raporu var; KMK'ya özgü hesap (gecikme tazminatı, dağıtım) görülmedi (tahmin).
- Toplantı/karar/hazirun üretimi dışında iletişim modülü (SMS/e-posta/WhatsApp şablonları) bu ekranlarda görünmüyor.
- Çoklu site / profesyonel yönetici paneli bu ekranlarda tek site seçicisinden ibaret (tahmin: sınırlı).
- Mobil uygulama ve sakin portalı görülmedi.
