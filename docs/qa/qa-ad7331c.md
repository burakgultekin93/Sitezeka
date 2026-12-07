# QA-TEMİZ — commit ad7331c canlıya çıkış öncesi doğrulama (2026-12-07)

**Özet:** Birim+duman 466 test geçti, 0 kaldı · e2e normal tur 125 geçti, 5 kaldı, 1 atlandı (38/40 dosya yeşil) · ticari spec 7/7 geçti · build ve lint temiz · 4 hata (0 kritik).

## Sonuç tablosu

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | ORTA | `apps/web/e2e/ux-menu.spec.ts:87` (mobil 375px hamburger) | `pnpm test:e2e:izole` normal tur | Test geçer | `TypeError: Cannot read properties of null (reading 'style')` satır 114 (`document.body.style.overflow`), kapatma sonrası navigasyon sırasında `document.body` null. Yarış koşulu gibi; tek başına yeniden koşuda bu test geçti. | frontend (test yarışı) |
| 2 | ORTA | `apps/web/e2e/ux-menu.spec.ts:75` (ayarlar/tahsilat) | `pnpm test:e2e:izole ux-menu` (tek başına, bir kez) | Test geçer | `page.goto("/ayarlar/tahsilat")` 30 sn zaman aşımı, `load` beklenirken. Yük (load ~5) altında soğuk derleme olası; tekrar koşuda 8/9 geçti, ilk tur düşen test değişti. Hata bağlamı: `apps/web/test-results/ux-menu-ayarlar-mahsup-seç-954b2-ihtar-her-zaman-çekilebilir/` | frontend / QA ortamı |
| 3 | ORTA | `apps/web/e2e/web2-tanitim.spec.ts` (19, 77, 84, 112) | `pnpm test:e2e:izole` normal tur (ACIK_KAYIT yok) | Ticari spec normal turda ya da açıkça atlanmış | 4 test kırmızı: `/` 307 (beklenen 200); hero `/giris`'e gitti (beklenen `/kayit`); "Hesap oluştur ve başla" düğmesi 15 sn'de bulunamadı; `/api/kayit` 403. Kayıt kapısı kapalı olduğunda oluşan beklenen davranış. Normal turda kırmızı görünmesi yanıltıcı. Ticari koşu (ACIK_KAYIT=true) ile 6/6 geçti. | frontend / QA (koşu ayarı) |
| 4 | ORTA | `prisma/dev.db` (`kontrol.ts` çalışmıyor) | `DATABASE_URL=file:/Users/burak/Sitezeka/prisma/dev.db KONTROL_OZET_YAZMA=1 pnpm exec tsx prisma/kontrol.ts` | KONTROL TAMAM | `P2022: The column main.Site.durum does not exist`. dev.db son migration'ı (`20261206215635_ticari_kimlik_abonelik`) almamış. Kod sorunu değil, DB geride. Repo'da dev.db değişmedi; kontrol bir kopya üzerinde (migration SQL uygulanmış) koşuldu, KONTROL TAMAM. | backend (veritabanı geçişi / Müdür kararı) |

Kritik hata: **0**. Kişisel veri, gerçek IBAN/TCKN/telefon bulgusu: **yok** (çıktılarda yalnız sahte e-posta ve maskeli değerler görüldü).

## Adım adım sonuçlar

**Adım 0 (ön temizlik):** Açılışta 3101, 3105, 3106, 3107 portları boştu. Yük: `load averages: 5,03 5,89 6,57`.

**Adım 1 — `pnpm test`:** Çıkış kodu 0. Vitest: aktarim 40, genel-kurul 54, eslestirme 44, hesap 143, iletisim 38, takvim 23, muhasebe 68, fatura 28, asistan 28 = **466 geçti, 0 kaldı** (22 dosya). Duman betikleri yeşil: v212, p05, h2b, pilot, pilot-log, **"B1+B2 DUMAN: TAMAM"**, **"B3+B5 DUMAN: TAMAM"** (b1b2 ve b3 dahil).

**Adım 2 — `pnpm test:e2e:izole` (normal tur):** 38/40 dosya yeşil, süre 1141 sn. Test düzeyinde: 125 geçti, 5 kaldı, 1 atlandı. `prova.spec.ts` (adım 08 `ozet-serit` dahil) **geçti** (G-35 demo provası, 58,9 sn). `ux-menu` tur içinde 1 düştü (mobil, madde 1); tek başına yeniden koşuda bu test geçti ama bu kez `ayarlar` testi düştü (madde 2). Düşen dosyalar: `ux-menu.spec.ts`, `web2-tanitim.spec.ts`.

**Adım 3 — ticari spec'ler (`ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com UYGULAMA_URL=http://localhost:3101 pnpm test:e2e:izole web2-tanitim b3-b5-kayit-kurulum`):** Betik filtre argümanını destekliyor (`d.includes(f)`, iki filtre birlikte). **2/2 dosya, 7/7 test geçti**: b3-b5 kayıt->kurulum 1/1; web2-tanitim 6/6.

**Adım 4 — kilit rakamlar:** Doğrudan `dev.db` ile kontrol çalışmadı (madde 4). Kopya üzerinde (ticari_kimlik_abonelik migration SQL uygulandı, dev.db dokunulmadı) sonuç:
- Vadesi geçmiş anapara borcu olan daire: **16** (A-10, A-12, A-2, A-7, A-8, B-11, B-13, B-14, B-15, B-16, B-3, B-7, B-9, C-13, C-15, C-4)
- Mizan toplamı: **2.471.064,85 TL**, borç = alacak (K-B)
- Fiş 438, hatalı 0; makbuz 259, uyumsuz 0; abonelik K-H hepsi OK
- Sonuç: **KONTROL TAMAM**

**Adım 5 — temizlik:** `git checkout -- apps/web/e2e/ornek/daireler.xlsx demo-ekran/prova/sonuc.json` uygulandı (`apps/web/tsconfig.json` değişmemişti). Kendi sunucuları kapandı; 3101 ve diğer portlar boş. `git status`: yalnız `?? .tmp-bundle/` (koşudan önce de vardı).

**Build ve lint:** `pnpm lint` çıkış 0, uyarı/hata yok. `pnpm build` çıkış 0.

## Notlar
- Mobil ux-menu ekran görüntüsü (`demo-ekran/ux/mobil-menu-kaydirilmis.png`) mevcut. Tur sonrası testlerin `test-results` klasörleri yeniden koşuda silindi; tur 1'in hata bağlamı ekran görüntüsü kalmadı.
- Hiçbir kaynak kodu, test veya ayar değiştirilmedi.
- "Bitti" kararı Müdür'de. Madde 1 ve 2 önerisi: ux-menu'da `document.body` okumasını `toHaveCSS`/`waitForURL` sonrası yap; web2-tanitim'i ACIK_KAYIT'a bağlı koş ya da normal tur filtresinden çıkar; dev.db'yi migrate et.
