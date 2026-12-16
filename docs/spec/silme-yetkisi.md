# Spec: Silme yetkisi (ONAY-77) — izli silme (yönetici) + kalıcı silme (platform sahibi)

Durum: TASLAK, Müdür onayı bekliyor. Kod yok. Kaynak: ONAY-77 (Burak, 2026-12-13).

## Amaç
Yöneticiye "Sil" dedirtmek ama kayıt silinmez kuralını bozmamak (yönetici silmesi = İPTAL / ters fiş, geri alınabilir). Platform sahibine, yalnız site henüz yöneticiye devredilmeden (kurulum aşaması), iz bırakmayan kalıcı silme vermek (yanlış girilen kurulum verisini temizlemek için).

## Kullanıcı hikâyesi
- Yönetici: "Yanlış girdiğim gideri/tahsilatı çöp kutusuyla kaldırayım; sonra gerekirse geri alayım. Neden yazmam yeter."
- Platform sahibi (Burak): "Kurulum sırasında hatalı girilen kaydı hiç yokmuş gibi sileyim; devirden sonra bu yetkim izli silmeye düşsün."

## Mevcut durum (kod taraması)
- Yetki: `yetki-paket.ts` içinde `kayit.iptal` var ("silme yerine; iz kalır"), yalnız tahsilat ve harici gelir ekranlarında kullanılıyor.
- Platform: `PlatformYonetici` tablosu, `destekModu` (oturum.ts, destek.ts; destek girişi `DenetimIzi DESTEK_GIRIS` yazar). Site düzeyinde kalıcı silme VAR: `lib/platform/site-sil.ts` (PL-SIL, `Site.deneme=true`, ad yazarak onay, öncesinde `VACUUM INTO` yedeği, yedek başarısızsa silme yok, tek transaction, iz `PlatformIzi`'nde). Kayıt düzeyinde kalıcı silme YOK.
- Devir anı: `Site.durum` enum'unda `KURULUYOR|AKTIF|ASKIDA` var ama KURULUYOR kodda hiç yazılmıyor (kurulum-cekirdek varsayılan AKTIF). Yani devir anını belirleyen çalışan bir alan YOK. `Site.pilot`, `Site.deneme` başka amaçlı.

## Kayıt türü kapsamı (bugün → gerekli)
| Tür | Bugün | Gerekli (yönetici "Sil") |
|---|---|---|
| Tahsilat (Odeme) | `tahsilatIptal` ters fiş, `kayit.iptal` | Var. "Geri al" eksik. |
| Harici gelir | `hariciGelirIptal` ters fiş | Var. "Geri al" eksik. |
| Gider ödemesi | `giderOdemeIptal` ters fiş | Var. "Geri al" eksik. |
| Gider (fatura) | Yalnız düzeltme akışında `GiderDurumu.IPTAL` + ters fiş | Bağımsız "Gider sil": ters fiş + IPTAL; ödemesi varsa engel ("önce ödemeyi sil"). |
| Tahakkuk (tekil) | Yalnız düzeltme akışında; toplu `borclandirmaGeriAl` var | Bağımsız "Tahakkuk sil": IPTAL (+ fişliyse ters fiş); mahsubu varsa engel ("önce tahsilatı sil"). |
| Borçlandırma işlemi, Excel aktarımı, sayaç dağıtımı | `borclandirmaGeriAl`, `aktarimGeriAl`, `dagitimGeriAl` | Var; arayüzde "Sil" etiketi ile hizalanır. |
| Ödeme talimatı, ihlal, iletişim | `talimatIptal`, `ihlalIptalEt`, `iletisimIptal` | Var; kapsam dışı (etiket hizası yeter). |
| Banka hareketi | Durum enum'unda İPTAL yok | `HareketDurumu`'na `YOK_SAYILDI` ekle (kayıt kalmalı: `dosyaHash` unique, yeniden yüklemede geri gelmesin). Onaylıysa önce tahsilat silinir. |
| Duyuru | Durum alanı yok | Soft-delete alanı; sakin portalından kalkar. |
| Kişi, Daire–kişi bağı | `daireKisiDegistir` bağı bitirir (`bitis`) | Yanlış girilen bağ/kişi için `silinmeZamani`. Borç/ödeme/cari geçmişi olan kişi silinemez, yalnız bağ bitirilir. |
| Yevmiye fişi | Elle silinmez | Doğrudan silme YOK (yalnız kaynağıyla ters fiş). |

## Ekran akışı
**Yönetici (izli silme)**
1. Satırda çöp kutusu simgesi; yalnız `kayit.iptal` izni olanda (sunucuda da kontrol).
2. Tıklayınca onay penceresi: kayıt özeti + etki ("Bakiye X TL değişir", "Ters fiş #N kesilir") + **Neden (zorunlu, ≥3 karakter)** + "Sil".
3. Sunucu: kaydı İPTAL/`silindi` yapar, gerekirse ters fiş keser, `DenetimIzi` yazar (kim, ne zaman, neden, önceki/sonraki). Toast: "Silindi. Geri al".
4. Listede ve raporlarda görünmez. Liste başlığında "Silinenleri göster" anahtarı: silinenler soluk + üstü çizili + "Geri al" düğmesi.
5. Geri al: neden sorulur; kayıt orijinal bilgileriyle YENİ kayıt olarak yeniden oluşur (para kayıtlarında ters fişin ters fişi / yeni fiş; dönem kilitliyse açık döneme, ONAY-25). Orijinal İPTAL kalır, iz zinciri bağlıdır. Tutarsızlık varsa (örn. daire artık yok, dönem onaylı) engel + açıklama.

**Platform sahibi (kalıcı silme)**
1. Yalnız `destekModu=true` ve aktif `PlatformYonetici` ve `Site.devirTarihi IS NULL` iken çöp kutusunun yanında ayrı kırmızı "Kalıcı sil" menü öğesi.
2. Pencere: kırmızı başlık "Kalıcı sil — geri alınamaz", silinecek bağlı kayıtların SAYIM listesi (X mahsup, Y fiş satırı, Z makbuz…), kayıt adını/numarasını yazarak onay, neden alanı (yalnız PlatformIzi için; sitede iz yazılmaz).
3. Sunucu sırası: yetki + devir kontrolü → kuru çalıştırma (bağlı kayıt planı) → `VACUUM INTO` yedeği (başarısızsa dur) → tek transaction'da sil → `kontrol.ts` K-A…K-G'ye eşdeğer bakiye/mizan kontrolü (bozulursa rollback) → `PlatformIzi`'ne içeriksiz tek satır (site, tür, sayı, neden; kayıt içeriği/kişi verisi yok).

## Kalıcı silmede bağlı kayıtlar (zincir tek paket)
- Tahsilat (Odeme): `Mahsup`, `Makbuz`, TAHSILAT fişi + satırları, ters/yeni zincir kayıtları (`duzeltilenId`), bağlı `OdemeBildirimi` bağı çözülür, `BankaHareket` YENI'ye döner (silinmez). Tahakkuklar açık borca döner.
- Gider: `GiderDagitim`, dağıtımdan doğan `Tahakkuk` (mahsubu varsa engel), GIDER_TAHAKKUK fişi + satırları, `GiderOdeme` varsa önce o.
- Tahakkuk: bağlı `Mahsup` varsa engel (aksi halde ödeme sessizce serbest kalır, HS-24); BORCLANDIRMA fişi + satırı.
- Harici gelir: fiş + satırları. Kişi/bağ: yalnız borç/ödeme geçmişi yoksa.
- Her türde kaydın kendi `DenetimIzi` satırları da silinir (iz bırakmama). Fiş silinirken ters/yeni fiş zinciri birlikte gider, böylece mizan dengesi bozulmaz.
- Siteye ait tüm siteyi silme zaten `site-sil.ts`; sıra çıkarımı için `siteSilmeSirasi()` deseni (şemadan FK sırası) kullanılır.

## Yetki (öneri)
- Yönetici izli silme: yeni anahtar EKLEME; mevcut `kayit.iptal` yeterli (yönetici paketinde zaten var, kişiye VER ile verilebilir). Arayüz etiketi "Sil", açıklama güncellenir: "Kayıt silme (iz kalır, geri alınabilir)". Geri al aynı izin.
- Alternatif (Burak isterse): ayrı `kayit.sil` anahtarı. Önerilmez: çift anahtar kafa karıştırır.
- Kalıcı silme: site izin listesine (`IZINLER`) GİRMEZ, kimseye VER edilemez. Kontrol: `PlatformYonetici.aktif` + `destekModu` + `devirTarihi IS NULL` (sunucuda her çağrıda). Öneri: kalıcı silmede TOTP yeniden doğrulama (varsa `totpSir`).

## Devir anı (ŞEMA DEĞİŞİKLİĞİ — migration + seed + `kontrol.ts` + duman testi birlikte)
En küçük çözüm: `Site.devirTarihi DateTime?` (null = kurulum aşaması). Platform panelinde "Yöneticiye devret" düğmesi (tek yönlü, `PlatformIzi` + site `DenetimIzi` DEVIR). `KURULUYOR` enum'una dokunulmaz (abonelik/askı akışı ile karışmasın).
Migration: `pilot=true` ve `deneme=true` siteler `null`; diğer mevcut siteler `devirTarihi = migration anı`.
Ek şema: `HareketDurumu.YOK_SAYILDI`; `Duyuru`, `Kisi`, `DaireKisi` için `silinmeZamani DateTime?` (+ neden/silen iz DenetimIzi'nde).

## Hukuk notu (TASLAK — AVUKAT ONAYI BEKLİYOR; hukuka sorulacak)
1. Devirden sonra izsiz kalıcı silme: yönetici/denetçi/sakin için hesap verebilirlik ve yönetici sorumluluğu riski; Müdür önerisi kalıcı silmeyi devirden sonra kapatmak (platform sahibi de izli silme kullanır).
2. ONAY-27 saklama süreleri (S-15 kişisel kayıt 10 yıl vb.) ile ilişki: kalıcı silme saklama yükümlülüğünün altına inmemeli. Kurulum aşamasında henüz hukuki kayıt oluşmamış sayılıyor mu, avukata sorulur.
3. KVKK silme/yok etme başvurusu (KvkkBasvuru) ayrı süreçtir; bu spec'in kalıcı silmesi onun yerine geçmez.
4. Platform sahibinin sakin verisine erişimi destek modu iziyle (DESTEK_GIRIS) kayıtlı; kalıcı silme için `PlatformIzi` içeriksiz satırı yeterli mi?

## Kenar durumları
- Kilitli/onaylı dönemdeki kayıt: izli silme = açık döneme ters fiş (ONAY-25/26); onaylı yıl dahil yalnız izinli yönetici (ONAY-27).
- Zaten İPTAL kayıt tekrar silinemez; çift tıklama idempotent (tek ters fiş).
- Silinen kaydın başka kayıtla ilişkisi (mahsup, dağıtım) varsa engel mesajı açıkça "önce şunu sil" der.
- Geri alırken aynı belge no/banka hareketi başka kayıtta kullanılmışsa engel.
- Demo modu: aynı akış; kalıcı silme demo sitesinde yalnız `devirTarihi null` seed'inde (demo sitesinde devredilmiş sayılır, kalıcı sil görünmez).

## Kabul kriterleri
1. Yetkisiz rolde çöp simgesi çizilmez ve sunucu eylemi reddeder.
2. Silme için neden yoksa işlem yapılmaz; `DenetimIzi` kim/ne zaman/neden/önceki/sonraki tutar.
3. Silinen kayıt liste, bakiye ve raporlarda yok; "Silinenleri göster" ve "Geri al" çalışır; geri alma sonrası bakiye ilk haline döner.
4. Silme ve geri al sonrası `bakiyeHesapla` = DB bakiyesi, mizan dengeli (K-A…K-G yeşil).
5. Kalıcı sil: devir sonrası sunucu reddeder; yedek alınamazsa silmez; bağlı kayıtlar birlikte gider, kontrol bozulursa rollback; sitede hiç iz kalmaz, `PlatformIzi`'nde içeriksiz tek satır.
6. Mahsubu olan tahakkuk / ödemesi olan gider silinemez (engel mesajı).

## Demo senaryosu
Yönetici yanlış girilmiş 5.000 TL gideri çöp kutusuyla siler (neden: "mükerrer fatura"), bakiye anında düzelir, "Silinenleri göster" ile görür, "Geri al" ile geri getirir. Sonra destek modunda Burak kurulum aşamasındaki sitede kalıcı sil penceresini gösterir (kırmızı, ad yazarak onay).

## Uygulama sırası
**Backend**
1. Şema: `Site.devirTarihi`, `HareketDurumu.YOK_SAYILDI`, `silinmeZamani` (Duyuru, Kisi, DaireKisi) + migration (pilot/deneme null, diğerleri now) + seed + `kontrol.ts` kontrolü.
2. `lib/veri/silme.ts`: ortak `izliSil(tur,id,neden)` / `izliGeriAl(tur,id,neden)`; mevcut iptal fonksiyonlarını sarar; eksikler: gider sil, tahakkuk sil, banka hareketi yok say, duyuru, kişi/bağ; bağlı kayıt engel kuralları; geri al (tahsilat, harici gelir, gider ödemesi dahil).
3. "Silinenleri göster" okuma parametresi (liste sorgularında `durum`/`silinmeZamani` filtresi).
4. `lib/platform/kalici-sil.ts`: yetki/devir kontrolü, kuru çalıştırma planı, `silmeOncesiYedek` ortak modüle taşınıp dışa açılır, zincir silme, kontrol, `PlatformIzi`; `devirEt` eylemi (tek yönlü).
5. `kayit.iptal` açıklaması güncellenir; kalıcı silme izin listesine eklenmez.
**Frontend**
6. Ortak `SilDugmesi` + onay penceresi (neden zorunlu, etki özeti), "Silinenleri göster" anahtarı, silinen satır stili, "Geri al".
7. Platform: destek modunda "Kalıcı sil" (kırmızı, ad yazarak onay, sayım listesi), platform panelinde "Yöneticiye devret".
**Test**
8. Vitest: engel kuralları, zincir planı, izin kontrolü. Duman: her tür için sil, geri al, bakiye/mizan eşitliği, `kontrol.ts` K-A…K-G, devir sonrası kalıcı sil reddi, yedek başarısız senaryosu, iz boşluğu. Playwright: yönetici akışı + yetkisiz rol + platform penceresi.

## Açık sorular
1. Pilot site (Pim 6) devir tarihi: Burak ne zaman "devretti" sayılır? (Öneri: pilot null, Burak panelden devreder.)
2. `PlatformIzi`'nde içeriksiz tek satır kabul mü, yoksa tam izsiz mi? (Öneri: içeriksiz satır; Burak itiraz etmezse geçerli.)
3. Fiş/makbuz numarasında boşluk kalması kabul mü, yoksa kalıcı silme yalnız son numaraya mı sınırlı?
4. Deneme sitelerinde (`deneme=true`) kayıt düzeyinde kalıcı silme açık mı?
5. Yevmiye defteri çıktısında silinen kaydın fişi ve ters fişi görünür kalır (yasal defter bütünlüğü); "raporlardan kalkar" bu raporlar için net etkiyle mi anlaşılsın?
6. Kalıcı silmede TOTP yeniden doğrulama şart mı?
7. Her kalıcı silmede yeni yedek mi, yoksa 10 dk içindeki yedek geçerli mi (disk)?
8. Hukuk: yukarıdaki 4 madde.
