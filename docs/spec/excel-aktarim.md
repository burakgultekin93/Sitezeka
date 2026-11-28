# SPEC — Excel (.xlsx) İçe Aktarma (V2-06)

Durum: TASLAK · Yazan: arge · Onay: Müdür → Burak · Bağımlılık: V2-00 (acilisFisi, cari, kasa), Kurulum sihirbazı (V2-11) · Paket: `exceljs` (ONAY-11 ✅) · Kaynak: rakip-analizi-2 P0-4 ("ücretsiz veri taşıma" vaadi), Yönetimcell Excel şablonu (hata mesajı belirsizdi), `docs/arastirma/rapor-yonetimcell-*.md` (Taşınmaz/Üye listesi sütunları). ⚠️ = hukuk/muhasebe, AÇIK SORU = karar bekliyor.

## 1. Kullanıcı değeri
Yöneticinin en büyük korkusu: "Yönetimcell'den/Excel'den veri taşıyamam." Bugün 48 daire elle kurulum ≈ 45-60 dk, devir bakiyesi + banka hareketleri ek ≈ 1 saat; hedef: dosya yükle → eşleştir → onayla ≈ 3-5 dk (tahmin; İŞ-01 gerçek dosyayla doğrulanır). Satır satır açıklayıcı hata sayesinde "neresi yanlış" aranmaz.
Hikâyeler: yeni yönetici (eski sistemden), muhasebeci (devir), geçiş danışmanı (SiteZeka ekibi).

## 2. Demo akışı (≤ 3 tık)
Başlarken → "Excel'den aktar" (tık 1) → **Yönetimcell dışa aktarımı** örneğini sürükle (demo: hazır sahte dosya "Kullan") → sihirbaz sütunları kendisi eşleştirir, 2 hatalı satır kırmızı ("Satır 14: arsa payı sayı değil: '1/48'" → tek tıkla "1/48 → 1 pay / 48 payda olarak oku" düzeltmesi) (tık 2) → önizleme "48 daire, 62 kişi eklenecek, 2 uyarı" → Onayla (tık 3) → başarı + "Geri al" düğmesi.

