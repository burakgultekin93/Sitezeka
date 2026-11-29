# Demo Senaryosu — 15 dakika (Kalevar Demo Sitesi)

Güncelleme: G-45, son demo provasıyla birebir hizalandı (kaynak: demo-ekran/prova/ görüntüleri ve sonuc.json, apps/web/e2e/prova.spec.ts beklenen değerleri, docs/DEMO-NASIL.md). Okuyucu: Burak, Kalevar yöneticisine sunum.

Sahte veri: "Kalevar Demo Sitesi", 3 blok (A, B, C), 48 daire. Tüm isimler uydurma. Ödeme ve SMS gerçek değil. Hukuki çıktılar "TASLAK — AVUKAT ONAYI BEKLİYOR". Ekranın sağ üstünde "DEMO · sahte veri" rozeti hep görünür; bu bilerek.

Sol menü adları: Gösterge Paneli · Daireler · Tahsilat / Bakiye · Faturalar · Banka · Takvim · Genel Kurul · AI Asistan · Ayarlar.

## Süre planı
Açılış 1 dk · hikâye 1 dk · Asistan açılış 2 dk · bakiye 1,5 · banka 2 · fatura 2 · takvim 1,5 · genel kurul 2 · Asistan kapanış 1,5 · kapanış/pilot 1,5 = 16 dk üst sınır; sıkışırsan takvimi 1 dk'ya çek.

Not: An 4b (muhasebe, 2 dk) ve An 6b (Yönetimcell geçişi, 1,5 dk) süreyi ~3,5 dk uzatır. Sıkışırsa önce "Zaman kalırsa" ve takvim 1 dk'ya çekilir; An 4b/6b tamamen atlanabilir.

## Demo öncesi kontrol listesi (5 madde)
1. Sunucu kapalıyken `pnpm demo:sifirla`, sonra `pnpm demo`; adres http://localhost:3000. `pnpm dev` açık olmasın.
2. Tarayıcı tam ekran (masaüstü genişlik); sekme yakınlaştırma %100; diğer sekmeler kapalı; bildirimler sessiz.
3. Sağ üstte "DEMO · sahte veri" rozeti görünüyor mu; `/panel` açılışta "16 gecikmiş" gösteriyor mu.
4. İnternet gerekmez (DEMO_MODE hazır cevaplar); yine de Wi-Fi'ye güvenme, hepsi yerelde çalışır.
5. Yedek: `demo-ekran/prova/` klasörü (demonun her adımının güncel ekran görüntüsü, 01-…png sırasıyla) ayrı pencerede açık; bir ekran bozulursa görüntüyle anlat. Genel kurul .docx örnekleri `demo-ekran/g29/` içinde.

## 1. Açılış (1 dk)
Ekran: `/panel` (Menü: Gösterge Paneli). Gerçek rakam: **16 gecikmiş daire**, tahsilat **%88,7**.
"Her ayın 28'inde yöneticinin masasında dört dosya açılır: faturalar, banka ekstresi, borç tablosu, bakım defteri. Bugün bunu bir saate indiren bir sistem göstereceğim. Hiçbir şeyi sizin yerinize sessizce yapmıyor; önerir, siz onaylarsınız."

## 2. Ay sonu acısı (1 dk, hikâye)
Ekran: aynı panel. "Bir yönetici düşünün (kurgusal), ayın sonu geldi. Faturaları tek tek giriyor, ekstredeki 200 satırı tek tek işliyor, asansör bakımı yapıldı mı hatırlamıyor, genel kurul için isimleri elle yazıyor." Soru: "Sizde de böyle mi?" (cevabı not al.)

## Vay-be anları (sıra: Asistan, bakiye, banka, fatura, takvim, genel kurul, Asistan)

### An 1 — AI Asistan, merak açılışı (2 dk)
- Yol: sağ alttaki Asistan düğmesi veya menüden AI Asistan (`/asistan`). Tık: 1) Asistan'ı aç, 2) soruyu yaz/çip seç, 3) "Hatırlatma yazısı hazırla" çipi.
- Yazılacak: "B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla."
- Ekranda gerçek rakam: **B blok 4 daire, toplam 32.227,79 ₺** (B-3 18.241,33 + B-7 4.589,78 + B-11 3.335,62 + B-14 6.061,06). Hatırlatma: **4 ayrı taslak**, gönderim yok.
- Sunucu: "Excel'de filtre, sonra dört ayrı metin yazmak yarım saat. Burada bir cümle. Neden bu listeyi getirdiğini söylüyor ve hiçbir şey göndermiyor; taslak."
- Vay be: "Yarım saatlik iş bir cümlede bitti ve neden öyle yaptığını da gördünüz."
- İtiraz: "AI yanlış listelerse?" Cevap: "Her satırın nedeni ekranda; para ve hukukta karar sizde. Taslaklar siz onaylayana kadar hiçbir yere gitmez."

