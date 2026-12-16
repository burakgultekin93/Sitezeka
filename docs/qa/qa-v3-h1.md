# QA – V3-H1 (commit 4af8c22) · 2026-12-04

**442 test geçti, 0 kaldı, 5 hata (0 kritik; 3 orta, 2 düşük), 1 bilgi.** Build ve lint temiz. HS-25..HS-50 kapsamda eksik yok; 5 örnekte tutarlar kuruşu kuruşuna doğru; hesap motorunda float kullanımı yok. Geçici DB ile kontrol.ts: 16 gecikmiş daire ve B-7 4.589,78 ₺ doğru.

Kapsam notu: e2e çalıştırılmadı (talimat). PLAN-DEMO kontrol listesi bu görevin kapsamında değildi, işaretlenmedi. Frontend ajanının commit'lenmemiş liste dosyaları (apps/web/src/components/liste/*, api/liste/*) test edilmedi.

## 1. Birim testleri (`pnpm -r test`)

| Paket | Test dosyası | Test sayısı | Sonuç |
|---|---|---|---|
| packages/hesap | 7 dosya (hs-kesin 37, hs 27, sayac 30, tahsilat-orani 10, agirlikli 7, devir 5, para 4) | 120 | geçti |
| packages/aktarim | 1 | 39 | geçti |
| packages/eslestirme | 2 | 44 | geçti |
| packages/genel-kurul | 4 (hs-kesin 16, nisap 25, belge 10, hukuk-belge 3) | 54 | geçti |
| packages/iletisim | 1 | 38 | geçti |
| packages/muhasebe | 2 | 68 | geçti |
| packages/takvim | 1 | 23 | geçti |
| packages/fatura | 1 | 28 | geçti |
| packages/asistan | 1 | 28 | geçti |
| apps/web | test betiği (scripts/v212-duman.ts, v211-kurulum.ts) | vitest değil | "tamam" |

Toplam vitest: 442 geçti, 0 kaldı. Not: pnpm "10 of 11 workspace projects" dedi; test betiği olmayan 1 proje atlandı, hangisi olduğu doğrulanmadı.

## 2. HS-25..HS-50 kapsam eşleme

- Eksik HS yok. HS-25..40, HS-49, HS-50: packages/hesap/tests/hs-kesin.test.ts (37 test adı).
- HS-41..48: packages/genel-kurul/tests/hs-kesin.test.ts (16 test adı).
- Her HS numarası en az bir `it(...)` adında geçiyor.

## 3. Beklenen tutar karşılaştırması (5 HS)

| HS | Belge (kesin-kurallar §6) | Test dosyası | Sonuç |
|---|---|---|---|
| HS-26 | tazminat 0,00; bakiye 2.000,00; karşı kontrol 196,67 / 2.196,67 | 0 / 200000; 19667 / 219667 | eşit |
| HS-28 | tahakkuk 66,67; kalan tazminat 46,67; bakiye 1.046,67 | 6667; 4667; 104667 | eşit |
| HS-29 | ESKI_BORC_ONCE: 1.596,67 + 0 / 1.000,00 + 51,67 = 2.648,34; KALEM_SIRASI: 451,67 / 2.196,67 = 2.648,34 | 159667 / 5167 = 264834; 45167 / 19667 / 264834 | eşit |
| HS-32 (a) | belge: kiracı 2.000,00 (ESKI_BORC_ONCE) | CARI_SIRASI ile 200000 (eşit); varsayılan ile 120000 | belge ile varsayılan FARKLI (bulgu 2) |
| HS-45 | 33/9600 KABUL; 32/9700 RET; 33/9599 RET | aynı | eşit |

HS-32 (a) dışında 4 örnek kuruşu kuruşuna eşit. HS-27, HS-30, HS-31, HS-43, HS-48 de test dosyasında belgeyle eşleşiyor.

## 4. Float taraması (packages/hesap/src)

- hukuk.ts, mahsup.ts, dagitim.ts, bakiye.ts içinde `parseFloat`: yok.
- `Number(`: hukuk.ts:83-84, yalnız tarih "YYYY-MM" ayrıştırma (para değil). Kabul edilebilir.
- `Math.min`: hukuk.ts:115, bakiye.ts:110; yalnız kuruş tamsayıları. Kabul edilebilir.
- `2 * son.tutarKurus` (hukuk.ts:172), `12 * yil` (hukuk.ts:237): tamsayı çarpımı. Kabul edilebilir.
- dagitim.ts:39 `taban.toNumber()`: Decimal ile hesaplanmış tamsayı taban kuruşunun JS sayıya dönüşümü. Kabul edilebilir.
- Para aritmetiğinde `*` ya da `/` ile float işlem: yok. Yuvarlama para.ts ve gecikme.ts içinde Decimal ROUND_HALF_UP ile.

## 5. Geçici DB kontrolü

Komutlar: `DATABASE_URL="file:./qa-test.db"` ile `prisma migrate deploy`, `tsx prisma/seed.ts`, `tsx prisma/kontrol.ts`. Veritabanı prisma/qa-test.db olarak oluştu, işin sonunda silindi. prisma/dev.db ve e2e.db dokunulmadı.

