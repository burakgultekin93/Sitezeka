# İş Takibi / Arıza-Talep (P1-2) — Spec

Durum: TASLAK (Müdür onayı bekliyor) · Yazan: arge · Tarih: 2026-12-05
Bağlı: `sakin-portali-v2.md` (A5 kartı), `iletisim-merkezi.md` (bildirim, ONAY-22), `docs/hukuk/kvkk/yerlesim.md`. AÇIK SORU = karar bekliyor.

## 1. Amaç ve değer
Bugün: arıza WhatsApp/telefon/kapıda söylenir; yönetici defter, Excel veya hafızada tutar; sakin "ne oldu?" diye tekrar arar; tedarikçi faturası gelince hangi işe ait olduğu bilinmez. ≈ 15-20 dk/talep dağınık takip.
SiteZeka: talep tek yerde açılır, atanır, durumu sakine yansır, kapanışta tedarikçi faturası **gidere bağlanır**. Yönetici ≈ 2 dk/talep.
Kimin acısı: yönetici (takip, hesap verme), sakin (görünürlük), denetçi (iş-gider izi), muhasebeci (faturanın işi belli).
AI gerekli mi: yalnız "talep metni -> kategori/öncelik önerisi" (anlam). Durum, atama, bildirim = kural.

**"Vay be" anı:** Sakin telefonda "B blok asansör kapıda takılıyor" yazar + foto ekler -> yönetici panosunda talep kırmızı "Acil · Asansör" olarak AI önerisiyle belirir (güven + gerekçe) -> tek tıkla asansör firmasına atar -> sakin ana ekranında "İşleme alındı" görür -> iş bitince yönetici faturayı ilgili talebe bağlar, **gider taslağı otomatik oluşur** (tedarikçi, kalem, tutar) -> sakin "Çözüldü ✓" görür. Tek akışta: talep -> iş -> gider -> bilanço.

## 2. Kullanıcı hikâyeleri
- Sakin: "Arızayı telefondan 1 dakikada bildireyim, ne zaman çözüleceğini göreyim."
- Yönetici: "Tüm açık işleri tek ekranda göreyim; kime verdiğimi, ne kadar beklediğini bileyim; fatura gelince işe bağlayayım."
- Yönetici (kendi açar): Bakım turunda gördüğü arızayı kendisi açar (kaynak = YONETICI).
- Denetçi/muhasebe: Gider satırından "bu fatura hangi iş içindi" görebilsin.

## 3. Ekranlar

**Sakin (mobil 390px), `/sakin/talepler`** (A5 kartı buraya bağlanır, kart "açık talebiniz: N")
1. Liste: kartlar (başlık, kategori ikonu, durum rozeti, tarih). Boş: "Açık talebiniz yok" + "Talep aç". Filtre yok (v1); açık/kapalı iki bölüm.
2. "Talep aç" (tek sayfa form): Konu (kısa), Açıklama, Yer (Daire içi / Ortak alan / Blok / Bahçe-otopark; ortak alanda blok seçimi), Fotoğraf (en çok 3), gönder. Foto altında uyarı: "Fotoğrafa kişi yüzü, araç plakası veya başka kişilerin eşyası girmesin."
3. Detay: durum zaman çizgisi (Alındı · İşleme alındı · Tamamlandı), yönetici notu (sakine açık olanlar), kendi fotoğrafları. Sakin yalnız **kendi** taleplerini ve "ortak alan" taleplerinin yalnız başlık+durumunu (v2) görür.
4. Kapanışta sakine "Çözüldü mü?" (Evet / Hayır, tekrar aç) — v2.

**Yönetici, `/is-takibi`**
1. Üst şerit: Açık · Acil · Bekleyen (>7 gün) · Bu ay kapanan sayaçları.
2. Görünüm: **Kanban** (Yeni · Atandı · Devam · Beklemede · Tamamlandı; sürükle ya da kart menüsü) + Liste sekmesi (filtre: durum, öncelik, kategori, atanan, blok). Mobil: yalnız liste.
3. Kart detay paneli: açıklama, fotoğraflar, AI öneri kutusu ("Öneri: Asansör · Acil — gerekçe: 'kapıda takılıyor' = kişi sıkışma riski" [Kabul] [Değiştir]), Atama (Tedarikçi/personel seçici), Öncelik, Not (iç/sakine açık), Maliyet bağla, Geçmiş (olay günlüğü).
4. "Yeni iş" (yönetici adına açma): aynı form + sakin seçimi opsiyonel.

