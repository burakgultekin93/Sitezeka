# Görev Panosu

Durum: ⏳ bekliyor · 🔄 sürüyor · 🧪 QA'da · ✅ bitti · ⛔ engelli
Format: | ID | Görev | Ajan | Durum | Bitti kriteri | Not |

## Aşama 0
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-01 | VIZYON ve PLAN-DEMO'yu oku, gün planı çıkar | mudur | ✅ | Plan + ONAY listesi | |
| G-02 | 6 vay-be anının spec'i | arge | ✅ | 6 dosya docs/spec | |
| G-03 | KMK m.20 gecikme + dağıtım kural kartları | hukuk | ✅ | kurallar.md | K-01..K-12; m.20/22/işletme projesi madde no DOĞRULANMADI (İŞ-07) |
| G-04 | Hesap test senaryoları (en az 15) | hukuk | ✅ | test-senaryolari.md | HS-01..HS-24 |
| G-05 | Rakip tablosu + demo senaryosu | pazarlama | ✅ | 2 dosya | |
| G-06 | Spec + kural onayı | Burak | ✅ | ONAY.md işaretli | |

## Aşama 1
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-10 | Monorepo kurulumu | backend | ✅ | pnpm dev çalışıyor | |
| G-11 | Prisma şeması | backend | ✅ | migration + tip | |
| G-12 | packages/hesap + testler | backend | ✅ | G-04 senaryoları geçiyor | |
| G-13 | Tasarım sistemi + iskelet | frontend | ✅ | 3 sayfa gezilebilir | |
| G-14 | Demo verisi | arsiv | ✅ | seed çalışıyor | sahte veri; içerik listesi: docs/pazar/demo-senaryosu.md (48 daire/3 blok, B blokta ≥4 daire 3+ ay borçlu, 200 satır ekstre, 3 eksik takvim maddesi, 48 malik+arsa payı) |
| G-15 | QA turu 1 | qa | ✅ | rapor | |
| G-16 | Şema sadeleştirme: mahsupSirasi enumundan ANAPARA_ONCE çıkar (tazminatSirasi ile örtüşüyor) + arsiv JSON verisini seed.ts e bağla | backend | ✅ | migrate+seed hatasız, 48 daire | G-14 sonrası |
| G-17 | Seed mahsup kayıtlarını hesap motoru (bakiyeHesapla) üretsin; DB bakiyesi = motor bakiyesi | backend | ✅ | 48 dairede DB ile motor farkı 0 kuruş | B-7, B-11 README ile farklı çıktı |
| G-18 | ANAPARA_ONCE belge düzeltmesi (kurallar.md s.96, hesap-motoru SKILL s.17) + demo-veri README borç özetini motor çıktısıyla güncelle | arsiv | ✅ | belgeler şemayla uyumlu | G-17 sonrası |
| G-19 | Panel gerçek veriye: Prisma (48 daire) + grafik boş görünme hatası | frontend | ✅ | panel 48 daire, grafik dolu, e2e geçiyor, yeni ekran görüntüsü | G-13 denetimi |
| G-20 | QA-01/02/06: demo ödemelerini motorla üret (zamanında ödeyen vade öncesi; kapatmış geç ödeyen tazminat dahil öder) → borçlu ~16 daire | backend | ✅ | kontrol.ts fark 0; gecikmiş daire 12-18; README sayıları veriyle aynı | docs/qa/qa-turu-1.md |
| G-21 | QA-04/05: Next dev göstergesi kapalı, mobil daire listesinde durum rozeti görünür | frontend | ✅ | e2e geçiyor, yeni mobil ekran görüntüsü | Not: mobilde "C-10" iki satıra bölünüyor (nowrap) — sonraki frontend görevine |
| G-22 | e2e beklenen tutarları yeni veriye göre (B-7 4.589,78 ₺), "C-10" nowrap, tüm ekran görüntülerini yenile | frontend | ✅ | e2e geçiyor, panel 16 gecikmiş | G-20 sonrası |