### An 2 — Kalem bazlı bakiye (1,5 dk)
- Yol: `/bakiye/B-7` (Tahsilat / Bakiye > B-7). Tık: 1) B-7 bakiye, 2) "Birleşik / Kalem bazlı" anahtarı. İsteğe bağlı 3) `/ayarlar/tahsilat`, mahsup sırasında yakıtı öne sürükle.
- Ekranda: **B-7 toplam 4.589,78 ₺**; kalem bazlıya geçince aidat/yakıt/demirbaş ayrışır. (Daha çarpıcı örnek: `/bakiye/B-3`, 18.241,33 ₺ = aidat 16.372,20 + yakıt 1.594,55 + demirbaş 274,58.) Ayarlar'da örnek 1.000 ₺ ödemenin dağılımı canlı değişir.
- Sunucu: "Yakıt borcu ayrı görünsün istiyorsanız tek anahtar. Ödeme önce hangi kaleme gitsin, sürükleyin, sonucu anında görün."
- Vay be: "Excel'de on beş dakika süren sorgu, tek anahtar."
- İtiraz: "Mahsup sırası hukuken serbest mi?" Cevap: "Varsayılan sıra avukat onayına tabi; seçenek yönetime ait ve değişiklikler kayıt altına alınır." Kesin hüküm kurma.

### An 3 — Banka ekstresi (2 dk)
- Yol: `/banka`. Tık: 1) "Ekstre yükle" ve örnek dosya `demo-dosyalar/demo-veri/banka-ekstresi.csv` (veya hazır yüklüyse atla), 2) "Neden?" aç (belirsiz bir satırda), 3) "Yüksek güvenlileri toplu onayla (131)".
- Ekranda: **200 satır · 131 yüksek güvenli · 63 kontrol gerekli · 6 eşleşmedi · 76 gider**; "45 satır için AI önerisi var; bunlar tek tek onaylanır". Örnek: 01.09.2026 "ZEYNEP ARSLANBEK AIDAT" 1.624,00 ₺ > A-9, %78 orta güven; neden: "Açıklamada daire kodu yok; tutar ve tarih A-9'un açık aidat borcuyla uyumlu."
- Sunucu: "Sizin 200 satır bir iki saat. Burada 131'i hazır işaretli; ben sadece belirsizlere bakıyorum. Dikkat: AI önerileri toplu onaya girmiyor, tek tek siz onaylıyorsunuz."
- Vay be: "Her satırın neden o daireye gittiğini söylüyor."
- İtiraz: "Yanlış daireye işlenirse?" Cevap: "Toplu onay sizin elinizde, kayıt silinmez düzeltilir, denetim izi tutulur."

### An 4 — Fotoğraftan fatura (2 dk)
- Yol: `/faturalar`. Tık: 1) "Fatura ekle" > "örnek fatura", 2) sarı alanı düzelt, "Dağıtım önizlemesi", 3) "Onayla ve kaydet".
- Ekranda: elektrik faturası **4.872,35 ₺**. Asansör bakım faturasında (3.250,00 ₺) sarı alanlar: "Fatura türü %62 emin değiliz" (DİĞER önerilir) ve "Abone/tesisat no %71 emin değiliz"; "Kontrol edin" uyarısı. Üstte "AI notu: fatura türü listede yok".
- Sunucu: "Fatura başına yaklaşık beş dakika giriş, burada otuz saniye kontrol. Sarı alan sistemin emin olmadığı yer; gözünüz oraya gitsin."
- Vay be: "Faturayı yazmadım, baktım ve onayladım."
- İtiraz: "Başkalarının da fatura okuması var." Cevap: "Okumak yetmez; dağıtımı, hangi daire, hangi anahtarla, onaydan önce görüyorsunuz." Rakip hakkında iddiaya girme.

