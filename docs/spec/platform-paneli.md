# Platform Yönetim Paneli (yalnız SiteZeka sahibi)

TASLAK SPEC — Müdür/Burak onayı bekliyor. Hukuki atıflar DOĞRULANMADI (hukuk ajanı + avukat).
Not: Bu, P1-9 (yönetim firması çoklu site paneli) DEĞİLDİR. P1-9 = firma kendi sitelerini yönetir; burada = platform sahibi tüm müşterileri görür.

## Amaç
Burak, programa üye siteleri tek ekranda görsün (kim kullanıyor, canlı mı, sorun var mı), yeni site kursun, gerekirse askıya alsın; bunu sakin kişisel verisine bakmadan yapsın. Site yöneticisi paneli (mevcut) aynen kalır.

## Kullanıcı hikâyesi
- Platform sahibi olarak 30 saniyede kaç site, kaçı aktif, hangisi 14 gündür girişsiz görmek isterim.
- Yeni müşteri geldiğinde terminal/bootstrap script yerine ekrandan site + ilk yönetici kurmak isterim.
- Site yöneticisi olarak, destek için SiteZeka'nın verime bakacağı zaman haberdar olmak ve izni ben vermek isterim.

## Roller katmanı
| Katman | Kim | Kapsam | Yol |
|---|---|---|---|
| Platform | PLATFORM_YONETICISI (Burak) | Site üstü; yalnız toplu metrik + site yaşam döngüsü | /platform/... |
| Site | YONETICI, KURUL_UYESI, DENETCI, KULLANICI, SAKIN (mevcut, ONAY-26) | Tek site (siteId) | mevcut (yonetici)/... |

Modelleme (öneri): `KullaniciRol` siteId zorunlu ve `@@unique` ile bağlı; siteId'yi nullable yapmak tüm site sorgularını riske atar. Bunun yerine AYRI tablo `PlatformYonetici { kullaniciId @unique, ikinciFaktor..., aktif }`. `Rol` enum'una PLATFORM eklenmez. Platform yöneticisinin site izinleri YOKTUR (yetki.ts site izni vermez); site verisine yalnız aşağıdaki "destek erişimi" ile girer. Platform sorguları ayrı modülde (`lib/platform/`), yalnız `count/groupBy/max` döndürür; kişi/borç tablosunu select eden fonksiyon yazılmaz (kod incelemesinde kural).

