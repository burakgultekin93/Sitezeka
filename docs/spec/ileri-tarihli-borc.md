# SPEC — İleri Tarihli Borç Listesi ve "Yaklaşan Ödemeler"

Durum: TASLAK, Burak onayı bekliyor. Efor: S-M.

## 1. Kullanıcı değeri
- Acı: yönetici "Önümüzdeki 6 ayda daire daire ne tahsil edeceğim?" sorusuna Excel'de yanıt arar; sakin taksitli demirbaş/ek bütçe planını bilmez, "borcum yok görünüyor" der, sonra itiraz eder.
- Bugün: ~30 dk/ay (liste + plan çıkarma) ve sakin telefonları. SiteZeka: ~1 dk filtre, plan yazdır/Excel. Sakin kendi planını portalda görür, telefon azalır.
- Fark: Yönetimcell/Apsiyon borçlu listesi yalnız vadesi geçmiş/güncel borcu gösterir; biz gelecek tahakkukları ayrı, açıkça "henüz vadesi gelmedi, tazminat işlemez" etiketiyle gösteririz.

## 2. Kapsam (demo)
- Var: yönetici ekranı "İleri tarihli borç" (Raporlar > Borç ve Alacak altında, R9 kardeşi), daire x ay matrisi, toplam, ödeme planı (daire bazlı yazdır/Excel), sakin portalında "Yaklaşan ödemeler" kartı.
- Yok: ödeme alma (gerçek tahsilat zaten demoda yok), otomatik SMS hatırlatma (mevcut K-0 ayarı `k0Aktif` varsayılan kapalı, ayrı onaylı iletişim), faiz/indirim simülasyonu.

## 3. Ekran akışı
1. Yönetici: Raporlar > "İleri tarihli borç". Filtre: bitiş tarihi (varsayılan +6 ay), blok, kalem (Aidat/Yakıt/Demirbaş/Ek bütçe), malik/kiracı.
2. Üst kartlar: Toplam gelecek tahakkuk, vadesi en yakın 30 gün, etkilenen daire sayısı.
3. Matris: satır = daire/cari, sütun = ay (vade ayına göre), hücre = tutar; sütun ve satır toplamı. Hücreye tıkla → kalem ve kaynak (ör. "Asansör yenileme 6 taksit, 3/6").
4. Satıra tıkla → "Ödeme planı": vade tarihi, kalem, taksit no, tutar, toplam; Yazdır / Excel.
5. Sakin portalı (kendi dairesi): ana sayfada "Yaklaşan ödemeler" (en çok 5 satır, "tümünü gör"), her satırda vade, kalem, tutar ve etiket "Vadesi gelmedi". Toplam borç kartına DAHİL EDİLMEZ; ayrı toplam "Yaklaşan toplam".
6. Vade günü gelince kalem otomatik olarak normal borca geçer (kural, AI yok).

## 4. Veri ve hesap kuralları
- Tanım: ileri tarihli = vadesi > "bugün" (hesap tarihi) ve kalan anapara > 0. Vade = bugün ise güncel borç sayılır (KR-04: vade günü gecikme sayılmaz, ertesi gün başlar).
- Kaynak: mevcut tahakkuk/taksit kalemleri (borçlandırma, taksitli demirbaş planı). "Planlı aidat" = aidat planı gelecek aylar için oluşmuşsa; oluşmamış aylar bütçe tahminiyle ayrı "Tahmin" etiketiyle (AÇIK SORU 1).
- Gecikme tazminatı vadeden önce işlemez: ileri tarihli kalemde tazminat daima 0,00 (KR-04, KR-12: ödeme vadeden önceyse gün 0, tazminat 0). Ekranda tazminat sütunu yok; not: "Vadesi gelince gecikme, vade ertesi günden başlar".
- Peşin/erken ödeme: tutar değişmez, indirim yok (KR-12 erken girdi). Erken ödeme alındığında kalem normal mahsup akışıyla kapanır; kalan taksitler planda kalır.
- Toplamlar decimal.js, kuruş; kuruş artığı taksit bölmede KR-10 (largest remainder, daire sırası) zaten tahakkukta uygulanmıştır; bu ekran yalnız okur.
- Devir bakiyesi ileri tarihliyse bile tazminatsız (KR-14).
- Kiracı/malik: sorumlu cari KR-16/17/18'e göre gösterilir, portalda ilgili sakin yalnız kendi cari kalemini görür.
- Saf fonksiyon: `ileriTarihliBorc(kalemler, bugun, filtre)` packages/hesap veya muhasebe; DB'siz, testli.

## 5. Yevmiye etkisi
Yok. Rapor/okuma ekranıdır. Tahakkuk fişi (120 Borç / 600-603 Alacak) vade yerine tahakkuk tarihinde atılmışsa zaten kayıtlıdır; vadesi gelmemiş alacak mizan/bilançoda 120'de görünür. AÇIK SORU 2: ileri tarihli kalemler 120'de kısa/uzun vade ayrımı gerektirmez (site yönetimi sade hesap planı) ancak bilanço notu eklensin mi?

## 6. Kabul kriterleri
1. Bugün 2026-12-04, taksit vadesi 2026-12-05 olan kalem listede; vadesi 2026-12-04 olan listede YOK (güncel borçta).
2. İleri tarihli kalemin tazminatı 0,00; vade ertesi gün R9'da tazminat hesaplanır (HS testi: vade 12-05, hesap 12-06 → gün 1, tamAy 0 → tazminat 0,00; 1 tam ay sonra %5).
3. 6 taksitli 3.000,00 ₺ demirbaş (500,00 x 6) için daire toplamı 3.000,00; ilk taksit ödenmişse planda 5 satır, 2.500,00.
4. Matris satır/sütun toplamları genel toplama eşit (test).
5. Sakin portalında yalnız kendi dairesinin kalemleri; başka daire sızmaz (yetki testi).
6. Yaklaşan toplam, portaldaki "toplam borç" kartını değiştirmez.
7. Excel/yazdırma çıktısında "TASLAK/bilgi amaçlı" notu; yazdırma planı sayfa sonuyla daire başına bir sayfa.
8. Boş durum: "Önümüzdeki dönemde vadesi gelmemiş borç yok".

## 7. Hukuki / KVKK işaretleri
- Matris tüm dairelerin borcunu gösterir: yalnız yönetici/muhasebe rolü; denetçi salt okuma. Sakin başkasının borcunu göremez (KMK borç gizliliği/KVKK).
- Taksit planı sakine bildirilirse bu bir yazışma sayılabilir; planın hukuki bağlayıcılığı için karar/duyuru dayanağı alanı (genel kurul karar no) gösterilir. Hukuk ajanına: "Plan metni bilgi amaçlıdır" ibaresi onayı. Risk: düşük-orta.
- Gecikme tazminatı beyanı yalnız KR-01..04 ile uyumlu; ekrana başka oran yazılmaz.

## 8. Açık sorular (Müdür → Burak)
1. "Planlı aidat" için gelecek ay tahakkukları önceden oluşturulsun mu, yoksa yalnız mevcut taksitli kalemler mi gösterilsin (öneri demo için: yalnız oluşmuş kalemler + isteğe bağlı tahmin satırı)?
2. Bilançoda vadesi gelmemiş alacak için not/ayrım istenir mi?
3. Sakin portalında ilgili kalemin gelecek ay "yaklaşan" bildirimi (SMS) bu spec dışı kalsın mı (öneri: evet, K-0 ayrı onay)?
4. Genel kurul karar numarası alanı taksit kalemine zorunlu mu?
