# SPEC — Finans Çekirdeği (V2-00)

Durum: TASLAK · Yazan: arge · Onay: Müdür → Burak · Kapsam: PLAN-V2 Dalga 1 (V2-01..V2-04) · Demo aşaması: gerçek ödeme/banka API/SMS yok.
Kaynak: `docs/pazar/rakip-analizi-2.md` (2.2–2.6, P0-1/2/3/7), `docs/arastirma/rapor-yonetimcell-1.md`, `prisma/schema.prisma`, `packages/hesap`, `docs/KARARLAR.md`.
İşaretler: ⚠️ = hukuk/muhasebe tartışmalı · AÇIK SORU = karar bekliyor. Not: Bu spec 13 bölümlü olduğu için 2 sayfayı aşıyor; V2-01..04 için bölümlere ayrı görev olarak bakılır.

---

## 1. Kullanıcı değeri ve kapsam

**Amaç.** SiteZeka'ya "gerçek bir site muhasebesi" vermek: her para hareketi çift taraflı fiş üretir; cari ekstre, kasa defteri, mizan ve (Dalga 2'de) işletme defteri/bilanço aynı kayıttan türer. Yönetimcell'in finans kapsamına yetişmek + farkımız: (a) her sayı tek kaynaktan, uzlaşma kontrolüyle kanıtlı, (b) gecikme/mahsup motoru hukuk kurallarıyla, (c) AI yalnız öneri.

**Kullanıcı hikâyeleri**
- Yönetici: "Ay başında 48 daireye aidatı tek ekranda borçlandırayım; yanlışsa geri alayım." (bugün: Excel+elle ≈ 20 dk; Yönetimcell ≈ 5 dk; hedef ≈ 1 dk — tahmin, İŞ ile doğrulanacak)
- Yönetici: "Kapıda nakit aldım; makbuzu yazdırayım, kasa düşsün."
- Yönetici: "Malik ve kiracının borcunu ayrı göreyim, ekstresini yazdırayım."
- Muhasebeci/denetçi: "Mizan dengeli mi, kasa defteri banka ile tutuyor mu?"
- Yönetici: "Ödenecek faturalar, kısmi ödeme, hangi kasadan ödedim?"

**Kapsam dışı (bu spec):** rapor seti çıktıları (V2-05), Excel içe aktarma (V2-06), SMS (V2-07), sayaç (V2-08), giriş/rol (V2-09), icra/ihtar (V2-10). Bunlar bu çekirdeği tüketir.

**Gerçek ödeme/banka API yok.** Tahsilat "elle girilen/dosyadan gelen" kayıttır; banka bakiyesi fişlerden gelir, bankadan çekilmez.

---

## 2. Hesap planı (site yönetimine uyarlanmış, sade — 27 hesap)

Tekdüzen Hesap Planı'ndan (TDHP) esinli ama ona uymak zorunda değil; site özelleştirebilir. Alt kırılımlar hesap kodu değil **cari/kasa/kalem etiketidir** (satırda `cariId`, `kasaHesapId`, `kalemKodu`).

| Kod | Ad | Tür | Etiket |
|---|---|---|---|
| 100 | Kasa (nakit) | Aktif | kasaHesapId |
| 102 | Bankalar | Aktif | kasaHesapId |
| 120 | Üye (Malik/Kiracı) cari hesapları | Aktif | cariId, kalemKodu |
| 159 | Verilen avanslar (tedarikçiye) | Aktif | cariId |
| 255 | Demirbaşlar ⚠️ | Aktif | — |
| 320 | Satıcılar (firma/tedarikçi cari) | Pasif | cariId |
| 335 | Personele borçlar | Pasif | cariId |
| 340 | Alınan avanslar (üye fazla ödeme/avans) | Pasif | cariId |
| 360 | Ödenecek vergi ve SGK | Pasif | — |
| 500 | Devir fonu (açılış karşılığı) ⚠️ | Fon | — |
| 590 | Dönem gelir fazlası/açığı (dönem kapanışında) | Fon | — |
| 600 | Aidat gelirleri | Gelir | kalem AIDAT |
| 601 | Gider katılım payları (yakıt, elektrik, su, doğalgaz dağıtımı) | Gelir | kalem |
| 602 | Diğer gelirler (harici gelir: kira, otopark, reklam…) | Gelir | grup |
| 603 | Demirbaş ve ek bütçe katılım payları | Gelir | kalem |
| 642 | Gecikme tazminatı gelirleri ⚠️ | Gelir | — |
| 710 | Personel giderleri (maaş, SGK payı) | Gider | — |
| 720 | Enerji ve su giderleri (elektrik, su, doğalgaz) | Gider | — |
| 721 | Yakıt (ısınma) giderleri | Gider | — |
| 730 | Bakım-onarım giderleri (asansör, çatı, boya) | Gider | — |
| 731 | Temizlik, bahçe, güvenlik hizmetleri | Gider | — |
| 740 | Sigorta giderleri (DASK, yangın) | Gider | — |
| 750 | Yönetim giderleri (kırtasiye, mali müşavir, avukat, noter) | Gider | — |
| 760 | Vergi, harç ve aidatlar | Gider | — |
| 770 | Diğer giderler | Gider | — |
| 780 | Finansman giderleri (banka masrafı, komisyon) | Gider | — |
| 799 | Düzeltme/yuvarlama farkı (yalnız kuruş artığı aracı; normalde 0) | Gider | — |

Kalem → gelir hesabı eşlemesi: AIDAT→600 · YAKIT/ELEKTRIK/SU/DOGALGAZ→601 · DEMIRBAS/EK_BUTCE→603 · DIGER→602 · DEVIR→500 (gelir değil).
Gider grubu → gider hesabı (kullanıcı düzenler): Personel→710, Elektrik/Su/Doğalgaz→720, Yakıt→721, Asansör/Bakım→730, Temizlik/Güvenlik→731, Sigorta→740, Yönetim/Hukuk→750, Vergi→760, Diğer→770, Banka masrafı→780.

