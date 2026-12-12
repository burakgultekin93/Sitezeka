# QA 4cd9ee0 (2026-12-07), yayın öncesi tur

**Birim/duman 551+19 geçti, 0 kaldı. E2E 143/146 geçti, 3 kaldı (1 stale test, 2 bilinen). Build/tsc/migration temiz. 0 kritik. Karar: KALDI**

Kapsam: d543f94 sonrası plan/fiyat + gider grubu migration, Yeni grup, platform çıkış düzeltmesi (e6dc853), tanıtım turu, takvim metni, yönetim planı (paket+şema+ekran), yedeğe dosya arşivi.

| Kontrol | Sonuç |
|---|---|
| `pnpm test` | EXIT 0. 10 Vitest paketi: 551/551 test (25 dosya). apps/web 19 duman script TAMAM |
| `pnpm --filter @sitezeka/web build` | EXIT 0, uyarı yok |
| `npx tsc --noEmit` (apps/web) | EXIT 0 |
| `pnpm test:e2e:izole --uretim` | 143 ✓ / 3 ✘ (146). Tekrar (yalnız 3 spec): f3 ve v206/v211 yine düştü |
| Kilit rakamlar (`prisma/kontrol.ts` kopya dev.db + HEAD migration) | KONTROL TAMAM. 16 gecikmiş daire (K-F). Mizan 2.471.064,85 TL, borç=alacak (K-B). 438 fiş, hatalı 0 |
| Migration, d543f94 şeması scratch DB | `migrate deploy` (16 eski) OK; `pilot:kur --migration-atla` OK (1 site, 24 daire) |
| HEAD migration'ları scratch DB'ye | 3 yeni uygulandı, hata yok, `_prisma_migrations` açık kayıt 0, integrity ok |
| Plan | PILOT(pasif), TEMEL, PROFESYONEL dolu |
| PlanFiyat | 4 kayıt: TEMEL AYLIK 1200/25000, TEMEL YILLIK 12000/250000, PROF AYLIK 1800/60000, PROF YILLIK 18000/600000 kuruş |
| GiderGrubu | Mevcut site için 14 grup geldi |
| YonetimPlani / YonetimPlaniOneri | Tablolar var, 0 kayıt |
| `pnpm lint` | Bu turda istenmedi, çalıştırılmadı |

## Bulgular
| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | ORTA | apps/web/e2e/f3-platform.spec.ts:51-56 | e2e f3-platform, "yetkisiz herkes 404" | POST /api/platform/cikis 404 (spec) | 200. e6dc853 ("404 yerine") ile kasıtlı: 303 -> /platform/giris, Playwright takip edince 200. Spec eski davranışta. Ürün değil, test güncel değil. Tekrar koşuda da düştü | qa (spec güncelle) |
| 2 | YÜKSEK (bilinen, açık) | apps/web/e2e/v206.spec.ts:13, v211.spec.ts:9; apps/web/src/components/kurulum/kurulum-sihirbazi.tsx | Izole e2e, kurulum sihirbazı -> Oluştur | URL /baslarken | URL /panel (20 sn zaman aşımı). İki koşuda da aynı. d543f94 raporunda da vardı | frontend |
| 3 | DÜŞÜK | demo-ekran/prova/sonuc.json | `git status` | Değişiklik yok | e2e koşusu yazdı (M). Git kısıtı nedeniyle geri alınmadı (`git checkout --` yetkim yok) | arsiv / Müdür |
| 4 | DÜŞÜK | repo kökü .tmp-bundle/ | `git status` | Temiz | İzlenmeyen klasör, mevcut durumdan beri var. Dokunulmadı | arsiv |

## Notlar
- Migration testi repo dosyasına yazmadı: d543f94 migration seti, HEAD kopyasından 3 yeni klasör çıkarılarak `$S/d543/prisma` altında kuruldu. `$S` = /private/tmp/claude-501/s/706916118227/scratchpad.
- Scratch DB'ler: `$S/qa-d543.db`, `$S/kontrol-kopya.db`. Loglar: `$S/test.log`, `$S/e2e.log`, `$S/e2e-tekrar.log`, `$S/kontrol.log`.
- kontrol.ts `KONTROL_OZET_YAZMA=1` ile koştu; demo-dosyalar/demo-veri/borc-ozeti.md değişmedi.
- Worktree açılmadı. Sunucu/PID kalmadı (izole script kendi sunucusunu kapatır). Chrome süreçleri kullanıcıya ait, dokunulmadı.
- Çalışma ağacı temizliği: `apps/web/tsconfig.json` ve `apps/web/e2e/ornek/daireler.xlsx` değişmemiş (git status'ta yok). Yalnız sonuc.json geri alınması gerekiyor.
- Git kısıtı (yalnız status/diff/log) nedeniyle istenen `git checkout --` çalıştırılmadı. Müdür veya arsiv yapmalı: `git checkout -- demo-ekran/prova/sonuc.json`.
- Tekrar koşusu (3 spec, bir kez): f3 1 test düştü (diğer 4 geçti), v206 ve v211 düştü.
