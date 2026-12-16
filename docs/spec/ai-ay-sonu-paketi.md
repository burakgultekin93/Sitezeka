# SPEC — AI Ay Sonu Paketi (AI-1)

Durum: TASLAK, Burak onayı bekliyor. Efor: M. Demoda "vay be" anı: "Kasım'ı kapat".

## 1. Kullanıcı değeri
- Acı (yönetici, muhasebeci): ay sonunda 5 ayrı ekrandan rapor toplamak, eksikleri aramak, kurula açıklama yazmak.
- Bugün: ~3-4 saat (kontrol, mizan, gelir-gider, borçlu listesi Excel'e, açıklama metni). SiteZeka: ~15-20 dk (kontrol listesini kapat, paketi indir, metni oku). Kazanç ~3 saat/ay; vizyondaki "ay sonu 1 saat" sözünün ekranı.
- Fark: Apsiyon/Yönetimcell ayrı ayrı raporlar sunar, kapanışta "eksik ne" demez ve açıklama yazmaz. Biz önce eksikleri bulur, sonra tek paket üretiriz; sayıları motor verir, AI yalnız sade dille anlatır.

## 2. Kapsam (demo)
- Var: "Dönemi kapat" sihirbazı (kontrol listesi, paket önizleme), paket içeriği: (1) kapanış kontrol listesi, (2) mizan (R5), (3) gelir-gider özeti (R4), (4) borçlu listesi (R9), (5) yönetim kuruluna tek sayfa açıklama. Çıktı PDF (yazdır) veya Word (.docx, ONAY-08 paketi).
- Yok: bakım/yapılmamış iş kontrolü (yol haritasındaki ek), sakin bildirimleri, e-posta ile gönderim (dışarı giden onay gerektirir), dönem kilidi (AÇIK SORU 3), gerçek Claude çağrısı zorunluluğu.

## 3. Ekran akışı
1. Panel veya Raporlar > "Ay sonu paketi" > dönem seç (varsayılan: önceki ay).
2. Adım 1, Kontrol listesi (kural motoru, AI yok). Üç satır, her biri sayı + "çöz" bağlantısı:
   a. Eşleşmeyen banka hareketi (Banka ekranı filtreli),
   b. Girilmemiş fatura: dönemde beklenen ama kaydı olmayan düzenli giderler (geçen 3 ayda her ay görülen tedarikçi/grup bu ay yoksa),
   c. Borçlandırılmamış dönem: aidat borçlandırması yapılmamış daire/ay.
   Durum: yeşil tamam, sarı uyarı. Uyarı varsa "Yine de paketi hazırla" seçilebilir (engel değil); pakette uyarılar açıkça yazılır.
3. Adım 2, Paket önizleme: sekmeler Mizan / Gelir-gider / Borçlu / Açıklama. Mizan altında "Σ Borç = Σ Alacak ✓".
4. Adım 3, Açıklama metni: "Taslak yaz" ile AI metni gelir; her paragrafın yanında "dayanak" (hangi rakam hangi rapordan). Yönetici düzenler.
5. Adım 4, Onay penceresi: "Bu paket taslaktır, yönetim kurulu sunumu yönetici sorumluluğundadır", onay kutusu → PDF indir / Word indir. İndirme kayıt altına alınır.
6. Paket hiçbir para kaydı oluşturmaz; kontrol listesindeki "çöz" bağlantıları mevcut ekranlara gider, orada her işlem kendi onay penceresiyle yapılır.

## 4. Veri ve hesap kuralları
- Tüm sayılar `packages/muhasebe` rapor fonksiyonlarından (R4, R5, R9); paket katmanı toplama/yuvarlama yapmaz, decimal.js dizgesi aktarır.
- Dönem: takvim ayı. Gelir-gider karşılaştırma: önceki ay ve geçen yıl aynı ay. Nakit görünümü işareti R4 ile aynı.
- Kontrol (a): ekstre satırı durum = beklemede/eşleşmedi, tarih dönem içinde. (b): kural: son 3 ayın her birinde bulunan (tedarikçi, gider grubu) çiftinden bu ayda kaydı olmayanlar, tutarı geçen ay tutarı olarak tahmin gösterilir. (c): dönem için BorclandirmaDonemi yok olan aktif daireler.
- Borçlu listesi: güncel hesap tarihi = dönem sonu; tazminat KR-01..04 motorundan.
- Paket kaydı: `AySonuPaketi(id, siteId, donem, kontrolSonucuJson, uretenKullanici, tarih, aiMetinVarMi, demoModu)`; metin sürümü saklanır (yönetici düzenlemesi dahil).
- Veri kaynağı değişirse (dönem sonrası yeni kayıt) paket "güncel değil" rozeti alır (hash karşılaştırma).

## 5. AI kullanımı
- Yalnız metin yazar: sade dille 1 sayfa (en çok ~250 kelime): dönemin genel durumu, gelir/gider değişimi, öne çıkan 2-3 kalem, borçlu durumu, dikkat edilecekler. Para önerisi, hukuki hüküm, borçlu suçlaması yok.
- Girdi (ONAY-05 A: maskeli): yapılandırılmış JSON: dönem, toplamlar, önceki dönem farkları, ilk 3 gider grubu, borçlu sayısı ve toplam, yaşlandırma dilimleri, kontrol listesi sayıları. Daire kodu bile gönderilmez (isim, TCKN, telefon, IBAN asla); "borçlu A-3" yerine "3 daire".
- Çıktı: JSON `{paragraflar:[{metin, dayanak:["R4.toplamGider",...]}], uyarilar}`. Rakam yer tutucusu: model `{{R4.toplamGider}}` yazar, rakamı sistem doldurur → model rakam uyduramaz.
- Doğrulama: metinde yer tutucu dışı sayı varsa (regex) paragraf reddedilir, yeniden denenir, başarısızsa hazır şablon metne düşer.
- Prompt fikri: "Sen site yönetim kuruluna konuşan sakin bir muhasebecisin. Yalnız verilen JSON'u kullan, sayıları yer tutucuyla yaz, hukuki karar verme, bilmediğini yazma."
- DEMO_MODE / anahtar yoksa: hazır örnek metin (yer tutuculu, aynı doğrulama hattından geçer). Ekranda "Demo metni" rozeti.
- Ekranda her paragrafın "neden/dayanak" bağlantısı; AI üretimi etiketi "Yapay zekâ taslağı, yönetici onayına tabi".

## 6. Yevmiye etkisi
Yok. Paket salt okur; fiş atmaz. Dönem kapanış yevmiyesi (590 devri) bu spec'te üretilmez (AÇIK SORU 3).

## 7. Kabul kriterleri
1. Kasım demo verisinde 3 kontrol satırı doğru sayıyı gösterir (ör. 2 eşleşmeyen hareket, 1 eksik fatura, 0 borçlandırılmamış) ve "çöz" ilgili ekrana filtreli gider.
2. Uyarı varken paket hazırlanabilir; PDF/Word başında uyarılar listelenir.
3. Paketteki mizan ve gelir-gider toplamları R5/R4 ekranıyla kuruşu kuruşuna aynı (test: aynı fonksiyon çıktısı).
4. AI metnindeki her sayı bir yer tutucudan gelir; yer tutucu dışı sayı içeren çıktı reddedilir (birim test: sahte model çıktısı "12.345 TL" → reddedilir).
5. Model girdisinde isim/daire kodu/TCKN/IBAN/telefon yok (test: girdi JSON'unda desen taraması).
6. DEMO_MODE=1 ve anahtarsız ortamda paket eksiksiz üretilir, "Demo metni" rozeti görünür.
7. Onay penceresi onaylanmadan indirme yok; indirme kaydı oluşur.
8. Paket üretimi hiçbir Odeme/Fis/Yevmiye kaydı oluşturmaz (test: öncesi/sonrası sayım eşit).
9. docx dosyası Word'de açılır, 5 bölüm başlığı mevcut; her sayfada "TASLAK" altbilgi.
10. Dönem sonrası yeni kayıt girilince "paket güncel değil" rozeti.

## 8. Hukuki / KVKK işaretleri
- ONAY-05 A uygulanır: AI'ya anonim toplamlar gider; aydınlatma metninde "AI özet" amacı yer almalı (P1-8, AI ayrı açık rıza). Pilot öncesi hukuk onayı.
- Borçlu listesi isimli ve kişisel veridir: paket yalnız yönetici/muhasebe indirir; yönetim kuruluna giderken kişisel veri içeren sayfanın dağıtımı yöneticinin sorumluluğu, uyarı metni eklenir. Açıklama sayfası borçluları adla anmaz.
- AI metni hukuki mütalaa değildir; "ibra/yeterlilik" ifadesi üretilmez. Risk: orta, hukuk ajanına gider (metin şablonu ve uyarı ibaresi).

## 9. Açık sorular (Müdür → Burak)
1. Kontrol (b) "girilmemiş fatura" tahmin kuralı (son 3 ay düzenli) yeterli mi, yoksa tedarikçiye "aylık beklenen" bayrağı mı konsun?
2. Yönetim kurulu sayfasında borçlu listesi isimli mi, yalnız daire kodlu mu gitsin (öneri: kodlu, isim ayrı ek)?
3. Paket üretildikten sonra dönem kilitlensin mi (düzenleme engeli) ve 590 kapanış fişi atılsın mı? Öneri: demoda kilit yok.
4. Çıktı formatı: demoda PDF yazdır yeterli, Word ikinci aşama mı?
5. Bakım ve sakin bildirimi adımları (yol haritası AI-1 tam tanımı) bu paketin ikinci sürümüne mi ertelensin?
