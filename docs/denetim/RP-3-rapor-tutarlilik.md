# RP-3a — Rapor tutarlılık denetimi (yalnız analiz)

Tarih: 2026-12-11 · Ürün kodu değişmedi. Eklenen dosyalar: bu belge + `scripts/rp3-mutabakat.ts` (dev.db'yi geçici dizine KOPYALAR, kopyada kayıt ekler; test zincirinde değil).
Ölçüm: `pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp3-mutabakat.ts` (DEMO_BUGUN = 2026-11-28, "AY" = 01–28.11.2026, "YIL" = 01.01–28.11.2026).
Etiketler: **[ÖLÇÜLDÜ]** scratch DB'de çalıştırıldı · **[KOD]** koddan okundu, çalıştırılmadı · **[VARSAYIM]** doğrulanmadı.

## 1. Envanter (13 rapor)
Ortak girdi: hepsi `raporBaglamiKur()` (rapor.ts) → `surumluOnbellek("rapor-baglam:siteId")` = tüm YevmiyeFis+satırlar, kasalar, cariler, `daireleriGetir()` bakiyeleri. Dönem seçimi önbelleği bozmaz (süzgeç). Rapor ekranı `force-dynamic`.

| Rapor | Veri kaynağı | Tarih / esas | Not |
|---|---|---|---|
| Tahsilat | Yevmiye: tür TAHSILAT (+ters) kasa satırı | **fiş tarihi**, nakit; iptal = ters fiş **ters tarihinde negatif** | Avans (340) ve devir tahsilatı dahil |
| Gider | Yevmiye: GIDER_TAHAKKUK/ODEME 7xx; "ödenen" = `GiderOdeme` toplamı | belge tarihi, tahakkuk; ödenen **tüm zaman** (dönem değil) | 255 demirbaş hariç |
| Kasa defteri | Yevmiye 100/102 satırları | fiş tarihi, **brüt giriş/çıkış** (virman, açılış, ters fiş dahil) | Kapanış = mizan 100+102 |
| Gelir-gider | Yevmiye 6xx/7xx (tahakkuk) + `gelirGiderDetay` (tahsil/ödenen) + işletme defteri (nakit) | **fiş tarihi**; 6xx fişi **vade tarihinde** kesilir | 3 farklı "fazla": tahakkuk, nakit, (dipnot) |
| Mizan | Yevmiye, tüm hesaplar | dönem hareketi; başlangıç boşsa zorunlu hata | 2000-01-01 ile kümülatif |
| İşletme defteri | Yevmiye kasa girişi/çıkışı (virman hariç) | nakit esas, fiş tarihi | = gelir-gider "nakit" |
| Bilanço | Yevmiye **kümülatif** (ilk fişten bitişe) | tek tarih | Dönem sonucu (590) kümülatif |
| Bütçe/gerçekleşen | Yevmiye 7xx + girilen bütçe | fiş tarihi | |
| Borçlu listesi | `daireleriGetir()` → `bakiyeHesapla` (+ kanıt: defter 120) | **bugün** (BUGUN), dönem yok sayılır | Vadesi gelmemiş dahil |
| Cari ekstre | Yevmiye 120/340 cari satırları | fiş tarihi | Defter esaslı |
| Yaşlandırma | `bakiyeHesapla` borçları | bugün − vade | Tazminat hariç, vadesi gelmemiş ayrı dilim ama toplama dahil |
| Denetim / Faaliyet | Yevmiye + `tahsilatOrani` + toplantı | dönem | Word çıktısı |

Önbellek ve geçersiz kılma: sürüm sayacı `globalThis.__veriSurumu`; `lib/db.ts` genişletmesi **her** `create/update/upsert/delete*` ve her `$transaction` bitişinde sürümü artırır ve `revalidatePath("/", "layout")` çağırır. Yani tek tek eylem listesi yok; kapsam = `db` üzerinden her yazma. TTL 60 sn yalnız dış süreç güvencesi. Aynı önbelleği `menu-rozet` kullanır.

Diğer ekran kaynakları (rakamların geldiği yer): Panel = `Odeme`(AKTIF) + `Tahakkuk.donem` + `daireleriGetir`; Daire listesi/Bakiye = `daireleriGetir` (motor); Cari listesi = yevmiye 120/340 gruplaması; Kasa ekranı = yevmiye 100/102; Gider ekranı = `Gider`/`GiderOdeme` tabloları; Harici gelir listesi = `HariciGelir` tablosu.

## 2. Harici gelir neden gelir-gider raporunda yok? (kök neden)
**Bulgu: kodda harici gelir DOĞRU yazılıyor ve raporda görünüyor [ÖLÇÜLDÜ].**
- `kasa.ts hariciGelir` → `hariciGelirFisi` → fiş: 100/102 **B**, **602 "Diğer gelirler (harici gelir)" A**, fiş tarihi = girilen tarih. Tek transaction, DenetimIzi var.
- Gelir-gider 6xx alacağını topladığı için 602 satırı çıkar. Ölçüm: +1.200 TL harici gelir (28.11) → AY toplamGelir 125.358,78 → 126.558,78; "Tahsil edilen", işletme defteri, kasa bakiyesi aynı anda +1.200. İptal (ters fiş) → hepsi −1.200. Önbellek temizlenmeden de aynı (anında).
- Tür (KIRA/REKLAM/FAIZ/DIGER) fişte yalnız açıklamadadır; hepsi tek 602 satırı olur (kırılım yok).

Burak'ın "göremedim" şikâyetinin olası nedenleri (olasılık sırasıyla; hangisi olduğunu Burak'tan öğrenmek gerek):
1. **Gelir = aidat tahsilatı girdi.** Tahakkuk esaslı tabloda tahsilat 6xx'i artırmaz (gelir tahakkukta doğmuştur); yalnız "Tahsil edilen" sütununa ve nakit satırına girer. Fazla ödeme (avans, 340) hiçbir gelir satırında görünmez, yalnız dipnotta. [ÖLÇÜLDÜ: +500 TL tahsilat → toplamGelir değişmedi (−0,71 tazminat yeniden hesabı), tahsilEdilen +500]
2. **Kayıt tarihi seçili dönemin dışında.** Varsayılan "Bu ay"; Ekim tarihli gelir Kasım raporunda yok, ekranda uyarı yok. [ÖLÇÜLDÜ]
3. **Borçlandırma (ek bütçe/aidat) vade tarihinde fiş kesiyor** (ONAY-24/25): ileri vadeli gelir bu ayın gelir satırına girmez. [KOD]
4. İptal edilmiş/ters fişli kayıt (net sıfır).
Kasa ekranındaki "Diğer gelirler" listesi `HariciGelir` tablosundan gelir, rapor yevmiyeden; ikisi aynı fişe bağlıdır (K-A…K-G kontrolleri).

