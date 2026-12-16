# QA V3 son regresyon turu: 2026-12-04

**Özet:** Geliştirme modu (`test:e2e:izole`): 98 test geçti, 6 kaldı (5 kalıcı hata, 1 flaky); üretim modu (`--uretim`): 104 test geçti, 0 kaldı. Birim testleri, lint ve build geçti. Hata: 5 (0 kritik). Dal: claude/project-thread-3y2mkz, commit 22af3ad sonrası (c56162f üzerinde).

## Yöntem ve ortam notları

- Dal: `claude/project-thread-3y2mkz`. Kod değiştirilmedi.
- Port 3101 boş değildi. PID 98160 (`next-server`, 19:45 başlamış, `prisma/e2e.db` ve `apps/web/.next-e2e` açık) canlı ve HTTP 200 veriyor. Sahibi bilinmiyor, öldürülmedi. Standart `pnpm test:e2e:izole` bu DB'yi silip yeniden yazdığı için çalıştırılmadı. Yerine `scripts/e2e-izole.ts` birebir kopyalanıp yalnız DB adı (`prisma/qa-v3-son.db`), dist klasörü (`.next-v3son`) ve port (`PORT=3111`) değiştirilerek koşuldu. Kopya Müdür'ün izni olmadan kaynak olarak değil, geçici script olarak `scratchpad` altında duruyor.
- Bayrak adı doğrulandı: `scripts/e2e-izole.ts` içinde `--uretim` (`process.argv.includes("--uretim")`).
- Müdür'ün "3101 serbest" bilgisi yanlış çıktı. Bu bilgiye dayanan ortam varsayımı düzeltilmeli.

## Komut sonuçları

| Komut | Sonuç |
|---|---|
| `pnpm test` | Çıkış 0. Tüm paketler geçti (aktarim 39, eslestirme 44, genel-kurul 54, hesap 134, iletisim 38, takvim 23, muhasebe 68, fatura 28, asistan 28, apps/web duman betikleri "DUMAN TAMAM"). Kalan yok. |
| `pnpm lint` | Çıkış 0. Tüm paketlerde `tsc --noEmit` temiz. |
| `pnpm build` | Çıkış 0. Hata/uyarı yok. |
| `pnpm test:e2e:izole` (dev, kopya script) | 28/33 dosya yeşil. Geçen 98, kalan 6 test. Düşen: anasayfa, g32, g33, ux-menu, v3-h2. |
| `pnpm test:e2e:izole --uretim` (kopya script) | 33/33 dosya yeşil. 104/104 test geçti, 0 kalan. Süre 310 sn. |

## Dosya bazında e2e (geliştirme modu, ilk koşu)

| Dosya | Durum | Not |
|---|---|---|
| anasayfa.spec.ts | KALDI (1 test: "menüden gezinme") | Tekrarda da kaldı |
| g32.spec.ts | KALDI (1 test: "asistan mobil + panel kısayolu") | Tekrarda da kaldı |
| g33.spec.ts | KALDI (1 test: sakin portalı) | Tekrarda GEÇTİ, flaky |
| prova.spec.ts | GEÇTİ | Dev ve üretimde geçti |
| ux-menu.spec.ts | KALDI (1 test: mobil 375px menü) | Tekrarda da kaldı |
| v3-h2.spec.ts | KALDI (2 test) | Tekrarda da kaldı |
| Diğer 28 dosya | GEÇTİ | |

Tekrar koşusu (5 dosya tek başına, yeni sunucu ve taze DB): 1/5 dosya yeşil. Kalıcı hata: 5 test. Flaky: g33.

Üretim modunda anasayfa, g32, g33, prova, ux-menu ve v3-h2 dahil tüm dosyalar geçti.

## Yanıt: frontend'in düşme nedeni hipotezi

