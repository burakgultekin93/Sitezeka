# DEVİR NOTU — SiteZeka (Claude AI / yeni oturum için)

Tarih: 2026-11-29 · Son güncelleme: 2026-12-04 (V3 dönemi, arşivci) · Hazırlayan: Müdür (Claude Code, ana oturum) · Repo: github.com/burakgultekin93/Sitezeka
Dal: `claude/project-thread-3y2mkz` (V3 çalışma dalı; ana dal `claude/project-thread-geasxu`). Son durum (2026-12-04): **V3 yarı bitti.** Hukuk kuralları, KVKK metinleri, P0 liste/arama/bildirim işleri ve F-1/F-2/F-3 kodu yazıldı; F-1..F-3 ve P1-7 ekranları QA bekliyor. Ayrıntı: bölüm 14 ve `docs/gunluk/2026-12-04.md`.

Bu dosya, projeyi ilk kez gören bir yapay zekânın her şeyi doğru anlaması için yazıldı.
Okuma sırası: bu dosya → `CLAUDE.md` → `docs/VIZYON.md` → `docs/gunluk/2026-11-29-v2-hazir.md`.

---

## 1. Ürün ne?
SiteZeka (geçici ad): Türkiye'de site/apartman yönetimi yazılımı. Hedef: Yönetimcell ve Apsiyon'un kapsamı +
yapay zekâ + avukat gözüyle hukuk (Kat Mülkiyeti Kanunu – KMK, KVKK). Şu an **DEMO**: sahte veri, gerçek
SMS/ödeme/banka/AI çağrısı yok. Sahibi: Burak (ürün sahibi; kod yazmaz, karar verir).

## 2. Değişmez kurallar (anlaşmazlık çıkmasın)
1. **Para kuruş cinsinden tam sayı (Int)** tutulur; hesaplar `decimal.js`, yuvarlama ROUND_HALF_UP. Float yasak.
2. **Bakiyenin tek doğruluk kaynağı** `packages/hesap` → `bakiyeHesapla`. Ekranlar ve muhasebe bunu kullanır; başka yerde bakiye hesaplanmaz.
3. **Kayıt silinmez.** Düzeltme = ters fiş / İPTAL damgası / "geri al" işlemi. Her işlem denetim izine (`DenetimIzi`) yazılır.
4. **Hukuki her metin taslaktır:** başında `TASLAK — AVUKAT ONAYI BEKLİYOR`. Hiçbir hukuki çıktı "kesin" sunulmaz.
5. **Sahte veri.** Gerçek isim, TCKN, telefon, IBAN yok (belgelerde IBAN yerine `________`). AI'ya isim gitmez (maskeli).
6. **Dışarı hiçbir şey gitmez.** SMS/e-posta = simülasyon, durum `SIMULE_EDILDI` (asla "gönderildi" yazılmaz).
7. **Demo bugünü sabit:** `DEMO_BUGUN = 2026-11-28` (`packages/hesap/src/demo.ts`). Tüm vadeler/gecikmeler buna göre.
8. Push, para harcayan adım, dışa giden iletişim, fiyat → yalnızca Burak'ın onayıyla.

## 3. Teknoloji
pnpm monorepo · Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Recharts · SQLite + Prisma 6 ·
decimal.js · exceljs (Excel) · docx üretimi (Word taslaklar) · Vitest (birim) · Playwright (uçtan uca).
Her tabloda `siteId` var (çoklu site hazır). PDF paketi yok: yazdırma dostu sayfa + tarayıcıdan "PDF olarak kaydet".

