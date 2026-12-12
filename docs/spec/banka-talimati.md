# SPEC — Banka Talimatı ve "Banka Hareketini Excel'den Al" (P1-6)

Durum: TASLAK, Burak onayı bekliyor. Efor: S. Gerçek banka entegrasyonu YOK.

## 1. Kullanıcı değeri
- Acı (yönetici/muhasebeci): ay sonunda 8-15 ödeme (asansör firması, temizlik, elektrik, maaşlar) için bankada tek tek EFT/havale girmek; hangi faturanın ödendiğini Excel'e elle yazmak.
- Bugün: ~25-40 dk (liste çıkarma + banka ekranına girme hazırlığı). SiteZeka: ~3 dk, liste seç, yazdır veya Excel indir. Kazanç ~20-35 dk/ay.
- Fark: Apsiyon/Yönetimcell'de ödeme listesi gider ekranından ayrı elle toplanır; biz ödenecek fatura/maaşı tek listede toplayıp bankaya girişe hazır döker. Ödeme yapıldığında gider kapanışı yevmiyeye bağlıdır.

## 2. Kapsam (demo, küçük)
- Var: talimat listesi oluşturma (tedarikçi veya personel), yazdır (A4), Excel (.xlsx, exceljs ONAY-11), "ödendi işaretle" (yevmiye), Kasa menüsünde "Banka hareketini Excel'den al" girişi.
- Yok: bankaya gerçek gönderim, internet bankacılığı dosya formatı (SWIFT/EFT toplu dosya), IBAN doğrulama servisi, ödeme onayı SMS'i.

## 3. Ekran akışı
1. Kasa menüsü: Kasa defteri · Tahsilat · **Banka talimatı** · **Banka hareketini Excel'den al** · (mevcut alt ekranlar). Excel girişi mevcut banka ekstresi içe aktarma ekranına gider (yeni ekran yok, yalnız menü bağı).
2. Banka talimatı > "Yeni talimat": tür seç = Tedarikçi ödemesi / Personel maaşı.
3. Tedarikçi: tedarikçi seç (çoklu) → o tedarikçinin ödenmemiş faturaları/giderleri (durum = ödenecek) listelenir, onay kutusu ile seçilir; tutar kısmi düzenlenebilir (kalan aşılamaz).
4. Personel: dönem (ör. Kasım) seç → maaş kayıtları (Tanımlar > personel, P1-5) listelenir; net maaş seçilir.
5. Kaynak banka hesabı (kasa hesabı 102) seç. Üstte toplam ve satır sayısı, "kasa bakiyesi yetersiz" uyarısı (engel değil).
6. Önizleme: tablo (sıra, alıcı, IBAN "________" veya maskeli, tutar, açıklama, belge no). Düğmeler: **Yazdır**, **Excel'e aktar**, **Talimatı kaydet (TASLAK)**.
7. Banka ödemesini yönetici bankada kendisi yapar. Sonra talimatta "Ödendi olarak işaretle" (satır veya toplu) → onay penceresi (tutar, hesap, yevmiye önizlemesi) → onaylayınca kayıt.

## 4. Veri ve hesap kuralları
- Yeni tablo `BankaTalimati(id, siteId, tur, kaynakKasaHesapId, durum[TASLAK|ODENDI|IPTAL], olusturan, tarih)` ve `BankaTalimatSatiri(talimatId, cariId, giderId|maasId, tutar Decimal, aciklama, ibanMaske)`. Her tabloda `siteId`.
- Tutar decimal.js; toplam = satır toplamı (kuruş). Satır tutarı > faturanın kalanı olamaz; sıfır/negatif reddedilir.
- Aynı gider iki açık talimatta tekrar seçilirse uyarı ("Talimat T-3'te zaten var").
- IBAN: demo/sahte veri; ekranda maskeli (TR** **** **** **** **** **26 gibi). Yazdırma/Excel'de IBAN sütunu **"________"** (yönetici elle yazar/bankada girer). Gerçek IBAN demo veride yok.
- Excel sütunları: Sıra, Alıcı, IBAN (________), Tutar, Para birimi, Açıklama, Belge no. Alt satır: toplam. Başlık: site adı, tarih, "Bu belge banka talimatı DEĞİLDİR; ödeme taslak listesidir".
- Excel formül enjeksiyonu: "=", "+", "-", "@" ile başlayan metinler kaçışlanır.

## 5. Yevmiye etkisi
- Talimat kaydı/yazdırma: yevmiye YOK.
- "Ödendi" onayında: Borç 320 Satıcılar (cariId) / Alacak 102 Bankalar. Personel: Borç 335 Personele borçlar / Alacak 102. Mevcut gider ödeme fişi mekanizması kullanılır (yeni mantık yok); fiş "TALIMAT-<no>" referanslı.
- Sessiz para işlemi yok: ödendi işareti yalnız onay penceresinden; ekstre eşleştirmesi sonradan gelirse çift kayıt önlemek için fiş, banka hareketiyle eşleştirildiğinde "zaten ödendi" olarak tanınır (AÇIK SORU 2).

## 6. Kabul kriterleri
1. Kasa menüsünde "Banka talimatı" ve "Banka hareketini Excel'den al" görünür; ikincisi mevcut ekstre aktarma ekranını açar (mobil menüde de).
2. 3 faturalı tedarikçi seçilince 3 satır gelir; toplam = Σ tutar (örn. 1.250,50 + 980,00 + 2.000,25 = 4.230,75).
3. Kısmi tutar kalan fatura tutarını aşarsa kaydedilemez.
4. Yazdırma ve Excel çıktısında IBAN sütunu "________"; hiçbir yerde tam IBAN yok (test: regex TR\d{24} çıktıda bulunmaz).
5. Ödendi onayı sonrası 320 borç / 102 alacak fişi oluşur, mizan Σborç = Σalacak, gider kalanı düşer.
6. Onay penceresi olmadan yevmiye oluşmaz; iptal edilen talimatta yevmiye yok.
7. Aynı gider ikinci talimata eklenirse uyarı görünür.
8. Excel'de "=CMD()" gibi alıcı adı kaçışlanır.
9. Vitest: toplam, kısmi sınır, tekrar kontrolü; Playwright: akış masaüstü+mobil.

## 7. Hukuki / KVKK işaretleri
- IBAN ve personel maaşı kişisel veridir: ekranda maske, çıktıda boş alan, erişim kaydı (P1-8 ile uyumlu). Excel indirmesi log'lanır (kim, ne zaman).
- Personel maaş listesi yalnız yönetici/muhasebe rolüne açık; sakin ve denetçi görmez (AÇIK SORU 3).
- Belge ödeme emri değil; "TASLAK" ibaresi hukuki yükümlülük doğurmaz. Risk: düşük.

## 8. Açık sorular (Müdür → Burak)
1. Excel sütun düzeni yöneticinin gerçek banka toplu ödeme şablonuna uydurulsun mu (Kalevar'dan örnek istenir) yoksa genel mi kalsın? Burak'ın işi: bir örnek şablon temini.
2. Ödendi işareti ile ekstre eşleştirmesi birlikte nasıl çalışsın: ekstre geldiğinde "ödendi" fişi otomatik eşleşsin (öneri) mi?
3. Personel maaş talimatı demoda gösterilsin mi (KVKK hassasiyeti, sahte veriyle sorun yok)?
4. Menü adı: "Banka talimatı" mı "Ödeme listesi" mi (EFT dilinden kaçınıp yanlış beklenti yaratmamak için)?
