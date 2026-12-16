# Ticari Sürüm (Doku Yönetim) — Satışa Hazır Ürün Spec'i

TASLAK SPEC — Müdür/Burak onayı bekliyor. Hukuki/vergi atıflar DOĞRULANMADI (hukuk ajanı + avukat + muhasebeci).
Kaynaklar: docs/spec/platform-paneli.md (ONAY-36), docs/spec/kullanici-yetki.md, docs/pazarlama/fiyat-planlari.md (ONAY-13), tanitim-sitesi.md.

## Amaç
Bir site yöneticisi kendi başına: tanıtım sayfasını görsün, kayıt olsun, sitesini kursun, 30 gün denesin, havale ile ücretli plana geçsin. Burak (platform sahibi) tüm üyeleri tek ekranda görsün ve elle yönetsin. Gerçek ödeme/SMS/e-posta servisi F1'de YOK.

## Kullanıcı hikâyeleri
- Yönetici: e-posta + şifre ile kaydolur, sihirbazla sitesini kurar, üstte "Hayatpark Konakları" (site adı) görür, 30 gün her şeyi dener.
- Yönetici: deneme bitince veriyi kaybetmeden salt-okunur kalır; havale yapıp bildirir, Burak aktive eder.
- Burak: /platform'dan kaç site, kaç gündür üye, deneme mi ücretli mi görür; elle aktive/uzat/askıya alır.

## 1. Kapsam ve fazlar
**F1 (para/dış servis gerektirmez, yeni paket yok):**
1. Karşılama/tanıtım sayfası (/) + giriş (/giris) + kayıt (/kayit). Tanıtım metni tanitim-sitesi.md'den; fiyat sayfada "Fiyatlar" bölümü (ONAY-13 sonrası, yoksa "Teklif al").
2. E-posta + şifre kimliği (Node `crypto.scrypt`, tuz + sabit süreli karşılaştırma). Pilot telefon+kod girişi korunur.
3. Web kurulum sihirbazının kayıt akışına bağlanması (CLI soruları web adımı olur; mevcut `kurulum-cekirdek.ts` yeniden kullanılır, ikinci mantık yazılmaz).
4. Abonelik: DENEME(30 gün) → SURESI_DOLDU (salt-okunur) → AKTIF / IPTAL / ASKIDA.
5. Havale/EFT ödeme bildirimi + platform yöneticisi elle aktive eder.
6. Site profili: unvan, VKN, vergi dairesi, site banka IBAN'ı, adres, logo (opsiyonel).
7. Platform paneli v1 (/platform).
8. Üst çubukta site adı + logo; giriş/kayıt/panel/yazdırma başlıklarında marka logosu.

**F2 (onay/para gerekir):** kartla ödeme (iyzico/PayTR), e-posta doğrulama + şifre sıfırlama e-postası (SMTP/servis), SMS sağlayıcı, e-Fatura/e-Arşiv entegratörü, PostgreSQL/Türkiye geçişi, TOTP dışı 2FA servisleri, durum sayfası servisi.
F1'de e-posta yok: şifre sıfırlama = Burak'ın /platform'dan "tek kullanımlık sıfırlama bağlantısı üret, elle ilet" (AÇIK SORU: yeterli mi? ilk 10 müşteri için kabul edilebilir).