### An 4b — Muhasebe tamam: Borçlandır → Tahsilat/makbuz → Raporlar (2 dk)
- Yol: `/borclandir` (Aralık aidatı "Önizle", sonra "Geri al") → `/tahsilat` (B-7, 1.000 ₺) → `/makbuz/[no]` → `/raporlar`.
- Ekranda: Aralık aidatı önizlemesi arsa payıyla **48.123,45 ₺**; B-7 **4.589,78 → 5.255,49 ₺**, sonra geri alınır. 1.000 ₺ tahsilatın makbuzu "Bin Türk Lirası" yazar; B-7 **3.589,78 ₺**; tahsilat iptal edilip **4.589,78 ₺**'ye dönülür. Raporlarda "mizan dengeli" rozeti ve Excel indirme.
- Sunucu: "Borç yazmak, tahsilat almak, makbuz kesmek, mizanı tutmak aynı yerde. Yanlışı geri alır ya da iptal edersiniz; izi kalır."
- Vay be: "Borçtan makbuza, makbuzdan mizana tek akış."
- Replik (sunucu): "Bu raporu muhasebeciniz de aynı rakamlarla kontrol edebilir."
- İtiraz: "Mizan dengeli ise muhasebe tamam mı?" Cevap: "Denge bir kontrol; muhasebe onayının yerini tutmaz. Son sözü muhasebeci verir."

### An 5 — Yükümlülük takvimi (1,5 dk)
- Yol: `/takvim`. Tık: 1) Takvim, 2) "Eksikler ve takvim" sekmesi (açılışta), 3) bir maddede "Yapıldı olarak işaretle" (isteğe bağlı).
- Ekranda: **"Kasım 2026: 4 eksik"** (Bakım 3, Fatura 1): Asansör, Jeneratör, Hidrofor bakımı (13 gün gecikti) ve Su faturası (8 gün gecikti). Altta ay görünümü, renkler yapıldı / gecikti / yaklaşıyor / bekliyor.
- Sunucu: "Ay sonu 'neyi unuttum' kontrolü bir saat. Burada tek kart."
- Vay be: "Unuttuğum şeyi sistem hatırlatıyor."
- İtiraz: "Bizim bakımlar farklı periyotlarda." Cevap: "Periyot her madde için ayarlanır; kendi takviminizi kurarsınız."
- Not: "Yapıldı olarak işaretle" ve "Demo verisini sıfırla" çalışır; rapor indirme yoktur, vaat etme.

### An 6 — Genel kurul (2 dk)
- Yol: `/genel-kurul`. Tık: 1) Hazırlık > Hazirun, "Demo: 32 katılımcı ekle", 2) Oylama > "Demo: hızlı oylama", 3) Belgeler > indir.
- Ekranda: 4 adım (Hazırlık, Hazirun, Oylama, Belgeler); "yöneticinin 2 günlük işi 4 adımda, yaklaşık 5 dakikada". Hazirun'da **32/48 bölüm hazır, 8.067/12.000 arsa payı, nisap SAĞLANDI.** Oylama: Madde 1, 2, 3, 5 KABUL; **Madde 4 RET** (KABUL 25/48 bölüm, 5.485/12.000 arsa payı); Madde 6 dilek-temenni, karar alınmaz. Karar defterinde 5 karar. Her kararın altında sayı + arsa payı gerekçesi. Belgeler: çağrı, hazirun, tutanak, karar defteri (.docx, 4 dosya indirilir).
- Ekranda "DOĞRULANMADI (avukat onayı bekliyor)" rozeti ve "TASLAK — AVUKAT ONAYI BEKLİYOR" başlığı var; bunları saklama, göster: güveni burada kazanırsın.
- Madde 4 anı (oylama ekranında durun): "Bakın: oyların çoğunluğu evet ama arsa payı yetmiyor — Excel'de bunu kimse fark etmezdi; karar geçmedi." Ekranda: "Sayı çoğunluğu var (25/48), arsa payı çoğunluğu yok."
- Sunucu: "İki üç saat isim yazmak, birkaç dakikaya indi. Dosyayı açıyorum; isimler, arsa payları, karar defteri hazır. Nisap hesabı avukat onayına tabi, o yüzden taslak diyor."
- Vay be: "Genel kurul evrakı elimde."
- İtiraz: "Hukuka uygun mu?" Cevap: "Şablonlar avukat gözüyle hazırlanıyor ve onaya tabi; şu an taslak, bilerek."

### An 6b — Yönetimcell'den geçiş: Excel aktarım sihirbazı + kurulum 2 dakika (1,5 dk)
- Yol: `/aktarim` (tür seç, örnek Excel yükle, sütun eşleştir, doğrula, uygula, gerekirse geri al) → `/kurulum` ("Başlarken" listesi).
- Ekranda: sihirbazın adımları (tür, yükleme, sütun eşleştirme, doğrulama, uygulama); TCKN sütunu alınmaz. "Uygula" sonrası "Geri al" düğmesi görünür. Kurulum listesi kısa ve adım adım.
- Sunucu: "Yönetimcell'deki verinizi Excel'e alın; bu sihirbaz sütunları eşleştirir, doğrular, uygular. Kurulum da iki dakika hedefi; saatle ölçün."
- Vay be: "Kimlik numarası istenmiyor; aktarılan veri önce doğrulanıyor."
- Replik (itiraz): "Yanlış aktarırsak ne olur?" Cevap: "Uygulamadan önce doğrulama adımı var; uygulanan aktarım geri alınabiliyor. Pilotta verinizi biz taşıyoruz."
- Not: Aktarım demoda örnek dosyayla çalışır; gerçek veri taşıma pilot işidir, sahneden söz verme.

