TASLAK — AVUKAT ONAYI BEKLİYOR (hukuki içerik); spec: Müdür onayı bekliyor

# Spec P1-7 — Hukuk Tamamlayıcıları: Bilgi Bankası, İcra Dosyası Listesi, Adres Etiketi

Tarih: 2026-12-04. Kaynak: `docs/YOL-HARITASI-V3.md` P1-7 (satır 92) ve AI bölümü madde 5 ("avukata danışın" eşiği). Hukuk kuralları: `docs/hukuk/kesin-kurallar.md`. Bu spec kod değildir; "spec önce, kod sonra" kuralı gereği Müdür onayı beklenir.

## 1. Kullanıcı değeri
- **Yönetici:** "Kiracı genel kurula katılabilir mi?", "Kapıcı sözleşmesinde neye dikkat edilir?" gibi soruların kaynaklı, kısa ve açıkça "avukata danışın" çerçeveli cevabı; hazır taslak yazışma (ibraname, hizmet sözleşmesi, kapıcı sözleşmesi).
- **Yönetici/avukat:** icra aşamasındaki dosyaları tek listede görme: avukat bazlı, kalan borç, durum. Telefon ve tablo karmaşası azalır.
- **Yönetici:** ihtar/davet zarfları için daire sırasıyla adres etiketi yazdırma.
- **Ürün farkı:** içeriği avukat gözüyle yazılmış, AI cevaplarının da dayandığı tek kaynak (V3 AI madde 5).

## 2. Kapsam (küçük, demo)
**Dahil**
- (a) Bilgi bankası: salt okunur, arama + kategori filtresi, ~15-20 madde (KMK, KVKK, iş hukuku) ve 3 örnek yazışma taslağı; her madde kaynak etiketi + durum rozeti; yönetici kopyalayıp düzenleyebilir/yazdırabilir.
- (b) İcra dosyası listesi: mevcut `HukukDosyasi` verisinden türetilen liste; filtre avukat/aşama; kalan borç.
- (c) Adres etiketi: seçilen daireler için tarayıcı yazdırma (CSS `@media print`), yeni paket yok.