## 3. Tutarsızlık matrisi (DEMO, 28.11.2026; kuruş tam rakamlar TL)
| Kavram | Kaynak → değer | Fark kök nedeni |
|---|---|---|
| **Sakin borcu (toplam alacak)** | Panel / Daire listesi / Bakiye / Borçlu listesi: **69.488,76** · Cari listesi / Mizan 120 / Bilanço 120 / Borçlu "defter120": **59.697,03** · Yaşlandırma: **65.197,12** · Panel "toplamAnapara": 65.197,12 | Motor = anapara (vadesi gelmiş **+ gelmemiş 9.791,73**) + tazminat 4.291,64. Defter = vadesi gelmiş anapara + tazminat (fiş vadede kesilir). Yaşlandırma = anapara, tazminat yok. 69.488,76 − 59.697,03 = 9.791,73 = yaşlandırma "GELMEMIS" dilimi. (ONAY-24/25 "Borç = vadesi gelmiş" henüz uygulanmadı = YK-B) |
| Avans / alacak bakiyesi | Daire motor Σ alacak: **995,66** · Defter 340 / bilanço: **1.204,00** | Fark 208,34, yalnız A-1'de (borç 0). [VARSAYIM] motor avansı vadesi gelmemiş borca mahsup ediyor, defter brüt tutuyor; doğrulanmadı |
| Toplam tahsilat (AY) | Tahsilat raporu = Gelir-gider "tahsil" = İşletme = Odeme tablosu = Panel "bu ay toplanan" = Panel grafik: **105.139,25** | Tutarlı. Kasa defteri girişi **136.814,70** (fark 31.675,45 = virman, brüt) |
| Tahsilat iptali | Tahsilat/İşletme/G-G: ters fiş **net** düşer · Kasa defteri: iptal **çıkış** satırı (giriş aynı kalır) · Panel/Odeme: iptal olan kayıt **hiç yok** | Brüt/net ve fiş-tarihi/ödeme-tarihi esası farkı. İptal **sonraki ayda** yapılırsa: Tahsilat raporu eski ayda +X, yeni ayda −X; Panel eski ayda hiç göstermez [KOD] |
| Toplam gider (YIL) | G-G 7xx = Gider raporu: **589.501,00** · `Gider` tablosu (tüm zaman, iptal dahil/hariç aynı): **647.771,07** | Tablo tüm zaman (2025 Aralık 48.270 dahil) + demirbaş 255 (~10.000,07) [VARSAYIM kısmen] |
| Ödenen gider (AY) | G-G / İşletme: **64.271,00** · Gider raporu "ödenen": **62.471,00** | G-G dönemde ödenen; Gider raporu fatura başına ömür boyu ödenen (dönem dışı ödemeler). Yıl bazında eşit (529.761,00) |
| Gider kasa çıkışı (YIL) | Kasa defteri **561.436,45** vs nakit gider 529.761,00 | Fark 31.675,45 = virman (aynı sayı girişte de var) |
| Toplam gelir (YIL) | G-G tahakkuk **500.879,94** · nakit/tahsil **442.386,91** · `Tahakkuk` tablosu Σ (tüm vade) 502.000,07 · vadesi gelmiş 492.000,00 | 6xx içinde tazminat (642) ve gider katılım payı var; tazminat her tahsilatta yeniden hesaplanır (gelir ±0,71…46,22 oynar). Tablo ≠ yevmiye kapsamı |
| Dönem sonucu | G-G "Bu yıl" **−88.621,06** (tahakkuk) / −87.374,09 (nakit) · Bilanço 590 **−136.891,06** · | Bilanço kümülatif (2025-12-01 ilk fiş; 2025 gideri −48.270,00). Etiket "Dönem sonucu" yanıltıcı |
| Kasa/banka bakiyesi | Kasa ekranı = Mizan 100+102 = Kasa defteri kapanış = **214.355,91** | Tutarlı |
| Aylık tahakkuk | Panel grafik `Tahakkuk.donem` (tahakkuk ayı) vs rapor 6xx fiş tarihi (vade) | Ay kayması (vade ayı ≠ dönem ayı) [KOD] |
| Gelir-gider içi | "Fazla" üç ayrı rakam: tahakkuk 21.388,49 · nakit 40.868,25 (AY) | Birbirini tamamlayan, ama ilk bakışta çelişkili; etiket "tahakkuk/nakit" küçük |

