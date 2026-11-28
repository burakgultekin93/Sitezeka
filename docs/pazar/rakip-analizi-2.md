# Rakip Analizi 2 — Ekran Envanteri Temelli Karşılaştırma (G-52)

Tarih: 28.11.2026 · Hazırlayan: pazarlama · Karar: Burak (Müdür aracılığıyla)
Kaynak: Burak'ın sahte "Çimen Apt" hesaplarıyla aldığı ekran görüntülerinden çıkarılan raporlar (docs/arastirma/rapor-yonetimcell-1.md, -2.md, rapor-apartmind.md, rapor-apartsoft.md, rapor-biyos.md; hepsi 28.11.2026). SiteZeka sütunu: docs/DEMO-NASIL.md, docs/gunluk/2026-11-29-demo-hazir.md, docs/pazar/demo-senaryosu.md, docs/arge/fikir-havuzu.md. Web araştırması yapılmadı.

Sınırlar (dürüstlük notu): Rakip hesapları boş/yeni hesaptı, bazı menülerin alt öğeleri açılmadı. "?" = görülmedi, yok demek DEĞİL. Apsiyon sütunu yalnız ana sayfa pazarlama vaadi (ürün içi doğrulanmadı). Yorumlar "TAHMİN" ile işaretli.

---

## 1. Yönetici özeti

