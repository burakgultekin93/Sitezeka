# Spec: Banka Ekstresi Eşleştirme (vay be #3)

## Kullanıcı değeri
Ay sonu banka hareketlerini tek tek dairelere işleme (200 satır ≈ 1-2 saat) yerine yükle, öneriyi gözden geçir, toplu onayla (~5 dk).

## Demo akışı
1. Tahsilat > "Ekstre yükle" > Excel (örnek dosya düğmesi).
2. Satır listesi: tarih, açıklama, tutar → önerilen daire + güven skoru (renk) + "neden" (ör. "açıklamada 'B-12' ve ad benzerliği; tutar aidat ile aynı").
3. Yüksek güvenliler önceden işaretli → "Seçilenleri onayla"; belirsizler elle daire seçilir.

## Kapsam
- İÇİ: Excel/CSV okuma (tek banka şablonu), sütun eşleme, kural önce + AI sonra, güven skoru, toplu onay, eşleşmeyenler "askıda".
- DIŞI: banka API/açık bankacılık, PDF ekstre, otomatik mahsup kuralı yorumu, iade/ters kayıt.

## Veri ihtiyacı (siteId her tabloda)
BankaHareketi(siteId, tarih, aciklama, tutar, hamSatir, durum[yeni/oneri/onayli/askida], oneriDaireId, guven, neden, dosyaId), Tahsilat(siteId, daireId, tutar, tarih, hareketId), Daire/Kisi (ad, no, eski ödeme alışkanlığı), İçe aktarma dosyası kaydı (tekrar yükleme kontrolü için hash).

## AI kısmı
- Önce KURAL: tutar = beklenen aidat, açıklamada daire no/blok, daha önce eşleşmiş gönderen adı → deterministik, skor yüksek.
- Kalan satırlar Claude'a: açıklama metni + aday daire listesi (daireNo, kısaltılmış ad) → {daireId, guven 0-1, neden}. Mümkünse ad yerine maskeli veri.
- DEMO_MODE: örnek ekstre için hazır öneri JSON'u (ör. 2 belirsiz, 1 eşleşmeyen satır içerir).
- İnsan onayı: hiçbir satır onaysız tahsilata dönüşmez; eşik altı satırlar işaretsiz gelir.

## Hukuki risk
⚠️ Kısmi/fazla ödemenin hangi kaleme mahsup edileceği (bkz. kalem-bakiye, hukuk kuralları). ⚠️ KVKK: ekstre kişisel veri içerir (ad, IBAN) → LLM'e gönderilecek alan minimizasyonu. Hukuk ajanına git.

## Kabul kriterleri
1. Örnek ekstrede kural eşleşmeleri beklenen dairelere gider (seed ile test).
2. Her öneride güven skoru ve neden metni vardır.
3. Aynı dosya ikinci kez yüklenirse uyarı verir, çift tahsilat oluşmaz.
4. Toplu onay sonrası bakiyeler Decimal ile doğru azalır.
5. Eşleşmeyen satır kayıp olmaz, "askıda" listesinde kalır.

## Rakipten fark
Apsiyon/Yönetimcell: banka entegrasyonu/ekstre eşleme düzeyi bilinmiyor (Kalevar'a göre banka hareketleri elle giriliyor). Fark: güven skoru + gerekçe + toplu onay.
