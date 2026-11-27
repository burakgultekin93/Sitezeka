# Kalevar Demo Sitesi — Demo Veri Seti

> **TÜM VERİ SAHTEDİR.** İsimler, telefonlar, e-postalar, adresler ve tutarlar uydurmadır.
> Gerçek kişi, TCKN, IBAN ve gerçek adres YOKTUR. Telefonlar 0555 000 00 xx biçimindedir.
> E-posta alan adı: ornek.test. Tedarikçi adları "DEMO" ile başlar.

Referans tarih: **28.11.2026**. Üretici: `demo-veri-uret.mjs` (sabit tohum 20261128).
Yeniden üretmek için: `node demo-dosyalar/demo-veri/demo-veri-uret.mjs`

## Dosyalar

| Dosya | İçerik | Kayıt |
|---|---|---|
| `site.json` | Site, 3 blok (A, B, C), 48 bağımsız bölüm, her dairede arsa payı (pay/payda, payda 12000, toplam pay 12000) | 48 daire |
| `kisiler.json` | 50 malik kaydı (48 daire, 2 daire paylı mülkiyet) + 12 kiracı | 62 kayıt |
| `tahakkuklar.json` | Aidat (Haziran–Kasım 2026, 6 ay), yakıt (Kasım 2026, kış sezonu), demirbaş (Eylül 2026, daire başı tek tahakkuk) | 384 kayıt |
| `odemeler.json` | Tahsilat hareketleri; her ödemenin `mahsup` listesi tahakkuklara dağılımı | 269 kayıt (24 nakit) |
| `banka-ekstresi.csv` | Banka ekstresi, 01.09.2026–28.11.2026, ayraç `;`, tutar ve bakiye "1500,00" biçiminde (kuruş ayraçlı, binlik ayraçsız) | 200 satır |
| `banka-ekstresi-cevap.json` | Ekstre için beklenen eşleşme (cevap anahtarı, QA ve eşleştirme testi için) | 200 kayıt |
| `yukumlulukler.json` | Yükümlülük tanımları ve 6 aylık olaylar (asansör, jeneratör, hidrofor, kazan, personel maaşı, elektrik, su, doğalgaz, temizlik) | 9 tanım, 46 olay |

## Para ve tarih biçimi
- Tüm JSON tutarları **kuruş cinsinden tam sayı** (ör. 150000 = 1.500,00 TL). Float kullanılmaz.
- Tarihler ISO biçimindedir (YYYY-MM-DD); CSV'de dd.mm.yyyy.
- Aidat = pay x 600 kuruş (tam sayı, yuvarlama gerekmez). Ortalama daire aidatı 1.500,00 TL.

## Özel senaryolar

**Borçlu daireler (bilerek):**
- B-3: Haziran–Kasım aidat hiç ödenmedi; Kasım yakıt ve Eylül demirbaş da açık.
- B-7: Temmuz–Ekim aidat açık; Kasım aidatın yalnızca 500,00 TL'si ödendi (kısmi).
- B-11: Ağustos–Ekim aidat açık (3 ay).
- B-14: Eylül–Kasım aidat açık (3 ay).
- A-12: Ekim ve Kasım aidat, Kasım yakıt ve Eylül demirbaş açık (aidat + yakıt + demirbaş borçlu).

**Geç ödeyenler:** 7 daire her tahakkuku 20–85 gün sonra öder; bugünden sonrası açıktır.
**Kısmi ödeme:** 4 daire (B-16, B-9, A-7, C-4) Ekim aidatının %60'ını öder, kalanı açıktır.
**Zamanında ödeyenler:** kalan daireler, tahakkuk vadesinden 0–4 gün içinde öder.

**Belirsiz banka satırı:** C-6 malikinin adı Ahmet Yalkın'dır; ekstrede "AHMET Y. ODEME" olarak geçer (düşük güven).

**Eksik yükümlülükler (Kasım 2026, bugün itibarıyla yapılmadı):** asansör bakımı (YK-01), jeneratör bakımı (YK-02), hidrofor bakımı, 6 aylık (YK-03), su faturası (YK-07).

**Kapsam dışı (bilinçli):** kiracı değişimi tarihçesi ve pasif malikler yok. Yakıt yalnızca Kasım 2026'da tahakkuk etti (pencere içindeki tek kış ayı). Demirbaş tek tahakkuk.