Hipotez ("D4 yarım kalmış olabilir") bu koşularla desteklenmedi. Düşmeler yalnız `next dev` modunda tekrar ediyor. D4'ün değiştirdiği üretim yolunda (`next build` + `next start`) bu dört dosyanın hepsi geçiyor. Hatalar "bayat veri" değil, dev modunda eksik öğe (element not found) biçiminde. Hata tipleri bayat veriye işaret etmiyor.

## Hata tablosu

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| 1 | YÜKSEK | `apps/web/e2e/anasayfa.spec.ts:13` "menüden gezinme" (dev) | `/panel` > menü Daireler > B Blok > B-12 bakiyesi > sekme "Birleşik" > "Toplam güncel borç" | Metin görünür | `getByText('Toplam güncel borç')` 20 sn içinde bulunamadı (iki koşuda da). İlk satır: `Error: expect(locator).toBeVisible() failed` | frontend (test ortamı, dev modu) |
| 2 | YÜKSEK | `apps/web/e2e/g32.spec.ts:50` "asistan mobil + panel kısayolu" (dev) | 390px, `/panel` > "AI Asistana sor" > "B blokta 3 aydan fazla..." | 4 taslak kartı (`taslak-karti`) | 0 kart (24 deneme, 10 sn). İlk satır: `Error: expect(locator).toHaveCount(expected) failed` | frontend |
| 3 | YÜKSEK | `apps/web/e2e/v3-h2.spec.ts:6` "aydınlatma bağlantısı metni açar" (dev) | `/giris` > `giris-aydinlatma` > `yardim-ac` tıkla | `yardim-paneli` görünür | Dialog "hidden" kaldı, tıklama açmadı. İlk satır: `Error: expect(locator).toBeVisible() failed` | frontend |
| 4 | YÜKSEK | `apps/web/e2e/v3-h2.spec.ts:29` "Ayarlar > KVKK" (dev) | `/ayarlar/kvkk` > `yardim-ac` > panelde "KVKK" başlığı | Başlık görünür | Başlık bulunamadı. Dialog açılmadığı için aynı kök neden (3 ile aynı) olabilir. İlk satır: `Error: expect(locator).toBeVisible() failed` | frontend |
| 5 | ORTA | `apps/web/e2e/ux-menu.spec.ts:76` "mobil (375px) hamburger" (dev) | 375px, `/panel` > "Menüyü aç" | `mobil-menu` görünür | Menü açılmadı. İlk satır: `Error: expect(locator).toBeVisible() failed`. Şüphe: üst çubuktaki P0-3 değişikliği (acc8e66) menü düğmesini örtüyor olabilir. Doğrulanmadı. | frontend |
| 6 | DÜŞÜK | `apps/web/e2e/g33.spec.ts:6` sakin portalı (dev) | `/sakin/B-7` > `guncel-borc` "4.589,78 ₺" | Metin görünür | İlk koşuda bulunamadı, tekrarda geçti. Flaky (zamanlama/derleme). | qa (izleme) |

Notlar:
- Hata 1–4 yalnız dev modunda; üretim modunda geçiyor. Varsayılan `pnpm test:e2e:izole` komutu dev modunda çalıştığı için kırmızı. Üretim sonucu nedeniyle ürün etkisi düşük olabilir, ancak test paketi güvenilir değil. Önerim: dev modu sunucusunun ilk etkileşim öncesi hidrasyon beklemesi eklenmesi ya da varsayılanın üretim olması. Karar frontend ve Müdür'de.
- Hata 5 ve 6 için üretim geçişi doğrulandı (5 üretimde geçti). 5 için dev bağlamında ürün etkisi var mı belirsiz; frontend'in P0-3 üst çubuğunu 375px'te kontrol etmesi öneriliyor.

## Üretim gezinme süresi (5 sayfa, prefetch kapalı, 1440x900)

Ölçüm: `next start` (üretim derlemesi), panel > Daireler > Tahsilat > Raporlar > Giderler. İki tur. "tam" değeri `networkidle` beklemesini de içerir.

