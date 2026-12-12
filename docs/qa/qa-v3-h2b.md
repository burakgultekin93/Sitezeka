# QA raporu: V3-H2b (KVKK kayıtları backend)

**Özet: 566 test geçti, 0 kaldı, 0 hata (0 kritik)** (paket birim 456 + E2E 110; ayrıca web duman zinciri 8/8). Kapsam: web duman zinciri 8/8, paket birim 456/456, E2E 110/110 (35 dosya), lint ve build temiz, kontrol betiği tamam. Ekran kontrolünde 1 ürün bulgusu (YÜKSEK değil, ORTA) ve birkaç düşük önemli not var. İlk E2E koşusunda 6 test kalmıştı; kök neden ürün kodu değil, koşu sırasında değişen depo ve eski test veritabanıydı (aşağıda). Temiz koşuda hepsi geçti.

Koşu bilgisi: HEAD koşu sırasında 3287fe2 → 18ea355 olarak değişti (P1-1 commit'leri 7a25b87, c9abe77, 18ea355 araya girdi). Nihai sonuçlar 18ea355 üzerinde, taze test DB ile alınmıştır.

## 1. Test ve kontroller

| Kontrol | Sonuç |
|---|---|
| `pnpm --filter web test` (8 duman: v212, v211, p05, f1, p17b, f2, f3, h2b) | 8/8 tamam, çıkış 0 |
| `pnpm -r test` paket birim testleri | 456/456 geçti (aktarim 39, genel-kurul 54, eslestirme 44, hesap 134, iletisim 38, takvim 23, muhasebe 68, fatura 28, asistan 28) |
| `pnpm tsx prisma/kontrol.ts` | TAMAM. 48 daire, 16 gecikmiş, B-7 4.589,78 ₺, B-3 18.241,33 ₺, 120 net 59.697,03 ₺ (500.879,94 − 441.182,91), mizan 2.471.064,85 ₺ dengeli, motor-DB fark 0 |
| Bekleyen ödeme bildirimi | 3 (seed ve kapanış kontrolü, web duman logu) |
| `pnpm test:e2e:izole` (taze DB, 18ea355) | 35/35 dosya yeşil, 110 test geçti, 0 kaldı, 800 sn. v3-h2b.spec.ts 2/2 geçti |
| `pnpm lint` (tsc --noEmit, tüm paketler) | Temiz, çıkış 0 |
| `pnpm build` | Başarılı, çıkış 0 |

Not: Büyük kontrol metni (kontrol.ts) ve duman logları geçici dizinde tutuldu; repoya yazılmadı.

## 2. Düşen testler (ilk E2E koşusu) ve kök neden

İlk koşuda 6 test düştü: v3-h2b.spec.ts:3, v3-h2b.spec.ts:18, v3-h2.spec.ts:17, g27.spec.ts:22, v203.spec.ts:206, prova.spec.ts:73.

| # | Önem | Dosya:satır | Gözlem | Kanıt | Sahibi ajan |
|---|---|---|---|---|---|
| E1 | ORTA (süreç) | scripts/e2e-izole.ts (şablon kurulumu, sablonKur) | Şablon DB, koşu başında eski migrasyon listesiyle kuruldu (sakin_portali_v2a yoktu). Koşu sırasında commit'ler geldi ve sunucu yeni kodu yükledi. Sakin sayfası `main.Duyuru` tablosunu bulamadı, "Bilgileriniz şu an yüklenemedi" hata ekranı çıktı. v3-h2 ve v3-h2b bu yüzden düştü. | Sunucu logu: `The table main.Duyuru does not exist`, kaynak apps/web/src/lib/veri/sakin-belge.ts:63; hata ekranı snapshot'ı test-results/v3-h2b-*/error-context.md | backend / müdür (koşu kuralı) |
| E2 | ORTA (süreç) | g27.spec.ts:12, v203.spec.ts:213, prova.spec.ts:324 | "Demo verisini sıfırla" sonrası "sıfırlandı" bildirimi 60 sn'de gelmedi. Aynı E1 ortamında oluştu. Bu düşüşün kökü ayrıca doğrulanmadı; taze DB ile yeniden koşuda üçü de geçti. | Koşu logu e2e.log (ilk koşu), taze koşu e2e-tam-2.log | arşiv/qa (doğrulama) |

Taze koşuda E1 ve E2 kaynaklı düşüş yok. Önerilen önlem (öneri, düzeltme değil): izole koşudan önce HEAD'i sabitlemek veya koşu sırasında commit'i yasaklamak; şablon DB'yi koşudan hemen önce yeniden kurmak (zaten yapılıyor, ama depo değişimi bunu boşa çıkardı).

Ürün kodunda (v3-h2b) test başarısızlığı yok.

## 3. Ekran kontrolü (1440px ve 390px)

Ekran görüntüleri: /Users/burak/Sitezeka/demo-ekran/v3-h2b/ (12 PNG: sakin-gizlilik-B3/B7, sakin-B3-tam, giris-kvkk-basvuru, ayarlar-kvkk, ayarlar-kvkk-yanit-acik; her biri 1440 ve 390).

Kontrol listesi sonucu:
- B-3 rıza kutusu: işaretli (seed'de R-1 VERILDI). Doğru.
- B-7 rıza kutusu: işaretsiz (kayıt yok). Doğru. Metin: "Rıza verilmedi. Varsayılan budur."
- Okudum düğmesi: B-3 ve B-7'de görünür (18ea355 seed'i B-3 okundu kaydını kaldırdı; beklenen).
- TASLAK şeridi: /giris/kvkk/basvuru ve /ayarlar/kvkk'da görünür. Doğru.
- TCKN: forma TCKN alanı yok (input sayısı 0). Sayfada yalnız "TCKN istenmez" açıklaması var. Doğru.
- Konsol hatası/uyarısı: yok (her iki genişlikte).
- Yatay taşma (390px dahil): yok, 6 sayfa x 2 genişlik.
- Ayarlar KVKK: 30 gün sayaçları ("6 gün kaldı", "25 gün kaldı") tarih hesabıyla tutarlı (demo tarihi 28.11.2026). Rıza istatistiği R-1: 3 aktif, 1 geri alınmış; seed ile birebir. Sahte ad etiketleri "(sahte)" var.

Ürün bulguları:

| # | Önem | Dosya:satır | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| P1 | ORTA | apps/web/src/components/kvkk/basvuru-formu.tsx:23 ve apps/web/src/lib/kvkk-sabit.ts:14 | /giris/kvkk/basvuru: form gönder, onay mesajını oku | Yasal süre bilgisi, avukat teyidi bekleyen bir değer olarak TASLAK/ön koşullu sunulmalı | "En geç … tarihine kadar yanıtlanır" kesin ifadesi gösteriliyor. kvkk-sabit.ts:14 yorumu "DOĞRULANMADI; avukat teyidi" diyor. Form sayfasındaki metinde "(m.13; DOĞRULANMADI)" yazıyor ama onay mesajında yok | hukuk, frontend |
| P2 | ORTA | apps/web/src/lib/veri/kvkk-actions.ts:44 | Oturumsuz, yetkisiz kullanıcı form ile art arda başvuru gönderir | Hız sınırı, CAPTCHA veya kayıt sınırı olmalı (herkese açık uç) | Doğrudan sınır yok; metin uzunluğu dışında koruma yok. Spam ile KvkkBasvuru tablosu şişirilebilir | backend |
| P3 | ORTA | apps/web/src/lib/kvkk.ts:58 (yer tutucu mekanizması) ve KVKK metin kaynakları | /ayarlar/kvkk ve /giris/kvkk/basvuru metinlerini oku | Yer tutucular demo site bilgileriyle dolu olmalı; eksikler gizlenmeli veya "TASLAK" ile işaretli kalmalı | Metinde "____" boşlukları görünüyor: KV-1 "(____; adres: ____)", KV-6 "Bu form, ____ (kayıtlı e-posta)…". Sayfa başlığı "yer tutucular doldurulur" diyor; kısmen çelişiyor | hukuk, frontend |
| P4 | DÜŞÜK | apps/web/src/components/kvkk/basvuru-formu.tsx:30 | 390px'te "Talep türü" açılır listesini incele | Seçilen metin tam okunmalı | Seçili metin kesiliyor ("…öğrenmek / bilgi") | frontend |
| P5 | DÜŞÜK | apps/web/src/lib/veri/kvkk.ts:97 (basvuruOlustur varsayılanı BUGUN) | Başvuru alınma/son tarih | Demo dışında gerçek tarih kullanılmalı | Varsayılan demo tarihi (BUGUN). Demo için kabul edilebilir; gerçek kullanım öncesi kaldırılmalı | backend |

Gerçek kişisel veri: yok. Seed'deki başvuru sahipleri "Demo Sakin Ayşe (sahte)" ve "Demo Sakin Veli (sahte)" olarak etiketli. Kişi adları, TCKN, telefon ve IBAN kontrol edilen ekranlarda görünmedi.

## 4. Vay-be puanı: /ayarlar/kvkk

**4 / 5.** Tek sayfada TASLAK şeridi, sol metin listesi, rıza istatistiği ve başvuru sayaçları birbirinden net ayrılmış; yönetici 30 gün kalanını ve şablonla yanıtlamayı tek bakışta görüyor. Puanı 5'e çıkarmayan şey, metinlerde kalan "____" boşlukları (P3) ve yanıt alanının serbest metin olması.

## 5. Kurallar ve yan etkiler

- Kod düzeltilmedi, testler değiştirilmedi. Commit yapılmadı.
- Test koşusunun değiştirdiği izlenen dosyalar `git checkout --` ile geri alındı: apps/web/tsconfig.json, apps/web/e2e/ornek/daireler.xlsx, demo-ekran/prova/sonuc.json.
- Geçici QA veritabanı ve ekran betiği proje dışı geçici dizinde; QA dev sunucusu (port 3102) kapatıldı.
- Yeni dosyalar: demo-ekran/v3-h2b/ (12 PNG) ve bu rapor. Son `git status`: yalnız `?? demo-ekran/v3-h2b/`, `?? .tmp-bundle/` (önceden vardı).