**Dışarıda:** gerçek avukat/UYAP entegrasyonu; dosya masrafı muhasebesi; otomatik gönderim; Yargıtay karar arama (kaynak yoksa uydurma yok); bilgi bankasını düzenleme arayüzü (içerik seed/dosya ile gelir); AI ile serbest hukuki cevap üretimi (AI bu spec'te yalnız bankadaki maddeleri çağırır, ayrı iş).

## 3. Ekranlar
### 3.1 Hukuk > Bilgi Bankası (`/hukuk/bilgi-bankasi`)
- Üst şerit: **TASLAK — AVUKAT ONAYI BEKLİYOR** ve "Bu içerik hukuki görüş değildir; kararınızdan önce avukata danışın."
- Sol: kategori (KMK, Genel Kurul, Borç ve İcra, KVKK, İş Hukuku, Yazışma Örnekleri). Üst: arama kutusu.
- Kart: başlık, 2-4 cümle özet, "Dayanak" (örn. KMK m.xx), **durum rozeti** (DOĞRULANMADI / AVUKAT ONAYLI), "Son güncelleme", "Avukata danışın" etiketi (bkz. 3.1.1).
- Detay: tam metin, ilgili madde bağlantıları, ilgili kural kartı (K-xx), "Örnek yazışmayı aç" düğmesi.
- Yazışma örnekleri: yer tutucu `{{...}}` alanları form olarak doldurulur; çıktı yazdır/kopyala; indirme için mevcut belge altyapısı varsa; dışarı gönderim yok.

#### 3.1.1 "Avukata danışın" eşiği (V3 AI madde 5)
Her maddede alan `danismaSeviyesi`:
| Seviye | Anlam | Ekranda |
|---|---|---|
| BILGI | Genel bilgi, düşük risk (ör. toplantı çağrısı süreleri özeti) | Alt satır notu |
| DANIS | Sonuç doğuran işlem (ihtar, icra, devir, işçi çıkarma) | Sarı kutu: "Bu konuda işlem yapmadan önce avukata danışın" |
| AVUKAT_ZORUNLU | Mevzuat teyidi yok / uyuşmazlık / yüksek tutar riski | Kırmızı kutu, metin yalnız "çerçeve" bilgisi; cevap kesin dille yazılmaz |
Kural: kaynağı DOĞRULANMADI olan her madde en az DANIS; nitelikli çoğunluk, kanuni ipotek, devir, işçi tazminatı AVUKAT_ZORUNLU (başlangıç listesi, avukat değiştirir).

#### 3.1.2 İçerik listesi (başlangıç; hepsi TASLAK)
| Kategori | Madde | Dayanak / yeniden kullanılan içerik |
|---|---|---|
| KMK | Gecikme tazminatı nasıl hesaplanır | KR-01…KR-07, kurallar.md K-01/K-02 |
| KMK | Aidat dağıtımı, arsa payı | K-05, K-06 |
| KMK | Kiracı ve malik sorumluluğu | K-10, K-28, KR-15…KR-18 |
| KMK | Devirde eski borç | KR-15 (AVUKAT_ZORUNLU) |
| KMK | Kanuni ipotek (yalnız "avukata sor") | K-10, S-M05 |
| Genel Kurul | Çağrı süresi ve usulü | K-14, KR-25/26 |
| Genel Kurul | Toplantı ve karar nisabı, ikinci toplantı | K-15, K-16, KR-27…KR-29 |
| Genel Kurul | Vekâlet sınırı, kiracı katılımı | K-19, K-20, KR-32/33 |
| Genel Kurul | Karar defteri, iptal davası süresi | K-21, K-22, KR-35 |
| Genel Kurul | İşletme projesi ve itiraz | K-27, KR-36 |
| Borç ve İcra | Kademeli takip, ihtar ne zaman | `borclu-takip/README.md`, KR-19…KR-23 |
| Borç ve İcra | İcra ön bilgi formu nedir | `sablonlar/icra-takip-on-bilgi.md` |
| Borç ve İcra | Zamanaşımı | KR-24, S-B05 |
| KVKK | Site yönetimi veri sorumlusu; aydınlatma; başvuru | `kvkk/` klasörü, `kvkk/yerlesim.md` |
| KVKK | Saklama ve imha | `kvkk/saklama-imha.md`, KR-37 |
| KVKK | Borç bilgisini ortak kanalda paylaşmama | `borclu-takip/README.md` §5, S-K08 |
| İş Hukuku | Kapıcı/temizlik personeli çalıştırmanın çerçevesi | **yeni, avukat yazar** (İş Kanunu atıfları DOĞRULANMADI) |
| İş Hukuku | Personelin işten ayrılışında dikkat edilecekler | **yeni**, AVUKAT_ZORUNLU |
| Yazışma | İbraname (yönetici/denetçi ibrası) | **yeni**; ibra kararı için `sablonlar/tutanak.md` madde 2 ile uyumlu |
| Yazışma | Hizmet sözleşmesi (temizlik/güvenlik/asansör bakım) | **yeni** |
| Yazışma | Kapıcı iş sözleşmesi | **yeni**, AVUKAT_ZORUNLU; lojman/konut hükümleri avukat doldurur |

Yeni yazılacak metinler (hukuk ajanı, sonraki görev): `docs/hukuk/bilgi-bankasi/*.md` (madde başı metadata: kategori, dayanak, durum, danismaSeviyesi). Yargıtay kararı: yalnız esas/karar no ve tarihi doğrulanırsa; aksi halde yok (kurallar.md ilkesi).

### 3.2 Hukuk > İcra Dosyaları (`/hukuk/icra-dosyalari`)
- Tablo sütunları: dosya no (iç no), daire/blok kodu (malik adı yönetici rolüyle görünür), **avukat**, aşama (`IHTAR`, `ICRA_HAZIRLIK`, `ICRADA`, `KAPANDI`), açılış tarihi, **açılıştaki borç** (`borcAnlik` toplamı), **kalan borç** (bugünkü motor çıktısı: tahsilatlar düşülmüş), son işlem tarihi.
- Üst filtreler: avukat, aşama, durum (aktif/iptal), arama (daire kodu). Üst toplamlar: dosya sayısı, toplam kalan borç, avukat başına alt toplam (özet kartı).
- Dosya satırı → mevcut dosya detay ekranı (belgeler: ihtar, icra ön bilgi, vekâletname).
- Dışa aktarım: CSV/Excel (exceljs zaten onaylı, ONAY-11) — yalnız yönetici rolü.
- Kalan borç hesabı `packages/hesap` motoru ile (UI'da hesap yok); TASLAK etiketi; "Kalan borç, hesap tarihine göredir."
- Boş durum: "Henüz icra aşamasında dosya yok" + Borçlu Takip ekranına bağlantı.

### 3.3 Adres Etiketi Yazdır (Aidat/Daireler veya Hukuk menüsünden)
- Seçim: tüm daireler / blok / borçlu daireler / seçili daireler; muhatap: **malik** (varsayılan) veya kiracı (yalnız yönetici seçerse).
- Önizleme: A4, 3 sütun × 8 satır (24 etiket, 70×37 mm; Avery benzeri; ayarlanabilir sütun/satır), içerik: ad soyad, blok/daire, site adresi. Telefon, TCKN, borç tutarı **yok**.
- "Yazdır" → `window.print()`; çıktı olayı `DenetimIzi`ne yazılır (kim, kaç etiket, filtre).
- Boş/eksik adresli daire: "Adres eksik" uyarı listesi, etikete basılmaz.

## 4. Veri modeli önerisi (her tabloda `siteId`)
Mevcut: `HukukDosyasi` (siteId, daireId, cariId, tur=aşama, acilis, borcAnlik, avukatAd serbest metin, not, durum), `HukukBelgesi`. Öneri:

```
Avukat            // P1-5 "avukat tanımı" ile ortak
  id, siteId, ad, baroSicil?, telefon?, eposta?, aktif
HukukDosyasi (değişiklik)
  + avukatId?  (avukatAd serbest metin geriye uyum için kalır)
  + dosyaNo?   (icra dosya no, avukat girer; sahte)
  + sonIslemTarihi?
BilgiMaddesi
  id, siteId, kategori, baslik, ozet, metin, dayanak, durum(DOGRULANMADI|AVUKAT_ONAYLI),
  danismaSeviyesi(BILGI|DANIS|AVUKAT_ZORUNLU), surum, guncelleme
OrnekYazisma
  id, siteId, bilgiMaddesiId?, tur(IBRANAME|HIZMET_SOZLESMESI|KAPICI_SOZLESMESI), baslik,
  metin(yer tutuculu), yerTutucular(JSON), durum, surum
AdresEtiketiCikti   // yalnız denetim kaydı; adres kopyası saklanmaz
  id, siteId, olusturanKullaniciId, filtreJson, adet, olusturma
```
- İçerik (BilgiMaddesi, OrnekYazisma) demoda **her site için seed'le kopyalanır** (siteId zorunlu kuralı); platform düzeyinde ortak içerik gerekirse sonraki karar (Q-3).
- Silme yok: `HukukDosyasi.durum=IPTAL`; bilgi maddesi `surum` artar.
- KVKK: `AdresEtiketiCikti` kişisel veri tutmaz; `HukukDosyasi.borcAnlik` mevcut ilkeyle değişmez.

## 5. Kabul kriterleri
1. Bilgi Bankası: her sayfada `TASLAK — AVUKAT ONAYI BEKLİYOR` görünür; arama 15+ maddede sonuç döner; DOĞRULANMADI rozetli maddede "avukata danışın" kutusu zorunlu.
2. Hiçbir maddede kaynaksız madde numarası yok; doğrulanamayan atıf "DOĞRULANMADI" yazar; Yargıtay kararı yalnız esas/karar no + tarihle.
3. 3 örnek yazışma doldurulabilir; doldurulmamış `{{alan}}` varsa çıktı `—` basar ve uyarı listesi gösterir; çıktı dışarı otomatik gitmez.
4. İcra listesi: 5 sahte dosyalı demo verisinde avukat filtresi doğru; satır kalan borcu motor çıktısıyla birebir (birim test: HS tarzı bir sayısal örnek); avukat alt toplamları toplam kalan borca eşit.
5. İcra listesi yalnız yönetici/avukat rolü; sakin portalında yok; liste verisi başka sitenin dosyasını döndürmez (siteId testi).
6. Adres etiketi: 24 etiketli sayfada 50 daire → 3 sayfa; telefon/TCKN/borç basılmaz; çıktı `DenetimIzi`ne yazılır; adresi eksik daire basılmaz ve listelenir.
7. Tüm yeni tablolar `siteId` taşır ve testlerde tenant izolasyonu kontrol edilir.
8. Tüm sayılar/tutarlar Decimal; gerçek isim/TCKN/telefon yok.
9. QA: Playwright ile bilgi bankası arama, icra filtre, etiket önizleme.

## 6. Hukuki riskler ve önlemler
| Risk | Önlem |
|---|---|
| Bilgi bankası "hukuki görüş" sanılır | Her sayfada TASLAK ve "görüş değildir" bandı; danışma seviyesi; kesin dil yok |
| Eski/yanlış mevzuat atfı | Her madde `durum`, kaynak, güncelleme tarihi; 7579 gibi değişiklik izleme (sürüm); DOĞRULANMADI rozeti |
| Örnek sözleşme doğrudan kullanılıp sonuç doğurur (özellikle kapıcı iş sözleşmesi) | AVUKAT_ZORUNLU etiketi, "uyarlama gerekir" notu, çıktıda TASLAK başlığı |
| İcra listesi kişisel veri yoğunlaştırır (borç bilgisi) | Yalnız yönetici/avukat rolü; sakin ve denetçi görmez (denetçiye daire bazlı bilgi S-B11 cevabına göre ayrı ekran); erişim/dışa aktarım `DenetimIzi`; CSV'de telefon/TCKN yok |
| Kalan borç hesabı eski/yanlış olur | Tek kaynak motor; hesap tarihi görünür; "ödeme tarihine göre değişir" notu |
| Etiket çıktısı üçüncü kişiye ulaşır / yanlış muhatap | Varsayılan malik; kiracıya etiket yönetici seçimi; yalnız ad-adres; denetim kaydı; borç bilgisi yok (zarf dışı gizlilik) |
| Avukat atanmamış dosyada "avukat" ifadesi yanıltıcı | `avukatId` boşsa "Atanmadı"; metinlerde "avukatımız" yalnız atama varsa (borclu-takip §3) |
| Ticari ileti sanılma (etiket/yazışma toplu gönderim) | Ürün gönderim yapmaz; ticari ileti kapsam dışı (S-K07 teyidi) |

## 7. Açık sorular (Müdür → Burak)
- **Q-1:** Bilgi bankası maddelerini kim yazar/onaylar: Burak içerik listesini (3.1.2) onaylayıp "yeni" satırları kendisi mi yazar, yoksa hukuk ajanı taslak yazıp Burak mı düzeltir? Hangi maddeler AVUKAT_ZORUNLU?
- **Q-2:** İcra listesinde malik adı görünsün mü (yalnız daire kodu mu)? Avukat rolü (dış kullanıcı) ileride var mı?
- **Q-3:** İçerik her siteye seed'le mi kopyalanacak, yoksa platform düzeyinde ortak içerik tablosu (siteId'siz) olabilir mi? (Altın kural "her tabloda siteId" ile çelişir; Müdür kararı.)
- **Q-4:** Etiket ölçüsü (70×37 mm, 3×8) uygun mu; kiracıya etiket gerekli mi?
- **Q-5:** İş hukuku (kapıcı/personel) maddeleri ürün kapsamına gerçekten girsin mi, yoksa yalnız yönlendirme sayfası mı olsun? (İş Kanunu atıfları DOĞRULANMADI.)
- **Q-6:** "İbraname" şablonu kimin ibrasını kapsar (yönetici, denetçi, yönetim kurulu); genel kurul ibra kararı ile birlikte mi sunulur?
- **Q-7:** `HukukDosyasi.avukatAd` serbest metin kalsın mı, `Avukat` tablosu P1-5 ile birlikte mi yapılsın (sıra bağımlılığı)?
