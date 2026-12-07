# SPEC — Sayaç / Yakıt (V2-08)

Durum: TASLAK · Yazan: arge · Onay: Müdür → Burak · Bağımlılık: V2-01 borçlandırma servisi (`BorclandirmaIslem`, `agirlikliDagit`), V2-00 (fiş, cari) · Kaynak: rakip-analizi-2 #32/P0-8 (Yönetimcell'de yakıt menüsü var, sayaç akışı görülmedi — **doğrulanmadı**), kalem-bakiye spec'i. ⚠️ = hukuk, AÇIK SORU = karar bekliyor, **DOĞRULANMADI** = mevzuat teyidi yok.

## 1. Kullanıcı değeri
Merkezi ısıtma/su/doğalgaz sitelerinde yönetici her ay faturayı daire tüketimine göre bölüştürür. Bugün: sayaç okumalarını kâğıttan Excel'e yazar, farkı alır, pay hesaplar, borçlandırır ≈ 60-90 dk/ay (48 daire; tahmin); hedef: toplu tabloya okumaları gir/yapıştır → sapma uyarıları → önizle → borçlandır ≈ 5-8 dk. Hata kaynağı (önceki okuma yanlış, sayaç değişimi, ondalık) sistemde yakalanır. Yakıt bakiyesi ayrı görünür (kalem bazlı; VİZYON).
Hikâyeler: yönetici (okuma + dağıtım), sakin (kendi tüketimi/payı portalda — P1), muhasebeci (yakıt faturası ↔ dağıtım tutarlı).

## 2. Demo akışı (≤ 3 tık)
Yakıt/Sayaç → "Aralık okumaları" (tık 1) → toplu tablo: önceki okuma dolu, yalnız "Yeni okuma" sütununu doldur (demo: "Örnek veriyi yapıştır"); B-12'de ⚠ "önceki ayın 3,4 katı — kontrol edin" → faturayı seç (Aralık yakıt 96.000,00 ₺), ortak alan %20 / tüketim %80 → dağıtım önizleme (daire, tüketim, pay, toplam Σ = fatura ✓; "neden" ayrıntısı) (tık 2) → **Borçlandır** (tık 3) → yakıt kalemi bakiyeleri güncellenir, "Geri al" mümkün.

## 3. Kapsam
**İçi:** sayaç tanımı · dönem okuma girişi (toplu tablo, yapıştır, Excel içe aktarma şablonu) · önceki okuma otomatik · tüketim = yeni − önceki · sapma/hata uyarıları · dağıtım yöntemleri (ortak alan + tüketim; m²; eşit; karma) · fatura bağlama (Gider) · borçlandırmaya aktarım (V2-01 servisi) · dönem kilidi/geri al · sayaç değişimi/sıfırlama.
**Dışı (sonra, P1):** **fotoğraftan okuma (OCR/AI)** — sayaç fotoğrafı → değer + güven + gerekçe; uzaktan sayaç/IoT; sakin tarafından kendi okuması (portal); otomatik tarife/kademeli fiyat; kalorimetre/ısı pay ölçer ayrıntılı hesabı (aşağıda ⚠, yalnız parametre olarak); su sayacı resmi abone sayacı mutabakatı.

