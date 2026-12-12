# QA DA-1 — Daireler ekranı (m², hisse, malik/kiracı, yönetici düzenlemesi)

Tarih: 2026-12-11 · QA: qa ajanı · Kod değiştirilmedi.

**Özet: DA-1 kapsamı GEÇTİ (koşullu). Tam e2e paketi KALDI: 2 dosya (4 test), DA-1 ile ilgisi görünmüyor.**

## 1. Komut sonuçları

| Komut | Sonuç |
|---|---|
| `pnpm test` (kök), 1. koşu | KALDI: `scripts/b6-duman.ts` "bozuk etiket/veri" ERR_ASSERTION. Zincir orada durdu; sonraki betikler (b7 … da1-duman) koşmadı. |
| `pnpm test` (kök), 2. koşu | GEÇTİ, çıkış 0. da1-duman dahil "DA1-DUMAN TAMAM". |
| `scripts/b6-duman.ts` tek başına | GEÇTİ (çıkış 0). Flake, bkz. aşağı. |
| `scripts/da1-duman.ts` tek başına | GEÇTİ ("DA1-DUMAN TAMAM"). 8 bölüm: izin, m² güncelleme, hisse uyarısı (engellemez), malik değişimi, kiracı, yetkisiz rol reddi, başka site reddi, hissedarlı bölüm. |
| `cd apps/web && npx tsc --noEmit` | GEÇTİ, çıkış 0 |
| `cd apps/web && pnpm build` | GEÇTİ, çıkış 0 |
| `pnpm test:e2e:izole` (tam paket), 1. deneme | Hatalı çağrı: `apps/web` içinden çalıştırıldı, betik kökte tanımlı ("Command not found"). Test sonucu değil. |
| `pnpm test:e2e:izole` (tam paket), 2. deneme (kökten) | 54/56 dosya yeşil. Düşen: `anasayfa.spec.ts`, `web2-tanitim.spec.ts`. DA-1 spec'i (`da1-daire-duzenle.spec.ts`) 4/4 geçti. |
| `pnpm test:e2e:izole anasayfa web2-tanitim` (izole tekrar) | 8 test geçti (anasayfa dahil). web2-tanitim 4 test kırık, 2 geçti. |

## 2. Kırılanlar ve olası neden

| # | Önem | Dosya / test | Gözlem | Olası neden | DA-1 ile ilişki |
|---|---|---|---|---|---|
| E1 | ORTA | `scripts/b6-duman.ts` (TOTP şifreli sır, "bozuk etiket/veri") | 1. koşuda kırıldı, tekrar koşularda geçti. Beklenen `null`, gelen gerçek sır. | Test son karakteri `A`↔`B` ile değiştiriyor. Base64'te 16 baytlık etiketin son karakteri 2 veri biti + 4 dolgu biti taşır. `A`/`B` yalnız dolgu bitlerini değiştirdiği için çözme başarılı olabilir. Son karakter A veya B iken ~%3 olasılıkla düşer. Hipotez, kod okunarak çıkarıldı; deneysel olarak doğrulanmadı. | Yok |
| E2 | DÜŞÜK | `anasayfa.spec.ts` (tam paket) | Tam pakette "Düşen" listesinde; Playwright düzeyinde hata satırı yok. İzole koşuda 8/8 geçti. | Tam paketteki kaynak/zamanlama yarışı (flake) olası. Doğrulanmadı. | Yok. Spec "Sakin" başlığına bakmıyor; yalnız menü adı "Daireler ve Sakinler" (değişmemiş). |
| E3 | YÜKSEK (genel e2e için) | `web2-tanitim.spec.ts` 4 test: "kök alan" (beklenen 200, gelen 307), "hero düğmesi" (/kayit bekleniyor, /giris geldi), "kayıt doğrulama" (hero düğmesi bulunamadı, hidrasyon zaman aşımı), "e-posta giriş" (/api/kayit 403, beklenen 200) | İzole koşuda da 4/4 kırık; tutarlı. | Kök adresin yönlendirmesi, kayıt kapısı (ACIK_KAYIT benzeri) veya ortam ayarı ile ilgili görünüyor. Neden doğrulanmadı. | DA-1 dosyaları (daireler sayfası, daire-actions, yetki-paket) bu akışa girmiyor. Önceki turda 169 yeşil idi; bu tur ile arasındaki farkın kaynağı bu raporda kesinleşmedi. Commit geçmişinde middleware/kayıt değişiklikleri var (`76f469a`, `220dc08`, `e6dc853`). Hangi commit'in kırdığı ayrıca bisect edilmeli. |

