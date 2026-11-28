# QA Turu 2 (G-35) — Son QA turu + demo provası

**Tarih:** 2026-11-28 · **Kapsam:** lint, birim test, e2e, demo provası (21 adım, 1440px + 390px), tutarlılık, görsel kontrol, kişisel veri taraması · **Kod değişikliği:** yok · **Commit:** yok

**Özet: 242 test geçti, 3 kaldı (birim 196/196 geçti; e2e 27/28, kalan g29; prova 19/21 adım, kalan 01 ve 15), 9 bulgu (0 kritik; 1 yüksek, 4 orta, 4 düşük).**

## 1. Otomatik kontroller

| Kontrol | Komut | Sonuç |
|---|---|---|
| Demo sıfırlama | `pnpm demo:sifirla` | Geçti (48 daire, 62 kişi, 200 banka hareketi, Kontrol TAMAM, motor-DB fark 0) |
| Lint | `pnpm lint` | Geçti (çıkış 0; tsc tüm paketlerde hatasız) |
| Birim test | `pnpm test` | Geçti: hesap 40/40 (3 dosya), takvim 23/23, genel-kurul 35/35, eslestirme 44/44, fatura 28/28, asistan 26/26 → **196/196**. apps/web'de test script'i yok (7/8 proje) |
| Build | `pnpm demo` içindeki `next build` | Geçti ("Compiled successfully"; uyarı yalnız Prisma package.json deprecation) |
| E2E (mevcut) | `pnpm test:e2e` | **27 geçti, 1 kaldı** (28 test). Kalan: `g29.spec.ts:12` genel kurul — `waitForLoadState("networkidle")` 30 sn aşımı, 2/2 tekrar (QA2-03) |
| Demo sunucu | `pnpm demo` (arka plan) | Port 3000 boştu; hazır oldu (HTTP 200, 3 dk limit içinde). Durduruldu (yalnızca kendi süreç ağacı). Ara sıfırlama için bir kez durdurup yeniden başlatıldı |

## 2. Demo provası (adım tablosu)

Prova dosyası: `apps/web/e2e/prova.spec.ts` (yeni, Müdür kararı: kalıcı tutulsun mu). Ekran görüntüleri: `demo-ekran/prova/`. Ham sonuç: `demo-ekran/prova/sonuc.json`. Süre: adımın tıklamadan doğrulamaya kadar ölçümü; 3 sn üstü yok.