⚠️ Tartışmalı noktalar:
1. **Tahakkuk esaslı mı, nakit esaslı mı?** KMK siteleri VUK defter yükümlüsü saymaz; yaygın uygulama nakit esaslı gelir-gider defteridir. Biz fişi tahakkuk esaslı tutar (borç/alacak takibi için şart), "işletme defteri" raporunu (V2-05) nakit görünümü olarak türetiriz. Sistem çıktısı **resmî/noter onaylı defterin yerine geçmez** (sadece taslak/çıktı).
2. 642 Gecikme tazminatı: ayrı gelir mi, aidat geliri mi, ve KMK m.20 oranı yönetim planına bağlı mı?
3. 255 Demirbaş: aktifleştirme mi, doğrudan gider mi? Varsayılan: demirbaş alımı 255'e yazılır; "işletme defteri" nakit görünümünde gider sayılır.
4. 500 "Devir fonu": isim ve niteliği (özkaynak/fon) muhasebe onayı ister.
5. Yakıt/aidat/demirbaş **fon ayrımı** (VİZYON: bakiyeler ayrı görünsün): satırdaki `kalemKodu` ile "kalem bazlı fon bakiyesi" raporu = o kalemin tahsilatı − o kalemle ilişkili gider. Amaç dışı kullanım uyarısı ⚠️ (hukuka).

---

## 3. Yevmiye modeli

**YevmiyeFis**: `id, siteId, no (site içi sıra, ardışık, boşluksuz), tarih, tur, aciklama, kaynakTur, kaynakId, durum (AKTIF | TERS_EDILDI | TERS), tersiOlanFisId?, olusturan, olusturma`.
**YevmiyeSatir**: `id, siteId, fisId, sira, hesapKod, cariId?, kasaHesapId?, kalemKodu?, borcKurus, alacakKurus, aciklama?`.

Kurallar (değişmez):
- K1: Σborç = Σalacak (kuruş Int). Her satırda tam olarak bir taraf > 0, diğeri 0. Fişte ≥ 2 satır, toplam > 0.
- K2: **Fiş silinmez, düzenlenmez.** Düzeltme = ters fiş (aynı satırlar, taraflar yer değiştirir, tur=TERS, `tersiOlanFisId` dolu, eski fiş `TERS_EDILDI`) + gerekirse yeni doğru fiş. Her ikisi `DenetimIzi`'ne yazılır.
- K3: `tarih` `SiteAyar.kilitTarihi`'nden (dönem kilidi) önce olamaz; kilit öncesi düzeltme AÇIK SORU.
- K4: 100/102 satırında `kasaHesapId`, 120/320/335/340/159 satırında `cariId` zorunlu.
- K5: Fiş üretimi **saf fonksiyon** (`packages/muhasebe`); DB'ye yazım servis katmanında tek transaction'da, işlem kaydıyla birlikte.

Örnek fişler (tutarlar kuruşa çevrilir; B=borç, A=alacak):

| İşlem | Fiş türü | Satırlar |
|---|---|---|
| **Borçlandırma** B-3 malik cari, Aralık aidatı 1.500,00 ₺ | BORCLANDIRMA | 120 [cari B-3 malik] B 1.500,00 / 600 A 1.500,00 (toplu işlemde: N adet 120 satırı + 1 adet 600 satırı) |
| **Tahsilat** nakit 1.500,00 | TAHSILAT | 100 [Nakit Kasa] B 1.500,00 / 120 [cari] A 1.500,00 (kalem AIDAT; mahsup kalem kırılımı kadar satır) |
| **Fazla ödeme (avans)** havale 2.000,00, borç 1.500,00 | TAHSILAT | 102 [Banka-1] B 2.000,00 / 120 A 1.500,00 / 340 [cari] A 500,00 |
| **Avans mahsubu** (yeni borç gelince otomatik) | AVANS_MAHSUP | 340 [cari] B 500,00 / 120 [cari] A 500,00 |
| **Gider tahakkuku** elektrik faturası 3.600,00 | GIDER_TAHAKKUK | 720 B 3.600,00 / 320 [cari EnerjiSA-sahte] A 3.600,00 |
| **Gider dağıtımı** (faturayı dairelere yansıtma) | BORCLANDIRMA | 120 [her cari] B … (Σ 3.600,00) / 601 A 3.600,00 (kalem ELEKTRIK) |
| **Gider ödemesi** (kısmi 1.000,00, Banka-1) | GIDER_ODEME | 320 [cari] B 1.000,00 / 102 [Banka-1] A 1.000,00 |
| **Personel maaşı** tahakkuk + ödeme | GIDER_TAHAKKUK / GIDER_ODEME | 710 B / 335 [cari] A · sonra 335 B / 100 A |
| **Virman** nakit kasadan bankaya 5.000,00 | VIRMAN | 102 [Banka-1] B 5.000,00 / 100 [Nakit Kasa] A 5.000,00 |
| **Harici gelir** (otopark kirası 800,00, nakit) | HARICI_GELIR | 100 B 800,00 / 602 A 800,00 |
| **Açılış/devir** kasa+banka+cari devri | ACILIS | 100 B 250,00 · 102 B 12.000,00 · 120 [cari] B 1.000,00 (devir borcu) / 500 A 13.250,00 · (üyenin devir alacağı: 500 B / 340 [cari] A) |
| **Gecikme tazminatı tahakkuku** | TAZMINAT_TAHAKKUK | 120 [cari] B 45,00 / 642 A 45,00 |
| **İptal / ters fiş** (yanlış tahsilat) | TERS | 120 [cari] B 1.500,00 / 100 A 1.500,00 (açıklama: "Fiş #123 ters kaydı — gerekçe") |
| **Banka masrafı** | GIDER_ODEME | 780 B / 102 A (tedarikçisiz, doğrudan) |

