# Spec: Yükümlülük Takvimi + Aylık Eksik Listesi (vay be #5)

## Kullanıcı değeri
Bakım, fatura, maaş takibini defter/Excel'de yapıp ay sonu "neyi unuttum?" kontrolü (~1 saat) yerine tek ekranda ~1 dakikada görmek.

## Demo akışı
1. Takvim sayfası: ay görünümü; renk = yapıldı / bekliyor / gecikti.
2. "Bu ay eksik listesi" kartı: yapılmayan maddeler (ör. "Asansör bakımı — Kasım yok", "Jeneratör", "Hidrofor 6 aylık — 2 hafta gecikti").
3. Maddede "Yapıldı" (tarih + belge/fatura bağla) veya "Ertele"; "Raporu indir" ile aylık eksik raporu.

## Kapsam
- İÇİ: tekrar eden yükümlülük şablonları (aylık, 6 aylık, mevsimsel kazan bakımı yaz/kış, maaş, elektrik/su/doğalgaz fatura), tamamlama kaydı, eksik listesi, hazır şablon paketi, rapor çıktısı.
- DIŞI: gerçek bildirim/SMS, firmaya iş emri, bakım sözleşmesi takibi, sakine duyuru, otomatik fatura-eşleme.

## Veri ihtiyacı (siteId her tabloda)
Yukumluluk(siteId, ad, tur[bakim/fatura/maas], periyot[aylik/6ay/yaz-kis], baslangic, sorumlu, aktif), YukumlulukOlayi(siteId, yukumlulukId, donem, durum, tamamlanmaTarihi, belgeId/giderId, not).
Dönem olayları kural ile üretilir.

## AI kısmı
Yok (kural ile çözülür). Opsiyonel: eksik listesinden "yönetim kuruluna özet yazısı" (taslak) — demoda hazır metin. İnsan onayı: "yapıldı" işaretini insan koyar; fatura girilince önerilen otomatik tamamlama onay ister.

## Hukuki risk
Düşük. ⚠️ Not: asansör periyodik kontrolü gibi yasal zorunlu bakım periyotları (mevzuat) şablonlarda doğru olmalı → hukuk ajanı doğrulasın. Personel maaşı için iş hukuku/SGK ayrıntısı kapsam dışı.

## Kabul kriterleri
1. Şablon paketinden yüklenen 8 yükümlülük (VIZYON'daki liste) takvimde doğru aylarda görünür.
2. 6 aylık ve mevsimsel periyotlar doğru üretilir (test).
3. Yapılmayan olay ay sonunda "eksik" listesine düşer; yapıldı işaretleyince çıkar.
4. Gecikme günü doğru hesaplanır.
5. Rapor çıktısı listedekilerle aynı.

## Rakipten fark
Apsiyon: bakım/arıza modülü var görünüyor, eksik listesi raporu bilinmiyor. Yönetimcell: bilinmiyor. Fark: tek ekran "eksik listesi" ve hazır şablon paketi.
