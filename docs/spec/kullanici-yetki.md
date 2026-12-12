# Kullanıcı ve Yetki Yönetimi + Düzeltme Talebi (PIL-7 genişletmesi) — Spec

Durum: TASLAK (Müdür onayı bekliyor) · Yazan: arge · Tarih: 2026-12-05
Bağlı: PIL-7 (YOL-HARITASI-V3), `apps/web/src/lib/oturum.ts` (yetkiKontrol/yazmaYetkisi), `lib/veri/bildirim.ts` (öneri+onay deseni), `packages/muhasebe` (ters kayıt), `is-takibi.md` (ONAY-23). AÇIK SORU = karar bekliyor.

## 1. Amaç, değer, "vay be" anı
Bugün: tek yetkili = YONETICI; diğer herkes salt okur. Muhasebeci/yardımcı yanlış tutar görünce WhatsApp'tan "şurada hata var" der; yönetici kaydı bulur, elle düzeltir, kimin istediği ve eski değer kaybolur (~10 dk/düzeltme, iz yok).
SiteZeka: kullanıcı kaydın yanında "Düzeltme talep et" der; yönetici tek ekranda **önce/sonra farkını** görür, onaylar; sistem ters kayıt + yeni kayıt yazar; denetim izine "talep eden, onaylayan, neden" düşer (~1 dk).
Kimin acısı: yönetici (yetkiyi güvenle devretmek), muhasebeci/personel (hata bildirememek), denetçi (iz), kurul (hesap verebilirlik).
AI gerekli mi: **Hayır** (kural). İsteğe bağlı v2: serbest metin gerekçeden alan önerisi.
**Vay be anı:** Personel hesabıyla "Aidat tahsilatı 1.250,00" kaydında "Düzeltme talep et" -> 1.520,00, gerekçe "rakamlar yer değiştirmiş". Yönetici rozetinde (1) görür -> diff ekranı: tutar `1.250,00 -> 1.520,00`, **etkilenen: daire A-3 bakiyesi, kasa, aidat alacağı** -> Onayla -> denetim izinde 3 satır; personel "Onaylandı" görür.

## 2. Roller ve yetki matrisi
Mevcut 4 rol aynen kalır (YONETICI, KURUL_UYESI, DENETCI, SAKIN). **Yeni: `KULLANICI`** (personel/muhasebe yardımcısı). Gerekçe: DENETCI "salt okur, talep bile açamaz" anlamında bağımsız denetçi; KURUL_UYESI yalnız rapor/genel kurul; SAKIN tek daire. Kayıt girişi yapan ama düzeltme yetkisi olmayan ara rol yok.
Model: **rol = hazır izin paketi** (kodda sabit) + **yöneticinin kullanıcı başına açıp kapattığı istisnalar** (`KullaniciIzin`: izin, deger=VER|KALDIR). Etkin izin = paket + VER - KALDIR. YONETICI her zaman tüm izinlere sahip (kapatılamaz). Çoklu rol: izinler birleşir.

