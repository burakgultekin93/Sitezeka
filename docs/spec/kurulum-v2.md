# Spec: Yeni Site İlk Kurulum v2 ("Kurulum tablosu")

Görev KR-2 · Yazan: arge · Tarih: 2026-12-11 · Durum: **Müdür onayı bekliyor** · Kod yok.
Girdiler: `docs/qa/KR-QA.md`, `docs/arastirma/rapor-yonetimcell-1.md` (11.47.43 / 11.50.10), `docs/spec/dosyadan-kurulum.md`, `docs/spec/excel-aktarim.md`.
Karar: sanal üyelerle deneme sitesi YOK (KARARLAR 2026-12-11).

## 1. Kullanıcı değeri

Yönetici (yeni siteyi ilk kez kuran, çoğunlukla Yönetimcell/Excel'den geçen) **tek tabloda** tüm daireleri, malik/kiracıyı, arsa payını ve devir bakiyesini girer; "Kur"a basar; site, daireler, kişiler, aidat ayarı ve açılış fişi tek işlemde oluşur. Bugün (v1) bloklar sihirbazda, kişiler ayrı ekranda, pay yok, devir ayrı Excel akışında: ~45-60 dk ve yarım kalma riski. Hedef: 30 daireli site için Excel'den yapıştırarak **≤ 10 dk**, F5'te kayıpsız.

| Konu | Yönetimcell'den aldığımız | Farkımız |
|---|---|---|
| Her daire = bir satır tek tablo | Evet (kapı no, aidat, malik, tel, devir, kiracı, tel, devir) | Blok, tür, m², **arsa payı**, kat de aynı tabloda (YC'de yok, hazirunda 0,00 çıkıyor) |
| Açılış (devir) tarihi zorunlu, devir kırmızı | Evet | Malik ve kiracı devri ayrı; B/A (borç/alacak) açık; **tek açılış fişi** ve Σ kontrolü |
| Excel'den aktarım | Şablon + yükleme | Tabloya doldurur, **siteyi kurmadan** düzeltilir; hata nedenli ("İşlemde hata oluştu" yok) |
| Sanal üyeler / demo | Var | **Yok** (karar); yerine örnek satır + "Örnek Excel şablonu indir" |
| Kaydet ile bitir | Evet; bitiş sayfası bozuk ("18 gider/ekle") | Özet + tek "Kur"; bitiş = "İlk aidatı borçlandır" yönlendirmesi |
| Daire başına farklı aidat | Elle her satıra | Aidat kuralı (sabit / pay / m²) + satırda istisna (override) |
| Tek tek uyarı modalları | Evet | Hücrede kırmızı + neden; üstte özet "5 satırda sorun" |

## 2. Akış

Üstte 4 adımlı ilerleme; her adımda Geri/Devam. Tüm durum taslakta (§3).

**Adım 1 — Site bilgisi.** Ad (≥2 harf), il, ilçe, adres (ops.), blok sayısı (1-26) ve **blok adları** (varsayılan "A Blok", "B Blok"…; tek bina = "Ana Bina", blok adı sorulmaz). "Açılış (devir) tarihi" zorunlu (varsayılan: bu ayın 1'i; tarih yardımı: "Eski yönetimden devraldığınız tarih"). Her blok için daire sayısı (hızlı doldurma). v1'deki "kat × daire" sihirbazı kalkar; yerine blok başına tek sayı + "Tablo satırlarını oluştur".

**Adım 2 — Kurulum tablosu (asıl ekran).** Satırlar Adım 1'den otomatik gelir (A-1…A-12, B-1…B-8). Sütunlar:

| Sütun | Zorunlu | Not |
|---|---|---|
| Blok | evet | açılır liste (Adım 1 blokları) |
| No | evet | metin ("1", "12A"); (blok, no) tekil |
| Tür | evet | Konut (varsayılan) / İşyeri / Depo / Otopark / Diğer |
| Kat | hayır | sayı veya "Zemin" |
| m² | hayır* | ondalık; *aidat "m²" ise zorunlu |
| Arsa payı (pay) | hayır* | tam sayı; payda tek alan (aşağıda); *aidat "arsa payı" ise zorunlu |
| Malik ad soyad | hayır (uyarı) | boşsa "Malik bilgisi girilmedi" rozeti |
| Malik telefon | hayır | zorunlu DEĞİL; biçim 10-11 hane |
| Kiracı ad soyad / telefon | hayır | kiracı yoksa boş |
| Açılış bakiyesi malik + **B/A** | hayır | tutar + Borç/Alacak; boş = 0 |
| Açılış bakiyesi kiracı + B/A | hayır | yalnız kiracı adı doluysa açılır |
| Aidat (istisna) | hayır | boşsa Adım 3 kuralı; doluysa bu daireye sabit |

- **Payda:** tabloda tek alan "Arsa payı paydası" (ör. 12000). Üstte canlı toplam: "Σ pay = 11.940 / 12.000 — 60 eksik" (yeşil = eşit; sarı = fark, **engel değil**, uyarı; Kat Mülkiyeti'nde pay toplamı ≠ payda çoğunlukla bir hatadır ama bazı sitelerde yazım eksiği olur).
- **Yapıştırma:** hücreye Excel'den çok satır × çok sütun yapıştırılabilir (TSV); imleç hücresinden itibaren dolar; satır yetmezse "12 yeni satır eklensin mi?" Sütun sırası tablo sırasıdır; başlık satırı yapıştırılırsa algılanır ve atlanır (`sutunTahmin` ile başlıktan eşleme).
- **Excel dosyasından doldur:** düğme → mevcut `packages/aktarim` hattı (şablon + Yönetimcell biçimi, `sutunTahmin`, `satirDogrula`, `paraAyristir`, `arsaPayiAyristir`, `telefonNormalle`) çalışır; sonuç **tabloya doldurulur, DB'ye yazılmaz**. Dosyada malik/kiracı ayrı satırlarsa (YC dışa aktarımı) tek daire satırına birleştirilir. TCKN sütunu yok sayılır, uyarılır. Eşleme ekranı mevcut; "Tabloya aktar" son adımdır.
- **Satır işlemleri:** satır ekle (altına), sil (onay yok; geri al tek tık — taslakta), çoğalt, "bloğa 5 satır ekle". Sürükle-sırala yok (kapsam dışı). Klavye: Tab/Enter/oklar ile gezinme.
- **Hücre doğrulama (anında, hücre çıkışında):** kırmızı çerçeve + altında neden; üstte "5 satırda 7 sorun · ilkine git". Kurallar (hepsi `packages/aktarim` doğrulayıcısını yeniden kullanır): (blok,no) tekrar; no boş; m² ≤ 0/sayı değil ("85 m2" → öneri "85"); pay ≤ 0 veya sayı değil, kesir "1/48" → öneri tek tıkla pay/payda; telefon biçimi (uyarı); tutar sayı değil; negatif tutar + B/A çakışması; kiracı telefonu var ama ad yok.
- **Toplu araçlar (araç çubuğu):** "Seçili hücrelere aynı değeri yaz" (ör. tüm m²), "Payları eşitle" (payda ÷ daire sayısı; kalan kuruş yok, tam sayı ise artığı son satıra uyarıyla), "Tümünü Konut yap".

**Adım 3 — Aidat.** Seçenekler: Sabit tutar / Arsa payına göre / m²'ye göre / Sonra belirleyeceğim. Tutar (₺, kuruşlu). Arsa payı: "toplam aidat bütçesi" (aylık toplam) girilir, daireye pay oranında bölünür (kuruş artığı: mevcut HS kuralı — kesri büyük, beraberlikte arsa payı büyük, sonra A-1 sırası); m²: aynı mantık veya "m² başına ₺". Vade günü (1-28, varsayılan 1... **AÇIK SORU 3**); gecikme ayarı varsayılanları (ONAY-04: gün bazlı, aylık %5 ÷ 30; "Ayarlardan değiştirilebilir" notu). **Seçilen kural için tabloda eksik alan varsa** (pay veya m²) seçim engellenmez ama "Devam" yerine panel: "7 dairede arsa payı eksik: A-3, A-4, B-1, …" + **"Tabloya dön ve eksikleri göster"** (Adım 2'de o satırlar vurgulu, filtre "yalnız eksikler") + "Sabit tutara geç" + "Eşit dağıt". Eski hata cümlesi ("Paylar eşitse…") kalkar. Önizleme tablosu: "A-1: 1.250,00 ₺ … Toplam 25.000,00 ₺/ay".

**Adım 4 — Özet + Kur.** Kartlar: site; "20 bağımsız bölüm, 2 blok"; "Malik bilgisi girilmeyen: 3 daire" (liste açılır; engel değil); arsa payı toplamı/payda; aidat kuralı ve aylık toplam; **devir özeti**: "Borç devri 41.230,00 ₺ (B) · Alacak devri 1.800,00 ₺ (A) · Açılış fişi: 1 fiş, N satır, tarih 01.12.2026". Aydınlatma notu (§6). "Kur" tek işlem (§5). Çift tıklama koruması (düğme pasif + işlem anahtarı).

**Sonrası.** Panel yerine **"Siteniz hazır" ekranı**: sayılar (daire, kişi, devir toplamı) + birincil düğme "İlk aidatı borçlandır" (Borçlandır ekranını site + tutar + vade önceden dolu açar) + ikincil: "Daireleri gör", "Kasa/banka açılış bakiyesini gir", "Excel ile eksikleri tamamla". Yönlendirme ham sayfa değil.

## 3. Taslak kaydı

**Öneri: sunucuya (KurulumTaslagi), localStorage değil.** Gerekçe: (1) tablo kişi adı/telefon içerir; tarayıcı depolaması gizlilikte zayıf, ortak bilgisayarda kalır (KVKK/veri minimizasyonu); (2) cihaz değiştirme (telefon→bilgisayar) çalışır; (3) QA #3 "yenilemede kayıp" tam kapanır; (4) oturum çerezi zaten var. Eksi: yazma yükü → **debounce 800 ms + hücre blur'unda**, yalnız değişen JSON tek satır; boyut ≤ 1 MB (≈ 300 daire).
- Kayıt: kullanıcı başına **en fazla 1 aktif taslak** (ek site için de ayrı değil, tek; AÇIK SORU yok, basit). Üstte "Taslak kaydedildi 14:32" göstergesi; ağ hatasında "Kaydedilemedi, tekrar denenecek" + localStorage'a **kişi verisiz** şekilde değil, **hiç yazılmaz**; çevrimdışıyken uyarı.
- F5/çıkış/geri dön: `/kurulum` taslak varsa "Kaldığınız yerden devam (Adım 2, 14:32)" ve "Taslağı sil, baştan başla" (onay penceresi; sunucudan fiziksel silinir; bu bir DenetimIzi kaydı yazar ama içeriği yazmaz).
- Saklama: başarılı "Kur"da taslak **hemen silinir**; kurulmayan taslak **30 gün** sonra silinir (zamanlanmış temizlik veya okuma anında süresi dolmuşsa sil). KVKK saklama listesine (ONAY-27 ailesi) madde olarak eklenmeli → hukuk.
- Sürüm: `surum` alanı; şema değişirse eski taslak uyumsuzsa "Taslak yeni sürümle uyumsuz, silinecek" (veri kaybı uyarısı ile).
- Eşzamanlı iki sekme: son yazan kazanır; `guncellendi` farkı varsa "Başka bir sekmede değiştirilmiş, yenile?".

## 4. KR-QA maddelerinin kapanışı

| KR-QA madde | Çözüm |
|---|---|
| #1 KRİTİK Excel bağlantısı sihirbazı sıfırlıyor | Excel artık sihirbaz **içinde** ("Excel dosyasından doldur", Adım 2); /aktarim'e dış bağlantı yok; middleware sitesiz kullanıcı için yeni uç (§5) izinli; taslak sayesinde sayfa dışına çıkılsa bile kayıp yok |
| #2 YÜKSEK Arsa payı seçilince pay girilemiyor | Pay tabloda Adım 2'de girilir; Adım 3'te eksikler isimli listelenir ve tabloya dönüş düğmesi var; varsayılan seçenek "Sabit tutar" (ticari modda da "Sonra" varsayılanı kalkar, çünkü kurulumda "Kur" aidatsız da geçerli: "Sonra" seçilebilir ama pay/hata yolu yok) |
| #3 YÜKSEK F5'te kayıp | Sunucu taslağı (§3) |
| #6 ORTA "Malik bilgisi girilmedi" metni Daireler'de yok | Kurulumda boş malik satırına "Malik bilgisi girilmedi" rozeti; Daireler listesi ve "Siteniz hazır" özeti aynı metni gösterir (frontend: Daireler'de boş malik rozeti) |
| #7 ORTA Yeni sitede "demo siteyi gösteriyor" bandı | Bant koşulu: yalnız seçili site ≠ ekranın veri kaynağı olduğunda; kurulum sonrası sitenin kendi verisi → bant yok. Kabul: K-5. (Kök neden frontend/backend incelemesi; ekranlar `siteId` ile çalışıyorsa bant kaldırılır) |
| #10 ORTA Kayıt 429 mesajı / /kayit 404 | Kapsam dışı (kayıt akışı); açık madde: 429'da Türkçe "Çok sık deneme, 5 dk sonra" mesajı ayrı görev |
| #11 DÜŞÜK negatif tutar mesajı | Hücre doğrulamada ayrı kodlar: "Tutar sayı olmalı: 'abc'" / "Tutar negatif olamaz; alacak için A seçin" |
| #23-24 ortam bağımlı e2e | Kapsam dışı (qa); yeni e2e `ACIK_KAYIT` bağımsız yazılır |
| #4, 5, 8, 12-20 (OK) | Korunur (kabul: gerileme olmasın): blok 1-26 uyarısı, ek site "Yeni site kur"+Vazgeç, 390px taşma 0 |

## 5. Veri / şema, sunucu eylemleri, siteKur ilişkisi

**Şema (yeni, migration + seed + kontrol + duman birlikte):**
`KurulumTaslagi { id, kullaniciId (unique — tek aktif), adim Int, surum Int, veriJson (Json/Text), olusturma, guncellendi, bitis? }` — `siteId` yok (site henüz yok; multi-tenant kuralının **belgelenmiş istisnası**, kullanıcıya bağlı). Mevcut Daire tablosuna alan eklenmez: tür/kat/m²/pay mevcut mu **kontrol edilecek** (AÇIK SORU yok, backend teyit eder; yoksa nullable eklenir).

**Taslak JSON içeriği:** `{ site:{ad,il,ilce,adres,acilisTarihi,paydas}, bloklar:[{ad,daireSayisi}], satirlar:[{blok,no,tur,kat,m2,pay,malikAd,malikTel,kiraciAd,kiraciTel,malikAcilisKurus,malikBA,kiraciAcilisKurus,kiraciBA,aidatIstisnaKurus}], aidat:{kural,tutarKurus,vadeGunu,gecikme} }`. Para kuruş Int; ekranda ondalık ayrıştırma `paraAyristir` ile; toplamlar decimal.js (float yok).

**Sunucu eylemleri (`kurulum-actions.ts` genişler):**
1. `taslakOku()` / `taslakKaydet(durum)` (debounce; oturum zorunlu; yalnız kendi taslağı) / `taslakSil()`.
2. `kurulumDosyaDoldur(dosya, eslemeSecenek)` → mevcut aktarım hattını **kuru çalıştırır**, tablo satırları + doğrulama sonuçlarını döner; DB'ye yazmaz; dosya bellekte, saklanmaz.
3. `kurulumDogrula(durum)` → sunucu tarafı tam doğrulama (istemci kuralları ile aynı saf fonksiyonlar: yeni `packages/aktarim` veya `kurulum-tipler.ts` içinde `tabloDogrula`); `Kur` öncesi de çağrılır.
4. `siteKurV2(durum)` → **tek `$transaction`**: Site + SiteAyar + Blok + Daire (+tür/kat/m²/pay) + Kisi + DaireKisi (malik/kiracı) + aidat ayarı + **açılış fişi** (mevcut `acilisFisi`: tüm cariler, kalem DEVIR, vade = açılış tarihi) + DenetimIzi + taslak silme; herhangi bir hata = hiçbir kayıt (mevcut "hiçbir kayıt eklenmedi" mesajı korunur). Zaman aşımı 60 sn (mevcut).
5. Mevcut `siteKur` (v1) korunur; `siteKurCekirdek` genişletilip hem v1 hem v2 çağırır (v1 e2e'leri kırılmaz; v1 sihirbaz UI v2 ile **değiştirilir**, eski bileşen kaldırılmaz önce kullanılmaz hale getirilir). Oturum/rol kontrolü, ek site (`EK_SITE`), "demo ada izin yok", aynı ad kontrolleri siteKur'dan aynen alınır.
6. Middleware: `sitesizYolu` listesine yeni uçlar eklenir (taslak/dosya doldur sihirbaz içi server action olduğundan ek yol gerekmez; `/aktarim` linki kalktığı için #1 kökü yok).

**Kurallar:** aynı site içinde malik/kiracı yoksa Kisi oluşmaz (daire boş kişili kurulur); aynı kişi iki dairede (ad+telefon normalize) tek `Kisi` + iki `DaireKisi` (önizleme "1 kişi 2 dairede" uyarısı, birleştirme varsayılan evet). Devir fişi: borç = üye borcu (cari alacak gibi, mevcut K2 yönü); Σ borç ve Σ alacak ayrı gösterilir. Kiracı devri yalnız kiracı satırı varsa. Açılış tarihi gelecekte olamaz.

## 6. Hukuk / KVKK (metinler TASLAK — AVUKAT ONAYI BEKLİYOR)

- Tablo üstünde kalıcı not (TASLAK): "Girdiğiniz kişi bilgileri (ad, telefon) yalnızca site yönetimi işleri için kullanılır. Kişilerin aydınlatılması yönetici olarak sizin de sorumluluğunuzdadır; aydınlatma metni sakin portalında ve Hukuk bölümünde." + bağlantı `docs/hukuk/kvkk/aydinlatma-metni.md` yayın karşılığı.
- **Telefon zorunlu değil.** TCKN/IBAN sütunu yok; yapıştırmada tanınırsa yok sayılır + uyarı. Sahte/yanlış telefon → uyarı, engel değil.
- Açılış bakiyesi bir **devirdir**: Adım 1/4'te not (TASLAK): "Açılış bakiyeleri eski yönetimden devir tutanağına/dökümüne dayanmalıdır; tutanağı saklayın." Tutanak yükleme zorunlu değil (AÇIK SORU 5).
- Taslak = kişisel veri: sunucuda şifresiz DB alanı; yedeğe girer; 30 gün saklama + kuruluşta silme (§3). Veri işleyen sözleşmesi kapsamı hukuka bildirilmeli.
- Devir kayıtlarına gecikme tazminatı uygulanıp uygulanmayacağı: finans AÇIK SORU'su (excel-aktarim §5) — varsayılan **uygulanmaz** (devirde vade = açılış tarihi; tazminat ONAY-04 yöntemine bağlı, hukuk teyidi).

## 7. Kabul kriterleri (e2e'ye çevrilebilir)

1. Adım 1'de 2 blok (8 + 12 daire) → Adım 2 tablosunda 20 satır, blok ve no önceden dolu.
2. Excel'den 20 satır × 8 sütun TSV yapıştırma tek hamlede dolar; 22 satır yapıştırınca 2 satır eklenir (onayla).
3. "Excel dosyasından doldur" ile Yönetimcell biçimli örnek dosya tabloya dolar; **DB'de site/daire sayısı değişmez**; kullanıcı sihirbazdan çıkmaz.
4. Hatalı hücre (m² "85 m2", yinelenen A-3, kesir "1/48") kırmızı + Türkçe neden; "Kur" düğmesi hata varken pasif ve neden yazar; sunucu da reddeder (UI atlatılsa bile).
5. Pay toplamı ≠ payda → sarı uyarı, kuruluma engel değil; eşitken yeşil.
6. Aidat "arsa payı" + 3 dairede pay boş → Adım 3'te bu 3 dairenin kodu listelenir; "Tabloya dön" onları vurgular; pay girince Devam açılır.
7. F5 (Adım 2, 5 satır dolu) → aynı adım ve aynı veri; çıkış-giriş sonrası da; "Taslağı sil" → baştan, veritabanında satır yok.
8. "Kur" sonrası: Site, 20 Daire, kişiler, aidat ayarı, **1 açılış fişi**; devir toplamı özetle birebir (B ve A); bakiye ekranı `bakiyeHesapla` ile uyumlu (K-A…K-G).
9. Kurulum ortasında hata (zorlanmış) → hiçbir Site/Daire/Fiş kaydı kalmaz, taslak durur.
10. Çift "Kur" tıklaması tek site üretir.
11. "Siteniz hazır"da "İlk aidatı borçlandır" → Borçlandır ekranı site, tutar ve vade önceden dolu; önizleme toplam = Σ daire aidatı.
12. Kurulum sonrası Daireler/Borçlandır ekranlarında "demo siteyi gösteriyor" bandı **yok**; boş malikli dairede "Malik bilgisi girilmedi" görünür.
13. Telefon boş, kiracı boş, devir boş: kurulabilir. TCKN sütunlu dosya: sütun yok sayılır + uyarı.
14. Mevcut yönetici "Yeni site ekle": başlık "Yeni site kur", Vazgeç açık, taslak ayrı değil (tek taslak kuralı mesajı).
15. **Mobil 390px:** yatay taşma 0; tablo yerine **satır kartları** (aşağıda); tüm düğmeler erişilebilir.
16. Aynı kişi (aynı ad+telefon) iki dairede → 1 `Kisi`, 2 `DaireKisi`.
17. 30 gün önceki taslak açılışta silinmiş olarak yeni kurulum başlar.

**Mobil (≤ 640px):** her bağımsız bölüm bir **kart**: başlık "A-3 · Konut"; kısa alanlar (m², pay) yan yana; "Malik", "Kiracı (varsa)", "Devir" açılır bölümler (varsayılan kapalı, doluysa özet rozet). Üstte "Hata olan satırlara git". Yapıştırma ve toplu araçlar mobilde gizli; "Excel dosyasından doldur" görünür (mobil dosya seçici). Alt yapışkan çubuk: Geri · Taslak kaydedildi · Devam.

## 8. Kapsam dışı ve AÇIK SORULAR

**Kapsam dışı:** sanal üye/demo veri (karar); tahakkuk/ödeme **geçmişi** aktarımı (yalnız devir bakiyesi); kasa/banka açılış bakiyesi ve IBAN (Kurulum sonrası ayrı ekran — şu an frontend'de yok, ayrı görev); aidat grupları (v2'de tek kural + istisna); araç/otopark/yakıt; kullanıcı/yetki davetleri; kayıt (429) akışı; çoklu-taslak; sürükle-sırala; sakin davet SMS'i (dışarı gider, ONAY gerekir).

**AÇIK SORULAR (Burak'a):**
1. **Taslak sunucuda mı (öneri) yoksa localStorage mı?** Öneri: sunucu (kişi verisi tarayıcıda kalmasın; cihaz değişimi). Maliyet: 1 tablo + 30 gün temizlik.
2. **Sanal üye yok; boş tablo yerine "örnek 3 satır" (silinebilir, "ÖRNEK" etiketli, kurulumda **atlanır**) gösterelim mi?** Öneri: evet, ilk açılışta 3 örnek satır + "Örnekleri temizle" düğmesi; böylece ilk kullanıcı neyin nereye yazılacağını görür, sahte kayıt oluşmaz.
3. **Vade günü ve gecikme varsayılanı kurulumda sorulsun mu?** Öneri: vade günü sorulur (varsayılan 15? Pilotta site kuralı), gecikme (ONAY-04 gün bazlı %5/ay) **sorulmaz**, Özet'te "Ayarlardan değiştirilebilir" notu yeter.
4. **Payda (toplam arsa payı) uyuşmazlığı kurulumu engellesin mi?** Öneri: engellemesin, sarı uyarı + Özet'te tekrar uyarı (gerçek sitelerde eksik yazım sık); engel yalnız pay ≤ 0 ve boş-pay-seçili-kural ile aidat hesabında.
5. **Devir tutanağı (eski yönetim) kurulumda yüklensin mi?** Öneri: zorunlu değil; yalnız TASLAK not ve Özet'te "devir tutanağınızı saklayın" hatırlatması; yükleme Belge arşivine sonradan.

**Efor tahmini (bilgi):** tablo bileşeni + yapıştırma + mobil kart: L; taslak + eylemler + şema: M; doğrulama saf fonksiyonları (aktarım'dan yeniden kullanım): S-M; siteKurV2 + açılış fişi bağı: M; e2e: M.