---

## 4. Cari

**CariHesap**: `id, siteId, tur (UYE_MALIK | UYE_KIRACI | TEDARIKCI | PERSONEL), daireId?, kisiId?, tedarikciId?, ad, aktif, acilis, kapanis`.
- Her dairede **iki ayrı üye carisi** olabilir: malik, kiracı. Cari = (daire, rol); `DaireKisi` giriş/çıkış tarihleri hangi kişinin o dönem carisinde olduğunu gösterir. Kiracı carisi, dairede aktif kiracı kaydı oluşunca açılır (otomatik).
- **Sorumlu kuralı** (`SorumluKural`: MALIK | KIRACI | KIRACI_YOKSA_MALIK), borç türü başına `SiteAyar.sorumluKurallari` (JSON string: `{"AIDAT":"MALIK",...}`). Borçlandırma ekranında işlem bazında ezilebilir.
  - **Demo varsayılanı: tüm kalemler MALIK.** (Mevcut tüm tahakkuklar malik carisine taşınır → bakiyeler değişmez, bkz. §11.)
  - Önerilen gerçek hayat varsayılanı: AIDAT/YAKIT/ELEKTRIK/SU/DOGALGAZ = KIRACI_YOKSA_MALIK; DEMIRBAS/EK_BUTCE/DEVIR = MALIK. ⚠️ Yönetim planı ve KMK uyarınca kiracıya borç yüklenebilir mi, yönetici kiracı borcunu malikten isteyebilir mi? (hukuka)
- **Mahsup kapsamı:** bir cari yalnız kendi borçlarına mahsup eder. Kiracının ödemesi malik carisine otomatik sayılmaz. ⚠️ (hukuka; kiracı ödemesi malik borcunu ödeyebilir mi?) Motor cari bazında çalışır (cari = bir `bakiyeHesapla` girdi kümesi). Daire görünümü = iki carinin toplamı.
- **Devir bakiyesi:** `Tahakkuk` kalem=DEVIR, vade=açılış tarihi, + ACILIS fişi (120 B/500 A). Devir alacağı (üye avansı) 340'a. AÇIK SORU: devir borcuna gecikme tazminatı işlesin mi (motor DEVIR kalemini muaf tutacaksa motor değişikliği gerekir; varsayılan: işler, ayar `devirTazminat` ile kapatılabilir ⚠️).
- **Avans:** fazla ödeme 340'a (cari etiketli). Yeni borçlandırma sonrası otomatik AVANS_MAHSUP (motor zaten fazla ödemeyi yeni borca sayar; defter aynı sonucu fişle yazar).
- **Malik değişimi:** cari kapanır (`kapanis`), yeni malik yeni cari; eski borç kime kalır? ⚠️ AÇIK SORU (hukuka).
- **Cari ekstre içeriği:** başlık (site, blok/daire, cari ad, rol, tarih aralığı, hesap tarihi) · açılış bakiyesi · satırlar (tarih, fiş no, belge: makbuz/tahakkuk dönemi, açıklama, kalem, borç, alacak, yürüyen bakiye "B/A") · dönem toplamları · **net bakiye = 120 + 340 satırlarının borç−alacak toplamı** · altında motor çıktısı: güncel gecikme tazminatı dahil borç, kalem bazı (aidat/yakıt/demirbaş) dağılımı · "Yazdır/PDF" (yazdırılabilir sayfa; PDF dosya üretimi V2-05).

---

## 5. Borçlandırma

**Türler:** AIDAT, YAKIT, DEMIRBAS, EK_BUTCE (yeni), ELEKTRIK/SU/DOGALGAZ (faturadan dağıtımla; mevcut akış), DIGER. `KalemKodu`'na EK_BUTCE ve DEVIR eklenir.
**Dağıtım yöntemleri (`DagitimYontemi`):** SABIT (her daireye aynı tutar) · GRUP (aidat grubunun tutarı) · M2 (toplam tutar × daire m²/Σm²) · ARSA_PAYI (pay/payda) · KISI_BASI (toplam × kişi/Σkişi, ya da kişi başı birim tutar) · ESIT (toplam/daire). Toplam-tutarlı yöntemlerde kuruş artığı **mevcut `giderDagit` kuralı aynen** (hesap paketi `agirlikliDagit` ile genelleştirilir, `giderDagit` testleri değişmeden geçer; Σ pay = toplam, kuruş sapması yok).
**Daire modeli:** `m2`, `kisiSayisi`, `arsaPayi/arsaPayiPayda` **zaten var**. Yeni: `Daire.aidatGrubuId?` (+ `AidatGrubu {ad, tutarKurus}`). AÇIK SORU: m² küsuratı (`m2Yuzde`) gerekirse sonra.
**Kapsam:** tüm site / seçili bloklar / seçili aidat grupları / seçili daireler. Boş daire (kimse yok) → malik carisine; kural: cari yoksa uyarı.
**Modlar:**
1. **Toplu (anında):** önizleme → uygula.
2. **İleri tarihli:** `uygulamaTarihi` gelecekte → durum ZAMANLANDI; zamanlayıcı o gün çalıştırır (demo: "tarihi simüle et" düğmesi).
3. **Otomatik aylık:** `BorclandirmaPlan {kalem, yontem, parametre JSON, gun (1-28), vadeGunu, aktif, sonCalisanDonem}`. Her ay başı zamanlayıcı bir taslak işlem üretir; **tutar değişikliği yoksa uygular, varsa onay bekler** (AI/insan onayı ilkesi). ⚠️ Aidat tutarı genel kurul kararı/işletme projesine dayanmalı: planda `kararNo/not` alanı, boşsa uyarı.
4. **Aidat grubu:** daire başına grup tutarı (ör. "2+1: 1.500,00; 3+1: 1.800,00").
**İşlem kaydı:** `BorclandirmaIslem {ad, kalem, yontem, donem, toplamKurus?, birimKurus?, vade, sorumluKural, kapsam JSON, durum (TASLAK | ZAMANLANDI | UYGULANDI | GERI_ALINDI), uygulamaTarihi, fisId, tersFisId?}`. Her `Tahakkuk` satırı `islemId` taşır.
**Geri al:** işlemin Tahakkuk'ları `IPTAL` (mevcut duzeltilenId mekanizması), BORCLANDIRMA fişine ters fiş, işlem GERI_ALINDI. Üzerine ödeme yapılmışsa uyarı ("N daireye ödeme mahsup edilmiş; fazlası avansa döner") + onay; sonrasında motor yeniden çalışır, `avansYenidenSiniflandir` farkı 120→340 fişiyle yazar. Tazminat tahakkuk delta'sı yeniden hesaplanır (§8).
**Kurallar:** aynı (kalem, dönem, daire/cari) için ikinci aktif borçlandırma engellenir (çift borçlandırma uyarısı; bilinçli ek bütçe hariç `EK_BUTCE`). Uygulama tek transaction.

