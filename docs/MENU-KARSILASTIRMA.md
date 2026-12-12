# Menü karşılaştırması: Yönetimcell ve SiteZeka

Tarih: 2026-11-30 · TASLAK, Burak onayı bekliyor · Kod değişikliği yok.
Kaynak: Yönetimcell ekran görüntüleri (11.51.13 – 11.52.00, 11.58.14 – 11.58.18) ve `apps/web/src/components/yerlesim/menu.ts`.
İşaretler: ✅ var · ◐ kısmen var · ❌ yok · ➖ bilerek yok

## 1. Yan yana

### Giriş (Yönetimcell)
| Yönetimcell | SiteZeka karşılığı | Durum |
|---|---|---|
| Giriş Ekranı | Gösterge Paneli | ✅ (bizimki daha iyi: "Bugün yapılacaklar") |
| Ajanda (Notlar) | — | ❌ |
| Ajanda (Faaliyetler) | Takvim (yasal yükümlülükler) | ◐ not/faaliyet girişi yok |
| Gelen Mesajlar | — | ❌ |
| İş Takibi | — | ❌ (arıza/talep) |
| Web Sitesi Yönetimi | — | ❌ (P2) |
| Program Ayarları | Ayarlar | ✅ |
| Yardım | — | ❌ |
| Programı Satın Al | — | ❌ (demo aşaması) |
| Güvenli Çıkış | Üst çubukta çıkış | ✅ |

### Üyeler
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Üye Listesi (cari listesi) | Cari hesaplar | ✅ |
| Taşınmaz Listesi | Daireler | ✅ |
| (bakiye görünümü cari içinde) | Bakiyeler (ayrı menü) | ◐ fazladan ayrı madde |
| Üye TC Kimlik Listesi | — | ➖ TCKN tutmuyoruz (KVKK) |
| Toplu SMS (4 mod) | İletişim | ✅ simülasyon |
| Toplu E-Posta (4 mod) | İletişim | ✅ simülasyon |

### Giderler (Ödeme)
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Giderler | Giderler | ✅ |
| Firmalar | Giderler > tedarikçi (Firma) | ✅ |
| Personel | Giderler > tedarikçi (Personel) | ◐ maaş/SGK ayrıntısı yok |
| Borç Listesi | Giderler > ödenecekler | ✅ |
| İleri Tarihli Borç Listesi | — | ◐ vade var, ayrı liste yok |
| (fatura girişi gider içinde) | Faturalar (ayrı menü, AI okuma) | ✅ fazladan ayrı madde |

