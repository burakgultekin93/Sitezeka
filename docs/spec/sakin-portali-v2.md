# SPEC — Sakin Portalı v2 + PWA (P1-1)

Durum: TASLAK (Müdür onayı bekliyor) · Hazırlayan: arge · Kapsam: `docs/YOL-HARITASI-V3.md` P1-1.
Kısıt: menü/tema/globals.css/tailwind'e dokunulmaz; mevcut bileşenler (Card, Tutar, LinkButton, YardimDugmesi, GizlilikKarti) kullanılır.

## 1. Mevcut durum (kısa)
- Var: `/sakin` (daire seçimi, yalnız yönetici/demo için), `/sakin/[daire]` tek sayfa: borç kartı (kalem bazlı: asıl + gecikme bedeli), "Nasıl öderim?", ödeme bildir formu (P0-5, bildirim bakiyeyi değiştirmez), "Yaklaşan ödemeler" kartı (borca dahil değil), site şeffaflığı (gider kategorileri), `GizlilikKarti`.
- Var: `Kullanici` (telefon unique) + `KullaniciRol` (rol, siteId, daireId: sakinin tek dairesi) + `GirisKodu` (OTP, HMAC hash, deneme sayacı) + `/giris` telefon/kod formu. Yani telefonla giriş altyapısı VAR; v2 bunu sakin akışına bağlar.
- Yok: ekstre indirme (sakin tarafı), belge/karar görme, PWA manifest/ikon (`apps/web/public` boş), davet SMS'i, KV-1 "Okudum" kapısı (`AydinlatmaOkundu` tablosu), çok daireli sakin (tek `daireId`).

## 2. Kullanıcı değeri
1. Sakin: "Ne kadar borcum var, neden, nasıl öderim?" 10 saniyede, telefonda, uygulama gibi (ana ekran ikonu). Yönetici telefonu azalır.
2. Sakin: kalem kalem şeffaflık (aidat/yakıt/demirbaş ayrı) + kendi ekstresi PDF; itiraz ve "borcum yok görünüyor" sürtünmesi biter.
3. Yönetici: 40 daireye tek tıkla davet; sakinler kendi borcunu görür, ödeme bildirimi gelir (P0-5 kuyruğu dolar), sözlü hatırlatma yükü azalır.
4. Yönetici/denetçi: bilanço ve karar belgeleri sakine açık, ispatlı ("okudu" kaydı); genel kurul itirazı azalır.

