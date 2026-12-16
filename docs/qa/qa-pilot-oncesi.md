# QA: push öncesi tam tur + Pim 6 pilot provası (PIL-B) · 2026-12-05

**Özet: 576 test geçti (457 paket birim + 119 e2e), 1 kaldı (e2e v203, kalıcı; +2 atlandı), 3 hata (0 kritik). Ayrıca 11 web duman betiği geçti. Pilot provası 26/27 adım ✅, 1 ❌ (demo yazısı).**

Dal: `claude/project-thread-3y2mkz` · HEAD `4a38eea` · Kod değiştirilmedi, commit yok.

## Adım sonuçları

| Adım | Sonuç | Not |
|---|---|---|
| 1a. `pnpm test` (kök, `pnpm -r`) | ✅ çıkış 0 | packages: aktarim 40, genel-kurul 54, eslestirme 44, hesap 134, iletisim 38, takvim 23, muhasebe 68, fatura 28, asistan 28 = 457 test, hepsi geçti. apps/web duman betikleri (11 adet: v212, v211, p05, f1, p17b, f2, f3, h2b, p11b, ky, pilot) hepsi TAMAM. Log: `/private/tmp/claude-501/s/706916118227/scratchpad/qa-test.log` |
| 1b. `pnpm lint` (tsc --noEmit, tüm paketler) | ✅ hata yok | `scratchpad/lint.log` |
| 1c. `pnpm build` (kök) | ✅ | "Compiled successfully" |
| 2. Kilitler (DEMO_MODE=true, dev.db, kontrol.ts) | ✅ | 16 gecikmiş ✅ · B-7 4.589,78 ✅ · B-3 18.241,33 ✅ · 120 net 59.697,03 (500.879,94 − 441.182,91) ✅ · mizan 2.471.064,85 ✅ · OdemeBildirimi BEKLIYOR = 3 (sqlite) ✅. Mizan denge, K-A…K-G tümü OK. Not: `borc-ozeti.md` yazılmadı (KONTROL_OZET_YAZMA=1). |
| 3. `pnpm test:e2e:izole` (port 3101) | ❌ 36/37 dosya yeşil, 119 test geçti | Düşen: `v203.spec.ts`. Tekrar koşuda (tek başına) aynı hata: **kalıcı**. ky.spec.ts (5/5) ve pilot-f.spec.ts (3/3) yeşil. Log: `scratchpad/e2e-izole.log`, `scratchpad/e2e-v203-tekrar.log` |
| 4a. pilot:kur (boş DB, Prova Sitesi, 4,3 blok, 1.250,00 sabit, arsa "sonra") | ✅ | 7 daire, 2 blok, yönetici 05550000999 |
| 4b. pilot:kod + giriş (3302, `.next-qa-pilot`) | ✅ | kod telefonla birlikte girildi, SMS yok |
| 4c. Playwright akışı (elle 2 daire, kasa açılış, avans 2.500, Aralık 1.250 aidat, bakiye, kasa, panel) | ✅ 26/27 | Ayrıntı aşağıda |
| 4c-kilit. Yanlış kod 5 denemede kilit | ✅ | 1-5. deneme "Kod hatalı ya da süresi dolmuş."; 6. doğru kodda "Çok fazla hatalı deneme. Yeni kod isteyin." Kontrol: yeni kod ilk denemede giriş yapıyor. |
| 4d. pilot:yedek → pilot:geri-yukle --hedef deneme.db | ✅ | Dump md5 birebir aynı (`152244aa…`). Tablo sayıları: Daire 7, Kisi 2, Tahakkuk 7, Makbuz 1, Odeme 1, KasaHesap 1, YevmiyeFis 4, BorclandirmaIslem 1, Blok 2 — canlı ve geri yüklenmiş DB eşit. Uyarı: YEDEK_UZAK_KOMUT tanımsız (beklenen). |
| 4e. Ekran görüntüleri | ✅ (yer farkı) | 14 PNG, 1440 ve 390. **Konum: `docs/qa/pilot-prova/`** (görev `demo-ekran/pilot-prova/` dedi; yazma alanım yalnız `docs/qa/` olduğu için oraya koydum, taşınabilir). |
| 5. Push öncesi kontrol | ✅ | Testler ezdiği `apps/web/e2e/ornek/daireler.xlsx`, `demo-ekran/prova/sonuc.json`, `apps/web/tsconfig.json` git checkout ile geri alındı. `git status`: yalnız `.tmp-bundle/` ve yeni `docs/qa/pilot-prova/`. Gizli/DB/enc dosyası commit listesinde yok (41 commit, `pilot.env` ve `.db` yok). 344 dosya / +7677 −398 satır fark. |