| Adım | Beklenen | Gerçek | Geçti/kaldı | Süre |
|---|---|---|---|---|
| 01 Panel açılış | 16 gecikmiş · tahsilat %88,7 | 16 gecikmiş · tahsilat **%88.7** | **KALDI** (QA2-01) | 0,15 sn |
| 02 Asistan ana soru | 4 daire · 32.227,79 ₺ · 4 taslak | 4 satır · 32.227,79 ₺ · 4 taslak · cevap 1,4 sn | Geçti | 1,4 sn |
| 03 Bakiye B-7 | 4.589,78 ₺ (Birleşik) | Birleşik 4.589,78 ₺ · kalem sekmesi var | Geçti (*) | 0,1 sn |
| 04 Ayarlar tahsilat | önizleme görünür | önizleme görüldü | Geçti (zayıf kontrol: yalnız varlık) | 0,1 sn |
| 05 Banka ekstre + neden | 200 · 131 yüksek · 63 · 6 | 200 satır · 131/63/6 · neden açıldı · bekleyen 200 | Geçti | 1,3 sn |
| 06 Toplu onay 131 | onay penceresi 131 · özet 69 | onay 131 · özet 69 satır | Geçti | 1,1 sn |
| 07 Panel bekleyen düşer | bekleyen 69 | 69 | Geçti | 0,1 sn |
| 08 Banka sıfırla | bekleyen 200 | 200 | Geçti | 0,6 sn |
| 09 Fatura elektrik dağıt | 4.872,35 ₺ · 48 daireye dağıtıldı | 4.872,35 ₺ · 48 daireye dağıtıldı | Geçti | 2,4 sn |
| 10 Asansör sarı alanlar | faturaTuru + aboneNo sarı; AI notu | sarı alanlar var; "AI notu" metni görüldü | Geçti | 2,2 sn |
| 11 Fatura sıfırla | "Henüz fatura girilmedi" | sıfırlandı | Geçti | 0,9 sn |
| 12 Takvim | Kasım 2026: 4 eksik (Bakım 3, Fatura 1) | aynı | Geçti | 0,4 sn |
| 13 Genel kurul hazırlık | DOĞRULANMADI rozeti | görüldü | Geçti | 0,4 sn |
| 14 Hızlı katılım | 32/48 · SAĞLANDI | Hazır: 32/48 bölüm · 8.067/12.000 arsa payı | Geçti | 0,1 sn |
| 15 Hızlı oylama, madde 4 | madde 4 RET + "sayı var / pay yok" uyarısı | madde 4 **RET**, uyarı **yok**; gerekçe "sayı 24/48 (≥25 gerekli) ve pay 5160/12000 (≥6001 gerekli) sağlanmadı" | **KALDI** (QA2-02) | 0,3 sn |
| 16 Belgeler .docx | 4 link 200 · wordprocessingml | cagri, hazirun, tutanak, karar-defteri: 200 | Geçti | 0,2 sn |
| 17 Genel kurul sıfırla | Hazır: 0/48 | 0/48 | Geçti | 0,5 sn |
| 18 Sakin B-7 | 4.589,78 ₺ · "Paranız nereye gitti?" | aynı; site aidat oranı %88,7 | Geçti | 0,9 sn |
| 19 Mobil 390 panel | taşma yok | taşma yok | Geçti | 0,4 sn |
| 20 Mobil 390 sakin B-7 | taşma yok | taşma yok | Geçti | 0,4 sn |
| 21 Mobil 390 banka | taşma yok | taşma yok | Geçti | 0,8 sn |

(*) İlk denemede adım 03 "4.589,78" değerini varsayılan Kalem bazlı görünümde aradı ve kaldı. Bu benim test sırası hatamdı; B-7 toplamı varsayılan görünümde yok, Birleşik sekmesinde var. Düzeltilip geçti. Ürün hatası değildir.

Prova: 21 adımdan 19'u geçti, 2'si kaldı. Yukarıdaki iki kaldı adım ürün bulgusudur (QA2-01, QA2-02); test kodu bu bulguları gizlemez.

## 3. Demo kontrol listesi (`docs/PLAN-DEMO.md` sonu)