| İzin anahtarı | Kapsadığı ekran/aksiyon | YONETICI | KULLANICI paketi | KURUL | DENETCI | SAKIN |
|---|---|---|---|---|---|---|
| `okuma.mali` | Bilanço, defter, ekstre, faturalar, tahsilatlar (salt okuma) | ✓ | ✓ | rapor | ✓ | – |
| `okuma.kisi` | Kişi/telefon/TCKN/adres alanları, adres etiketi (KVKK: dar) | ✓ | – | – | – (PIL-7 açığı kapanır) | kendi |
| `talep.olustur` | Her kayıtta "Düzeltme talep et" | ✓ | ✓ | – | – | yalnız kendi daire kişi bilgisi |
| `tahsilat.gir` | Tahsilat/ödeme girişi, banka eşleştirme onayı | ✓ | ✓ (öneri) | – | – | – |
| `gider.gir` | Fatura/gider girişi | ✓ | ✓ | – | – | – |
| `gider.onayla` | Gider onay/ödeme emri | ✓ | – | – | – | – |
| `borclandir` | Dönem borçlandırma, borç iptali/ileri tarihli borç | ✓ | – | – | – | – |
| `iletisim.gonder` | SMS/e-posta/duyuru, toplu bildirim | ✓ | – | – | – | – |
| `duzeltme.karar` | /duzeltme-talepleri onay/red | ✓ | – | – | – | – |
| `ayar.degistir` | /ayarlar/* (banka, tahsilat, site, döküm) | ✓ | – | – | – | – |
| `kullanici.yonet` | /ayarlar/kullanicilar, izinler | yalnız ✓ | – | – | – | – |
| `donem.kilitle` | Dönem kilidi koy/kaldır | yalnız ✓ | – | – | – | – |
Kural: `kullanici.yonet`, `donem.kilitle`, `duzeltme.karar` yönetici dışına **verilemez** (v1; AÇIK SORU Q3 ikinci yönetici).
Teknik: `izinKontrol(anahtar)` yardımcısı `oturum.ts`'te `yetkiKontrol` yanına; mevcut `yetkiMesaji(["YONETICI"])` çağrıları v2'de izin anahtarına taşınır (v1'de dokunulmaz, davranış aynı). `KULLANICI` rolü middleware `yolIzni`'de okuma ekranlarına eşlenmeli (kod görevi; demo menüsüne dokunmadan).

## 3. Ekranlar
**/ayarlar/kullanicilar** (`kullanici.yonet`): liste (ad, telefon maskeli, roller, aktif, son giriş) · "Kullanıcı ekle/davet" (ad, telefon, rol seç -> paket izinleri önizlemesi; demo: SMS gitmez, davet kodu ekranda) · satıra tıkla: izin anahtarı anahtarları (toggle; paketten sapma "özel" rozetiyle) · pasifleştir (silme yok; `aktif=false`, açık oturum bir sonraki istekte düşer) · kendini pasifleştirme/son yöneticiyi düşürme engelli.
**/duzeltme-talepleri** (`duzeltme.karar`): sekmeler Bekleyen / Onaylanan / Reddedilen · satır: kayıt türü+özet, isteyen, tarih, gerekçe · detay: **önce/sonra tablosu** (değişen alan vurgulu), "etkilenen" özeti (daire bakiyesi, kasa), kilitli dönem uyarısı · Onayla (tek tık) · Reddet (gerekçe zorunlu) · "Yönetici değiştirerek onayla" v2.
**Kullanıcı tarafı:** KULLANICI rolünde kayıt satırı/detayında düzenle-sil düğmeleri **yerine** "Düzeltme talep et" (modal: alanlar önceden dolu, yeni değer, gerekçe zorunlu ≥10 karakter). "Taleplerim" listesi (durum rozeti, red gerekçesi).
**v1 kayıt türleri:** `ODEME` (tahsilat), `GIDER`, `BORC_SATIRI` (borçlandırma satırı), `DAIRE_KISI` (daire/kişi bilgisi). Diğer her şey v2.

## 4. Onaylanan düzeltme nasıl uygulanır
- **Para kayıtlarında silme/üzerine yazma yok.** Onayda tek DB işleminde: (1) orijinal fişe **ters fiş** (borç/alacak yer değiştirir, `terFisId` bağı), (2) düzeltilmiş değerle **yeni fiş**, (3) `Odeme/Gider` satırı iptal-işaretli + yeni satır; (4) DenetimIzi `islem=DUZELT`, önceki/sonraki JSON, neden=talep gerekçesi, kullanıcı=onaylayan, **talepEden** alanı JSON'da. Çift taraflı denge testi zorunlu (packages/muhasebe).
- **Kilitli dönem** (`Site.kilitTarihi`): kayıt kilit öncesi ise düzeltme **geçmiş fişe yazılmaz**; ters+yeni fiş **açık dönemin ilk gününe** "geçmiş dönem düzeltmesi" açıklamasıyla yazılır, kilitli dönem rakamları değişmez. AÇIK SORU Q4 / **hukuk-muhasebe varsayımı:** kapanmış yıl (genel kurulda onaylanmış bilanço) için bu yol yeterli mi? Öneri: onaylı yıla ait kayıt v1'de talep edilemez, "yönetici manuel" uyarısı.
- `DAIRE_KISI`: para etkisi yok; alan güncellenir, eski değer DenetimIzi'nde; telefon/e-posta değişimi `Kullanici.telefon` benzersizliğini bozuyorsa reddedilir.
- Çakışma: talep açıkken kayıt değişmişse (sürüm/`guncelleme` damgası) onay engellenir, "kayıt değişti, talebi yenile".
- Aynı kayıt için bekleyen ikinci talep açılamaz.
- Hukuk: ters kayıt yöntemi VUK defter düzeni ilkesine (silinmez, iz kalır) uygun varsayılır — **DOĞRULANMADI, hukuk ajanı/avukat onayı gerekir**.

