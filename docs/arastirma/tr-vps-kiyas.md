# Türkiye VPS kıyası — Pim 6 pilotu (2026-12-06)

Kapsam: kısa, hedefli araştırma (~15 arama/sayfa). Kod/hesap/satın alma yok. Bulunamayan her şey "teyit edilmeli".
Resmi sayfa okunabilen: Natro (XCloud), DT Cloud (fiyat), Bulutistan (sertifika). Turhost sayfası boş döndü (yalnızca arama özeti). Diğerleri için resmi veri BULUNAMADI. Whtop gibi aracı sitelerin fiyatları eski olabilir; karar için kullanma.
İhtiyaç: 2 vCPU / 4 GB / 40+ GB NVMe, Ubuntu 24.04 root, TR DC, aynı gün açılış, snapshot/yedek, KVKK sözleşmesi, ideal ISO 27001.

## Tablo

| Sağlayıcı | 2 vCPU/4 GB plan | Aylık fiyat | DC (TR mi) | Root / Ubuntu | Snapshot/yedek | Sertifika | KVKK sözleşmesi | Açılış |
|---|---|---|---|---|---|---|---|---|
| Radore (referans, Burak) | Disk-Advance 2 Core/4 GB/200 GB NVMe | $17 (KDV durumu teyit edilmeli) | İstanbul | teyit edilmeli | teyit edilmeli | ISO 27001/27017/27018/22301 (açık PDF, önceki araştırma) | teyit edilmeli | teyit edilmeli |
| Natro | XCloud 2: 2 vCPU/4 GB/40 GB SSD (NVMe değil), 1000 GB trafik | 508,49 TL (liste 864,79; KDV durumu sayfada yok) | "Türkiye lokasyonlu" (şehir yazmıyor) | Tam root; Ubuntu var, 24.04 sayfada yok | 1 ücretsiz yedek yuvası; Acronis ücretli (günlük/haftalık) | Sayfada yok, teyit edilmeli | Sayfada yok, teyit edilmeli | "Dakikalar içinde" (sayfa beyanı) |
| Turhost | VPS TR (Gayrettepe, Türk Telekom DC) için plan/fiyat okunamadı. Arama özetinde "VDS Plus 2: 2 vCPU/4 GB/40 GB SSD $18.99" var; Plus hattı Amsterdam | TR hattı: teyit edilmeli | VPS TR: İstanbul Gayrettepe (TT DC, "Tier 3" beyanı). VPS Plus/VDS Plus: Amsterdam (TR DEĞİL) | teyit edilmeli | teyit edilmeli | ISO 27001 bulunamadı (yalnızca Tier 3 beyanı) | teyit edilmeli | teyit edilmeli |
| Bulutistan | Fiyat/plan listesi sayfada yok (teklif/satış) | Teyit edilmeli (TL bazlı, aylık/yıllık) | İstanbul (Operasyon Merkezi Sarıyer; DC adı sayfada net değil); "TR'deki DC" beyanı | teyit edilmeli | Yedekleme/DRaaS ürünleri var; kapsam teyit edilmeli | Sertifika sayfasında (resim/PDF bağlantılı): ISO 27701, 27017, 27018, 22301, 9001, 20000-1, ISAE 3402 raporu, CSA STAR. Arama özeti 27001:2021 dedi ama sertifika listesinde 27001 görmedim, teyit edilmeli | Sayfada KVKK/DPA yok (yalnızca "KVKK uyumlu altyapı" beyanı); info@bulutistan.com | Satış süreci, aynı gün riskli |
| DT Cloud (dtcloudnow.com) | c.Medium (CPU optimized): 2 vCPU/4 GB; disk ayrı (General SSD $0.058/GB) | $11.18 + disk, KDV hariç ("list prices are tax free"). 40 GB ≈ +$2.3 | Compute Engine'de "Istanbul Europe 1b / Asia 2a" yazıyor; VPS için net değil | Ubuntu var; root belirtilmemiş | Snapshot $0.04/GB (Compute Engine bölümü, VPS için teyit edilmeli) | Bulunamadı, teyit edilmeli | Bulunamadı | Belirtilmemiş |
| İHS Telekom | Resmi VPS sayfası bulunamadı | Teyit edilmeli | Teyit edilmeli | teyit edilmeli | teyit edilmeli | Bulunamadı | Bulunamadı | Teyit edilmeli |
| Güzel Hosting | Aramada çıkmadı | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Bulunamadı | Bulunamadı | Teyit edilmeli |
| Netinternet | Site netinternet.tr'ye yönlendi; plan sayfasına girilmedi | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli |
| Veridyen | Aramada hiç sonuç yok (iki turdur) | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Bulunamadı | Bulunamadı | Teyit edilmeli |
| Turkcell Bulut | Bireysel/self-servis VPS bulunamadı (önceki araştırma: teklif usulü) | Teyit edilmeli | TR | Teyit edilmeli | Teyit edilmeli | ISO 27001/27017 (kendi duyurusu, önceki araştırma) | KVKK hedefi beyanı; DPA teyit edilmeli | Satış süreci |
| Hostinger | TR DC YOK. VPS konumları: Fransa, Almanya, Litvanya, İngiltere, Hindistan, Endonezya, Malezya | - | TR değil | - | - | - | - | - |