**"Vay be" anı:** Yönetici "Sakinlere davet gönder"e basar, önizlemede 40 SMS metni görür; telefon ekranında link açılır, OTP ile girer, ana ekrana ekler; sakin ekranında dairesinin borcu kalem kalem + "Ödedim" bildirimi yönetici panelinde anında kuyruğa düşer. (Yönetimcell'de sakin şifresi elle üretilip gönderilir; burada şifresiz OTP.)

## 3. Kapsam dilimleri

### v2a (demo, 6 ekran/bileşen)
| # | Ekran/bileşen | Not |
|---|---|---|
| A1 | Sakin girişi (telefon + sahte OTP) + KV-1 "Okudum" kapısı | Mevcut `/giris` akışının sakin dalı |
| A2 | Ana ekran (mevcut `/sakin/[daire]` düzenlenir): borç kartı, yaklaşan ödemeler, ödeme bildir | Büyük yeni iş yok; sadeleştirme + alt gezinme bağlantıları |
| A3 | Ekstre ekranı `/sakin/[daire]/ekstre` | Dönem seçimi, hareket listesi, "PDF indir" |
| A4 | Belgeler `/sakin/[daire]/belgeler` | Karar defteri özeti + bilanço/gelir-gider özeti PDF (salt okunur) |
| A5 | Duyurular/Talepler önizleme kartı (ana ekranda) | Salt okunur, P1-3 / P1-2 gelene dek sahte örnek; "Yakında" etiketi yok, boşsa gizlenir |
| A6 | Yönetici: "Sakin davetleri" ekranı (`/ayarlar/davet`) | Liste, durum, SMS önizleme, "gönderildi (demo)" kaydı |
+ PWA manifest + ikon (ekran sayılmaz, 3 dosya).

### v2b (pilot sonrası)
Service worker/çevrimdışı önbellek, web push, gerçek SMS gönderimi, talep/arıza açma ve takibi (P1-2), duyuru yayını ve okundu (P1-3), çok daireli sakin (daire seçici), kiracı/malik ayrı görünüm, online ödeme (ayrı onay, Burak kararı), ilgili kişi KVKK başvuru formu (P1-8).

## 4. Ekran detayı (390px, mobil öncelikli, tek sütun, dokunma hedefi >= 48px)

**A1 Giriş.** İçerik: telefon alanı, "Kod gönder", 6 haneli kod, altında tek satır aydınlatma bağlantısı (KV-1). Başarılı OTP sonrası ilk girişte tam ekran "Okudum" kapısı (metin özeti + "Metnin tamamını oku" + "Okudum"); sürüm değişince yeniden. Veri: `Kullanici`, `GirisKodu`, `AydinlatmaOkundu`. Boş/hata: telefon kayıtlı değil -> "Bu numara bir daireye tanımlı değil, site yönetimine başvurun" (numara sızdırmayan genel mesaj); 5 hatalı denemede 15 dk bekleme. Demo: kod ekranda "Demo kodu: 123456" şeridi.

**A2 Ana ekran.** Sıra: selamlama + daire; borç kartı (toplam + kalem listesi, mevcut); "Nasıl öderim?"; ödeme bildir + bekleyen bildirim şeridi (mevcut); Yaklaşan ödemeler (en çok 5, "Vadesi gelmedi", toplam borca dahil değil; sakine tahmin gösterilmez, yalnız onaylı plan/karar); duyuru/talep önizleme (A5); site şeffaflığı; alt bağlantılar: Ekstre, Belgeler, Gizlilik. Veri: `sakinOzeti`, `yaklasanOdemeler`, `siteSeffafligi` (var). Boş: borç yok -> "Borcunuz yok ✓" (var).

**A3 Ekstre.** İçerik: dönem seçici (son 12 ay / yıl), kalem filtresi (Aidat, Yakıt, Demirbaş, Diğer), satırlar: tarih, açıklama, borç/alacak, yürüyen bakiye; üstte kalem bazlı özet; "PDF indir" (dosya adı `ekstre-<daire>-<donem>.pdf`). Veri: mevcut cari hareketler + `kalem-bakiye` kuralı (kalem bazlı bakiye aynı hesap motorundan; sakin ekranı kendi mantığı kurmaz). Üstbilgi: "Bu belge bilgi amaçlıdır; kesin tutar için yönetime başvurun." Boş: "Bu dönemde hareket yok."

**A4 Belgeler.** İçerik: kartlar (Genel kurul kararları, Yıllık bilanço/gelir-gider özeti, Aidat/bütçe planı). Her satır: ad, tarih, "Görüntüle/PDF". Sakine yalnız `sakineAcik = true` işaretli belgeler gösterilir. Veri: `Karar` (var), `SiteBelgesi` (yeni, §6). Boş: "Henüz paylaşılan belge yok."

**A5 Önizleme kartı.** Son 2 duyuru başlığı + "açık talebiniz: N". Veri: P1-3/P1-2 gelene kadar seed'deki sahte `Duyuru` satırları (bkz. §6 AÇIK SORU 3). Hiç veri yoksa kart gizlenir.

**A6 Yönetici davet ekranı.** İçerik: daire listesi (daire, sakin adı maskeli telefon, durum: Davet edilmedi/Gönderildi/Giriş yaptı/Telefon eksik), toplu seçim, "Önizle" (SMS metni, karakter sayısı, kaç kişiye), "Gönder (demo)". Demoda gönderim = `IletisimGonderim` kaydına "GONDERILDI (demo, gerçek SMS yok)" yazılır, durum güncellenir; dış servis çağrısı yok. Boş: telefonu olmayan daireler uyarı ile ayrı listelenir. Örnek SMS (TASLAK): "{Site}: Borç/ödeme bilgilerinize {link} adresinden telefon numaranızla girerek ulaşabilirsiniz. Giriş kodu girişte SMS ile gelir."
Not: davette şifre gönderilmez; link + OTP (şifre saklama/kurtarma yükü yok, KVKK ve güvenlik lehine). Yönetimcell'deki "şifre gönder" ihtiyacının karşılığı budur.

## 5. PWA
- v2a: `manifest.webmanifest` (ad, kısa ad, `start_url=/sakin`, `display=standalone`, `theme_color`/`background_color` mevcut tasarım belirteçlerinden), 192/512 px ikon (+ maskable). Tema dosyalarına dokunulmaz; renkler okunur. Uygulama içinde "Ana ekrana ekle" ipucu kartı (iOS: Paylaş > Ana Ekrana Ekle; Android: `beforeinstallprompt`), bir kez gösterilip kapatılabilir (localStorage).
- v2b: service worker, çevrimdışı "son görülen borç" önbelleği (önbellekte kişisel veri riski: oturum kapanınca temizle), web push.

## 6. Veri modeli etkisi (her tabloda `siteId`)
| Tablo | Alanlar | Not |
|---|---|---|
| `AydinlatmaOkundu` | id, siteId, kullaniciId, metinSurumu, tarih | KVKK paketi spec'inde zaten öngörülü; sürüm değişince yeni satır |
| `SakinDavet` | id, siteId, daireId, kullaniciId?, telefon (normalize), durum (HAZIR/GONDERILDI_DEMO/GIRIS_YAPTI), kanal, gonderimId (IletisimGonderim), olusturma, sonGiris? | Davet ve ilk girişi izler; gerçek gönderimde `IletisimGonderim` ile aynı kuyruk |
| `SiteBelgesi` | id, siteId, tur (KARAR/BILANCO/BUTCE/DIGER), baslik, tarih, dosyaYolu/uretimKaynagi, sakineAcik Boolean, surum | Karar için mevcut `Karar` bağlanır (kopya değil) |
| `Duyuru` (yalnız demo seed, P1-3 sahibi) | siteId, baslik, metin, yayinTarihi | P1-3 şemasına uyacak; çakışma varsa P1-3 öncelikli |
Mevcut tablolara etki: `KullaniciRol` tek `daireId` (v2a yeterli; çok daire v2b). `Kisi.telefon` ile `Kullanici.telefon` eşleşmesi davet sırasında doğrulanır (AÇIK SORU 5).

## 7. Yetki ve KVKK
- Sakin yalnız kendi `daireId`'sini görür; URL'deki daire kodu oturumdaki rolle karşılaştırılır (mevcut `sakinErisimi` + middleware); ekstre PDF ve belge indirme uçları da aynı kontrolü yapar. Başka daire kodu -> 404 (varlık sızdırma yok).
- Kiracı/malik: sorumlu cari KR-16/17/18'e göre; sakin yalnız kendi sorumlu olduğu kalemleri görür. v2a: daire başına tek aktif sakin rolü (demoda malik); kiracı ayrımı v2b ve açık soru.
- Maskeleme: davet listesinde telefon `0555 *** ** 01`; portalda diğer sakinlerin adı/telefonu/borcu hiç gösterilmez; site şeffaflığı yalnız toplam/kategori.
- Aydınlatma (KV-1) "Okudum" kapısı A1'de, alt bilgide "Aydınlatma metni · KVKK başvurusu" her sayfada. R-2 (ticari ileti) demoda yok: davet SMS'i hizmet bildirimi, pazarlama içermez.
- Ekstre/belge indirmeleri denetim izine yazılır (kim, ne, ne zaman). Hiçbir kayıt silinmez.
- Hukuki metinler (aydınlatma, SMS metni, ekstre ibaresi) TASLAK — AVUKAT ONAYI BEKLİYOR.

## 8. Hukuki risk / Müdür onayı gereken noktalar
| Konu | Seçenekler | Öneri + neden |
|---|---|---|
| 1. Gerçek SMS gönderimi (davet/OTP) | a) demo önizleme + kayıt; b) SMS sağlayıcı bağla | (a) demoda; (b) dışarı giden iş + para + ticari ileti izni, pilotta Burak onayıyla ve KVKK paketi sonrası |
| 2. Davet metni ve OTP SMS içeriği | a) Müdür/hukuk onaylı kısa metin; b) serbest | (a): hizmet bildirimi sınırı (reklam yok), site adı + bağlantı |
| 3. A5 duyuru/talep önizleme verisi | a) sahte seed `Duyuru`; b) A5'i v2a'dan çıkar, P1-3 ile gelsin | (a) küçük seed; demoda bütünlük hissi, P1-3 şemasıyla çakışmayacak şekilde ad ve alan uyumu |
| 4. Sakine borç kalemi + gecikme bedeli gösterimi / ekstre ibaresi | a) "bilgi amaçlıdır" ibareli; b) ibaresiz | (a); hukuk ajanı onayı, risk düşük |
| 5. Telefon eşleştirme (Kisi.telefon vs Kullanici.telefon) ve yanlış kişiye gitme riski (numara değişmiş/kiracı) | a) davet öncesi yönetici listeyi onaylar + ilk girişte daire kodu doğrulaması; b) otomatik | (a): başkasının borcuna erişim = KVKK ihlali; yönetici onayı + maskeli liste |
| 6. KV-1 "Okudum" kapısı | a) kapı; b) yalnız bağlantı | (a) (yerleşim.md Q-1 önerisiyle uyumlu, ispat) |
| 7. Belge paylaşımı: hangi belge sakine açık (karar, bilanço) | a) yönetici belge başına açar (varsayılan kapalı); b) hepsi açık | (a): karar ve bilançoda üçüncü kişi verisi (isim, alacaklı) maskelenmeli; KMK 30'daki kat maliklerinin inceleme hakkı ile uyum hukuk ajanına |
| 8. Kiracının borç görmesi | a) yalnız sorumlu cari; b) malik+kiracı ikisi | (a) v2a'da; kiracı akışı v2b |
| 9. Online ödeme | v2a'da yok; kart/havale yönlendirmesi pilot kararı | Burak kararı, bu spec dışı |

