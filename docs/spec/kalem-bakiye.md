# Spec: Kalem Bazlı Bakiye (vay be #4)

## Kullanıcı değeri
Aidat/yakıt/demirbaş borcunu ayrı ayrı veya birleşik görmek (Excel'de ~15 dk/daire sorgusu) tek ekranda, tek anahtarla ~10 sn olur.

## Demo akışı
1. Daireler > bir daire seç: bakiye kartı.
2. Üstte anahtar "Birleşik / Kalem bazlı": kalem satırları (aidat, yakıt, demirbaş) borç, ödenen, kalan.
3. Ayarlar > "Mahsup sırası" sürükle-bırak (ör. önce yakıt, sonra aidat); örnek 1.000 TL ödeme için "nasıl dağılır" önizlemesi canlı değişir.

## Kapsam
- İÇİ: 3 kalem, ayrı/birleşik görünüm, site genelinde ve daire bazında, mahsup sırası ayarı, ödeme dağılım önizlemesi, gecikme gösterimi (hesap motorundan).
- DIŞI: yeni kalem tanımlama arayüzü, yakıtın sayaçtan hesaplanması, faiz kuralı düzenleme, geçmiş dönem yeniden hesap.

## Veri ihtiyacı (siteId her tabloda)
Kalem(siteId, kod, ad), Tahakkuk(siteId, daireId, kalemId, donem, tutar, vade), Odeme(siteId, daireId, tutar, tarih), OdemeDagilimi(siteId, odemeId, tahakkukId, tutar), SiteAyar(siteId, mahsupSirasi[], gorunumTercihi).

## AI kısmı
Yok (kural ve hesap motoru). İsteğe bağlı AI: "bu daire neden bu kadar borçlu" tek cümle açıklaması (demoda hazır metin). Para değişikliği AI'dan gelmez.

## Hukuki risk
⚠️ Mahsup sırası: kanun/yönetim planı ve borçlar hukuku varsayılan kuralı (TBK 100: masraf-faiz-ana para sırası ve borçlu beyanı) ile kullanıcı sırası ilişkisi. ⚠️ Gecikme tazminatı/faiz hesabı. Her ikisi docs/hukuk/kurallar.md'ye bağlı; hukuk ajanı varsayılan sırayı belirler, Burak onaylar.

## Kabul kriterleri
1. Birleşik toplam = kalemlerin toplamı (Decimal, kuruş).
2. Mahsup sırası değişince aynı ödeme farklı dağılır; test seed'iyle doğrulanır.
3. Dağılım toplamı ödeme tutarına eşit; artan para "avans" olarak görünür.
4. Görünüm tercihi sayfa yenilense korunur.
5. Hesap saf fonksiyon (packages/hesap) ve birim testli.

## Rakipten fark
Apsiyon: kalem/hesap bazlı takip var ama ayrıntısı bilinmiyor. Yönetimcell: bilinmiyor; Kalevar bunu özel istek olarak belirtti. Fark: ayrı/birleşik anahtar + mahsup sırası canlı önizleme.