---

## 6. Tahsilat ve kasa

**KasaHesap**: `id, siteId, ad, tur (KASA | BANKA), hesapKod (100|102), ibanSahte?, aktif, sira`. Demo: "Nakit Kasa", "Banka-1 (aidat)", "Banka-2 (yakıt)". ⚠️ AÇIK SORU: ayrı banka hesapları kalem fonuna bağlanabilsin mi (örn. Banka-2 = yakıt fonu)?
**Elle tahsilat:** daire/cari seç → tutar, tarih, yöntem (NAKIT/HAVALE_EFT/KART/ÇEK), kasa hesabı → önizleme "şu borçlara şöyle mahsup edilecek (neden: eski borç önce, tazminat önce)" → onayla → `Odeme` + `Mahsup` (mevcut motor) + TAHSILAT fişi + **Makbuz**.
**Makbuz**: `id, siteId, no (site/yıl içinde sıralı, boşluksuz), odemeId @unique, cariId, tarih, tutarKurus, yontem, kasaHesapId, durum`. Yazdırılabilir sayfa (site adı, daire, cari ad, tutar yazıyla, mahsup özeti, makbuz no). İptalde makbuz no yeniden kullanılmaz; "İPTAL" damgalı kalır. ⚠️ Makbuz belge niteliği/VUK (hukuka).
**Kasa defteri:** hesap bazlı: tarih, fiş no, açıklama, giriş, çıkış, bakiye (100/102 satırlarından). Genel Kasa Durumu = hesap bakiyeleri toplamı.
**Virman:** kasa→kasa, tutar, tarih → VIRMAN fişi. Aynı hesaba virman engellenir.
**Harici gelir:** `HariciGelir {grup (metin), tutarKurus, tarih, kasaHesapId, aciklama, fisId}` → HARICI_GELIR fişi (602). İptal = ters fiş.
**Mevcut akışlara bağlama:**
- *Banka eşleştirme onayı* (`BankaHareket` ONAYLI): mevcut `Odeme`+`Mahsup` oluşumuna ek olarak TAHSILAT fişi (kasa = hareketin `kasaHesapId` bankası) yazılır; onay ve fiş aynı transaction. Güven skoru/gerekçe aynen kalır.
- *Giden banka hareketi* (negatif): onaylanınca bir `Gider`'e eşleştirilirse `GiderOdeme` + GIDER_ODEME fişi; tedarikçisiz masraf → 780. (AI önerisi, §7.)
- *Fatura dağıtımı:* §7.

---

## 7. Gider

**Tedarikci**: `id, siteId, ad, tur (FIRMA | PERSONEL), vergiNoSahte?, ibanSahte?, giderGrubuId?, aktif` → her biri bir `CariHesap(TEDARIKCI|PERSONEL)`. **GiderGrubu**: `id, siteId, ad, hesapKod (7xx), kalemKodu? (dağıtım kalemi önerisi)`.
**Gider (mevcut) genişler:** `tedarikciId?` (mevcut `tedarikci String` korunur, eşleşince bağlanır), `giderGrubuId?`, `belgeNo?`, `belgeTarihi?`, `fisId?` (tahakkuk fişi). `sonOdeme` = vade. `Gider.odenenKurus` saklanmaz; `Σ GiderOdeme(AKTIF)` ile türetilir.
**GiderOdeme**: `id, siteId, giderId, tutarKurus, tarih, kasaHesapId, yontem, bankaHareketId? @unique, fisId, durum, duzeltilenId?`. Toplam ödeme ≤ gider tutarı (fazlası engellenir; tedarikçi avansı 159 AÇIK SORU).
**Akış (3 tık):** Gider TASLAK onaylanınca → GIDER_TAHAKKUK fişi (7xx B/320 A) + (dağıtılacaksa) mevcut `GiderDagitim`+`Tahakkuk` ve BORCLANDIRMA fişi (120 B/601 A). Aidatla karşılanan gider (maaş, asansör bakımı) dağıtılmaz; yalnız 7xx/320. **Ödenecekler listesi:** durum ONAYLI ve kalan>0; sütunlar: tedarikçi, grup, belge, vade, tutar, ödenen, kalan; filtre: gecikmiş / bu hafta / bu ay / tedarikçi; satırdan "Öde" → kasa seç, tutar (varsayılan kalan; kısmi olabilir) → fiş.
**Fatura OCR bağlantısı:** mevcut akış (fatura görseli → okunan alanlar + güven skoru + sarı uyarı) devam. Eklenen: okunan tedarikçi adı → mevcut `Tedarikci` ile benzerlik eşleşmesi (yoksa "yeni tedarikçi oluştur" önerisi); gider grubu önerisi; dağıtım evet/hayır önerisi; "Onayla ve ödendi olarak işaretle" kısayolu (kasa seç).
**AI kullanımı (yalnız öneri, insan onaylar, "neden" gösterilir):**
- *Tedarikçi + gider grubu önerisi:* girdi {OCR ham alanları, tedarikçi listesi, grup listesi}; çıktı {tedarikciId|yeni, giderGrubuId, güven 0-1, gerekçe "Satıcı adı 'EnerjiSA…' kayıtlı tedarikçi ile %94 eşleşti"}. Kural önce (ad normalleştirme, vergi no), AI yalnız belirsizse.
- *Giden banka hareketi ↔ ödenecek gider eşleştirme:* girdi {hareket açıklaması, tutar, tarih, açık giderler}; çıktı {giderId, güven, gerekçe}. Kural önce (tutar birebir + tedarikçi adı).
- DEMO_MODE: hazır örnek çıktı; çağrı yok.