## 4. Kavramlar ve kurallar
- **Sayaç:** `daireId`, `tur`: ISI (kalorimetre/ısı pay ölçer) · SU (sıcak/soğuk ayrı sayaç türü kodu: SU_SICAK, SU_SOGUK) · DOGALGAZ; `birim` (kWh, m³, birim), `seriNo`, `basOkuma`, `aktif`. Bir dairede aynı türden birden çok sayaç olabilir (toplanır). **Ortak alan sayacı** (`ortak=true`, daire yok): ana/bina sayacı.
- **Dönem:** `YYYY-MM`; her sayaç için dönemde 1 `SayacOkuma {onceki, yeni, tuketim}`. Önceki = bir önceki okumanın yeni değeri (yoksa `basOkuma`); elle ezilebilir (gerekçe zorunlu). `tuketim = yeni − onceki` (Decimal, 3 hane); `yeni < onceki` → hata ("sayaç sıfırlandı/değişti mi?").
- **Sapma uyarıları (kural):** yeni < önceki (hata); tüketim ≥ son 3 dönem ortalamasının **3 katı** (⚠, eşik ayar) ya da ≤ %20'si (düşük: sayaç durmuş olabilir); okunmayan sayaç (⚠; "boş bırak → önceki dönem ortalaması ile tahmini tüketim" yönetici seçer, "tahmini" etiketi + rapor notu); ardışık aynı değer 3 ay; ondalık hata (virgül kayması: 10 katı).
- **Dağıtım (fatura tutarı F, kuruş Int):** `ortakAlanOrani` (%; ayar, varsayılan site planına göre) → ortak payı `F_ortak = round(F × oran)`; kalan `F_tuketim`. Daire payı = ortak pay (arsa payı/m²/eşit; seçilir) + tüketim payı (`F_tuketim × tüketim_i / Σtüketim`). Hepsi `agirlikliDagit` ile kuruş artığı kuralı (V2-00); Σ pay = F. Karma yöntem **tek dağıtım motoru parametresi**: `{ortakOran, ortakAnahtar: ARSA_PAYI|M2|ESIT, tuketimAnahtar: TUKETIM}`.
- **Boş daire / okuması yok:** tüketim 0 ise yalnız ortak payı; tahmini tüketim seçilmişse etiketli.
- **Sorumlu:** borçlandırmanın sorumlu kuralı (V2-00 §4: yakıt demo = malik; ONAY-14: yakıt malik, kiracı doğrudan opsiyonel ayar).
- **Kalorimetre/ısı pay ölçer ve yönetmelik:** ısınma gideri dağıtımında "sabit/değişken gider payı" (örn. %30 sabit / %70 tüketim; ısı yalıtım/konum katsayıları) ⚠ **DOĞRULANMADI**: KMK m.? / merkezi ısıtma-sıcak su ve ısı pay ölçer ilgili mevzuatındaki zorunlu oranlar; yönetim planı/genel kurul kararı; oranlar **ayar**, varsayılan boş/uyarılı, mevzuat atfı yok. Hukuk ajanına gidecek (İŞ-07).
- **Geri al:** borçlandırma geri alındığında okumalar korunur, dönem "dağıtılmadı"ya döner; okuma değişikliği borçlandırılmış dönemde engellenir (önce geri al); her değişiklik `DenetimIzi`.
- **Gider bağlantısı:** dağıtım bir `Gider` kaydına (yakıt/elektrik/su/doğalgaz faturası) bağlıdır; Σ dağıtım = gider tutarı; gider tutarı değişirse dağıtım "eski" uyarısı; aynı gider iki kez dağıtılamaz.

