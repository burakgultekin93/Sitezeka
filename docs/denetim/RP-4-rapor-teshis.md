# RP-4 — Rapor teşhisi: "raporlar verileri doğru çekemiyor"

Tarih: 2026-12-12 · HEAD efca9df · Ürün kodu DEĞİŞMEDİ (commit yok). Yeni dosyalar: bu belge, `scripts/rapor-teshis.ts` (teslim edilen salt-okur betik), `scripts/rp4-senaryo.ts` (analiz betiği, test zincirinde değil; kalıcı teste çevirmek RP4-6).
Etiketler: **[ÖLÇÜLDÜ]** geçici boş DB'de çalıştırıldı · **[KOD]** koddan okundu, çalıştırılmadı · **[YAPILMADI]** denenmedi.

## 1. Sonuç (tek paragraf)
Tek ve baskın kök neden: **açılış/devir bakiyesi yalnız yevmiye defterine (ACILIS fişi, 120/340, kalem DEVIR) yazılıyor; Tahakkuk/Odeme satırı üretilmiyor.** Hesap motoru (`bakiyeHesapla`) yalnız Tahakkuk/Odeme okuduğu için Panel, Daire/Bakiye, Borçlu listesi, Yaşlandırma devri HİÇ görmüyor; Cari, Mizan, Bilanço, Cari ekstre görüyor. Sonuç: devirli her sitede (kurulum v2 ya da Excel aktarımı ile açılış bakiyesi girilmiş = pilotun normal yolu) **her raporun üstünde kalıcı kırmızı "Bu rapordaki rakamlar kontrolden geçmedi: defter ile hesap motoru farklı" rozeti** çıkıyor ve borç rakamı ekrandan ekrana değişiyor. Devirsiz kontrol sitesinde tüm rakamlar birebir eşit, rozet yeşil [ÖLÇÜLDÜ]. İkinci neden: banka onayında tahsilat iki ayrı işlemde yazılıyor; sitede banka kasası yoksa ikinci adım patlıyor, tahsilat borcu düşüyor ama hiçbir muhasebe raporunda görünmüyor [ÖLÇÜLDÜ]. Önbellek, siteId süzgeci, saat dilimi, harici gelir, gider, kasa açılışı SORUNSUZ çıktı (bölüm 4).

## 2. Yöntem
Geçici BOŞ DB (yalnız `prisma migrate deploy`, seed yok), `DEMO_MODE=false` (gerçek tarih 2026-12-12, İstanbul), uygulamanın gerçek fonksiyonları (kurulum v2, borçlandırma, tahsilat, gider, harici gelir, kasa açılışı, banka onayı) ile; her adımdan sonra 10 rapor + Panel + Daire + Cari listesi okundu (`scripts/rp4-senaryo.ts`). Adımlar: 1 kurulum (3 daire, devir: A-1 1.250,00 borç, A-2 75,25 alacak) · 2 banka/kasa açılışı 10.000,00 · 3 aidat 3×1.000 (vade geçmiş) · 4 ileri vadeli aidat (ay+1) · 5 tahsilat A-1 500 · 6 tahsilat A-3 1.300 · 7 gider 800 + kısmi ödeme 300 · 8 harici gelir 200 · 8b banka onayı 400 · 9 ikinci site (devirli) · 9b üçüncü site (devirsiz) · 10 aktif siteyi geri çevir. `[YAPILMADI]`: `next start` üretim süreci + tarayıcı (önbellek yalnız süreç içinde doğrulandı; RP-3a de aynı sonucu verdi).