## 4. Nasıl çalıştırılır (kök klasörde)
| Komut | Ne yapar |
|---|---|
| `pnpm install` | Bağımlılıklar |
| `pnpm demo:hazirla` | İlk kurulum: veritabanı + demo verisi + kontrol |
| `pnpm demo` | Demo sunucusu → http://localhost:3000 |
| `pnpm demo:sifirla` | Demo verisini başa döndürür (her gösterimden önce) |
| `pnpm test` | Tüm paketlerin birim testleri (Vitest) |
| `pnpm test:e2e:izole` | Uçtan uca testler, **ayrı** veritabanında (`prisma/e2e.db`, port 3101) — demo verisini bozmaz |
| `pnpm test:db <dosya>` | Verilen adla geçici test veritabanı kurar |
| `npx tsx prisma/kontrol.ts` | Veri tutarlılık kontrolü (K-A…K-F) → "KONTROL TAMAM" beklenir |

Giriş (demo): telefon `0555 000 00 01` yönetici · `02` denetçi (salt okunur) · `03` kurul üyesi · `07` sakin (B-7). Kod ekranda görünür.
Ayrıntılı gösterim rehberi: `docs/DEMO-NASIL.md` · Sunum metni: `docs/pazar/demo-senaryosu.md`.

## 5. Klasör haritası — ne nerede?
```
apps/web/                         Next.js uygulaması
  src/app/(yonetici)/<ekran>/     Yönetici ekranları (her klasör = menüdeki bir sayfa, aşağıdaki tablo)
  src/app/(sakin)/sakin/[daire]/  Sakin portalı (kendi bakiyesi, ödeme bildirimi)
  src/app/giris/                  Telefon + kod girişi
  src/app/api/                    Dosya indirme uçları: aktarim, finans, genel-kurul, hukuk, rapor (Excel/Word)
  src/lib/veri/<konu>.ts          Veritabanı okuma (sunucu tarafı)
  src/lib/veri/<konu>-actions.ts  Yazma işlemleri (Next server actions)
  src/lib/oturum*.ts, middleware.ts  Oturum (HMAC imzalı çerez sz_oturum, sz_site), rol kontrolü
  src/lib/db.ts, format.ts        Prisma istemcisi, para/tarih biçimleme
  e2e/*.spec.ts                   Playwright testleri (prova.spec.ts = demo senaryosunun tam provası)
packages/                         Saf TypeScript iş mantığı (UI'dan bağımsız, her birinin testi var)
  hesap/        Bakiye, gecikme tazminatı, mahsup, dağıtım, tahsilat oranı, sayaç dağıtımı
  muhasebe/     Hesap planı (27 hesap), çift taraflı yevmiye fişi, defterler, src/rapor/ (13 rapor)
  eslestirme/   Banka ekstresi ↔ daire eşleştirme (kural + AI önerisi, güven puanı)
  fatura/       Fatura okuma (demo: hazır OCR sonucu), doğrulama, dağıtım
  takvim/       Yasal yükümlülük takvimi (asansör, yangın vb.) — periyotlar DOĞRULANMADI
  genel-kurul/  Çağrı, hazirun, vekâlet, nisap hesabı, Word belgeleri
  asistan/      Doğal dil asistanı (niyet → araç → cevap); DEMO_MODE'da hazır cevap
  aktarim/      Excel içe aktarma: sütun tahmini, doğrulama, önizleme
  iletisim/     SMS/e-posta şablon, parametre, kitle, kredi (simülasyon)
prisma/
  schema.prisma                   Tüm veri modeli (~45 model; bkz. bölüm 7)
  migrations/                     Şema geçmişi
  seed.ts, seed-finans.ts, seed-v2.ts  Demo verisi (sırayla çalışır)
  kontrol.ts                      Tutarlılık kontrolü
  dev.db                          Demo veritabanı (git'e girmez)
scripts/
  demo-hazirla.ts, demo.ts, demo-sifirla.ts, demo-ortak.ts   Demo komutları
  demo-veri-uret.ts               Sahte veri üreteci
  test-db.ts                      Ayrı test veritabanı kurar
  v2xx-duman.ts, g3x-duman.ts     Görev bazlı hızlı "duman" testleri (geliştirme sırasında kullanıldı)
  drive-sync.sh                   docs → Google Drive (rclone; kurulmadı, İŞ-04)
demo-dosyalar/                    Sahte banka ekstresi, fatura görselleri, demo veri dosyaları
demo-ekran/                       Test ekran görüntüleri (prova/ = demonun 01…21 yedek görüntüsü)
docs/                             Bütün belgeler (bölüm 6)
.claude/agents/, .claude/skills/  Claude Code ajan ekibi tanımları ve ortak kurallar
CLAUDE.md                         Claude Code ana kılavuzu · README.md, KURULUM.md, PROJE-TALIMATI.md
```