## 4. Durum makinesi
YENI -> ATANDI -> DEVAM -> TAMAMLANDI -> KAPANDI. Yan: BEKLEMEDE (DEVAM/ATANDI'dan, neden zorunlu: parça/onay/sakin), IPTAL (YENI/ATANDI/BEKLEMEDE'den, neden zorunlu), YENIDEN_ACILDI (TAMAMLANDI/KAPANDI'dan -> DEVAM; sakin "Hayır" derse).
Kurallar: atamasız ATANDI olmaz; TAMAMLANDI'da tamamlanma tarihi + kısa not zorunlu; KAPANDI = sakin onayı veya 7 gün sessizlik (otomatik, v2); her geçiş `IsOlay` satırı yazar (kim, ne zaman, önceki/sonraki). Geri adım yalnız YENIDEN_ACILDI üzerinden.
Öncelik: DUSUK · NORMAL · YUKSEK · ACIL. Hedef süre (bilgi amaçlı): ACIL 4 sa, YUKSEK 2 gün, NORMAL 7 gün, DUSUK 30 gün; aşılırsa kartta "gecikti" rozeti (kural, AI yok).

## 5. Veri modeli (Prisma önerisi; hepsinde `siteId`, `@@index([siteId, durum])`)
| Tablo | Alanlar |
|---|---|
| `IsTalebi` | id, siteId, no (site içi sıra "T-0042"), baslik, aciklama, kategori (enum aşağıda), oncelik, durum, kaynak (SAKIN/YONETICI), acanKullaniciId, daireId?, blokId?, yer (DAIRE/ORTAK/BLOK/BAHCE_OTOPARK), atananTedarikciId?, atananKullaniciId? (personel), sakineAcikNot?, hedefTarih?, tamamlanmaTarihi?, tamamlanmaNotu?, aiOneriJson? (kategori, oncelik, guven, gerekce, kabulEdildi), olusturma, guncelleme |
| `IsFoto` | id, siteId, isTalebiId, dosyaYolu, yukleyenKullaniciId, olusturma, silinmeTarihi? |
| `IsOlay` | id, siteId, isTalebiId, tur (DURUM/ATAMA/NOT/MALIYET/BILDIRIM), eski?, yeni?, aciklama, kullaniciId, tarih |
| `IsMaliyet` | id, siteId, isTalebiId, giderId?, tutarKurus (Int), aciklama; yalnız bağlantı. Para kuralı: Decimal/kuruş Int |
Kategori: ASANSOR, SU_TESISAT, ELEKTRIK, ISITMA_DOGALGAZ, TEMIZLIK, BAHCE, GUVENLIK_KAMERA, OTOPARK, ORTAK_ALAN_HASAR, GURULTU_KOMSULUK (özel: bkz. §8), DIGER.
Mevcut modellere bağ: `Tedarikci` (tur FIRMA/PERSONEL zaten var; personel de Tedarikci.tur=PERSONEL ile seçilir, yeni personel tablosu açılmaz — AÇIK SORU 2), `Gider.tedarikciId` (var), `Gider` (TASLAK durumu var). Yeni alan: `Gider.isTalebiId String?` (geri bağ).
Fotoğraf demoda: `demo-dosyalar/is-foto/` (seed) ve yüklemede `apps/web/.data/is-foto/<siteId>/<talepId>/` yerel dosya; en çok 3 adet, 5 MB, jpeg/png/webp (uzantı + içerik türü kontrolü); EXIF konum silinir (v2 değil v1: sunucuda yeniden kodlama olmadan "EXIF silinemedi" riski -> AÇIK SORU 4). Dosya URL'i yetkili uç noktadan (siteId + rol kontrolü), herkese açık klasör değil.

## 6. Gidere / tedarikçiye bağlama
- Atama listesi mevcut `Tedarikci` kayıtlarından (kategori -> varsayılan tedarikçi önerisi: kural, gider grubuna göre).
- TAMAMLANDI ekranında "Maliyet ekle": (a) mevcut gider seç (aynı tedarikçi, son 60 gün öneri) veya (b) "Gider taslağı oluştur": tedarikçi, kalem (kategoriden eşleşen), tutar, belge; gider **TASLAK** açılır, onay mevcut gider akışında (para = insan onayı). İş kartında gider durumu görünür; gider satırında "İş: T-0042" bağlantısı.
- Tutarı sakin görmez (v1). Sitenin geneli için aylık "iş başına maliyet" özeti v2.
- Gider akışı değişmez; yalnız `isTalebiId` etiketi eklenir (hesap motoruna dokunulmaz).

## 7. Bildirim
- Tetikler: talep alındı, atandı/işleme alındı, tamamlandı, yeniden açıldı (sakine); yeni talep/ACİL (yöneticiye).
- Demoda: portal içi "bildirim çanı" + `IletisimGonderim` ile aynı simülasyon altyapısı (kanal SMS/EPOSTA, durum SIMULE_EDILDI, giden kutusunda görünür). Gerçek gönderim yok.
- **ONAY-22 uyumu:** SMS'te kişisel/borç bilgisi yok, karaktersiz (Türkçe karakter yok, tek parça). Şablon örneği: "Talebiniz guncellendi. Ayrinti: {portal_linki}" (en çok 70 karakter; talep başlığı, daire, ad SMS'e girmez). Ayrıntı portalda/e-postada. İletişim tercihi "YOK" olana gönderilmez, portal içi bildirim yine görünür.
- ACİL talepte yöneticiye bildirim önerilir; otomatik "sessiz saat" (22-08) v2.

