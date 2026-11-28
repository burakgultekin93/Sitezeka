# SPEC — Rapor Seti (V2-05)

Durum: TASLAK · Yazan: arge · Onay: Müdür → Burak · Bağımlılık: V2-00 finans çekirdeği (yevmiye, cari, kasa), `packages/muhasebe` · Paket: `exceljs` (ONAY-11 ✅) · PDF paketi yok (ONAY-10: print CSS).
Kaynak: rakip-analizi-2 §2.6 (P0-5), rapor-yonetimcell-2 (Genel Durum, Tahsilat, Gider, Mizan, Denetim, Taşınmaz Borç), `docs/hukuk/defter-rapor.md` §5, `docs/hukuk/sablonlar/{denetim,faaliyet}-raporu.md`. ⚠️ = hukuk/muhasebe, AÇIK SORU = karar bekliyor.

## 1. Kullanıcı değeri
Yönetici ay sonu/genel kurul öncesi Excel'de rapor kurmaz: tek "Raporlar" ekranından seç, filtrele, Excel indir veya yazdır. Bugün (Excel + elle): ≈ 60-90 dk; Yönetimcell: rapor başına 3 tık, çoğu salt tablo, "bu ay neden arttı" yok; hedef: ≈ 5 dk (tahmin, İŞ ile doğrulanacak). Tüm rapor sayıları yevmiye/motordan türer, **elle girilen rapor verisi yok** (tek kaynak, uzlaşma rozeti).
Hikâyeler: yönetici ("genel kurula mizan + gelir-gider + borçlu listesi"), muhasebeci ("Excel'e al"), denetçi ("kasa defteri ve bilanço"), kurul üyesi ("bu ay neden gider arttı?").

## 2. Demo akışı (≤ 3 tık)
Raporlar → rapor kartı (tık 1: ör. Gelir-Gider) → dönem seç + "Raporu getir" (tık 2) → üstte AI/kural açıklama paragrafı "Ocak'a göre gider %18 arttı: asansör bakımı +4.200 ₺ …" → "Excel indir" veya "Yazdır / PDF" (tık 3).

## 3. Kapsam
**İçi (13 rapor):** R1 Tahsilat · R2 Gider (detay + grup) · R3 Kasa defteri · R4 Gelir-gider (dönemsel) · R5 Mizan · R6 İşletme defteri · R7 Bilanço · R8 Bütçe/işletme projesi (gerçekleşen vs bütçe) · R9 Borçlu listesi (taşınmaz borç, kalem sütunlu) · R10 Cari ekstre (toplu: seçili dairelerin ekstresi) · R11 Yaşlandırma · R12 Denetim raporu · R13 Faaliyet raporu. Ortak: Excel (exceljs) + yazdırma sayfası, "Genel durum" özeti (mevcut panel).
**Dışı:** gerçek PDF dosya üretimi (paket yok; tarayıcı "PDF olarak kaydet"), e-posta ile rapor gönderimi (V2-07'de ek bağlanır, P1), Excel içe aktarma (V2-06), muhasebe programı aktarımı/tahakkuk fişi dışa aktarım (P1-11), karar defteri (genel-kurul spec'i), noter onaylı defter yerine geçme.

## 4. Raporlar — filtre, sütun, toplam
Ortak filtreler: dönem (başlangıç-bitiş; hazır: bu ay, geçen ay, yıl, mali yıl), blok. Ortak başlık (hukuk §5): site adı/adres, dönem, üretim tarihi, hazırlayan yönetici + unvan, taslak uyarısı, mevzuat durum notu. Tutar kuruş Int, görünümde `₺ 1.234,56`, Excel'de sayı hücresi (kuruş = 0,01; metin değil).