## Ekranlar (/platform)
1. **Siteler listesi**: ad, il/ilçe, daire sayısı, paket/abonelik durumu, kuruluş tarihi (Site.olusturma), son yönetici girişi, aktif kullanıcı sayısı, yedek durumu, sağlık uyarıları (rozet: "14 gündür giriş yok", "yedek 3 gündür yok", "hiç tahakkuk üretilmemiş", "askıda"). Filtre: durum, uyarı. Sıralama: son giriş.
2. **Site detayı**: yönetici adı + iletişim (yönetici hesabı = SiteZeka'nın veri sorumlusu olduğu veri; sakin DEĞİL), toplu metrikler (daire sayısı, bu ay üretilen tahakkuk adedi, fatura/banka satırı sayısı, AI çağrı adedi, son ay sonu kapanışı yapıldı mı). Para tutarı ve kişi listesi YOK. Butonlar: askıya al/aç, destek erişimi iste (v2), not (platform notu, site göremez).
3. **Yeni site kur / davet**: ad, il/ilçe, daire sayısı (tahmini), yönetici adı + telefonu → Site + YONETICI rolü + (davet SMS'i demo'da simüle). Bootstrap'ın ekranlı hali; mevcut `siteKur` mantığı yeniden kullanılır. Boş DB tavuk-yumurta için ilk PlatformYonetici yine tek seferlik script ile açılır.
4. **Askıya alma**: onay penceresi + neden (zorunlu). Askıdaki site: giriş açık ama SALT OKUNUR, üstte "Hesap askıda" şeridi; veri silinmez, tahsilat/bildirim gönderimi durur. Sakin girişi bilgi ekranına düşer. Geri açma anında.
5. **Platform içeriği**: bilgi bankası maddeleri platform geneli (ONAY-19) — platform sahibi ekler/yayınlar, tüm sitelerde görünür, site yöneticisi kendi sitesine özel ekleme yapabilir. Duyuru/sürüm notu: başlık, metin, hedef (tüm siteler / seçili), yayın tarihi; site panelinde "Yenilikler" kutusu. Dışarı giden metin = Burak onayı (taslak/yayınla iki adım).

## KVKK sınırı (kritik)
- Varsayılan: platform ekranlarında sakin adı, telefonu, borç/ödeme detayı, belge içeriği HİÇ gösterilmez; yalnız sayılar. Yönetici hesabı ve faturalama verisi SiteZeka'nın kendi veri sorumluluğundadır (docs/hukuk/kvkk/yerlesim.md); sakin verisinde SiteZeka veri işleyendir, talimat dışı erişemez.
- **Siteye destek erişimi (v2)**: site yöneticisi talebi görür, süre seçer (ör. 1/4/24 saat), gerekçe zorunlu. Erişim SALT OKUNUR; oturum başında sakin kişisel verisi maskelenir (ad baş harfi, telefon son 2 hane) — maskesiz görme ayrı ve daha dar izin (AÇIK SORU). Her erişim DenetimIzi'ne (tablo `DestekErisimi`, kullanıcı=platform, neden) yazılır; site yöneticisi "Destek erişimleri" listesinde kim/ne zaman/neden/süre görür; süre bitince otomatik kapanır; yönetici erken kesebilir.
- Veri işleyen sözleşmesi (VİS) ile uyum: erişim sebebi, süresi, kayıt tutulması VİS'te yazılmalı (madde atfı yok; hukuk ajanına git).
- Platform notları ve metrikler sakin kişisel verisi içermez; saklama süresi AÇIK SORU.

## Güvenlik
- Ayrı yol (/platform) ve üretimde ayrı alt alan (yonetim.<alan>) önerisi; site oturum çerezi platform'a geçmez, ayrı çerez + ayrı imza anahtarı.
- Telefon+SMS kodu tek başına yetmez: platform girişinde ikinci faktör (TOTP uygulaması) zorunlu öneri. Demo'da sahte kodla simüle.
- Oturum kısa: 30 dk hareketsizlik, en çok 8 saat; her platform girişi kayıt altı. Başarısız deneme limiti.
- Platform işlemleri (kur, askıya al, duyuru) `PlatformIzi` olarak denetlenir (DenetimIzi siteId zorunlu; platform eylemi için ya siteId'si hedef site olur ya da ayrı tablo — öneri: ayrı tablo).

## Faturalama/abonelik
v1: yalnız `Site.abonelikDurumu` (DENEME | AKTIF | GECIKMIS | ASKIDA | IPTAL) ve serbest `paketAdi` metni; elle değiştirilir. Tutar, fatura, ödeme alma YOK (ONAY-13 açık).

## Veri modeli etkisi (yalnız tasarım)
Site: +il, +ilce, +durum (KURULUYOR|AKTIF|ASKIDA), +abonelikDurumu, +paketAdi, +askiNedeni, +askiTarihi. Kullanici: +sonGiris (yoksa). Yeni: PlatformYonetici, PlatformIzi, DestekErisimi (v2), PlatformDuyuru, PlatformBilgiMaddesi. Yedek durumu: AÇIK SORU — bugün yedek kaydı tutuluyor mu? Yoksa "son yedek zamanı" alanı + yedek betiği çıktısı gerekir. Mevcut model değişiklikleri backend'e ayrıca spec'lenir.

## Pilot (Pim 6) notu
Pim 6 AYRI kurulum (ayrı DB). Bir kurulumdaki panel yalnız o veritabanındaki siteleri görür; ayrı kurulumları göremez. Seçenekler: (A) panel yalnız bulunduğu kurulumun sitelerini gösterir; (B) her kurulum merkeze toplu "nabız" gönderir (yalnız sayılar, anahtarla imzalı); (C) tüm müşteriler tek çok-kiracılı kurulumda. Öneri: v1 = A (+ "harici kurulum" kaydı elle girilir: Pim 6 satırı, son kontrol elle); v2 = B (nabız); uzun vade C (şema zaten siteId'li, barındırma kararına bağlı — son barındırma kıyasına bak). Böylece pilot bekletilmez.

## Kapsam dilimleri
- **v1 (S-M)**: PlatformYonetici + ayrı giriş + siteler listesi + toplu metrikler + site detayı + yeni site kur + askıya al/aç + abonelik durumu alanı + PlatformIzi.
- **v2**: destek erişimi (talep/izin/maskeleme/kayıt), duyuru + bilgi bankası yayını, nabız (harici kurulum), TOTP.
- **v3**: faturalama (ONAY-13 sonrası), site başına kota.

## Kabul kriterleri
1. PLATFORM yetkisiz kullanıcı /platform'a girince 404/yönlendirme; site YONETICI'si platform ekranını göremez.
2. Platform ekran/API yanıtlarında Kisi, Odeme, Tahakkuk içeriği yoktur (test: yanıt şemasında kişi alanı bulunmaz).
3. Liste, demo veride 3+ siteyi doğru sayılarla gösterir; uyarı rozetleri kurala göre çıkar (kural, AI değil).
4. Yeni site kurulunca yönetici o telefonla girip siteyi görür; çapraz site sızıntısı yok.
5. Askıdaki sitede yazma işlemleri reddedilir, okuma çalışır, geri açınca normale döner.
6. Her platform eylemi PlatformIzi'nde kullanıcı, zaman, neden ile görünür.
7. Demo modunda tüm ekranlar sahte veriyle çalışır; harici çağrı yok.

## AI kullanımı
v1'de yok (kural yeter). v2 isteğe bağlı: sağlık uyarılarını tek cümlede özetleme ("3 site risk altında: ...") — yalnız toplu sayı girdisi, kişisel veri asla modele gitmez.

## Demo senaryosu (Burak'a sunum)
Burak /platform'a girer (sahte 2. faktör) → 4 site, 1 sarı uyarı ("12 gündür giriş yok") → siteye tıklar: yalnız sayılar, sakin adı yok → "Yeni site kur" ile 2 dakikada yeni site + yönetici → bir siteyi askıya alır, şerit görünür → geri açar. Vay-be anı: "Müşterilerimin hepsi tek ekranda, ama kimsenin verisini görmüyorum."

## Burak'a onay soruları
| Konu | Seçenekler | Öneri + neden |
|---|---|---|
| Platform rolü modeli | A) ayrı PlatformYonetici tablosu / B) KullaniciRol siteId nullable | A: site sorgularının güvenliği bozulmaz |
| Pilot/çoklu kurulum | A) tek kurulum / B) nabız / C) tek çok-kiracılı | v1 A, v2 B; pilot bekletilmez |
| Askıda davranış | A) salt okunur / B) tam kilit | A: veri erişimi sakin hakkı; kilit yalnız KVKK/ödeme anlaşmazlığında |
| Destek erişimi | A) v2'de maskeli, süreli / B) hiç / C) maskesiz | A: destek gerçek ihtiyaç, maskeleme riski azaltır; VİS'e yazılmalı |
| İkinci faktör | A) TOTP zorunlu / B) yalnız SMS | A: platform hesabı tüm müşterilerin anahtarı |
| Ayrı alt alan | A) var / B) yalnız yol | Üretimde A; demo'da yol yeter (alan/barındırma kararı ONAY-35 sonrası) |
| Yedek durumu göstergesi | Şimdi alan ekle / v2 | v2; önce yedek mekanizması netleşsin |
| Duyuru gönderimi | A) panelde "Yenilikler" kutusu / B) SMS/e-posta de | A (dışarı giden = onay + maliyet) |