---

## 8. Mevcut hesap motoruyla ilişki ve tutarlılık

**Karar önerisi (Müdür/Burak onayı → KARARLAR.md):**
1. `packages/hesap` **tek doğruluk kaynağı** olarak kalır: tazminat, mahsup, kalem bakiyesi, daire borcu ekranları ve mevcut kilit rakamlar motordan gelir (yevmiyeden türetilmez).
2. Yevmiye **yazılan kayıttır** (write-time fiş), motorun çıktısını defterler: tahsilatta fazla ödeme tutarı ve tazminat farkı motor çıktısından alınır.
3. **Tazminat tahakkuku = delta fişi.** Cari c için `TZ(c, T) = bakiyeHesapla(...).toplamTazminatTahakkukKurus`; yazılmış toplam = Σ TAZMINAT_TAHAKKUK fişlerinin 120/642 tutarı. Fark ≠ 0 ise fark kadar fiş (pozitif: 120 B/642 A; negatif: 120 A/642 B "düzeltme"). Çalıştığı yerler: her tahsilatta (ödeme tarihi için), ay sonu/rapor tarihi için "tazminat tahakkuk çalıştır" (idempotent: ikinci çalıştırma fark=0 → fiş yok).
4. **Cari kimliği (uzlaşma değişmezi), hesap tarihi T, tazminat T'ye kadar tahakkuk ettirilmişken:**
   `120 bakiyesi(c) = bakiyeHesapla(c, T).borcBakiyesiKurus` ve `340 bakiyesi(c) = alacakBakiyesiKurus`; dolayısıyla net = borç − alacak.
5. **Avans yeniden sınıflandırma:** her borçlandırma/tahsilat/geri-al sonrası `alacakBakiyesi` değişirse 120↔340 fark fişi (AVANS_MAHSUP veya AVANS_SINIFLAMA) yazılır.
6. `Mahsup` tablosu aynen kalır (kalem kırılımı); tahsilat fişinin 120 alacak satırları kalem bazında bölünür (tazminat payı `kalemKodu` = ilgili kalem, `aciklama` "tazminat").

**prisma/kontrol.ts eklentileri** (mevcut sayım ve fark kontrolleri korunur):
- K-A: Her fiş dengede (Σborç=Σalacak) → toplam hata 0.
- K-B: Mizan: Σ tüm satır borç = Σ alacak; hesap bazlı mizan çıktısı.
- K-C: Her cari için kimlik (madde 4); hata listesi cari bazlı (daire, rol, motor, defter, fark).
- K-D: 100/102 bakiyesi = kasa defteri son bakiyesi = açılış + Σ hareket.
- K-E: 600+601+603+602 gelir toplamı = Σ borçlandırma işlemleri + harici gelir (iptaller düşülmüş).
- K-F: Mevcut kilit rakamlar (B-3 18.241,33 ₺; B-7 4.589,78 ₺; site tahsilat oranı, vb.) değişmedi.
Not: `tahsilatOrani` DEVIR/EK_BUTCE kalemlerini ve geri alınmış işlemleri dışlar (devir dönem tahakkuku değildir).

---

## 9. Prisma şema taslağı ve paket yapısı

**Yeni model sayısı: 13.** Yeni enum: `CariTur, FisTuru, FisDurumu, KasaTuru, HesapTuru, DagitimYontemi, BorclandirmaDurumu, SorumluKural, OdemeYontemi` ve `KalemKodu += EK_BUTCE, DEVIR`. (Tüm tutarlar `...Kurus Int`; siteId + indeks her tabloda; sahte veri.)

