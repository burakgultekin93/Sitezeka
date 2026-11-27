# Spec: Fotoğraftan Fatura (vay be #2)

## Kullanıcı değeri
Elektrik/su/doğalgaz faturasını elle girme (~5 dk/fatura) yerine fotoğraf yükle, kontrol et, onayla (~30 sn).

## Demo akışı
1. Giderler > "Fatura ekle" > fotoğrafı sürükle (veya "örnek fatura" düğmesi).
2. Okunan alanlar sağda, görsel solda: tedarikçi, fatura türü, dönem, tutan, son ödeme tarihi; düşük güvenli alan sarı. Yönetici düzeltir.
3. "Dağıtım önizlemesi" (hangi dairelere/kalemlere, hangi anahtarla) → "Onayla ve kaydet".

## Kapsam
- İÇİ: tek görsel/PDF, 5 alan, kalem seçimi (elektrik/su/doğalgaz/diğer), dağıtım önizlemesi (eşit / arsa payı; demo için 2 anahtar), onay, kayıt.
- DIŞI: toplu fatura OCR, sayaç bazlı dağıtım, e-fatura/XML entegrasyonu, otomatik ödeme, tedarikçi öğrenme.

## Veri ihtiyacı (siteId her tabloda)
Gider(siteId, kalem, tedarikci, donem, tutar, sonOdeme, belgeId, durum[taslak/onayli], ocrGuven), Belge(siteId, dosya, tur), DagitimKalemi(siteId, giderId, daireId, tutar), Dagitim anahtarı (arsaPayi/eşit).
Denetim izi: kayıt silinmez, düzeltme kaydı.

## AI kısmı
- Claude'a gider: fatura görseli + şema istemi ("şu JSON alanlarını çıkar, emin değilsen null ve guven düşük ver").
- Döner: {tedarikci, tur, donem, tutar, sonOdeme, alan_bazli_guven, notlar}. Tutar string, Decimal'e çevrilir; toplam/KDV tutarlılık kontrolünü KOD yapar.
- DEMO_MODE: örnek fatura dosyaları için sabit JSON (demo-dosyalar/); bilinmeyen dosya → örnek faturaya yönlendirme mesajı.
- İnsan onayı: kayıt "taslak" doğar; yalnızca yönetici onayında deftere işlenir. Dağıtım hesabı kod/hesap motoru.

## Hukuki risk
⚠️ Dağıtım anahtarı ve yuvarlama artığının kime yazılacağı (KMK/yönetim planı) → hukuk kuralları. Düşük: belge saklama süresi (VUK) → hukuk ajanına not.

## Kabul kriterleri
1. Örnek faturada 5 alan doğru dolar; tutar Decimal, kuruş hassasiyetli.
2. Düşük güvenli alan görsel olarak işaretlenir ve onay öncesi düzenlenebilir.
3. Dağıtım toplamı fatura tutarına tam eşit (artık kuruş kuralı uygulanır, hesap ajanı kuralına göre).
4. Onaylanmadan hiçbir bakiye değişmez.
5. DEMO_MODE'da ağsız çalışır.

## Rakipten fark
Apsiyon/Yönetimcell fatura OCR'ı: bilinmiyor (kullanıcı geri bildirimine göre yöneticiler elle giriyor). Fark: görsel + alan güveni + dağıtım önizlemesi tek akışta.