## PL-K1 (2026-12-09): kullanıcı yönetimi + destek modu

**Karar (Burak, 2026-12-09):** Platform panelinde kişisel veriler (ad, telefon, e-posta) TAM görünür. Yukarıdaki "KVKK sınırı" bölümündeki "platform kişi verisi görmez" kısıtı kullanıcı ekranları ve destek modu için KALKTI (siteler/ödemeler ekranlarındaki veri minimizasyonu değişmedi). KVKK metinleri sonra güncellenecek. **İz zorunlu kalır:** her platform işlemi ve destek girişi PlatformIzi + ilgili sitenin DenetimIzi'ne yazılır (DenetimIzi.kullanici = "Platform: <admin adı>", kullaniciId = admin). Neden isteğe bağlı; boşsa "Platform yönetimi". Şifre/özet ize yazılmaz.

**Kod:** `apps/web/src/lib/platform/kullanici.ts` (veri+eylem), `lib/platform/destek.ts` + `cerez.ts` (destek çerezi), `lib/kullanici-kurallari.ts` (ortak kural: site içi ekran, platform, `pilot-kullanici-ekle` aynı yardımcıyı kullanır), server action'lar `app/platform/kullanici-actions.ts`. Sade sayfalar: `/platform/kullanicilar`, `/platform/kullanicilar/[id]` (frontend güzelleştirecek).

