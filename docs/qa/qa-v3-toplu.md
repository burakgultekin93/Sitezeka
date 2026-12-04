# Toplu QA V3 — 2026-12-04

**Özet: 99 test geçti, 1 kaldı (tek başına koşunca geçti, flaky), 9 bulgu (0 kritik, 1 yüksek, 4 orta, 3 düşük, 1 doğrulanacak).**

Dal: claude/project-thread-3y2mkz. Kod düzeltilmedi. Backend'in 3201 portuna dokunulmadı. Kullanılan portlar: e2e 3101 (script), QA ekran kontrolü 3301 (iş bitince kapatıldı).

## 1. Test sonuçları

| Kontrol | Sonuç |
|---|---|
| `pnpm test` (birim + duman, 7 duman scripti + paketler) | Çıkış 0. Tüm duman satırları "TAMAM" (F-1, P1-7b, F-2, F-3). |
| `pnpm lint` (tsc --noEmit, tüm paketler) | Çıkış 0, hata yok. |
| `pnpm build` | Çıkış 0, "Compiled successfully". |
| `EKRAN_KAYDET=1 pnpm test:e2e:izole` | 31/32 dosya yeşil, süre 1052 sn. 100 test koştu: 99 geçti, 1 kaldı. |
| Kalan testin tek başına koşusu (`f3-ay-sonu`) | 2/2 geçti. Sınıf: **flaky**. |

Dosya bazında e2e (tam koşu): tümü yeşil, yalnız `f3-ay-sonu.spec.ts` 1/2 (test 2 kaldı). Ayrıntı için bkz. bulgu #6.

## 2. Ekran notları (vay be / taşma / boş durum / İngilizce / ABD tarihi / NaN)

Görüntüler: `/Users/burak/Sitezeka/demo-ekran/v3-qa/` (masaüstü 1366px ve 390px mobil; `-mobil` son ekli). Tarihler dd.mm.yyyy, para biçimi 1.234,56 ₺ görüldü. NaN, undefined, Invalid Date bulunmadı (metin taraması, tüm sayfalar).

