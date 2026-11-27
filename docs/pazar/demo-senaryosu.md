# Demo Senaryosu — 15 dakika (Kalevar Demo Sitesi)

Sahte veri: "Kalevar Demo Sitesi", 3 blok (A, B, C), 48 daire (blok başı 16). Tüm isimler uydurma; gerçek kişi, TCKN, IBAN yok. Ödeme ve SMS gerçek değil (DEMO). Hukuki çıktılar "TASLAK — AVUKAT ONAYI BEKLİYOR". Fiyat konuşulmaz.

Süre planı: açılış 1 dk · hikâye 1,5 dk · 6 an (toplam 10,5 dk) · kapanış 2 dk. Sıra en etkileyiciyle açar, en etkileyiciyle biter.

## 1. Açılış cümlesi (1 dk)
"Her ayın 28'inde yöneticinin masasında dört dosya açılır: faturalar, banka ekstresi, borç tablosu, bakım defteri. Bugün bunu bir saate indiren bir sistem göstereceğim. Hiçbir şeyi sizin yerinize sessizce yapmıyor; önerir, siz onaylarsınız."

## 2. Yöneticinin ay sonu acısı (1,5 dk, hikâye)
Ekranda: sadece dashboard (borç özeti, eksik listesi kartı kapalı).
"Ayşe Hanım (kurgusal) üç sitenin yöneticisi. Ayın sonu geldi. Elektrik, su, doğalgaz faturalarını tek tek giriyor. Banka ekstresindeki 200 satırı tek tek dairelere işliyor. Bilançoyu Excel'de kuruyor. Asansör bakımı bu ay yapıldı mı, hatırlamıyor. Genel kurul için isimleri elle yazıyor. Bu iş ortalama bir iş günü sürüyor."
Soru: "Sizde de böyle mi?" (cevabı not al; görüşme sorularına girer.)

## Vay-be anları (sıra)

Sıra gerekçesi: 1 en etkileyici (açılış), 6 en somut çıktı (bitiş, .docx elle tutulur). Ortada işin mantıksal akışı: fatura, banka, bakiye, takvim.

### An 1 — AI Asistan (2 dk) [AÇILIŞ]
- Ekranda: Sağ alttaki Asistan düğmesi; "B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla." yazılır (veya çip). Tablo gelir: daire, malik, borç, en eski vade + "neden bu liste" satırı. "Hatırlatma yazısı hazırla" çipi: kişiye özel taslaklar; "Taslakları kaydet" (gönderim yok).
- Sunucu: "Excel'de filtre, sonra tek tek metin yazmak yarım saat. Burada bir cümle. Dikkat: neden bu listeyi getirdiğini söylüyor, ve hiçbir şey göndermiyor, taslak."
- Vay be cümlesi: "Yarım saatlik iş, bir cümlede bitti ve neden öyle yaptığını da gördünüz."
- İtiraz: "AI yanlış listelerse?" Cevap: "Sorgu koşulunu ekranda yazıyor ve her satırın nedeni görünüyor. Para ve hukukta karar her zaman sizde."

### An 2 — Fotoğraftan fatura (2 dk)
- Ekranda: Giderler > Fatura ekle > "örnek fatura" düğmesi. Solda görsel, sağda okunan alanlar (tedarikçi, tür, dönem, tutar, son ödeme); düşük güvenli alan sarı, yönetici düzeltir. "Dağıtım önizlemesi", sonra "Onayla ve kaydet".
- Sunucu: "Fatura başına yaklaşık beş dakika giriş, burada otuz saniye kontrol. Sarı alan, sistemin emin olmadığı yer; gözünüz oraya gitsin."
- Vay be: "Faturayı yazmadım, sadece baktım ve onayladım."
- İtiraz: "Başkalarının da fatura okuma özelliği var." Cevap: "Okumak yetmez; dağıtımı, hangi daire ve kalem, hangi anahtarla, onaydan önce görüyorsunuz."  (Rakip iddiası doğrulanmadı, tartışmaya girme.)

### An 3 — Banka ekstresi eşleştirme (2 dk)
- Ekranda: Tahsilat > Ekstre yükle > örnek Excel. Satırlar: tarih, açıklama, tutar, önerilen daire, güven skoru (renk), "neden" ("açıklamada 'B-12' ve ad benzerliği; tutar aidatla aynı"). Yüksek güvenliler önceden işaretli > "Seçilenleri onayla"; belirsizler elle seçilir.
- Sunucu: "Sizin 200 satır bir iki saat. Burada yüksek güvenli olanlar hazır işaretli; ben sadece belirsizlere bakıyorum."
- Vay be: "Her satırın neden o daireye gittiğini söylüyor."
- İtiraz: "Yanlış daireye işlenirse?" Cevap: "Toplu onay sizin elinizde, kayıt silinmez düzeltilir, denetim izi tutulur."