### Yönetici ekranları (`apps/web/src/app/(yonetici)/`)
| Klasör | Ekran | Ana veri dosyası (lib/veri) |
|---|---|---|
| panel | Ana panel: tahsilat oranı, gecikmiş, yaşlandırma, kasa/banka | panel.ts |
| daireler, bakiye | Daire listesi, daire bakiyesi (kalem kalem, "neden bu tutar") | daireler.ts |
| borclandir | Toplu/otomatik/ileri tarihli borçlandırma, önizle→uygula→geri al | borclandirma*.ts |
| cari | Malik/kiracı/tedarikçi cari + ekstre | cari*.ts |
| tahsilat, makbuz/[no] | Tahsilat girişi, numaralı makbuz (tutar yazıyla, İPTAL) | tahsilat*.ts |
| kasa | Kasa/banka hesapları, virman, diğer gelir, kasa defteri | kasa*.ts |
| giderler | Tedarikçi, gider, ödenecekler, kısmi ödeme | gider-*.ts |
| banka | Banka ekstresi eşleştirme + toplu onay | banka*.ts |
| faturalar | Fatura okuma ve dağıtım | fatura*.ts |
| raporlar | 13 rapor (mizan, bilanço, işletme defteri, gelir-gider, bütçe, borçlu, yaşlandırma, denetim/faaliyet…), Excel + yazdır | rapor*.ts |
| aktarim | Excel içe aktarma sihirbazı | aktarim*.ts |
| iletisim | SMS/e-posta merkezi, giden kutusu (simülasyon) | iletisim*.ts |
| sayac | Sayaç okuma, sapma uyarısı, yakıt/su dağıtımı | sayac*.ts |
| hukuk | Toplu ihtar, icra ön bilgi, icrada işareti, vekâletname, antetli evrak (TASLAK) | hukuk*.ts |
| genel-kurul | Toplantı, hazirun, oylama, nisap, belgeler | genel-kurul*.ts |
| takvim | Yükümlülük takvimi, eksik listesi | takvim*.ts |
| asistan | AI asistan ("B blokta 3 aydan fazla borçlu kim?") | asistan*.ts |
| ayarlar | Gecikme oranı, mahsup sırası, site ayarları | — |
| kurulum, baslarken | Yeni site sihirbazı, ilk adımlar listesi | kurulum-*.ts, baslarken.ts |

