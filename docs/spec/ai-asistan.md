# Spec: AI Asistan (vay be #1)

## Kullanıcı değeri
Yönetici "kimler 3 aydan fazla borçlu, hatırlatma yaz" işini (Excel filtre + metin yazma, ~30-45 dk) tek cümleyle ~1 dakikaya indirir.

## Demo akışı
1. Sağ alttaki Asistan düğmesine tık, yazı kutusuna örnek cümleyi yaz (veya hazır öneri çipine tıkla).
2. Asistan "Sorguladım: B blok, borç vadesi > 3 ay" der; tablo (daire, malik, borç, en eski vade) + "neden bu liste" satırı gelir.
3. "Hatırlatma yazısı hazırla" çipi: kişiye özel taslak metinler önizlenir; "Taslakları kaydet" (gönderim YOK, demo).

## Kapsam
- İÇİ: borç sorgusu (blok/kalem/vade filtresi), hatırlatma taslağı, tek tablo + özet cümlesi, sorgu şeffaflığı ("kullanılan filtre" gösterimi).
- DIŞI: gerçek SMS/e-posta gönderimi, serbest sohbet, yazma/silme işlemi yapan araçlar, sesli giriş, ihtar/icra metni.

## Veri ihtiyacı (hepsinde siteId)
Daire(blok, no, siteId), Kisi/Malik(ad, daireId), Borc/Tahakkuk(daireId, kalem, tutan, vade, odenen), AsistanOturum(siteId, soru, kullanilanArac, sonuc, olusturma), TaslakMesaj(siteId, daireId, metin, durum=taslak).

## AI kısmı
- Claude'a gider: kullanıcı sorusu + araç tanımları (borc_sorgula{blok,min_ay,kalem}, taslak_yaz{daireIdler,ton}). Ham kişisel veri değil, sahte demo verisi; pilotta yalnızca ad-soyad yerine daireId + gerekli minimum alan gönderilir (AÇIK SORU: KVKK).
- Döner: araç çağrısı (yapılandırılmış JSON) → sorguyu KOD çalıştırır (hesap motoru, Decimal); Claude sayı üretmez, yalnızca özetler ve taslak yazar.
- DEMO_MODE: önceden tanımlı 3-4 soru için hazır JSON (araç çağrısı + sonuç + taslak); eşleşmezse "Bu demoda şu örnekleri deneyin" çipleri. Anahtar yoksa asla hata ekranı yok.
- İnsan onayı: taslaklar yalnızca "taslak" durumunda kaydedilir; gönderim ayrı onay adımı (demoda kapalı).

## Hukuki risk
⚠️ Hatırlatma metninin dili (tehdit/baskı içermemeli, KVKK: borç bilgisi başkasına gösterilmemeli), ⚠️ "gecikme tazminatı" metne yazılacaksa oran/hesap hukuk kurallarına (docs/hukuk/kurallar.md) bağlı, ⚠️ KVKK: borç bilgisinin LLM'e gönderilmesi (veri işleyen/yurt dışı aktarım). Hukuk ajanına: metin şablon tonu + KVKK notu.

## Kabul kriterleri
1. Örnek cümle, hazır veride beklenen daire listesini (seed ile bilinen) eksiksiz döndürür.
2. Tablodaki toplam, hesap motoru çıktısıyla kuruşu kuruşuna aynı.
3. DEMO_MODE'da ağ çağrısı olmadan 2 sn içinde sonuç.
4. Her yanıtta "kullanılan filtre/neden" satırı görünür.
5. Hiçbir asistan eylemi gönderim/silme yapmaz; taslaklar "taslak" etiketli.
6. Her taslak başında "TASLAK" ibaresi bulunur.

## Rakipten fark
Apsiyon: "sınırlı/asistan" (VIZYON'a göre; ayrıntı bilinmiyor). Yönetimcell: AI yok. Fark: araç çağrılı, hesap motoruna dayalı, şeffaf filtre, taslak odaklı.
