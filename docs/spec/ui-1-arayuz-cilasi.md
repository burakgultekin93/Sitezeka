# UI-1: Arayüz ve pop-up cilası — inceleme + öneri listesi

Durum: ÖNERİ (Müdür onayı bekliyor) · Hazırlayan: arge · Tarih: 2026-12-11 · Kod yok; yeni paket önerisi yok (istisna "ONAY gerekir" ile işaretli).
Hedef his: Yönetimcell sadeliği + Linear/Stripe sakinliği. Kalabalık değil, tutarlılık eksik. Temel (renk değişkenleri, 44px düğme, tema, reduced-motion) sağlam; sorun "cila" katmanında.

İncelenen: da1-masaustu/hissedar, da2-daireler/kart/borc/cari/yazdir/mobil, mk1-sonra (tahsilat), qa2/panel-1440, ar1/icra-secici-acik; `yan-panel.tsx`, `pencere.tsx`, `button.tsx`, `bos-durum.tsx`, `globals.css`, tasarim-sistemi SKILL, Yönetimcell UX notları.

---

## 1. Genel tanı (10 madde)

1. **İki ayrı pencere kalıbı, ortak çatı yok.** `YanPanel` (başlık + kapat + kaydırma) ile `Pencere` (yalnız başlık + serbest içerik) farklı yapıda. `Pencere`'de kapat düğmesi, alt eylem çubuğu, altbaşlık yok; 45 kullanım noktasının her biri kendi "Vazgeç/Kaydet" satırını elle diziyor (icra formu: düğmeler gövdeyle aynı akışta, sabit değil).
2. **Alt eylem çubuğu yok.** Borç dökümü panelinde "Tahsilat işle" tablonun hemen altında yüzüyor, panel uzayınca aşağı kayıyor. Daire kartında eylem düğmeleri sekmelerin üstünde, borç dökümünde altta: eylemin yeri tutarsız.
3. **Sekmeler sticky değil, ilk-sekme/panel durumu kalıcı değil.** Daire kartında 4 sekme var; Özet'te eylem düğmeleri ile sekmeler birbirinin tekrarı (Cari hesap, Borç dökümü hem düğme hem sekme). Gereksiz çift yol.
4. **Pencere içinde pencere riski.** Panel içinden Tahsilat/Pencere açılabiliyor (`<dialog>` üstüne `<dialog>`); arka plan karartması katlanıyor, Esc hangisini kapatır belirsiz. Kural yok.
5. **Animasyon yalnız panelde (180 ms, 24px kayma).** `Pencere` ve açılır seçici anında beliriyor; kapanış animasyonu hiçbirinde yok (panel birden kayboluyor). Karartma (`backdrop`) geçişsiz.
6. **Köşe/gölge/boşluk ölçeği dağınık.** `rounded-*` 614 kullanım / 147 dosya; kart `--radius-card` 14px, düğme `rounded-lg` 8px, rozet/hap `rounded-full`, bazı yerlerde `rounded-[...]` elle. Gölge: kartta `--shadow-card`, panelde `shadow-2xl`, pencerede `shadow-xl`, seçici listesinde başka. Boşluk ölçeği (`px-4 sm:px-6`, `p-6`, `gap-3`) ekran ekran değişiyor.
7. **Tipografi hiyerarşisi düz.** Sayfa başlığı 24 ile hemen altında gri 14 açıklama iyi; ama panelde başlık 18 (`text-lg`), pencerede 18, bölüm başlıkları ("Vadesi gelmiş borç") 14 bold: bölüm başlığı ile tablo başlığı ayrışmıyor. Tablo başlığı küçük gri düz; satırda ikincil bilgi (kiracı) yok/ayrı sütun.
8. **Tablo eylem sütunu kalabalık ve tutarsız.** Daireler: her satırda 6 yalın ikon (kalem, cüzdan, belge, ...), etiket/ipucu yok, ikon anlamı ezber. Tahsilat (mk1-sonra): ikon + "Geçmiş" metni + "İptal" metni karışık, dikey hizası kaymış, sütunlar eşit değil. Cari listesinde bunun yerine tek `>` var: üç farklı eylem dili.
9. **Renk kullanımı genelde doğru, iki istisna.** Borç turuncu / alacak yeşil / sıfır gri kuralı tabloda tam uygulanmıyor: borç dökümünde "Gecikme bedeli" ve "Kalan" aynı turuncu, bakiye sıfırken bile `0,00 ₺` bazı yerde gri bazı yerde siyah. Panelde 5 görev kartının her biri ayrı doygun renkli ikon+kenar (turuncu, mor, yeşil, sarı, mavi, pembe): "kalabalık" izlenimi, sakinlik hissine ters. Menü ikon kutuları da 7 doygun renk.
10. **Durumlar eksik/zayıf:** boş durum bileşeni iyi (`BosDurum`) ama panel içi tablolarda "Bu bölümde kalem yok." düz kutu; ortak **toast bileşeni yok** (başarı geri bildirimi ekrandan ekrana değişiyor, `aria-live` dağınık); iskelet (`loading.tsx` 28 dosya) var ama panel/pencere içi veri yüklemede iskelet belirsiz; hata mesajı biçimi yok (Yönetimcell'in "İşlemde hata oluştu" genelliği ürün için kaçınılacak örnek).

Ek gözlemler: üst çubukta 6 öğe (site seçici, arama, AI, İletişim, tema, DEMO rozeti, kullanıcı, çıkış) 1280px'te site adı "Kaleva..." diye kesiliyor. Mobilde Daireler listesi 3 sütunda (Daire/Malik/Borç) iyi, ama filtre bloğu (özet hapları + arama + sekmeler + bakiye hapları + eşik alanı + blok hapları) ilk ekranın %60'ını kaplıyor, liste aşağıda başlıyor.

---

## 2. Pop-up / yan panel standardı (tek kalıp)

**Tek çatı:** `Katman` (mevcut `YanPanel` + `Pencere` bunun iki varyantı olur). Tür: `panel` (sağdan), `pencere` (ortada), `alt-sayfa` (mobilde alttan). Bileşen adları frontend'e kalır.

**Seçim kuralı (ne zaman hangisi?)**

| Durum | Kalıp |
|---|---|
| Bir kaydı incelemek/düzenlemek (daire kartı, borç dökümü, cari ekstre, form >4 alan) | Yan panel |
| Kısa karar: onay, iptal gerekçesi, tek-iki alanlı hızlı form | Orta pencere (sm) |
| Geri alınamaz/para etkili işlem (iptal, ters fiş, mahsup) | Onay penceresi (kalıp aşağıda) |
| Çok adımlı iş (tahsilat, borçlandırma) | Panel içi adım çubuğu |

**Yapı (üstten alta)**
1. **Başlık bandı** (sticky): sol: başlık (18/semibold) + alt bilgi (13, muted; ör. "Tuğba Eroğlu · Kiracı yok"); sağ: kapat (44px, `Esc` ipucu tooltip). Başlığa kimlik ekle: daire kodu rozeti + durum hapı (Borçlu/Alacaklı). Alt çizgi yalnız içerik kayınca görünür (kaydırma gölgesi).
2. **Sekme şeridi** (sticky, başlığın altında, tek satır; mobilde yatay kaydırılır, aktif sekme görünür alana kayar). Eylem düğmeleri sekmeyle tekrarlanmaz: sekme = bilgi, düğme = eylem.
3. **Gövde:** tek kaydırma alanı (yalnız bu bölge kayar), `overscroll-behavior: contain`, iç boşluk 24 (masaüstü) / 16 (mobil).
4. **Alt eylem çubuğu** (sticky, `bg-card` + üst kenar + hafif gölge): sağda birincil (dolu), solda ikincil (outline); tehlikeli eylem solda ayrı, kırmızı çerçeveli (kırmızı dolgu yok; kural: `danger` yalnız kritik). Çubuk yalnız eylem varsa çizilir. Birincil düğme yükleniyorsa spinner + devre dışı; çift tıklama engeli.

**Genişlik kademeleri:** sm 420 (hızlı form, filtre) · md 560 (cari ekstre, tahsilat) · lg 720 (daire kartı, borç dökümü; mevcut varsayılan) · tam (rapor önizleme/yazdırma). Varsayılan md; geniş tablo içeren lg. 1024 altı: hepsi tam genişlik.

**Mobil (≤640px):** panel tam ekran; üstte geri oku (kapat yerine `‹ Daireler` etiketi); orta pencere **alt sayfa** (bottom sheet, üstte tutamak, yüksekliği içeriğe göre, en çok %90); alt eylem çubuğu `safe-area-inset-bottom` ile; düğmeler tam genişlik, birincil üstte. Dokunma ≥44px.

**Klavye ve odak:** `Esc` en üst katmanı kapatır (yalnız bir). Açılışta odak başlığa (mevcut) ya da formda ilk alana; kapanışta odak tetikleyen öğeye döner (bugün kontrol edilmeli: AÇIK SORU — YanPanel'de `focus-return` kodu yok, yerel `<dialog>` kısmen yapar). Odak tuzağı: yerel `<dialog>` yeterli, `inert` ile arka plan kaydırması kilitli (`body` scroll lock, bugün yok olabilir). Karartma tıklaması kapatır; **kirli formda kapatma onay ister** ("Değişiklikler kaydedilmedi" mini onay).

**Animasyon:** açılış 180 ms `ease-out` (mevcut; koru) + karartma 120 ms fade; **kapanış 140 ms** (yeni: şu an yok). Orta pencere: 160 ms scale .98→1 + fade. Alt sayfa: 220 ms alttan kayma. `prefers-reduced-motion`: yalnız fade, 80 ms.

**İç içe pencere kuralı:** Katman üstüne katman açılmaz. Panel içinde ikinci iş gerekiyorsa **panel içi adım**: gövde yatay kayarak değişir, başlıkta `‹ Geri` + "2/3" göstergesi, alt çubuk adımın eylemlerine döner. Tek istisna: panel içi **onay penceresi** (küçük, ortada, tek karar). Onay penceresi içinden başka katman açılmaz.

**Onay penceresi kalıbı:** başlık eylemi söyler ("Makbuzu iptal et"), gövde etkiyi söyler (1-2 cümle: "2026-000259 · B-15 · 1.111,59 ₺ iptal edilir; ters fiş kesilir; geri alınamaz" — kayıt silinmez ilkesine uygun dil), gerekçe alanı gerekiyorsa zorunlu, alt çubuk: sol "Vazgeç" (odak buna: güvenli varsayılan), sağ eylem fiili ("İptal et", "Onayla"; "Evet/Tamam" yasak). Para etkisi tutarı **büyük ve tabular** gösterilir. AI önerisi onayı ayrı: mor çizgili kart.

**Başarı bildirimi (toast) kalıbı** (ortak bileşen, yeni paket gerekmez; bileşen içi yazılır):
- Sağ alt (mobilde alt orta), 1 anda en çok 3, 5 sn (hata: kapanmaz), `role="status"` / hata `role="alert"`.
- Metin: ne oldu + nesne + (varsa) geri al: "Tahsilat işlendi · B-15 · 1.111,59 ₺ · Makbuz 2026-000259 [Makbuzu aç] [Geri al]". "Geri al" yalnız sistemin gerçekten ters fiş/iptal verdiği işlemlerde.
- Hata: ne oldu, neden, ne yapılır ("Kaydedilemedi: Vade tarihi dönem dışında. Tarihi düzeltin."). Genel "İşlemde hata oluştu" yasak.
- Simülasyon dili korunur: "Hatırlatma taslağı hazırlandı (SMS gönderilmedi — simülasyon)".

---

## 3. Ekran bazlı öneriler

Etki: Y yüksek / O orta / D düşük · Efor: S / M / L

| Ekran | Sorun | Öneri | Etki | Efor |
|---|---|---|---|---|
| Ortak katman | İki kalıp, alt çubuk/kapanış animasyonu yok | `Katman` çatısı (bölüm 2), `YanPanel`/`Pencere` onun üstüne taşınır; eski çağrılar uyumlu kalır | Y | M |
| Toast | Ortak bileşen yok | Tek `Bildirim` sağlayıcı + `bildir()` yardımcısı; en çok kullanılan 6 işlemden başla (tahsilat, iptal, kayıt, kopyalama, düzeltme, import) | Y | M |
| Panel (ana sayfa) | 6 doygun renkli görev kartı + 3 renkli üst çizgili sayı kartı + mor bant: göz yoruyor, öncelik belirsiz | Görev kartlarında tek nötr ikon rengi, yalnız **sayı** vurgulu (gecikme=turuncu, bekleyen=nötr); en önemli görev tek büyük "Önce bunu yap" kartı; diğerleri ikinci sıra yoğunluk. Sayı kartlarında üst renkli çizgi kalksın, sadece sayı rengi | Y | S |
| Menü | 7 renkli doygun ikon kutusu sürekli görünüyor; sarı sayı rozetleri (200) yüksek sesli | İkon kutusunu soluk (şeffaf zemin, renk yalnız ikon) yap, seçili/üzerine gelince doygun; rozet nötr + yalnız "acil" olanda sarı; 200 yerine "99+" | O | S |
| Üst çubuk | 8 öğe, site adı kesiliyor, "İletişim" + "Tema" ikonları gürültü | Tema ve çıkış kullanıcı menüsüne; "İletişim" menüye (zaten var); DEMO rozeti küçük nokta+kısa etiket; site adı kesilmesin (min genişlik) | O | S |
| Daireler listesi | 6 ikon/satır; filtre bloğu 5 satır; satır sonunda bakiye sütunu "Yaklaşan/alacak" hep "—" | Satır = tıklanabilir (zaten); eylemleri tek `⋯` menü + **hover'da** birincil "Tahsilat"; ilk görünümde yalnız arama + 2 hızlı filtre (Borçlu, Blok), gerisi "Filtreler" ile açılır; "Yaklaşan/alacak" tek sütun, boşsa gizle | Y | M |
| Daire kartı (panel) | Eylem düğmeleri ve sekmeler aynı şeyi tekrar ediyor; özet tablo 7 satır eşit ağırlıkta; sekme sticky değil | Üstte durum bandı (bakiye + büyük tutar + "Tahsilat işle" birincil), düğmeler sekmelerle tekrar etmesin (Sakin gözüyle = ikincil bağlantı); Özet'i 2 sütunlu "kimlik" ızgarasına çevir; sekme sticky; alt çubuk: Tahsilat işle / Makbuz yazdır | Y | M |
| Borç dökümü | "Tahsilat işle" tablonun altında yüzüyor; Gecikme/Kalan aynı renk; "Yaklaşan" boş kutu yer kaplıyor | Eylem alt çubuğa; toplam satırı vurgulu (üst kenar çizgisi + kalın); yalnız Kalan turuncu; boş bölüm tek satır "Yaklaşan borç yok" (kutu değil); sütun başlığı "Gecikme bedeli" tek satır | O | S |
| Cari hesap (panel ve liste) | Cari liste: eylem `>`; Daireler: 6 ikon (tutarsız); tedarikçi/personel/daire aynı tabloda ayrışmıyor | Liste satırı tıklanır + aynı `⋯` kalıbı; ad sütununda ikincil satır (tür/daire) küçük gri; "ödenecek" önekini tutar sütununun başlığına taşı (satır içinde tekrar etmesin); ekstrede sabit başlık + devreden/dönem toplam bandı | O | M |
| Tahsilat listesi | Eylem sütunu hizasız (ikon+metin karışık), tablo kart içine alınmamış, filtre çubuğu 2 satır | Satır eylemi: `Makbuz` (ikon+ipucu) + `⋯` (Geçmiş, İptal); tabloyu kart içine al (diğer sayfalarla aynı); durum hapı sol, tutar sağ tabular; "İptal" kırmızı değil, onay penceresiyle | Y | S |
| Tahsilat işle (akış) | Açık pencere/panel akışında adımlar belirsiz | Panel içi 3 adım: Daire/kişi → Tutar+yöntem+tarih → Önizleme (mahsup sırası + "neden" satırı) → alt çubukta "Tahsilatı işle"; sonrası toast + satır vurgusu | Y | M |
| Raporlar | Yoğun üst şerit + sekmeler + dönem bandı (RP-3c yeni dosyaları); karşılaştırma zor | Üst şerit tek satır (dönem seçici sol, dışa aktar sağ); "Dönem dışı" bandı soluk bilgi bandı (uyarı rengi değil); tablo toplam satırı sticky alt; Excel/Yazdır tek `Dışa aktar ▾` | O | M |
| Seçici (daire/kişi) | Liste kutusu 6 satır, kaydırma ipucu yok; ikincil bilgi var (iyi); seçili öğe/son kullanılanlar yok | Üstte "Son seçilenler" (3), eşleşen metin kalın, ok tuşları + Enter + `Esc`; kutu `max-h` 280 + kaydırma gölgesi; boş sonuç: "Eşleşme yok — yazımı kontrol edin" | O | S |
| Yazdırma sayfası | Ekranda üst çubuk + menü görünüyor, belge kağıt gibi ayrışmıyor; başlıkta tarih/site iyi | Yazdırma görünümünde menü/üst çubuk gizli (tam sayfa belge modu), A4 önizleme kutusu gri zemin üzerinde; "Geri / Yazdır / PDF olarak kaydet" sabit üst şerit; altbilgi: sayfa no + "SiteZeka" | O | S |
| Mobil | Filtre bloğu ekranı yiyor; çok sekmeli liste yatay kayıyor; hap sayısı fazla | Üstte arama + `Filtreler (2)` düğmesi → alt sayfa; özet hapları tek satır kaydırmalı; liste ilk ekranda ≥5 satır; alt eylem çubukları sticky; üst çubukta 4 öğeyi geçme | Y | M |
| Boş / hata durumları | Boş durum güçlü; hata ve panel içi boş zayıf | `BosDurum`'a `kucuk` varyantı (panel içi); `HataDurumu` bileşeni: ne oldu + yeniden dene + destek bağlantısı; formlarda alan hatası alanın altında, üstte özet yok (Yönetimcell'in tek tek modal uyarısı kötü örnek) | O | S |
| İskelet | 28 loading.tsx var; panel/pencere içi veri bekleyişinde belirsiz | Panel içeriği açılırken başlık anında, gövde iskeleti (3 satır); düğmelerde `aria-busy` | D | S |
| Küçük hijyen | Köşe/gölge/boşluk dağınık | 3 token: `--radius-kontrol` 8 / `--radius-card` 14 / `--radius-katman` 16; gölge 3 kademe (kart, yükseltilmiş, katman); boşluk ölçeği 4-8-12-16-24-32 | O | S |

ONAY gerekir (yeni paket): hiçbir madde zorunlu değil. İsteğe bağlı: `sonner` (toast) ve `framer-motion` yerine **kendi bileşenimiz + CSS** önerilir; paket eklenmez.

---

## 4. Mikro-etkileşimler

- **Tutar sayacı:** yalnız panel üstündeki 3 büyük tutar kartında ve ilk yüklemede, 600 ms, `ease-out`; ara değerler biçimli, **son değer her zaman tam** (kuruşa dek). Yenilemede/geri dönüşte tekrar oynamaz; tablolarda, makbuzda, hesap ekranında asla (para ekranında hareket güven kırar). `reduced-motion`: anında.
- **Kayıt sonrası satır vurgusu:** yeni/değişen satır 2 sn açık yeşil→şeffaf; liste yeniden sıralansa da satıra kaydır. Toast ile birlikte.
- **İskelet yükleme:** `animate-pulse` yerine yumuşak kayan parlama (zaten `tara` keyframe var, kullan); iskelet satır sayısı gerçek satır sayısına yakın (zıplama yok).
- **Kopyala düğmesi:** IBAN (maske), makbuz no, daire kodu, tutar yanında küçük ikon; tıklayınca ikon ✓ + "Kopyalandı" 1,5 sn (toast değil, yerinde). Tam IBAN tutulmadığı için yalnız mevcut maskeli değer kopyalanır.
- **Klavye ipucu:** `⌘K` var; ekle: `?` tuşu kısayol listesi (küçük pencere), tabloda `↑/↓` satır, `Enter` kartı aç, `Esc` kapat; ipuçları düğme `title` ve tooltip'te ("Tahsilat işle · T"). İlk kullanımda tek seferlik küçük ipucu şeridi.
- **Düğme geri bildirimi:** basılınca `scale .98` 80 ms; kaydetmede spinner; kaydedildi ✓ 1 sn.
- **Panelde "Geri al":** toast üzerinde 8 sn (yalnız ters fiş desteği olan işlemlerde).

---

## 5. "Vay be" anları (en fazla 5)

1. **Satıra tıkla, panel kaymadan açılır, bakiye bandı + tek birincil düğme.** Daire kartı yeniden düzenlenmiş hali (durum bandı, sticky sekme, alt eylem çubuğu). 10 sn'de "borç → tahsilat → makbuz" akışı. (Y/M)
2. **Tahsilat → toast ("Makbuz 2026-000259 hazır · Geri al") + satır vurgusu.** Yönetici hata korkusu duymadan işlem yapar; "geri al" demoda en güçlü güven mesajı. (Y/M)
3. **Sakin panel.** Altı rengarenk kart yerine "Önce bunu yap" tek kartı + sakin renk dili. İlk ekran Stripe gibi sessiz, hemen ne yapılacağı belli. (Y/S)
4. **Sayı sayaç animasyonu (yalnız panelde) + soluk menü ikonları.** Giriş ekranı canlı, ama gürültüsüz. (O/S) — en ucuz etki.
5. **Mobilde alt sayfa filtre + sticky eylem çubuğu.** Yöneticiyi telefonda "bu ciddi bir ürün" dedirtir; Yönetimcell mobil deneyimi zayıf. (Y/M)

(Yedek: yazdırma sayfasının tam-belge modu.)

---

## 6. Uygulama sırası (3 dalga, her biri ≤1 frontend turu)

**Dalga 1 — Çatı ve görünür kazançlar (M; en çok etki)**
Kapsam: `Katman` çatısı (başlık bandı, sticky sekme, alt eylem çubuğu, kapanış animasyonu, kirli form onayı); ortak toast + `bildir()`; token seti (radius/gölge/boşluk); daire kartı ve borç dökümü yeniden düzen; tahsilat listesi eylem sütunu; panel (ana sayfa) renk sadeleştirme + menü ikon sadeleştirme; `BosDurum` küçük + `HataDurumu`.
Bitti kriteri (ekran görüntüleri, 1440 ve 390): daire kartı (Özet) · borç dökümü (alt çubuk) · tahsilat sonrası toast · tahsilat listesi · ana sayfa · menü açık/kapalı · onay penceresi (iptal) · kirli form kapatma onayı · boş/hata durumu. Test: Esc kapatır; odak kapanışta geri döner; reduced-motion'da animasyon yok; mevcut e2e yeşil. Eski `YanPanel/Pencere` çağrıları bozulmadan çalışır.

**Dalga 2 — Listeler ve akışlar (M)**
Kapsam: Daireler/Cari listesi eylem kalıbı (`⋯` + hover birincil) ve filtre sadeleştirme; tahsilat işle panel içi adımlar; seçici (son seçilenler, kalın eşleşme, klavye); raporlar üst şerit; üst çubuk sadeleştirme; kopyala düğmeleri; satır vurgusu; tutar sayacı.
Bitti kriteri: daireler (kapalı filtre) · daireler (filtre açık) · cari liste + ekstre paneli · tahsilat adım 1/2/3 · seçici açık (son seçilenler) · raporlar (borçlu, gelir-gider) · üst çubuk 1280px · kopyalandı durumu.

**Dalga 3 — Mobil, yazdırma, ince cila (M)**
Kapsam: alt sayfa kalıbı + `Filtreler` düğmesi (mobil); sticky eylem çubuğu safe-area; yazdırma tam-belge modu; klavye kısayol penceresi (`?`); iskelet iyileştirme; renk/kontrast AA taraması (turuncu #D97706 beyaz üstünde 3.2:1 → küçük metinde AA geçmez; **koyu turuncu metin tonu** gerekir, bakınız aşağı).
Bitti kriteri: mobil 390px (daireler, kart, tahsilat, filtre alt sayfası, cari) · yazdır önizleme (A4) · kısayol penceresi · axe/kontrast raporu (AA hatası 0) · dokunma hedefi ≥44px kontrolü.

---

## Erişilebilirlik ve kısıt notları

- Kontrast: `--warning` #D97706 beyaz üstünde yaklaşık 3,2:1. Ekran görüntülerinde borç tutarı daha koyu bir ton (`#9A4A00` civarı) gibi görünüyor; küçük metin/hap için koyu ton kullanılmalı, dolgu/ikon için açık ton. **AÇIK SORU:** tema bazında (gece/açık) tüm kombinasyonlar tarandı mı? Dalga 3'te tara.
- Para: `tabular-nums`, sağ hizalı, `1.234,56 ₺` (zaten uygulanıyor; sayaçta da korunur).
- Dokunma: tablo ikon eylemleri bugün 44px altı olabilir (ikonlar 36px civarı) → `⋯` menü bunu da çözer.
- Metin: Türkçe, fiil odaklı ("Tahsilatı işle", "Vazgeç"); "Tamam/Evet" yok; `tr-TR` büyük harf.
- Demo: tüm örnekler sahte; toast örneklerinde gerçek isim yok.
- Hukuk riski: yok (görsel değişiklik). Fiyat/marka kararı içermez. Ürün adı ONAY-28 bekliyor; "SiteZeka" altbilgisi geçici.
- Bu spec davranışı değiştirmez (para/mahsup/iz kuralları aynı); "Geri al" yalnız mevcut ters fiş/İPTAL mekanizmasını çağırır.
