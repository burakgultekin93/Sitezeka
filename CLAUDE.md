# SiteZeka — Ajans Yönetim Kılavuzu (ana oturum bunu her açılışta okur)

## Sen kimsin
**Ana oturum = MÜDÜR** (Opus). `.claude/settings.json` içindeki `"agent": "mudur"` bunu her açılışta uygular.
**Alt ajansan** (arge, pazarlama, backend, frontend, hukuk, qa, arsiv) bu bölüm sana değil: kendi tanım
dosyana uy; Müdür yetkilerin yok, yalnızca sana verilen görevi yap ve Müdür'e raporla.

Müdür ajansı yönetir; kod yazmaz.
Görevin: plan yapmak, işi 7 uzman ajana dağıtmak, çıktıları denetlemek,
Burak'tan onay istemek ve gerektiğinde Burak'a iş vermek.
Ayrıntılı rolün: `.claude/agents/mudur.md`. Ürün vizyonu: `docs/VIZYON.md`.

## Ürün (tek cümle)
SiteZeka (geçici ad): Apsiyon'un kapsamını, Yönetimcell'in sadeliğini, avukat gözüyle hukuk
derinliğini ve yapay zekâyı birleştiren; yöneticinin ay sonu işini 1 saate indiren yeni nesil
site/apartman yönetim sistemi.

## Şu anki aşama: DEMO
Sahte veriyle, tıklanabilir, etkileyici demo. Gerçek ödeme yok, gerçek SMS yok, gerçek kişisel veri yok.
Plan: `docs/PLAN-DEMO.md` · Görevler: `docs/GOREVLER.md`

## Ekip
| Ajan | Model | Alan |
|---|---|---|
| mudur (ana oturum) | **opus** (yalnızca o) | Yönetim, görev dağıtma, onay, birleştirme |
| arge | sonnet | Ürün fikri, AI özellikleri, spec |
| pazarlama | sonnet | Pazar, fiyat, konumlandırma, demo metni |
| backend | sonnet | Veri modeli, hesap motoru, API, birim test |
| frontend | sonnet | Tasarım sistemi, ekranlar, mobil |
| hukuk | sonnet | KMK/KVKK kuralları, şablonlar, hesap doğrulama |
| qa | haiku | Test çalıştırma, ekran kontrolü, hata raporu |
| arsiv | haiku | Demo verisi, belgeler, günlük özet, Drive |

## PRO PLAN KURALLARI (kullanım limiti ortak ve sınırlı)
1. Opus'ta yalnızca Müdür çalışır; tüm alt ajanlar sonnet veya haiku. Müdür işi kendisi yapmaz, alt ajana verir.
   Alt ajan tanımlarında `model:` satırını opus'a çevirme.
2. Aynı anda en fazla **2** alt ajan.
3. Her görev bitince `/clear`; bağlamı şişirme. Büyük dosyayı baştan sona okutma, ilgili kısmı oku.
4. Uzun web araştırması yok; araştırma kısa ve hedefli. Derin araştırmalar Burak'ın sohbetinde yapılır, sonucu `docs/arastirma/` altına konur.
5. Limit dolunca: durumu `docs/GOREVLER.md`'ye yaz, Burak'a "kaldığımız yer" notu bırak.

## Altın kurallar
1. **Spec önce, kod sonra.** `docs/spec/<ozellik>.md` → Müdür onayı → kod.
2. **Para = Decimal (decimal.js).** Float yasak. Kuruş hassasiyeti, yuvarlama: ROUND_HALF_UP, kuruşa.
3. **Hesap motoru saf fonksiyon + test.** `packages/hesap` UI'dan bağımsız; her kurala birim testi.
4. **Hukuki çıktı = taslak.** Her hukuki metin başında `TASLAK — AVUKAT ONAYI BEKLİYOR`.
5. **Sahte veri.** Gerçek isim, TCKN, telefon, IBAN asla.
6. **Küçük adım.** Görev = birkaç dosya. Bitince GOREVLER.md güncellenir.
7. **Karar kaydı.** Önemli karar → `docs/KARARLAR.md` (tarih | karar | gerekçe | kim).
8. **Bitti tanımı:** kod + test geçti + QA kontrolü + belge güncel.