## 8. KVKK ve güvenlik
- Fotoğrafta yüz, araç plakası, evin içi, kimlik/evrak görünebilir -> kişisel veri riski. Önlem: form uyarısı (§3), yönetici "foto sil/bulanıklaştır" yok (v1) ama silme var; foto yalnız talep sahibi, atanan ve yönetici görür; tedarikçiye foto paylaşımı v1'de yok (atama = iç kayıt).
- "Gürültü/komşuluk" kategorisi başka sakini işaret eder -> v1'de **sunulmaz** (üçüncü kişi verisi, şikâyet etiketleme riski); v2'de hukuk ajanı görüşüyle. Serbest metinde ad/telefon yazılırsa uyarı: "Başkalarının kişisel bilgisini yazmayın."
- Saklama önerisi: kapanan talep + foto 2 yıl, sonra foto silinir, talep anonimleşir (kimlik alanları boşalır; gider bağı kalır). Kesin süre hukuk/KVKK saklama-imha tablosuna işlenir (KV-8) — hukuk ajanı onayı gerekir.
- Aydınlatma: talep formunda kısa not "Talebiniz site yönetimi ve görevlendirilen hizmet sağlayıcıya iletilir" (TASLAK — AVUKAT ONAYI BEKLİYOR).
- Yetki: sakin yalnız kendi talebi; yönetici tüm site; her sorguda `siteId` filtresi; yükleme hız sınırı (P2 deseni, günde 10 talep/sakin).

## 9. AI kullanımı
- Girdi: baslik + aciklama (+ yer). Çıktı JSON: `{kategori, oncelik, guven (0-1), gerekce (1 cümle), varsayilanTedarikciKategorisi}`.
- Prompt fikri: "Site yönetim talebini kategori listesinden birine sınıfla; can güvenliği/su baskını/gaz/elektrik kaçağı/asansörde mahsur = ACİL; yalnızca verilen listeden seç; emin değilsen DIGER ve düşük güven."
- Kural katmanı ayrıca: anahtar sözcük güvenlik ağı ("gaz kokusu", "yangın", "mahsur") -> öncelik en az YUKSEK (AI yanıtından bağımsız). Acil durum uyarısı sakine: "Can güvenliği tehlikesi varsa 112/155 arayın" (formda sabit metin).
- AI **önerir**, yönetici kabul/değiştirir; gerekçe ve güven gösterilir. Sakine AI çıktısı gösterilmez.
- DEMO_MODE: anahtar yoksa seed'deki 6 örnek metin için hazır çıktı tablosu; bilinmeyen metinde kural tabanlı anahtar sözcük eşleşmesi + güven "düşük".
- v2: benzer/tekrar talep birleştirme ("3 sakin aynı asansör arızasını bildirdi"), aylık arıza özet raporu.

## 10. Kapsam dilimleri
**v1 (demo, S-M):** sakin talep açma + liste + detay + 1 foto (demo) · yönetici liste + kanban (menüyle durum geçişi; sürükle-bırak opsiyonel) · atama (Tedarikci) · öncelik · durum makinesi + olay günlüğü · AI öneri (hazır cevap) · bildirim simülasyonu (çan + giden kutusu) · gider taslağı bağlama · A5 kartı gerçek veriye bağlanır (sahte `Duyuru` kalır).
**v2:** sakin onaylı kapanış, çoklu foto, ortak alan talebi görünürlüğü, hedef süre ve gecikme raporu, otomatik sessiz saat, tekrar talep birleştirme, tedarikçi portal/e-posta, periyodik bakım ile bağ (bakım -> otomatik iş), iş başına maliyet raporu, WhatsApp (ayrı onay), gürültü kategorisi (hukuk).
Dışı: tedarikçi teklif toplama, mobil uygulama, gerçek SMS.