(Aşama 2-3 görevlerini Müdür PLAN-DEMO.md'den açar.)

## Aşama 2
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-23 | Banka eşleştirme motoru (kural + DEMO_MODE AI önerisi), packages/eslestirme | backend | ✅ | cevap anahtarına karşı doğruluk ölçülür, testler geçiyor | kural %89,6, kural+demoAI %95,7; yüksek güven 131, yanlış 0; test: pnpm --filter @sitezeka/eslestirme test |
| G-24 | Banka eşleştirme ekranı (yükle → öneriler → toplu onay) | frontend | ✅ | e2e + ekran görüntüsü | G-23 sonrası |
| G-25 | Kalem bazlı bakiye: mahsup ayarı + canlı önizleme ekranı | frontend | ✅ | spec kabul kriterleri | |
| G-26 | Yükümlülük takvimi + aylık eksik listesi | backend ✅ + frontend ✅ | ✅ | spec kabul kriterleri | seed hidrofor başlangıcı 2026-05-01 olmalı (Kasım 4 eksik) + g26 e2e fixme kaldır → G-41 |
| G-27 | Fatura OCR (DEMO_MODE hazır sonuç) + dağıtım önizlemesi | backend ✅ + frontend ✅ | ✅ | spec kabul kriterleri | |
| G-28 | Genel kurul şablonları (TASLAK) | hukuk | ✅ | çağrı, hazirun, tutanak, karar defteri | |
| G-29 | Genel kurul sihirbazı + .docx | backend ✅ + frontend ✅ | ✅ | .docx iner, TASLAK başlıklı | yeni paket (docx) → Burak onayı |
| G-30 | QA turu 2 | qa | ⏳ | rapor | |

## Cila listesi (Aşama 3'te tek frontend görevi)
- Panelde "eksik yükümlülük 4" iki kartta tekrar ediyor → birini kaldır/değiştir
- Masaüstünde sol menü arka planı sayfa sonuna kadar uzanmıyor (uzun sayfalarda ~900px'te bitiyor)
- /ayarlar/tahsilat TAM_AY uyarısı "olması gerekenden yüksek çıkabilir" diyor; onaylı TAM_AY = yalnız tamamlanan ay → genelde DÜŞÜK çıkar. Metin: "Kanundaki gün esasından farklı sonuç verir" gibi nötr olmalı
- /banka özet şeridi: "200 · 131 · 63 · 6 · 76 gider" toplamı aşıyor (giderler kategorilerin içinde) → "124 tahsilat + 76 gider" ayrımı netleşsin
- /banka AI "neden" metinleri isimle eşleşmeden söz ediyor ("Gönderen adı ... örtüşüyor"); ONAY-05 gereği AI'ya isim gitmiyor → isim eşleşmesi kural kaynaklı gösterilmeli ya da metin değişmeli (demo-cevaplar.json)
- next build ile next dev aynı .next'i paylaşıyor; e2e öncesi dev kapatılmalı (README/çalıştırma notu)

## Aşama 3
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-31 | AI asistan motoru (araç çağrılı, DEMO_MODE senaryolu), packages/asistan | backend | ✅ | 5 demo sorusu deterministik doğru cevap | spec: ai-asistan.md. Backend bitti: packages/asistan (7 araç, kural tabanlı niyet, Claude tool-use gövdesi + maskeleme, fetch istemcisi). Test: `pnpm --filter @sitezeka/asistan test`. Web bağlaması (DB -> AsistanVeri, ekran) bekliyor. |
| G-32 | AI asistan ekranı | frontend | ✅ | e2e + ekran | |
| G-33 | Sakin portalı (mobil) | backend ✅ (veri) + frontend ✅ | ✅ | | VIZYON "Ek" |
| G-34 | Cila listesi | frontend | ✅ | liste boş | |
| G-35 | Demo provası (demo-senaryosu.md adım adım) + QA son tur | qa | ✅ | rapor, kritik hata 0 | |
| G-36 | Çalıştırma kılavuzu (DEMO-NASIL.md) + günlük özet | arsiv | ✅ | | |
| G-37 | Hatırlatma taslak dili hukuk incelemesi (packages/asistan şablonları) | hukuk | ✅ | öneri metinleri + risk notu | |
| G-38 | TaslakMesaj şeması (asistan "taslak olarak kaydet") + G-37 9 maddelik hatırlatma değişikliği | backend | ✅ | migrate+seed | |
| G-39 | Tek komutla demo: pnpm demo (install+migrate+seed+build+start), pnpm demo:sifirla; sabit demo tarihi tek yerde | backend | ✅ | temiz klonda tek komut çalışır | pnpm demo build doğrulaması dev kapalıyken QA turunda; apps/web BUGUN → DEMO_BUGUN frontend |
| G-40 | Sunucu veri katmanı: asistan (AsistanVeri + action) ve genel kurul (nisap, oy, belge indirme route) — yalnız yeni dosyalar | backend | ✅ | tsc temiz, birim/duman testi | G-29/G-32 frontend hızlansın |
| G-41 | Seed hidrofor (YK-03) başlangıcı → Kasım 2026 4 eksik; packages/takvim ile DB birebir; g26 e2e test.fixme kaldır | backend | ✅ | e2e 4 eksik geçer | |
- Tarih girişleri ekran görüntüsünde ABD biçimi (11/01/2026): Playwright locale tr-TR + html lang="tr"; mümkünse tarih alanları gg.aa.yyyy
- asansor-bakim.svg'de "Aylık periyodik bakım (2 asansör)" metni taşıyor (packages/fatura/scripts/svg-uret.ts) — hash güncellemesiyle
- faturalar/actions.ts faturaDemoSifirla + /faturalar listesi: belgeDosya="AIDATTAN_KARSILANDI" giderleri hariç tut (OR null / not) — yoksa sıfırlama sakin gider paylarını siler
- panel/page.tsx:38 tahsilat oranı 1 ondalık (%88,7) biçimi kontrol
- (pilot) Gider "aidattan karşılandı" işareti belgeDosya alanında — pilotta ayrı alan/enum

## Son düzeltmeler (QA turu 2)
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-43 | QA2-01 panel %88,7 biçimi; QA2-02 hızlı katılım (32) ile madde 4 "sayı var/pay yok"; g29 e2e networkidle aşımı | frontend | ✅ | prova + e2e tam geçer | |
| G-44 | QA2-04 asistan tahsilat = tahsilatOrani (son 6 ay, %88,7); QA2-05 genel kurul cevabına nisap/oylama özeti | backend | ✅ | asistan testleri | |
| G-45 | Senaryo/kılavuz rakamları son ekranla (QA2-06), "yapım aşamasında" notları kaldır | arsiv | ✅ | prova görüntüleriyle aynı | G-43/44 sonrası |
- (pilot) Toplanti'ya gerçek çağrı gönderim tarihi alanı; çağrı süresi kontrolü bugünden değil o tarihten

| G-46 | Tam sayfa ekran görüntülerinde üst çubuk | frontend | ✅ | prova görüntüleri temiz | |

## DURUM (2026-11-29): DEMO HAZIR — rapor: docs/gunluk/2026-11-29-demo-hazir.md
Birim 198/198 · e2e 30/30 (prova dahil). Sıradaki: Burak'ın demo incelemesi → pilot planı.

## Aşama 4 — Rakip analizi → geliştirme (Burak'ın 114 ekran görüntüsü, docs/arastirma/)
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| G-50a | Yönetimcell ekran envanteri, 1. yarı (11.42–11.54.25) | pazarlama | ✅ | docs/arastirma/rapor-yonetimcell-1.md | |
| G-50b | Yönetimcell ekran envanteri, 2. yarı (11.54.52–12.01.36) | pazarlama | ✅ | docs/arastirma/rapor-yonetimcell-2.md | |
| G-51 | Apartmind + Apartsoft + Biyos envanteri | pazarlama | ✅ | 3 rapor | |
| G-52 | Birleşik rakip raporu + özellik matrisi + fiyat | pazarlama | ✅ | docs/pazar/rakip-analizi-2.md | |
| G-53 | Müdür: eksik listesi + geliştirme planı | mudur | ✅ | docs/PLAN-V2.md | |

## V2 (plan: docs/PLAN-V2.md)
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| V2-00 | Spec: finans çekirdeği | arge | ✅ | docs/spec/finans-cekirdegi.md | |
| V2-00H | Hukuk: defter/rapor gereklilikleri + ihtar/vekaletname şablonları | hukuk | ✅ | docs/hukuk/defter-rapor.md + şablonlar | |
| V2-M1 | packages/muhasebe: hesap planı, fiş doğrulama, ters fiş, fiş üreticileri, mizan, ekstre, kasa defteri + agirlikliDagit (spec iş sırası a-c) | backend | ✅ | testler | şemasız, saf |
| V2-M2 | Şema + migration + seed backfill (yevmiye) + kontrol K-A..K-F + motorda DEVIR tazminat muafiyeti (spec d) | backend | ✅ | migrate/seed/kontrol temiz, kilit rakamlar aynı | |
| V2-S1 | Servisler: borçlandırma (önizle/uygula/geri al/plan, taslak onayı) + cari (liste, ekstre) — apps/web/src/lib/veri yeni dosyalar | backend | ✅ | duman testi, kontrol temiz | |
| V2-S2 | Servisler: tahsilat+makbuz, kasa/banka, virman, harici gelir, banka onayı ve fatura → fiş; gider/tedarikçi/ödeme | backend | ✅ | | |
| V2-01 | Borçlandırma | backend ✅ → frontend ✅ | ✅ | | |
| V2-02 | Cari (malik/kiracı, devir, avans, ekstre) | backend ✅ → frontend ✅ | ✅ | | |
| V2-03 | Tahsilat ve kasa | backend ✅ → frontend ✅ | ✅ | | |
| V2-04 | Gider yönetimi | backend ✅ → frontend ✅ | ✅ | | |
| V2-12 | Panel: yaşlandırma kartı, kasa-banka özeti, grafik | frontend | ✅ | e2e + ekran | Dalga 1 ile paralel |
| V2-11 | İlk deneyim: kurulum sihirbazı (blok+daire), Başlarken listesi, örnek veriyle dene | frontend | ✅ | e2e + ekran | |
| V2-05 | Rapor seti (backend: rapor fonksiyonları + exceljs) | backend ✅ → frontend ✅ | ✅ | | spec: rapor-seti.md · BACKEND TAMAM: packages/muhasebe/src/rapor (13 rapor, saf), apps/web/src/lib/veri/rapor*.ts, /api/rapor/[tur]?baslangic&bitis&bicim=xlsx\|docx. Test: `cd packages/muhasebe && npx vitest run` + `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/v205-duman.ts`. Şema değişikliği YOK (ButceKalemi/RaporKaydi yapılmadı; bütçe girdi parametresi, yoksa 12 ay tahmini; indirme DenetimIzi). Frontend bekliyor |
| V2-06 | Excel aktarım (backend ✅) + seed 12 ay gider | backend ✅ → frontend ✅ | ✅ | | |
| V2-07 | İletişim merkezi (backend ✅; SİMÜLASYON, ONAY-12) | backend ✅ → frontend ⏳ | 🔄 | | BACKEND TAMAM: packages/iletisim (smsSay, parametreDoldur, kitleSec, yasakliIfadeDenetimi, sablonlar; 38 test), apps/web/src/lib/veri/iletisim(.ts/-actions.ts): onizle, gonderSimule, zamanla, iptal, zamanlanmisCalistir, gidenKutusu, asistanTaslaklariniKuyruga+kuyrukOnayla. Test: `pnpm --filter @sitezeka/iletisim test` + scripts/v207-duman.ts (ayrı DB; başlıkta komut) |
| V2-08 | Sayaç/yakıt (backend ✅; ONAY-16) | backend ✅ → frontend ⏳ | 🔄 | | BACKEND TAMAM: packages/hesap/src/sayac.ts (tuketimHesapla, sapmaKontrol, sayacDagit; 30 test), apps/web/src/lib/veri/sayac(.ts/-actions.ts): okumalar, okumaKaydet, dagitimOnizle (HAZIR_TUTAR), dagitimUygula, dagitimGeriAl, dagitimlar. Test: scripts/v208-duman.ts. Kalorimetre oranı varsayılansız (SiteAyar.sayacOrtakYuzde=null) |
| V2-09..10 | Dalga 2-3 (PLAN-V2.md) | | ⏳ | | |
| TEST-IZOLASYON | `pnpm test:e2e:izole` (prisma/e2e.db + :3101) | backend | 🔄 | | scripts/test-db.ts; apps/web/src/lib/db.ts DATABASE_URL'i okumalı (Müdür onayı bekliyor) |
- Seed: eski 'Demo Sitesi' adlı 2 site DB'de kalıyor (site seçicide görünür) — demo:sifirla bunları da temizlesin (backend, V2-S2 ile)
- V2-S2 adaptörleri: banka/actions.ts odemeleriKaydet → bankaOnayiFisle; faturalar/actions.ts faturaOnayla → faturaDagitimiFisle; iki ekranın 'Demo verisini sıfırla'sı fişleri de temizlemeli (yetim fiş/FK) — frontend V2-03 görevi
- Seed: Kasım 2026'da gider fişi yok → gelir-gider raporu Kasım gideri 0,00 görünüyor; Kasım ortak giderleri (elektrik, su, maaş, temizlik) + 12 aylık geçmiş bütçe/gider verisi eklenmeli (backend, V2-06 ile)
- Yaşlandırma dilimleri tek tanım: rapor 0-30/31-60/61-90/90+ — panel kartı da bunu kullansın (frontend)
- Test izolasyonu: e2e ve duman scriptleri ortak prisma/dev.db kullanıyor → paralel ajanlarda çakışma. e2e ayrı DB (DATABASE_URL=file:./e2e.db + kendi seed) kullanmalı (backend)
- Gelir-gider 'Bu yıl' açıklaması ilk döneme göre %1000 artış diyor (açılış/ilk ay etkisi?) — V2 QA turunda kontrol
- Hukuk belgelerinde sahte IBAN sabiti var → IBAN alanı '________' olsun (önceki karar: belgelerde IBAN yok); birleşik ihtar indirmesinde 'yalnız yönetici içindir' uyarısı (frontend V2-10)
| V2 | Dalga 1-3 tamam: e2e 62/62 (izole), birim testleri geçiyor | — | ✅ | | Not: denetçi gizli sayfaya adresle girebilir (yazma action'ları reddeder) — pilot |

## V3 (plan: docs/YOL-HARITASI-V3.md) — dönem başlangıcı 2026-12-04
Kısıt: menü bileşeni, globals.css, tailwind ayarı, kenar menü bu dönemde DOKUNULMAZ (başka oturum).
| ID | Görev | Ajan | Durum | Bitti kriteri | Not |
|---|---|---|---|---|---|
| P0-1 | Menü 8 başlık | frontend | ✅ | | 2026-12-01 |
| P0-1b | Menü sayı rozetleri | frontend | ✅ | | 2026-12-01 |
| P0-8 | Elle giriş her yerde | frontend | ✅ | | 2026-12-01 |
| V3-G0 | Render yayın hatası (3968cba sonrası) — yerel üretim derlemesi + düzeltme | backend → qa | ⛔ | pnpm build / docker build temiz | Yerelde temiz (docker yok, pnpm adımları); Render logu bekleniyor (İŞ-11) |
| P0-2 | Ortak liste deseni kalan ekranlara (Tahsilat, Giderler, Raporlar, diğer listeler) | frontend → qa | ✅ | filtre/arama/sayfalama/toplam/Excel·Yazdır; e2e | Daireler, Cari, Banka tamam |
| P0-3 | Ctrl+K komut çubuğu + genel arama (üst çubuk) | frontend → qa | ✅ | e2e | |
| P0-5 | Ödeme bildirimi onay ekranı; paneldeki "yakında" kartı kalkar | backend + frontend → qa | ✅ | kuyruk → eşleşme önerisi → onay → makbuz; e2e | Backend bitti (2026-12-04, ekran bekliyor): OdemeBildirimi tablosu (migration 20261204131233), lib/veri/bildirim.ts + bildirim-actions.ts (kuyruk, eşleşme önerisi, onay, red), seed 3 bekleyen bildirim. Test: `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/p05-duman.ts` (kendi geçici DB'sini kurar). |
| P0-6 | "Yakında"/yarım temizliği: iletişim e2e, gelir-gider % hatası, denetçi gizli sayfa | frontend + backend → qa | ✅ | e2e | V2-07/V2-08 ekranları var |
| P0-7 | Her sayfada "?" yardım katmanı | frontend → qa | ✅ | e2e | video yeri Burak'ın işi |
| V3-H1 | Onaylı hukuk varsayımlarını kodda kesinleştir + birim testleri | hukuk → backend → qa | ✅ | docs/hukuk/kesin-kurallar.md, her kurala test | ONAY-17 · QA 442/442 (docs/qa/qa-v3-h1.md); HS-41 ve HS-32a belgesi ONAY-18 kararına göre güncellenecek (hukuk); HS-38 test girdisi düzeltilecek (backend, düşük) |
| V3-H2 | KVKK metinleri ürüne: giriş + sakin portalı bağlantısı, Ayarlar>KVKK | hukuk → frontend → qa | ✅ | metin TASLAK başlıklı; e2e | P1-8'in ilk parçası |
| P1-7 | Hukuk bilgi bankası + icra dosyası + adres etiketi — SPEC | hukuk | ✅ | docs/spec/hukuk-bilgi-bankasi.md → Burak onayı | kod onaydan sonra |
| V3-F1 | Spec: banka talimatı (P1-6), ileri tarihli borç listesi, AI ay sonu paketi | arge | ✅ | docs/spec altında 3 spec → Burak onayı | kod onaydan sonra |
| V3-D1 | QA P0-2/6 bulguları: tarih alanları tr-TR (YÜKSEK), 390px giderler tablosu taşıyor (ORTA), e2e ekran görüntülerini commit'li dosyaların üstüne yazmasın (ORTA) | frontend | ✅ | e2e + ekran | docs/qa/qa-v3-p0-2-6.md |
| V3-D2 | Seed'de makbuz yok → Tahsilat "Son makbuzlar" boş; ödemelerden makbuz üret | backend | 🔄 | kontrol.ts temiz, kilit rakamlar aynı | Backend bitti (2026-12-04): seed 259 makbuz (no tarih sırasıyla, tutar/tarih/cari/kasa ödemeyle aynı; yevmiye/bakiye değişmez); kontrol.ts K-G. Test: `pnpm exec tsx scripts/test-db.ts <geçici.db>` + `DATABASE_URL=file:<geçici.db> pnpm exec tsx prisma/kontrol.ts`; demo:sifirla makbuzları da kurar. |
| V3-H3 | ONAY-18 sonrası belge güncellemesi (HS-41, HS-32a yeni varsayılana; bayat notlar) + kodda "ONAY-18 bekliyor" yorumlarını kaldır | hukuk → backend | ✅ | belge = kod varsayılanı | |
| P1-7a | Bilgi bankası içerik maddeleri (TASLAK) | hukuk | ✅ | docs/hukuk/bilgi-bankasi/*.md | ONAY-19 |
| P1-7b | Bilgi bankası + icra dosyası + adres etiketi kodu | backend → frontend → qa | 🔄 backend ✅ | spec kabul kriterleri | ONAY-19; backend: lib/veri/{bilgi-bankasi,icra,adres-etiketi}(-actions).ts; bilgi bankası docs/hukuk/bilgi-bankasi/*.md dosyadan (tablo yok); test: `pnpm -r test` (scripts/p17b-duman.ts); frontend/QA sırada |
| F-1 | İleri tarihli borç listesi | backend → frontend → qa | ✅ | docs/spec/ileri-tarihli-borc.md kabul kriterleri | ONAY-20 |
| F-2 | Ödeme talimatı | backend → frontend → qa | ✅ | docs/spec/banka-talimati.md | ONAY-20 |
<!-- F-2 backend BİTTİ: lib/veri/talimat.ts + talimat-actions.ts (yalnız YONETICI), BankaTalimati/BankaTalimatSatiri (migration banka_talimati), seed T-1 (TASLAK, 3 satır: Ekim elektrik + asansör + Aralık personel maaşı, tür KARISIK; yeni ONAYLI personel gideri FTR-2026-12-PER 26.500,00). Ödendi = giderOdeTx (320/335 B / 102 A, "TALIMAT-n"). Test: apps/web içinde `pnpm exec tsx --tsconfig tsconfig.json ../../scripts/f2-duman.ts`. Frontend/menü sırada. Ayrıca daire listesi icrada rozeti artık HukukDosyasi + IcraDosyasi(ACIK) birleşimi. -->
| F-3 | AI ay sonu paketi | backend → frontend → qa | ✅ | docs/spec/ai-ay-sonu-paketi.md | ONAY-20 |
<!-- F-3 backend BİTTİ: lib/veri/ay-sonu.ts (kapanisKontrolu, ayPaketiVerisi), ay-sonu-aciklama.ts (ayPaketiAciklama, yer tutucu şablon), ay-sonu-yer-tutucu.ts (doğrulayıcı), ay-sonu-belge.ts (ayPaketiBelge, HTML), API /api/ay-sonu/[donem]?onay=1 (GET) ve POST {onay, sablon}. Şema değişikliği YOK. Test: apps/web içinde `pnpm exec tsx --tsconfig tsconfig.json ../../scripts/f3-duman.ts` (web test zincirinde). Word ikinci aşama; 590 kapanışı sonraki sürüm. -->
| V3-D3 | e2e v203 (tahsilat → /makbuz yönlendirmesi) ve v208 (B-7 beklenen 4.589,78, gelen 3.589,78) düşüyor — büyük olasılıkla V3-D2/P0-5 seed değişikliği (makbuz no / bildirim) | backend | ✅ | iki test tam koşuda geçer | V3-H2 koşusunda görüldü |
| V3-H2b | KVKK backend: "Okudum" kaydı, rıza kaydı tablosu, KvkkBasvuru (yerleşim notu) | backend → frontend | ✅ ba6d33f (QA bekliyor) | | açık: Okudum modal kapısı (P1-1 A1), başvuru hız sınırı, "Sakinlere yayınla" sürüm artırma, R-2/R-3 arayüzü |
- F-1 notu: daire borç kartı (sakinOzeti/daireleriGetir.borcKurus) vadesi gelmemiş AKTİF tahakkuku da sayıyor; demo verisinde böyle kayıt yok, etkisi yok. Pilot öncesi "vadesi gelmiş borç" ayrımı (backend + e2e v201 güncellemesi)
- HS-38 belgesi: "açık ay 4" ile anapara 0 çelişiyor; motor tanımı (başlamış ay = kalan anapara > 0) esas — hukuk belgeyi netleştirsin
- P1-7b notu: "icrada" rozeti eski HukukDosyasi'ndan geliyor, yeni IcraDosyasi (B-3, B-14, A-8) rozete bağlı değil → P1-7 frontend ile tek kaynağa bağlanmalı (backend küçük iş)
| V3-D4 | ÜRETİM HATASI: `next start` ile işlem sonrası router.refresh() ekranı yenilemiyor (v210 icra ön bilgi sonrası B-7 belge sayısı 1'de kalıyor; dev'de doğru). Şüpheli: lib/db.ts sürümlü önbellek / useTransition içinde refresh. Render demosunu etkiler | backend (+frontend) → qa | ✅ | üretim derlemesinde tüm yazma akışları ekrana yansır; e2e üretim derlemesiyle koşabilir | YÜKSEK | **Not (backend):** Kök neden: Next 15.5 üretim derlemesinde router güncellemesi (action yanıtı/refresh/ön yüklenmiş gezinme) React'te zamanlanmadan bekliyor, ilgisiz bir sonraki güncellemeye kadar ekran bayat (sunucu yanıtı doğru). Düzeltme: lib/db.ts her yazmada revalidatePath; istemci refresh -> sonraYenile (gecikme + YenileTetik acil güncelleme); next/link varsayılan prefetch kapalı. Test: `pnpm test:e2e:izole --uretim` (yeni bayrak; varsayılan next dev).
| V3-QA | Toplu QA: P0-5, F-1, F-2, P1-7, F-3, KVKK ekranları + kilit rakamlar | qa | ✅ | rapor docs/qa/qa-v3-toplu.md | |
| V3-D5 | Toplu QA bulguları (docs/qa/qa-v3-toplu.md): 390px taşma (ileri-tarihli, talimat, bildirimler), ?daire filtresi, KVKK yer tutucuları, hydration, sakin "Yaklaşan ödemeler" boş durumu, talimat toplam hücresi, TL/₺ birliği, f3 flaky | frontend → qa | ✅ | vay-be ≥4/5, 390px'te taşma yok | vay-be 3/5 |
| V3-D6 | Dev modunda kalıcı e2e hataları (anasayfa menü gezinme, g32 asistan mobil, v3-h2 ×2, ux-menu 375px) — üretimde 104/104 geçiyor; talimat-detay 390px IBAN sütunu kesik; .gitignore'a .next-*, prisma/*-sablon.db, geçici db'ler | frontend → qa | ✅ | dev ve üretim e2e ikisi de yeşil | docs/qa/qa-v3-son.md |

### KALDIĞIMIZ YER (2026-12-04 akşam)
- e2e: dev 33/33, üretim (--uretim) 33/33 yeşil. Push YOK (Burak onayı bekliyor). İŞ-11 Render yeniden yayın Burak'ta.
- Yarın: V3-H2b (KVKK kayıtları backend), demo verisine kesin ileri tarihli borç (kilit rakam etkisi önce Müdür'e), P1-1 sakin portalı v2, P0-4 tanıtım sitesi (ad/marka ONAY gerekir), menü oturumuna rozet+sayfa girişleri listesi.

### P1-1 Sakin portalı v2a (ONAY-21 ✅, 2026-12-04)
| No | Görev | Sahip | Durum |
|---|---|---|---|
| P1-1-B | Tablolar SakinDavet, SiteBelgesi, Duyuru (seed) + servis/action: davet listesi (yönetici onayı, maskeli tel), ekstre verisi + PDF, belge paylaşım bayrağı | backend | ✅ (QA bekliyor) | Migration `sakin_portali_v2a`; servisler `lib/veri/sakin-*.ts`; ekstre/belge indirme route'ları `/sakin/[daire]/ekstre/pdf`, `/sakin/[daire]/belgeler/[belgeId]/indir`; test: `pnpm --filter @sitezeka/web test` (p11b-duman.ts). "PDF" = yazdırılabilir HTML (ay-sonu yöntemi; yeni paket yok). |
| P1-1-F | Ekranlar A1 (giriş + Okudum kapısı), A2, A3, A4, A5, A6 + PWA manifest/ikon | frontend | ✅ c9abe77, 4786cf7 |
| P1-1-QA | e2e + 390px ekran + vay-be puanı | qa | ✅ e2e 35/35 (qa-v3-h2b + cila) |
Not: Kilit mizan toplamı = **2.471.064,85 ₺** (kontrol.ts; önceki şablonlar da aynı). Müdür'ün brifindeki 2.444.564,85 yanlış hatırlamaydı.

### 2026-12-05
- ✅ Menü dalı (uo04nf: akordeon kenar menü + 7 renk teması) birleştirildi c8e0dbd (Burak onayı); 10 yeni sayfa menüde ce9db47; e2e 35/35. Önizleme: localhost:3400.
- ⏳ Push (Burak onayı bekliyor) · bildirim rozeti başlık kapalıyken görünmüyor (küçük, menü işi)
- 🔄 P1-2 iş takibi/arıza-talep spec (arge) · 🔄 kesin ileri tarihli borç seed etki analizi (backend, kod yok)

### KUYRUK (2026-12-05, onaylar tamam; bitince PUSH — Burak onayı)
1. ✅ KY-B kullanıcı/yetki backend (backend; kod+test bitti, commit Müdür): rol→izin paketi `lib/yetki-paket.ts` + sunucu kontrolü `lib/yetki.ts` (`izinGerekli`), tüm yazma action'ları izne bağlı, `lib/veri/duzeltme*.ts` (ters+yeni fiş), `kullanici-*.ts`, seed `prisma/seed-yetki.ts`. Test: `cd apps/web && pnpm test` (son halka `scripts/ky-duman.ts`) → ardından KY-B2: ONAY-27'ye göre onaylı yıl engelini kaldır, değişiklik izi + "şu tarihte şu kişi değiştirdi" + onaylı dönem uyarısı; gizlilik taahhüdü ilk giriş onayı; saklama S-15…S-17
2. ⏳ KY-F ekranlar /ayarlar/kullanicilar, /duzeltme-talepleri, "Düzeltme talep et" düğmeleri, menü maddesi + duzeltmeBekleyen rozeti (frontend)
3. ✅(motor+fiş+onarım; seed C blok 3-A hariç) YK-B hesap motoru: Borç (vadesi gelmiş) / Yaklaşan ayrımı, fiş vade tarihinde, HS-51…58 (ONAY-24/25) + seed C blok çatı ek bütçesi 3×30.000 (ONAY-24 3-A); kilitler korunur, "Kesin toplam" 90.000 ₺ — RP-5: ayrıntı, onarım kullanımı ve test: docs/denetim/RP-4-rapor-teshis.md 'RP-5 sonuç'. Test: `pnpm test` (rp5-duman, yk-b.test.ts).
4. ⏳ IT-B/F iş takibi v1 (ONAY-23 A) — hukuk metinleri 🔄 docs/hukuk/is-takibi-metinleri.md
5. ⏳ QA tam tur → push

### 🚨 ÖNCELİK: PİM 6 PİLOT (Pazartesi 2026-12-07 gerçek kurulum)
- ✅ PIL-A asgari pilot (backend; kod+test bitti, commit Müdür): gerçek tarih (`lib/bugun.ts`, DEMO_MODE=false → İstanbul bugünü, `BUGUN` canlı bağlama + 30 sn yenileme), `pnpm pilot:kur` (boş DB: migrate + site/blok/daire/kalem/hesap planı/kasa + ilk YÖNETİCİ), `pnpm pilot:kod <tel>` (SMS yok; tek kullanımlık HMAC'li kod, WhatsApp ile iletilir; giriş ekranı metni uyarlandı), demo artıkları (kvkk site adı gerçek siteden, takvim takip başı site kuruluş ayı, demo şeritleri gizli, demo sıfırla/örnek ekstre/hızlı demo action'ları + seed.ts DEMO_MODE=false'ta kapalı), ERISIM_SIFRE/OTURUM_GIZLI/DATABASE_URL yoksa sunucu başlamaz (`instrumentation.ts`), db yolu DATABASE_URL (`file:/data/sitezeka.db`), `pnpm pilot:yedek` / `pilot:geri-yukle` (VACUUM INTO + gzip + AES-256-GCM, 30 gün, uzak kopya kancası `YEDEK_UZAK_KOMUT`), `Dockerfile.pilot` + `docker-compose.pilot.yml` + Caddy, kasa/banka AÇILIŞ bakiyesi action'ı (`kasaAcilisBakiyesi`; EKRAN YOK → frontend). Kurulum: `docs/pilot/kurulum-adimlari.md`. Test: `pnpm test` (son halka `scripts/pilot-duman.ts`: boş DB, giriş, demo kapalı, elle daire/malik, açılış bakiyesi, avans→otomatik mahsup, arsa payı dağılımı, yedek→geri yükleme) ya da `pnpm pilot:duman`.
- PIL-B prova (qa): boş sistem → elle daire/malik girişi → aidat tahakkuku → 2 aylık avans tahsilatı → mahsup doğru mu (ONAY-25 S-7)
- PIL-C barındırma kıyası (arge 🔄) → Burak seçer, hesabı açar
- Diğer kuyruk (KY-F, YK-B, IT) pilottan SONRA
- ✅ KY-B 2aa8f5f · ✅ KY-F 6c0283b (ky.spec 5/5)
- ⏳ KY-B2 (backend, pilottan sonra): ONAY-27 onaylı yıl engelini kaldır + onaylı dönem uyarısı (duzeltme.ts onayliYillar); gizlilik taahhüdü sunucu kaydı (gizlilik-kapisi.tsx kaydet() TODO, şimdi localStorage); kayit-iz-actions.ts'i backend modülüne taşı; kullaniciGostergesi().rol sadeleştir

### KALDIĞIMIZ YER (2026-12-06)
- ✅ Push 4715996 (43 commit; e2e 37/37, kilitler aynı). PIL-A/F, KY-B/F, P1-1 v2a, H2b, menü birleşimi GitHub'da.
- Pim 6 yazılım tarafı HAZIR (prova 27/27 düzeltme sonrası). Engel yalnız: sunucu (ONAY-35, İŞ-14), site yapısı (İŞ-13), KVKK son okuma (İŞ-15), kurulumu kim yapacak.
- Sonraki kuyruk: KY-B2 (onaylı yıl uyarısı + taahhüt kaydı), YK-B (Borç/Yaklaşan motoru, ONAY-24/25), IT iş takibi (ONAY-23), platform paneli (ONAY-36 bekliyor), PostgreSQL/Türkiye geçişi.

| PIL-S | Pilot sertleştirme: uzak yedek kopyası (scripts/pilot-uzak-kopya.sh + belge), pilot:yedek-dogrula / yedek-yas / gunluk-ozet, CSP nonce + güvenlik başlıkları, JSON hata kaydı (/data/log, 30 gün, kişisel veri maskeli) | backend | ✅ | Test: `pnpm --filter @sitezeka/web test` (pilot-duman adım 11, pilot-log-duman), `pnpm test:e2e:izole` (e2e/guvenlik-basliklari.spec.ts). Belge: docs/pilot/kurulum-adimlari.md 7a-7d |
| PIL-T | Pilot kurulum tutarlılığı: tek komut yolu `./scripts/pilot.sh baslat/kur/yedek/...` (--env-file ve exec -T sarmalı), root cron, Docker resmi apt adımları, arsa payı girilmeden ARSA_PAYI/M2 borçlandırma engeli, pilot:kur tekrar çalıştırma reddi + arsa_payi/sonra hata mesajı, Türk biçimi tutar testleri | backend | ✅ | Test: `pnpm --filter @sitezeka/web test` (pilot-duman adım 3/9/12, v211-kurulum). Belge: docs/pilot/radore-kurulum-rehberi.md + kurulum-adimlari.md |

- [~] **KUR-FIX (backend, küçük)** — KOD KISMI ✅ (B1/B2 ile): `aidatYontem` artık `kurulum-tipler.ts` doğrulamasında (yalnız sabit|arsa_payi); `siteKurCekirdek` kendisi de doğrular (geçersizse hiçbir kayıt yazmaz); `pilot-kur` terminalde yeniden sorar, parametre/terminalsiz geçersizse hata. Test: b1b2-duman 4-6. KALAN: pilot DB tek seferlik onarım (Müdür onayı bekler). Orijinal not: pilot-kur.ts etkileşimli girdide `aidat-yontem` doğrulanmıyor (Pim 6 kurulumunda "sabir" yazıldı → AidatGrubu "Arsa payına göre…" adıyla 1.000 TL açıldı, dairelere bağlanmadı; zararsız, Borçlandır→SABIT kullanılıyor). Yapılacak: girdiyi doğrula/yeniden sor; pilot DB için grup adını "Sabit aidat" yapan + daireleri bağlayan tek seferlik onarım (Müdür onayıyla).

## TİCARİ SÜRÜM KUYRUĞU (2026-12-07, spec docs/spec/ticari-surum.md, ONAY-40..46 ✅)
- [~] Görünüm temizliği (frontend) — çalışıyor
- [~] B1+B2 veri modeli + kimlik (backend) — çalışıyor
- [ ] WEB-1 Tanıtım sitesi metni (pazarlama): docs/pazarlama/tanitim-sitesi.md güncelle → Doku Yönetim, plan kartları (Profesyonel 18/15 ₺; panelden değişir), 30 gün ücretsiz, rakip adı YOK (ONAY-31), "1 saat" iddiası yumuşak (ONAY-32)
- [ ] WEB-2 Tanıtım sitesi (frontend): dokuyonetim.com kökünde herkese açık, yaratıcı karşılama; fiyat bölümü PlanFiyat'tan; "30 gün ücretsiz başla" → app.dokuyonetim.com/kayit?plan=…; www → kök yönlendirme; Caddyfile.pilot'a kök+www bloğu (ALAN_ADI_KOK env)
- [x] B3 abonelik motoru + yazma kilidi ✅ · [x] B5 kayıt→kurulum bağlama ✅ (aşağıdaki not) · [ ] B4 fiyat+havale ödeme · F1 kayıt/giriş ekranları · F2 üst bar/bant/salt-okunur · [x] B6 platform girişi+TOTP ✅ · [x] F3 platform ekranları ✅ (aşağıdaki not) · Q1

### Ticari sürüm B1+B2 (backend) — kod+test bitti, commit Müdür
- B1 veri modeli: migration `20261206215635_ticari_kimlik_abonelik` (mevcut veri korunur; mevcut her siteye idempotent `Abonelik(PILOT)` + `Site.pilot=1` + Plan PILOT). Yeni tablolar: Plan, PlanFiyat, Abonelik, OdemeKaydi, FaturaBilgisi, PlatformYonetici, PlatformIzi, KayitDenemesi. Kullanici: `telefon` artık opsiyonel; +girisEposta(unique), epostaDogrulandi, sifreOzeti/sifreTuzu (scrypt), iletisimTelefon (doğrulanmamış), sonGiris, kvkk/koşul onay tarihleri. Site: +durum, pilot, il, ilce, unvan, vkn, vergiDairesi, adres, logoYol, siteIban(+Sahibi; ONAY-42: yazma yok). siteId'siz tablolar (Plan, PlanFiyat, PlatformYonetici, PlatformIzi, KayitDenemesi) şemada yorumla istisna ilan edildi.
- B2 kimlik: `POST /api/kayit`, `POST /api/giris` (lib/kimlik.ts, kayit-siniri.ts, sifre.ts, dogrulama.ts); kapı kuralı lib/yol-kapi.ts (`ACIK_KAYIT`). Test: `pnpm test` (scripts/b1b2-duman.ts) + `prisma/kontrol.ts` K-H.
- Pilot güncelleme: `./scripts/pilot.sh guncelle` (önce `pilot.sh yedek`). Konteyner açılışı `prisma migrate deploy` ile migration'ı uygular; Pim 6 sitesi otomatik PILOT aboneliği alır. `ACIK_KAYIT` pilot.env'de BOŞ kalmalı (kapı eskisi gibi).

- [x] **TEST-FLAKY** ✅ (jetonsuz metinde kelime sınırlı kontrol):  p11b-duman "SMS'te tutar/borç yok" rastgele jetonda ara sıra düşüyor — jeton alfabesini sınırla ya da kontrolü kelime sınırlı yap (backend, küçük).
- [ ] **GK-OY**: Pilotta genel kurul oy girişi ekranı yok (demo kısayolları gizlendi) — Pim 6 ilk genel kurulundan önce.
- [x] **B5-not** ✅ (B3+B5 notu):  siteKur aynı site adını global reddediyor; çok müşteride kaldır. Sitesiz oturumda (yonetici) layout aktifBaglam hatası → /kurulum karşılamalı. Oturum süresi spec 12 saat (şu an 7 gün) karar.
- [ ] **WEB-3 (frontend, küçük)**: tanıtım altbilgi/SSS: info@ ve support@dokuyonetim.com; unvan/fatura satırı kaldır; SSS'ye yıllık plan iade kuralı (kullanılan aylar aylık fiyattan, kalan iade); ürün görselindeki "DEMO · sahte veri" → "Örnek veri"; /yasal yer tutucularında "TASLAK" yerine "Hazırlanıyor".

### Ticari sürüm B3 (abonelik motoru + yazma kilidi) ve B5 (kayıt→kurulum) — kod+test bitti, commit Müdür
- B3 saf motor `apps/web/src/lib/abonelik.ts` (`abonelikDegerlendir`, `denemeUzat`, `aktivasyonDonemi`, `ayEkle`): kalan gün İstanbul takvim günü, bitiş günü dahil (30. gün açık, 31. gün SURESI_DOLDU); 7/3/1 uyarı; AKTIF dönemi bitince 7 gün ek süre. DB katmanı `lib/abonelik-kilit.ts` (okuma/yazmada DENEME/AKTIF→SURESI_DOLDU kalıcı + DenetimIzi, cron yok). Arayüz verisi: `lib/veri/abonelik.ts → aktifAbonelikOzeti()`.
- Kilit tek merkez: `oturum.ts yazmaKilidiKontrol` ← `izinGerekli` ("okuma.*" dışı tüm izinler; sarY/izinMesaji dahil), `yazmaYetkisi`, `sakinErisimi(yazma)`. Okuma/Excel/rapor/dışa aktarım uçları kilitlenmez. Aboneliği olmayan eski site kilitlenmez; PILOT/AKTIF/DENEME(içinde) tam yetkili.
- B5: sitesiz oturum `(yonetici)/layout` kabuksuz sihirbaz; `siteKur` aynı ad yalnız kendi siteleri içinde reddeder; kullanıcının zaten sitesi varsa ek site = SURESI_DOLDU + `notPlatform=EK_SITE_ODEME_BEKLIYOR` (ONAY-44, şema değişmedi); e-posta oturumu 12 saat KAYAN (jeton `m:"E"`, middleware yeniler), telefon+kod 7 gün aynen.
- Test: `cd apps/web && pnpm test` (scripts/b3-duman.ts) · e2e: `ACIK_KAYIT=true pnpm test:e2e:izole b3-b5`.
- [ ] **QA-TEMİZ**: B3/B5 bitince TEK BAŞINA (paralel e2e yok) tam e2e. 0927a7f QA: 35/38, ux-menu zaman aşımı + prova adım 08 `ozet-serit` assert (olası regresyon) — yük altında koşuldu, ayırt edilemedi. Kural: aynı anda tek e2e koşusu.
- [ ] **E2E-BAYRAK**: web2-tanitim normal turda ACIK_KAYIT yokken skip etmeli (b3-b5 gibi). ux-menu mobil navigasyon yarışı/zaman aşımı kararsız — sağlamlaştır.

### Ticari sürüm B4 (ödeme ekranı) + F2 (deneme bandı) + YASAL (yasal sayfalar) — kod+test bitti, commit Müdür
- [x] **B4** `/abonelik` (yönetici; yazma kilidinde de açık): durum kartı, aylık/yıllık plan (daire sayısına göre `fiyatHesapla`, KDV ayrı satır `kdvHesapla`), havale/EFT kutusu (alıcı + IBAN + açıklama kodu `DY-<site son 6>`; env boşsa "Ödeme bilgisi için support@dokuyonetim.com"), "Ödemeyi yaptım" formu. Action `lib/veri/abonelik-odeme-actions.ts → odemeBildir`: tutar SUNUCUDA hesaplanır (istemci tutarı yok sayılır), `OdemeKaydi` BEKLIYOR + `DenetimIzi`; açık BEKLIYOR varken ikinci bildirim reddedilir; kilit muaf, yalnız YONETICI; pilot hesap reddedilir. Bildirimde `Abonelik.donem` ve `daireSayisiFiyatlanan` seçilen plana yazılır (platform onayı aktivasyonda `abonelik.donem`'i kullanabilir). Onay/ret platform panelinde; ekran "Bildiriminiz alındı, kontrol ediliyor" ve ret nedenini gösterir.
- [x] **F2** `components/abonelik/abonelik-bandi.tsx`, `(yonetici)/layout.tsx` içinde kabuğun ÜSTÜNE (uygulama-kabugu.tsx'e dokunulmadı): kalan ≤7/3/1 gün uyarısı, salt-okunurda "Salt okunur mod — Ödeme yap". Kilit hatası: `oturum.ts yazmaKilidiKontrol` mesajı "Aboneliğiniz salt okunur; ödeme için /abonelik sayfasına gidin. …".
- [x] **YASAL** `/yasal/{kullanim-kosullari,kvkk,cerez,mesafeli-satis}`: metinler `apps/web/content/yasal/*.md` (docs/hukuk/ticari taslaklarından; başlık, iç not, "[kontrol edilmeli/Burak karar]" ve mesafeli satış A/E iç bölümleri ayıklandı; çerez tablosu gerçek çerezlerle). `YASAL_YAYIN=true` + `YASAL_SORUMLU/ADRES/VKN/MERSIS/YURURLUK` doluysa yayınlanır, aksi halde "hazırlanıyor". Yer tutucu kalırsa da yayınlamaz. Markdown: `lib/markdown-html.ts` (kaçışlı, paket yok). Kayıt formu onayı mesafeli satış bağlantısını da içerir; sitemap/altbilgi güncellendi.
- Test: `cd apps/web && pnpm test` (scripts/b4-duman.ts: markdown kaçışı, yasal kapı, action) · `packages/hesap` kdvHesapla testleri · e2e: `pnpm test:e2e:izole b4-abonelik`. Ekranlar: `docs/qa/abonelik/`.
- Nasıl denenir: pilot.env'e ODEME_ALICI/ODEME_IBAN koyun → /abonelik; deneme sitesinde bitişi 3 gün sonraya çekin → üst bant; "Ödemeyi yaptım" ikinci kez gönderilemez.
- [ ] **B4-MENÜ**: /abonelik için menü bağlantısı yok (menü bileşenine dokunulmadı); bant yalnız ≤7 gün/kilitte görünür. Ayarlar grubuna "Abonelik" maddesi eklenmeli (menu.ts, frontend).
- [ ] **YASAL-ONAY**: avukat onayı + Burak okuması sonrası env doldurulup YASAL_YAYIN=true yapılacak; metinlerdeki kararlar (kısmi ay, yenileme, ek site denemesi) yayından önce netleşmeli.
- [x] **B6+F3 platform paneli** (`/platform`): giriş `/platform/giris` (e-posta + şifre + TOTP; RFC 6238, node:crypto, ±1 pencere; QR yok), ayrı çerez `sz_platform` (imzalı, httpOnly, sameSite=strict, 8 saat mutlak; site oturumundan bağımsız; `OTURUM_GIZLI` zorunlu, demo sabiti kullanılmaz), hız sınırı/kilit `KayitDenemesi` ("platform:" önekli anahtar). Oturumsuz `/platform/*` ve `/api/platform/*` (giriş hariç) **404** (middleware + layout). Ekranlar: Özet, Siteler (süzgeç/sıralama; mobilde kart), Site detayı (aktive et aylık/yıllık, deneme uzat, askıya al/yeniden aç; hepsinde neden zorunlu), Ödeme bildirimleri (onayla → AKTIF + fiyat kilidi; reddet → neden). Her eylem tek transaction: durum + `PlatformIzi` (+ siteye "Platform yönetimi" DenetimIzi). Tutar önerisi `fiyatHesapla` (KDV hariç; uyuşmazlıkta uyarı). Veri minimizasyonu: `lib/platform/` yalnız site üst bilgisi + abonelik + ödeme kaydı; daire/kişi/finans yalnız count/max. Kod: `apps/web/src/lib/platform/*`, `app/platform/*`, `app/api/platform/*`, `components/platform/*`, `scripts/platform-yonetici.ts`. **Şema değişikliği yok.**
- [x] **B7 platform özel yetkileri** (yalnız platform oturumu; her eylem: neden zorunlu · tek transaction · `PlatformIzi` (yeni `onceki/sonraki` JSON) + siteye "Platform yönetimi" DenetimIzi): (1) site adı değiştir; (2) `Abonelik.faturaDaireSayisi` geçersiz kılma (boş = gerçek sayı; `Daire` kayıtlarına dokunulmaz; panelde gerçek/faturalanan yan yana); (3) `/platform/fiyatlar`: `PlanFiyat`'a yeni satır (geçerlilik tarihli; eski satır silinmez/değişmez; abonelik/`fiyatKilidiJson` etkilenmez); (4) siteye özel indirim `SiteIndirim` (yüzde baz puan ya da sabit kuruş; opsiyonel bitiş; tek aktif = `aktifSiteId` UNIQUE; kaldırma = pasifleştirme); (5) ortak `lib/abonelik-fiyat.ts` `siteAbonelikFiyati(siteId, AYLIK|YILLIK)` = `fiyatHesapla(faturalanan daire)` (taban dahil) → `indirimUygula` (`packages/hesap/src/indirim.ts`; net >= 0). Platform tutar önerisi/ödeme uyuşma kontrolü artık bunu kullanır. **Şema değişikliği:** migration `20261207120000_b7_ozel_yetkiler` (Abonelik.faturaDaireSayisi, PlatformIzi.onceki/sonraki, SiteIndirim). UI: site detayında ve `/platform/fiyatlar`'da "Özel yetkiler" bölümü, onay penceresi. Test: `pnpm --filter @sitezeka/hesap test` (indirim.test.ts), `apps/web`: `pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b7-duman.ts` (web `pnpm test` içinde), e2e: `OTURUM_GIZLI=e2e-platform-gizli-0123456789 pnpm test:e2e:izole f3-platform`. **Frontend bağlanma noktası (/abonelik):** `lib/veri/abonelik-odeme.ts` `planTutarlari()` içindeki `db.daire.count` + `tanitimFiyatlari` + `fiyatHesapla` yerine `siteAbonelikFiyati(siteId, donem)` (netKurus KDV hariç; `listeKurus`, `indirimKurus`, `indirim`, `faturaDaire` alanları ekranda gösterilebilir); `abonelik-odeme-actions.ts` bildirimde `daireSayisiFiyatlanan` = `faturaDaire`.
  - İlk yönetici (sunucuda): `./scripts/pilot.sh platform-yonetici --eposta <e-posta> --ad "<ad soyad>"` (yerelde `pnpm platform:yonetici ...`); şifre gizli sorulur, TOTP sırrı bir kez ekrana basılır (kimlik doğrulama uygulamasına "elle anahtar gir"). İkinci yönetici `--ek` ister. `OTURUM_GIZLI` değişirse TOTP sırları çözülemez: CLI ile yeniden oluşturmak gerekir.
  - Test: `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b6-duman.ts` (apps/web `pnpm test` içinde) · e2e: `OTURUM_GIZLI=e2e-platform-gizli-0123456789 pnpm test:e2e:izole f3-platform`.
  - Açık/sonraki: Fiyatlar düzenleme ve Kayıt günlüğü ekranları (spec bölüm 8 madde 5-6) yapılmadı; son-30-gün kayıt grafiği yok; TOTP yeniden kullanım (replay) engeli yok (30 sn pencere + hız sınırı var); menüde /platform bağlantısı bilerek yok.

## YP-AI — Yönetim planı yükleme + temel bilgi çıkarma + öneri (Burak isteği 2026-12-07) — KUYRUK
- 1) hukuk: yönetim planından çıkarılacak alanlar (aidat dağıtım esası, gecikme tazminatı, genel kurul dönemi, yönetici/denetçi, işletme projesi, ortak alan kuralları vb.) + KMK'ya aykırılık/eksiklik kontrol listesi + öneri metinleri (taslak).
- 2) arge: spec docs/spec/yonetim-plani.md (yükleme, çıkarım, site ayarlarına öneri olarak aktarma — otomatik değil, onaylı; "geliştirme aşamasında" etiketi). ONAY-50 bekleniyor.
- 3) backend+frontend: uygulama. Kurulum sihirbazından sonra "Yönetim planınızı yükleyin" adımı.
- **B1/B2/B3 (Aşama 1, AI'sız) — backend TAMAM, commit bekliyor (2026-12-07):** `packages/yonetim-plani` (kontrolListesi, YP-R01…R27, Esikler config; YPT-1…7 + eşik testleri, `pnpm --filter @sitezeka/yonetim-plani test`), Prisma `YonetimPlani`/`YonetimPlaniOneri` + migration `20261207170000_yonetim_plani` (kontrol.ts K-I, demo seed'de 1 sahte plan), `lib/veri/yonetim-plani.ts` + `yonetim-plani-actions.ts` (planDurumu, planSurumu, planYukle, alanlariKaydet, kontrolEt, oneriUygula, oneriYoksay). Test: `pnpm test` (apps/web zincirinde `scripts/yp-duman.ts`: yükle→kaydet→öneri→uygula/yoksay, DenetimIzi, yazma kilidi, yetki, siteId çapraz erişim). B4 (AI) ve frontend F1/F2 bekliyor.

## BT-1 — Bağımsız bölüm türü / birim adı (Pim 6 işyeri) — backend TAMAM, commit bekliyor (2026-12-07)
- Spec: `docs/spec/bolum-turu.md`. Şema: `Daire.tur` (enum BolumTuru), `Site.birimAdi` (migration `20261207180000_bolum_turu`, yalnız ADD COLUMN). **Frontend'i etkiler:** `DaireOzet.tur`, `SiteDetayi.site.birimAdi/bolumTurleri`, `lib/birim.ts` (`birimEtiketi`).
- Kurulum: `pilot:kur --tip is_merkezi` (ya da `--bolum-turu isyeri`). Aktarım: Excel "Tür" sütunu; CLI `./scripts/pilot.sh aktar --site <id|ad> --tur daireler|kisiler --dosya <yol> [--uygula]` (varsayılan kuru çalışma, kişisel veri basılmaz). Platform: birim adı değiştir + toplu bölüm türü (neden zorunlu, iz).
- Test: `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/bolum-turu-duman.ts` (apps/web `pnpm test` içinde) · `packages/aktarim` vitest (BT-1 blokları) · e2e `pnpm test:e2e:izole --uretim bt1 anasayfa`.
- Aşama 2: etiket henüz diğer ekranlarda "daire" diyor (spec'te liste).

## Pim 6 canlı kurulum (2026-12-07, Müdür — ONAY-52 A)
- ✅ Canlı güncelleme 8146282 (yedek alındı, migration bolum_turu uygulandı).
- ✅ Site "Prestij İş Merkezi (Pim 6)" --ek-site --tip is_merkezi: 31 İŞYERİ, yönetici = eski pim6 yöneticisi.
- ✅ CLI aktarım: 31 bölüm (m² 38.040 = arsa payı toplamı), 51 kişi, kişisiz bölüm 0; geçici dosyalar silindi.
- ⏳ Burak: eski "pim6" (125 daire, işlem yok) platformdan askıya al; Ömür Palavar + YK kullanıcıları; yönetim planı alanları.
- 🐞 HATA-KUR1: konteyner içinde `pilot.sh kur` migrate deploy adımı başarısız (geçici çözüm --migration-atla). Backend'e.
- 🐞 BT-1 aşama 2 ekran etiketleri + /daireler blok filtresi dinamik.

## SG-1 — Şifreyle giriş (backend TAMAM, commit bekliyor, 2026-12-08)
- Giriş kimliği e-posta ("@" varsa) ya da telefon + şifre (`lib/kimlik.ts kimlikGiris`, `/api/giris` gövde `kimlik|eposta`); aynı hız sınırı/kilit, aynı genel hata. Kullanıcılar ekranı: giriş e-postası + geçici şifre (ekle ve düzenle) -> `Kullanici.sifreDegistirmeli` (yeni migration `20261208090000_sifre_degistirmeli`). `/hesap/sifre` (menü: Ana Sayfa > Şifremi değiştir); bayrak true iken `(yonetici)/layout.tsx` buraya yönlendirir. CLI: `./scripts/pilot.sh sifre --telefon <tel> | --eposta <e> [--gecici]` (şifre terminalde gizli sorulur).
- Test: `apps/web pnpm test` (scripts/sifre-giris-duman.ts) · e2e `pnpm test:e2e:izole giris-sifre ky ux-menu --uretim`.

## P6-B — 2. yönetici, m² başına aidat, işletme avansı, genel kurul ayarları (backend TAMAM, commit bekliyor, 2026-12-08)
- Spec: `docs/spec/p6-b.md`. Migration `20261208120000_p6b_avans_nisap` (SiteAyar: avansTazminat, genelKurulPeriyot, nisapModu, nisapSabitSayi, nisapOzelYuzde; enum: KalemKodu.ISLETME_AVANSI, DagitimYontemi.M2_BIRIM, Periyot.IKI_YILLIK; mevcut sitelere hesap 341).
- Hesap: `packages/hesap/src/birim-fiyat.ts` (m2BirimTutar, m2BirimDagit, m2EksikBolumler, avansTutari); `packages/genel-kurul` nisap modu + `ayar.ts`; `packages/takvim` IKI_YILLIK + genel kurul şablonu; `packages/muhasebe` 341.
- Burak onayı bekleyen hesap varsayımları: avansa gecikme tazminatı işlemez (ayar); SABIT_SAYI'da arsa payı aranmaz; avans = yuvarlanmış aylık × N.
- Test: `pnpm test` (p6b-duman.ts + vitest) · e2e `pnpm test:e2e:izole ky v201 g25 giris-sifre --uretim`. Bilinen: b7-duman ve plan-fiyat-duman gece 00:00-03:00 (TR) saatinde tarih kaymasıyla düşüyor (bu işten bağımsız).

## Sıra (2026-12-08, Burak: "hepsi bitince tek yükleme")
- ✅ SY-1 sayaç tanımlama (backend; kod+test bitti, QA/commit Müdür'de): /sayac?sekme=sayaclar (toplu, ortak, tek tek, düzenle, pasifleştir, Excel şablon+içe aktar), SiteAyar.sayacKullan + menü gizleme. Test: `pnpm --filter web test` (scripts/sy1-duman.ts), `pnpm test:e2e:izole sy1.spec --uretim`. Spec: sayac-yakit.md §11 · 🔄 SK-1 sakin portalı noktalı kod + "Sakin gözüyle bak" (backend)
- ✅ GD-1 gider grup/alt grup ağacı + fatura türü = alt grup (backend+UI 2026-12-08; commit Müdür'de): spec `docs/spec/gider-gruplari.md`; migration `20261208170000_gd1_sema` + `20261208170100_gd1_veri` (idempotent, eski 14 grup id korunarak eşlenir). Test: `pnpm test` (packages + `scripts/gd1-duman.ts`), e2e `gd1.spec.ts` (`pnpm test:e2e:izole --uretim gd1 gider-grup v203 g27`).
- ⏳ RP-1 gelir-gider raporu: tahakkuk + tahsil edilen + kalan; gider: fatura + ödenen + borç; grup/alt grup dökümü
- Canlı yükleme: hepsi bitince tek paket (onay: Burak "hepsini bitirince")
- Açık: avans tazminat varsayılanı (öneri: işlemez), mobil 44px düğme (global button.tsx), davet-paneli SMS metni, sayaç Pim 6'da gerekli mi

## KALDIĞIMIZ YER (2026-12-08 gece)
- Canlı: 5dc6960 (yedek + 4 migration). Yerelde canlıya alınmamış: 31c32e5 (sayaç Excel kodNorm, test düzeltmeleri) — acil değil, sonraki yüklemeyle.
- Push yapılmadı (Burak onayı gerekir); çok sayıda commit yerelde.
- Burak: Ömür Palavar'ı Yönetici ekle (geçici şifre + WhatsApp kartı), eski "pim6" askıya al, yönetim planı kaydet, sayaçları ekle, İŞ-19 yasal bilgiler, İŞ-20 NetGSM, İŞ-21 Lexar yedek, ilk ödemeler gelince banka ekstresi (BK-1).
- Sıradaki: BK-1 banka aktarımı sağlamlaştırma (gerçek ekstreyle), YP Aşama 2 AI (ONAY-50, anahtar), dosyadan kurulum ürünleşmesi, kalan `replace(" Blok","")` yerleri (borclandirma/daireler/hukuk/genel-kurul görünen adlar), gece tarih görüntüsü (fatura/iletisim/ay-sonu), davet-paneli SMS metni, dosya yükleme e2e hidrasyon yarışı taraması, sırları yenile (OTURUM_GIZLI/YEDEK_PAROLA).

## KI-1 (backend) — kural ihlali ve cezai şart veri/eylem katmanı (2026-12-10) — TASLAK, commit yok
- Yapıldı: şema+migration `20261210193256_ki1_kural_ihlali` (IhlalKaydi, IhlalAdimi, CezaKarari, KalemKodu.CEZAI_SART, SiteAyar: ihlalModulu/uyariZorunlu/cezaUstSinirKurus/itirazGun); saf kurallar `packages/hesap/src/ihlal.ts` (+ bakiye.ts: CEZAI_SART mahsupta en son, tazminatsız); 7 metin `packages/genel-kurul/src/ihlal-belge.ts`; `lib/veri/ihlal.ts` + `ihlal-actions.ts`; docx yolu `/api/ihlal/belge`; izin anahtarı `ihlal`.
- Test: `pnpm --filter @sitezeka/hesap test` (tests/ki1-ihlal.test.ts: T-01..T-16), `genel-kurul` (tests/ki1-ihlal-belge.test.ts), duman `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/ki1-duman.ts` (scratch DB; T-17 karar gereği kalktı, T-18 duman 5. adım).

## KALDIĞIMIZ YER (2026-12-11 gece)
- Canlı = c2c27c0 + QA (3a94161 GitHub'da). Pim 6: 31 işyeri, 51 kişi, 2 yönetici; henüz tahakkuk/ödeme yok.
- Bitti (canlı): platform paneli (kullanıcılar, destek modu, deneme sitesi silme), KUL-F, BR-1/2/3 (yuvarlama, m², önizleme penceresi, geçen ayın aynısı, otomatik taslak), UX-1/FX-1, GK-5, KI-1/1b/2 + ONAY-63 (kural ihlali modülü), RP-2, TZ-2, HATA-KUR1.
- Sıradaki: (1) ödemeyi elle cezaya mahsup düğmesi (motor hazır, UI yok) (2) panel "bu hafta yapılacaklar" + kurulum çubuğu (3) mobil hızlı tahsilat (4) ay sonu kontrol listesi + AI dikkat özeti (5) b6-duman hex flake (6) ihlal fotoğraflarını şifrele (7) platform iz eylem adları Türkçe (8) adres etiketi "Ana Bina Blok".
- Burak: Pim 6 tapu (kat mülkiyeti/irtifakı), Kalevar demo randevusu, 1213 + Dolu site'yi platformdan sil, eski pim6 askıya al, İŞ-19 yasal bilgiler, İŞ-20 NetGSM, İŞ-21 Lexar uzak yedek (gerçek borç girilmeden önce).
- Onay bekleyen yok (58-63 onaylandı).

## DA-1 (2026-12-11) ✅ commit 08cb685
- Daireler: m², hisse, malik/kiracı sütunları; yönetici düzenler (izin `daire.duzenle`); hissedar ekle/değiştir/çıkar; kayıt silinmez, DenetimIzi. QA: docs/qa/DA-1.md.
- Açık: web2-tanitim e2e 4 test kırık (DA-1 dışı; 76f469a/220dc08/e6dc853 middleware/kayıt şüphesi) · b6-duman flake (base64 dolgu biti) · hissedar diyaloğunda Payda kutusu taşma (düşük) · Cari.kisiId malik değişiminde güncellenmiyor (Burak kararı bekliyor) · kişi seçme/arama kutusu yok.

## Backend: YC-0, HR-1b, GA-2, İZ-1 (2026-12-11) — commit bekliyor
- YC-0: `pnpm exec tsx scripts/yc-ornek.ts <klasör>` -> `demo-dosyalar/yonetimcell-yapi/<dosya>.md` (başlık aynen, ilk 5 satır maskeli, tarih/para biçimi korunur). Test: `scripts/yc-ornek-duman.ts`.
- HR-1b: maske kaldırıldı (şifre/özet/tuz/token hâlâ gizli); `rapor.hareket` yoksa yalnız kendi hareketleri (`kapsam: "TUM"|"KENDI"`); yeni izin `kayit.iptal` (tahsilat/gider ödemesi/harici gelir iptali; yönetici paketinde; VER ile verilebilir). Test: hr1-duman.
- GA-2: `Gider.aciklama` (migration `20261211100000_ga2_gider_aciklama`, DenetimIzi'nden backfill); onay kontrolü alandan okur; `odenecekler` ve fatura listesi `aciklama` döndürür. Test: gd1-duman, prisma/kontrol.ts.
- İZ-1: ekstre içe aktarma (tek özet iz), banka satırı askıya alma, yeni kişi (Kisi OLUSTUR), ihlal kapanış/yeniden açma izleri; Excel aktarımı hareket raporunda "48 daire, 62 kişi eklendi" özetiyle okunur. Atlanan: kimlik.ts kendi kaydı (DenetimIzi.siteId zorunlu).

## KUYRUK (2026-12-11, Burak istekleri)
- ✅ DA-2 Daireler + Cari hesaplar liste v2 (aynı desen iki ekranda) — commit dc72878 (git log ile doğrulandı; 353afcf/466b4cc'de DA-2 dosyası yok):
  - Üstte "İşlemler" menüsü (Seçilenleri Excel / PDF, Tümünü Excel / PDF, Seçilenlerin hesap özeti (tarih aralıklı, daire başı sayfa), adres etiketi).
  - Durum sekmeleri: Tümü · Aktif oturan · Aktif malik · Aktif kiracı · Eski malik · Eski kiracı.
  - Bakiye filtreleri: Alacaklı · Borçlu · Borcu olmayan · "X ₺'den fazla borcu olan" (tutar girilir).
  - Satırda: Hesap hareketleri (pop-up, sayfa değiştirmeden) · Tahsilat gir (pop-up, mevcut tahsilat eylemi) · Borç dökümü (pop-up; açık kalemler, vade, tazminat).
  - Cari hesap ekstresi: Excel + PDF (yazdırma sayfası), tarih aralığı.
- HR-2 Kullanıcı hareketleri ekranı (Raporlar) + iptal düğmeleri `kayit.iptal`e.
- ✅ KR-2 Kurulum v2 spec (arge; KR-QA raporu + Yönetimcell kolay kurulum tablosu) — ekranlar commit 466b4cc.
  - KR-2 backend (2026-12-11): migration 20261211120000_kr2_kurulum_taslagi (KurulumTaslagi + Daire.kat); saf tabloDogrula/kurulumDogrula (packages/aktarim/src/kurulum-tablo.ts, lib/veri/kurulum-v2-tipler.ts); eylemler taslakGetir/taslakKaydet/taslakSil/kurulumDogrula/kurulumDosyaDoldur/siteKurV2 (lib/veri/kurulum-actions.ts); #7 demo bandı kaldırıldı (veri doğruydu, bant bayattı). Test: `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/kr2-duman.ts` (pnpm test zincirinde). Frontend: ekranlar bekliyor.
- MD-1 Malik devri spec (hukuk) + makbuz IBAN/logo.
- ✅ AR-1 (genişletildi, Burak 2026-12-11; commit 353afcf): Türkçe/küçük-büyük harf duyarsız arama her liste kutusunda + TÜM daire/kişi açılır listeleri (select) aranabilir kutu (combobox: daire kodu, malik, kiracı adıyla arar; klavye ile seçim) — ör. Ayarlar>tahsilat önizleme öncesi/sonrası, tahsilat, borçlandır, iletişim, hukuk, genel kurul. Varsayılan seçim A-1 değil boş ("Daire ara…").
- ✅ RP-3b rapor rakam tutarlılığı (backend, 2026-12-11; commit 353afcf; denetim: docs/denetim/RP-3-rapor-tutarlilik.md): K1/K2/K4 gelir-gider NAKİT ana + "Doğan" sütunu (tek sonuç rakamı her esas için), tek işletme defteri kaynağı; K3 bakiyeHesapla `vadesiGelmisKurus/vadesiGelmisAnaparaKurus/yaklasanKurus` (panel, borçlu, yaşlandırma, cari aynı alanlar); K5 bilanço 590 "Birikmiş sonuç (kuruluştan)" + yıl sonucu; K6 her rapora `esas/esasEtiketi/veriZamani/donemDisiSonKayit`; ONAY-65 tazminat geliri tahsilde (380 ertelenmiş + 642; geçiş ilk yazmada bir kez); ONAY-66 602 alt hesapları (6021 kira/6022 reklam/6023 faiz; migration 20261211130000_rp3b_hesap_plani). Avans A-1 farkının kök nedeni: dev.db'deki fişsiz 48 ELEKTRIK tahakkuku (test kalıntısı); motor hatası yok. Test: `cd apps/web && pnpm exec tsx --tsconfig tsconfig.json ../../scripts/rp3-duman.ts` (pnpm test zincirinde), `pnpm --filter @sitezeka/muhasebe test`, `pnpm --filter @sitezeka/hesap test`, `pnpm exec tsx prisma/kontrol.ts` (K-J1/K-J2). Frontend: rapor ekranı/panel yeni alanlar bekliyor.
- ✅ DZ-1 Gider / tahsilat / harici gelir DÜZENLE (✏️) + SİL (🗑) simgeleri (backend, 2026-12-13; commit yok): `kayit.iptal` izinli rolde satır sağında iki simge (≥44px, ipuçlu; yetkisizde hiç çizilmez). Yeni "Tüm giderler" sekmesi (ödenmiş giderler Ödenecekler'de görünmediği için düzenlenemiyordu; SIL-1 çöp kutusu da yalnız ödemesiz Ödenecekler satırındaydı, tahsilat listesine hiç eklenmemişti).
  - Kural: açıklama/belge no/vade (gider), ödeme yöntemi/ödeyen sıfatı (tahsilat), açıklama (harici gelir) DOĞRUDAN + DenetimIzi DUZELT (önceki/sonraki). Tutar/tarih/gider grubu/tedarikçi (gider), tutar/tarih/daire (tahsilat), tutar/tarih/kasa/tür (gelir) değişirse eski kayıt İPTAL + ters fiş + yeni kayıt + fiş, TEK transaction, izde DUZELT ile bağlı (yeni.duzeltilenId = eski); neden zorunlu. Ödemeli gider: tutar ödenenin altına inemez, tedarikçi değişmez, ödemeler yeni gidere taşınır. Dağıtımlı gider: aynı daire kapsamına yeniden dağıtılır; mahsup görmüş dağıtım engellenir (açık mesaj); tarih/vade değişmez. Kilitli dönem: ters+yeni fiş açık döneme (`fisTarihleri`); onaylı yıl uyarısı + iz.
  - Dosyalar: apps/web/src/lib/veri/duzenle.ts + duzenle-actions.ts; components/duzenle/*, components/gider/{gider-eylemleri,tum-giderler}.tsx; silme.ts (giderIptalTx), kasa.ts (hariciGelirIptalTx), duzeltme.ts (fisTarihleri export).
  - Test: `pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/dz1-duman.ts` (pnpm test zincirinde) · `pnpm test:e2e:izole --uretim dz1` (ekranlar demo-ekran/dz1/).

## KALDIĞIMIZ YER (2026-12-12)
- Commit 466b4cc (yerelde, push yok): UI-1 dalga 1, KK-1 kişi kartı, KR-2 kurulum v2 ekranları, RP-3c raporlar, borç yazısı yazdırma, MN-1 duman. Toplu QA: docs/qa/TOPLU-QA-2026-12-12.md (birim 707/707; e2e dev modu 206 geçti; yeni spec'ler yeşil).
- Build kırığı çözüldü: bayat pnpm hoist symlink'leri silinmiş bir worktree'yi gösteriyordu; `pnpm install --frozen-lockfile --force` ile düzeldi (lock değişmedi). Tekrar olursa aynı temizlik.
- Sürüyor: üretim modu tam e2e (QA); karar sonrası push Burak onayıyla.
- Sırada: UI-1 dalga 2, UI-1 dalga 3, HR-2 kullanıcı hareketleri ekranı + iptal düğmeleri, malik devri kodu (İŞ-23 bekliyor), 11 Aralık listesindeki açıklar (cezaya mahsup düğmesi, panel "bu hafta", mobil hızlı tahsilat, ay sonu kontrol listesi, b6-duman flake, ihlal fotoğraf şifreleme).
- Açık karar: repo kökündeki .tmp-bundle/ (19 MB, untracked) — Burak.
- RP-7 (RP4-1, ONAY-71 3. adım, ONAY-79 = A) ✅ backend: açılış (devir) bakiyesi hesap motorunda. Devir borcu = Tahakkuk (kalem DEVIR, vade = açılış tarihi, fisId = açılış fişi), devir alacağı = Odeme (kaynak DEVIR, kasasız, makbuzsuz, fisId = açılış fişi); YENİ FİŞ KESİLMEZ. Şema değişikliği YOK (KalemKodu.DEVIR, Odeme.kaynak String, SiteAyar.devirTazminat zaten vardı; ayarDonustur artık devirTazminat'ı okur: varsayılan kapalı, açıksa açılış/vade tarihinden gün bazlı). Kurulum v2 + Excel devir aktarımı + geri alma yazar/iptal eder; mevcut siteler: `./scripts/pilot.sh devir-onarim [--uygula]` (KURU varsayılan, ÖNCE yedek). Test: `pnpm test` (packages/hesap rp7-devir.test.ts HS-59…64, scripts/rp7-duman.ts), `pnpm exec tsx prisma/kontrol.ts` (yeni K-H3).
- RP-8 (ONAY-80 A) ✅ backend: malik devir (açılış) alacağı yalnız malikin sorumlu olduğu borca otomatik mahsup edilir; kiracı carisine yazılmış (kiracının sorumlu olduğu) tahakkuğa DÜŞMEZ, malik carisinde avans olarak bekler. Motor: `Borc.sorumlu` ("KIRACI") + `Odeme.kapsam` (MALIK_BORCU / KIRACI_BORCU) + sonuçta `malikAvansiBekleyenKurus`, `malikAvansiUygulanabilirKurus`, `malikAvansiKalanlari`; kapsam yoksa eski davranış. Etiketleme `apps/web/src/lib/veri/motor-esle.ts` (DB satırı → motor girdisi; tüm bakiyeHesapla çağıranlar: daireler, tahsilat, borclandirma/defterEsitle, butunluk, asistan). Yönetici onayı: `devir-avans.ts` + `devir-avans-actions.ts` (`malikAvansiUygula` izin tahsilat.gir, `malikAvansiGeriAl` izin kayit.iptal) — daire kartı Tahsilat sekmesinde "Malik avansını kiracı borcuna uygula" (tutar + zorunlu neden). Uygulama = kaynak DEVIR ödemesi İPTAL + iki parça (kalan MALIK_BORCU, uygulanan adinaOdenen=KIRACI tarih=bugün, ikisi de açılış fişine bağlı); muhasebe 340 B (malik) / 120 A (kiracı) AVANS_MAHSUP fişi (`malikAvansiUygulamaFisi`, tazminat payı ONAY-65 gelir kuralı); geri al = ters fiş + İPTAL + devir alacağı eski tarihiyle yeniden. Daire kartı bakiye bandında "Malik avansı (kiracı borcuna uygulanmadı)" satırı (`DaireListeSatiri.malikAvansiKurus`). ŞEMA DEĞİŞİKLİĞİ YOK. Test: `pnpm test` (hesap `tests/rp8-malik-avansi.test.ts` HS-65, muhasebe `tests/rp8-malik-avansi.test.ts`, duman `scripts/rp8-duman.ts` = web test zincirinde), `pnpm exec tsx prisma/kontrol.ts`. Hukuk: docs/hukuk/test-senaryolari.md HS-65.
