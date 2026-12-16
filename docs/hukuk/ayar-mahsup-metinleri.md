# Ayarlar > Tahsilat: mahsup seçenekleri için dayanak metinleri (GEÇİCİ)

**TASLAK — AVUKAT ONAYI BEKLİYOR.** Madde metinleri özet/yorumdur; tam metin DOĞRULANMADI (bkz. kurallar.md K-07, İŞ-07).
Burak talebi (2026-11-30): mahsup seçenekli olsun; her seçeneğin yanında ilgili madde metni; "yönetim planını da kontrol edin, kanun varsayılanı gösterilir, yönetim planı farklı olabilir" uyarısı.
Hukuk bağlamı kesin metinleri yazınca `apps/web/src/components/tahsilat-ayar-formu.tsx` içindeki `DAYANAK` sabiti güncellenir.

| Seçenek | Geçici metin (ekranda) |
|---|---|
| En eski borç önce | KMK m.20: aidat/avans aylık; geciken ödemeye geciktiği günler için aylık %5. Kanun ödemenin hangi borca işleneceğini ayrıca düzenlemez; en eski borca işlemek yaygın uygulama (TBK m.100/101 genel kuralları). |
| Kalem sırası | Kanunda kalem sırası yok; yönetim planı/kurul kararı belirleyebilir. |
| Önce gecikme bedeli | TBK m.100 (özet): önce giderler, sonra faiz, en son anapara. Gecikme tazminatının "faiz" sayılması avukat teyidine tabi. |
| Önce ana borç | Yönetim planı/genel kurul kararı varsa kullanılabilir; kanun varsayılanından farklı. |
| Uyarı (her iki grupta) | Yönetim planınızı da kontrol edin: burada kanun varsayılanı gösterilir, yönetim planında farklı hüküm veya kurul kararı olabilir. |

## İhtar (Hukuk ekranı)
İhtar her borçlu daire için her zaman hazırlanabilir. "Bazı durumlarda ihtar gerekmeyebilir" yalnızca bilgilendirmedir (S-H06 ile ilgili; Burak 2026-11-30).