## 3. Ekran kontrolü (demo-ekran/)

- **da1-masaustu.png (1440px):** Temiz. Kırmızı hata balonu yok. Üst özet ("Toplam alan 4.767 m²", "Hisse toplamı 12.000 / 12.000"), Malik ve Kiracı sütunları, Durum ve Güncel borç okunuyor. Türkçe karakterler doğru görünüyor (Ateşoğlu, Kocabaş, Erdoğmuş, Güneşli). Düzenle, cüzdan ve göz ikonları hizalı. Tutarlar `1.868,32 ₺` biçiminde.
- **da1-mobil.png (390px):** Sayfa taşması yok (başlık, butonlar, özet kutusu ekrana sığıyor). Tablo yatay kaydırmalı, son sütunlar (Güncel borç, işlemler) ekran dışında kalıyor. Malik adları kesilmiş ("Derya Mutlu,...", "Mustafa Pa..."). Kiracı satırın altında "kiracı: Rabia ..." olarak kesilmiş. Okunabilirlik sınırlı. Düzenleme erişimi için satır sonuna inmek gerekiyor; DA-1 e2e "Düzenle erişilebilir" kontrolü geçti.
- **da1-hissedar.png (A-14 düzenle modalı):** Metinler okunuyor, kırmızı balon yok. Alan (m²), Hisse (pay) ve Payda girişleri modal içerik alanının sağ kenarından taşmış görünüyor. Payda kutusunun sağ kenarlığı görünmüyor (DÜŞÜK, görsel; piksel düzeyinde doğrulanmalı). Hissedar listesi Değiştir/Çıkar düğmeleri ile düzgün. Hissedar adları ("Hisse62647 Bir", "Ek62647 Iki") test üretimi sahte isimler; zararsız ama demo-ekran'a test artığı olarak düşmüş.
- **da1-masaustu-duzenle.png, da1-masaustu-duzenlenmis.png:** Bu turda incelenmedi (kapsam dışı).

## 4. Bulgular (DA-1 kapsamı)

| # | Önem | Ekran/Dosya | Adımlar | Beklenen | Gerçekleşen | Sahibi ajan |
|---|---|---|---|---|---|---|
| D1 | DÜŞÜK | demo-ekran/da1-hissedar.png, modal | A-14 düzenle aç, ekranı incele | Girişler içerik alanı içinde | Payda girişinin sağ kenarı içerik alanı dışına taşmış görünüyor | frontend |
| D2 | DÜŞÜK | demo-ekran/da1-mobil.png, tablo | 390px, daireler | Malik adı okunabilir | Malik adı kesiliyor, Güncel borç sütunu ekran dışında (yatay kaydırma) | frontend |
| D3 | DÜŞÜK | demo-ekran/da1-hissedar.png | — | Yalnız sahte veri | Test üretimi isimler ekran görüntüsünde | qa |

## 5. Öneri

- **DA-1 (daireler ekranı, m²/hisse/malik/kiracı/düzenleme): GEÇTİ.** Birim/duman, tip kontrolü, derleme ve DA-1 e2e 4/4 yeşil. Görsel bulgular D1–D2 düşük önemli.
- **Genel e2e: KALDI.** `web2-tanitim.spec.ts` (4 test) tutarlı kırık. DA-1 ile ilgisi görünmüyor; kök neden ayrıca bulunmalı. E1 (b6 flake) ve E2 (anasayfa flake) izlenmeli.
- Ön koşul: Genel "bitti" kararı Müdür'de. Bu rapor tek başına bitti onayı değildir.