**Okuma**
- `platformKullaniciListesi({ara?, siteId?, rol?, durum?: "AKTIF"|"PASIF"}) → PlatformKullaniciSatir[]` = `{id, ad, telefon, eposta, girisEposta, aktif, sifreVar, sifreDegistirmeli, platformYonetici, sonGiris, olusturma, roller:[{rolId, siteId, siteAd, rol, daireKodu?}]}`. Arama: ad / e-posta / telefon (biçimden bağımsız, >=3 rakam).
- `platformKullaniciDetay(id) → (satır + izler[{zaman, kaynak:"PLATFORM"|"SITE", eylem, siteId, kullanici, neden}] son 20) | null`.

**Eylemler** (hepsi `(adminId, {...})`, tek transaction + iz; hata = `PlatformIslemHatasi`; ortak seçenek `IslemSecenek = {neden?: string; zorla?: boolean}`)
- `rolEkle(adminId, {kullaniciId, siteId, rol})` → `{rolId}`; `rolKaldir(adminId, {rolId})`; `rolDegistir(adminId, {rolId, yeniRol})`; `siteyeTasi(adminId, {rolId, hedefSiteId})` (hedefte herhangi bir rol varsa hata; iz iki siteye de düşer).
- `geciciSifreBelirle(adminId, {kullaniciId, sifre})` (>=8, sifreDegistirmeli=true); `aktiflik(adminId, {kullaniciId, aktif})`; `kullaniciOlustur(adminId, {ad, telefon, eposta?, siteId, rol, geciciSifre}) → {kullaniciId, durum:"yeni"|"mevcut"}` (telefon kayıtlıysa yeni açmaz, rol ekler).
- Roller: YONETICI, KULLANICI, DENETCI, KURUL_UYESI. SAKIN rolü buradan değişmez/taşınmaz. Platform yöneticisi hesabı pasifleştirilemez, şifresi buradan değişmez.
- **Son yönetici uyarısı:** sitede başka aktif YONETICI kalmıyorsa (kaldır/değiştir/taşı/pasifleştir) `SonYoneticiUyarisi` (hata alt sınıfı; `.siteler`) fırlar; `zorla: true` ile geçer. Server action'larda `{ok:false, uyari:true, hata}` döner; UI onay alıp aynı çağrıyı `zorla` ile tekrarlar.
- Server action'lar (`kullanici-actions.ts`): `rolEkleAction(kullaniciId, siteId, rol, s?)`, `rolKaldirAction(rolId, s?)`, `rolDegistirAction(rolId, yeniRol, s?)`, `siteyeTasiAction(rolId, hedefSiteId, s?)`, `geciciSifreAction(kullaniciId, sifre, s?)`, `aktiflikAction(kullaniciId, aktif, s?)`, `kullaniciOlusturAction({...})`; dönüş `{ok:true, mesaj, yonlendir?} | {ok:false, hata, uyari?}`.

**Destek modu ("Siteye yönetici olarak gir")**
- `destekGirisiAction(siteId, neden?)` → destek çerezi `sz_destek` (httpOnly, imzalı, 8 saat, lax) + site çerezi; sonuç `yonlendir: "/panel"`. `destekCikisAction(neden?)` → çerezi siler, iz yazar, `yonlendir: "/platform"`. Platform oturumu açık kalır.
- Yetki: destek çerezi TEK BAŞINA işe yaramaz; geçerli platform çerezi (aynı yönetici) + DB'de aktif PlatformYonetici + site var gerekir. Süresi geçen/imzası bozuk/başka kullanıcıya ait çerez reddedilir. Middleware ve `aktifBaglam`/`oturumGetir` bunu uygular; destek yalnız hedef sitede tam YONETICI izni verir; normal kullanıcıların site izolasyonu değişmedi.
- UI için alan: `AktifBaglam.destekModu: boolean` (ve `kullaniciGostergesi().destekModu`); destek modunda `oturum.ad = "Platform: <ad>"`. Şerit/çıkış butonu frontend'de (ilgili kabuk bileşeni bu görevde değiştirilmedi).
- İz: giriş/çıkış `DESTEK_GIRIS` / `DESTEK_CIKIS` (PlatformIzi + site DenetimIzi); destek içindeki tüm site yazmaları DenetimIzi'ne "Platform: <ad>" ile düşer.
- Test: `pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/pl-k1-duman.ts`.