### Kasalar
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Genel Kasa Durumu | Kasa ve banka | ✅ |
| Kasalar Arası Transfer | Kasa ve banka > virman | ✅ |
| Harici Tahsilat | Kasa ve banka > diğer gelir | ✅ |
| Nakit Kasa, Banka-1, Banka-2 | Kasa ve banka | ✅ |
| (aidat tahsilatı Üyeler'den) | Tahsilat (ayrı menü) | ✅ |
| Banka Talimatı Oluştur | — | ❌ |
| Banka Ent. Gelen Hareketler | Banka (eşleştirme) | ◐ gerçek entegrasyon yok, AI eşleştirme var |
| Banka Hareketlerini Excel'den Al | Banka | ✅ |
| Kasa Devir İşlemleri | Veri aktarımı (devir) | ◐ |

### Raporlar
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Genel Durum Raporu | Panel + Mali raporlar | ◐ |
| Tahsilat Raporu | Tahsilat | ✅ |
| Ödeme (Gider) Raporu, Gider Grubu | Gider | ✅ |
| Özet / Dönemsel Gelir-Gider | Gelir-gider | ✅ |
| Mizan | Mizan | ✅ |
| İşletme Defteri | İşletme defteri | ✅ |
| Genel Bilanço | Bilanço | ✅ |
| Günlük / Aylık / Aylık Özet Bilanço | — | ❌ |
| Bütçe Raporları | Bütçe-gerçekleşen | ✅ |
| İşletme Projesi | — | ◐ bütçeden türetilebilir |
| Kurul Raporları | Denetim raporu, Faaliyet raporu | ✅ |
| Taşınmaz / Üye Raporları | Borçlu listesi, Yaşlandırma, Cari ekstre | ✅ |
| Muhasebe (Tahakkuk Fişleri) | — | ◐ yevmiye kayıtları var, ekranı yok |
| Kullanıcı Raporları | — | ◐ denetim izi tutuluyor, ekranı yok |
| Dosya Arşivi | — | ❌ |
| — | Kasa defteri | ✅ bizde fazla |

### Borçlandır
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Aidat | Borçlandır | ✅ (önizle / geri al ile daha güvenli) |
| Yakıt | Sayaç ve yakıt | ✅ (ayrı menüde) |
| Demirbaş | Borçlandır (borç türü) | ✅ |
| İleri Tarihli Borçlandırma | Borçlandır > planlar | ✅ |

### Hukuki
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Tebligat Gönder | Hukuk > toplu ihtar | ✅ (KMK hesabıyla) |
| İcradaki Üyeler Listesi | Hukuk > icrada işareti | ✅ |
| İcradaki Dosyalar (avukat bazlı) | — | ◐ avukat tanımı yok |
| Genel Kurul Çağrısı | Genel Kurul | ✅ (ayrı menüde, otomatik dolu) |
| Vekaletname Örneği | Hukuk > vekaletname | ✅ |
| Hazirun Cetveli | Genel Kurul > hazirun | ✅ |
| Karar Defteri | Genel Kurul > belgeler | ✅ |
| Antetli Evrak | Hukuk > antetli evrak | ✅ |
| Adres Etiket Yazdır | — | ❌ |
| Bilgi Bankası | — | ❌ (avukat farkımız olmalı) |

### Tanımlar
| Yönetimcell | SiteZeka | Durum |
|---|---|---|
| Taşınmaz ve Üye, Blok, Aidat Grubu | Kurulum sihirbazı + Daireler + Borçlandır | ◐ tek "Tanımlar" ekranı yok |
| Üye Borçlandırma Seçenekleri | Ayarlar (gecikme oranı, mahsup sırası) | ✅ |
| Harici Tahsilat / Gider Grupları | Kasa / Giderler içinde | ◐ |
| Kasa/Banka Tanımları | Kasa ve banka | ✅ |
| Banka Entegrasyon Tanımları | — | ❌ (pilot) |
| Firma, Personel | Giderler > tedarikçi | ✅ |
| Avukat Tanımları | — | ❌ |
| Demirbaş Tanımları | — | ❌ |
| Güvenlik / Denetçi Uygulaması Kullanıcıları | Roller (yönetici, kurul, denetçi, sakin) | ◐ kullanıcı yönetim ekranı yok |
| Program Kullanıcıları | — | ◐ |

### Bizde olup Yönetimcell'de olmayanlar
AI Asistan · Fatura fotoğrafından okuma · Banka eşleştirmede gerekçe ve güven puanı · Genel kurul nisap ve oylama hesabı ·
Yasal yükümlülük takvimi ve eksik listesi · Kalem bazlı bakiye ("neden bu tutar") · Borçlandırmada önizle / geri al · Excel aktarım sihirbazı.

## 2. Sayım

- Yönetimcell'in menüde görülen yaklaşık **70 alt maddesinin** karşılığı: **~42 ✅, ~16 ◐, ~11 ❌, 1 ➖**.
- Asıl fark eksik özelliklerde değil, **düzende**: bizim 20 madde tek sırada duruyor. Aynı aile işler (Daireler / Cari / Bakiyeler,
  Tahsilat / Kasa / Banka, Giderler / Faturalar, Borçlandır / Sayaç, Hukuk / Genel Kurul) ayrı ayrı menü maddesi olmuş.

## 3. Önerilen yeni menü (8 başlık, sayı rozetli)

| # | Başlık | İçindekiler (alt menü / sekme) | Rozet (örnek) |
|---|---|---|---|
| 1 | **Ana Sayfa** | Gösterge paneli · Ajanda ve notlar (yeni) · Takvim / yükümlülükler | 4 eksik yükümlülük |
| 2 | **Daireler ve Sakinler** | Daire listesi · Cari hesaplar (malik/kiracı) · Bakiyeler · Ödeme bildirimleri · İş takibi / talepler (yeni) | 16 gecikmiş |
| 3 | **Tahsilat ve Kasa** | Tahsilat gir · Makbuzlar · Kasa ve bankalar · Virman · Diğer gelir · Banka eşleştirme · Banka talimatı (yeni) | 200 eşleşmeyen hareket |
| 4 | **Gider ve Faturalar** | Giderler · Faturalar (AI okuma) · Firmalar ve personel · Ödenecekler | 1 girilmemiş fatura |
| 5 | **Borçlandır** | Aidat · Yakıt ve sayaç · Demirbaş / ek borç · Planlı (ileri tarihli) borçlandırma | 1 taslak |
| 6 | **Raporlar** | Mali (mizan, bilanço, işletme defteri, gelir-gider, bütçe) · Tahsilat ve borçlu · Kasa ve gider · Kurul (denetim, faaliyet) · İşlem kaydı (yeni) | — |
| 7 | **Hukuk ve Genel Kurul** | Toplu ihtar · İcra takibi · Genel kurul (çağrı, hazirun, oylama, karar defteri) · Vekaletname · Antetli evrak · Adres etiketi (yeni) · Bilgi bankası (yeni) | 2 icra adayı |
| 8 | **Ayarlar** | Site ve tanımlar (blok, aidat grubu, gider grubu, avukat, demirbaş) · Kullanıcılar ve roller · Gecikme ve mahsup kuralları · Veri aktarımı · Yeni site kur | — |

Menüden çıkıp üst çubuğa gidenler: **AI Asistan** (her sayfada komut/arama çubuğu), **İletişim** (zarf simgesi; ayrıca her listede
"seçilenlere mesaj gönder" düğmesi), bildirimler (ne saydığı yazan rozetle), yardım "?".