- Seed: 48 daire, 62 kişi, 384 tahakkuk, 259 ödeme, 200 banka hareketi.
- Motor-DB karşılaştırma: fark 0 kuruş.
- "Vadesi geçmiş anapara borcu olan daire sayısı: 16 (README: 16)": doğru.
- "B-7 = 4.589,78" (458978 kuruş): doğru. B-3 = 18.241,33 doğru.
- Kontrol sonucu: "KONTROL TAMAM", çıkış kodu 0.
- kontrol.ts çalışırken demo-dosyalar/demo-veri/borc-ozeti.md dosyasını yeniden yazar. Çalıştırma sonrası git status'ta değişiklik oluşmadı.

## 6. Build ve lint

- `pnpm lint` (tsc --noEmit, tüm paketler): hata yok.
- `pnpm build`: geçti. Geçici qa-build.db ile çalıştırıldı, silindi.

## Bulgular

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | ORTA | docs/hukuk/kesin-kurallar.md §6 HS-41 ↔ packages/genel-kurul/src/cagri.ts (varsayılan) | `cagriKontrol("2026-11-30","2026-12-15","2026-12-22")` (ayar yok) | Belge: fark 15 "uygun" | Varsayılan (Q-3 B, fark ≥16): cagriSaglandi=false, uyarı. Belge ile varsayılan çelişiyor; test HS-41'i yalnız `cagriSayim: "FARK"` ile doğruluyor | hukuk (belgeyi ONAY-18 kararına göre güncelle) + backend (varsayılanı Burak onayına bağla) |
| 2 | ORTA | docs/hukuk/kesin-kurallar.md §6 HS-32 (a) ↔ packages/hesap/src/mahsup.ts:33 (`kiraciOdemeMahsup: "KIRA_DONEMI_ONCE"`) | HS-31 durumu, kiracı 800 ₺, beyan yok, ayar varsayılan | Belge (a): malik 2.200, kiracı sorumluluğu 2.000 | Varsayılan: kiracı 1.200 (ödeme önce Şubat'a gider). Test (a) yalnız `CARI_SIRASI` ile 2.000 doğruluyor. Belge ve kod varsayılanı farklı | hukuk + backend (ONAY-18 Q-2 kararı belgeye işlenmeli) |
| 3 | ORTA | docs/ONAY.md ONAY-18 (⏳ BURAK, son tarih 2026-12-06) | Q-1..Q-5 varsayılanları kodda uygulanmış (backend notu: "önerilen varsayılanla kodlar") | Hukuki varsayılanlar Burak onayından sonra kodlanır (Altın kural 4 ve ONAY kuralı) | Onaylanmamış 5 hukuki karar (kuruş artığı, kiracı mahsubu, 15 gün sayımı, nisap, ihtar eşiği) kodda varsayılan. Demo'da bu sonuçlar gösterilmeden önce Burak onayı gerekir | Müdür (Burak'a ONAY-18 sorusu) |
| 4 | DÜŞÜK | packages/hesap/tests/hs-kesin.test.ts:207-213 (HS-38) | Test girdisi: 4 dönem, her birinde kalan anapara 0 | Belge: "açık ay sayısı 4", tazminat 120,00 | `baslamisAySayisi` yalnız kalan anaparası >0 dönemleri sayar; test girdisinde açık ay 0. Test "açık ay 4" durumunu doğrulamıyor, yalnız kademe YOK ve notu kontrol ediyor | backend |
| 5 | DÜŞÜK | prisma/kontrol.ts (satır 9, `tl` fonksiyonu) ve demo-dosyalar/demo-veri/borc-ozeti.md | `tsx prisma/kontrol.ts` çıktısı, borç özeti tablosu | Kural: 1.234,56 ₺ biçimi (binlik nokta, virgül kuruş) | "18241,33", "4589,78" gibi binlik ayraçsız çıktı; ayrıca çıktı "Hesap tarihi 2026-11-28" (DEMO_BUGUN varsayılanı, bugün 2026-12-04). Yalnız QA/arşiv çıktısı, UI'da değil | arsiv (kontrol çıktısı) |
| 6 | BİLGİ | prisma/kontrol.ts (writeFileSync) | Kontrol betiğini çalıştırmak | Doğrulama betiği dosya yazmamalı | Betik her çalıştırmada demo-dosyalar/demo-veri/borc-ozeti.md dosyasını yeniden yazar. Bu QA'da git değişikliği üretmedi, ama yan etkisi var | arsiv / backend (yan etkiyi bilinçli bırak ya da çıktı yolunu parametreye al) |

## Doğrulanan ve sorun bulunmayan maddeler

- Hukuk kuralları metninde `TASLAK — AVUKAT ONAYI BEKLİYOR` ibaresi var (packages/hesap/src/hukuk.ts başlık satırı, apps/web/src/lib/veri/hukuk.ts değişmiş).
- HS-30 dayanak zorunluluğu, HS-34 devir eski borç, HS-39 muhatap, HS-40 zamanaşımı, HS-43 nisap eşitliği, HS-44 vekâlet tablosu, HS-47 olağan toplantı, HS-49 ve HS-50 tarih hesapları belgeyle uyumlu.
- Türkçe karakterler ve tutar formatı: test ve motor tarafında kuruş tamsayı; UI biçimi bu QA'da kontrol edilmedi (ekran kontrolü yok).