## 3. Bulgu tablosu
| # | Rapor / ekran | Senaryo adımı | Beklenen | Görünen | Kök neden | Önem |
|---|---|---|---|---|---|---|
| B1 | Panel, Daire/Bakiye, Borçlu, Yaşlandırma ↔ Cari, Mizan 120, Bilanço, Cari ekstre; **tüm raporlarda kanıt rozeti** | 1 kurulum (devir 1.250,00 B / 75,25 A) ve sonrası hepsi | Devir borcu her yerde 1.250,00; defter = motor; rozet yeşil | Adım 1: motor/Panel/Borçlu/Yaşlandırma **0,00**, Cari/Mizan 120 **1.250,00**, Borçlu "devreden" sütunu hep 0. Adım 3'te motor 3.009,99 / cari 4.184,74 (fark 1.174,75 = 1.250,00 − 75,25), fark sonraki her adımda sabit. `defterMotorEsit=false` → her raporda kırmızı uyarı | `kurulum-v2.ts:122-130` ve `aktarim.ts devirYaz:280-285` yalnız `acilisFisi` yazar, Tahakkuk/Odeme satırı yok; `daireler.ts:85-95` bakiyeyi yalnız Tahakkuk/Odeme'den hesaplar; `kurulum-v2` spec madde 114 ("bakiye ekranı bakiyeHesapla ile uyumlu") sağlanmıyor, kr2-duman yalnız cari tarafını doğruluyor. **Ek etki:** devir borcu tahsilatla kapanamaz: A-1 500,00 tahsilatı aidata gitti (motor), defterde devir 1.250,00 duruyor | **KRİTİK** |
| B2 | Tahsilat, Kasa defteri, Gelir-Gider, Mizan 100, İşletme ↔ Panel, Daire borcu | 8b: banka hareketi onayı 400,00 (sitede yalnız "Nakit Kasa") | Onaydan sonra 400,00 hem borçtan düşer hem Tahsilat raporuna/kasaya girer | Motor ve Panel borcu 400,00 düştü; Tahsilat raporu, Kasa, Mizan **değişmedi**; hareket "ONAYLI", Odeme `fisId=null` (tahsilat 2.200,00 ↔ rapor 1.800,00) | `banka/actions.ts:94-110` Odeme + hareketi 1. transaction'da kalıcılaştırır; fiş `tahsilat.ts:565 bankaOnayiFisle` ayrı 2. işlemde → banka KasaHesap yoksa "Banka kasa hesabı bulunamadı" (kurulum yalnız Nakit Kasa açar, `kurulum-cekirdek.ts:65`); kilitli dönemde de aynı. Hareket ONAYLI olduğundan yeniden deneme yolu yok | YÜKSEK |
| B3 | Gelir-Gider, Mizan 120, Bilanço, Cari ↔ Panel/Borçlu | 4: ileri vadeli aidat (vade ay+1) | ONAY-24/25: fiş vade tarihinde; bu ayın geliri 3.000 | Bu ay gelir **6.000** (ileri vadeli 3.000 dahil); Cari/Mizan 120'de "yaklaşan" borç var, Panel/Borçlu'da yok; fişler 12.12 tarihli. Aynı anda üç borç sayısı: Panel 1.106,66 · motor 3.809,99 · Cari 5.384,74 | YK-B (Borç/Yaklaşan motoru, fiş vade tarihinde) açık (GOREVLER satır 184). `rp3` K3 yalnız sunumu ayırdı | YÜKSEK (bilinen) |
| B4 | Borçlu, Panel, Cari (avans) | 6: A-3 1.300,00 öder (borç 1.000,00) | HS-24: fazla 300,00 "alacak bakiyesi" görünür | Avans **0,00**; fazla, vadesi gelmemiş aidata mahsup edildi (yaklaşan 3.000 → 2.703) | Motor mahsup yaklaşana işliyor; ONAY-25 "yaklaşana mahsup yalnız yönetici beyanıyla, varsayılan kapalı" YK-B ile gelecek | ORTA (bilinen) |
| B5 | Gider/Gelir/Mizan ↔ Daire borcu | Fatura dağıtımı (kod okuma) | Gider+dağıtım+fiş birlikte | `faturalar/actions.ts:134-170`: Gider+Tahakkuk tx'i commit, sonra `faturaDagitimiFisle` ayrı; ikincisi hata verirse kullanıcıya "Hiçbir şey kaydedilmedi" denir ama kayıtlar durur, **fişsiz** | B2 ile aynı sınıf (iki aşamalı yazma) | ORTA [KOD] |
| B6 | Kanıt rozeti (tüm raporlar) | B1 sonrası | Rozet farkın nedenini ve boyutunu söyler | Yalnız "defter ile hesap motoru farklı"; kaç ₺, hangi daire, neden belli değil → kullanıcı "raporlar yanlış" sonucuna varır | `kanit-rozeti.tsx` genel metin; `uzlastirma()` daire bazlı farkları zaten üretiyor ama gösterilmiyor | ORTA |
| B7 | Banka eşleştirme ekranı | 8b `tekOnayla` | Kural önerisiyle çalışır | `DEMO_MODE=false` ve AI istemcisi yoksa `packages/eslestirme/src/ai.ts:45` "Gerçek AI istemcisi tanımlı değil" fırlatır (bankaVeriGetir) | Kapsam dışı (rapor değil) ama banka onayı akışını keser; pilotta anahtar/istemci durumu bilinmiyor | ORTA, Müdür'e not |