## 9. Kabul kriterleri
1. `/sakin` sayfası dışında hiçbir sayfa/menü yapısı değişmedi; tema/globals.css/tailwind dosyalarında diff yok.
2. Kayıtlı sakin telefonu + demo OTP ile giriş yapar; yanlış kodda 5. denemeden sonra 15 dk kilit; kayıtsız numarada genel mesaj.
3. İlk girişte "Okudum" kapısı çıkar; basılmadan portal içeriği görünmez; `AydinlatmaOkundu` kaydı oluşur; sürüm artınca tekrar çıkar.
4. Sakin B-7 kullanıcısı başka daire URL'sinde (sayfa, ekstre PDF, belge) 404 alır; test.
5. Borç kartı kalem toplamı = ekstredeki kalem bakiyeleri toplamı = yönetici bakiye ekranı (aynı fonksiyon; Decimal/kuruş testi).
6. Ekstre PDF'si seçilen dönem ve kalem filtresiyle indirilir; boş dönemde "hareket yok" mesajı; PDF'de daire dışı veri yok.
7. Belgeler yalnız `sakineAcik=true` olanları listeler; kapalı belge doğrudan URL ile 404.
8. Yaklaşan ödemeler toplam borç kartını değiştirmez; sakine tahmin gösterilmez.
9. Manifest geçerli (`display=standalone`, 192/512 ikon), Chrome/Lighthouse "installable" kriterlerinden service worker hariç kalanları geçer; iOS'ta başlık ve ikon doğru.
10. Davet ekranında telefon maskeli; "Gönder (demo)" gerçek ağ çağrısı yapmaz (test: dış istek yok); durum "Gönderildi (demo)" olur, `IletisimGonderim` kaydı oluşur.
11. 390px'te yatay kaydırma yok; dokunma hedefleri >= 48px; klavye/ekran okuyucu etiketleri mevcut.
12. DEMO_MODE'da tüm akış anahtar/ağ olmadan çalışır; Playwright e2e: giriş -> okudum -> borç -> ekstre PDF -> belge -> ödeme bildir -> yöneticide kuyruk.