1. Pazar katmanları: (a) olgun ve kapsamlı: Yönetimcell (2010'dan beri, tam resmî rapor + hukuk şablonu + SMS + banka + sakin portalı/kart ödemesi); (b) lider ama kapalı fiyatlı, AI vaadi öne çıkan: Apsiyon (ADA; yalnız vaat gördük); (c) modern/kolay ama dar: Biyos (hızlı kurulum, freemium); (d) muhasebe omurgalı, eski arayüz: ApartSoft; (e) AI merkezli ama çok yeni ve yarım: Apartmind (MindBOT/OYA; birçok ayar "yakında").
2. Burak'ın tespiti ekran verisiyle büyük ölçüde doğrulanıyor: Yönetimcell kapsam ve olgunlukta açık ara önde; diğerlerinde ya rapor/hukuk derinliği (Apartmind, ApartSoft) ya AI (Biyos, ApartSoft, Yönetimcell) ya da ikisi birden eksik.
3. Boşluk 1: Yönetimcell'de AI yok, hukuk statik (boş şablon; nisap hesabı yok), arayüz eski, dashboard pasif, boş durum yönlendirmesi yok.
4. Boşluk 2: AI'ı yapanlar (Apartmind) kapsamda zayıf; Apsiyon'un AI'ı çağrı/iletişim odaklı, muhasebe/hukuk kararını denetlemiyor görünüyor (TAHMİN, yalnız vaat).
5. Boşluk 3: Kimse "AI işi yapar, neden o sonucu bulduğunu söyler, insan onaylar" + "hukuki nisap hesabı" birleşimini göstermedi (SiteZeka'nın demoda en güçlü iki anı: banka eşleştirme gerekçesi ve genel kurul madde 4 RET).
6. SiteZeka bugün: 6 "vay be" anında rakipten ayrışıyor ama temel muhasebe/operasyon omurgasında Yönetimcell'in gerisinde: borçlandırma ekranı, kasa/tahsilat, rapor seti, SMS, Excel aktarım, giriş/roller yok.
7. Kazanma tezi: "Yönetimcell'in kapsamına paritede ol (P0), üstüne AI + doğrulanmış hukuk + şeffaf fiyat + kolay taşınma ekle." Yalnız AI ile girmek pazarda kalıcı değil; yalnız parite ile girmek ise gerekçesiz.
8. Önce hedef: profesyonel yönetim şirketleri (Kalevar çevresi); çünkü ay sonu iş yükü fazla, çok site, rapor/ihtar ihtiyacı yüksek, AI zamanı en çok orada kazandırır.
9. Fiyat: piyasada üç model var (sabit kademeli yıllık, bölüm başı aylık, freemium+kilit); fiyat kararı Burak'ındır (bölüm 3'te seçenekler).
10. En büyük risk: P0 listesi (10 madde, çoğu M-L) pilot öncesi kapanmazsa, Yönetimcell kullanıcısı demoyu beğenip yine de geçmez.

---

## 2. Özellik matrisi

Gösterim: ✅ var · ◐ kısmen · ❌ yok (görülen ekranda/menüde yok) · ? görülmedi.
Sütunlar: YC = Yönetimcell · AM = Apartmind · AS = ApartSoft · BY = Biyos · AP = Apsiyon (yalnız ana sayfa vaadi; "(v)" = vaat) · SZ = SiteZeka bugünkü demo.
SZ sütununda ❌ = demo belgelerinde yok. Açıklama sütunu kısa kanıttır.

### 2.1 Kayıt, kurulum, geçiş
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 1 | Ücretsiz deneme, kartsız | ✅ 30 gün | ✅ 1 ay, taahhütsüz | ◐ süre var, gün görülmedi | ◐ freemium + 14 gün (banka) | ? | ❌ | SZ yalnız yerel demo |
| 2 | Telefon + SMS/WhatsApp kodu ile kayıt | ✅ | ✅ | ✅ | ? | ? | ❌ | |
| 3 | Gerçek giriş, şifre, 2FA | ✅ SMS+şifre, cihaz hatırla | ◐ min 6 karakter, 2FA ?| ? | ? | ? | ❌ | pilot sınırı |
| 4 | Çoklu site (tek hesap) | ✅ | ? | ✅ siteye katıl | ◐ site seçici | ? | ❌ | |
| 5 | Kurulum sihirbazı / "Başlarken" listesi | ◐ 3 yollu kart | ◐ sayaç kartları, rehber yok | ✅ 5 adım, %'li | ✅ 6 adım + 500 SMS ödülü | ? | ❌ | |
| 6 | Örnek (sanal) veriyle hemen dene | ✅ "sanal üyeler yüklensin" | ❌ | ? | ? | ? | ◐ demo sahte veri, müşteri hesabına yüklenmiyor | |
| 7 | Blok/daire sayısı girip otomatik üretim | ◐ daire sayısı seçici | ◐ toplu başlangıç girişi | ◐ sihirbaz adım 3 | ✅ | ? | ❌ | |
| 8 | Excel (.xlsx) üye/daire aktarımı | ✅ şablon (hata mesajı belirsizdi) | ? | ? | ✅ | ? | ❌ | SZ yalnız CSV (banka) |
| 9 | Devir/açılış bakiyesi (malik ve kiracı ayrı) | ✅ | ◐ kasa başlangıç bakiyesi | ◐ adım 5 "hesap hareketleri" | ✅ vade ile | ? | ❌ | |
| 10 | Rakip programdan veri taşıma aracı | ? | ❌ (ücretli kurulum hizmeti var) | ? | ? | ? | ❌ | geçiş kampanyası YC'de ücret tarafında |
| 11 | İnsan destekli kurulum/asistan hizmeti | ? | ✅ ücretli | ? | ? | ? | ❌ | |
| 12 | Eğitim videosu, yardım, bilgi bankası | ✅ | ? | ? | ? | ✅ Akademi menüsü | ❌ | |
| 13 | Canlı destek / destek talebi | ✅ | ? | ◐ Destek düğmesi | ◐ destek talepleri | ? | ❌ | |
| 14 | PWA / mobil uyumlu web | ✅ PWA | ? | ? (TAHMİN zayıf) | ? | ? | ◐ sakin 390 px taşmıyor | |

### 2.2 Üye / cari / daire
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 15 | Malik ve kiracı ayrı cari | ✅ | ◐ rol + giriş/çıkış tarihi | ✅ ayrı sütun | ✅ | ? | ◐ malik var; kiracı carisi doğrulanmadı | |
| 16 | Daire kaydı (blok, kat, m², arsa payı) | ✅ | ◐ | ✅ kat, m² | ✅ daire tipi | ? | ✅ arsa payı | |
| 17 | Cari ekstre / hesap hareketi | ✅ | ? | ◐ e-posta ekstre | ✅ rapor | ? | ◐ bakiye sayfası | |
| 18 | Arama + borçlu filtresi | ✅ ad/TC/tel | ✅ | ✅ | ✅ | ? | ◐ | |
| 19 | Yaşlandırma (vadesi gelmemiş/son gün/geciken) | ◐ dönem/tarih esaslı | ◐ vadesi geçmiş KPI | ? | ✅ | ? | ◐ 16 gecikmiş | |
| 20 | Üye giriş/çıkış (taşınma) geçmişi | ? | ✅ | ? | ? | ? | ❌ | |
| 21 | TCKN toplu listesi | ✅ (KVKK riski TAHMİN) | ? | ? | ? | ? | ❌ bilerek | |
| 22 | İcradaki üye/borç işareti | ✅ | ❌ | ◐ Hukuki Takip | ✅ rapor | ? | ❌ | |

### 2.3 Borçlandırma
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 23 | Toplu borçlandırma (ekran) | ✅ | ✅ | ✅ | ✅ | ? | ◐ yalnız faturadan dağıtım | |
| 24 | Otomatik (tekrarlayan) aidat | ◐ ileri tarihli | ◐ kurulum hizmetinde | ✅ borç emri + geçmiş | ◐ tekrarlama görevi | ? | ❌ | |
| 25 | İleri tarihli borçlandırma | ✅ | ? | ◐ | ? | ? | ❌ | |
| 26 | Aidat grubu / daire tipi | ✅ | ◐ | ✅ aidat tipleri | ✅ daire tipi | ? | ❌ | |
| 27 | Borç türleri (aidat / yakıt / demirbaş) | ✅ | ◐ | ✅ | ◐ | ? | ✅ kalem bazlı bakiye | SZ güçlü anı |
| 28 | Daire başı sabit/farklı aidat | ✅ | ? | ? | ? | ? | ❌ | |
| 29 | Arsa payı ile dağıtım | ◐ arsa payı sütunu | ? | ◐ dağıtım şekli ? | ✅ gider paylaşımı ★ | ? | ✅ fatura dağıtımı | |
| 30 | m² ile dağıtım | ? | ? | ◐ m² alanı var | ? | ? | ❌ | |
| 31 | Kişi başı dağıtım | ? | ? | ? | ? | ? | ❌ | |
| 32 | Sayaç / yakıt dağıtımı | ◐ yakıt menüsü, sayaç akışı görülmedi | ? | ? | ? | ? | ❌ | fikir havuzunda (OCR) |
| 33 | Demirbaş borçlandırma ve tanımı | ✅ | ? | ✅ | ◐ rapor ★ | ? | ◐ kalem olarak | |
| 34 | Gecikme tazminatı hesabı (ana para/gecikme ayrı) | ✅ | ◐ ayar var | ? | ? | ? | ✅ gün bazlı, testli | hukuk onayı bekliyor |
| 35 | Avans (erken ödeme) | ✅ | ? | ? | ◐ negatif bakiye | ? | ❌ | |
| 36 | Mahsup (kalem sırası) | ◐ mahsup sütunu | ? | ? | ? | ? | ✅ sürükle-sırala | SZ farkı |
| 37 | Yapılandırma / taksit planı | ? | ? | ? | ? | ? | ❌ | kimse göstermedi |

### 2.4 Tahsilat, kasa, banka
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 38 | Elle tahsilat girişi + makbuz | ✅ | ? | ? | ✅ | ? | ❌ | |
| 39 | Toplu tahsilat | ◐ | ? | ? | ✅ | ? | ◐ banka toplu onay | |
| 40 | Banka hareketi dosyadan alma | ✅ Excel | ❌ | ? | ? | ? | ◐ yalnız CSV | |
| 41 | Banka entegrasyonu (otomatik) | ✅ | ❌ | ◐ menü var | ✅ ücretli | ? | ❌ | |
| 42 | Hareketi daireyle otomatik eşleştirme + güven skoru + neden | ◐ eşleşme kuyruğu | ❌ | ? | ❌ | ? | ✅ 131/200 | SZ'nin ana farkı |
| 43 | Kredi kartı / sanal POS tahsilatı | ✅ | ❌ | ✅ sanal pos kasası | ◐ kurulum adımı | ? | ❌ | |
| 44 | Sakin ödeme bildirimi onayı | ? | ? | ? | ? | ? | ◐ "yakında" | |
| 45 | Harici (aidat dışı) gelir | ✅ | ✅ sair gelir | ✅ ek gelir | ✅ | ? | ❌ | |
| 46 | Çoklu kasa/banka hesabı | ✅ | ✅ | ✅ | ✅ | ? | ◐ | |
| 47 | Kasalar arası virman | ✅ | ✅ | ? | ? | ? | ❌ | |
| 48 | Kasa defteri / yürüyen bakiye | ✅ | ✅ | ? | ✅ | ? | ❌ | |
| 49 | EFT/havale talimat oluşturma | ✅ | ? | ? | ? | ? | ❌ | |

### 2.5 Gider
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 50 | Gider girişi (kısmi ödeme) | ✅ | ✅ ödenen/kalan | ✅ | ✅ | ? | ◐ fatura ile | |
| 51 | Fotoğraf/PDF'ten fatura okuma | ❌ | ❌ görsel reddediliyor | ? | ? | ✅(v) İris belge tanıma | ◐ DEMO_MODE hazır cevap | gerçek OCR yok |
| 52 | Dağıtım önizleme + sarı (emin değil) uyarı | ❌ | ❌ | ? | ? | ? | ✅ | SZ farkı |
| 53 | Firma/tedarikçi cari | ✅ | ? | ✅ | ✅ | ? | ◐ | |
| 54 | Personel ödeme/borç | ✅ | ? | ✅ | ◐ rapor | ? | ❌ | |
| 55 | Gider grubu/tanımı | ✅ | ◐ kategori | ? | ? | ? | ◐ tür | |
| 56 | Ödenecekler / ileri tarihli borç listesi | ✅ | ◐ | ? | ✅ | ? | ❌ | |
| 57 | Mükerrer/anomali uyarısı | ? | ? | ? | ? | ? | ❌ | fikir havuzu |

### 2.6 Raporlar
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 58 | Genel durum / özet | ✅ | ✅ KPI | ? | ✅ | ? | ◐ panel | |
| 59 | Tahsilat raporu | ✅ | ◐ | ? | ✅ | ? | ❌ | |
| 60 | Gider raporu (detay, grup) | ✅ | ◐ | ? | ✅ | ? | ❌ | |
| 61 | Gelir-gider raporu / dönemsel | ✅ | ✅ | ? | ◐ | ? | ❌ | |
| 62 | Mizan (genel kurul raporu) | ✅ | ❌ | ? | ? | ? | ❌ | |
| 63 | İşletme defteri | ✅ | ◐ "kayıt bekliyor" | ? | ✅ | ? | ❌ | |
| 64 | Bilanço (genel/günlük/aylık) | ✅ | ❌ | ? | ✅ | ? | ❌ | |
| 65 | Bütçe raporu | ✅ | ◐ "hazır değil" | ? | ? | ? | ❌ | |
| 66 | İşletme projesi | ✅ | ❌ | ? | ? | ? | ❌ | |
| 67 | Denetim raporu | ✅ | ◐ denetçi kaydı kontrolü | ? | ? | ? | ❌ | |
| 68 | Yönetim faaliyet raporu | ? | ? | ? | ✅ ★ | ? | ❌ | |
| 69 | Kurul / taşınmaz / üye / kullanıcı raporları | ✅ menü | ? | ? | ✅ (daire listesi, kullanıcı girişleri) | ? | ❌ | |
| 70 | Muhasebe tahakkuk fişi / muhasebe kodu | ✅ | ? | ✅ kod | ? | ? | ❌ | |
| 71 | Dosya/belge arşivi | ✅ | ? | ? | ? | ? | ❌ | |
| 72 | Rapor PDF/Excel/e-posta çıktısı | ✅ | ? | ✅ Excel | ✅ dışa aktar | ? | ◐ yalnız genel kurul .docx | rapor indirme yok |
| 73 | Uyarı/kontrol listesi (eksik belge, denetçi, borç) | ◐ pasif | ✅ | ? | ◐ | ? | ✅ panel + takvim | |

### 2.7 İletişim
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 74 | Toplu SMS (parametreli, hazır mesaj) | ✅ | ✅ toplu mesaj | ✅ şablon | ◐ SMS kredisi | ? | ❌ | |
| 75 | Toplu e-posta (ekstre/borç dökümü) | ✅ | ? | ✅ e-posta ekstre | ? | ✅(v) | ❌ | |
| 76 | WhatsApp | ❌ | ✅ Business API | ? | ? | ✅(v) | ❌ | |
| 77 | Borç hatırlatma (toplu) | ✅ | ? | ? | ? | ? | ◐ AI taslak üretir, göndermez | |
| 78 | Kiracı borcunu malike bildir | ✅ | ? | ? | ? | ? | ❌ | |
| 79 | İleri tarihli gönderim | ✅ | ? | ? | ? | ? | ❌ | |
| 80 | Sakin davet/şifre gönderimi | ✅ | ◐ erişim bağlantısı | ? | ? | ? | ❌ | |
| 81 | Duyuru | ◐ web sitesi modülü | ? | ? | ? | ? | ❌ | |
| 82 | SMS kredi/paket modeli | ✅ 90 hediye SMS | ◐ | ✅ paketli, son kullanma | ◐ 500 SMS ödülü | ? | ❌ | fiyat bölüm 3 |

### 2.8 Hukuk ve genel kurul
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 83 | Toplu tebligat / ihtar | ✅ | ? | ◐ Hukuki Takip | ❌ | ? | ❌ | |
| 84 | İcra üye/dosya takibi (avukat bazlı) | ✅ | ❌ | ◐ | ◐ rapor | ? | ❌ | |
| 85 | Genel kurul çağrısı | ✅ boşluklu şablon | ? | ? | ? | ? | ✅ taslak .docx | |
| 86 | Hazirun cetveli | ✅ arsa payı 0,00 görüldü | ? | ? | ✅ | ? | ✅ nisap dahil | |
| 87 | Vekaletname | ✅ statik | ? | ? | ? | ? | ◐ avukat sorusu bekliyor | |
| 88 | Oylama + nisap hesabı (sayı + arsa payı) | ❌ | ❌ | ? | ❌ | ? | ✅ madde 4 RET anı | SZ'nin en güçlü anı |
| 89 | Karar defteri | ✅ | ? | ? | ? | ? | ✅ .docx | |
| 90 | Toplantı tutanağı | ? | ? | ? | ? | ✅(v) AI toplantı notları | ✅ taslak | |
| 91 | Antetli evrak, adres etiketi | ✅ | ? | ? | ? | ? | ❌ | |
| 92 | Hukuk bilgi bankası / örnek yazışma | ✅ statik, tekrarlı kayıt | ◐ OYA mevzuat sohbeti | ? | ? | ? | ❌ | |
| 93 | Yasal bakım/yükümlülük takvimi | ❌ | ◐ kontrol kartları | ? | ◐ tekrarlama görevi | ? | ✅ (periyotlar DOĞRULANMADI) | |
| 94 | Yönetim dönemi, kurul, denetçi kaydı | ◐ denetçi kullanıcısı | ✅ | ? | ? | ? | ❌ | |
| 95 | Hukuki çıktıda "taslak / doğrulanmadı" şeffaflığı | ❌ | ◐ ayrı AI açık rızası | ? | ? | ? | ✅ | güven farkı |

### 2.9 Sakin, mobil, operasyon
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 96 | Sakin portalı (borç sorgu) | ✅ ortak il haritalı portal | ◐ erişim bağlantısı | ◐ üyelik sütunu | ❌ | ? | ✅ /sakin | |
| 97 | "Paranız nereye gitti" şeffaflık | ❌ | ❌ | ❌ | ❌ | ? | ✅ | SZ farkı |
| 98 | Mobil uygulama | ✅ | ◐ sözleşmede | ? | ❌ | ? | ❌ | |
| 99 | Site web sitesi | ✅ ücretli | ? | ? | ? | ? | ❌ | |
| 100 | Talep/arıza/iş takibi | ◐ menü, içerik görülmedi | ❌ | ✅ | ✅ | ? | ❌ | |
| 101 | Ajanda / not / takvim | ✅ | ? | ? | ◐ | ? | ◐ yükümlülük takvimi | |
| 102 | Rezervasyon (tesis) | ? | ? | ◐ Tesisler tanımı | ? | ✅(v) kart/QR | ❌ | |
| 103 | Güvenlik / tur / plaka tanıma | ◐ reklam + güvenlik kullanıcısı | ? | ? | ? | ✅(v) tur kontrol | ❌ | |
| 104 | Roller/yetki (kurul, denetçi, güvenlik) | ✅ | ◐ SiteOwner | ? | ◐ | ? | ❌ | |
| 105 | Denetim izi / log | ✅ kullanıcı raporu | ✅ sohbet geçmişi | ? | ✅ son oturum | ? | ◐ söylem düzeyinde | |
| 106 | Profesyonel yönetim firması modu | ✅ ayrı kayıt tipi | ? | ◐ yönetim şirketi alanı | ◐ | ✅(v) ApsiyonBulur (pazar yeri) | ❌ | |
| 107 | Muhasebe yazılımı entegrasyonu | ◐ fiş | ? | ◐ kod | ? | ? | ❌ | |
| 108 | Banka ortaklığı kampanyası | ✅ Yapı Kredi 24 ay | ? | ? | ? | ? | ❌ | |

### 2.10 Yapay zekâ
| # | Özellik | YC | AM | AS | BY | AP | SZ | Not |
|---|---|---|---|---|---|---|---|---|
| 109 | Sohbet asistanı (veri soruları) | ❌ | ✅ MindBOT / OYA | ❌ | ❌ | ✅(v) ADA | ◐ hazır cevaplı | gerçek Claude yok |
| 110 | Komut ile işlem (her ekrandan) | ❌ | ◐ yanıt doğrulanamadı | ❌ | ❌ | ? | ◐ taslak üretir | |
| 111 | Mevzuat soru-cevap | ❌ statik | ◐ OYA | ❌ | ❌ | ? | ◐ | kalite doğrulanmadı |
| 112 | AI belge/fatura okuma | ❌ | ❌ | ❌ | ❌ | ✅(v) | ◐ demo | |
| 113 | AI banka eşleştirme | ❌ | ❌ | ❌ | ❌ | ? | ✅ | |
| 114 | Çağrı merkezi / sesli arama / 90+ dil | ❌ | ❌ | ❌ | ❌ | ✅(v) | ❌ | |
| 115 | AI toplantı özeti | ❌ | ❌ | ❌ | ❌ | ✅(v) | ◐ tutanak taslağı | |
| 116 | "Neden" açıklaması, güven skoru, onay kuyruğu | ❌ | ◐ iş listesi | ❌ | ❌ | ? | ✅ | |
| 117 | AI için ayrı KVKK/açık rıza, isim maskeleme | ❌ | ✅ açık rıza | ❌ | ❌ | ? | ◐ isim AI'ya gitmez | |
| 118 | AI kullanım ücreti | — | kredi (TL/mesaj) | — | — | ? | belirsiz | bölüm 3 |

Matris özeti (TAHMİN, yüzde değil sayım): SZ'nin "✅" aldığı yer az (yaklaşık 20 satır) ama bunların çoğu Yönetimcell'de ❌/statik olan satırlar (AI, nisap, açıklama, şeffaflık). Yönetimcell'in ✅ aldığı satırların yarıdan fazlasında SZ ❌.

---

## 3. Fiyatlandırma karşılaştırması

| Ürün | Görülen fiyat / koşul | Kaynak (28.11.2026) | Not |
|---|---|---|---|
| Yönetimcell | 8-30 üye, 1 yıl: 7.078,80 ₺ (+90 hediye SMS); KDV durumu ekranda yazmıyor (5.899 ₺ + %20 KDV olması muhtemel, TAHMİN). Web sitesi: 7.000 ₺ + KDV (8.400 ₺); ikisi birlikte 15.478,80 ₺. Yıllık peşin, kart ile öde. Diğer üye aralıklarının fiyatı görülmedi. | Yönetimcell panel, satın alma ekranı | Bizim hesap: 30 daire için yaklaşık 19,7 ₺/daire/ay; 8 daire için 73,8 ₺/daire/ay (kademe tabanı). |
| Yönetimcell deneme/kampanya | 30 gün ücretsiz, kartsız. Banka işbirliği: 24 ay ücretsiz (Yapı Kredi hesabına taşıyan yönetimler); yeni projeler: 3 yıl taahhütle ilk yıl ücretsiz; rakipten geçiş: sözleşme bitene kadar ücretsiz; yeni kurulan profesyonel yönetim firmaları 6 ay, diğer profesyonel firmalar 3 ay ücretsiz; "Tavsiye Et Kazan" (koşul görülmedi). | Kampanyalar sayfası | Geçiş engelini kampanyayla kırıyor; en agresif rakip tarafı bu. |
| Apartmind | BB başına 10 ₺/ay, 1-500 BB (KDV belirtilmemiş); 1 ay ücretsiz, kartsız, taahhütsüz. İlk Kurulum Hizmeti ücretli (yıllık pakette hediye), Asistan Hizmeti ücretli (tutarlar görülmedi). AI (OYA) kullanıma göre kredi/TL, mesaj başı "Ücret (TL)". | Apartmind kayıt ekranı | Bizim hesap: 8 BB 80 ₺/ay (960 ₺/yıl); 30 BB 300 ₺/ay (3.600 ₺/yıl); 48 BB 480 ₺/ay (5.760 ₺/yıl); 70 BB 700 ₺/ay (8.400 ₺/yıl). AI kredisi hariç. |
| ApartSoft | Abonelik fiyatı görülmedi; üst barda "Hemen Süreyi Uzat". SMS (ön ödemeli, ÖİV+KDV dahil, 6 ay geçerli): 500 SMS 270 ₺; 1.000: 500 ₺; 5.000: 1.470 ₺; 10.000: 2.295 ₺; 50.000: 10.930 ₺; 100.000: 20.250 ₺. | ApartSoft SMS Satın Al ekranı | SMS birim fiyatı (bizim hesap): 0,54 ile 0,20 ₺ arası. Kullanılmayan kredi son kullanma tarihinde yanabilir. |
| Biyos | Fiyat görülmedi. Ücretsiz hesap + "Yükseltin"; banka entegrasyonu için 14 gün ücretsiz deneme; ★ işaretli raporlar muhtemelen ücretli (TAHMİN); kurulum görevleri tamamlanınca 500 SMS kredisi hediye. | Biyos panel | Freemium + özellik kilidi. |
| Apsiyon | Fiyat açık değil (bu setteki ana sayfada fiyat yok). | Apsiyon ana sayfa | Kampanyalar menüsü var. |
| Önceki çıpa | Yönetimcell kullanıcısı (Kalevar) yılda yaklaşık 10.000 ₺ ödüyor ve normal buluyor. | proje bağlamı | Bu analizde yeni ekranla (7.078,80 ₺) çelişmiyor; aralık 8-30 üye kademesine uyuyor olabilir, doğrulanmadı. |

Modellerin artı/eksisi:
| Model (kim) | Artı | Eksi |
|---|---|---|
| Kademeli sabit yıllık (Yönetimcell) | Yönetici bütçesi öngörülebilir; tek fatura; peşin nakit akışı | Kademe sınırında sıçrama; peşin ödeme itirazı; küçük apartman için görece pahalı olabilir |
| Bölüm başı aylık (Apartmind) | Şeffaf, küçük apartmana ucuz, büyümeyle orantılı | Büyük sitede yüksek; ek kalemler (AI kredisi, kurulum, asistan) toplamı belirsizleştiriyor; gelir tahmini zor |
| Freemium + kilitli özellik (Biyos) | En düşük giriş sürtünmesi, hızlı yayılım | Ücretsiz kullanıcı maliyeti; hangi özelliğin kilitleneceği güveni zedeler; dönüşüm oranı belirsiz |
| Ön ödemeli SMS kredisi (ApartSoft, Yönetimcell, Biyos) | Değişken maliyet kullanıcıya geçer | Son kullanma tarihi ve kredi takibi yük; "gizli maliyet" algısı |
| Kampanya/ücretsiz süre (Yönetimcell) | Geçiş engelini kaldırır | Marjı baskılar; kampanya şartı karmaşık |

### SiteZeka için fiyat modeli seçenekleri (öneri DEĞİL; karar Burak'ın, ONAY gerekir)
- **A — Sabit kademeli yıllık/aylık (Yönetimcell tipi):** bölüm sayısına göre basamaklı paket, SMS ve AI dahil/kotalı. Etkisi: Yönetimcell'le doğrudan kıyaslanır; AI "dahil" mesajı güçlü; kademe sınırlarının seçimi marjı belirler; AI/SMS kullanımı arttıkça maliyet pakete yutulur.
- **B — Bölüm başı aylık (Apartmind tipi):** daire başına sabit, minimum aylık taban ile. Etkisi: şeffaflığı vurgular, büyüyen site gelir getirir; Apartmind'in 10 ₺ çıpasıyla doğrudan karşılaştırılır; AI'ı dahil etmek farklılaşma sağlar, ayrıca faturalamak ise Apartmind gibi sürpriz yaratır.
- **C — Ücretsiz katman + ücretli kapı (Biyos tipi):** küçük apartman ücretsiz/çok düşük, AI + rapor + SMS + çoklu site ücretli. Etkisi: en hızlı kullanıcı kazanımı ama demo/pilot aşamasında gelir yok; destek ve altyapı maliyeti ücretsiz kullanıcıya gider; profesyonel yönetim şirketi için ayrı paket gerekir.
- Hibrit seçenek: profesyonel yönetim şirketleri için A (site paketi) + apartman/küçük site için B. Değişken maliyetler (SMS, ödeme komisyonu, AI) her modelde ya pakete dahil kotayla ya kullanıma göre ayrıca yansıtılır; karar Burak'ın.
- Geçiş teşviki rekabet notu: Yönetimcell "sözleşme bitene kadar ücretsiz" veriyor; bizim "ilk ay ücretsiz + ücretsiz veri taşıma" teklifi bunun altında kalır. Teşvik kararı da Burak'ındır.

---

## 4. Rakiplerden alınacak en iyi 15 fikir

| # | Fikir | Hangi üründen | Neden |
|---|---|---|---|
| 1 | "Sanal üyelerle hemen dene" tek tık örnek veri | Yönetimcell | Kayıt sonrası boş ekran yerine dolu demo; dönüşüm hızlı |
| 2 | Blok+daire sayısı gir, daireler otomatik oluşsun | Biyos | En hızlı kurulum |
| 3 | "Başlarken" listesi, adım bitince görsel ilerleme | Biyos (ve ApartSoft yüzdesi) | Kurulum motivasyonu; SMS/kredi ödülü fikri de uygulanabilir |
| 4 | Kiracı borcunu malike bildir (parametreli mesaj) | Yönetimcell | Türkiye'ye özgü, somut iş kazancı |
| 5 | "Aynı kişiye giden tutarları birleştir" SMS seçeneği | Yönetimcell | Mesaj israfını önler |
| 6 | Yaşlandırma kartı (vadesi gelmemiş / son gün / geciken) | Biyos | Ana sayfada tek bakışta durum |
| 7 | Yönetim kontrol kartları (eksik belge, denetçi, borç takibi) | Apartmind | Takvimimizle birleşir, yönetim dönemi/denetçi KMK uyumu |
| 8 | Her sayfada komut çubuğu | Apartmind (MindBOT) | AI'ı sohbet kutusundan çıkarıp işe bağlar; biz onay kuyruğuyla yapabiliriz |
| 9 | AI için ayrı açık rıza + kullanım geçmişi (kaynak, maliyet) | Apartmind | Güven; KVKK hassasiyeti yüksek yöneticilere satış argümanı |
| 10 | Tek tıkla resmî rapor seti (mizan, işletme defteri, bilanço, bütçe) | Yönetimcell | Olmazsa olmaz; genel kurul çıktısı |
| 11 | Zamanlanmış otomatik borçlandırma + işlem geçmişi | ApartSoft | Ay başı işi sıfırlar |
| 12 | Varsayılan sanal POS kasası | ApartSoft | Online tahsilat baştan hazır |
| 13 | Yazdırılacak makbuz sayacı / tekrarlama görevi kısayolları | Biyos | Günlük iş kısa yolu |
| 14 | Kimlik: telefon+kod girişi, kayıt 2 dakika, kartsız deneme | Apartmind, Yönetimcell | Piyasa standardı oluyor |
| 15 | Rakipten geçişte sözleşme bitene kadar ücretsiz tipi kampanya | Yönetimcell | Geçiş engelini kaldırır (Burak kararı) |

Kaçınılacaklar (rakip hatalarından): belirsiz hata mesajı (YC Excel), tekrarlı bilgi bankası kaydı, açıklamasız bildirim rozeti (25/21), boş durumda yalnız 0,00 satırı, boş hesapta kırmızı %0 tahsilat, sürekli satış baskısı barı (ApartSoft), para birimi "$" yerelleştirme hatası (Biyos), AI için sürpriz ücret.

---

## 5. SiteZeka eksikleri (öncelikli)

Büyüklük: S ≤ 2 gün, M birkaç gün-1 hafta, L 1+ hafta (TAHMİN; backend/frontend ile netleştirilmeli). Burak onayı gereken yeni paket/servis (SMS sağlayıcı, sanal POS) ayrıca belirtilmiştir.

### P0 — Yönetimcell kullanıcısı bunu bulamazsa geçmez
| # | Eksik | Rakipte nasıl | Büyüklük |
|---|---|---|---|
| P0-1 | **Aidat borçlandırma motoru**: toplu, otomatik aylık, ileri tarihli, aidat grubu; dağıtım: sabit/daire, m², arsa payı, kişi başı; borç türleri | YC: Borçlandır menüsü; AS: borç emri + geçmiş; BY: toplu borç | L |
| P0-2 | **Malik/kiracı ayrı cari + devir (açılış) bakiyesi + avans + cari ekstre** | YC: ayrı cari, avans, devir; BY: açılış bakiyesi+vade | M |
| P0-3 | **Tahsilat ve kasa**: elle tahsilat + makbuz, kasa/banka hesapları, virman, harici (aidat dışı) gelir, kasa defteri | YC, AM (sair gelir, transfer), BY | L |
| P0-4 | **Excel (.xlsx) içe aktarma**: üye/daire/devir, banka hareketi; açıklayıcı hata mesajı; Yönetimcell şablonunu tanıyan aktarım ("ücretsiz veri taşıma" vaadimizin dayanağı) | YC (şablon, hata belirsiz), BY (Excelden Aktar) | M |
| P0-5 | **Resmî rapor seti**: tahsilat, gider, kasa, gelir-gider, mizan, işletme defteri, bilanço, bütçe/işletme projesi; PDF/Excel/e-posta çıktısı | YC tamamı; BY geniş (bir kısmı ★); AM kısmen | L |
| P0-6 | **Toplu SMS/e-posta**: parametreli, borç bildirimi, kiracı borcunu malike bildir, sakin davet; kredi mantığı (gerçek sağlayıcı = Burak onayı) | YC, AS, AM (WhatsApp), BY | M |
| P0-7 | **Gider yönetimi**: firma/tedarikçi cari, personel, gider grupları, ödenecekler listesi, kısmi ödeme | YC, AS, BY, AM | M |
| P0-8 | **Sayaç/yakıt dağıtımı** (okuma girişi + dağıtım; fotoğraf OCR sonra) | YC: yakıt borçlandırma (sayaç akışı görülmedi) | M |
| P0-9 | **Gerçek giriş**: telefon kodu + şifre, roller (yönetici, kurul, denetçi), çoklu site, denetim izi | YC, AM, AS, BY | M-L |
| P0-10 | **Hukuk işlemleri**: toplu ihtar/tebligat, icradaki üye/dosya işareti, vekaletname, antetli evrak (hepsi taslak/avukat onaylı) | YC tam; AS ◐; BY yalnız rapor | M |

P0 = 10 madde.

### P1 — Fark yaratır
| # | Eksik | Rakipte nasıl | Büyüklük |
|---|---|---|---|
| P1-1 | Gerçek Claude + gerçek fatura/ekstre okuma (DEMO_MODE'dan çıkış) | AP: İris (vaat); AM: görsel yok | M-L |
| P1-2 | Banka entegrasyonu (otomatik hareket çekme) | YC, BY (ücretli) | L (dış servis, ücret = onay) |
| P1-3 | Sanal POS/kartla online aidat | YC, AS | L (ödeme mevzuatı, onay) |
| P1-4 | Sakin mobil uygulama/PWA + sakin soru-cevap | YC mobil; AP asistan vaadi | M-L |
| P1-5 | Talep/arıza/iş takibi (atama, öncelik) | AS, BY | M |
| P1-6 | WhatsApp ile borç/ekstre iletişimi | AM, AP (vaat) | M (KVKK) |
| P1-7 | Çoklu site yönetici paneli (profesyonel firma) | YC (ayrı tip), AS | M |
| P1-8 | Yönetim planı PDF'ten kural çıkarma; mevzuat sohbeti kaynaklı | AM (OYA) | M |
| P1-9 | "Neden gider arttı" açıklama, anomali/mükerrer fatura | fikir havuzu; kimse göstermedi | S-M |
| P1-10 | Başlarken listesi + sanal veriyle deneme + boş durum yönlendirmesi | BY, YC | S |
| P1-11 | Muhasebe fişi/kodu, muhasebe yazılımı dışa aktarım | YC, AS | M |
| P1-12 | Yaşlandırma kartı, grafikli kasa panosu | BY | S |

### P2 — Sonra
| # | Eksik | Rakipte nasıl | Büyüklük |
|---|---|---|---|
| P2-1 | Site web sitesi | YC (ücretli) | M |
| P2-2 | Rezervasyon (tesis, kart/QR) | AS (tesis tanımı), AP (vaat) | M |
| P2-3 | Güvenlik/tur/plaka tanıma | YC, AP (vaat) | L |
| P2-4 | Sesli arama/çağrı merkezi, çok dilli | AP (vaat) | L |
| P2-5 | Adres etiketi, ajanda/not | YC | S |
| P2-6 | Banka ortaklığı, tavsiye programı | YC | ticari |
| P2-7 | İngilizce arayüz | YC (web sitesi) | M |
| P2-8 | Anket/sakin oylaması | hiçbirinde görülmedi | M |

---

## 6. Pazarlama mesajı güncellemesi

Üç cümle (öneri; yayın/kullanım Burak onayıyla):
1. "SiteZeka, yöneticinin ay sonu işini bir saate indirir: faturayı okur, banka satırını eşleştirir, nedenini gösterir; siz onaylarsınız."
2. "Genel kurul nisabını sayı ve arsa payı olarak birlikte hesaplar; belgeler avukat onayına hazır taslak olarak çıkar."
3. "Verinizi ücretsiz taşırız, fiyatı baştan açık söyleriz." (fiyat kararı sonrasında netleşir; şimdilik "şeffaf fiyat" iddiası fiyat belli olunca)

Not: AI mesajı artık tek başına fark değil (Apsiyon ADA vaadi, Apartmind MindBOT/OYA). Fark = "AI + denetlenebilir onay + hukuki hesap + eksiksiz muhasebe". P0 kapanmadan "tam kapsam" iddiası kurulmamalı.

### Rakipten geçiş argümanları
| Kimden | Argüman | Dikkat |
|---|---|---|
| Yönetimcell | Ay sonu işini AI ile kısaltırız; boş şablon yerine veriyle dolu, nisap hesabı yapan genel kurul belgeleri; sade, güncel arayüz; verinizi sizin yerinize taşırız. | Rapor/hukuk/SMS pariteleri P0'dır; paritesiz "Yönetimcell'den iyi" denmez. Rakibi kötüleme yok. |
| Apartmind | Aynı AI yaklaşımı, ama kapsamlı muhasebe ve hukuk derinliği; AI maliyeti sürpriz olmasın (fiyat kararına bağlı). | AI kalitesini doğrulamadan kıyaslama yok. |
| ApartSoft | AI + aynı kapsam; SMS'in kullanım süresi/gizli maliyet derdi yok (fiyat kararına bağlı). | Fiyatlarını bilmiyoruz. |
| Biyos | Banka entegrasyonu/raporlar kilit arkasında değil (fiyat kararına bağlı); hukuki derinlik. | Biyos kapsamı net değil. |
| Apsiyon | Küçük/orta site ve profesyonel yönetimciler için sade ve şeffaf; ADA'ya karşı "işi yapar, gerekçesini gösterir". | Apsiyon'u yalnız vaat düzeyinde bildiğimizi unutma; iddia kurma. |

---

## Müdür için notlar
- Derin araştırma önerisi (Burak'ın sohbetinde yapılsın): Yönetimcell fiyat sayfası (tüm üye kademeleri), Apsiyon ürün içi AI derinliği, Biyos/ApartSoft/Apsiyon fiyatları, Apartmind ana sayfa paketleri, Yönetimcell Borçlandır/Tanımlar/Giderler alt menü ekranları (sayaç/yakıt akışı).
- Doğrulama gereken varsayımlar: Yönetimcell 7.078,80 ₺ KDV dahil mi; SZ'nin kiracı carisi/avans durumu (kod kontrolü); Biyos ★ = ücretli mi.
- Fiyat, kampanya, mesaj ve yeni servis (SMS, sanal POS, banka API) kararları docs/ONAY.md'ye taşınmalı.
