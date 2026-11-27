# Kalevar Demo Sitesi — Demo Veri Seti

> **TÜM VERİ SAHTEDİR.** İsimler, telefonlar, e-postalar, adresler ve tutarlar uydurmadır.
> Gerçek kişi, TCKN, IBAN ve gerçek adres YOKTUR. Telefonlar 0555 000 00 xx biçimindedir.
> E-posta alan adı: ornek.test. Tedarikçi adları "DEMO" ile başlar.

Referans tarih: **28.11.2026**. Üretici: `scripts/demo-veri-uret.ts` (sabit tohum 20261128; ödeme tutarları `packages/hesap` motoruyla, gecikme tazminatı dahil hesaplanır).
Yeniden üretmek için: `pnpm exec tsx scripts/demo-veri-uret.ts` sonra `pnpm db:seed`

## Dosyalar

| Dosya | İçerik | Kayıt |
|---|---|---|
| `site.json` | Site, 3 blok (A, B, C), 48 bağımsız bölüm, her dairede arsa payı (pay/payda, payda 12000, toplam pay 12000) | 48 daire |
| `kisiler.json` | 50 malik kaydı (48 daire, 2 daire paylı mülkiyet) + 12 kiracı | 62 kayıt |
| `tahakkuklar.json` | Aidat (Haziran–Kasım 2026, 6 ay), yakıt (Kasım 2026, kış sezonu), demirbaş (Eylül 2026, daire başı tek tahakkuk) | 384 kayıt |
| `odemeler.json` | Tahsilat hareketleri; her ödemenin `mahsup` listesi tahakkuklara dağılımı | 259 kayıt (25 nakit) |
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

**Geç ödeyenler:** 7 daire (B-13, B-15, A-8, A-2, C-13, A-10, C-15) tahakkukları vadeden 20–85 gün sonra, ödeme gününe kadarki gecikme tazminatı dahil öder; ödeme günü bugünden sonraya düşen tahakkuklar açıktır.
**Kısmi ödeme:** 4 daire (B-16, B-9, A-7, C-4) Ekim aidatının %60'ını öder, kalanı açıktır.
**Zamanında ödeyenler:** kalan daireler vade günü veya 0–4 gün öncesinde öder (tazminat 0, anapara kalıntısı yok).

**Belirsiz banka satırı:** C-6 malikinin adı Ahmet Yalkın'dır; ekstrede "AHMET Y. ODEME" olarak geçer (düşük güven).

**Eksik yükümlülükler (Kasım 2026, bugün itibarıyla yapılmadı, toplam 4):** asansör bakımı (YK-01), jeneratör bakımı (YK-02), hidrofor bakımı (6 aylık, YK-03), su faturası (YK-07).

**Kapsam dışı (bilinçli):** kiracı değişimi tarihçesi ve pasif malikler yok. Yakıt yalnızca Kasım 2026'da tahakkuk etti (pencere içindeki tek kış ayı). Demirbaş tek tahakkuk.

## Ekstre eşleştirme karışımı
Ekstredeki 115 gelir satırının kalitesi karışıktır (cevap anahtarında `kategori` alanı):
- Yüksek güven: "A12 KASIM AIDAT", "B-7 AIDAT ODEME" biçimleri
- Orta: ad-soyad ("ozlem kaleli aidat"), yazım hatalı ("EKIM AIDTA C5")
- Düşük: baş harf + soyad ("AHMET Y. ODEME"), referans no ("EFT 412345 GONDEREN"), yanlış daire kodu
- Gider satırları (elektrik, doğalgaz, maaş, bakım), işlem masrafları ("EFT MASRAFI"), faiz, tanımlanamayan gelenler

## Borç özeti (28.11.2026 itibarıyla, vadesi geçmiş açık anapara)
Vadesi geçmiş anapara borcu olan daire sayısı: **16** (prisma/kontrol.ts bu sayıyı ve listeyi veritabanıyla karşılaştırır).

| Daire | Malik (sahte) | Açık anapara | Açık dönem | Kalemler | En eski vade |
|---|---|---|---|---|---|
| A-10 | Serkan Karaca | 5679,76 TL | 2 | AIDAT, YAKIT | 05.10.2026 |
| A-12 | Ebru Karaca | 3800,09 TL | 3 | AIDAT, DEMIRBAS, YAKIT | 30.09.2026 |
| A-2 | Tuğba Eroğlu | 3471,55 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| A-7 | Kadir Taşkent | 948,00 TL | 1 | YAKIT | 15.11.2026 |
| A-8 | Özlem Kaleli | 1810,98 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| B-11 | Ebru Erdoğmuş | 3155,92 TL | 3 | AIDAT, DEMIRBAS, YAKIT | 05.09.2026 |
| B-13 | Tuğba Arslanbek | 2569,06 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| B-14 | Gül Demirkan | 5745,25 TL | 3 | AIDAT, DEMIRBAS, YAKIT | 05.09.2026 |
| B-15 | Özlem Akgül | 714,91 TL | 1 | YAKIT | 15.11.2026 |
| B-16 | Oğuz Mutlu | 533,00 TL | 1 | YAKIT | 15.11.2026 |
| B-3 | Mustafa Özgüven | 15850,73 TL | 6 | AIDAT, DEMIRBAS, YAKIT | 05.06.2026 |
| B-7 | Mehmet Karaca | 4268,29 TL | 4 | AIDAT, DEMIRBAS, YAKIT | 05.08.2026 |
| B-9 | Kemal Tarhanlı | 418,00 TL | 1 | YAKIT | 15.11.2026 |
| C-13 | Ayşe Durgun | 3321,14 TL | 1 | AIDAT, YAKIT | 05.11.2026 |
| C-15 | Selin Pamukçu | 2736,71 TL | 2 | AIDAT, YAKIT | 05.10.2026 |
| C-4 | Selçuk Demirkan | 382,00 TL | 1 | YAKIT | 15.11.2026 |

### B blok, 3+ ay aidat borçlu daireler (hesap motoru)
| Daire | Borçlu ay (aidat) | Anapara (TL) | Gecikme tazminatı (TL) | Toplam (TL) |
|---|---|---|---|---|
| B-3 | 6 | 15850,73 | 2390,60 | 18241,33 |
| B-7 | 4 | 4268,29 | 321,49 | 4589,78 |
| B-11 | 3 | 3155,92 | 179,70 | 3335,62 |
| B-14 | 3 | 5745,25 | 315,81 | 6061,06 |

**Kontroller:**
- B blokta 3+ ay borçlu daire: B-11, B-14, B-3, B-7 (4 adet)
- Aidat + yakıt + demirbaş borçlu daire: A-12, B-11, B-14, B-3, B-7

## Doğrulama (üretici script çalışırken otomatik kontrol eder)
- 48 daire (A, B, C; her blokta 16); arsa payı toplamı 12000 = payda
- Yakıt dağıtımı toplamı 4.800.000 kuruş; aidat toplamı 6 ay x 7.200.000 kuruş
- Her ödemenin mahsup toplamı = ödeme tutarı; hiçbir tahakkuk fazla ödenmez
- Ekstre tam 200 satır; bakiye satır satır tutarlı (açılış 412350,80, kapanış 319943,83 TL)

## Bilinen sınırlar
- Ekstre yalnızca gelen havaleleri ve giderleri içerir; nakit ödemeler ekstrede yoktur.
- Yakıt ve demirbaş dışındaki kalemler yoktur (sözleşme, sigorta, peyzaj tanımlı değil).
- Eksik listesinde gösterilen "yapılmadı" olayları bu tarih için kasıtlıdır.