```prisma
model Hesap { id String @id @default(cuid()); siteId String; kod String; ad String; tur HesapTuru; aktif Boolean @default(true)
  @@unique([siteId, kod]) @@index([siteId]) }

model YevmiyeFis { id String @id @default(cuid()); siteId String; no Int; tarih DateTime; tur FisTuru; aciklama String
  kaynakTur String?; kaynakId String?; durum FisDurumu @default(AKTIF)
  tersiOlanFisId String? @unique   // bu fiş hangi fişin tersi
  olusturan String?; olusturma DateTime @default(now()); satirlar YevmiyeSatir[]
  @@unique([siteId, no]) @@index([siteId, tarih]) @@index([kaynakTur, kaynakId]) }

model YevmiyeSatir { id String @id @default(cuid()); siteId String; fisId String; sira Int; hesapKod String
  cariId String?; kasaHesapId String?; kalemKodu KalemKodu?; borcKurus Int @default(0); alacakKurus Int @default(0); aciklama String?
  @@index([siteId, hesapKod]) @@index([cariId]) @@index([kasaHesapId]) @@index([fisId]) }

model CariHesap { id String @id @default(cuid()); siteId String; tur CariTur; daireId String?; kisiId String?; tedarikciId String?
  ad String; aktif Boolean @default(true); acilis DateTime?; kapanis DateTime?
  @@index([siteId, tur]) @@index([daireId]) }

model KasaHesap { id String @id @default(cuid()); siteId String; ad String; tur KasaTuru; hesapKod String; ibanSahte String?; aktif Boolean @default(true); sira Int @default(0)
  @@index([siteId]) }

model Makbuz { id String @id @default(cuid()); siteId String; no Int; yil Int; odemeId String @unique; cariId String; tarih DateTime
  tutarKurus Int; yontem OdemeYontemi; kasaHesapId String; durum KayitDurumu @default(AKTIF)
  @@unique([siteId, yil, no]) }

model AidatGrubu { id String @id @default(cuid()); siteId String; ad String; tutarKurus Int; @@unique([siteId, ad]) }

model BorclandirmaIslem { id String @id @default(cuid()); siteId String; ad String; kalem KalemKodu; yontem DagitimYontemi; donem String
  toplamKurus Int?; birimKurus Int?; vade DateTime; sorumluKural SorumluKural; kapsam String // JSON
  durum BorclandirmaDurumu; uygulamaTarihi DateTime; kararNo String?; fisId String?; tersFisId String?; planId String?; olusturma DateTime @default(now())
  @@index([siteId, durum]) }

model BorclandirmaPlan { id String @id @default(cuid()); siteId String; ad String; kalem KalemKodu; yontem DagitimYontemi; parametre String // JSON
  gun Int; vadeGunu Int; aktif Boolean @default(true); sonCalisanDonem String?; @@index([siteId]) }

model GiderGrubu { id String @id @default(cuid()); siteId String; ad String; hesapKod String; kalemKodu KalemKodu?; @@unique([siteId, ad]) }

model Tedarikci { id String @id @default(cuid()); siteId String; ad String; tur String // FIRMA | PERSONEL
  vergiNoSahte String?; ibanSahte String?; giderGrubuId String?; aktif Boolean @default(true); @@index([siteId]) }

model GiderOdeme { id String @id @default(cuid()); siteId String; giderId String; tutarKurus Int; tarih DateTime; kasaHesapId String
  yontem OdemeYontemi; bankaHareketId String? @unique; fisId String?; durum KayitDurumu @default(AKTIF); duzeltilenId String? @unique
  @@index([siteId]) @@index([giderId]) }

model HariciGelir { id String @id @default(cuid()); siteId String; grup String; tutarKurus Int; tarih DateTime; kasaHesapId String
  aciklama String?; fisId String?; durum KayitDurumu @default(AKTIF); @@index([siteId]) }
```
**Mevcut modellere eklenen alanlar (hepsi opsiyonel/varsayılanlı → mevcut veri bozulmaz):**
`Daire.aidatGrubuId?` · `Tahakkuk.cariId?, islemId?, fisId?` · `Odeme.cariId?, kasaHesapId?, yontem (varsayılan NAKIT), fisId?` · `Gider.tedarikciId?, giderGrubuId?, belgeNo?, belgeTarihi?, fisId?` · `BankaHareket.kasaHesapId?` · `SiteAyar.sonFisNo Int, sonMakbuzNo Int, kilitTarihi DateTime?, sorumluKurallari String, devirTazminat Boolean` · `Site` ters ilişkileri.