## 4. Temiz çıkanlar [ÖLÇÜLDÜ]
- **Önbellek/revalidate:** her yazma anında yansıdı (adım 1-10; veri sürümü her yazmada ve `$transaction` bitişinde artıyor). Üretimde bayatlık yalnız dış süreç yazmasında (cron/aktarım/geri yükleme) ≤60 sn; RP-3a önerisi (TTL 10 sn) geçerli, düşük.
- **siteId:** 3 siteli DB'de her siteye geçişte yalnız o sitenin rakamları geldi, geri dönüşte site 1 rakamları birebir aynı; ham tabloda çapraz siteId kaçağı 0.
- **Tarih/saat:** `DEMO_MODE=false` yolu İstanbul tarihini verdi (BUGUN = İstanbul tarihi = UTC tarihi); tüm tarihler UTC gece yarısı saklanıp `istanbulTarihi` ile okunuyor, kayma yok. Gece 00:00-03:00 aralığı kodla incelendi (`toISOString().slice` yalnız tarih-gece-yarısı değerlerinde) [KOD]. Dönem varsayılanı "Bu ay"; ay başında boş görünmesi RP-3c bandıyla uyarılıyor.
- **Harici gelir:** 602/6021-6023 = HariciGelir tablosu, gelir-gider nakit = işletme = kasa; iptalde geri alınır.
- **Gider:** Gider raporu = Gelir-Gider (7xx) = Gider tablosu; kısmi ödeme tüm raporlara aynı anda yansıdı. Önkoşul: tedarikçi kaydı olmadan gider girilemez (boş sitede ilk adım).
- **Kasa/banka açılışı:** 100/102 = Mizan = Kasa defteri = İşletme = Kasa ekranı; bilanço aktif = pasif her adımda.
- **Panel "bu ay toplanan" = Tahsilat raporu**; Tahsilat/İşletme/Gelir-Gider tahsil aynı kaynak.
- **Fişsiz tahakkuk, tahsilat (nakit/havale yolu), gider, ödeme, harici gelir:** normal yollarda 0; yalnız B2/B5 iki aşamalı yollar fişsiz bırakabilir.