## Hatalar

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| H1 | ORTA | `apps/web/e2e/v203.spec.ts:108` (test) ile `apps/web/src/components/kasa/kasa-ekrani.tsx` (açılış kartı, PIL-F) | `pnpm test:e2e:izole v203` (kalıcı, 2 kez) | Kasa virman testi "Tutar (₺)" alanını bulur | `getByLabel('Tutar (₺)')` 2 öğe döndürüyor: açılış kartındaki `#a-tutar` ve virman penceresindeki `#v-tutar`. Strict mode hatası. Testin 3–4. adımı atlandı. Ürün davranışı değil; PIL-F ile aynı sayfada iki aynı etiketli alan oluştu. Düzeltme: test seçicisini kapsamlı yap veya açılış kartı etiketini ayır. | frontend (PIL-F) + test sahibi |
| H2 | ORTA | `apps/web/src/components/kullanici/kullanici-paneli.tsx:39` | Pilot (DEMO_MODE=false) `/ayarlar/kullanicilar` sayfası | Pilotta demo yazısı yok | Sabit metin: "Demo: davetle SMS gitmez." Koşulsuz yazılmış, DEMO_MODE kontrolü yok. Pilot ekranda "Demo" kelimesi görünüyor. | frontend |
| H3 | ORTA (doğrulanmadı) | Yönetici panosu `/panel`, "Son 6 ay tahsilat oranı" kartı | Pilot akışı sonrası `/panel` (390px ekran görüntüsü `docs/qa/pilot-prova/06-panel-390.png`) | Oran, kart içindeki "Aralık 2026: 2.500,00 ₺ / 8.750,00 ₺" ile tutarlı olmalı (≈ %29) | Kart "%100" gösteriyor ve "Hedefte (hedef %85)" rozeti var. Tutarsız görünüyor. Hesap yöntemi kaynak kodda kontrol edilmedi; yalnız ekran karşılaştırması yapıldı. | backend (hesap) + frontend |

Kontrol edildi, hata değil: 390px yatay taşma 0px (panel, kasa, tahsilat, daireler, bakiye). Türkçe karakterler ekranlarda doğru. Kalevar adı hiçbir pilot ekranında yok. "sahte" kelimesi pilot ekranlarında yok.

Not (bilgi, DÜŞÜK): A-1 bakiyesinde "Kalem bazlı" bölümü tüm kalemlerde 0,00 ₺ gösterirken "Birleşik" bölümünde "Fazla ödeme: 1.250,00 ₺" görünüyor. Avans kalemlere dağıtılmadığı için bilinçli olabilir; Müdür karar versin.

## Pilot provası ayrıntısı (4c)
- Giriş kodu + yönetici girişi: ✅
- Elle A-1 (Prova Malik Bir), A-2 (Prova Malik İki): ✅
- Kasa açılış Nakit Kasa 10.000,00: ✅
- Tahsilat A-1 2.500,00 (tahakkuk yokken): ✅
- Aidat Aralık, sabit 1.250,00, tüm site (7 daire): ✅
- A-1 (avanslı): Fazla ödeme 1.250,00 ₺, aidat borç 0,00 ✅
- A-2 (avanssız): Aidat borç 1.250,00 ✅
- Nakit Kasa data-bakiye 1250000 (= 10.000 + 2.500 = 12.500,00) ✅
- Panel borç yaşlandırma: 6 daire × 1.250 = 7.500,00 açık, 1 ödeme 2.500,00 "Aralık" ✅

## Pim 6 görüşü: HAZIR DEĞİL

Gerekçe: Pilot akışı (kur → kod → elle giriş → tahsilat → borçlandırma → kasa → yedek/geri yükleme → kilit) çalışıyor ve sayılar tutuyor. Ama üç engel var:
1. H2: pilot ekranında "Demo:" yazısı (kendi koşulu olan ürün kuralı ihlali). Tek satır düzeltme.
2. H1: tam e2e turu kırmızı (v203, kalıcı). Push öncesi tam tur yeşil olmadan pilot provası "bitti" sayılmaz.
3. H3: panelde "%100" tahsilat oranı, ekrandaki rakamlarla çelişiyor. Kaynak doğrulanmadan kullanıcıya gösterilmemeli.

Düzeltilirse (H1, H2 kapanır; H3 hesap doğrulanır) tekrar koşulması yeterli. Tekrar için pilot provası: `scratchpad/pilot/prova.mjs` (BASE, KOD, EKRAN_DIR ortam değişkenleri).

## Ortam notları
- Pilot sunucusu (3302) kapatıldı; 3301 ilk denemede kapatıldı. Her ikisi de benim başlattığım PID'lerdi.
- `next start -p` varsayılanı tüm arayüzleri (0.0.0.0) dinliyor; prova için kabul edilebilir, gerçek kurulumda Docker yalnız 127.0.0.1'e bağlar.
- Port 3400'de başka bir oturumdan kalan `next dev` (PID 44837) açık; ben dokunmadım.
- Pilot ortam değerleri sahte; `scratchpad/pilot/pilot.env` repo dışında, izin 600.
- Scratchpad yolu: `/private/tmp/claude-501/s/706916118227/scratchpad/pilot/`