| Ekran | Not |
|---|---|
| /tahsilat/bildirimler | İyi. Banka eşleşme kartları net, Türkçe düzgün. Mobil 390px'te 195 px taşıyor (bulgu #1). |
| /ileri-tarihli | Veri yoğun ama işlevsel; tahmin etiketleri net. Masaüstünde 29 px taşma, mobilde 741 px taşma (bulgu #1). |
| /ileri-tarihli?daire=B-7 | Filtre uygulanmıyor, sayfa filtresiz ile birebir aynı (bulgu #2). |
| /sakin/B-7 Yaklaşan ödemeler | Bölüm var ama B-7 için "Önümüzdeki dönemde vadesi gelmemiş borç yok" boş durumu görünüyor. Yaklaşan ödemeler bu demo kişisi için boş (bulgu #5). Tahmin sakine gösterilmiyor; tasarım gereği ama vitrin açısından zayıf. |
| /talimat | Boş değil, 42.560,00 ₺ taslak doğru. Mobil 390px'te 241 px taşıyor (bulgu #1). |
| /talimat/[id] (T-1) | TASLAK rozeti, 3 satır, IBAN maskeli "TR** ...", alt not "banka talimatı değildir". Toplam hücresi dar kolonda iki satıra kırılıyor (bulgu #7). Mobil 325 px taşma. |
| /talimat/yeni | Sade, üç tür kartı net. Boş durum yok (form ilk adım). |
| /hukuk/bilgi-bankasi ve madde | TASLAK — AVUKAT ONAYI BEKLİYOR şeridi var. Madde içeriği ve "DOĞRULANMADI" rozeti net. İyi. |
| /hukuk/icra-dosyalari | Net, 3 dosya, TASLAK şeridi var. Mobilde taşma yok. |
| /hukuk/adres-etiketi | Net, blok seçimi ve Önizle akışı açık. Taşma yok. |
| /ay-sonu adım 1 (kontrol) | Kasım 200 / 1 / 0 / 3 / 1 doğru, Çöz bağlantıları var. Güçlü ekran. |
| /ay-sonu adım 2 (önizleme) | Mizan ve borçlu tablosu; taşma yok. |
| /ay-sonu adım 3 (AI açıklama) | "Demo metni" ve "yapay zekâ ile taslak" rozeti var. Metinde "TL" kullanılıyor, diğer ekranlarda "₺" (bulgu #8). Vay be açısından en güçlü ekran. |
| /ay-sonu adım 4 (indir) | Uyarılar açık, açıklama onayı istenir. Taşma yok. |
| /ayarlar/kvkk | Metin listesi ve TASLAK şeridi var, ama metinde doldurulmamış yer tutucular görünüyor: "{{site_adi}} Yönetimi", "[site adi]", "[surum]", "[yururluk tarihi]", "[site adres]", "[kep adresi]", "[basvuru eposta]" (bulgu #3). |
| /giris aydınlatma bağlantısı | Bağlantı "Kişisel verilerin işlenmesi hakkında aydınlatma metni" olarak var. Demo kullanıcı listesi net. Telefon numaraları 0555 000 00 0x (kurgusal). |

## 3. Kilit rakamlar (temp DB seed + prisma/kontrol.ts + ekran)

Temp DB: `/private/tmp/claude-501/s/706916118227/scratchpad/qa-v3.db` (dev.db'ye dokunulmadı). `kontrol.ts` çıkış 0, "KONTROL TAMAM".

| Rakam | Beklenen | Gerçekleşen | Durum |
|---|---|---|---|
| Gecikmiş daire | 16 | 16 (kontrol.ts ve panel) | Uyumlu |
| B-7 borcu | 4.589,78 ₺ | 4.589,78 ₺ (kontrol, sakin ekranı, bakiye) | Uyumlu |
| Toplam alacak | 59.697,03 ₺ | 59.697,03 (AI notu, kontrol K-F) | Uyumlu |
| Giderler'de Ödenecekler | 46.540,00 ₺ | 4.654.000 kuruş (DB sorgusu: 61 açık kayıt) | Uyumlu; ekranda okunmadı, DB'den hesaplandı |
| T-1 talimatı | 42.560,00 ₺ | 42.560,00 ₺ (DB 3 satır ve ekran) | Uyumlu |
| Bekleyen bildirim | 3 | 3 (ekran, kontrol) | Uyumlu |
| Kasım kontrol listesi | 200 / 1 / 3 / 1 | 200 / 1 / (0 Tamam) / 3 / 1 | Uyumlu |

Uyuşmayan rakam yok.

## 4. Hukuki metin TASLAK kontrolü

- Bilgi bankası ve madde: "TASLAK — AVUKAT ONAYI BEKLİYOR" var (ekran doğrulandı).
- KVKK: her metnin başında TASLAK şeridi var (ekran doğrulandı). Ancak metin içindeki yer tutucular bulgu #3'te.
- Ay sonu AI notu: "Bu açıklama yapay zekâ ile taslak hazırlanmıştır" ve "Demo metni" rozeti var. "TASLAK — AVUKAT ONAYI BEKLİYOR" başlığı yok; paket belgesinde "TASLAK" rozeti ve uyarı var. Hukuki metin değil, bu yüzden kabul edilebilir; bulgu #8'de not.

## 5. Kişisel veri taraması

- Ekran metinlerinde (tüm taranan sayfalar) TCKN (11 hane) bulunmadı.
- Telefon kalıbı yalnız giriş ekranında: 0555 000 00 01/02/03/07. Kurgusal, kabul edilebilir.
- Tam IBAN bulunmadı. Talimat ekranında IBAN maskeli ("TR** **** ... **01"). Talimat Excel'inde IBAN "________" kontrolü birim/duman testinde geçti (Yazdır/Excel verisi). Excel dosyasının kendisi bu turda açılıp okunmadı.
- Ekranlardaki isimler: "Mehmet Karaca", "Özlem Kaleli", "Mustafa Özgüven", "Gül Demirkan", "OZLEM AKGUL AIDAT" (banka satırı). Kaynak `demo-dosyalar/demo-veri/README.md` "TÜM VERİ SAHTEDİR" diyor ve `prisma/seed-finans.ts` ile `banka-ekstresi.csv` içinde geçiyor. Gerçek kişiyle eşleştirilemedi. Bulgu #9 (doğrulanacak).

## 6. Temizlik

- `apps/web/tsconfig.json`: e2e/yerel süreçlerle değişmişti (`.next-d4` ve `.next-e2e209` satırları). `git checkout` ile geri alındı.
- `apps/web/e2e/ornek/daireler.xlsx`: e2e ile değişmişti. `git checkout` ile geri alındı.
- `demo-ekran/` altındaki 131 izlenen dosya e2e ile ezilmişti. `git checkout` ile geri alındı. Yalnız `demo-ekran/v3-qa/` (yeni, izlenmeyen) kaldı.
- QA dev sunucusu (3301, kendi PID'i 72264) kapatıldı. Başka süreçlere dokunulmadı.
- Dikkat: `git status` içinde bu turda benim dışımda değişen kaynak dosyalar var (`apps/web/src/components/...`, `apps/web/src/lib/db.ts`, `apps/web/next.config.mjs`). Bunlar başka bir oturumun çalışma değişikliği; dokunmadım, geri de almadım.

## 7. Bulgular

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | YÜKSEK | /ileri-tarihli, /tahsilat/bildirimler, /talimat, /talimat/[id] (390px); /ileri-tarihli masaüstü (1366px) | 390px genişlikte sayfayı aç, documentElement.scrollWidth ölç | Yatay taşma yok | scrollWidth: ileri-tarihli 1131, tahsilat 585, talimat 631, talimat/[id] 715. Masaüstü ileri-tarihli 1395 (29 px taşma, Yazdır butonu kenara taşıyor). Test "390px kaymaz" yalnız giderler için var. | frontend |
| 2 | ORTA | /ileri-tarihli?daire=B-7 | Adresi aç, metni diğer adresle karşılaştır | Yalnız B-7 satırları | Metin ve ekran filtresiz sayfayla birebir aynı. Filtre uygulanmıyor. | frontend |
| 3 | ORTA | /ayarlar/kvkk (KV-1 ve diğer metinler) | Ayarlar > KVKK > KV-1 aç | Doldurulmuş metin, yalnız TASLAK şeridi | Yer tutucular görünüyor: "{{site_adi}} Yönetimi", "[site adi]", "[surum]", "[yururluk tarihi]", "[site adres]", "[kep adresi]", "[basvuru eposta]", "[veri sorumlusu temsilci]", "[yazilim adi]". Hukuki metin, avukat onayı öncesi; yine de yönetici için doldurma bekleniyor. | frontend (doldurma) ve hukuk (metin onayı) |
| 4 | ORTA | /ileri-tarihli (konsol) | Sayfayı aç, konsolu oku (dev modu) | Hydration uyarısı yok | "A tree hydrated but some attributes of the server rendered HTML didn't match the client" uyarısı. | frontend |
| 5 | ORTA | /sakin/B-7 Yaklaşan ödemeler | Sakin portalında B-7 ile aç | Demo için dolu bir Yaklaşan ödemeler listesi (vitrin) | Yalnız boş durum: "Önümüzdeki dönemde vadesi gelmemiş borç yok". Tasarım gereği (F-1 testi bunu bekliyor), ama demo etkisi zayıf. | arge (demo senaryosu kararı) |
| 6 | DÜŞÜK | apps/web/e2e/f3-ay-sonu.spec.ts:22 | Tam e2e koştur | Geçmeli | Tam koşuda `indir-tamam` görünmedi (timeout 20 sn), yeni sekme açıldıktan sonra. Tek başına 2/2 geçti. Flaky; kök neden doğrulanmadı. | frontend |
| 7 | DÜŞÜK | /talimat/[id] Toplam hücresi, Belge kolonu | 1366px genişlikte aç | Tek satır | "42.560,00 ₺" iki satıra kırılıyor; "FTR-2026-0004" da kırılıyor. | frontend |
| 8 | DÜŞÜK | /ay-sonu adım 3 | Açıklama metnini oku | Tutarlı "₺" | Metin "TL" kullanıyor ("125.359,49 TL"), diğer ekranlar "₺". Tutarlılık bozuk. | frontend (arge ile metin kararı) |
| 9 | DOĞRULANACAK | Demo isimleri (sakin, icra, banka satırı) | Kaynakları grep'le | Hepsi kurgusal | Kaynaklar "TÜM VERİ SAHTEDİR" diyor. Ad soyadlar gerçek kişi olabilir mi, bağımsız doğrulanamadı. Arşiv/Müdür kararı gerekir. | arsiv (kaynak notu), Müdür (karar) |

Not: Bulgu #1 ve #4 aynı bileşen kaynaklı olabilir; frontend tek düzeltmede kapatabilir.

## 8. Vay be puanı ve zayıf ekranlar

- Vay be puanı: **3/5**. En güçlü ekran: /ay-sonu (kontrol listesi ve AI açıklama). Demo için yeterince etkileyici.
- En zayıf 2 ekran:
  1. **/ileri-tarihli**: yatay taşma (mobil 1131 px), filtre çalışmıyor, hydration uyarısı.
  2. **/ayarlar/kvkk**: metinde yer tutucular görünüyor.

## 9. Kapsam dışı / sınırlar

- Excel çıktı dosyaları (talimat, bilgi bankası) bu turda açılıp incelenmedi. Birim/duman testlerine güvenildi.
- Ödenecekler 46.540,00 ₺ ekranda okunmadı; DB sorgusuyla doğrulandı.
- Karar yetkisi sende değil: "bitti" kararı Müdür'de.
