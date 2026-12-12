# QA turu — d77ca88 (2026-12-09)

**Özet: 158 e2e testi geçti, 0 kaldı, 5 atlandı (koşul yok, tasarım gereği) · birim/duman 29 betik + 9 ayrı koşu geçti · lint ve build geçti · 0 hata (0 kritik).**

Kapsam: `pnpm test` (29 duman zinciri), ayrı duman koşuları (rp1, sy1, gd1, ft1, b6, p6b, pilot, tz/sk1 TZ=UTC), `pnpm test:e2e:izole --uretim` (52 spec dosyası, sırayla), `pnpm lint`, `pnpm build`.
Not: QA koşusu başında HEAD d77ca88 idi; koşu sırasında HEAD 81818f4 oldu (KUL-CLI commit'i, başka bir ajan/kişi). Test sonuçları d77ca88 kodu üzerinedir; 81818f4 kapsamında değildir.

## Sonuç tablosu

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | DÜŞÜK | `apps/web/e2e/web2-tanitim.spec.ts` (4 test: satır 19, 77, 84, 112) | `pnpm test:e2e:izole --uretim` (ortam değişkeni verilmeden, toplu koşu) | Geçer | İlk koşuda 4/6 kaldı: `Expected 200, Received 307` (kök alan), `/kayit` yerine `/giris`, `Hesap oluştur ve başla` butonu bulunamadı, `/api/kayit` 403. Spec başlığı `ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com` ister. Aynı spec bu değişkenlerle koşulunca 6/6 geçti. Tahmin: **test kırılganlığı** (ortam koşulu eksik), ürün hatası değil. | qa (toplu koşu komutu ya da spec koşulu) |
| 2 | DÜŞÜK | `apps/web/e2e/f3-platform.spec.ts` (5 test) | Toplu e2e koşusu | Koşulsuz yeşil ya da net gerekçe | 5 test atlandı: `OTURUM_GIZLI` tanımlı değil (`test.skip`). Bu koşuda platform paneli doğrulanmadı. | qa |
| 3 | DÜŞÜK | `apps/web/e2e/b3-b5-kayit-kurulum.spec.ts` | Toplu e2e koşusu | Koşulsuz yeşil ya da net gerekçe | Atlandı (`ACIK_KAYIT` yok). `ACIK_KAYIT=true` ile ayrı koşuldu: 1/1 geçti. | qa |
| 4 | DÜŞÜK | `apps/web/tsconfig.json`, `demo-ekran/prova/sonuc.json`, `apps/web/e2e/ornek/daireler.xlsx`, `docs/qa/yonetim-plani/*.png` (3 adet) | e2e koşusu sonrası `git status` | Koşu sonrası repo temiz | e2e koşusu bu dosyaları değiştiriyor. İstenen üç dosya ve üç PNG `git checkout` ile geri alındı (son kez: git status yalnız `.tmp-bundle/` ve `apps/web/prisma/` gösteriyor, ikisi de koşudan önce de vardı). Sahip: test altyapısı; kalıcı çözüm için koşu çıktısını ayrı bir dizine yazmak. | qa |
| 5 | ORTA (bilgi) | `scripts/pilot.sh`, `scripts/kullanici-ekle-duman.ts`, `scripts/pilot-kullanici-ekle.ts` | QA koşusu sırasında `git status` | QA koşusu sırasında repo değişmez | QA başladığında yalnız `.tmp-bundle/` ve `apps/web/prisma/` vardı. Koşu sırasında `scripts/pilot.sh` değişti, iki yeni `kullanici-ekle` betiği oluştu, HEAD 81818f4 oldu. QA bunlara dokunmadı ve bu dosyaları test etmedi. Bu değişikliklerin kendi QA turu gerekir. | Müdür (kimin yaptığını doğrulamak) |

## Ayrıntı

- **Birim / duman (`pnpm test`):** çıkış 0. Zincirdeki 29 betik geçti (v212, v211-kurulum, p05, f1, p17b, f2, f3, h2b, p11b, ky, pilot, pilot-log, b1b2, b3, b4, b6, b7, plan-fiyat, pilot-gider, yp, bolum-turu, sifre-giris, p6b, tz, sy1, gd1, sk1, rp1, ft1). Hesap motoru doğruluk raporu: eşleştirme kural+DEMO_AI 110/115 (%95,7), yüksek güven hatalı 0.
- **Ayrı duman koşuları:** rp1, sy1, gd1, ft1, b6, p6b, pilot hepsi çıkış 0. tz ve sk1 `TZ=UTC` ile çıkış 0.
- **e2e (toplu, `--uretim`):** 51/52 dosya yeşil, 153 ✓, 4 ✘ (web2, madde 1), 6 atlandı (madde 2, 3). Web2 ve b3-b5 ayrıca koşulunca: web2 6/6, b3-b5 1/1. Son durum: 158 geçti, 0 kaldı, 5 atlandı (f3-platform).
- **Lint (`pnpm lint`, tsc --noEmit tüm paketler):** çıkış 0.
- **Build (`pnpm build`):** çıkış 0, derleme başarılı.
- **Veri gizliliği (log taraması, yalnız koşu çıktısı):** Kayıt logunda yalnız maskeli e-posta (`y***@ornek.test`) göründü. Gerçek kişisel veri görülmedi.

## Demo kontrol listesi (docs/PLAN-DEMO.md sonu) — kanıt durumu

Bu listeyi QA işaretlemez; aşağıdaki değerlendirme yalnız bu koşunun otomatik testlerine dayanır, elle kontrol yapılmadı.

- Panel 2 sn altında açılıyor: ölçülmedi (anasayfa.spec geçti, süre tutmuyor).
- Kalem bazlı ve birleşik bakiye eşit: kanıtlı (K-A…K-G kontrolleri, g25 ve anasayfa testleri).
- Gecikme tazminatı hukuk senaryosu: kanıtlı (p05, f1, p1-7 testleri).
- Fatura fotoğrafı → önizleme → onay: kanıtlı (g27 geçti).
- Banka eşleştirme ≥%80 doğru: kanıtlı (%95,7 ve g24 geçti).
- Eksik listesi: kanıtlı (g26: Kasım 2026 tam 4 eksik).
- Genel kurul .docx belgeleri TASLAK ve malik/arsa payı ile dolu: bu koşuda doğrulanmadı.
- AI Asistan 5 örnek soru: kısmen (g32 geçti, 5 soru ayrı kontrol edilmedi).
- Sakin portalı 390px: kısmen (mobil testler geçti, sakin portalı tek başına ayrıca kontrol edilmedi).
- Gerçek kişisel veri yok: log taraması temiz, tam tarama yapılmadı.
- Türkçe karakter, tarih, TL formatı: testlerde dolaylı; ayrı kontrol yapılmadı.

## Kalan işler (QA)
- web2-tanitim spec'ine ortam koşulu toplu koşuda verilmeli ya da spec koşulu belgelenmeli (madde 1).
- f3-platform için `OTURUM_GIZLI` değeri koşu öncesi ayarlanmalı, yoksa platform paneli her turda atlanır (madde 2).
- e2e koşusu tracked dosyaları değiştirmeye devam ediyor (madde 4).