## 10. Sahte veri ihtiyacı
- 8-10 dairenin sakini için sahte telefon (0555 000 00 xx serisi), 2 daire telefonsuz (uyarı demo), 1 daire "Giriş yaptı" durumunda.
- Karışık kalemli (aidat+yakıt+demirbaş) borçlu 1 daire, borçsuz 1, alacaklı 1, taksit planlı (yaklaşan) 1.
- 12 aylık hareket geçmişi (ekstre için), 3 belge (2 karar, 1 bilanço; biri `sakineAcik=false`), 2 sahte duyuru, 1 sahte talep.
- Tüm isim, telefon, IBAN sahte; gerçek veri yok.

## 11. AÇIK SORULAR
1. Sakin girişinde daire seçimi ekranı (`/sakin`) yalnız yönetici/demo için mi kalsın? (Öneri: evet, demoda "sakin gibi gör" kısayolu.)
2. Davet bağlantısı tek kullanımlık imzalı jeton mu, sabit link + OTP mi? (Öneri: sabit link + OTP; basit.)
3. Aynı telefon birden çok dairede (malik) ise v2a'da ilk daire mi? (Öneri: v2b daire seçici; demo verisinde tekil.)
4. Ekstre PDF üretimi mevcut yazdırma/PDF altyapısıyla mı yapılacak? Yeni paket gerekirse ONAY (backend/frontend belirler).