## 5. Veri modeli (Prisma önerisi; hepsinde `siteId`)
- `Rol` enum'a `KULLANICI` eklenir (migrasyon; mevcut veri etkilenmez).
- `KullaniciIzin`: id, siteId, kullaniciId, izin (String, kodda sabit liste), deger (VER|KALDIR), veren, zaman · `@@unique([kullaniciId, siteId, izin])`.
- `DuzeltmeTalebi`: id, siteId, kayitTuru (ODEME|GIDER|BORC_SATIRI|DAIRE_KISI), kayitId, degisiklik (JSON: `[{alan, once, sonra}]`), gerekce, durum (BEKLIYOR|ONAYLANDI|REDDEDILDI|IPTAL), talepEdenId, talepZaman, kararVerenId?, kararZaman?, kararNotu?, sonucFisId?, kayitSurum · `@@index([siteId, durum])`.
- `DenetimIzi` mevcut yapı yeterli; yalnız `islem` değerlerine `TALEP_ONAY`, `TALEP_RED`, `IZIN_DEGISTI`, `KULLANICI_EKLENDI` eklenir (sütun string).
- Yeni izin kontrolleri sunucu tarafında; UI gizleme yetki değildir.

## 6. Bildirim ve menü
Yönetici: menüde "Düzeltme talepleri" yanında bekleyen sayısı rozeti (`bekleyenBildirimSayisi` deseni). Talep eden: onay/red sonucu "Taleplerim"de ve (v2) SMS/e-posta (iletişim merkezi, ONAY-22 sonrası).
**Menü ekleme önerisi (menü/tema dosyasına dokunmadan; Müdür/frontend ekler):** Ayarlar altına "Kullanıcılar ve yetkiler"; ana grupta "Düzeltme talepleri" (rozetli); KULLANICI için "Taleplerim". Not: `components/yerlesim/menu.ts` YAZMA_MENUSU'nda yazma menüleri rol/izne göre gizlenmeli.

## 7. is-takibi.md ile ayrım
**Arıza/iş talebi** (P1-2, ONAY-23): sakinin "asansör bozuk" gibi fiziksel iş bildirimi; durum makinesi, atama, tedarikçi, gidere bağlama; `IsTalebi` tablosu. **Düzeltme talebi** (bu spec): mevcut **kayıttaki veri hatası**; önce/sonra farkı, ters kayıt; `DuzeltmeTalebi` tablosu. Tablo, ekran, rozet ve menü maddesi **ayrı**; ortak olan yalnız rozet bileşeni ve DenetimIzi. Sakin portalında iki ayrı buton ("Arıza bildir" / "Bilgimi düzelt"). ONAY-23 sonucu bunu etkilemez.

## 8. KVKK
- Kişi bilgisi düzeltme talebi (bu spec) = **site içi veri kalitesi iş akışı**, kullanıcı/sakin yönetime "kayıt yanlış" der. KVKK m.11 (düzeltme hakkı, ilgili kişi başvurusu; atıf DOĞRULANMADI) = **hukuki başvuru**, yasal süre (30 gün; DOĞRULANMADI) ve yanıt yükümlülüğü var. İkisi aynı tabloya düşmez; KVKK başvuruları mevcut `docs/hukuk/kvkk` akışında kalır. UI'da sakin için "Bu bir KVKK başvurusu mu? -> başvuru formu" yönlendirmesi (metin hukuk onayına tabi, TASLAK).
- `okuma.kisi` izni: KULLANICI paketinde kapalı; TCKN/telefon maskeli. Talepteki eski/yeni kişi değerleri denetim izinde tutulur (saklama süresi AÇIK SORU -> hukuk).
- Yetki değişimi (izin ver/kaldır) denetim izine yazılır.

## 9. Kapsam dilimleri
**v1 (demo, S-M):** `KULLANICI` rolü + paket + `izinKontrol`; `KullaniciIzin` (toggle UI çalışır, yalnız `talep.olustur`, `tahsilat.gir`, `okuma.kisi` demo ekranlarında gerçekten uygulanır); /ayarlar/kullanicilar (liste, ekle, rol, izin, pasifleştir); /duzeltme-talepleri; ODEME/GIDER/BORC_SATIRI/DAIRE_KISI talebi; onayda ters+yeni fiş; rozet; denetim izi.
**v2:** tüm `yetkiMesaji(["YONETICI"])` çağrılarının izne taşınması; ikinci yönetici; "değiştirerek onayla"; SMS bildirimi; talep AI özeti; izin şablonu kaydetme; oturum/giriş geçmişi; denetim izi raporu (PIL-7).