**Paket yapısı — `packages/muhasebe` (saf fonksiyonlar, UI/DB bağımsız, `packages/hesap`'a bağımlı):**
```
src/hesap-plani.ts     VARSAYILAN_HESAP_PLANI, kalemHesabi(kalem), giderGrubuHesabi
src/fis.ts             fisDengeli(), fisDogrula(), tersFis(fis, gerekce)
src/uretici/           borclandirmaFisi, tahsilatFisi (avans ayrımı), avansMahsupFisi, giderTahakkukFisi,
                       giderOdemeFisi, virmanFisi, hariciGelirFisi, acilisFisi, tazminatDeltaFisi, avansSiniflamaFisi
src/defter.ts          mizan(), cariEkstre(), kasaDefteri(), kalemFonBakiyesi()
src/uzlastirma.ts      cariUzlastir(motorSonuc, satirlar) → {tamam, fark}
src/index.ts
```
`packages/hesap` ek: `agirlikliDagit(tutar, agirliklar[])` (m²/kişi/arsa payı/eşit; `giderDagit` bunun üzerine ince sarmalayıcı, davranış değişmez) ve `borclandirmaDagit(yontem, daireler, parametre)`.

---

## 10. Ekranlar (frontend; her biri en çok 3 tık)

1. **Borçlandır** (`/borclandir`): (tık 1) tür kartı seç → tek form: dönem, yöntem, tutar/grup, vade, kapsam, sorumlu kural, ileri tarih/tekrar → canlı önizleme tablosu (daire, cari, tutar, toplam; Σ = toplam ✓) → (tık 2) "Uygula" (veya "Zamanla"). Sekme **İşlem geçmişi**: işlem listesi, detay, (tık 3) "Geri al" (uyarı + gerekçe).
2. **Cari/Ekstre** (`/cari`, daire detayından da): arama (daire/ad) + borçlu filtresi → cari satırı (malik/kiracı ayrı) → (tık 1) ekstre; üstte kalem bazlı bakiye (aidat/yakıt/demirbaş ayrı) ve güncel tazminat; (tık 2) "Yazdır". Satırda "Tahsilat al" kısayolu.
3. **Tahsilat + Makbuz** (`/tahsilat`): daire/cari seç → tutar, yöntem, kasa → mahsup önizlemesi ("neden" ile) → (tık 3) Kaydet → makbuz önizleme + Yazdır. Toplu: banka eşleştirme ekranındaki "Tümünü onayla" aynı fişleri üretir.
4. **Kasa-Banka** (`/kasa`): kasa/banka kartları (bakiye) → hesap tıkla → kasa defteri; üstte "Virman", "Harici gelir" düğmeleri (iki küçük form); devir/açılış girişi kurulumda.
5. **Giderler / Ödenecekler** (`/giderler`): sekmeler Ödenecekler · Tüm giderler · Tedarikçiler/Personel; fatura yükle (mevcut akış) → doğrulama + öneriler → Onayla; listeden "Öde" (kısmi) → kasa seç → Kaydet. Gider grupları tanım ekranı ayarlarda.
Ortak: Fiş görünümü (her işlemde "Muhasebe kaydı" açılır paneli: fiş no, satırlar); Muhasebe → Mizan (salt okunur) demo için.

---

## 11. Demo verisi etkisi

**Korunacaklar:** 48 daire, 62 DaireKisi kaydı, 200 banka hareketi (kontrol.ts sayımları); B-3 18.241,33 ₺; B-7 4.589,78 ₺; tüm daire bakiyeleri, kalem bakiyeleri, tahsilat oranı, "Paranız nereye gitti" oranları, mevcut e2e metinleri.
**Seed adımları (sıra önemli):**
1. Mevcut seed aynen (daire, kişi, tahakkuk, ödeme, mahsup, gider, banka).
2. Hesap planı (27 hesap), Kalem'e EK_BUTCE/DEVIR, KasaHesap (Nakit Kasa, Banka-1, Banka-2), GiderGrubu varsayılanları, AidatGrubu (2-3 grup; borçlandırma önizlemesi için, mevcut tahakkuk tutarlarını değiştirmez).
3. CariHesap: 48 malik carisi; aktif kiracısı olan dairelere (62−48=14 beklenir; seed'e göre doğrulanacak) kiracı carisi.
4. Backfill: mevcut Tahakkuk/Odeme hepsi **malik carisine** bağlanır (`cariId`), her ödeme kasaya (kaynak BANKA → Banka-1, MANUEL → Nakit Kasa) bağlanır; tarih sırasıyla BORCLANDIRMA (kalem+dönem bazlı toplu fişler), TAHSILAT, TAZMINAT_TAHAKKUK (delta, DEMIRBAS hariç tüm tarihlerde ödeme tarihli + DEMO_BUGUN'da son fark), gider backfill (ONAYLI giderler → tahakkuk fişi; vadesi geçmiş olanlar ödenmiş sayılır, yakın vadeliler ödenecekte kalır; `Tedarikci` kayıtları `Gider.tedarikci` metinlerinden türetilir).
5. Açılış fişi (ACILIS): kasa/banka açılış bakiyeleri sahte ama anlamlı; **devir bakiyeleri yalnız kilit olmayan birkaç dairede ve sakin ekranlarda kullanılan dairelerin dışında**; devir tutarı seed tarihleri geçmişten alınır. AÇIK SORU: devir tazminatı seçimi (§4) — B-3/B-7'ye dokunmamak için devir bu iki dairede yok.
6. Demo kiracı örneği: kilit olmayan 1-2 dairede kiracı carisi borcu ve ekstresi (malikten ayrı), geleceğe dönük bir "Aralık aidatı" borçlandırması **uygulanmamış taslak** olarak hazır (demo anında uygulanır).
7. `kontrol.ts` çalışır: K-A..K-F hepsi geçmeli; B-3/B-7 satırı otomatik doğrulanır.
Risk: SQLite `SUM` Int doğru; seed süresi artar (fiş sayısı) — yeniden kurulum hedefi < 30 sn (AÇIK SORU).

---

## 12. Test senaryoları (≥ 15; `packages/muhasebe` Vitest + `kontrol.ts`)

1. Fiş dengesi: her üretici çıktısında Σborç = Σalacak (tüm 12 fiş türü).
2. Dengesiz/negatif/çift taraflı satır → `fisDogrula` hata verir; float girdi reddedilir.
3. Borçlandırma ESIT: 48 daire, toplam 100.000,01 ₺ → Σ pay = toplam, kuruş artığı mevcut kurala göre.
4. Borçlandırma M2 ve ARSA_PAYI ve KISI_BASI: Σ pay = toplam; arsa payı paydası uyuşmazsa hata.
5. Tahsilat tam: 100 B / 120 A; cari bakiyesi sıfırlanır; kasa defteri bakiyesi artar.
6. Fazla ödeme: 120 A + 340 A ayrımı; `340 = alacakBakiyesiKurus`.
7. Avans mahsubu: yeni borçlandırma sonrası 340→120 fişi; net bakiye motorla aynı.
8. Ters fiş: orijinal `TERS_EDILDI`, ters fiş satırları simetrik; ikisinin etkisi toplamda 0; ters fişin tersi alınamaz (çift iptal engeli).
9. Mizan: karışık 30 işlem sonrası Σborç = Σalacak; hesap bazlı bakiyeler elle hesapla eşleşir.
10. Virman: kasa A + banka B; Σ kasa+banka değişmez; gelir/gider hesabı değişmez; aynı hesaba virman hata.
11. Kısmi gider ödemesi: 3.600 gider, 1.000 + 2.600 ödeme → kalan 0; fazlası hata; 320 bakiyesi = kalan.
12. Gider tahakkuku + dağıtım: 720 B/320 A ve 120 B/601 A; Σ dağıtım = gider tutarı.
13. Kiracı/malik ayrımı: aynı dairede iki cari; AIDAT=KIRACI kuralı → kiracıya, DEMIRBAS=MALIK → malike; kiracı ödemesi malik borcuna **mahsup edilmez**; daire toplamı = iki cari toplamı.
14. Tazminat delta: iki kez çalıştırınca ikincide fiş yok (idempotent); geriye dönük tahsilat sonrası negatif düzeltme fişi; 120 bakiyesi motor `borcBakiyesiKurus` ile aynı.
15. Uzlaşma kimliği: 48 daire seed sonrası her cari için fark = 0 (`cariUzlastir`); kasten bozulmuş fişte kontrol hata verir.
16. Borçlandırma geri al: ters fiş + tahakkuk IPTAL; üzerine ödeme varsa fazlası 340'a geçer; kilit rakamlar işlem öncesi/sonrası aynı kalır (geri al + yeniden uygula).
17. Devir/açılış fişi: 120/500 ve 500/340 yönleri; DEVIR kalemi `tahsilatOrani` dışında.
18. Makbuz numaraları: ardışık, boşluksuz, eşzamanlı iki tahsilatta çakışma yok; iptalde no yeniden kullanılmaz.
19. Ödemeden ileri tarihli borçlandırma: zamanlanmış işlem tarihi gelmeden bakiyeyi etkilemez.
20. Kilit rakam regresyonu: B-3 = 18.241,33 ₺, B-7 = 4.589,78 ₺ backfill sonrası (motor ve cari ekstre birlikte).

---

## 13. Hukuki riskler ⚠️ (hukuk ajanına gidecek)

1. **Kiracı carisi:** yönetim planı/KMK ile kiracıya aidat borcu yüklenebilir mi; yönetici kiracı borcu için malike başvurabilir mi; müteselsil sorumluluk; kiracı ödemesinin malik borcuna sayılması.
2. **Malik değişimi (devir):** eski borç eski malikte mi, yeni malikte mi, müteselsil mi; cari kapanışı/yeni cari nasıl.
3. **Devir bakiyesine gecikme tazminatı** işlemeli mi; yönetim devir tutanağıyla devralınan borçlarda başlangıç tarihi.
4. **Gecikme tazminatının muhasebe niteliği (642)** ve KMK m.20 oranı/yönetim planı ile değişebilirliği (zaten DOĞRULANMADI işaretli).
5. **Defter yükümlülüğü:** KMK karar defteri; işletme defteri/yevmiye için noter tasdiki; sistem çıktısı ne kadar "resmî" sayılır; hangi ibareler konmalı ("TASLAK — yönetici imzasıyla…"); saklama süresi.
6. **Tahsilat makbuzu:** biçim, numara sürekliliği, imza/kaşe, VUK'a göre belge niteliği; e-posta/yazdırma.
7. **Avans/fazla ödeme:** iade yükümlülüğü, otomatik mahsup (TBK m.100 ile uyum), yönetim planı iznine bağlı mı.
8. **Fon ayrımı:** yakıt/demirbaş/ek bütçe toplananın amaç dışı kullanımı; ayrı banka hesabı zorunlu mu; genel kurul kararı gereği.
9. **Otomatik aylık borçlandırma:** aidat tutarının karar dayanağı (kararNo zorunlu mu), karar değişince geriye dönük borçlandırma, bildirim yükümlülüğü.
10. **Borçlandırmayı geri alma ve ters kayıt:** tahsilat yapılmış kayıtta iade/ bildirim; denetim izi kullanıcıyla.
11. **Demirbaş:** aktifleştirme vs gider; satış/hurda.
12. **Personel maaş/SGK/vergi** bilgisinin kurul ve sakin görünürlüğü (KVKK), tedarikçi IBAN verisi saklama.
13. **Banka hesabı site adına olmalı mı**; yönetici kişisel hesabı kullanımı uyarısı.
14. **Dönem kilidi:** denetçi raporundan sonra kilit; kilit sonrası düzeltmenin hukuki izi.

---

## 14. Demo senaryosu ve "vay be" anları (bu spec'ten en çok 5)

1. **Borçlandır:** "Aralık aidatı" → m² yöntemi → 48 daire önizleme (Σ = toplam ✓) → Uygula → 10 sn. "Yanlış oldu" → Geri al → rakamlar eski haline (kilit rakamlar sabit).
2. **Tahsilat+Makbuz:** B-7 kapıda nakit öder → mahsup önizlemesi "neden" ile → makbuz no ile yazdır; kasa bakiyesi anında artar.
3. **Malik/Kiracı ayrı cari ekstre:** aynı dairede iki ekstre; aidat kiracıda, demirbaş malikte; yazdır.
4. **Her kuruşun izi:** herhangi bir işlemde "Muhasebe kaydı" paneli + Mizan dengede ✓ + "Defter = Motor: 48/48 daire uzlaştı ✓" rozeti.
5. **Fatura → Ödenecekler → kısmi ödeme:** fatura yükle (OCR hazır cevap) → tedarikçi/grup önerisi (gerekçeyle) → onayla → 1.000 ₺ kısmi öde → kalan ve kasa güncellenir.

**Kabul kriterleri (özet):** (1) §12 testleri yeşil; (2) `kontrol.ts` K-A..K-F geçer; (3) B-3/B-7 ve diğer kilit rakamlar değişmez; (4) beş ekran ≤ 3 tık; (5) her AI çıktısında güven + gerekçe, DEMO_MODE'da hazır cevap; (6) kayıt hiçbir yerde silinmez, düzeltme ters fişle; (7) hukuki metin içeren çıktıların başında `TASLAK — AVUKAT ONAYI BEKLİYOR`.

**AÇIK SORU özeti:** dönem kilidi sonrası düzeltme · devir tazminatı · banka hesabı=fon bağı · tedarikçi avansı (159) · m² küsurat · seed süresi hedefi · demo kiracı dairesi seçimi · otomatik aylık borçlandırmada onay eşiği.