## 6. Belgeler (`docs/`) — ne nerede?
| Dosya | İçerik |
|---|---|
| VIZYON.md | Ürün vizyonu |
| PLAN-DEMO.md, PLAN-V2.md | Demo planı (bitti), V2 planı (bitti) |
| GOREVLER.md | Görev panosu (tüm görevler ve durumları) |
| KARARLAR.md | Karar kaydı (tarih · karar · gerekçe · kim) |
| ONAY.md | Onay listesi ONAY-01…16 (13 = fiyat modeli, **Burak'ın kararı bekleniyor**; diğerleri toplu onaylı) |
| BURAK-YAPACAK.md | Burak'ın işleri İŞ-01…10 |
| DEMO-NASIL.md | Demo nasıl açılır/gösterilir |
| gunluk/ | Günlük raporlar; en günceli `2026-11-29-v2-hazir.md` |
| spec/ | Özellik spec'leri: finans-cekirdegi, rapor-seti, excel-aktarim, iletisim-merkezi, sayac-yakit, banka-eslestirme, fatura-ocr, genel-kurul, ai-asistan, kalem-bakiye, yukumluluk-takvimi |
| hukuk/ | kurallar.md (KMK kuralları), test-senaryolari.md (hesap senaryoları), defter-rapor.md, sablonlar/ (ihtar, çağrı, tutanak, hazirun, karar defteri, vekâletname, makbuz, denetim/faaliyet raporu, icra ön bilgi) — hepsi TASLAK |
| pazar/ | rakipler.md, rakip-analizi-2.md (118 satırlık özellik matrisi, P0/P1/P2), demo-senaryosu.md |
| arastirma/ | Rakip raporları (Yönetimcell 1-2, Apartmind, Apartsoft, Biyos). Burak'ın 114 rakip ekran görüntüsü buradaki alt klasörlerde **yalnızca Burak'ın bilgisayarında** (.png'ler git'e girmez) |
| arge/fikir-havuzu.md | Sonraya kalan fikirler |
| qa/ | QA tur raporları |

## 7. Veri modeli özeti (`prisma/schema.prisma`)
- Yapı: Site, SiteAyar, Blok, Daire, Kisi, DaireKisi (malik/kiracı ilişkisi)
- Borç/ödeme (hesap motoru): Kalem, Tahakkuk, Odeme, Mahsup, AidatGrubu, BorclandirmaIslem, BorclandirmaPlan
- Muhasebe: Hesap, YevmiyeFis, YevmiyeSatir, CariHesap, KasaHesap, Makbuz, HariciGelir
- Gider: Gider, GiderDagitim, GiderGrubu, Tedarikci, GiderOdeme · Banka: BankaHareket
- Genel kurul: Toplanti, GundemMaddesi, Katilim, Oy, Karar · Takvim: Yukumluluk, YukumlulukKaydi
- İletişim: IletisimSablon, IletisimGonderim, IletisimAlici, TaslakMesaj · Sayaç: Sayac, SayacOkuma, SayacDagitim
- Hukuk: HukukDosyasi, HukukBelgesi · Giriş: Kullanici, KullaniciRol, GirisKodu · Denetim: DenetimIzi

## 8. Hesap kuralları (onaylı varsayımlar; avukat doğrulaması bekliyor)
- Gecikme tazminatı: aylık %5, **gün bazlı** (%5 ÷ 30 × gecikilen gün), oran ayarlanabilir (KMK m.20).
- Mahsup: ödeme önce **en eski borca**, aynı borçta önce **tazminata** (`ESKI_BORC_ONCE` + `TAZMINAT_ONCE`).
- Devir (açılış) bakiyesine tazminat işlemez. Fazla ödeme → avans.
- Dağıtım: SABIT, M2, ARSA_PAYI, KISI_BASI, ESIT (`agirlikliDagit`), kuruş farkı kurala göre dağıtılır.
- Genel kurul karar nisabı: tüm bölümler üzerinden (sıkı yorum); eşikler ayarlanabilir — DOĞRULANMADI.
- Malik/kiracı sorumluluk varsayılanı: aidat kiracı, demirbaş/yatırım malik (ayarlanabilir).
- Tüm hukuki sorular: `docs/BURAK-YAPACAK.md` İŞ-08 (avukat listesi).

## 9. Testler ve son durum
- Birim: 9 paketin hepsi geçiyor (`pnpm test`). V3-H1 QA: 442/442 (docs/qa/qa-v3-h1.md). E2E son tam koşu sayısı 2026-11-29'da 62/62 idi; V3 sonrası tam koşu yok, v203/v208 düşüyor (V3-D3 açık).
- Veritabanı ile hesap motoru arasındaki fark her dairede 0 kuruş (`prisma/kontrol.ts`).
- Kilit demo rakamları (testler bunları kontrol eder; seed değişirse testler kırılır): panel 16 gecikmiş, tahsilat %88,7, B-7 bakiyesi 4.589,78 ₺,
  banka 200 satır / 131 yüksek güven, elektrik faturası 4.872,35 ₺, genel kurul madde 4 RET (arsa payı 5.485/12.000).
  V3 ek rakamları (2026-12-04): bölüm 14.

## 10. Bilinen sınırlar / açık işler
- Gerçek SMS/e-posta, sanal POS, banka API, gerçek Claude API çağrısı yok (DEMO_MODE hazır cevap).
- Denetçi rolü gizli sayfayı adresle açabilir (değiştiremez) — pilotta kapatılacak.
- Yönetimcell Excel sütunları tahmini (gerçek dışa aktarım örneği gelince düzeltilecek — İŞ-01).
- Raporlar: "gelir-gider, bu yıl" açıklamasındaki yüzde artış metni kontrol edilmeli (çok yüksek çıkabiliyor).
- Profesyonel yönetim firması (çoklu site) paneli yok · SQLite (pilotta PostgreSQL).
- Yasal bakım periyotları ve KMK madde metinleri doğrulanmadı (İŞ-07).

## 11. Bekleyen kararlar ve Burak'ın işleri
- ONAY-13 fiyat modeli (öneri: hibrit; AI + SMS kotası pakete dahil) — hâlâ ⏳ Burak.
- Kapandı (2026-12-04): İŞ-07 KMK metni, İŞ-08 avukat soruları, İŞ-12 bilgi bankası okuma; ONAY-17..20 onaylı.
- Açık: İŞ-11 Render deploy + log (son tarih 2026-12-05) · İŞ-09 muhasebeci (hesap planı) · İŞ-10 kalorimetre oranı ·
  İŞ-01 Yönetimcell dışa aktarım örneği · İŞ-02 banka ekstresi örneği · İŞ-03 elle hesap kontrolü · İŞ-05 Kalevar demosu · İŞ-06 rakip araştırma · İŞ-04 Drive (🔄).

## 12. Önerilen sonraki adımlar
1. Burak demoyu dener → geri bildirim listesi.
2. Pilot planı: gerçek giriş/SMS (İleti Merkezi vb., ücretli → onay), sanal POS, PostgreSQL, gerçek Claude API, denetçi erişim kapatma.
3. P1 özellikleri (`docs/pazar/rakip-analizi-2.md`): gerçek OCR, banka entegrasyonu, sakin PWA, arıza/talep, WhatsApp, çoklu site paneli.

## 13. Bu projede yeni bir yapay zekâ ile çalışırken
- Kod değiştirmeden önce ilgili `docs/spec/*.md` dosyasını ve `packages/hesap` testlerini okuyun.
- Para/gecikme/dağıtım değişikliği → önce `docs/hukuk/test-senaryolari.md` ile karşılaştırın, testi ekleyin.
- Seed değişirse `pnpm demo:sifirla` + `npx tsx prisma/kontrol.ts` + `pnpm test:e2e:izole` çalıştırın.
- Yeni karar → `docs/KARARLAR.md`; onay gereken konu → `docs/ONAY.md`.

## 14. V3 dönemi (2026-12-04): yeni sayfalar, servisler, kısıtlar, açık işler
**Kısıt (zorunlu):** Menü bileşeni (`apps/web/src/components/yerlesim/menu.ts`, `uygulama-kabugu.tsx`), `globals.css`, tailwind ayarı ve kenar menü bu dönemde başka bir oturumda çalışılıyor; bu oturumda DOKUNULMAZ. O oturumda şunlar eklenmeli: `menu.ts`'e `bildirimBekleyen` rozet anahtarı (tip hazır: `lib/veri/menu-rozet.ts`), ve menü girişleri için `/ileri-tarihli`, `/talimat`, `/ay-sonu`, `/hukuk/bilgi-bankasi`, `/hukuk/icra-dosyalari`, `/hukuk/adres-etiketi`, `/tahsilat/bildirimler`, `/ayarlar/kvkk`.

**Yeni sayfalar (`apps/web/src/app/(yonetici)/`):**
| Yol | Ne | Durum |
|---|---|---|
| `tahsilat/bildirimler` | Sakin ödeme bildirimi onay kuyruğu (P0-5) | ekran var, QA bekliyor |
| `ileri-tarihli` | Daire x ay borç matrisi, ödeme planı (F-1) | QA bekliyor |
| `talimat`, `talimat/yeni`, `talimat/[id]` | Ödeme talimatı: liste, yeni, detay, yazdır/Excel, Ödendi (F-2) | QA bekliyor |
| `ay-sonu` | Dönemi kapat sihirbazı, kontrol listesi, AI açıklama önizleme (F-3) | QA bekliyor |
| `hukuk/bilgi-bankasi`, `hukuk/bilgi-bankasi/[slug]` | Bilgi bankası (P1-7) | QA bekliyor |
| `hukuk/icra-dosyalari` | İcra dosyaları (P1-7) | QA bekliyor |
| `hukuk/adres-etiketi` | Adres etiketi (P1-7) | QA bekliyor |
| `ayarlar/kvkk` | KVKK metinleri (V3-H2) | V3-H2 ✅ (e2e kriteri) |
| `giris/kvkk/[kod]` | Sakin portalı KVKK sayfası | ✅ |
API: `apps/web/src/app/api/ay-sonu/[donem]/route.ts` (GET, POST onay/şablon).

**Servis dosyaları (`apps/web/src/lib/veri/`):** `bildirim.ts` + `bildirim-actions.ts` (kuyruk, eşleşme önerisi, onay, red) · `ileri-tarihli.ts` + `-actions.ts` · `talimat.ts` + `-actions.ts` (yalnız YONETICI) · `ay-sonu.ts`, `ay-sonu-aciklama.ts`, `ay-sonu-yer-tutucu.ts` (doğrulayıcı), `ay-sonu-belge.ts` (HTML), `ay-sonu-actions.ts` · `bilgi-bankasi.ts` + `-actions.ts` (içerik `docs/hukuk/bilgi-bankasi/*.md`'den okunur) · `icra.ts` + `-actions.ts` · `adres-etiketi.ts` + `-actions.ts` · `menu-rozet.ts`.

**Şema (migration):** `20261204131233_odeme_bildirimi` (OdemeBildirimi) · `20261204134807_icra_dosyasi` (IcraDosyasi) · `20261204135454_banka_talimati` (BankaTalimati, BankaTalimatSatiri). F-3 ve V3-D2 şema değiştirmedi. Tam IBAN hiçbir tabloda tutulmaz (yalnız maske).

**Kilit demo rakamları (V3):** 16 gecikmiş · B-7 4.589,78 ₺ · 120 net 59.697,03 ₺ · Ödenecekler 46.540 ₺ (Aralık personel maaşı 26.500 ₺ dahil) · 3 bekleyen ödeme bildirimi · T-1 talimat 42.560 ₺ (Ekim elektrik + asansör + Aralık maaşı, tür KARISIK, taslak). Asansör yenileme taksitleri seed'de tahakkuk değil, borçlandırma planı (tahmin). Not: 46.540 ve 42.560 rakamları Müdür tarafından verildi; seed'den yeniden doğrulanmalı.

**Açık işler (pilot öncesi, Müdür sırası):**
- V3-H2b: KVKK backend ("Okudum" kaydı, rıza tablosu, KvkkBasvuru) — şu an demoda localStorage.
- Borç kartında "vadesi gelmemiş" ayrımı (daire kartı vadesi gelmemiş AKTİF tahakkuku da sayıyor; backend + e2e v201).
- Ay sonu açıklama saklama (kaydedilip saklanması kararı ve uygulaması açık).
- HS-38 belgesi: "açık ay 4" ile anapara 0 çelişiyor; motor tanımı (başlamış ay = kalan anapara > 0) esas, hukuk belgeyi netleştirecek.
- P1-7b: "icrada" rozeti eski HukukDosyasi'nden; IcraDosyasi tek kaynağa bağlanmalı.
- V3-D3 (e2e v203/v208) ve V3-G0 (Render, İŞ-11) açık.