### An 7 — Asistanla kapanış: "Bunu sen de sor" (1,5 dk)
Yol: Asistan penceresi. Salondan soru al; desteklenen sorular:
- "En çok borcu olan 5 daire" (borç listesi)
- "Bu ay ne eksik?" (takvimdeki 4 eksik)
- "Tahsilat nasıl gidiyor?" (%88,7 son 6 ay, 16 gecikmiş; ikinci satırda Kasım ayı %87,6)
- "B-3 ne kadar borçlu?" (18.241,33 ₺)
- "Genel kurul durumu ne?" (nisap/oylama özeti)
Desteklenmeyen soru gelirse: "Bu hâlâ demo; hazır sorulardan gidiyorum, gerçek veride her soruyu birlikte deneriz." Uydurma cevap verme.
Sunucu: "Az önce gördüğünüz her şey bu kutuya sorulabiliyor. Karar sizde."

### Zaman kalırsa 30 sn
Sakin portalı: `/sakin` → B Blok → B-7; ekranda **4.589,78 ₺** borç ve "Paranız nereye gitti?" bölümü. Sakin yalnızca kendi borcunu, ödemelerini ve ortak gider payını görür; "Ödedim, bildir" yöneticinin onayına düşer. Excel aktarım sihirbazı artık An 6b'de gösterilir; gerçek veri taşıma demoda yok: "pilotta verinizi biz taşıyoruz" de.

## Kapanış ve sonraki adım (1,5 dk)
- Özet: "Fatura, banka, bakiye, takvim, genel kurul: ay sonu bir saat. AI önerir, siz onaylarsınız. Verinizi taşımaya yardım ediyoruz."
- Pilot: "Bir ya da iki sitenizi gerçek veriyle deneyelim; ay sonunda sürenizi birlikte ölçelim." (Ücretsiz veri taşıma ve ilk ay koşulları Burak onayına bağlı; ağzından kesin söz verme, "konuşuruz" de.)
- Sonraki adım: pilot site seçimi, örnek veri dosyası, 30 dk görüşme. Görüşme sorularını `docs/pazar/gorusme-sorulari.md` ile eşle.

## Genel itirazlar
- "Biz Apsiyon/Yönetimcell kullanıyoruz." Cevap: "Paralel deneyebilirsiniz; verinizi aktarmayı birlikte yaparız, riskiniz az."
- "Veri güvende mi?" Cevap: "Veri sorumlusu siz, biz veri işleyeniz; KVKK baştan tasarlanıyor. Bu demo sahte veriyle çalışıyor." Barındırma yeri konusunda kesin söz verme.
- "Başka firmalar da yapay zekâ diyor." Cevap: "Karşılaştırmayı sizin verinizle yapalım; her önerinin nedenini ve onay adımını görün."
- "Fiyat ne?" Cevap: "Pilot sonunda kazandığınız süreye göre konuşuruz; yazılı teklif ayrıca gelir."

## Söylememeniz gerekenler
1. **Fiyat/rakam**: onaysız hiçbir fiyat, indirim veya "ilk ay ücretsiz" kesin sözü verme (fiyat Burak onayında).
2. **"Hukuken kesin / hukuka tam uygun"**: yok. Doğrusu: "avukat onayına tabi taslak". Nisap ekranında "DOĞRULANMADI" rozeti var.
3. **Gerçek ödeme/SMS var demek**: yok; ödeme ve SMS gösterimdir, hatırlatmalar taslak olarak kalır.
4. **"AI otomatik yapar"**: her zaman "önerir, siz onaylarsınız".
5. Demoda olmayan özellikleri (gerçek veri taşıma, gerçek SMS/e-posta, online ödeme, duyuru) varmış gibi gösterme; "pilotta" de. Rakip hakkında doğrulanamaz iddia kurma.
6. **SMS gerçekten gönderilmez**: İletişim ekranındaki toplu SMS (16 alıcı, kredi 500 → 484) simülasyondur, durum "simüle edildi". "SMS gitti" deme.
7. **Giriş kodu demoda ekranda**: `/giris` kodu ekranda görünür. "Telefonunuza kod geldi" diye anlatma; kodun demo olduğunu söyle.