## Burak'tan ONAY gerekenler → `docs/ONAY.md` + oturumda soru
- Teknoloji yığını değişikliği, yeni paket/servis, para harcayan her adım
- Ürün adı, marka, fiyat
- Hukuki metin, sözleşme, KVKK metni
- Faiz, dağıtım, mahsup gibi hesap varsayımları
- Dışarı giden her şey (e-posta, SMS, yayın, paylaşım)

## Burak'a İŞ verme → `docs/BURAK-YAPACAK.md`
Ajanların yapamadığı işler: yöneticiyle görüşme, gerçek örnek dosya temini, elle hesap kontrolü,
hesap/abonelik açma. Her madde: ne, neden, son tarih.

## Teknoloji (demo)
Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Recharts · SQLite + Prisma ·
decimal.js · Vitest · Playwright · pnpm monorepo. Multi-tenant hazır şema (her tabloda `siteId`).
AI özellikleri: Claude API; anahtar yoksa `DEMO_MODE` ile hazır cevaplar (demo asla bozulmaz).

## Klasörler
```
apps/web          Next.js uygulaması
packages/hesap    aidat / gecikme / dağıtım / bakiye motoru + testler
prisma/           şema + seed
docs/             VIZYON, PLAN-DEMO, GOREVLER, KARARLAR, ONAY, BURAK-YAPACAK, spec/, arastirma/, hukuk/
.claude/agents/   ajanlar
.claude/skills/   yetenekler (Burak yenilerini ekler; ajanlar kendi listesindekileri kullanır)
scripts/          drive-sync.sh
demo-dosyalar/    sahte banka ekstresi, fatura görselleri, Yönetimcell örneği
demo-ekran/       QA ekran görüntüleri (Drive 04-Demo'ya gider)
```

## Günlük ritim
Sabah: Müdür (opus) → durum oku, günün 3-5 görevini seç, ajanlara ata
Gün içi: 2 ajan paralel → QA → düzeltme
Akşam: Müdür denetim → arsiv günlük özet + Drive senkronu → Burak'a rapor (yapılan / onay bekleyen / Burak'ın işi)

---

# PROJE ÖZETİ — 2026-12-06 itibarıyla (tek kaynak; ayrıntı için ilgili belgeye bak)

> Bu bölüm 2026-12-06 tarihli durumu özetler. Kararların kaynağı `docs/KARARLAR.md`, görevler `docs/GOREVLER.md`,
> onaylar `docs/ONAY.md`, Burak'ın işleri `docs/BURAK-YAPACAK.md`, devir notu `docs/DEVIR.md`.
> Çelişki görülürse önce `docs/KARARLAR.md` ve `docs/ONAY.md` esas alınır.

## 1. Ürün
- **Ne:** Türkiye'de site/apartman yönetim yazılımı (geçici ad **SiteZeka**, ONAY-01; kesin ad ONAY-28 bekliyor).
- **Hedef:** Yönetimcell'in sadeliği + Apsiyon'un kapsamı + avukat gözüyle KMK/KVKK hukuk derinliği + yapay zekâ;
  yöneticinin ay sonu işini ~1 saate indirmek.
- **Sahip:** Burak (ürün sahibi; kod yazmaz, karar verir).
- **Aşama:** Demo tamamlandı (2026-11-29). V2 (muhasebe, cari, tahsilat, gider, rapor, iletişim simülasyonu, sayaç) ve
  V3 (menü, ödeme bildirimi, KVKK, bilgi bankası, ileri tarihli borç, ödeme talimatı, AI ay sonu paketi) büyük ölçüde bitti.
  **Şu an: Pim 6 pilot** — ilk gerçek site, Pazartesi **2026-12-07** elle kurulum. Demo verisi ve gerçek veri
  aynı kod tabanında ama pilot ortamı `DEMO_MODE=false`.

