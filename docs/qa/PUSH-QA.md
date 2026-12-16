# PUSH-QA — commit edilmemiş çalışma ağacı doğrulaması (2026-12-11)

**Özet:** Birim/duman, tsc, build, lint ve Prisma (migrate + seed + kontrol) temiz. E2E tam paket 172 geçti / 6 kaldı / 7 atlandı; ACIK_KAYIT ve KOK_ALAN_ADI ile yeniden koşuda 5 kırılma ortam kaynaklı çıktı, **1 test YENİ olarak kaldı** (ux-menu). Ağaçta 3 görsel/QA bulgusu (0 kritik). **PUSH: HAYIR (şimdilik).**

Kısa sayı: e2e 185 testten 177 geçti, 1 kaldı (YENİ), 7 atlandı. Hata: 4 (0 kritik): 1 YENİ test kırığı, 2 YENİ görsel hata, 1 ekran görüntüsü hijyeni.

## 1. Komut → sonuç

| Komut | Sonuç |
|---|---|
| `pnpm test` (kök, tüm birim + duman zinciri) | Çıkış 0. Tüm duman betikleri "tamam" (v212 … kr2-duman). Kırılma yok, b6 flake gözlenmedi. |
| `cd apps/web && npx tsc --noEmit` | Çıkış 0, 0 hata. TS6053 uyarısı yok. |
| `pnpm build` | Çıkış 0. Tüm rotalar derlendi (yazdir/liste, yazdir/hesap-ozeti, kurulum dahil). |
| `pnpm lint` (kök, `-r` tsc) | Çıkış 0. |
| Prisma: `pnpm exec tsx scripts/test-db.ts <geçici DB>` (migrate deploy + seed) | Çıkış 0. Tüm migration'lar uygulandı (ga2 ve kr2 dahil). Seed: 48 daire, 62 kişi, 384 tahakkuk, 259 ödeme, 403 mahsup, 200 banka hareketi. |
| `prisma/kontrol.ts` (geçici DB) | "KONTROL TAMAM". K-A…K-I OK; motor-DB fark 0; GA-2 açıklamasız onaylı gider 0; KR-2 30 günü aşan taslak 0. |
| `pnpm test:e2e:izole` (tam paket) | 172 geçti, 6 kaldı, 7 atlandı; çıkış 1. |
| `ACIK_KAYIT=true pnpm test:e2e:izole qa-kurulum b3-b5 v206 v211` | 6/6 geçti (qa-kurulum-tur T1 dahil). |
| `ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com E2E_DB=e2e-web.db PORT=3106 NEXT_DIST_DIR=.next-e2e-web pnpm test:e2e:izole web2` | 6/6 geçti. |
| Ekran kontrolü: `demo-ekran/da2-*.png`, `mk1-sonra.png` | Okundu. Bulgu B2, B4. |
| Ek kontrol: temiz DB (`push-qa.db`) üzerinde production sunucu, `/daireler` ve `/cari` | Daire "Borç" 59.697,03 = cari "Üye borcu" 59.697,03 (fark 0). Ödenecek 46.540,00. Aktif kiracı 12 = cari 12. |

Loglar (scratchpad): `/private/tmp/claude-501/s/483147725322/scratchpad/test1.log`, `tsc.log`, `build.log`, `lint.log`, `prisma.log`, `kontrol.log`, `e2e-tam.log`, `e2e-acik.log`, `e2e-web2.log`.

