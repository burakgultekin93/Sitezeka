TASLAK — AVUKAT ONAYI BEKLİYOR

<!-- AVUKAT NOTU: Denetçi görevi, denetim sıklığı (ikincil: plan yoksa 3 ayda bir) ve raporun taahhütlü mektupla gönderilmesi DOĞRULANMADI (K-26). Raporu denetçi kendi adına imzalar; ürün yalnızca otomatik alanları doldurur, hüküm/sonuç cümlesini denetçi seçer. -->

# DENETİM RAPORU — {{site_adi}}

Denetim dönemi: {{donem_baslangic}} – {{donem_bitis}}
Rapor tarihi: {{rapor_tarihi}}
Denetçi: {{denetci_ad}}
Yönetici: {{yonetici_ad}}

## 1. İncelenen belge ve kayıtlar [otomatik liste]
- Gelir-gider (işletme) defteri: {{isletme_defteri_durum}}
- Karar defteri: {{karar_defteri_durum}}
- Banka ekstreleri / kasa: {{banka_kasa_durum}}
- Fatura ve gider belgeleri: {{belge_sayisi}} adet, eksik belge: {{eksik_belge_sayisi}}
- Tahakkuk ve tahsilat kayıtları: {{tahakkuk_tahsilat_ozet}}

## 2. Otomatik özet [sistem doldurur]
| Kalem | Tutar (TL) |
|---|---|
| Dönem açılış bakiyesi | {{acilis_bakiye}} |
| Dönem tahakkuku | {{donem_tahakkuk}} |
| Dönem tahsilatı (tahsilat oranı {{tahsilat_orani}}) | {{donem_tahsilat}} |
| Dönem giderleri | {{donem_gider}} |
| Kasa bakiyesi | {{kasa_bakiye}} |
| Banka bakiyesi (mutabakat) | {{banka_bakiye}} |
| Dönem sonu toplam | {{kapanis_bakiye}} |
| Toplam açık alacak (borçlu daire sayısı {{borclu_daire}}) | {{toplam_alacak}} |
| İcrada dosya sayısı / tutarı | {{icra_dosya_sayisi}} / {{icra_tutar}} |

## 3. Gider kalem dağılımı [otomatik]
{{#gider_kalemleri}}- {{kalem_ad}}: {{kalem_tutar}} TL ({{kalem_oran}}){{/gider_kalemleri}}

## 4. Denetçi değerlendirmesi [elle]
Defter-belge uyumu: {{defter_belge_uyumu}} (Uygun / Kısmen uygun / Uygun değil)
Kasa sayımı ve banka mutabakatı: {{sayim_mutabakat_notu}}
Bulgular: {{bulgular}}
Öneriler: {{oneriler}}

## 5. Sonuç
{{sonuc_cumlesi}}  <!-- örn. "Hesaplar belgelere uygun bulunmuştur" / "Aşağıdaki hususlar giderilmelidir" — denetçi seçer/yazar -->

Denetçi imza: ________________
Gönderim: {{gonderim_yontemi}} ({{gonderim_tarihi}}) — kat maliklerine / yöneticiye (ikincil kaynak: taahhütlü mektup; DOĞRULANMADI)