## 2. Veri modeli taslağı
Kural: her site tablosunda `siteId`. **İstisna (platform tabloları siteId'siz, açıkça):** `PlatformYonetici`, `Plan`, `PlanFiyat`, `PlatformIzi`, `Hesap` (müşteri hesabı). Bunlara site sorgularından erişilmez; yalnız `lib/platform/` okur. `Abonelik`, `OdemeKaydi`, `FaturaBilgisi` siteId taşır.
- **Hesap (yeni, müşteri):** id, eposta (unique, küçük harf), sifreOzeti, sifreTuzu, ad, telefon?, olusturma, sonGiris, durum. Bir Hesap birden çok Site sahibi olabilir (SiteUyelik: hesapId, siteId, rol=YONETICI). AÇIK SORU: mevcut `Kullanici` tablosuna eposta/sifreOzeti eklemek mi (basit) yoksa ayrı Hesap mı? Öneri: **Kullanici'ya ekle** (eposta?, sifreOzeti?, sifreTuzu?, sonGiris); çoklu site = aynı Kullanici'nın birden çok KullaniciRol(siteId) kaydı. Yeni tablo gerekmez.
- **Site (+alanlar):** vkn?, vergiDairesi?, unvan?, adres?, il, ilce, logoYol?, odemeIban? (bkz. bölüm 5), durum (KURULUYOR|AKTIF|ASKIDA), kurulusTarihi, pilot (bool).
- **Abonelik:** siteId, planKodu, donem (AYLIK|YILLIK), durum (DENEME|AKTIF|SURESI_DOLDU|ASKIDA|IPTAL), denemeBaslangic, denemeBitis, donemBaslangic, donemBitis, daireSayisiFiyatlanan, notPlatform?.
- **Plan / PlanFiyat (platform, yapılandırılabilir):** Plan(kod, ad, aktif, ozellikJson); PlanFiyat(planKodu, donem, daireBasiKurus, tabanKurus, kademeJson[{ustDaire, indirimYuzde}], gecerlilikBaslangic). Kodda sabit fiyat YOK; fiyat değişimi yeni satır (eski abonelik kendi kilitli fiyatını saklar: `Abonelik.fiyatKilidiJson`).
- **OdemeKaydi:** siteId, abonelikId, tutarKurus (Int), kdvKurus, yontem (HAVALE|KART_F2), bildirimTarihi, havaleTarihi, aciklamaKodu, durum (BEKLIYOR|ONAYLANDI|REDDEDILDI), onaylayan, onayTarihi. (Mevcut OdemeBildirimi sakin tahsilatıdır; KARIŞTIRMA.)
- **FaturaBilgisi:** siteId, unvan, vkn, vergiDairesi, adres, eposta (platformun müşteriye keseceği fatura için; Site profiliyle aynı kaynak olabilir). Fatura belgesi F1'de platform dışında kesilir (muhasebeci); `OdemeKaydi.faturaNo` elle girilir.
- **PlatformYonetici:** kullaniciId (unique), aktif, totpSir? (şifreli). Tek kişi. Site izni vermez (platform-paneli.md ile aynı).
- **PlatformIzi:** zaman, platformKullaniciId, eylem, hedefSiteId?, neden. DenetimIzi'nden ayrı.
- **KayitDenemesi (kötüye kullanım):** eposta özeti, ipOzeti, zaman, sonuc (hız sınırı + günlük sayaç).
Para = kuruş Int; toplam decimal.js; KDV oranı ayardan (TAHMİN %20, muhasebeci teyit).

## 3. Akışlar
**A. Kayıt → panel:** / → "Ücretsiz dene" → /kayit (ad, e-posta, şifre ×2, KVKK aydınlatma + kullanım koşulları onay kutusu, kutu işaretlenmeden devam yok) → Hesap oluşur, oturum açılır → /kurulum sihirbazı: (1) site adı, il/ilçe (2) blok/daire sayısı + daire listesi (elle ya da Excel şablon) (3) aidat tutarı/kuralı (4) site profili: unvan, VKN, vergi dairesi, IBAN, adres, logo (atlanabilir) (5) özet + onay → `kurulumCekirdek` Site+YONETICI+Abonelik(DENEME, bitiş=bugün+30) → panel; üstte site adı + logo + "Deneme: 30 gün kaldı".
**B. Deneme bandı:** kalan ≤7, ≤3, ≤1 gün: üst bant (sarı/turuncu/kırmızı) + "Ücretli plana geç". Gün sayımı gerçek tarihle (İstanbul saati, `lib/bugun.ts`).
**C. Süre doldu:** durum SURESI_DOLDU, kural: yazma işlemleri (server actions) reddedilir, okuma + dışa aktarım (Excel/raporlar/belgeler, KVKK taşınabilirlik) AÇIK; sakin portalı salt-okunur bilgi; giriş açık. Ödeme ekranı: plan seçimi, hesaplanan tutar, havale bilgileri (Burak'ın IBAN'ı + açıklama kodu `DY-<siteKod>`), "Ödemeyi bildir" formu (tarih, tutar, dekont no) → OdemeKaydi BEKLIYOR. Verinin silinmesi: süre dolduktan **90 gün** sonra bile OTOMATİK silinmez; silme yalnız yazılı talep (AÇIK SORU: saklama süresi, hukuk).
**D. Aktivasyon:** Burak /platform'da bildirimi görür, banka hesabından teyit eder, "Onayla (dönem: 1 ay/1 yıl)" → Abonelik AKTIF, donemBitis hesaplanır; PlatformIzi yazılır. Reddet = neden zorunlu. Aktif dönem bitince 7 gün "ödeme bekleniyor" ek süresi sonra SURESI_DOLDU.
**E. Yeni site ekleme:** panelde üstteki site seçici → "Yeni site ekle". Yeni site yine 30 gün denemeli mi? Öneri: **hesap başına yalnız ilk site denemeli; ek site deneme yok, kuruluşta plan + ödeme bildirimi şart** (kuruluş sırasında DENEME değil KURULUYOR/ödeme bekliyor; kötüye kullanım önlemi). Ek site daire fiyatı ONAY-13 kademesinde "toplam daire" ile hesaplanır (Yönetim Firması paketi dışında kademe site bazlıdır — AÇIK SORU).
**F. Pilot (Pim 6):** `Site.pilot=true`; abonelik "PILOT/ücretsiz" (durum AKTIF, planKodu PILOT, bitiş yok); salt-okunura düşmez. Mevcut telefon+kod girişi korunur; e-posta + şifre ayrıca tanımlanabilir (profilden). Platform panelinde rozet "pilot". Pilot kurulumu bu kurulumla aynı DB ise doğrudan görünür; ayrı DB ise platform-paneli.md "harici kurulum" satırı (AÇIK SORU: Pim 6 aynı kurulumda mı? Görev tanımı 1 site/125 daire diyor; teyit gerek).
**G. Giriş:** /giris iki sekme: "E-posta ile" / "Telefon + kod (pilot sakin/yönetici)". Çıkış, "şifremi unuttum" (F1 = elle sıfırlama bağlantısı, bkz. fazlar).

## 4. ERISIM_SIFRE kapısı ve güvenlik
- Mevcut: tüm siteye temel kapı. Herkese açık kayıt için kapı **yalnız ziyaretçi yollarında** kalkar: `/`, `/giris`, `/kayit`, `/fiyat`, `/yasal/*`, statik, `/api/kayit`, `/api/giris`. Diğer yollar oturum ister; `/platform` oturum + PlatformYonetici ister. Kapı bir ortam bayrağıyla (`ERISIM_SIFRE_KAPI=ac|kapat`) açılıp kapatılır; kapatma Burak'ın kararıdır (ONAY maddesi 1).
- Yedek: lansman öncesi "davetli kayıt" modu (kayıt yalnız davet kodu ile) — kapıyı hemen kaldırmadan 5-10 siteyle başlamak için güvenli yol (öneri).
- Hız sınırı (bellek içi + DB sayaç; tek sunucu): giriş 5 deneme/15 dk per e-posta ve 20/saat per IP; kayıt 3/saat per IP, 1 hesap per e-posta; başarısız girişte sabit süreli yanıt (kullanıcı varlığı sızdırılmaz); kademeli bekleme.
- Şifre: ≥10 karakter, sık kullanılan şifre listesi (küçük gömülü liste), harf+rakam; scrypt (N=2^15, r=8, p=1), tuz per kullanıcı.
- Oturum: imzalı HttpOnly + Secure + SameSite=Lax çerez; 12 saat mutlak, 30 gün "beni hatırla" yok (F1); yeni girişte eski oturum iptal seçeneği; platform oturumu ayrı çerez + ayrı anahtar, 30 dk hareketsizlik/8 saat.
- Bot önlemi: gizli alan (honeypot) + zaman kontrolü; CAPTCHA servisi F2.
- Riskler: (1) E-posta doğrulaması yok: sahte/yanlış e-postayla kayıt, şifre sıfırlama kanalı yok → F1 kabul, F2'de zorunlu. (2) Tek sunucuda DoS/spam: kayıt sınırı + Caddy hız sınırı. (3) Çok kiracılı sızıntı: her sorguda siteId kontrolü; çapraz site testi zorunlu. (4) Yedek, şifre özetlerini içerir (AES-256-GCM şifreli, mevcut). (5) Sahte ödeme bildirimi: aktivasyon yalnız Burak banka teyidiyle. (6) Kapı kalkınca bot/tarayıcı yükü: günlük kayıt tavanı ayarı.
- Platform yöneticisi için TOTP (Node crypto ile RFC 6238; yeni paket yok) F1 son görev, ilk günden önerilir.

## 5. IBAN kuralı (karar gerekli)
Proje kuralı: kişisel IBAN tam saklanmaz, yalnız maske. Ama sakinlere "aidatı şu hesaba yatırın" göstermek için **site/yönetim tüzel IBAN'ı** tam görünmelidir (zaten sakin ödeme bilgisi, gizli değildir). Öneri: ayrım — `Site.odemeIban` = **kuruluşa (site yönetimi/tüzel kişi) ait** IBAN, tam saklanır (uygulamada şifreli kolon, yedek şifreli), TR checksum doğrulaması (mod 97), yönetici ve platform görür, sakin portalında/makbuzda gösterilir; **kişilere ait IBAN (malik, tedarikçi kişi, talimat satırı) kuralı aynen kalır: yalnız maske.** Risk: yönetici kişisel IBAN'ını "site IBAN'ı" diye girebilir (formda uyarı: "Hesap adı site/yönetim kuruluna ait olmalı" + hesap sahibi unvanı alanı zorunlu); yanlış IBAN → sakin yanlış hesaba öder (değişiklikte denetim izi + yönetici onay + sakin portalında "son güncelleme" tarihi). Tam IBAN'ın DB'de tutulması yine kişisel veri değil (tüzel) ama proje kuralının güncellenmesi ONAY gerektirir (Onay maddesi 3). Burak'ın platform IBAN'ı (havale için) ayarlar dosyasında/PlatformAyar tablosunda tutulur.

## 6. Fiyat bağlama
ONAY-13 önerisi (KDV hariç; yalnız örnek, kodda değil PlanFiyat'ta): Temel 12 TL/daire/ay, taban 250; Profesyonel 18, taban 600; yıllık = 10 aylık bedel; kademe marjinal: 1-50 liste, 51-200 -%15, 201+ -%25.
Hesap (saf fonksiyon `packages/hesap`? hayır: yeni küçük modül `lib/fiyat.ts` + birim test; para Int + decimal.js):
`aylik = max(taban, Σ kademe_i(daireSayisi) × daireBasi)`; `yillik = aylik × 10`; KDV ayrıca eklenir; yuvarlama ROUND_HALF_UP kuruşa.
Örnek (Profesyonel aylık, 125 daire): 50×18 + 75×15,30 = 900 + 1.147,50 = 2.047,50 TL + KDV. Sakin portalı SMS kotası vb. paket özellikleri ayrı iş (F2).
Ekran: ödeme ekranı ve tanıtım fiyat tablosu aynı fonksiyonu kullanır. Platform panelinde "Fiyatlar" sayfası: plan/fiyat/kademe düzenleme (değişiklik PlatformIzi). Pilot ve erken kullanıcı teklifi (3 ay ücretsiz, %20 indirim) = Abonelik.fiyatKilidiJson + elle uzatma. UYARI: öneri "ilk ay ücretsiz" der; Burak "30 gün deneme" diyor → 30 gün alınır, çelişki ONAY maddesi 2.

## 7. Hukuk ajanına gidecek metin listesi (hepsi TASLAK — AVUKAT ONAYI BEKLİYOR)
1. Kullanım koşulları / abonelik sözleşmesi (SaaS, deneme, askıya alma, veri iadesi, sorumluluk sınırı).
2. Mesafeli sözleşme + ön bilgilendirme formu; **tüketici/tacir ayrımı** (site yönetimi tüzel kişi/yönetici gerçek kişi: hangisi tüketici sayılır? cayma hakkı uygulanır mı) — avukat sorusu.
3. KVKK aydınlatma (yönetici/üye verisi: platform VERİ SORUMLUSU; sakin verisi: platform VERİ İŞLEYEN, site yönetimi sorumlu) + veri işleyen sözleşmesi (mevcut taslak, çok müşterili sürüme uyarla).
4. Çerez metni (yalnız zorunlu çerez varsa bilgilendirme; analitik eklenirse onay).
5. İade/cayma/iptal politikası (yıllık peşin ödeme iadesi, deneme sonu).
6. Gizlilik taahhüdü (mevcut) çok müşterili revizyon; ticari elektronik ileti izni (onboarding e-postaları için).
7. Veri saklama/silme politikası: süre dolmuş hesap verisi.

## 8. Platform paneli v1 (/platform)
Yalnız PlatformYonetici; yetkisiz 404. Ayrı çerez. Ekranlar:
1. **Özet:** kartlar: toplam site, deneme, ücretli, süresi dolmuş, askıda, bu ay onaylanan ödeme toplamı (TL), bekleyen ödeme bildirimi sayısı; son 30 gün kayıt grafiği.
2. **Site listesi:** ad, il, daire sayısı, kayıt tarihi, **kaç gündür üye**, plan/durum, deneme bitişi (kalan gün), son giriş, uyarı rozeti; filtre (durum), sıralama.
3. **Site detayı:** profil (unvan, VKN, vergi dairesi — faturalama verisi), abonelik geçmişi, ödeme kayıtları, toplu metrikler (daire, tahakkuk adedi, son giriş). Sakin adı/telefon/borç YOK. Eylemler: elle aktive et (dönem), uzat (+N gün, neden), askıya al/aç (neden), notlar.
4. **Ödeme bildirimleri:** BEKLIYOR listesi → onayla/reddet.
5. **Fiyatlar:** Plan/PlanFiyat düzenleme.
6. **Kayıt günlüğü:** PlatformIzi.
Önerilen 2. faktör: TOTP. Kod yazılırken `lib/platform/` kuralı (yalnız count/groupBy/max; kişi tablosu select yok).

## 9. Burak'ın anlatamadıkları — satış için eksikler
| Eksik | Neden şart | Faz |
|---|---|---|
| Destek/iletişim kanalı (e-posta adresi + WhatsApp numarası, yardım düğmesi) | Güven, kuruluş yardımı | F1 (adres sayfada; kanal Burak) |
| Demo hesabı (herkese açık sahte veri sitesi, salt-okunur) | "Kayıt olmadan gör" dönüşümü | F1 |
| Veri içe aktarma yardımı (Excel şablon, "dosyanı gönder, yükleyelim") | Yönetimcell'den geçiş korkusu | F1 (şablon+rehber), F2 (Burak hizmet) |
| SSS + "başlangıç rehberi" (5 madde: kur, daire, aidat, tahsilat, ay sonu) | Destek yükü | F1 |
| Yedek/veri güvencesi sayfası (İstanbul sunucu, şifreli günlük yedek, silinmez kayıt, dışa aktarım) | Veri güveni = satın alma engeli | F1 (metin, doğrulanmış iddialarla) |
| Onboarding e-postaları (hoş geldin, gün 7/23/29/30 hatırlatma) | Dönüşüm | F2 (e-posta servisi); F1'de uygulama içi bant |
| Durum sayfası/kesinti duyurusu | Sorumlu görünme | F2 |
| Sürüm notları/Yenilikler kutusu | Canlılık | F1 basit, platform-paneli v2 |
| Fatura kesme süreci (e-Arşiv/muhasebeci) | Yasal satış | F1 elle, F2 entegrasyon |
| Geri bildirim düğmesi | Pilot iyileştirme | F1 |
| Referans/vaka (yalnız yazılı izinle) | Güven; sahte yorum YOK | F2 |
| Hesap silme/veri dışa aktarma isteği (KVKK m.11 hakları) | Zorunluluk | F1 (form → Burak) |
| Ölçülmüş kalite (e2e, çok kiracı sızıntı testi) | Güven | F1 (kabul kriteri) |

## 10. Burak'ın vereceği kararlar (ONAY önerisi)
| # | Konu | Seçenekler | Öneri |
|---|---|---|---|
| 1 | ERISIM_SIFRE kapısı | a) tüm site kapalı kalsın b) ziyaretçi yolları açık, kayıt serbest c) kayıt davet kodlu | **c ile başla** (ilk 10 site), sonra b |
| 2 | Deneme/fiyat çelişkisi | 30 gün deneme (isteğin) vs ilk 3 ay ücretsiz (ONAY-13 pilot teklifi) | Herkese 30 gün; Pim 6 ve erken kullanıcılar elle uzatma |
| 3 | Site IBAN'ı tam saklama | a) yalnız maske b) tüzel site IBAN'ı tam, kişisel maske | **b** + hesap sahibi unvanı zorunlu |
| 4 | Ödeme tahsilatı | havale/EFT elle (F1) / iyzico-PayTR (F2) | F1 havale; kart 10. site sonrası |
| 5 | Ek site kuralı | ek site denemesiz+ödeme şart / ek site de 30 gün | Ek site denemesiz (kötüye kullanım), kademe toplam dairede |
| 6 | Mimari | tüm müşteriler tek kurulum (C) vs müşteri başı kurulum | **Tek çok kiracılı kurulum**; Pim 6 aynı kuruluma taşınabilir (teyit) |
| 7 | Deneme sonrası veri | 90 gün salt-okunur + elle silme / belirsiz | Salt-okunur süresiz; silme yalnız talepte (hukuk teyit) |
| 8 | Ürün adı/alan adı + logo | Doku Yönetim (alan: dokuyonetim.com) onayı; ONAY-28/29 | Onayla, kayıt sayfası öncesi kesinleştir |
Ayrıca ONAY-13 fiyat rakamları (bölüm 6 örnek) ve fatura düzeni (Burak'ın şirket/vergi durumu, muhasebeci) hâlâ açık.

## 11. Görev kırılımı (sıralı; her biri <1 gün)
1. **B1 Veri modeli+migration** (backend): Kullanici +eposta/sifre; Site +alanlar; Abonelik, Plan, PlanFiyat, OdemeKaydi, PlatformYonetici, PlatformIzi, KayitDenemesi; seed (Pilot=AKTIF/PILOT). Bitti: migration + kontrol.ts + duman geçer; mevcut 37 e2e yeşil.
2. **B2 Kimlik:** scrypt şifre, `/api/kayit`, `/api/giris`, oturum, hız sınırı, güçlü şifre; kapı yol listesi (ERISIM_SIFRE). Bitti: birim test (şifre, hız sınırı), pilot telefon girişi bozulmadı.
3. **B3 Abonelik motoru:** durum geçişleri, kalan gün, yazma kilidi (SURESI_DOLDU/ASKIDA'da server action reddi tek noktada), dışa aktarım açık. Bitti: birim test (30. gün, 31. gün, uzatma, aktive).
4. **B4 Fiyat + ödeme bildirimi:** `fiyat.ts` (kademe, taban, yıllık) + testi; OdemeKaydi aksiyonları; platform onay/red. Bitti: bölüm 6 örneği testte aynen çıkar; para Int.
5. **B5 Kurulum sihirbazı bağlama:** web adımları kayıt akışına; profil alanları (VKN/IBAN checksum, logo yükleme: png/jpg ≤1MB, sunucu doğrulaması). Bitti: kayıt → panel 2 dk e2e; çapraz site sızıntı testi.
6. **F1 Karşılama + kayıt + giriş ekranları:** /, /giris, /kayit, /kurulum, /yasal/* (taslak metin yeri), fiyat bölümü, mobil uyumlu. Bitti: Playwright ekran görüntüsü, a11y temel.
7. **F2 Üst bar + deneme bandı + salt-okunur görünüm + site seçici:** site adı/logo, 7/3/1 gün bandı, kilit ekranı, ödeme ekranı (bildirim formu). Bitti: e2e deneme 3 gün kala band; süre dolunca yazma düğmeleri pasif.
8. **B6 Platform yönetici girişi + /platform altyapısı:** ayrı çerez, PlatformYonetici, PlatformIzi, `lib/platform/` kuralı + TOTP. Bitti: yetkisiz 404 testi; yanıtta kişi alanı yok testi.
9. **F3 Platform ekranları (özet, liste, detay, ödeme bildirimleri, fiyatlar):** Bitti: 3+ sitede doğru sayılar, "kaç gündür üye", aktive/uzat/askıya al çalışır.
10. **Q1 + hukuk/pazarlama paraleli:** QA ayrı gün: kayıt→deneme→dolma→havale→aktivasyon uçtan uca, 2 site çapraz sızıntı, kapı yolları; hukuk bölüm 7 metinleri; pazarlama SSS/rehber/güvence metinleri. Bitti: demo-ekran görüntüleri + QA raporu.
Sıra: B1 → B2 → B3,B4 (paralel, en çok 2 ajan) → B5 → F1,F2 → B6 → F3 → Q1.