## 3. Kapsam
**İçi — 5 aktarım türü:** (A) daire/blok (blok, no, m², arsa payı/payda, kat, tip, aidat grubu, kişi sayısı) · (B) malik/kiracı (ad, soyad, rol, telefon, e-posta, giriş tarihi; daireye bağlanır) · (C) devir (açılış) bakiyesi: daire/cari + tutar (borç/alacak, B/A) + kalem; kasa/banka açılış bakiyeleri · (D) banka hareketi (tarih, açıklama, tutar, bakiye; mevcut CSV akışı xlsx'e genişler) · (E) birleşik "SiteZeka şablonu" (tek dosyada A+B+C sekmeler).
**Ön tanımlı biçimler:** "SiteZeka şablonu" (indirilebilir, doldurma açıklamalı, örnek satırlı, veri doğrulamalı hücreler: blok/rol açılır liste) ve "Yönetimcell dışa aktarımı" (**tahmini sütunlar** — gerçek örnek gelince doğrulanacak, İŞ-01): Blok, Kapı No/No, Ad Soyad, Durumu (Malik/Kiracı), Telefon 1/2, E-Posta 1/2, Bakiye ("1.000,00 ₺ (B)"/"(A)"), (TC Kimlik **alınmaz**).
**Dışı:** bulut/API ile doğrudan Yönetimcell bağlantısı, TCKN aktarımı (⚠️ minimizasyon: sütun varsa yok sayılır ve uyarılır), tahakkuk/ödeme geçmişi aktarımı (P1; yalnız devir bakiyesi), resim/belge aktarımı, .xls eski biçim (kullanıcıya "xlsx olarak kaydet" yönlendirmesi), makro.

## 4. Sihirbaz adımları (ekran)
1. **Dosya + tür:** sürükle-bırak (.xlsx; ≤ 5 MB, ≤ 5.000 satır — AÇIK SORU limit); tür seç (A–E) veya "Tahmin et"; biçim seç (SiteZeka şablonu | Yönetimcell | Diğer). Şablon indir düğmesi burada.
2. **Sayfa + başlık satırı:** ilk 5 satır önizleme; başlık satırı otomatik tahmin (ilk dolu satır), elle değiştirilebilir; birleşik hücre/boş satır uyarısı.
3. **Sütun eşleştirme:** her SiteZeka alanı için açılır liste (kaynak sütun) + güven rozeti ("Blok ← 'Blok' %100", "m² ← 'Brüt Alan' %70 — gerekçe: eş anlamlı"). Zorunlu alanlar işaretli; eşleşmeyenler kırmızı. Tahmin kural tabanlı (§6); "Bu eşlemeyi kaydet" (aynı site tekrar yükleyince hatırla).
4. **Doğrulama:** satır satır; özet: ✓ geçerli · ⚠ uyarı (düzeltilebilir) · ✗ hata (alınmaz). Tablo filtresi (yalnız hatalar), hücre içi düzeltme (kaydet), "tümünü şöyle düzelt" (ör. arsa payı kesir→pay/payda). Hatalı satırları indir ("hatalar.xlsx", açıklama sütunlu).
5. **Önizleme → Onayla:** "48 daire eklenecek · 3 güncellenecek · 62 kişi · devir toplamı 41.230,00 ₺ B / 1.800,00 ₺ A · açılış fişi önizlemesi (120/500/340 satırları)". Sorun varsa hatasız satırlarla devam seçeneği (varsayılan: kapalı, "tümü ya hiç" modu; AÇIK SORU).
6. **Sonuç:** eklenen/atlanan sayıları, `Aktarım` kaydı, **Geri al** (§5).

## 5. Kurallar
- Aktarım **tek transaction** (önizleme onaylanınca); `AktarimKaydi` oluşur; her oluşturulan kayıt `aktarimId` taşır (Daire, DaireKisi, Kisi, CariHesap, YevmiyeFis, BankaHareket).
- **Geri al:** kayıtlar aktarımdan sonra başka işlem görmediyse silinir/iptal edilir; görmüşse (tahakkuk/tahsilat bağlandı) engellenir + açıklama; devir fişi **silinmez, ters fiş** (finans kuralı K2). Dönem kilidi sonrası geri alma engellenir.
- **Eşleştirme kimliği:** daire = (blok, no); kişi = (ad+soyad normalize, telefon); aynı (blok,no) zaten varsa mod: "yoksa ekle / varsa güncelle (yalnız boş alanlar) / atla".
- **Devir:** tutar + yön (B = üye borcu: 120 B/500 A; A = üye alacağı: 500 B/340 A), kalem DEVIR, vade = açılış tarihi; `acilisFisi` (finans paketi) tek fişte tüm cariler + kasa/banka açılışı; cari bulunamazsa satır hata. Σ doğrulaması: önizlemede B ve A toplamları ayrı gösterilir. Devir tazminatı ayarı finans AÇIK SORU'suna bağlı.
- **Sayı/tarih/para ayrıştırma:** `1.234,56`, `1234.56`, `₺ 1.234,56 (B)`, `-100,00` Türkçe/İngilizce biçim tahmini (sütun örneklerinden), kuruşa Decimal (float yok); tarih `gg.aa.yyyy`, `yyyy-aa-gg`, Excel seri sayısı.
- **Doğrulama kuralları (kod → mesaj):** zorunlu boş → "Satır 7: 'No' boş"; m² ≤ 0 veya sayı değil → "Satır 9: m² sayı olmalı: '85 m2'" (+ öneri: "85"); arsa payı: varsayılan tek sayı (pay) + site paydası (ayar) veya pay + payda ayrı sütun; kesir metni varsayılan olarak hata → "Satır 14: arsa payı sayı değil: '1/48'" + tek tıkla öneri "kesir olarak oku (pay=1, payda=48)" (demoda bilinçli bozuk satır); payda ≠ site toplamı uyarısı (Σpay/payda ≠ 1 → ⚠ "arsa payları toplamı 0,98"); aynı (blok,no) dosyada tekrarlı; telefon biçimi (10-11 hane; sahte/yanlış → ⚠); e-posta biçimi; rol bilinmiyor → "Durumu 'Sahibi': Malik/Kiracı olmalı"; devir tutarı sayı değil; negatif tutar + B/A çakışması.
- Yinelenen aktarım koruması: aynı dosya özeti (hash) + tür tekrar yüklenirse uyarı.
- KVKK: dosya sunucuda yalnız aktarım süresince; yükleme belleğe okunur, kalıcı saklanmaz (yalnız eşleme ayarı ve hatalar özeti saklanır). Telefon/e-posta kişisel veri; TCKN reddedilir.

## 6. Motor/servis fonksiyonları (saf olanlar `packages/aktarim`)
`xlsxOku(buffer) → {sayfalar[{ad, satirlar[][]}]}` (exceljs, yalnız okuma katmanı) · `baslikSatiriTahmin(satirlar)` · `sutunEsle(basliklar, hedefAlanlar, biçim) → [{alan, kaynak, guven, gerekce}]` (kural: normalize et — küçük harf, Türkçe karakter, noktalama; eş anlamlı sözlük "kapı no|daire no|no|bağımsız bölüm"; ardından örnek veri tipi uyumu (sayı/tarih/telefon örüntüsü); benzerlik (Levenshtein) yalnız belirsizse; **AI çağrısı yok**) · `satirDogrula(tur, satir, esleme, baglam) → {durum, hatalar[{kod, sutun, mesaj, oneri}]}` · `paraAyristir`, `tarihAyristir`, `arsaPayiAyristir` · `aktarimOnizle(tur, satirlar, esleme, mevcutVeri) → {eklenecek, guncellenecek, atlanan, devirFisi?, uyarilar}` · `aktarimUygula` (servis, transaction) · `aktarimGeriAl` (servis) · `sablonUret(tur) → Buffer` (exceljs, doğrulamalı).
**AI (isteğe bağlı, P1):** kural yetersiz kalan başlıkları (ör. yabancı dil/tuhaf başlık) eşleştirmek için "sütun başlığı + 3 örnek değer → alan, güven, gerekçe"; DEMO_MODE'da hazır cevap; sihirbaz AI'sız tam çalışır.

## 7. Veri ihtiyacı / şema eki
Yeni: `AktarimKaydi {id, siteId, tur, biçim, dosyaAdi, dosyaOzet, eslemeJson, durum (ONIZLEME|UYGULANDI|GERI_ALINDI), eklenen, guncellenen, atlanan, hataOzet JSON, olusturan, olusturma, geriAlmaTarihi?}` ve `AktarimEsleme {siteId, tur, biçim, eslemeJson}` (@@unique siteId+tur+biçim). Mevcut tablolara opsiyonel `aktarimId String?` (Daire, Kisi, DaireKisi, CariHesap, YevmiyeFis, BankaHareket). Demo dosyaları: `demo-dosyalar/aktarim/` — sahte (a) SiteZeka şablonu dolu, (b) "Yönetimcell dışa aktarımı (tahmini)" 48 daire, 2 bilinçli hata, (c) banka hareketi xlsx. Sahte veri; gerçek ad/TCKN/telefon/IBAN yok.

## 8. Hukuki risk ⚠️
KVKK (6698): yöneticinin başka sistemden kişi verisi aktarması = veri sorumlusu yönetim, SiteZeka veri işleyen; aktarım öncesi "Verilerin aktarılmasına hukuki dayanağınız var" onay kutusu + aydınlatma notu (hukuk ajanı metni). TCKN alınmaz. Devir bakiyesi: eski yönetimden devir tutanağı/ibra ilişkisi, devirde tazminat işleyişi → ONAY-14 varsayımları. Rakip sisteme ait şablon/yapı kullanımı: yalnız kullanıcının kendi dışa aktarım dosyasını okuma; marka/ekran kopyası yok (pazarlama dilinde "Yönetimcell uyumlu" ifadesi marka riski → İŞ-hukuk).

## 9. Kabul kriterleri (test edilebilir)
1. SiteZeka şablonu indir → doldur → yükle: 48 daire/62 kişi hatasız aktarılır; Σ m² ve Σ arsa payı kaynak dosyayla eşit.
2. `sutunEsle`: Yönetimcell tahmini başlıkları ve 10 farklı yazımlı başlık (Türkçe karakter/boşluk/büyük harf varyasyonu) ≥ %90 doğru eşleşir; her eşleşmede güven + gerekçe döner.
3. Hatalı satır mesajları birebir biçimde ("Satır 14: arsa payı sayı değil: '1/48'" demo girdisi için) üretilir; satır numarası dosyadaki gerçek satırdır (başlık ofseti doğru).
4. `paraAyristir`: `1.234,56`, `1234.56`, `₺ 1.234,56 (B)`, `100,00 ₺ (A)`, `-5` doğru kuruş ve yön; float kullanılmaz.
5. Önizleme veritabanına yazmaz (test: önizleme sonrası kayıt sayısı değişmez); onay tek transaction (ortadaki hata → hiçbir şey yazılmaz).
6. Devir aktarımı `acilisFisi` üretir: fiş dengeli, 120/500/340 yönleri doğru, kontrol.ts K-A/K-C geçer; `tahsilatOrani` etkilenmez.
7. Geri al: başka işlem görmemiş aktarım tamamen geri alınır (devir ters fişle); işlem görmüşse engellenir ve nedeni söylenir; ikinci geri al engellenir.
8. Aynı dosya iki kez → uyarı; mod "atla" ile mükerrer daire oluşmaz.
9. TCKN sütunu içeren dosya: sütun yok sayılır, uyarı gösterilir, veri hiçbir yerde saklanmaz.
10. Hata dosyası indir: yalnız hatalı satırlar + "hata açıklaması" sütunu; 5.000 satır < 10 sn işlenir.

## 10. Yönetimcell'den farkımız
Yönetimcell'in Excel şablonunda hata mesajı belirsizdi (rakip analizi). Biz: (a) **satır numaralı, nedenli, düzeltme önerili** hata + tek tıkla toplu düzeltme, (b) otomatik sütun eşleştirme (güven + gerekçe), (c) önizleme + **geri al**, (d) devir bakiyesi muhasebe fişiyle birlikte, (e) rakipten geçiş için "Yönetimcell dışa aktarımı" ön tanımı ("ücretsiz veri taşıma" vaadi), (f) hata dosyası indirme.

AÇIK SORU: (1) Yönetimcell gerçek sütunları (İŞ-01). (2) "Tümü ya hiç" mi "hatasızları al" mı varsayılan? (3) Dosya/satır limitleri. (4) Mevcut daire güncelleme modunda hangi alanlar ezilir? (5) Banka hareketi xlsx'te mükerrer tespit anahtarı (tarih+tutar+açıklama hash) mevcut CSV akışıyla aynı mı?