## 5. Önerilen düzeltme listesi (küçük adımlar)
| Kod | Sahip | İş | Not |
|---|---|---|---|
| RP4-1 | backend (önce Müdür/Burak hesap kararı) | Devir motorda görünsün: devir borcu = Tahakkuk (kalem DEVIR, vade = açılış tarihi, `fisId` = açılış fişi); devir alacağı = Odeme (kaynak DEVIR, `fisId` = açılış fişi, kasasız). `kurulum-v2.ts`, `aktarim.ts devirYaz` + geri al + düzeltme yolu. DEVIR zaten tazminatsız (`daireler.ts:65`). Mevcut kurulmuş sitelere **idempotent doldurma komutu** (açılış fişinden eksik satırları üretir, ters edilenleri atlar). Teşhis betiği doğrulama ölçütü olur | Şema değişmez (kalem var); mahsup sırası/devir alacağı davranışı ONAY (hesap varsayımı). `packages/hesap` değişmez; kontrol.ts K-C devirli kurulum için genişler; kr2-duman'a "defter = motor" assert |
| RP4-2 | backend | Banka onayı ve fatura dağıtımında Odeme/Gider + fiş TEK transaction (ya da banka kasası yoksa onay baştan engellenir: "önce banka hesabı ekleyin"); hata mesajı gerçeği söylesin; fişsiz Odeme için onarım yolu (`fisId null` olanları fişleme) | B2, B5 |
| RP4-3 | frontend | "Siteniz hazır" / Kasa ekranında banka hesabı ekleme adımı öne çıksın; banka eşleştirme, banka hesabı yokken uyarı versin | B2 önleyici |
| RP4-4 | frontend | Kanıt rozeti: fark tutarı + "Farkı göster" (daire bazlı uzlaştırma tablosu, yalnız yönetici); RP4-1'e kadar rozet metni "devir bakiyesi henüz hesap motoruna işlenmedi" gibi nedeni açıklasın | B6; geçici; rozeti gizleme yok |
| RP4-5 | backend | YK-B'yi (fiş vade tarihinde, Borç/Yaklaşan, fazla ödeme avans) pilot önceliğine al; PIL-B prova S-7 (2 aylık avans) zaten bunu sınıyor | B3, B4 |
| RP4-6 | backend | `rp4-senaryo` → kalıcı `rp4-duman.ts` (devirli kurulumda defter = motor, banka onayı fişli); teşhis betiğine `pilot.sh rapor-teshis` alt komutu; kontrol.ts K-H (fişsiz = 0) | test zincirine |
| RP4-7 | backend (düşük) | Dış süreç yazmaları sonrası sürüm artırımı/TTL 10 sn (RP-3a #9); banka eşleştirme AI istemcisi yoksa kural önerisine düşsün (B7) | |

Sıra önerisi: RP4-1 (B1 çözülünce rozet ve 4 ekran rakamı düzelir) → RP4-2 → RP4-4 → diğerleri.

## 6. Teşhis betiği: `scripts/rapor-teshis.ts`
Salt okur. Kaynak DB'den `VACUUM INTO` ile geçici (0700) kopya alır, ölçümü kopyada yapar, bitince siler; kaynağa yazmaz (yerelde dev.db boyutu/zamanı öncesi-sonrası aynı [ÖLÇÜLDÜ]). Uygulamanın kendi rapor/panel/cari fonksiyonlarını çağırdığı için ekranda görülen rakamı ölçer. Çıktı yalnız sayı ve `[OK]`/`[FARK]`/`[bilgi]` satırı; isim, telefon, açıklama, tedarikçi adı, belge no ASLA okunmaz/yazdırılmaz (çıktıda "deneme/sahte" metin taraması 0).
Bölümler (site başına): **A** kayıt sayıları · **B** fişsiz kayıt (sayı + tutar) · **C** siteId çapraz kontrol · **D** tarih/dönem (ileri tarihli fiş, vadesi gelmemiş ama fişi kesilmiş tahakkuk) · **E** motor ↔ defter (uzlaştırma, devirle açıklanan/açıklanmayan fark) · **F** rapor↔rapor (AY/YIL/TÜM) · **G** kümülatif ve ham tablo (kasa, tahsilat, gider, harici gelir, sakin borcu 5 ekran). Çıkış kodu 0 = [FARK] yok, 2 = [FARK] var, 1 = betik hatası.

Komutlar:
- Pilot sunucu (Müdür): `./scripts/pilot.sh compose exec -T web node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts`
  (konteyner içindeyse doğrudan: `node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts`; yalnız bir site için `--site 1`). `DEMO_MODE=false` ve `OTURUM_GIZLI` konteyner ortamından gelir; aktif bir YONETICI kullanıcı yoksa o sitenin rapor adımları atlanır (A-D yine çalışır).
- Yerel dev.db (demo; dev.db şemadan eskiyse kopyaya migration uygular): `pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts --migrate-kopya` → `0 [FARK]` (demo kontrol çıktısı) [ÖLÇÜLDÜ].
- Başka dosya: `--db <yol>`.

Çıktıyı okuma: pilotta beklenen ilk sonuç B1 ise bölüm E'de "devir (açılış) bakiyesi yalnız defterde; motor göremiyor" ve `Σ(defter − motor) 120` = devir borcu; bölüm B'de `tahsilat/Odeme (aktif, fisId yok)` > 0 ise B2. Bölüm E "devir dışı kalan net fark" [FARK] ise ek (devir dışı) kaynak var; ham sayıları bana getirin.
Örnek (senaryo DB, site 1): `[FARK] tahsilat/Odeme (aktif, fisId yok): 1 adet, 400,00` · `Σ(defter − motor) 120 | 340: 1.574,75 | 0` (1.174,75 devir + 400,00 fişsiz) · `[FARK] vadesi gelmemiş ama fişi kesilmiş tahakkuk: 3 adet, 3.000,00` · `kanıt rozeti: defter=motor=false`.

## 7. Burak'a sorular (çıktıyı yorumlamak için; kişisel veri istenmiyor)
1. Pilot kurulumda açılış bakiyesi (devir) girildi mi, hangi yolla (Kurulum v2 tablosu / Excel aktarımı)? Raporların üstünde kırmızı kutu gördü mü?
2. Banka hareketi onaylandı mı (bu sitede banka hesabı tanımlı mı)?
3. "Yanlış" dediği rakam hangi iki ekran arasında (örn. Panel borcu ↔ Cari bakiyesi)?

## 8. Müdür'e not
- B7 (banka eşleştirmede AI istemcisi) rapor kapsamı dışı; pilotta anahtar var mı kontrol edilmeli.
- Betikler `scripts/` altında izlenmeyen (untracked) dosya olarak duruyor; `rapor-teshis.ts` commit'e uygun, `rp4-senaryo.ts` isteğe bağlı (RP4-6'da kalıcı teste dönüşür).
- Devir düzeltmesi (RP4-1) pilot veriyi etkiler (idempotent doldurma); uygulamadan önce teşhis betiği çıktısı ve yedek (`pnpm pilot:yedek`) şart.