Aracı site notları (resmi değil, ELENDİ): Ekiphost TR-VPS-2 (2 çekirdek/4 GB/60 GB NVMe, 202,99 TL KDV hariç), Burtinet VDS Paket 2 (60 GB NVMe, ~$120/yıl), Ownhost (İstanbul "Tier III Kuzey DC"), Hostopya, Hostragons. Küçük/az bilinen firmalar; sertifika ve KVKK kanıtı yok. Önerme.

## Gözlemler
- ISO 27001 + açık belge + TR DC üçlüsünü kanıtlayan tek aday Radore. Bulutistan belge zenginliği açısından ikinci (27017/27018/27701/22301 + ISAE 3402); 27001 teyit istiyor.
- Natro ve Turhost: ucuz ve hızlı ama sertifika/KVKK kanıtı sayfada yok. Natro XCloud 2 disk SSD (NVMe değil), 40 GB sınırda.
- Radore'nin $17 fiyatı (2 Core/4 GB/200 GB NVMe) bu listedeki en iyi "kanıtlı sertifika + disk" oranı. Natro'nun 508 TL'si kabaca $12-15 (kur teyit edilmeli), ama sertifikasız.
- KDV: Radore ve DT Cloud için "hariç" olabilir; Natro belirtmiyor. Karşılaştırma yaparken %20 ekle.

## Öneri (3 satır)
1. En güvenli: Radore Disk-Advance 2 Core/4 GB ($17). ISO 27001/27017/27018 belgeli, TR DC; sipariş öncesi KVKK veri işleyen sözleşmesi, snapshot/yedek ücreti ve açılış süresi satıştan yazılı teyit alınmalı. Yedek aday: Bulutistan (teklif iste).
2. En iyi fiyat/performans: Radore $17 (200 GB NVMe, sertifikalı). Salt fiyat için Natro XCloud 2 (508,49 TL) ucuz ama SSD/40 GB ve sertifika yok; pilot için önermem.
3. Pazartesi'ye en hızlı: Natro XCloud 2 ("dakikalar içinde", self-servis, Ubuntu+root). Radore self-servis panelden aynı gün açılıyorsa (teyit edilmeli) o da olur; açılmazsa Natro ile başlayıp veri taşınabilir yapıda tutmak ve sertifikalı sağlayıcıya sonra geçmek.

## Sipariş öncesi Burak'ın teyit listesi
- Radore: KVKK veri işleyen sözleşmesi metni, yedek/snapshot ücreti, hesap onayı + açılış süresi, Ubuntu 24.04 imajı, KDV.
- Natro: KVKK/DPA var mı, ISO belgesi, DC şehri ve işletmecisi, KDV, NVMe'li plan.
- Bulutistan: 27001 belgesi, DC adresi, 2 vCPU/4 GB fiyat teklifi, açılış süresi.

## Kaynaklar
- Natro XCloud: https://www.natro.com/sunucu-kiralama/vps-tr-sunucu
- DT Cloud fiyat: https://dtcloudnow.com/en/pricing/
- Bulutistan sertifikalar: https://bulutistan.com/en/certificates , https://bulutistan.com/en/cloud-server
- Turhost (arama özeti): https://www.turhost.com/sunucu/vps-tr-sunucu/
- Hostinger konumlar: https://www.hostinger.com/support/1583267-where-are-your-servers-located
- Aracı fiyat: https://www.whtop.com/plans/ekiphost.com/156589
