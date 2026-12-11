# PUSH-QA-2 — commit edilmemiş ağaç doğrulaması (2026-12-11)

**Özet:** pnpm test, paket testleri, tsc, build, lint, boş DB (migrate + seed + kontrol) ve elle mutabakat temiz. E2E 196 testten 196 geçti (ortam bayraklarıyla: ACIK_KAYIT, KOK_ALAN_ADI, OTURUM_GIZLI); varsayılan izole koşuda 182 geçti, 4 kaldı (ortam), 10 atlandı (ortam). 0 YENİ kırılma. Hata: 0 KRİTİK, 0 YÜKSEK; 1 ORTA açık (önceki QA'dan, bu koşuda doğrulanmadı), 3 DÜŞÜK (hijyen/ortam). **Öneri: PUSH EVET (koşullu, bkz. bölüm 4).**

## 1. Komut → sonuç

| # | Komut | Sonuç |
|---|---|---|
| 0 | `pnpm demo:sifirla` (dev.db, demo sitesi siteId bazlı yeniden yazıldı) | Çıkış 0. Kontrol: 22 OK, K-J1 "fişsiz aktif tahakkuk 0", K-J2 380 = 4.291,64 kalan tazminat, 642 = 4.588,30 tahsil. KONTROL TAMAM |
| 0b | `pnpm exec tsx prisma/kontrol.ts` (dev.db) | KONTROL TAMAM, çıkış 0 |
| 1 | `pnpm test` (kök, birim + duman zinciri) | Çıkış 0. "RP-3b mutabakat duman testi TAMAM" dahil. rp1-duman.ts:85 geçti |
| 1b | `rp1-duman.ts` tekrar (bağımsız, 3 koşu) | 3/3 "RP-1 DUMAN TAMAM". Xlsx başlıkları her koşuda var |
| 2 | `pnpm --filter @sitezeka/hesap test` | 15 dosya, 218/218 geçti |
| 2b | `pnpm --filter @sitezeka/muhasebe test` | 5 dosya, 98/98 geçti |
| 2c | Diğer paketler (`pnpm test` içinde) | iletisim 38, aktarim 42, eslestirme 56, takvim 27, yonetim-plani 74, fatura 31, genel-kurul 95, asistan 28: hepsi geçti |
| 3 | `cd apps/web && npx tsc --noEmit` | Çıkış 0, 0 hata |
| 3b | `pnpm build` | Çıkış 0, tüm rotalar derlendi |
| 3c | `pnpm lint` | Çıkış 0 |
| 4 | `pnpm exec tsx scripts/test-db.ts <scratchpad>/bos-qa2.db` (boş DB, migrate deploy + seed) | Çıkış 0. Seed: 48 daire, 62 kişi, 384 tahakkuk, 259 ödeme, 403 mahsup, 200 banka hareketi, 46 yükümlülük |
| 4b | `DATABASE_URL=<bos-qa2.db> tsx prisma/kontrol.ts` | KONTROL TAMAM, 22 OK, motor-DB fark 0 |
| 5 | `pnpm test:e2e:izole` (varsayılan, tam paket) | 182 geçti, 4 kaldı (web2-tanitim, ortam), 10 atlandı (ACIK_KAYIT / OTURUM_GIZLI gate'i). Çıkış 1 |
| 5b | `ACIK_KAYIT=true pnpm test:e2e:izole b3-b5 f3-platform pl-k2 qa-kurulum` | Çıkış 0. b3-b5 1/1, qa-kurulum-tur 3/3 geçti; f3-platform ve pl-k2 OTURUM_GIZLI olmadığı için yine atlandı |
| 5c | `OTURUM_GIZLI=<koşu için üretilen test değeri> pnpm test:e2e:izole f3-platform pl-k2` | Çıkış 0. 6/6 geçti (f3-platform 5, pl-k2 1). Değer yalnız o koşuda kullanıldı, kaydedilmedi |
| 5d | `ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com E2E_DB=e2e-web.db PORT=3106 NEXT_DIST_DIR=.next-e2e-web pnpm test:e2e:izole web2` | Çıkış 0. 6/6 geçti (önceki 4 kırılma bu bayraklarla giderildi) |

Kayıtlar: `/private/tmp/claude-501/s/483147725322/scratchpad/qa2/` (00-sifirla.log, 01-kontrol-dev.log, 02-test.log, 03-hesap.log, 04-muhasebe.log, 05-tsc.log, 06-build.log, 07-lint.log, 08-bos-db.log, 09-kontrol-bos.log, 10-rp1-*.log, 11-e2e-tam.log, 12-e2e-acik.log, 13-e2e-platform.log, 14-e2e-web2.log).

## 2. Kırılanlar ve bulgular

Sınıf: YENİ = bu değişiklikten kaynaklı; ÖNCEDEN = bilinen taban / ortam; BEKLENEN DEĞİŞİKLİK = bilinçli UI/metin değişikliği; ÇÖZÜLDÜ = önceki QA'daki bulgu kapandı.

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| K1 | DÜŞÜK | `apps/web/e2e/web2-tanitim.spec.ts:19, :77, :84, :112` (4 test) — ÖNCEDEN, ortam | Tam paket `pnpm test:e2e:izole` | 200 / hero yönlendirme / kayıt akışı | 307 / 403 (kök alan ve ortam yönlendirmesi). ACIK_KAYIT=true + KOK_ALAN_ADI=dokuyonetim.com ile 6/6 geçti. Kod regresyonu değil; PUSH-QA B6 ile aynı | QA (koşum notu) |
| K2 | DÜŞÜK | `apps/web/e2e/b3-b5-kayit-kurulum.spec.ts:26`, `qa-kurulum-tur.spec.ts:111, :168, :181` (4 atlandı) — ortam | Varsayılan koşu | Ya geçer ya açıkça atlanır | Atlandı (ACIK_KAYIT yok). Spec'lerde `test.skip(ACIK_KAYIT !== "true")` koruması var; ACIK_KAYIT=true ile 4/4 geçti. PUSH-QA B5 (koruma eksikliği) bu koşuda ÇÖZÜLDÜ | QA |
| K3 | DÜŞÜK | `f3-platform.spec.ts` (5), `pl-k2.spec.ts:51` (1) — ortam | Varsayılan koşu | — | Atlandı (OTURUM_GIZLI yok; spec 16+ karakter istiyor). Test değeriyle 6/6 geçti | QA / Müdür (koşum ortamı) |
| K4 | ÇÖZÜLDÜ | `apps/web/e2e/ux-menu.spec.ts:40` "daireler: arama, sayfalama ve yazdır" (PUSH-QA B1) | `pnpm test:e2e:izole` | `liste-yazdir` görünür | Geçti. Test artık DA-2 sözleşmesine göre yazılmış; kırılma yok | — |
| K5 | ORTA (açık, önceki QA) | `/tahsilat` üst şerit, 1440 px — `components/tahsilat/tahsilat-ekrani.tsx` (PUSH-QA B2, MK-1) | `/tahsilat` 1440 px | "N bildirim bekliyor" rozeti tam okunur | BU KOŞUDA DOĞRULANMADI. Önceki ekran görüntüsünde rozet arama kutusunun altında kırpılıyordu. Görsel kontrol yapılmadı; PUSH öncesi tekrar bakılmalı | Frontend |
| K6 | DÜŞÜK (açık, önceki QA) | `/tahsilat` 390 px (PUSH-QA B3) | `/tahsilat` 390 px | Chip ve arama okunur | BU KOŞUDA DOĞRULANMADI (aynı şekilde) | Frontend |
| K7 | DÜŞÜK (hijyen) | Ağaç — e2e ve test yan ürünleri: `demo-ekran/da2-*.png`, `demo-ekran/mk1-*.png` (yeni, untracked), `demo-ekran/da1-*.png`, `demo-ekran/kr-qa/*.png`, `demo-ekran/prova/sonuc.json`, `docs/qa/yonetim-plani/*.png`, `apps/web/e2e/ornek/daireler.xlsx`, `apps/web/tsconfig.json` (`.next-*/types` girdileri) | `git status` | Push'ta yalnız kaynak ve belge | Bu koşular bu dosyaları yeniden yazdı. Commit'e alınmamalı; `demo-ekran/da2-*` test kalıntısı (önceki QA B4: "Deneme7109Yeni Kiracı") içerebilir | Müdür / Arsiv |
| K8 | DÜŞÜK (açıklama gerekli) | Ağaç — `.tmp-bundle/` (untracked) | `git status` | — | Kaynağı bu oturumda bilinmiyor; oluşturmadım. Commit öncesi ne olduğu ve dışarıda tutulması Müdür'den teyit edilmeli | Müdür |
| K9 | DÜŞÜK (kayıt, hata değil) | `packages/hesap`, `lib/veri/panel|rapor|cari|kasa`, `/raporlar/gelir-gider` | Rapor başlıkları | — | BEKLENEN DEĞİŞİKLİK: "Tahsil" sütunu → "Nakit (giren / çıkan)" ve "Doğan (tahakkuk / fatura)"; panel "Toplam alacak (tüm borçlar)". Hiçbir e2e testi bu metinlerde kırılmadı | — |
| K10 | DÜŞÜK (YENİ DEĞİL, yarış) | `scripts/rp1-duman.ts:85` "xlsx sütun başlıkları" (frontend raporunda düşmüştü) | `pnpm test` + izole 3 koşu | Başlıklar: "Nakit (giren / çıkan)", "Doğan (tahakkuk / fatura)" | Düşmedi: 4/4 koşuda geçti, tekrarlanamadı. Eşzamanlı çalışma yarışı olarak değerlendirildi; kod kusuru bulunmadı | — |

Kritik bulgu yok. Kalem bazlı ve birleşik bakiye (bölüm 3) eşit.

## 3. Elle mutabakat (demo veri, dev.db kopyası, production sunucu)

Ölçüm: `demo:sifirla` sonrası dev.db kopyası, `next start` (port 3310, koşu sonrası kapatıldı). Sayılar HTML'den okundu. Cari için `?adet=100` (varsayılan 25 satır).

| Gösterge | Kaynak | Değer | Eşleşme |
|---|---|---|---|
| Panel "Toplam alacak (tüm borçlar)" | `/panel` | 59.697,03 ₺ | Referans |
| Borçlu listesi "Borç (vadesi gelmiş)" toplamı | `/raporlar/borclu` (TOPLAM satırı) | 59.697,03 ₺ | EŞİT |
| Borçlu listesi satır toplamı (16 daire) | aynı sayfa, satır bazında toplandı | 59.697,03 ₺ | EŞİT |
| Daire listesi "Borç" chip / toplam | `/daireler` (48 satır toplandı) | 59.697,03 ₺ | EŞİT |
| Cari "Üye borcu" | `/cari?adet=100` (60 üye satırı toplandı) | 59.697,03 ₺ | EŞİT |
| Kalem bazlı toplam (Aidat + Yakıt + Demirbaş + Tazminat) | `/raporlar/borclu` TOTAL satırı: 39.459,04 + 14.696,35 + 1.250,00 + 4.291,64 | 59.697,03 ₺ | EŞİT |
| Panel "Toplam açık borç (anapara)" | `/panel` | 55.405,39 ₺ | = 59.697,03 − 4.291,64 tazminat: EŞİT |
| Panel borç yaşlandırma toplamı | 32.246,35 + 12.098,00 + 3.675,32 + 7.385,72 | 55.405,39 ₺ | EŞİT |
| Panel "En çok borcu olan" B-3 | `/panel` | 18.241,33 ₺ | = borçlu listesi B-3 satırı (14.040,00 + 1.560,73 + 250,00 + 2.390,60) |
| Gelir-gider "Nakit" TOPLAM GELİR | `/raporlar/gelir-gider` | 105.139,25 ₺ | — |
| İşletme defteri GELİR satırları (96 kayıt) | `/raporlar/isletme-defteri` (ilk sayfa, 100 satırın içinde) | 105.139,25 ₺ | EŞİT |
| Gelir-gider "Nakit" TOPLAM GİDER | `/raporlar/gelir-gider` | 52.471,00 ₺ | — |
| Kapanış kontrolü | Açılış 172.283,66 + gelir 105.139,25 − gider 52.471,00 | 224.951,91 ₺ | = işletme defteri KAPANIŞ BAKİYESİ 224.951,91 ₺: EŞİT |
| Nakit sonuç | 105.139,25 − 52.471,00 | 52.668,25 ₺ | = gelir-gider "Nakit sonucu" 52.668,25 ₺: EŞİT |

Notlar:
- Borç = vadesi gelmiş anapara + gecikme tazminatı (tasarım). "Yaklaşan" tüm dairelerde 0,00; panelde "Vadesi gelmemiş 0 daire". Bu demo verisinin özelliği, hata değil.
- İşletme defteri 102 kayıt; sayfa başı 100. Gider satırlarının (3 satır ilk sayfada) tamamı bu betikte okunamadı; gider doğrulaması kapanış özdeşliğine ve gelir-gider nakit gider toplamına (52.471,00) dayanır. Betik kaynaklı ayrıntı; uygulama hatası değil.
- Ayrıca tarayıcı kontrolü değil, HTML ayrıştırma ile yapıldı. Ekran görüntüleri alındı, ancak görsel inceleme yapılmadı.

Ekran görüntüleri (1440 px, `/private/tmp/claude-501/s/483147725322/scratchpad/qa2/`): `panel-1440.png`, `daireler-1440.png`, `cari-1440.png`, `raporlar-borclu-1440.png`, `raporlar-gelir-gider-1440.png`, `raporlar-isletme-defteri-1440.png`. Demo-ekran'a yazılmadı.

## 4. Öneri

**PUSH EVET (koşullu).** Kod ve testler yeşil; kırılmalar ortam kaynaklı; mutabakat eşit. Şu koşullar sağlanmadan push önerilmez:
1. K5/K6 (`/tahsilat` 1440/390 rozet ve chip düzeni) tekrar görsel kontrol edilsin veya Müdür kabul kararı versin. Bu koşuda doğrulanmadı.
2. K7 (e2e yan ürünleri: demo-ekran, docs/qa/yonetim-plani, prova/sonuc.json, ornek/daireler.xlsx, tsconfig.json) commit'e alınmasın.
3. K8 (`.tmp-bundle/`) kaynağı açıklansın ve commit dışı tutulsun.

Ortam notu: ACIK_KAYIT / KOK_ALAN_ADI / OTURUM_GIZLI gerektiren specler, push öncesi koşumda bu bayraklarla çalıştırıldı. Varsayılan koşuda 4 web2 kırığı ve 10 atlama beklenen davranıştır.

## 5. Güvenlik / KVKK kontrolü

- Değişen ve yeni metin dosyalarında TCKN benzeri 11 haneli sayı, TR IBAN deseni ve kişisel e-posta taraması yapıldı. Eşleşme yalnız `docs/GOREVLER.md` içinde şirket destek adresi (kişisel değil) ve bir ürün açıklamasında çıktı. Kişisel veri bulunmadı.
- Demo isimleri sahte olarak etiketli (`DEMO · sahte veri`). Tek tek gerçeklik doğrulaması yapılmadı.