## 5. Servis/motor fonksiyonları
`packages/hesap` (saf): `tuketimHesapla(onceki, yeni)` (Decimal; negatif hata) · `sapmaKontrol(okuma, gecmis[], esik)` → `{seviye: HATA|UYARI|OK, kod, mesaj}` · `tahminiTuketim(gecmis[])` · `sayacDagit({fatura, ortakOran, ortakAnahtar, daireler[{id, m2, arsaPayi, tuketim}]}) → [{daireId, ortakKurus, tuketimKurus, toplamKurus, gerekce}]` (`agirlikliDagit` üzerine; Σ = fatura) · `okumaYapistirAyristir(metin)` (sekmeli/satır satır "B-12 1234,5").
Servis: `okumaKaydet(donem, okumalar[])`, `dagitimOnizle(donem, giderId, parametre)`, `borclandirmayaAktar(dagitimId)` → V2-01 `borclandirmaUygula({kalem: YAKIT|SU|ELEKTRIK|DOGALGAZ, yontem: 'ONHESAPLI_TUTAR', satirlar})` (V2-01'e "daire başına hazır tutar" girdisi eklenmesi gerekir — **AÇIK SORU V2-01 ile eşgüdüm**), `okumaSablonuUret()` (exceljs, V2-06 ile aynı altyapı).
**AI:** MVP'de **yok**; sapma = kural, dağıtım = formül (saf, test edilebilir). P1: fotoğraftan okuma ("sayaç görseli → değer, güven, gerekçe", DEMO_MODE hazır cevap, insan onayı; fatura OCR altyapısı yeniden kullanılır).

## 6. Veri ihtiyacı / şema eki
Yeni (4): `Sayac {id, siteId, daireId?, tur SayacTuru, birim, seriNo?, basOkuma Decimal(kuruş benzeri: Int ×1000, "binde" birim), ortak Boolean, aktif}` · `SayacOkuma {id, siteId, sayacId, donem, onceki Int(x1000), yeni Int(x1000), tuketim Int(x1000), tahmini Boolean, notu?, okuyan, tarih}` (@@unique sayacId+donem) · `SayacDagitim {id, siteId, donem, tur, giderId @unique, toplamKurus, parametre JSON, durum (TASLAK|BORCLANDIRILDI|GERI_ALINDI), islemId?}` · `SayacDagitimSatir {id, siteId, dagitimId, daireId, tuketimX1000, ortakKurus, tuketimKurus, toplamKurus, gerekce}`. Not: okuma/tüketim ondalığı **float değil**, Int ×1000 veya Decimal string. Enum `SayacTuru {ISI, SU_SICAK, SU_SOGUK, DOGALGAZ}`. `SiteAyar`: `sapmaCarpani` (3), `ortakAlanOrani`, `isiSabitOran?`. Demo seed: 48 dairede ISI sayacı, 6 aylık okuma (Ekim-Mart kış eğrisi), 1 sapmalı okuma, Aralık yakıt faturası (sahte), kilit rakamları (B-3/B-7) değiştirmez: yakıt kalemi tahakkukları seed'de zaten varsa **yeni dağıtım yalnız ayrı "demo taslağı" olarak hazır, uygulanmamış**.

## 7. Ekranlar
`/yakit` (menü "Yakıt/Sayaç"): sekmeler **Okumalar · Dağıtım · Sayaçlar**. **Okumalar:** dönem seçici, blok filtresi, tablo (daire, sayaç, önceki, yeni (düzenlenebilir), tüketim, uyarı rozeti); klavye ile alt satıra geçiş (Enter), "yapıştır" alanı, "Excel şablonu indir/yükle", durum çubuğu "44/48 okundu · 2 uyarı · 2 eksik", eksikler filtresi. **Dağıtım:** fatura seç (yakıt giderleri), ortak/tüketim yüzdesi kaydırıcısı, önizleme tablosu (daire, m²/arsa payı, tüketim, ortak pay, tüketim payı, toplam; Σ = fatura ✓; satırda "neden" açılır), "Borçlandır" → mevcut onay ekranı (V2-01 önizleme). **Sayaçlar:** liste/ekle, değişim (eski sayaç kapat, yeni başlangıç değeri).

## 8. Hukuki risk ⚠️
Kalorimetre/ısı pay ölçer ve merkezi ısıtma dağıtım oranları ile sabit/değişken gider ayrımı **DOĞRULANMADI** (hukuk ajanı; sabit oran girilmez, ayar). Yönetim planı/genel kurul kararı ile uyum (dağıtım anahtarı karar dayanağı alanı `kararNo`). Yakıt fonu amaç dışı kullanım (finans §2 madde 5). Sakin tüketim verisi kişisel veri (KVKK; yalnız kendi tüketimi, portal P1). Tahmini tüketimle borçlandırma uyuşmazlık riski: etiket + itiraz kapısı. Kiracı/malik yükümlülüğü ONAY-14.

## 9. Kabul kriterleri (test edilebilir)
1. `tuketimHesapla`: Decimal; 1234,5 − 1100,25 = 134,25; yeni < önceki hata (float kullanılmaz; 0,1+0,2 benzeri testler).
2. `sapmaKontrol`: önceki 3 ay ort. 100, bu ay 340 → UYARI (≥3×); 250 → OK; yeni < önceki → HATA; eşik ayardan.
3. `sayacDagit`: Σ daire payı = fatura (kuruş farkı yok) 48 daire + %20 ortak alan, ortakAnahtar ARSA_PAYI/M2/ESIT için; tüketim 0 olan daire yalnız ortak pay alır; Σ tüketim 0 ise hata/tamamı ortak anahtarla.
4. Aynı girdi → aynı çıktı (deterministik; kuruş artığı kuralı `agirlikliDagit` ile aynı testlerden geçer).
5. Toplu tabloda 48 sayaç için yalnız "yeni okuma" girilir; önceki otomatik dolar; yapıştır "B-12 1234,5" biçimini doğru eşler; tanınmayan satır açıklamalı hata verir.
6. Borçlandır sonrası: dairelerin YAKIT kalemi tahakkuku = dağıtım satırı, yevmiye fişi dengeli (120 B/601 A kalem YAKIT), kasa/tahsilat oranı bozulmaz, kontrol.ts K-A/K-C/K-E geçer.
7. Geri al: tahakkuklar iptal, okumalar korunur, dönem yeniden dağıtılabilir; borçlandırılmış dönemde okuma düzenleme engellenir.
8. Aynı gider iki dağıtımda kullanılamaz; gider tutarı değişince dağıtım "eski" uyarısı.
9. Okunmayan sayaç tahmini tüketimle seçilirse satır "tahmini" etiketlidir ve rapor/önizlemede görünür.
10. Demo seed uygulandıktan sonra B-3 = 18.241,33 ₺ ve B-7 = 4.589,78 ₺ değişmez (dağıtım uygulanmamış taslak).

## 10. Yönetimcell'den farkımız
Yönetimcell'de yakıt menüsü var; **sayaç okuma → tüketim dağıtımı akışı görülmedi** (doğrulanmadı: tahmin). Biz: (a) toplu okuma tablosu + önceki otomatik + yapıştır/Excel, (b) **sapma uyarıları** (3 kat, düşük, ters sayaç), (c) ortak alan % + tüketim karma dağıtım, kuruş artığı kanıtlı, her satırda "neden", (d) borçlandırma ve yevmiye ile otomatik bağ, tek tıkla geri al, (e) yakıt bakiyesi ayrı kalem (V2 kalem bakiye). Gelecek: fotoğraftan okuma.

AÇIK SORU: (1) V2-01 servisi "hazır daire tutarı" girdisi destekliyor mu (yoksa yeni yöntem `HAZIR_TUTAR`)? (2) Isı sabit/değişken oranı mevzuatı (hukuk). (3) Okuma ondalığı: 3 hane yeterli mi? (4) Su için ortak alan sayacı farkı (kayıp/kaçak payı) ayrı gösterilsin mi? (5) Demo sayaç sayısı 48 mi, tüm türler mi (yalnız ISI mı)? (6) Eşik 3× dışında tür bazlı eşik.

## 11. SY-1 Sayaç tanımlama (canlı sitede sayaç ekleme)
Sorun: sayaçlar yalnız demo seed'inde oluşuyordu; canlıda yönetici sayaç ekleyemiyordu. Kapsam: yalnız TANIM (okuma/dağıtım değişmez). İzin: mevcut `borclandir`; her sorgu `siteId`; silme yok; her işlem `DenetimIzi` (tablo "Sayac").
- **Sekmeler (`/sayac?sekme=`):** Okumalar (mevcut) · Sayaçlar (yeni). Hiç sayaç yoksa varsayılan sekme Sayaçlar.
- **Liste:** bölüm (daire kodu / "Ortak alan"), tür (ISI/SU/DOGALGAZ), birim (kWh, m³, birim), seri no, başlangıç okuma, okuma sayısı, durum (Aktif/Pasif).
- **Toplu tanımla:** "Her bölüme 1 sayaç": tür, birim, başlangıç okuma (varsayılan 0; sonradan düzenlenir), isteğe bağlı blok filtresi. Aynı türde AKTİF sayacı olan bölüm atlanır (sayısı gösterilir); ikinci çalıştırma 0 ekler. Tümü tek işlemde (hepsi ya da hiçbiri).
- **Ortak sayaç:** `daireId=null, ortak=true`; ayrı "Ortak sayaç ekle".
- **Tek tek:** ekle · düzenle (seri no, birim; başlangıç okuma YALNIZ hiç okuması yoksa) · pasifleştir/yeniden aktifleştir. Silme yok; pasif sayaç okuma tablosunda ve dağıtımda görünmez, geçmiş okumalar kalır. Bir bölümde aynı türde ikinci AKTİF sayaç eklenemez (okuma tablosu bölüm başına tek satır); seri no aynı türde tekil.
- **Okuma biçimi:** ondalık okuma x1000 Int (en çok 3 hane, üstü yuvarlanır; üst sınır Int32/1000); negatif/geçersiz reddedilir.
- **Excel:** şablon `GET /api/sayac/sablon` (Bölüm, Tür, Birim, Seri no, Başlangıç okuma; bölüm "Ortak" = ortak sayaç). İçe aktar: önizleme (satır no ile EKLENECEK / ATLANACAK / HATA) → uygula; herhangi bir hata varsa hiçbiri yazılmaz. En çok 500 satır.
- **Site ayarı `SiteAyar.sayacKullan`** ("Binada ortak sayaç/ısınma dağıtımı var mı?"): mevcut siteler true (davranış değişmez), yeni kurulumda false. false iken menüde "Sayaç ve yakıt" gizlenir (sayfa adresle açılır, "Sayaç kullanımını aç" düğmesi gösterir). Anahtar: Ayarlar > Tahsilat ayarları sayfası + sayaç ekranında "Sayaç kullanmıyoruz".
- **Etiket:** "Bölüm/Daire/İşyeri" `lib/birim.ts` ile.
- **Kabul:** (1) 31 bölüme toplu ISI → 31 sayaç, tekrar → 0 eklenir 31 atlanır; (2) ortak sayaç eklenir, okuma tablosunda çıkmaz; (3) Excel: hatalı satır no ile bildirilir, hatasızsa uygulanır, hatalıysa hiçbiri yazılmaz; (4) okuması olan sayaçta başlangıç değiştirilemez; (5) pasifleştirme → okuma listesinden düşer, `SayacOkuma` kayıtları durur; (6) ayar false → menü maddesi yok; (7) hepsi `DenetimIzi`'ne yazılır.
