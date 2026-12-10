# QA turu — a1f905f (2026-12-10)

**Özet: pnpm test geçti (exit 0); e2e 165 geçti, 0 kaldı (ilk koşuda web2 4 test ortam nedeniyle kaldı, ACIK_KAYIT ile ikinci koşuda geçti); duman 6 geçti, 1 kaldı (v2s2, doğrulanamadı, ortam); lint ve build geçti. 4 bulgu (0 kritik): ORTA 1, DÜŞÜK 3 (biri gözlem). Borçlandırma regresyonu bulunmadı.**

Kapsam: HEAD a1f905f. Son değişiklikler: BR-1 (`packages/hesap/src/yuvarla.ts`, `apps/web/src/lib/veri/borclandirma.ts`), BR-2 (`components/borclandir/*`, `e2e/v201.spec.ts`).

## Borçlandırma (para kodu) — öncelik

- `packages/hesap/src/yuvarla.ts`: kuruş tam sayı girdi; `Decimal` ile ROUND_HALF_UP (YAKIN) ve tavan (YUKARI); YOK adımı değişmez; ham > 0 iken sonuç 0 çıkarsa bir adım (bölüm düşmez). Birim testi `yuvarla.test.ts` 8/8 geçti.
- `lib/veri/borclandirma.ts`: para yolunda `Number`/float aritmetiği yok; `Number(...)` kullanımları yalnız tarih ve sıralama için.
- Duman `br1-duman.ts` TAMAM (YOK modu eski sonuç, yuvarlama modları, BES/YAKIN uygulama önizlemeyle eşit).
- e2e `v201.spec.ts` (V2-01, V2-02, BR-2) 3/3 geçti; `p06-iletisim-liste` (Borçlandır geçmişi Excel/yazdır) geçti.
- Ekran: `demo-ekran/borclandir/onizleme-390.png` ve `onay-390.png` incelendi. Yatay taşma yok; "Düzelt" ve "Borçlandır" düğmeleri kesik değil; onay penceresi okunur; Türkçe karakterler ve TL biçimi doğru (48.000,00 ₺, 1.027,06 ₺).
- Regresyon bulunmadı.

## Sonuç tablosu

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | ORTA | `scripts/v2s2-duman.ts` satır 45 (`execSync("pnpm demo:sifirla", {stdio:"ignore"})`) | `npx tsx --tsconfig apps/web/tsconfig.json scripts/v2s2-duman.ts` | Duman TAMAM | Exit 1. `PrismaClientInitializationError: Unable to open the database file` (code 14), sorgu `db.site.findFirstOrThrow` satırında. `demo:sifirla` hatası `stdio: ignore` ile yutuluyor, asıl neden görünmüyor. Doğrudan `pnpm demo:sifirla` çalıştırmak izin sınıflandırıcısınca reddedildi; neden tespit edilemedi. Bu yüzden v2s2 kapsamı doğrulanamadı (kod kanıtı yok). | backend (betik hatayı yutuyor); Müdür (ortamda sıfırlama izni/DB yolu) |
| 2 | DÜŞÜK (tekrar; 7aa9566 #2 çözülmedi) | `apps/web/e2e/web2-tanitim.spec.ts` (satır 19, 77, 84, 112) | `pnpm test:e2e:izole --uretim` (ACIK_KAYIT/KOK_ALAN_ADI yok) | Ürün hatası yoksa geçer | 4/6 kaldı: kök alan 307 (beklenen 200), `/kayit` yerine `/giris`, "Hesap oluştur ve başla" düğmesi bulunamadı, `/api/kayit` 403. Aynı değişkenlerle ikinci koşuda 6/6 geçti. Ürün hatası değil; test ortam bağımlılığı. | qa (toplu koşu env veya spec skip) |
| 3 | DÜŞÜK (tekrar; 7aa9566 #3 çözülmedi) | `scripts/e2e-izole.ts` koşusu | E2E koşu sonrası `git status` | Koşu izlenen dosya değiştirmez | Koşu `apps/web/e2e/ornek/daireler.xlsx`, `demo-ekran/prova/sonuc.json`, `docs/qa/yonetim-plani/` altında 3 PNG dosyasını değiştirdi. Hepsi `git checkout` ile geri alındı; son durum: yalnız `.tmp-bundle/` ve `apps/web/prisma/` (koşudan önce de vardı). `tsconfig.json` değişmedi. | qa (çıktıyı ayrı dizine yazmak) |
| 4 | DÜŞÜK (gözlem) | `demo-ekran/borclandir/onizleme-390.png` (önizleme tablosu) | 390px genişlikte önizleme | Tablo okunur; kaydırılabilir alanda son satır tam görünür ya da kaydırma ipucu var | Taşma yok, düğmeler kesik değil. Tablo kendi kaydırma alanında; A-6 satırı alt kenarda yarım kesik ve kaydırma ipucu yok. Kullanıcı daha fazla satır olduğunu fark etmeyebilir. | frontend |

## Test koşuları — ayrıntı

- **pnpm test:** exit 0. Tüm paket ve uygulama zincirleri geçti (eslestirme doğruluk satırları dahil).
- **Duman:** br1 TAMAM, p6b TAMAM, b6 TÜM KONTROLLER GEÇTİ, rp1 TAMAM, sk1 TÜMÜ GEÇTİ, tz TÜM KONTROLLER GEÇTİ (6/6). v2s2 exit 1 (bulgu 1).
- **e2e tam (`OTURUM_GIZLI` sahte değerle, `--uretim`, sırayla):** 160 ✓, 4 ✘ (web2-tanitim, bulgu 2), 1 atlandı (b3-b5-kayit-kurulum "kayıt -> /kurulum (sitesiz) -> panel", koşulsuz `skip`). Borçlandırma ile ilgili geçenler: v201 (3), p06-iletisim-liste (4), anasayfa B-3/B-7.
- **e2e ikinci koşu (`ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com`, `web2 b3-b5`):** web2 6/6 geçti, b3-b5 1/1 geçti.
- **Lint:** exit 0 (ikinci, sıralı koşu). İlk denemede e2e sunucusu çalışırken `apps/web/.next-e2e/types` dosyaları için TS6053 hataları çıktı; e2e bitince sıralı koşuda temiz. Eşzamanlı koşuda lint yanıltıcı kırılır, not olarak kaydedildi.
- **Build:** exit 0.
- **Veri gizliliği (log taraması):** test ve e2e logları 11 haneli sayı, `TR` IBAN ve 05xx telefon örüntüsü için tarandı; eşleşme yok. Kullanılan veriler sahte.

## Demo kontrol listesi

PLAN-DEMO sonundaki kutucuklar QA tarafından işaretlenmez; bu turda yalnız borçlandırma maddeleri kanıtlandı (anasayfa B-3/B-7 eşitliği, v201 borçlandır önizleme/uygula/geri al). Diğerleri bu turun kapsamı dışında.

## Notlar (Müdür için)

1. Bulgu 1 kapanmadan v2s2 "geçti" sayılmamalı. Önerilen: betik `demo:sifirla` çıktısını yazsın (stdio ignore kaldırılsın) ve Müdür/Burak sıfırlamayı kendi ortamında doğrulasın.
2. Bulgu 2 ve 3 önceki turda da açıktı; çözülmeden tekrar ediyor.
3. Borçlandırma kodunda para regresyonu bulunmadı; kuruş/yuvarlama senaryoları için kanıt yalnız yuvarla.test (8), br1 duman ve v201 e2e. Üretim verisiyle elle karşılaştırma yapılmadı.