| # | Rapor | Ek filtre | Sütunlar | Toplam satırı / kaynak |
|---|---|---|---|---|
| R1 | Tahsilat | kalem, kasa, yöntem, makbuz no, açıklama arama | tarih, makbuz no, daire, cari (malik/kiracı), kalem, yöntem, kasa, tutar | tutar toplamı; kalem/kasa alt toplamları. Kaynak: Odeme+Mahsup, fiş TAHSILAT |
| R2 | Gider | gider grubu, tedarikçi, durum (ödenecek/ödendi) | tarih, belge no, tedarikçi, grup, tutar, ödenen, kalan | grup bazlı alt toplam; "Gider grubu" görünümü (özet) |
| R3 | Kasa defteri | kasa hesabı | tarih, fiş no, açıklama, giriş, çıkış, bakiye | açılış, Σgiriş, Σçıkış, kapanış; genel kasa = hesap toplamı |
| R4 | Gelir-gider | karşılaştırma dönemi (önceki ay/yıl) | grup/hesap, dönem, önceki dönem, fark, % | toplam gelir, toplam gider, fazla/açık (nakit görünümü ⚠️) |
| R5 | Mizan | tarih, "sıfır bakiyeleri gizle" | hesap kod/ad, borç, alacak, borç bakiye, alacak bakiye | Σborç = Σalacak ✓ rozeti |
| R6 | İşletme defteri | dönem | gelir satırları (tarih, belge, kalem, daire/kaynak, kasa, tutar); gider satırları (belge/fatura, firma, kalem, ödeme şekli, tutar) | açılış bakiyesi, dönem gelir/gider, kapanış; kasa+banka bakiyeleri; tahakkuk/tahsilat toplamı; imza alanı (hukuk §5.2). Nakit esaslı ⚠️ |
| R7 | Bilanço | tarih (genel/günlük/aylık) | aktif: kasa, banka, üye alacakları (120), avanslar; pasif: tedarikçi (320), personel, üye avansı (340), devir fonu, dönem fazlası | Aktif = Pasif ✓. Tahakkuk esaslı ⚠️ (R6'dan farkı açıklama notu) |
| R8 | Bütçe/işletme projesi | bütçe dönemi | gider grubu, bütçe (aylık/yıllık), gerçekleşen, kalan, % kullanım | toplam; tahmini aidat tutarı. **Bütçe verisi** `ButceKalemi` tablosundan (§6). Uyarı: >%100 kırmızı |
| R9 | Borçlu listesi | blok, min. borç, malik/kiracı, "tazminat dahil", "avans göster" | blok/no, cari ad, rol, devreden, aidat, yakıt, demirbaş, tazminat, toplam (B/A) | sütun toplamları; borçlu satır vurgulu; motor (güncel hesap tarihi) |
| R10 | Cari ekstre (toplu) | daire/cari seçimi (çoklu) | V2-00 §4 ekstre | her cari ayrı sayfa (print `page-break`) |
| R11 | Yaşlandırma | dilim: 0-30, 31-60, 61-90, 90+ | dilim, daire sayısı, tutar, % | tıklanabilir dilim → R9 filtreli (panel kartıyla aynı hesap) |
| R12 | Denetim raporu | denetçi, dönem | taslak şablon + otomatik doldurulan: kasa/banka bakiyesi, tahakkuk/tahsilat, gider, belge uyumu alanları (denetçi doldurur) | şablon `sablonlar/denetim-raporu.md`; `TASLAK — AVUKAT ONAYI BEKLİYOR` |
| R13 | Faaliyet raporu | yıl | şablon + otomatik: tahakkuk, tahsilat, oran, gider kalem kırılımı, kasa+banka, borçlu sayısı/alacak; yönetici doldurur: yapılan işler, personel, öngörü, ibra cümlesi | `sablonlar/faaliyet-raporu.md`; aynı taslak uyarısı |

## 5. Motor/servis fonksiyonları (`packages/muhasebe/src/rapor/` — saf, DB'siz girdi alır)
`tahsilatRaporu`, `giderRaporu`, `kasaDefteri` (mevcut), `gelirGiderRaporu`, `mizan` (mevcut), `isletmeDefteri`, `bilanco`, `butceKarsilastir(butce, gerceklesen)`, `borcluListesi` (motor çıktısı + kalem kırılımı), `yaslandirma` (mevcut panel mantığı), `raporAciklama(donem, onceki)` (§8) ve belge şablon doldurucuları `denetimRaporuVeri`, `faaliyetRaporuVeri`.
Çıktı ortak tip: `Rapor { baslik, ustBilgi, filtreler, sutunlar[{anahtar, ad, tur: TUTAR|TARIH|METIN|SAYI}], satirlar, toplamSatiri?, notlar[], uzlasma?: {tamam, ayrinti} }`.
`apps/web/src/lib/rapor/excel.ts`: `raporuXlsx(rapor) → Buffer` (exceljs; başlık bloğu, sütun genişliği, tutar `#.##0,00` biçimi, toplam satırı kalın, dondurulmuş başlık, dipnot satırı). Yazdırma: ortak `<RaporSayfasi>` + `print.css` (A4, yatay seçeneği, tekrar eden başlık satırı, sayfa no, üst taslak damgası).

## 6. Veri ihtiyacı / şema eki
Yeni (2 model): `ButceKalemi {id, siteId, yil, ay Int?, giderGrubuId, tutarKurus}` (@@index siteId, yil) ve `RaporKaydi {id, siteId, tur, donemBas, donemBit, parametre JSON, olusturan, olusturma}` (denetim izi; çıktı dosyası saklanmaz). `SiteAyar` ek: `yoneticiUnvan?`, `mali yıl başlangıç ayı` (varsayılan 1). Diğer her şey V2-00 tablolarından. Demo seed: 12 aylık sahte bütçe (gider grubu başına), denetçi/faaliyet için önceden doldurulmuş örnek alanlar.

## 7. Ekranlar
`/raporlar`: sol grup listesi (Finans · Üye/Borç · Resmî/Genel kurul), kart + "son kullanılanlar". Rapor ekranı: üst filtre çubuğu, **açıklama kutusu** (R4/R2), tablo (sıralanabilir, toplam sabit), üst sağ "Excel" ve "Yazdır / PDF" düğmeleri, altta uzlaşma rozeti ("Mizan dengeli ✓ · Defter = Motor 48/48 ✓"). Boş durum: "Bu dönemde kayıt yok — dönemi genişlet" + öneri düğmesi (Yönetimcell'deki yalnız "0,00" satırı kaçınılır).

## 8. AI/kural farkı: "Bu ay neden gider arttı?"
Rakamlar motordan; **metin kural tabanlı şablon**, AI zorunlu değil. Algoritma: dönem vs önceki dönem, gider grubu ve tedarikçi bazlı fark → en büyük 3 katkı (mutlak fark ≥ eşik ve ≥ %10) → cümle şablonları ("{grup} gideri {önceki} → {şimdi} (+{fark}, %{yüzde}); en büyük kalem: {tedarikçi} {belge} {tutar}"); tek seferlik kalem (ilk kez görülen tedarikçi/büyük tek fatura) etiketi "Tek seferlik olabilir"; mevsimsel not (Aralık-Şubat yakıt/doğalgaz) kural tablosu. İsteğe bağlı AI (yalnız akıcılık): girdi = bu yapısal fark JSON'u (isim/IBAN yok), çıktı = 2-3 cümle paragraf; **sayı üretmez**, çıktıdaki her sayı girdi kümesinde olmalı (doğrulama; yoksa kural metnine dön). Her açıklama "Neden?" bağlantısıyla ilgili satırlara iner. `DEMO_MODE`: kural metni + hazır örnek; çağrı yok. Aynı açıklama R4'te gelir/tahsilat için de (tahsilat oranı değişimi).

## 9. Hukuki risk ⚠️
1. Çıktılar **resmî/noter onaylı defter yerine geçmez**; her sayfada "Bilgilendirme/taslak" notu; noter tasdik ve saklama süresi (10 yıl öneri) DOĞRULANMADI → İŞ-07/08, ONAY-14.
2. İşletme defteri nakit esaslı, bilanço tahakkuk esaslı: iki rapor farklı sonuç verir; dipnot açıklaması ve muhasebe onayı gerekir.
3. Gecikme tazminatı gelir/dipnot gösterimi (tahsil edilmemiş tazminat Yönetimcell denetim raporunda gelire yazılmıyor — tahmin).
4. R12/R13/R8 metin şablonları: `TASLAK — AVUKAT ONAYI BEKLİYOR`; işletme projesi akışı (7579 sonrası) DOĞRULANMADI.
5. R9/R10 borç listesi KVKK: ortak alana asılmamalı uyarısı; TCKN raporu **yok**; kurul/denetçi rolü sınırı V2-09'da. Excel dosyası kişisel veri içerir → indirme `DenetimIzi`'ne yazılır.
6. Personel maaşları R2'de kişi adıyla görünmez (grup toplamı), rol bazlı (V2-09).

## 10. Kabul kriterleri (test edilebilir)
1. 13 raporun her biri demo verisinde hatasız açılır; Vitest: her rapor fonksiyonu sabit girdi → sabit çıktı (snapshot) ve toplam satırı = satır toplamı.
2. R5 mizan Σborç = Σalacak; R7 Aktif = Pasif; R3 kapanış bakiyesi = kasa kartı bakiyesi (kontrol.ts'e K-G olarak eklenir).
3. R9 toplamı panel "toplam borç" ve motor çıktısıyla eşit; B-3 = 18.241,33 ₺, B-7 = 4.589,78 ₺ satırlarda aynen görünür.
4. R4 + R6 aynı dönemde tahsilat toplamı R1 ile eşit (nakit esaslı tutarlılık testi).
5. Excel: exceljs ile üretilen dosya yeniden okunur; tutar hücreleri sayı tipinde, toplam satırı değeri ekrandakiyle aynı; Türkçe karakter bozulmaz.
6. Yazdırma: print CSS'te menü/filtre gizli, başlık satırı her sayfada tekrar, taslak damgası var (Playwright `emulateMedia print` ekran görüntüsü).
7. Açıklama motoru: gider artışı sabit senaryoda doğru en büyük 3 katkıyı ve doğru yüzdeyi üretir; artış yoksa "belirgin değişim yok" der; AI çıktısında girdide olmayan sayı varsa reddedilir.
8. Boş dönem → boş durum kartı (0,00 satırı yok); tarih aralığı ters girilirse açıklayıcı hata.
9. R12/R13 çıktısı `TASLAK — AVUKAT ONAYI BEKLİYOR` ile başlar; yönetici alanları boşsa "[eksik: …]" gösterir.
10. Her indirme/yazdırma `RaporKaydi` + `DenetimIzi` satırı üretir.

## 11. Yönetimcell'den farkımız
Aynı resmî set + (a) tek kaynaktan türeme ve "Mizan dengeli / Defter=Motor" kanıt rozeti, (b) otomatik "neden arttı" açıklaması, (c) gerçek Excel (sayı hücreli) ve temiz yazdırma, (d) yaşlandırma → borçlu listesi tıklama (drill-down), (e) kalem bazlı (aidat/yakıt/demirbaş) bakiye sütunları, (f) bütçe aşımı uyarısı, (g) en çok 3 tık.

AÇIK SORU: (1) Bilanço aylık/günlük varyantları P1 mi? (2) Bütçe ayrıntısı yıllık mı aylık mı? (3) Tahakkuk esaslı bilanço dipnotu metni muhasebeciye mi? (4) Rapor e-posta gönderimi V2-07 ile mi?