## 2. Kırılanlar ve bulgular

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| B1 | ORTA | `apps/web/e2e/ux-menu.spec.ts:40` "daireler: arama, sayfalama ve yazdır düğmesi" (YENİ) — ilgili: `apps/web/src/app/(yonetici)/daireler/page.tsx`, `components/daire/daire-liste.tsx`, `components/liste-ekran/islemler-menusu.tsx` | `pnpm test:e2e:izole ux-menu`; `/daireler` açılır, `getByTestId("liste-yazdir")` aranır | Üst şeritte `liste-yazdir` görünür | Element yok. DA-2 (commit edilmemiş) ListeCubugu'yu kaldırdı; Excel/Yazdır "İşlemler" menüsüne taşındı (`islem-tum-yazdir`). Test eski sözleşmeye göre yazılı. Sayfalama (`?adet=25` → 25 satır, "48 kayıttan 1–25") ve arama (`?q=B-7`) adımları ayrı kontrolde geçti. Olası neden: bilinçli UI değişikliği ile test güncellenmemiş. Karar: testi güncellemek mi, testid'i üst şeride koymak mı Müdür'e ait. | Frontend (test: QA; karar: Müdür) |
| B2 | ORTA | `/tahsilat` üst şerit, 1440 px (YENİ, MK-1) — `components/tahsilat/tahsilat-ekrani.tsx`; görüntü `demo-ekran/mk1-sonra.png` ve `/private/tmp/claude-501/s/483147725322/scratchpad/tahsilat-1440.png` | Tahsilat sayfasını 1440 px'te aç | "N bildirim bekliyor" rozeti tam ve okunur | Rozet ("3 bildirim bekliyor →") arama kutusunun altında kalıyor; kısmen kapanıyor. | Frontend |
| B3 | DÜŞÜK | `/tahsilat` üst şerit, 390 px (YENİ) — `/private/tmp/claude-501/s/483147725322/scratchpad/tahsilat-390.png` | 390 px'te `/tahsilat` | Chip'ler ve arama okunur | Chip'ler kırpılıyor ("Geçerli 259 · 44…"), arama kutusu "Makb" olarak daralıyor, "Yeni tahsilat" yalnız "+" ikonu. Sayfa yatay taşması yok (scrollWidth ≤ viewport). | Frontend |
| B4 | ORTA | `demo-ekran/da2-*.png`, `mk1-*.png`, `docs/qa/yonetim-plani/*.png` (e2e her koşuda üretiyor; git'te M) | Ekran görüntülerini incele | Demo kanıtı temiz veri ve tutarlı rakam | Görüntülerde test kalıntısı "Deneme7109Yeni Kiracı" (A-1 kiracı); aynı sette üç farklı borç toplamı (57.070,46 / 56.970,46 / üye borcu 55.970,46). Temiz DB'de bu tutarsızlık yok (59.697,03 = 59.697,03). Görüntüler e2e DB durumundan alındığı için yanıltıcı. Drive 04-Demo'ya gidecekse commit edilmemeli. | Arsiv / QA |
| B5 | DÜŞÜK | `apps/web/e2e/qa-kurulum-tur.spec.ts:109` T1 1440 (YENİ spec, untracked) | `pnpm test:e2e:izole qa-kurulum` (ACIK_KAYIT yok) | Ya geçer ya atlanır | `Ad soyad` alanı bulunamıyor (kayıt ekranı açık değil). Spec, `b3-b5` gibi `test.skip(ACIK_KAYIT !== "true")` koruması içermiyor. ACIK_KAYIT=true ile 3/3 geçti. Öneri: skip koruması eklenmesi (QA'nın işi, karar Müdür). | QA |
| B6 | DÜŞÜK | `apps/web/e2e/web2-tanitim.spec.ts` (4 test: :19, :77, :84, :112) — ÖNCEDEN, ortam | Tam pakette koş | — | 307/403/hero yönlendirme hataları. ACIK_KAYIT=true ve KOK_ALAN_ADI ile 6/6 geçti. Kod regresyonu değil; bilinen tabanla aynı. | QA (koşum notu) |
| B7 | DÜŞÜK | Çalışma ağacı hijyeni: `apps/web/tsconfig.json`, `apps/web/e2e/ornek/daireler.xlsx`, `demo-ekran/prova/sonuc.json`, `demo-ekran/kr-qa/*.png` | `git status` | Push'ta yalnız kaynak ve belge değişiklikleri | Next derlemesi `tsconfig.json` içine `.next-*/types` girdileri ekledi (bu koşuda `.next-e2e-web` eklendi). E2E, `ornek/daireler.xlsx` örnek dosyasını ve PNG'leri yeniden yazdı. Ağaç 98 → 105 girdi oldu. Öneri: bu dosyalar push dışında tutulmalı (Müdür kararı). | Müdür / Arsiv |

Kritik bulgu yok. Kalem bazlı ve birleşik bakiye (daire Borç = cari Üye borcu) temiz DB'de eşit.

## 3. Öneri

**PUSH: HAYIR (şimdilik).**

Gerekçeler:
1. Tam e2e paketinde 1 YENİ kırılma kaldı (B1). Önceki taban yeşildi (169); test güncellenmeli ya da UI ile uyumlu hale getirilmeli.
2. Tahsilat üst şeridinde (MK-1) 1440 px'te chip-arama çakışması var (B2).
3. Ağaçta e2e yan ürünleri var (B4, B7). Push kapsamı temizlenmeden commit edilmemeli.

Kabul koşulu (öneri): B1 ve B2 giderilip ya da Müdür karar verip, ux-menu ve tam paket yeniden koşulmalı; ACIK_KAYIT koşulu (qa-kurulum-tur, web2) belgelenmeli; B7 hijyeni yapıldıktan sonra PUSH yeniden değerlendirilmeli.

## 4. Notlar
- Koşular geçici DB'lerde yapıldı (`push-qa.db`, e2e kendi DB'leri). `dev.db` ve `KONTROL_OZET_YAZMA=1` ile depo `borc-ozeti.md` dosyası değişmedi.
- Production sunucu (port 3120) bu rapor için açıldı ve kapatıldı.
- `git stash` kullanılmadı. Git yalnız `status` ve `diff` ile okundu.
- Tahsilat/daire ekran görüntüleri `/private/tmp/claude-501/s/483147725322/scratchpad/` altında (`tahsilat-1440.png`, `tahsilat-390.png`, `daireler-1440.png`, `daireler-390.png`).