Adım adım ölçüm (özet): tahsilat +500 → panel/cari/mizan −500,71 (tazminat 0,71) ve kasa +500; harici gelir +1.200 → gelir, nakit, kasa +1.200; gider +800 → 7xx +800, ödenen değişmez, kasa değişmez; kısmi ödeme 300 → ödenen/kasa çıkış +300 (Gider raporu ve G-G birlikte); geriye dönük (Ekim) 700 tahsilat → AY tahsilat değişmez, YIL +700, panel alacak −746,22 (tazminat −46,22 gelir AY'dan düştü). Tüm adımlarda mizan dengeli, kasa = mizan.

## 4. "Güncellemeleri görmüyor" — bulgu
- **Önbellek altyapısı doğru çalışıyor [ÖLÇÜLDÜ]:** önbellek temizlenmeden kayıt → anında yeni rakam (veriSurumu her yazmada artıyor).
- Eylem bazında eksik yok: `db` genişletmesi tüm yazmaları kapsıyor. Kapsam dışı olanlar:

| Durum | Etki | Öneri |
|---|---|---|
| Dış süreç yazmaları: `pilot:aktar`, `pilot:kur`, geri yükleme, cron, seed (`$allOperations` yok, revalidate yok) | En çok 60 sn bayat (rapor bağlamı + rozet) | Betik sonunda sürüm dosyası/uç çağrısı ya da TTL 10 sn |
| `site-sil.ts` `$executeRaw` | Sürüm artmaz | `veriSurumunuArtir()` ekle |
| Aşırı geçersiz kılma: DenetimIzi, oturum, GirisKodu yazmaları da sürümü artırır | Gereksiz yeniden hesap (performans, Render 0,1 CPU) | Yalnız finans tablolarında artır (isteğe bağlı) |
| `raporuGetirAction` kullanılmıyor (ölü kod) | — | Kaldır |
| BUGUN gece yarısı: bağlam ≤60 sn eski gün | Çok küçük | — |

- **Algılanan bayatlığın asıl nedenleri (semantik):** (a) tahsilat gelir satırını artırmıyor (Bölüm 2/1); (b) kayıt tarihi dönem dışında kalıyor, uyarı yok; (c) rapor ekranında "veri şu an/oluşturuldu" damgası ve "yenile" yok, kullanıcı güncelliği doğrulayamıyor; (d) varsayılan dönem "Bu ay" (ay başı ilk günlerde hep boş); (e) tazminat gelirinin tahsilatla oynaması "rakam kendiliğinden değişti" hissi verir.

## 5. Kalabalık — birleştirme önerisi
13 rapor kartı, katalog (`rapor-katalog.ts` 4 grup) ile `RAPOR_TURLERI` (3 grup) iki ayrı listede ve adlandırmaları farklı.

| Birleştir / gizle | Gerekçe |
|---|---|
| Gelir-gider + İşletme defteri + Bütçe → tek "Gelir-Gider" (sekmeler: Tahakkuk / Nakit / Bütçe) | İşletme defteri zaten G-G nakit görünümü; aynı kaynak |
| Tahsilat + Kasa defteri → tek "Kasa ve tahsilat" (sekme) | Aynı fişler, farkı yalnız virman/ters |
| Borçlu + Yaşlandırma + Cari ekstre → tek "Alacaklar" (sekme: liste / yaşlandırma / daire ekstresi) | Hepsi sakin borcu |
| Mizan + Bilanço → "Muhasebe (ileri)" altında, varsayılan gizli/katlanır | Yalnız muhasebeci/denetçi |
| Denetim + Faaliyet → "Genel kurul paketi" (Word) | Yılda bir |
| Gider raporu → "Gider" olarak kalır (Bütçe sekmesiyle yanyana) | |

Rol kısayolu (ana sayfada "En sık" şeridi, 4–5 öğe):
| Rol | Kısayol |
|---|---|
| Yönetici | Borçlu listesi · Aylık gelir-gider · Tahsilat (bu ay) · Gider · Kasa durumu |
| Denetçi | Denetim raporu · Gelir-gider (yıl) · Kasa defteri · Mizan · Cari ekstre |
| Kurul üyesi | Gelir-gider özeti · Borçlu özeti (toplam, daire sayısı) · Bütçe-gerçekleşen · Faaliyet |
| Muhasebeci | Mizan · Bilanço · İşletme defteri · Cari ekstre · Kasa defteri |
Menü: "Raporlar" tek madde kalsın; sayfa içi: üstte rol kısayol şeridi (5 kart), altında 5 başlık ("Gelir-Gider", "Kasa ve tahsilat", "Alacaklar", "Genel kurul paketi", "Muhasebe (ileri)"); açıklamalar tek satır.

## 6. Düzeltme planı
Tek kaynak kuralları (öneri): **K1** tüm gelir rakamları yevmiye 6xx, tahakkuk esaslı, etiket "Tahakkuk esaslı gelir"; **K2** nakit rakamı ayrı, etiketli "Kasa/bankaya giren" ve her yerde işletme defteri fonksiyonundan (virman ve iptal netleştirilmiş); **K3** sakin borcu = tek tanım: motor `bakiyeHesapla` → alanlar `vadesiGelmis` / `yaklasan` / `tazminat` / `avans`; her ekran bu alanlardan okur, defter 120 kanıt olarak eşleşir; **K4** "bu ay toplanan" ve tahsilat rakamı iptalleri **ters fiş tarihinde** net sayar (Odeme tablosu değil yevmiye); **K5** bilançoda "Dönem sonucu" yerine "Birikmiş sonuç (kuruluştan)"; G-G'de yıl sonucu ayrı; **K6** her rapor başlığında esas + dönem + "Veri: <zaman>" damgası.

| # | Seviye | Sorun | Çözüm | Dosyalar | Onay |
|---|---|---|---|---|---|
| 1 | KRİTİK | Sakin borcu 3 farklı rakam (69.488,76 / 59.697,03 / 65.197,12) | K3: `bakiyeHesapla` çıktısına vadesiGelmis/yaklasan ayrımı (YK-B), panel/daire/bakiye/borçlu/yaşlandırma aynı alandan; tazminat her yerde ayrı satır | packages/hesap/bakiye, panel.ts, daireler.ts, rapor.ts (borclu/yas), muhasebe rapor/uye.ts, panel ve bakiye UI | ONAY-24/25 mevcut (yeni onay gerekmez); sunum biçimi için Burak bilgi |
| 2 | KRİTİK | Avans 995,66 ≠ 1.204,00 (A-1) | Kök neden netleştir (motor mahsup vs defter 340), tek tanım | hesap/bakiye, kontrol.ts K-kontrol ekle | **Burak onayı** (mahsup kuralı) |
| 3 | KRİTİK | "Gelir girdim, görünmüyor" — tahsilat/avans gelir satırında yok, açıklama zayıf | Gelir-gider üstüne sabit kutu: "Tahsil edilen X (Y'si aidat borcuna, Z'si avans)"; "Gelir" tek bakışta: Tahakkuk / Tahsil sütunları üstte; harici gelir türlerini ayrı satır (602 alt kırılım: açıklamadaki tür) | finans.ts (gelirGiderTablosu), gelir-gider-detay.ts, belge/ekran | Sunum: Burak bilgi; 602 alt hesap eklemek = hesap planı → **Burak onayı** |
| 4 | KRİTİK | Dönem dışı kayıt sessiz (Ekim kaydı Kasım'da yok) | Kayıt sonrası toast "Bu kayıt <ay> dönemine girdi"; raporda "seçili dönem dışında son kayıtlar: n" uyarısı | kasa-ekrani.tsx, tahsilat-ekrani.tsx, rapor sayfası | — |
| 5 | KRİTİK | Bilanço 590 "Dönem sonucu" kümülatif; G-G yıl ≠ bilanço | K5 etiket + bilançoya dipnot "kuruluştan beri; bu yıl: X" | finans.ts (bilanco), kanit | Burak bilgi |
| 6 | YÜKSEK | Tahsilat iptali: Panel/Odeme vs yevmiye, kasa defteri brüt/net | K4: panel "bu ay toplanan" ve grafik yevmiye tahsilat fişlerinden; kasa defterinde iptal satırı etiketli "İptal (ters)" ve toplam kutusu hem brüt hem net | panel.ts, finans.ts (kasaDefteriRaporu) | — |
| 7 | YÜKSEK | Gider raporu "ödenen" ömür boyu vs G-G dönem | Sütunu "Toplam ödenen (bugüne kadar)" + yeni "Dönemde ödenen" | finans.ts (giderRaporu) | — |
| 8 | YÜKSEK | Kasa defteri girişi virmanlı, G-G nakit virmansız | Kasa defteri toplamında "Virman (iç transfer)" ayrı satır; "Gerçek giriş/çıkış" yaz | finans.ts | — |
| 9 | YÜKSEK | Rapor ekranında güncelik göstergesi yok; dış süreç yazmaları 60 sn bayat | "Veri zamanı" damgası + "Yenile" düğmesi (`veriSurumunuArtir` çağıran action); `site-sil.ts` ve CLI betikleri sürümü artırsın; TTL 10–15 sn | rapor/[tur]/page.tsx, surum-onbellek.ts, site-sil.ts, scripts/pilot-*.ts | — |
| 10 | YÜKSEK | Panel grafik `Tahakkuk.donem` vs rapor vade-fiş tarihi | Grafik "tahakkuk" yevmiye 6xx/120 borcundan; ya da etiket "tahakkuk ayı" | panel.ts | Burak bilgi (esas) |
| 11 | YÜKSEK | Tazminat geliri tahsilatla oynuyor (±0,71…46,22) | Gelirde tazminat satırı ayrı ve açıklamalı ("tahsilata göre yeniden hesaplanır"); tarih esasını dokümante et | finans.ts, aciklama.ts | **Burak onayı** (tazminat tahakkuk anı kuralı, HS) |
| 12 | ORTA | 13 kart, iki katalog, farklı grup adları | Bölüm 5 yapısı; tek katalog kaynağı (`rapor-katalog.ts`), `RAPOR_TURLERI` buradan türesin | rapor-katalog.ts, rapor.ts, raporlar/page.tsx, menu | Burak onayı (menü/ad) |
| 13 | ORTA | Varsayılan dönem "Bu ay" ay başında boş | Ayın ilk 5 günü "Geçen ay + bu ay" öner / "Son 30 gün" | rapor-donem.ts | — |
| 14 | ORTA | Gelir-gider içinde 3 "fazla" | Başlık: "Tahakkuk sonucu" ve "Nakit sonucu" iki kutu, tek cümle fark açıklaması | finans.ts, rapor-tablo.tsx | — |
| 15 | ORTA | `raporuGetirAction` ölü kod; ay-sonu/denetim/faaliyet kendi toplamlarını ayrıca çekiyor mu | Ölü kodu sil; denetim/faaliyet `gelirGiderToplam` kullanıyor, doğrula | rapor-actions.ts | — |

Önerilen test: (a) `kontrol.ts`'e K-H: panel borç = Σ motor; defter 120 = vadesi gelmiş + tazminat; yaşlandırma toplamı = motor anapara; (b) her yazma türü sonrası tüm rapor özetleri değişimi için duman testi (bu betiğin değişimi tabloya çevrilmiş hali); (c) iptal sonraki ayda: tahsilat raporu net, panel eşit.

## Burak'a sorulacak
1. "Gelir kaydettim" derken hangi ekranı kullandı (Kasa → Diğer gelir mi, Tahsilat mi, Borçlandır mı) ve hangi tarihle? Hangi raporda baktı, hangi dönem?
2. Gelir-gider ekranında önce hangi sayıyı görmek ister: tahakkuk (doğan) mı, nakit (giren) mi?