## Ekstre eşleştirme karışımı
Ekstredeki 126 gelir satırının kalitesi karışıktır (cevap anahtarında `kategori` alanı):
- Yüksek güven: "A12 KASIM AIDAT", "B-7 AIDAT ODEME" biçimleri
- Orta: ad-soyad ("ozlem kaleli aidat"), yazım hatalı ("EKIM AIDTA C5")
- Düşük: baş harf + soyad ("AHMET Y. ODEME"), referans no ("EFT 412345 GONDEREN"), yanlış daire kodu
- Gider satırları (elektrik, doğalgaz, maaş, bakım), işlem masrafları ("EFT MASRAFI"), faiz, tanımlanamayan gelenler

## Borç özeti (28.11.2026 itibarıyla, vadesi geçmiş açık tutarlar)

Borç tutarlarının kaynağı: borc-ozeti.md (prisma/kontrol.ts üretir)

### B blok, 3+ ay borçlu daireler (hesap motoru kaynaklı)
| Daire | Borçlu ay (aidat) | Anapara (TL) | Gecikme tazminatı (TL) | Toplam (TL) |
|---|---|---|---|---|
| B-3 | 6 | 15850,73 | 2390,60 | 18241,33 |
| B-7 | 4 | 4833,95 | 338,84 | 5172,79 |
| B-11 | 3 | 3499,84 | 191,44 | 3691,28 |
| B-14 | 3 | 6064,32 | 324,51 | 6388,83 |

### Diğer borçlu daireler (motor doğrulaması yapılmadı, yalnızca bilgi amaçlı)
| Daire | Malik (sahte) | Açık borç | Açık dönem | Kalemler | En eski vade |
|---|---|---|---|---|---|
| A-10 | Serkan Karaca | 5929,76 TL | 3 | AIDAT, DEMIRBAS, YAKIT | 30.09.2026 |
| A-12 | Ebru Karaca | 3800,09 TL | 3 | AIDAT, DEMIRBAS, YAKIT | 30.09.2026 |
| A-2 | Tuğba Eroğlu | 3471,55 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| A-7 | Kadir Taşkent | 948,00 TL | 1 | AIDAT | 05.10.2026 |
| A-8 | Özlem Kaleli | 1810,98 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| B-13 | Tuğba Arslanbek | 2819,06 TL | 2 | AIDAT, DEMIRBAS, YAKIT | 30.09.2026 |
| B-15 | Özlem Akgül | 2038,91 TL | 2 | AIDAT, DEMIRBAS, YAKIT | 30.09.2026 |
| B-16 | Oğuz Mutlu | 533,00 TL | 1 | AIDAT | 05.10.2026 |
| B-9 | Kemal Tarhanlı | 418,00 TL | 1 | AIDAT | 05.10.2026 |
| C-13 | Ayşe Durgun | 3321,14 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| C-15 | Selin Pamukçu | 2736,71 TL | 2 | AIDAT, YAKIT | 05.10.2026 |
| C-4 | Selçuk Demirkan | 382,00 TL | 1 | AIDAT | 05.10.2026 |

**Kontroller:**
- B blokta 3+ ay borçlu daire: B-11, B-14, B-3, B-7 (4 adet; tutarlar yukarıdaki tablodan)
- Aidat + yakıt + demirbaş borçlu daire: A-10, A-12, B-13, B-15, B-3

## Doğrulama (üretici script çalışırken otomatik kontrol eder)
- 48 daire (A, B, C; her blokta 16); arsa payı toplamı 12000 = payda
- Yakıt dağıtımı toplamı 4.800.000 kuruş; aidat toplamı 6 ay x 7.200.000 kuruş
- Her ödemenin mahsup toplamı = ödeme tutarı; hiçbir tahakkuk fazla ödenmez
- Ekstre tam 200 satır; bakiye satır satır tutarlı (açılış 412350,80, kapanış 326740,41 TL)

## Bilinen sınırlar
- Ekstre yalnızca gelen havaleleri ve giderleri içerir; nakit ödemeler ekstrede yoktur.
- Yakıt ve demirbaş dışındaki kalemler yoktur (sözleşme, sigorta, peyzaj tanımlı değil).
- Eksik listesinde gösterilen "yapılmadı" olayları bu tarih için kasıtlıdır.
