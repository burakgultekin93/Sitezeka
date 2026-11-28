TASLAK — AVUKAT ONAYI BEKLİYOR

<!-- AVUKAT NOTU: Makbuz biçimi için KMK'da zorunlu içerik tarifi bulunamadı (DOĞRULANMADI). Vergi/belge düzeni (ör. serbest meslek makbuzu, e-belge) yönetim şekline göre farklı olabilir; bu şablon site içi tahsilat makbuzudur, resmî vergi belgesi yerine geçtiği iddia edilmez. -->

# TAHSİLAT MAKBUZU

**{{site_adi}}** — {{site_adres}}

Makbuz no: {{makbuz_no}} (ardışık, site bazında tekil) Tarih: {{tahsilat_tarihi}}

| Alan | Değer |
|---|---|
| Bağımsız bölüm | {{blok}} / {{daire_kodu}} |
| Borç sahibi (kat maliki) | {{malik_ad}} |
| Ödeyen | {{odeyen_ad}} ({{odeyen_sifat}}: Malik / Kiracı / Diğer) |
| Ödeme şekli | {{odeme_sekli}} (nakit / havale-EFT / kart) |
| Kasa / banka hesabı | {{kasa_hesap}} |
| Banka referans no (varsa) | {{banka_ref}} |
| Tutar | {{tutar}} TL ({{tutar_yazi}}) |

## Dağılım (kalem bazlı)
| Dönem | Kalem | Kapatılan tazminat | Kapatılan anapara |
|---|---|---|---|
{{#dagilim}}| {{donem}} | {{kalem_ad}} | {{kapatilan_tazminat}} | {{kapatilan_anapara}} |
{{/dagilim}}

Kalan borç (bu tahsilat sonrası): {{kalan_borc}} TL {{#fazla_odeme}}— fazla ödeme: {{fazla_odeme_tutar}} TL ({{fazla_odeme_isleme}}){{/fazla_odeme}}
{{#kiraci_odemesi}}Not: Ödeme kiracı tarafından yapılmıştır; kiracı ile kat maliki arasındaki kira mahsubu taraflar arasındadır, site yönetimi mahsup hesaplamaz.{{/kiraci_odemesi}}

Tahsil eden: {{tahsil_eden}} — İmza: ________________

## Alan listesi
**Zorunlu (ürün):** makbuz_no, tarih, site_adi, daire, malik_ad, tutar, odeme_sekli, tahsil_eden, dağılım (kalem/tazminat/anapara), kalan_borc.
**Önerilen:** odeyen_ad ve sıfat, kasa/banka, banka referansı, tutar yazıyla, iptal/düzeltme referansı (`iptalEdilenMakbuzNo`), notlar.
**Konmayan:** TCKN, telefon, IBAN (yalnızca ödeme alınan hesap adı; kişisel IBAN yok).

<!-- Makbuz iptali silinmez; ters kayıt ve gerekçe ile yapılır (denetim izi). -->