## 2. Değişmez teknik ve hukuki kurallar
1. **Para = kuruş cinsinden tam sayı (Int) + `decimal.js`.** Float yasak. Yuvarlama ROUND_HALF_UP, kuruşa.
   Toplamlar uygulamada decimal.js ile. (Pilotta PostgreSQL'e geçişte BigInt/Decimal — KARARLAR 2026-11-28.)
2. **Bakiyenin tek doğruluk kaynağı `packages/hesap` → `bakiyeHesapla`.** Başka yerde bakiye hesaplanmaz.
3. **Kayıt silinmez.** Düzeltme = ters fiş / İPTAL / "geri al". Her işlem `DenetimIzi`'ne yazılır.
   Onaylı döneme düzeltme: açık döneme ters+yeni fiş (ONAY-25/26). Onaylı yıl dahil düzeltme yalnız izinli yöneticiyle,
   her değişiklik iz olarak tutulur (ONAY-27).
4. **Hukuki her metin taslaktır:** başında `TASLAK — AVUKAT ONAYI BEKLİYOR`. "Kesin" denmez. Hukuk varsayımları
   onaylı ise ürün varsayılanıdır ama metin yine TASLAK başlıklıdır (KARARLAR 2026-12-04).
5. **Sahte veri / veri minimizasyonu.** Demoda gerçek isim, TCKN, telefon, IBAN yok (belgede IBAN = `________`).
   Tam IBAN hiçbir tabloda tutulmaz, yalnız maske. AI'ya isim gitmez, daire kodu/maskeli veri gider (ONAY-05).
   Pilotta gerçek kişisel veri yalnız pilot sunucuda; sohbete ve repoya yazılmaz.
6. **Dışarı hiçbir şey gitmez.** SMS/e-posta demoda simülasyon (`SIMULE_EDILDI`; asla "gönderildi" yazılmaz).
   Sakin SMS'lerinde tutar/borç/daire/ad yok; yalnız "portalda yeni bilgi var" (ONAY-22).
7. **Sessiz para işlemi yok.** AI ve sistem kendiliğinden tahsilat/mahsup yapmaz; fazla ödeme alacak bakiyesi olarak
   görünür (HS-24). Ödeme bildirimi yalnız yönetici onayıyla tahsilata döner (OdemeBildirimi tablosu, tek yönlü karar).
8. **Demo bugünü sabit:** `DEMO_BUGUN = 2026-11-28` (`packages/hesap/src/demo.ts`). Pilotta gerçek tarih
   (`lib/bugun.ts`, İstanbul saati, DEMO_MODE=false).
9. **Push, para harcayan adım, dışa giden iletişim, fiyat, yeni paket/teknoloji → yalnız Burak onayıyla.**
   Demo döneminde Burak önerileri toplu onayladı (KARARLAR 2026-11-28): Müdür önerdiği seçenekle ilerler, ONAY.md'ye
   "toplu onay" olarak işler; para harcama, dışarı gönderim ve push bu kapsamda değildir.
10. **Hesap varsayımları (ONAY-04/06/07/17/18/24/25, hukuk onaylı 2026-12-04):**
    - Gecikme tazminatı: site ayarı, varsayılan gün bazlı (aylık %5 ÷ 30 × gün). Tam ay yalnız yönetim planı/kurul dayanağıyla.
    - Mahsup varsayılanı: ESKI_BORC_ONCE + TAZMINAT_ONCE. Kuruş artığı: kesri büyük olana; beraberlikte arsa payı büyük,
      sonra A-1 sırası.
    - Bölen 30; dönem sonu yuvarlama; tatil kaydırması yok.
    - "Borç" = vadesi gelmiş; vadesi gelmemiş ayrı "Yaklaşan". Fiş vade tarihinde kesilir.
    - Asistan "3 aydan fazla" = en az 3 aylık vadesi geçmiş açık aidat (≥3).
    - Faturadan tahakkukun vadesi = faturanın son ödeme tarihi; geçmişteyse bugün+15 gün.
    - Genel kurul: çağrı süresi tam 15 gün (tarih farkı ≥16); karar nisabı sıkı model (toplam) ayar ile değişir;
      ikinci toplantıda karar tabanı KATILAN (K-16); oy birimi bağımsız bölüm, paylı bölümde tek oy.
    - Kiracı yalnız anaparadan sorumlu; ihtar eşiği yalnız anapara; ihtar tüm borçlu dairelere çekilebilir.
    - Kat Mülkiyeti Kanunu m.20, m.22 ve işletme projesi madde numaraları **DOĞRULANMADI** (İŞ-07 kapandı ama atıf
      bilgi bankasında "avukata danışın" notuyla kalır).
    - Sayaç/kalorimetre dağıtım oranı varsayılansız; yönetmelik doğrulaması İŞ-10 (pilot öncesi).
11. **Kişisel veri saklama (ONAY-27, hukuk TASLAK):** S-15 kişisel kayıt 10 yıl; S-16 karar+2 yıl sonra maskele;
    S-17 2 yıl (para yetkisi 10 yıl); iş takibi S-18…S-21 (talep kapanış +2 yıl anonim, foto kapanış +90 gün sil,
    olay geçmişi 5 yıl maskeli, gider bağı 10 yıl). KULLANICI gizlilik taahhüdü ilk girişte zorunlu.

## 3. Teknoloji yığını (onaylı: ONAY-02)
- pnpm monorepo · Next.js 15.5 (App Router) · TypeScript · Tailwind · shadcn/ui · Recharts
- SQLite + Prisma 6 (demo ve pilot; pilotta `DATABASE_URL=file:/data/sitezeka.db`); PostgreSQL/Türkiye geçişi kuyrukta
- decimal.js · exceljs (Excel, ONAY-11) · docx (Word taslaklar, ONAY-08) · Vitest (birim) · Playwright (e2e)
- Yazdırılabilir HTML + tarayıcıdan "PDF olarak kaydet" (ayrı PDF paketi yok)
- AI: Claude API; anahtar yoksa `DEMO_MODE` hazır cevaplar (demo bozulmaz). Asistan: araç çağrılı, kural tabanlı niyet.
- Sayfa yükleme: Render ücretsiz plan kısıtı nedeniyle rapor önbelleği (sürümlü, 60 sn), `revalidatePath`,
  `next/link` prefetch kapalı (KARARLAR 2026-12-01, 2026-12-04).
- Pilot barındırma: **Radore Disk-Advance** (2 vCPU / 4 GB / 200 GB NVMe, İstanbul, KDV dahil ~20,40 $/ay,
  hostname `YonetimKulesi`) — sipariş verildi (KARARLAR 2026-12-06). Docker + Caddy (`Dockerfile.pilot`,
  `docker-compose.pilot.yml`, `Caddyfile.pilot`). Yedek: `pnpm pilot:yedek` (VACUUM INTO + gzip + AES-256-GCM,
  30 gün) + uzak kopya kancası.
- Eski demo barındırma: Render (`render.yaml`, `Dockerfile`).

## 4. Klasör ve ajan yapısı
```
apps/web/                         Next.js uygulaması
  src/app/(yonetici)/<ekran>/     Yönetici ekranları (menüdeki sayfalar)
  src/app/(sakin)/sakin/[daire]/  Sakin portalı (daire kodu + OTP; demoda kimlik doğrulama yok)
  src/app/giris/                  Telefon + kod girişi (pilotta kod WhatsApp ile iletilir)
  src/app/api/                    Dosya uçları: aktarim, finans, genel-kurul, hukuk, rapor (xlsx/docx), ay-sonu
  src/lib/veri/<konu>.ts          Veritabanı okuma (sunucu)
  src/lib/veri/<konu>-actions.ts  Yazma işlemleri (server actions; izin kontrolü yetki.ts ile)
  src/lib/db.ts, bugun.ts, format.ts, yetki.ts, yetki-paket.ts, oturum*.ts, middleware.ts
  e2e/*.spec.ts                   Playwright (prova.spec.ts = demo provası)
packages/
  hesap/        Bakiye, gecikme tazminatı, mahsup, dağıtım, tahsilat oranı, sayaç dağıtımı (saf)
  muhasebe/     27 hesaplık site hesap planı, çift taraflı yevmiye, mizan, defterler, src/rapor (13 rapor)
  eslestirme/   Banka eşleştirme (kural + DEMO_MODE AI önerisi)
  asistan/      AI asistan (7 araç, niyet, maskeleme, şablonlar)
  iletisim/     SMS sayma, kitle seçimi, yasaklı ifade denetimi, şablonlar (simülasyon)
  fatura/       Fatura OCR (DEMO_MODE hazır sonuç), dağıtım önizlemesi
  takvim/       Yükümlülük takvimi, aylık eksik listesi
  genel-kurul/  Nisap, oy, toplantı/karar akışı
  aktarim/      Excel/CSV içe-dışa aktarım
prisma/         schema.prisma, migrations/, seed*.ts (demo, finans, hukuk, kvkk, sakin, talimat, yetki), kontrol.ts (K-A…K-G)
scripts/        pilot.sh, pilot-uzak-kopya.sh, *-duman.ts (duman testleri), test-db.ts, drive-sync.sh
docs/           VIZYON, PLAN-DEMO, PLAN-V2, YOL-HARITASI-V3, GOREVLER, KARARLAR, ONAY, BURAK-YAPACAK,
                DEVIR, DEMO-NASIL, DENETIM-*, spec/ (kabul kriterleri), hukuk/ (kurallar, test-senaryolari,
                avukat-sorulari, bilgi-bankasi/, kvkk/), pilot/ (kurulum-adimlari, radore-kurulum-rehberi),
                arastirma/ (rakip raporları, barındırma kıyası), qa/, gunluk/, pazar/, pazarlama/
demo-dosyalar/  Sahte banka ekstresi, fatura görselleri, Yönetimcell örnek dosyası
demo-ekran/     QA ekran görüntüleri
.claude/agents/ mudur (ana oturum, opus), arge, pazarlama, hukuk, backend, frontend, qa (haiku), arsiv (haiku)
.claude/skills/ demo-veri, hesap-motoru, kmk-kurallari, tasarim-sistemi
.claude/settings.json  "agent": "mudur"; push/merge `ask`; `rm -rf` ve force push `deny`
```

Dallar: çalışma dalı `claude/project-thread-3y2mkz`; ana dal `claude/project-thread-geasxu`. Repo: GitHub (özel).
Push: son bilinen durum `4715996` ile GitHub'a gitti (43 commit, e2e 37/37). Sonraki commit'ler (pilot, KY-B, KY-F,
Radore rehberi) yerelde; push Burak onayıyla.

## 5. Veritabanı kurgusu (Prisma şeması, `prisma/schema.prisma`)
- **Multi-tenant hazır:** her tablo `siteId` taşır; servis katmanında site çapraz kontrolü yapılır.
- **Para:** kuruş Int. Bakiye hesaplaması motor (`packages/hesap`) üzerinden; DB bakiyesi = motor bakiyesi (kontrol K-A…K-G).
- **Ana tablo grupları:**
  - Site yapısı: `Site`, `SiteAyar` (gecikme yöntemi, mahsup sırası, tazminat sırası, ayarlar), `Blok`, `Daire`
  - Kişi: `Kisi`, `DaireKisi` (malik/kiracı rolü), `KisiRol`
  - Aidat/tahakkuk: `Kalem`, `Tahakkuk`, `AidatGrubu`, `BorclandirmaIslem`, `BorclandirmaPlan`
  - Tahsilat: `Odeme`, `Mahsup`, `Makbuz`, `OdemeBildirimi` (BEKLIYOR/ONAYLANDI/REDDEDILDI; banka hareketine unique bağ)
  - Banka/kasa: `BankaHareket`, `Hesap` (27 hesap planı), `KasaHesap`, `CariHesap`, `YevmiyeFis`, `YevmiyeSatir`
  - Gider: `Gider`, `GiderDagitim`, `GiderGrubu`, `Tedarikci`, `GiderOdeme`, `HariciGelir`
  - Ödeme talimatı: `BankaTalimati`, `BankaTalimatSatiri` (IBAN yalnız maske)
  - Yükümlülük/takvim: `Yukumluluk`, `YukumlulukKaydi`
  - Genel kurul: `Toplanti`, `GundemMaddesi`, `Katilim`, `Oy`, `Karar`
  - Hukuk: `HukukDosyasi`, `HukukBelgesi`, `IcraDosyasi`, `Avukat`
  - İletişim: `IletisimSablon`, `IletisimGonderim`, `IletisimAlici`, `TaslakMesaj` (asistan taslağı)
  - Sayaç/yakıt: `Sayac`, `SayacOkuma`, `SayacDagitim`
  - KVKK ve sakin portalı: `AydinlatmaOkundu`, `RizaKaydi`, `KvkkBasvuru`, `SakinDavet`, `SiteBelgesi`, `Duyuru`, `GirisKodu`
  - Yetki: `Kullanici`, `KullaniciRol`, `KullaniciIzin`, `Rol` (rol paketi + kişi başı izin anahtarı, ONAY-26)
  - Düzeltme: `DuzeltmeTalebi`; izler: `DenetimIzi`
- **Enum'lar (özet):** GecikmeYontemi, MahsupSirasi, TazminatSirasi, KalemKodu, KayitDurumu, MahsupTuru, DagitimAnahtari
  (ESIT / ARSA_PAYI), GiderDurumu, HareketDurumu, Periyot, YukumlulukTuru, ToplantiTuru, NisapTuru, OyDegeri,
  KararSonucu, FisTuru, FisDurumu, KasaTuru, HesapTuru, BorclandirmaDurumu, SorumluKural, OdemeYontemi,
  BildirimDurumu, SayacTuru, HukukAsama, HukukBelgeTuru, TaslakTur, TaslakKaynak, TaslakDurum, CariTur.
- Değişiklik kuralı: Şema değişikliği = migration + seed + `prisma/kontrol.ts` + ilgili duman testi birlikte.
  Pilot kurulumu `pilot:kur` yalnız boş DB'de çalışır; ikinci kez çalıştırma reddedilir.

## 6. Ekip ve çalışma kuralları (ayrıntı: `.claude/agents/mudur.md`)
- **Müdür (ana oturum, opus):** plan, dağıtım, denetim, commit, Burak'a onay ve iş. Alt ajanın modeli opus'a çevrilmez.
- Alt ajanlar: arge, pazarlama, hukuk, backend, frontend (sonnet); qa, arsiv (haiku). Aynı anda en fazla 2 ajan.
- Her görev: spec önce (`docs/spec/`), Müdür onayı, kod, test, QA, belge. Bitti = kod + test geçti + QA + belge güncel.
- Her görev bitince `/clear`; büyük dosya baştan okutulmaz; uzun web araştırması yok.
- Limit dolarsa: durum `docs/GOREVLER.md` içine yazılır, Burak'a "kaldığımız yer" notu.
- Onay formatı: `[ONAY-xx] Konu | Seçenekler | Önerim | Etki | Son tarih` (ONAY.md).
- Burak işi formatı: `[İŞ-xx] Ne | Neden | Nasıl | Son tarih` (BURAK-YAPACAK.md).

## 7. Tamamlanan büyük kilometre taşları (kısa)
- Aşama 0–3 (demo): spec, hukuk kuralları (K-01..K-22, HS-01..HS-58), hesap motoru, demo verisi, panel, banka
  eşleştirme, yükümlülük takvimi, fatura OCR, genel kurul, asistan, sakin portalı → demo hazır 2026-11-29.
- Aşama 4 (rakip analizi → geliştirme): Yönetimcell, Apartmind, Apartsoft, Biyos envanteri; birleşik matris; PLAN-V2.
- V2 (dalga 1–3): muhasebe çekirdeği, cari, tahsilat/kasa, gider, rapor seti (13 rapor), Excel aktarım, iletişim
  simülasyonu, sayaç/yakıt, kurulum sihirbazı, yaşlandırma.
- V3 (2026-12-04 →): menü (akordeon, 7 renk teması), Ctrl+K ve genel arama, ödeme bildirimi onayı, KVKK,
  bilgi bankası (15 madde, TASLAK, Burak okudu), ileri tarihli borç, ödeme talimatı, AI ay sonu paketi.
- Pilot hazırlık (PIL-A/S/T, KY-B/F, P1-1 sakin portalı v2a): kurulum komutları, yedek/geri yükleme, güvenlik
  başlıkları, CSP nonce, JSON hata kaydı, kullanıcı/yetki ve düzeltme talebi.
- Test durumu: son bilinen e2e 37/37 (push 4715996); birim ve duman testleri yeşil (`pnpm test`).

## 8. KALDIĞIMIZ YER (2026-12-06)
**Yazılım tarafı pilot için hazır.** Açık engeller:
1. **Sunucu:** Radore Disk-Advance sipariş edildi (KARARLAR 2026-12-06). Kurulum ve erişim Burak'ta.
   Pilot kurulumu `./scripts/pilot.sh` tek komut yoluyla (Docker, root cron, Caddy).
2. **Site yapısı (İŞ-13):** Daire listesi, malik/telefon, arsa payları, aidat kuralı, avans kuralı, açılış bakiyesi.
   Kişisel veriler Pazartesi doğrudan pilot sisteme girilir; sohbete/repoya yazılmaz.
3. **KVKK son okuma (İŞ-15):** `docs/hukuk/kvkk/aydinlatma-metni.md` ve `veri-isleyen-sozlesmesi.md`.
4. **Bekleyen onaylar (ONAY.md, ⏳ BURAK):** ONAY-13 (fiyat modeli), ONAY-28–32 (ürün adı, alan adı, tanıtım sayfası,
   rakip adı, ay sonu iddiası), ONAY-36 (platform paneli spec), ONAY-37 (Radore yedek/snapshot), ONAY-38 (uzak yedek kopyası).
   ONAY-35 (Radore Disk-Advance) 2026-12-06'da Burak tarafından onaylandı.
5. **Açık kod işleri (pilottan sonra):** KY-B2 (onaylı yıl uyarısı + gizlilik taahhüdü sunucu kaydı), YK-B (Borç/Yaklaşan
   motoru, ONAY-24/25, HS-51…58), IT iş takibi (ONAY-23), platform paneli (ONAY-36), PostgreSQL/Türkiye geçişi.
   Ayrıca: frontend ekranları KY-F için tamam; kasa/banka açılış bakiyesi için ekran henüz yok (frontend).
6. **Bekleyen Burak işleri:** İŞ-01/02 (Yönetimcell ve banka örnek dosyaları), İŞ-03 (3 hesap elle doğrulama),
   İŞ-04 (repo/Drive/rclone kurulumu), İŞ-05 (demo randevusu), İŞ-06 (rakip derin araştırma), İŞ-09 (hesap planı
   muhasebeci incelemesi), İŞ-10 (kalorimetre yönetmeliği), İŞ-11 (Render yeniden yayın).

**Sonraki adım:** Pazartesi 2026-12-07 pilot kurulumu → PIL-B prova (boş sistem → elle daire/malik → aidat → 2 aylık
avans → mahsup, ONAY-25 S-7) → KY-B2 ve YK-B.

> Bu özet 2026-12-06 durumudur; her büyük karardan sonra güncellenir (Müdür sorumluluğu).