| Madde | Durum | Kanıt |
|---|---|---|
| Giriş → panel 2 sn | Geçti | Adım 01 ~0,15 sn (yerel prod build) |
| Kalem ve birleşik bakiye eşit | Kısmi | B-7: 3.636,22 + 678,97 + 274,59 = 4.589,78 = birleşik. Tüm daireler bu turda taranmadı (QA-turu-1'de fark 0) |
| Gecikme tazminatı hukuk senaryolarıyla birebir | Geçti (birim) | hesap 40/40. Hukuk onayı ayrı bekliyor |
| Fatura → dağıtım önizlemesi → onay | Geçti | Adım 09 |
| Banka: ≥%80 doğru öneri, kalanlar elle eşlenir | Geçti (kısmi) | eslestirme dogruluk: kural+demoAI 110/115 (%95,7), hatalı 0. Elle eşleme arayüzü bu turda test edilmedi |
| Eksik listesi doğru | Geçti | Adım 12; takvim 23/23 |
| .docx malik/arsa payı ile dolu, TASLAK | Kısmi | 4 belge 200 + docx tipi; TASLAK başlığı görüldü. Belge içeriğindeki malik/arsa payı alanları açılıp okunmadı |
| AI Asistan 5 örnek soru | **Kısmi, 2 sapma** | 5 soru de cevap verdi. "Tahsilat" %87,6 (beklenen %88,7). "Genel kurul" nisap/oylama özeti yok (QA2-04, QA2-05) |
| Sakin portalı 390px | Geçti | Adım 20; sakin testi (g33) |
| Gerçek kişisel veri yok | Geçti (koşullu) | Bkz. §5 |
| Türkçe karakter, tarih, TL biçimi | **KALDI** | Türkçe karakterler ve TL biçimi doğru; yüzde ondalığı "%88.7" (QA2-01) |

## 4. Tutarlılık kontrolleri

- **Genel kurul 32 mi 34 mü?** Hızlı katılım sonrası hazır = **32/48** (senaryo doğru). Ekranda **34** görülmesinin nedeni: g29 e2e akışındaki vekil adımı. İki vekil kaydedilince hazır sayısı **34/48** (pay 8.807) oluyor. Yani vekil, hazır sayısına ekleniyor. Bu bir hata değil ama senaryoda açıklanmamış (QA2-06). Senaryodaki "29/48 · 7.341" değerleri **madde 3**'e (Denetçi raporu) ait, genel katılım değil.
- **Panel ve sakin tahsilat oranı:** değer aynı (**88,7**). Biçim farklı: panel `%88.7`, sakin `%88,7` (QA2-01).
- **Asistan "tahsilat" oranı:** **%87,6** (yalnız Kasım 2026: 105.139,25 / 120.000). Panelde ve senaryoda **%88,7** (son 6 ay). İki farklı tanım, etiketsiz (QA2-04).
- **B blok toplamı:** 18.241,33 + 4.589,78 + 3.335,62 + 6.061,06 = **32.227,79** ✓. Asistan ile eşleşiyor.
- **Kalem toplamı (B-7):** 3.636,22 + 678,97 + 274,59 = 4.589,78 ✓.
- **Madde 4 oyları:** 24 + 8 = 32 hazır bölüm; 5.160 + 2.907 = 8.067 pay ✓.
- **Sıfırlama sonrası** (sıfırla → kontrol): banka **200** bekleyen ✓; takvim **4** eksik ✓; ödeme bildirimi sayacı **0** ✓ (panel 0; `DenetimIzi` tablosunda 0 kayıt).

## 5. Gerçek kişisel veri taraması

Kapsam: repo genel, `node_modules`, `.next`, `.git` hariç.

- **TCKN** (11 haneli, TR biçimi): yalnız test girdisi `12345678901` (eslestirme/tests/birim.test.ts:164, maskeleme testi). Sahte, kişiye ait değil.
- **Telefon:** yalnız `0555 000 00xx` kalıbı (kisiler.json ve testler). Sahte kalıp.
- **E-posta:** yalnız `*@ornek.test`. Sahte alan adı.
- **IBAN:** tek bulgu `TR33 0006 1005 1978 6457 8413 26` (birim.test.ts:164). Yaygın bilinen örnek IBAN, format olarak geçerli. Kişiye ait değil ama "geçerli görünen gerçek IBAN" olarak teyit edilmeli (QA2-07).
- **İsimler:** kisiler.json ve ekranlarda yaygın Türkçe ad-soyad kombinasyonları ("Murat Mutlu", "Tuğba Eroğlu", ekranda "Mehmet Karaca"). Kaynakta `sahte: true` işaretli. Gerçek bir kişiye ait olmadığı doğrulanamadı; Burak onayı gerekir (QA2-07).

**Sonuç: gerçek TCKN, telefon veya e-posta bulunmadı. KRİTİK bulgu yok.**

## 6. Görsel kontrol (prova ekran görüntüleri)

- **Taşma:** 1440px ve 390px'de yatay taşma yok (adım 19-21 ve tüm masaüstü adımlarında kontrol).
- **"undefined / NaN / null":** hiçbir adımda yok.
- **ABD tarih biçimi:** yok (tarihler gg.aa.yyyy; gg.aa biçimi TR'de doğru).
- **İngilizce kalmış metin:** taranan kelime listesinde (Save, Cancel, Loading, Submit, Download, Upload, Search, Error, Dashboard) yok. Ekranlar görsel incelendi (01, 15): Türkçe karakterler (ç ğ ı İ ö ş ü) doğru.
- **₺ biçimi:** TL tutarları `1.234,56 ₺` biçiminde. Tek istisna yüzde ondalığı (QA2-01).
- **DEMO rozeti:** "DEMO · sahte veri" tüm masaüstü adımlarında görünür.
- **Ekran görüntüsü artefaktı:** 15-genel-kurul-oylama.png tam sayfa alınınca sabit sol menü ve üst çubuk sayfa ortasına kayıyor. Uygulama hatası değil, fullPage yakalama sorunu (QA2-09).

## 7. Konsol ve ağ

- **console.error:** 0
- **pageerror:** 0
- **HTTP ≥ 400:** 0
- **requestfailed:** 18, hepsi `net::ERR_ABORTED`. Sayfa geçişlerinde Next.js RSC prefetch ve `/api/genel-kurul/belge/*` linklerinin iptali. Zararsız (QA2-08).

## 8. Bulgular (QA2-xx)

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| QA2-01 | YÜKSEK | `/panel` kartı "Son 6 ay tahsilat oranı"; tahmini `apps/web/src/app/(yonetici)/panel/page.tsx` (~satır 64-66, sayı doğrudan basılıyor) | Panel aç → oran kartı oku (prova 01) | `%88,7` (TR ondalık virgülü) | `%88.7` (ABD nokta). Aynı değer sakin ekranında `%88,7`. Onaylardan sonra `%89.9` (adım 07) | frontend |
| QA2-02 | ORTA | `/genel-kurul` oylama, madde 4; `apps/web/src/components/genel-kurul/adim-oylama.tsx:79` (uyarı koşulu); senaryo `docs/pazar/demo-senaryosu.md:67` | Hazırlık → hızlı katılım (32) → hızlı oylama → madde 4 (prova 15) | Senaryo: "madde 4 RET (sayı var / pay yok)" ve "sayı çoğunluğu var" uyarısı | Madde 4 RET, gerekçe "sayı 24/48 (≥25) ve pay 5.160/12.000 (≥6.001) sağlanmadı". "Sayı var" uyarısı yalnız vekil eklenince (26/48) çıkıyor. Demo yolunda uyarı yok. 24/48 tam %50 sınırı; hukuk teyidi gerekir | pazarlama (senaryo) + frontend + hukuk (çoğunluk eşiği) |
| QA2-03 | ORTA | `apps/web/e2e/g29.spec.ts:20` ve `:90` (`waitForLoadState("networkidle")`) | `pnpm test:e2e` → g29 | Genel kurul e2e geçer | 30 sn zaman aşımı, 2/2 tekrar. Sayfa yanıtı 9 ms. Oylama, belge ve sıfırlama bölümleri bu koşuda hiç çalışmadı. Kök neden doğrulanmadı (sürekli istek olabilir); prova bu yüzden `load` kullandı | frontend (test) / qa |
| QA2-04 | ORTA | `/asistan` sorusu "Tahsilat nasıl gidiyor?"; `packages/asistan` (tahsilat cevabı) | Asistan → 5 hazır sorudan 3. soru | Senaryo: "%88,7, 16 gecikmiş" | "Kasım 2026: tahsilat / tahakkuk %87,6". Panel ve senaryo %88,7 (son 6 ay). Tanım etiketsiz; iki farklı oran aynı demoda | backend (+ arge: tanım) |
| QA2-05 | ORTA | `/asistan` sorusu "Genel kurul durumu ne?"; `packages/asistan` (genel kurul aracı) | Asistan → 5. soru | Senaryo: "nisap/oylama özeti" | "Planlı 15.01.2027; çağrı henüz hazırlanmadı". Sihirbaz durumu (hazırlık/hazirun/oylama) yansımıyor. Kaynak: "site kayıtları" | backend |
| QA2-06 | DÜŞÜK | `docs/pazar/demo-senaryosu.md:67`, `docs/DEMO-NASIL.md` (genel kurul bölümü) | Genel kurul → senaryo sayılarını kontrol | "34 bölüm", "29/48 · 7.341" | 34 = 32 + 2 vekil (doğru). 29/48 ve 7.341 madde 3'e ait; senaryoda bağlam yanlış. Hazır pay 8.067 | pazarlama |
| QA2-07 | DÜŞÜK | `packages/eslestirme/tests/birim.test.ts:164` (IBAN örneği); `demo-dosyalar/demo-veri/kisiler.json` (isimler) | Repo PII taraması | Yalnız açıkça sahte veri | Geçerli formatlı bilinen örnek IBAN ve yaygın isim-soyisim kombinasyonları; `sahte: true` işaretli, gerçek olmadığı doğrulanamadı | backend; Burak (isim teyidi) |
| QA2-08 | DÜŞÜK | Tarayıcı konsolu (tüm prova adımları) | Prova boyunca requestfailed | Hata yok | 18 × `ERR_ABORTED` (RSC prefetch iptali). Zararsız; gürültü yaratıyor | frontend |
| QA2-09 | DÜŞÜK | `demo-ekran/prova/15-genel-kurul-oylama.png` (fullPage) | Prova görüntüsü | Tam sayfa temiz | Sabit sol menü ve üst çubuk ortaya kayıyor (yakalama artefaktı). Yedek ekran için viewport kullanılmalı | qa |

Not: QA2-03 test tarafı mı ürün tarafı mı olduğu kesin değil; ilk adımda düşüyor. Yine de e2e'de kırmızı kaldığı için ORTA.

## 9. Öneriler

1. **QA2-01:** oran biçimini `Intl.NumberFormat("tr-TR")` ile tek yerden üret; panel ve sakin aynı yardımcıyı kullansın.
2. **QA2-02:** Burak'a sor: demo akışında madde 4 için hangi anlatı? (a) "sayı yok, pay yok" olarak güncelle, veya (b) vekil adımını demo akışına ekle (26/48 → "sayı var / pay yok"). Hukuk ajanı %50 sınırının (24/48) "çoğunluk" tanımına uygunluğunu teyit etsin.
3. **QA2-04:** asistan tahsilat cevabında dönem etiketi açık yazılsın ("Kasım: %87,6 · son 6 ay: %88,7"). Demo konuşması iki oranı karıştırmasın.
4. **QA2-05:** asistanın genel kurul aracı sihirbaz durumunu okusun, yoksa cevap "nisap özeti yok" desin (uydurma değil).
5. **QA2-03:** g29'da `networkidle` yerine görünür test kimliği beklemesi; ayrıca `/genel-kurul` istek akışının neden hiç boşalmadığına bakılsın.
6. **QA2-06, senaryo ve `docs/DEMO-NASIL.md`:** "yapım aşamasında" ifadeleri (Asistan, genel kurul, sakin, takvim) güncel değil; bu ekranlar çalışıyor. Rakamlar (34, 29/48, 7.341, 8.067) yukarıdaki açıklamaya göre düzeltilsin. Stale metin sunumda yanlış beklenti yaratır.
7. **Prova spec:** `apps/web/e2e/prova.spec.ts` kalıcı tutulursa iki kaldı adım (01, 15) düzelene kadar kırmızı kalır. Bu beklenen; bitti kararı Müdür'de.

## 10. Durum ve kayıt

- Port 3000 bu koşudan sonra kapalı. Süreç yalnız benim başlattığım `pnpm demo` ağacıydı, o durduruldu.
- Son işlem: `pnpm demo:sifirla` (sunucu kapalıyken). Veri demo başlangıcına döndü.
- Git: yalnız `status`/`diff`/`log` kullanıldı. Commit yok. Yeni dosyalar: `apps/web/e2e/prova.spec.ts`, `demo-ekran/prova/*`, `docs/qa/qa-turu-2.md`.
- Kod ve test düzeltmesi yapılmadı. "Bitti" kararı Müdür'ündür.