| Geçiş | Tur 1 URL / H1 / tam (ms) | Tur 2 URL / H1 / tam (ms) |
|---|---|---|
| Panel > Daireler | 144 / 156 / 639 | 115 / 128 / 617 |
| Daireler > Tahsilat | 91 / 100 / 592 | 74 / 84 / 574 |
| Tahsilat > Raporlar | 76 / 86 / 578 | 60 / 72 / 561 |
| Raporlar > Giderler | 56 / 65 / 556 | 52 / 62 / 549 |

Sonuç: Tüm gezinmeler 1 saniyenin altında. En yavaş tam gezinme 639 ms. Prefetch kapalı olmasına rağmen her gezinme 1 sn sınırının çok altında.

## Ekran görüntüleri (demo-ekran/v3-qa, güncel 19:39)

| Görüntü | Puan (1-5) | Gözlem |
|---|---|---|
| ileri-tarihli.png | 4 | Özet kartlar (Önümüzdeki 30 gün, Kesin toplam 0,00 ₺, Tahmin toplamı 355.350,00 ₺) ve tablo toplamı (55.350,00 ₺) tutarlı. Kesin/Tahmin ayrımı net. Ay sütunları yatay kaydırılıyor, kenar kesik. Taşma yok. |
| ayarlar-kvkk.png | 4 | TASLAK bandı, 7 metin listesi, okuma süreleri, kurumsal tablolar, tipografi temiz. Metinde sahte veri (Kalevar Demo Sitesi). Gerçek kişisel veri görülmedi. Son tablo satırı kesik görünüyor (küçük). |
| talimat-detay-mobil.png | 3 | 390px'te IBAN sütunu kesik ("TR** **** ****..."). Kaydırma ipucu yok. Maskeleme doğru (gerçek IBAN yok). Düğmeler sığıyor, "Ödendi" düğmesi sıkışık. |

## Mobil ve Türkçe kontrol

- Görüntülerde Türkçe karakterler (ı, İ, ş, ğ, ç, ö, ü) doğru görünüyor.
- Görüntülerde tutar formatı (1.234,56 ₺) doğru. Negatif bakiye bu görüntülerde yok.
- Gerçek kişisel veri (TCKN, IBAN, telefon, ad) görülmedi.

## Temizlik

- `git checkout --` ile geri alındı: `apps/web/e2e/ornek/daireler.xlsx`, `apps/web/tsconfig.json`, `demo-ekran/prova/sonuc.json` (son ikisi test/derleme tarafından değiştirilmişti).
- Kalan `git status`: yalnız önceden var olan untracked klasörler (`.tmp-bundle/`, `apps/web/private/`, `.next-*`).
- Kendi başlattığım 3121 sunucusu kapatıldı. Kendi kopya DB'm silindi.
- Kalan artifact (benim): `apps/web/.next-v3son/` (untracked build çıktısı) ve `prisma/qa-v3-son-sablon.db` (gitignore'lu). Silme komutu izin reddedildiği için bırakıldı; Müdür veya arşiv silebilir.
- Dikkat: PID 98160 (port 3101) hâlâ çalışıyor. Sahibi bilinmiyor; kapatılmadı.

## Önerilen aksiyonlar (karar Müdür'de)

1. Frontend: dev modu e2e kırmızılarını (anasayfa, g32, v3-h2, ux-menu) incele. Hidrasyon beklemesi veya varsayılanı üretim yapma önerisi.
2. Frontend: 375px üst çubukta menü düğmesi çakışmasını P0-3 sonrası kontrol et.
3. Müdür: port 3101'deki canlı süreç (PID 98160) kime ait, neden açık? Kapatma kararı Müdür'de.
4. Müdür: ortam notu, "3101 serbest" varsayımı düzeltilsin. QA koşusu için ayrı port ve DB kullanılmalı.