## 11. Sahte veri (seed)
8 talep, farklı durumlarda: asansör kapı arızası (ACİL, ATANDI, sahte "Yıldız Asansör A.Ş."), A blok çatı sızıntısı (DEVAM), otopark bariyer (YENI), bahçe sulama (BEKLEMEDE, neden: parça), merdiven ışığı (TAMAMLANDI, 1.250,00 TL gider taslağı bağlı), kapı zili (KAPANDI), temizlik şikâyeti (IPTAL), su sayacı sızıntısı (YENI). 4 sahte tedarikçi + 1 "Kapıcı (personel)" mevcut Tedarikci tablosundan. Fotoğraflar: nötr üretilmiş görseller (insan/plaka yok). Gerçek isim/telefon yok.

## 12. Kabul kriterleri
1. Sakin 390px'te talep açar (konu, açıklama, yer, 1 foto); 60 sn içinde listede "Alındı" görünür.
2. Yönetici panosunda yeni talep AI önerisiyle (kategori, öncelik, güven, gerekçe) görünür; Kabul/Değiştir çalışır; DEMO_MODE'da çağrısız.
3. Atama, öncelik, durum geçişi yalnız §4 kurallarıyla; geçersiz geçiş engellenir; her geçiş `IsOlay`'a yazılır.
4. Atamasız ATANDI, nedensiz BEKLEMEDE/IPTAL, notsuz TAMAMLANDI reddedilir.
5. Her durum değişikliğinde sakine portal bildirimi + giden kutusunda simüle satır; SMS metni karaktersiz, 70 karakteri aşmaz, ad/daire/borç içermez.
6. "Gider taslağı oluştur" TASLAK gider yaratır (kuruş Int), gider satırında iş bağlantısı; gider onayı mevcut akışta.
7. Sakin başka sakinin talebini/fotosunu göremez; farklı siteId erişimi 403; dosya URL'i yetkisiz açılmaz.
8. Foto sınır/tür kontrolü (3 adet, 5 MB, tür); form uyarı metni görünür.
9. Birim test: durum makinesi (tüm geçerli/geçersiz geçişler), hedef süre/gecikme kuralı, öncelik güvenlik ağı. Playwright: sakin aç -> yönetici ata -> tamamla -> gider -> sakin "Çözüldü".

## 13. Demo senaryosu (90 sn)
1. Sakin (telefon): "Asansör kapıda takılıyor" + foto -> gönder. 2. Yönetici: kırmızı kart, AI "Asansör · Acil, güven 0,94, gerekçe..." -> Kabul -> "Yıldız Asansör"e ata. 3. Sakin ekranı: "İşleme alındı" (bildirim çanı + giden kutusu: "Talebiniz guncellendi..."). 4. Yönetici: Tamamlandı + not -> "Gider taslağı oluştur" (4.800,00 TL) -> gider listesinde bağlantılı. 5. Sakin: "Çözüldü ✓". 6. Yönetici özet şeridi: açık/acil/gecikme.

## 14. Burak'a onay soruları
| Konu | Seçenekler | Öneri + neden |
|---|---|---|
| 1. Sakin talep açabilsin mi (demo) | a) evet, v1; b) yalnız yönetici açsın | (a): demo etkisinin kaynağı sakin-yönetici-gider zinciri; risk düşük (simülasyon) |
| 2. Personel nasıl modellenir | a) `Tedarikci.tur=PERSONEL` yeniden kullan; b) yeni personel tablosu | (a): yeni tablo yok, kapsam küçük; personel özlük/bordro ayrı iştir |
| 3. Fotoğraf v1 | a) 1 foto, yerel dosya; b) hiç foto, v2 | (a): "vay be"nin parçası; KVKK uyarısı + yetkili uç nokta ile risk yönetilir |
| 4. EXIF/konum temizleme | a) v1'de sunucuda yeniden kodla (yeni paket gerekir, ONAY); b) v1'de foto yalnız seed, yükleme v2 | (b) paket onayı istemeden: yüklemeyi demoda "örnek foto seç" ile simüle et, gerçek yükleme pilotta |
| 5. Gürültü/komşuluk kategorisi | a) v1'e koy; b) v2, hukuk görüşüyle | (b): üçüncü kişi kişisel verisi, şikâyet riski |
| 6. Saklama süresi | a) 2 yıl (öneri); b) hukuk ajanı belirlesin | (b) hukuk ajanına git: KV-8 tablosuna işlenecek, rakam hukuk onayı bekler |
| 7. Gider taslağı otomatik oluşsun mu | a) taslak, onay mevcut akışta; b) yalnız mevcut gidere bağla | (a): AI/otomasyon önerir, insan onaylar ilkesine uygun; hesap motoru değişmez |
| 8. Bildirim şablonları | a) §7 karaktersiz kısa metin; b) farklı metin | (a): ONAY-22 ile uyumlu; yeni şablonlar T6-T8 olarak İletişim şablonlarına eklenir (hukuk metin onayı) |