## 10. Sahte veri (seed)
Kullanıcılar (sahte telefon 0555 000 00xx): **Ayşe Muhasebe** (KULLANICI, paket), **Mehmet Yardımcı** (KULLANICI, `tahsilat.gir` KALDIR), **Deniz Denetçi** (DENETCI, mevcut). Bekleyen talepler: (1) tahsilat tutarı 1.250,00 -> 1.520,00 (Ayşe); (2) gider tarihi/KDV oranı düzeltmesi (Ayşe); (3) daire kişi telefonu düzeltme (Mehmet). 1 onaylanmış + 1 reddedilmiş geçmiş talep (görsel zenginlik).

## 11. Kabul kriterleri
1. KULLANICI hesabında tahsilat/gider/borç satırında düzenle-sil yok, "Düzeltme talep et" var; sunucuya doğrudan istek 403 (`YetkiHatasi`).
2. Talep oluşturma: gerekçe zorunlu, aynı kayıtta ikinci bekleyen talep engelli.
3. Diff ekranı yalnız değişen alanları, önce/sonra ve etkilenen daire/kasa özetini gösterir.
4. Onay sonrası: ters fiş + yeni fiş, her fiş dengeli (test), orijinal kayıt silinmedi, DenetimIzi'nde talepEden+onaylayan.
5. Reddet gerekçesiz yapılamaz; reddedilen kayıt değişmez.
6. Kilitli dönemde kilitli dönem bilançosu/mizanı **değişmez**; düzeltme açık döneme yazılır.
7. İzin toggle'ı kalıcı; paketten sapma rozetli; son yönetici pasifleştirilemez; pasif kullanıcı girişi reddedilir.
8. Denetçi/KULLANICI `/ayarlar/*` ve `/duzeltme-talepleri` karar aksiyonlarında 403.
9. **Kilit demo rakamları (bilanço, aidat toplamları, kasa/banka bakiyeleri, seed kontrol toplamları) seed sonrası birebir aynı;** seed talepleri **BEKLIYOR** durumunda ve fiş yazmaz; onay testi ayrı test veritabanında. Mevcut tüm Vitest/Playwright geçer.
10. Demo modunda AI çağrısı yok (kural tabanlı), hiçbir dış gönderim yok.

## 12. Demo senaryosu (90 sn)
Yönetici /ayarlar/kullanicilar: "Ayşe Muhasebe" izin paketi -> `iletisim.gonder` kapalı gösterilir. Ayşe olarak giriş (rol değiştirici): tahsilat satırında "Düzeltme talep et" (1.250 -> 1.520). Yöneticiye dön: rozet (3) -> diff + etkilenen bakiye -> Onayla -> denetim izinde ters+yeni fiş; Ayşe "Taleplerim"de ✓. Kapanış: kilitli dönem kaydı için uyarı.

## 13. Burak'a onay soruları (ONAY-25 önerisi)
| Konu | Seçenekler | Öneri + neden |
|---|---|---|
| Q1 Yeni rol | a) `KULLANICI` ekle b) DENETCI'ye talep hakkı ver | **a)** DENETCI bağımsızlığı bozulmaz; personel ihtiyacı farklı |
| Q2 Yetki modeli | a) yalnız roller b) rol paketi + kullanıcı başına toggle | **b)** istenen esneklik; paket varsayılan, toggle istisna |
| Q3 Kritik izinler devri | a) yalnız yönetici b) ikinci yönetici olabilir | **a)** v1; ikinci yönetici v2 (tek yetkili denetimi basit) |
| Q4 Kilitli/onaylı dönem düzeltmesi | a) açık döneme düzeltme fişi b) onaylı yıl için talep yasak | **b)** onaylı yıl, a) kilitli ama onaysız dönem; muhasebe varsayımı, hukuk ajanı doğrular |
| Q5 Ters kayıt yöntemi | a) ters+yeni fiş b) yerinde düzelt + iz | **a)** VUK uyumu ve denetçi güveni (doğrulanacak) |
| Q6 DAIRE_KISI talebi v1'de | a) evet b) v2 | **a)** kolay, KVKK ayrımı gösterilir; telefon benzersizlik kuralı dahil |
| Q7 Talep bildirimi | a) yalnız ekran içi (v1) b) SMS | **a)** ONAY-22 bekliyor, demoda dış gönderim yok |
| Q8 Saklama süresi (talep/iz kayıtları) | a) 10 yıl b) hukuk belirlesin | **b)** hukuk ajanına git |