### An 4 — Kalem bazlı bakiye (1,5 dk)
- Ekranda: Daireler > bir daire > bakiye kartı. "Birleşik / Kalem bazlı" anahtarı: aidat, yakıt, demirbaş. Ayarlar > Mahsup sırası: yakıtı öne sürükle; 1.000 TL örnek ödemenin dağılımı canlı değişir.
- Sunucu: "Yakıt borcu ayrı görünsün istiyorsanız tek anahtar. Ödeme önce hangi kaleme gitsin, sürükleyin, sonucu anında görün."
- Vay be: "Excel'de on beş dakika süren sorgu, tek anahtar."
- İtiraz: "Mahsup sırası hukuken serbest mi?" Cevap: "Varsayılan sıra hukuk ekibinin onayına tabidir; seçenek yönetime ait ve her değişiklik kayıt altına alınır." (Hukuk onayı bekliyor; kesin hüküm kurma.)

### An 5 — Yükümlülük takvimi + eksik listesi (1,5 dk)
- Ekranda: Takvim, ay görünümü, renkler: yapıldı/bekliyor/gecikti. "Bu ay eksik listesi": "Asansör bakımı, Kasım yok", "Jeneratör", "Hidrofor 6 aylık, 2 hafta gecikti". "Yapıldı" (tarih + belge bağla) veya "Ertele"; "Raporu indir".
- Sunucu: "Ay sonu 'neyi unuttum' kontrolü bir saat. Burada tek kart."
- Vay be: "Unuttuğum şeyi sistem hatırlatıyor, rapor da hazır."
- İtiraz: "Bizim bakımlar farklı periyotlarda." Cevap: "Periyot her madde için ayarlanır; kendi takviminizi kurarsınız."

### An 6 — Tek tıkla genel kurul (2 dk) [BİTİŞ]
- Ekranda: Genel Kurul > Yeni toplantı: tarih, yer, gündem. Sistem malik listesi + arsa paylarından hazirun cetveli ve çağrı metnini üretir (önizleme). Örnek katılım ve oy girişi, nisap/oy sonucu otomatik, "Belgeleri indir": .docx (çağrı, hazirun, tutanak, karar defteri). Belgenin başında "TASLAK — AVUKAT ONAYI BEKLİYOR" görünür.
- Sunucu: "İki üç saat isim yazmak, on dakikaya indi. Dosyayı açıyorum; isimler, arsa payları, karar defteri hazır."
- Vay be: "Genel kurul evrakı, tek tıkla elimde."
- İtiraz: "Hukuka uygun mu?" Cevap: "Şablonlar avukat gözüyle hazırlanıyor ve onaya tabi; şu an taslak olarak işaretli, bilerek."

(Zaman kalırsa 30 sn: Yönetimcell/Excel içe aktarma ekranı ve sakin portalı. Taşıma, Kalevar'ın 5. acısıdır.)

## Kapanış ve sonraki adım (2 dk)
- Özet (3 cümle): "Fatura, banka, bakiye, takvim, genel kurul: ay sonu bir saat. AI önerir, siz onaylarsınız. Verinizi tek tıkla taşıyoruz."
- Pilot teklifi: "Bir ya da iki sitenizi gerçek veriyle, ücretsiz veri taşıma ve ilk ay demo ile deneyelim. Ay sonunda sürenizi birlikte ölçelim."
- Fiyat sorulursa: "Pilot sonunda, sizin kazandığınız süreye göre konuşuruz; yazılı teklif ayrıca gelir." (Rakam söyleme; fiyat Burak onayında.)
- Sonraki adım: pilot site seçimi, örnek veri dosyası (Excel/Yönetimcell dışa aktarımı), 30 dk görüşme.

## Genel itirazlar
- "Biz Apsiyon/Yönetimcell kullanıyoruz." Cevap: "Taşıma tek tık ve ücretsiz; paralel deneyebilirsiniz, riskiniz yok."
- "Verim güvende mi?" Cevap: "Veri sorumlusu siz, biz veri işleyeniz; KVKK baştan tasarlandı, Türkiye'de barındırma hedefimiz. Şu anki demo sahte veriyle çalışıyor."
- "Başka firmalar da yapay zekâ diyor." Cevap: "Karşılaştırmayı sizin verinizle yapalım; her önerinin nedenini ve onay adımını görün."

## Demo öncesi kontrol (frontend/backend isteği)
- Demo hazır cevap modu (DEMO_MODE) açık; internet kesilse bile akış bozulmamalı.
- Sahte veri: B blokta en az 4 daire 3 aydan fazla borçlu; örnek fatura görseli; 200 satırlık ekstre (karışık güven skoru); bir dairede aidat+yakıt+demirbaş borcu; takvimde 3 eksik madde; 48 maliki arsa payıyla.
- Her ekranda "Demo / sahte veri" etiketi.
