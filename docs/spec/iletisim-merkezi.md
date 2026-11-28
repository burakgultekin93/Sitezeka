# SPEC — İletişim Merkezi (V2-07)

Durum: TASLAK · Yazan: arge · Onay: Müdür → Burak · Bağımlılık: V2-00 (cari, borç motoru), asistan taslakları (`packages/asistan`), V2-09 (davet) · ONAY-12 ✅: demoda **simülasyon** (giden kutusu + kredi sayacı); **gerçek gönderim yok**, gerçek sağlayıcı pilot öncesi Burak.
Kaynak: rakip-analizi-2 §2.7 (#74-82, P0-6), rapor-yonetimcell-2 (SMS sekmeleri, parametreler, "aynı kişiye birleştir", ileri tarih, kredi sayacı), `docs/hukuk/hatirlatma-incelemesi.md`. ⚠️ = hukuk, AÇIK SORU = karar bekliyor.

## 1. Kullanıcı değeri
Bugün: borçlu listesini çıkar, tek tek mesaj yaz/WhatsApp'tan kopyala ≈ 30-45 dk/ay; Yönetimcell: 4 sekmeli SMS ekranı, ≈ 5 dk, ama sabit parametre, ton yok, önizleme yok. Hedef: kitle seç → şablon → önizle → onayla ≈ 1-2 dk. Yönetici hiçbir mesajı onaysız göndermez; sakin yalnız **kendi** borcunu görür.
Hikâyeler: yönetici ("borçlulara bu ayın hatırlatmasını gönder"), yönetici ("malike kiracı borcunu bildir"), yönetici ("genel kurul çağrısı herkese"), muhasebeci ("e-posta ile ekstre").

## 2. Demo akışı (≤ 3 tık)
İletişim → şablon kartı "Borç bildirimi" (tık 1) → kitle: "Borçlular · 61-90 gün dilimi" (tek açılır liste; "23 kişi, 1 kişiye birleştirilmiş 2 mesaj") → önizleme ilk 3 alıcı gerçek parametrelerle + "148 karakter · 1 SMS · 23 SMS kredi" → "Gönder (simülasyon)" (tık 3) → Giden kutusu: 23 satır "simüle edildi" ✓ + kredi 500 → 477.
Alternatif giriş: asistan "Borçlulara hatırlatma hazırla" → taslaklar **"Toplu gönderime aktar"** (tık 1) → aynı önizleme.

## 3. Kapsam
**İçi:** şablon kütüphanesi · parametre sistemi · alıcı seçimi (kitle filtreleri) · "aynı kişiye birleştir" · önizleme · karakter/SMS hesabı · kredi sayacı · ileri tarihli gönderim (simüle zamanlayıcı) · giden kutusu (durum izleme) · SMS + e-posta kanalı · asistan taslağından kuyruğa aktarma · KVKK/İYS denetimleri.
**Dışı:** gerçek SMS/e-posta sağlayıcı entegrasyonu (para; ONAY), WhatsApp (P2, rakipte Apsiyon'da var), push bildirim, çift yönlü yanıt/inbox, sakin portalı mesajlaşması, zengin e-posta editörü (basit metin + ekstre eki bağlantısı), reklam/kampanya ileti (hiç yok), gelen SMS.

## 4. Şablon kütüphanesi (v1; sistem şablonu salt okunur, kopyalanıp düzenlenir, "kendi şablonum olarak kaydet")
| # | Şablon | Kanal | Varsayılan kitle | Parametreler |
|---|---|---|---|---|
| T1 | Borç bildirimi (NAZİK / RESMİ ton) | SMS + e-posta | borçlu cariler | {ad} {daire} {borc} {anapara} {tazminat} {son_odeme} {tarih} {site_ad} {iletisim} {portal_linki} |
| T2 | Kiracı borcunu malike bildir | SMS + e-posta | kiracı carisi borçlu olan dairelerin malikleri | {malik_ad} {kiraci_ad} {borc} {donem} {daire} |
| T3 | Toplantı çağrısı | SMS + e-posta | tüm üyeler | {ad} {toplanti_tarihi} {saat} {yer} {gundem_ozet} {cagri_linki} |
| T4 | Genel duyuru (serbest metin) | SMS + e-posta | seçilen | {ad} {daire} {site_ad} + serbest |
| T5 | Sakin davet (portal giriş) | SMS | tüm üyeler veya "hiç giriş yapmamış" | {ad} {portal_linki} {davet_kodu} (DEMO: kod ekranda, V2-09) |
Borç şablonları ton seçer (NAZİK/RESMİ) — metinler `hatirlatma-incelemesi.md §4`'teki avukat öneri metinlerinin kısa SMS formu; e-posta tam metin. Yasaklı ifade denetimi (§6 K7). Her hukuki içerikli şablon `TASLAK — AVUKAT ONAYI BEKLİYOR` etiketi taşır (ekran etiketi; mesaj gövdesine yazılmaz).
**SMS formu (kısa):** "Sn. {ad}, {tarih} itibarıyla {daire} için {borc} tutarında ödenmemiş bakiye görünmektedir. Ayrıntı: {portal_linki} {site_ad}" (veri minimizasyonu: tam döküm SMS'e konmaz; hukuk §3).
**Parametre değiştirme:** `{param}` söz dizimi (Yönetimcell `<param>` ile uyum için içe aktarırken `<adsoyad>`→`{ad}` dönüşümü); editörde parametre düğmeleri; bilinmeyen parametre → hata; dolduramayan (eksik veri) → alıcı "atlandı: telefon yok / borç yok" listesine.

## 5. Ekranlar
`/iletisim`: sekmeler **Yeni mesaj · Giden kutusu · Şablonlar**; üstte kredi sayacı ("SMS kredisi: 477") + "Demo: simülasyon, gerçek gönderim yok" rozeti.
**Yeni mesaj (3 adımlı tek sayfa):** (1) şablon seç/serbest metin; kanal (SMS/e-posta/ikisi); ton. (2) **Alıcılar:** kitle açılır listesi — Tümü · Blok seç · **Borçlular** (min. borç) · **Yaşlandırma dilimi** (0-30/31-60/61-90/90+) · **Kiracılar** · Malikler · Seçili daireler · Harici liste (elle numara; KVKK uyarılı); sayaçlar: "N kişi, M telefonu yok, K e-postası yok"; liste altında işaretlenebilir satırlar. Seçenekler: **"Aynı kişiye giden mesajları birleştir"** (varsayılan açık; aynı telefon/e-posta ≥ 2 daire → tek mesajda toplam + daire listesi), "İcradaki borçları dahil et" (V2-10 gelince), "İleri tarihli gönder". (3) **Önizleme:** ilk 3 alıcının gerçek doldurulmuş metni + sayfa (< ← → >), karakter sayısı, SMS adedi, **toplam kredi** ve yeterlilik uyarısı; sabit KVKK uyarısı ("Yalnız muhataba gönderilir; ortak alanda paylaşmayın"); "Gönder (simülasyon)".
**Giden kutusu:** satır: tarih, alıcı (maskelenmiş telefon `05xx xxx 12 34`), daire, kanal, durum, kredi, mesaj önizleme; durum **TASLAK · ZAMANLANDI · SIMULE_EDILDI · BASARISIZ_SIM · IPTAL** (gerçek "gönderildi/iletildi" **gösterilmez**; demo rozeti "gönderilmedi — simülasyon"); partiye göre grupla, parti detayı, ileri tarihliyi iptal et, "demo zamanını ilerlet" (zamanlayıcı simülasyonu), CSV/Excel çıktı.
Asistan: taslak kartlarında "Toplu gönderime aktar" düğmesi.

## 6. Kurallar
- K1 **İnsan onayı:** gönderim yalnız "Gönder" tıklamasıyla; AI/asistan taslağı kuyruğa doğrudan düşmez, önce önizleme.
- K2 Her alıcıya **yalnız kendi** verisi (daire bazlı üretim); başka daire/kişi adı, toplam site borcu, sıralama metne girmez. Birleştirmede yalnız aynı kişinin daireleri.
- K3 Kiracı borcu bildirimi yalnız **malike** (T2); kiracıya malik borcu veya başka kiracının bilgisi gitmez. Sorumluluk ayarına (ONAY-14: aidat malik birincil, kiracı müteselsil) göre kitle hesaplanır.
- K4 Borç tutarı motordan (`bakiyeHesapla`, hesap tarihi bugün/seçili); mesajda "tutarlar bilgilendirme amaçlıdır, ödeme tarihine göre değişebilir" ibaresi (e-postada, SMS'te portal bağlantısı).
- K5 Karakter/SMS: GSM-7 vs UCS-2 ayrımı; **Türkçe karakter (ş, ğ, ı, İ, ç) UCS-2'ye düşürür**: tek parça 70, çok parça 67 karakter; GSM-7 160/153. Önizleme "Türkçe karakterli: 70 karakter/SMS" gösterir; opsiyon "Türkçe karakterleri sadeleştir" (yönetici seçer; varsayılan kapalı). Kredi = Σ alıcı × SMS adedi. AÇIK SORU: Türk operatör/sağlayıcı kuralı (Türkçe karakter desteği "GSM-7 Türkçe" tek-shift tablosu) sağlayıcıya göre; pilotta İleti Merkezi'ne göre doğrulanacak, demoda 70/67 kuralı.
- K6 Kredi: demo başlangıç 500; yetersizse gönderim engellenir ("Eksik: 23 SMS; kredi yükle (pilotta ücretli)"); e-posta kredi harcamaz. Kredi düşümü parti onayında tek transaction.
- K7 **Yasaklı ifade denetimi:** gövdede "icra, ihtar, haciz, dava, yasal yollara, hukuki işlem, son uyarı, derhal, tahsil, ilan, pano" ve reklam/tanıtım (SiteZeka tanıtımı, kampanya, link kısaltıcı) varsa uyarı (serbest metinde engelle/override yönetici gerekçesiyle). Hukuk testi regex'i genişletilmiş (`hatirlatma-incelemesi` 1.9).
- K8 **Rıza/İYS:** işlem/bilgilendirme niteliği; ticari ileti yok; yine de iletişim izni alanı (`iletisimTercihi`: SMS/EPOSTA/IKISI/YOK) — "YOK" olana gönderilmez, atlanan listesinde görünür.
- K9 Telefon/e-posta doğrulaması (biçim); yanlış numara riskine karşı partide "son güncelleme tarihi" eski numaraya ⚠ rozet.
- K10 Mesaj gövdesi `GidenMesaj`'da saklanır (saklama/imha politikası ayarı: 90 gün varsayılan, ⚠ hukuk); giden kutusu rol bazlı (V2-09: sakin göremez).
- K11 Grup kanalına (WhatsApp grubu vb.) gönderim seçeneği sunulmaz; "Kopyala" düğmesi yok.

## 7. Servis/motor fonksiyonları (saf: `packages/iletisim`)
`parametreDoldur(sablon, veri) → {metin, eksik[]}` · `sablonDogrula(metin) → {bilinmeyenParam[], yasakliIfade[]}` · `smsSay(metin) → {karakter, kodlama: GSM7|UCS2, parca, kalanKarakter}` · `kitleSec(filtre, baglam) → Alici[]` (kural; yaşlandırma dilimi `packages/hesap`'tan) · `mesajlariUret(sablon, alicilar, {birlestir}) → Mesaj[]` (birleştirme: aynı normalize telefon/e-posta anahtarı; tutar toplamı Decimal) · `krediHesapla(mesajlar)` · `simuleGonder(parti, krediDurumu) → partiSonuc` (deterministik; belirli telefon son hanesi → BASARISIZ_SIM örneği, demo için 1-2 başarısız) · `asistanTaslagiAktar(taslaklar) → Mesaj[]`. Servis: `partiOlustur`, `partiOnayla` (kredi düş + `GidenMesaj` yaz), `zamanlayiciCalistir(simuleTarih)`.
**AI:** yalnızca (a) asistanın taslak metni (mevcut; "ton: NAZİK/RESMİ" seçilen, girdi daire/ton, **isim/tutar LLM'e gitmez**), (b) serbest metin için "daha kısa yap / nazik yap" önerisi (girdi: metin; çıktı: öneri + "neden"); alıcı seçimi, birleştirme, hesaplar **kural**. DEMO_MODE: hazır örnek taslak/öneri.

## 8. Veri ihtiyacı / şema eki
Yeni: `MesajSablonu {id, siteId?, kod, ad, kanal, ton?, govde, eposta Konu?, sistem Boolean, aktif}` · `MesajPartisi {id, siteId, ad, sablonKodu, kanal, kitleJson, birlestir Boolean, durum, toplamKisi, toplamKredi, zamanlama DateTime?, olusturan, onaylayan, olusturma}` · `GidenMesaj {id, siteId, partiId, kisiId, daireId?, kanal, telefon?/eposta? (maskeli görüntü), govde, karakter, parca, kredi, durum, hataNedeni?, simuleTarih?}` · `SmsKredi {siteId @unique, bakiye, sonYukleme}`. `Kisi.iletisimTercihi`, `Kisi.telefon/eposta` mevcut/eklenir. Demo seed: kredi 500; 5 sistem şablonu; geçmişte 2 parti örneği; telefon/e-posta sahte (05xx numaralar test aralığı).

## 9. Hukuki risk ⚠️
KVKK: borç bilgisi yüksek etkili kişisel veri; SMS'te minimizasyon, yanlış numara = ihlal riski, giden kutusu saklama süresi, ortak alan/grup paylaşımı engeli, aydınlatma atfı satırı. İYS/6563: borç bildirimi bilgilendirme (DOĞRULANMADI), reklam yok; pilot SMS başlık/operatör kayıtları. Kiracıya gönderim (m.22 sorumluluk, ONAY-14 varsayımı; T2 malike). Ton/yasaklı ifade: ihtar niteliği taşımamalı (ihtar ayrı modül V2-10). Metinler `TASLAK — AVUKAT ONAYI BEKLİYOR`; gönderici başlığı/telefon doğrulaması pilot öncesi. SiteZeka linki mesajda ticari ileti sayılabilir → portal linki site adına.

## 10. Kabul kriterleri (test edilebilir)
1. `smsSay`: 160 GSM-7 karakter = 1 SMS, 161 = 2 (153/parça); "ş/ğ/ı" içeren 70 → 1, 71 → 2 (67/parça); emoji/uzun metin doğru parça; boş metin hata.
2. `parametreDoldur`: tüm T1-T5 parametreleri doldurur; bilinmeyen `{x}` hata; eksik veri (borç yok) alıcıyı "atlandı: gerekçe" listesine koyar.
3. Birleştirme: aynı telefonlu 2 daire → tek mesaj, tutar toplamı = iki borcun toplamı (kuruş doğru), daire listesi her ikisini içerir; birleştirme kapalıysa 2 mesaj.
4. Kitle: "Borçlular · 61-90 dilimi" sonucu yaşlandırma raporu (V2-05 R11) dilimiyle aynı daire kümesi; "Kiracılar" yalnız aktif kiracı carileri; T2 yalnız borçlu kiracısı olan maliklere gider.
5. Önizleme ilk 3 alıcıyı gerçek verilerle gösterir; veritabanına `GidenMesaj` yazmaz; başka dairenin adı/tutarı metinde yoktur (otomatik test: her mesaj yalnız kendi dairesinin tutarını içerir).
6. Kredi: 23 SMS onayı → bakiye 500 → 477; yetersiz kredide gönderim engellenir, bakiye değişmez; e-posta kredi düşmez; iptal (zamanlanmış) krediyi iade eder.
7. Giden kutusu durumları yalnız SIMULE_EDILDI/BASARISIZ_SIM/ZAMANLANDI/IPTAL; hiçbir ekranda "gönderildi/iletildi" yazmaz; ağ çağrısı yok (test: giden HTTP mock'u çağrılmaz).
8. Yasaklı ifade ("icra", "yasal yollara", reklam metni) → uyarı; serbest metin override gerekçesi kaydedilir.
9. Asistan taslakları "Toplu gönderime aktar" ile partiye dönüşür; onaysız kuyruğa düşmez; "neden" (kitle gerekçesi) gösterilir.
10. `iletisimTercihi = YOK` olan alıcıya mesaj üretilmez ve atlanan listesinde görünür; telefon maskeleme giden kutusunda uygulanır.

## 11. Yönetimcell'den farkımız
Yönetimcell: 4 sekmeli ekran, `<param>` sabit, ton yok, önizleme yok, SMS sayacı var. Biz: (a) **önizleme (ilk 3 gerçek alıcı)** + kredi/karakter şeffaflığı (Türkçe karakter uyarısı), (b) yaşlandırma dilimine göre kitle ve tek ekran şablon+kitle, (c) NAZİK/RESMİ ton + yasaklı ifade/KVKK korumaları (avukat gözü), (d) asistan taslağından tek tıkla gönderim kuyruğu, (e) giden kutusu durum şeffaflığı, (f) kiracı borcunu malike bildir + birleştir (eşdeğer) ama sorumluluk ayarıyla uyumlu.

AÇIK SORU: (1) Demo kredi başlangıcı 500 mü? (2) E-posta HTML ekstre eki P1 mi? (3) Zamanlayıcı simülasyon "demo saati" düğmesi mi? (4) Türkçe karakter sadeleştirme varsayılanı. (5) WhatsApp P2 mi? (6) Giden kutusu saklama süresi (hukuk).
