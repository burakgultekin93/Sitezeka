# Barındırma kıyası — Pim 6 pilotu (kısa, hedefli araştırma, 2026-12-05)

Durum: ~10 web araması + 2 sayfa okuma. Kod/hesap/satın alma yok. Bulunamayan her şey "teyit edilmeli".
Ürün tarafı: hukuki atıflar DOĞRULANMADI (avukat kontrolü gerekir). Fiyatlar kaynakta belirtilen KDV durumuyla yazıldı.

## 0. İhtiyaç
1 küçük Linux VM/konteyner (2 vCPU, 2-4 GB RAM), kalıcı disk (SQLite), günlük yedek + farklı konuma kopya, HTTPS, Docker tercih.
4-8 hafta içinde yönetilen PostgreSQL'e geçiş. Kurulum: Pzt 2026-12-07.

## 1. Türkiye seçenekleri

| | Radore | Turkcell Bulut | Türk Telekom Bulut | Türksat Cloud | Yerli VPS (Turhost, Natro, DT Cloud, Bulutistan vb.) |
|---|---|---|---|---|---|
| Veri merkezi TR | Evet, İstanbul (Şişli/MetroCity), Tier III tasarımı (aracı sitelere göre) | Evet (TR'de DC; kendi ifadesi: ISO 27001 + Tier 3) | Evet (İstanbul DC'ler, Tier III; kaynak eski) | Evet, "Tier standardı" (kendi ifadesi) | Çoğu Radore/TT DC'sinde barınıyor; sağlayıcıya göre değişir, teyit edilmeli |
| Sertifika | ISO 27001, 27017, 27018, 9001, 22301, 50001, PCI-DSS (Radore sertifika PDF'leri var) | ISO 27001, ISO 27017 (2020 duyuru); 27018 bulunamadı; CSA STAR kaydı var | Güncel sertifika listesi bulunamadı, teyit edilmeli | ISO 27001, 20000-1, 22301 (kendi sayfası) | Teyit edilmeli (Bulutistan "sertifikalı" diyor, hangileri belirsiz) |
| Yönetilen PostgreSQL | Sayfada yok (yönetilen hizmetler kategorisi var, teyit edilmeli) | "Veritabanı yönetim servisi" var, PostgreSQL mi belirsiz | Percona ile PostgreSQL duyurusu (eski), ürün teyit edilmeli | Teyit edilmeli | Genelde yok; VPS'e kendimiz kurarız |
| Yedek/snapshot | "Otomatik yedekleme çözümleri" var; snapshot belirtilmemiş | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | Plana göre ek ücretli yedek yaygın |
| Docker | Cloud server sayfasında yazmıyor; Linux VM'de kurulur (teyit edilmeli) | Teyit edilmeli | Teyit edilmeli | Teyit edilmeli | VPS/KVM'de genelde çalışır; OpenVZ tipinde sorun olabilir (teyit edilmeli) |
| KVKK sözleşmesi | "KVKK uyumlu sunucu/bulut" hizmeti listeleniyor; DPA metni teyit edilmeli | KVKK uyumu hedefi sayfada geçiyor; DPA teyit edilmeli | Teyit edilmeli | "%100 KVKK uyumu" iddiası (kendi ifadesi) | Teyit edilmeli |
| Fiyat | Cloud: kaynak başına/ay (KDV hariç): CPU Core $8.5, RAM Core $10.5, Disk Core $8.5 (ör. 2 vCPU/4 GB için kabaca $60-90/ay, hesap teyit edilmeli) | Teyit edilmeli (kurumsal, teklif usulü) | Teyit edilmeli (kurumsal, teklif usulü) | Teyit edilmeli (kamu odaklı) | Aracı sitelerde giriş VPS ~$3-5/ay, 2 vCPU/4 GB için ~$15-25 (Turhost VPS 4: $17.14/ay, KDV durumu belirsiz) |
| Aynı gün açılış | Satış/teklif ile; teyit edilmeli (self-servis panel var, hesap onayı süresi belirsiz) | Büyük olasılıkla satış süreci, Pzt'e riskli | Aynı | Aynı, kamu odaklı | VPS kartla dakikalar içinde; hesap doğrulama teyit edilmeli |

Notlar
- Radore: en şeffaf TR kurumsal aday. Sertifika PDF'leri herkese açık. Turkcell: 27017 bulut-spesifik güçlü, ama KOBİ/küçük proje için teklif süreci uzayabilir.
- Aracı sitelerdeki "Tier 3" bilgisi satıcı beyanı; DC işletmecisinin kendi belgesiyle doğrulanmadı.
- Yerli VPS firmaları (Turhost, Natro, Veridyen) için bu turda sağlayıcı sayfası okunmadı; gerçekten var olduklarını biliyorum, ancak sertifika/DC/fiyat teyit edilmeli. Veridyen için hiç veri bulunamadı.

## 2. Avrupa seçenekleri

| | Hetzner (Almanya FSN/NBG, Finlandiya HEL) | DigitalOcean / Render (Frankfurt) |
|---|---|---|
| Sertifika | ISO 27001 (Hetzner DC'leri; bu turda doğrulanmadı, teyit edilmeli) | SOC 2/ISO 27001 (genel bilgi, doğrulanmadı) |
| Yönetilen PG | Hetzner'de yok (VM'e kendimiz kurarız) | DO Managed PostgreSQL var; Render PG var (fiyat teyit edilmeli) |
| Yedek | Backup: "starting at" EUR 1.098/ay (sunucuya bağlı, 7 slot); snapshot EUR 0.0143/GB/ay (KDV hariç) | Droplet yedeği ek ücretli (teyit edilmeli) |
| Docker | Evet (standart Linux VM) | Evet |
| KVKK | Veri AB'de = yurt dışı aktarım (bkz. 3). DPA (AVV) dijital imza ile verilir (teyit edilmeli) | DPA verir (teyit edilmeli) |
| Fiyat (KDV hariç) | CPX22 (2 vCPU/4 GB/80 GB): EUR 16.99 (HEL) / 19.99 (NBG) ; CPX12 (1 vCPU/2 GB): EUR 9.99-11.99. 2026 fiyat artışları var | Teyit edilmeli (2 vCPU/4 GB için ~$24/ay civarı hatırlıyorum, doğrulanmadı) |
| Açılış | Kredi kartı + kimlik doğrulama; yeni hesaplarda bazen manuel inceleme (teyit edilmeli) | Dakikalar |

UYARI: Hetzner sayfasında tüm Regular Performance planlarında "currently unavailable" yazıyordu; bitdoze kaynağı da 2026'da CX serisinin stok sorunlarını belirtiyor. Pazartesi'ye stok riski var.

## 3. KVKK farkı (atıflar DOĞRULANMADI; avukat/hukuk ajanı kontrolü şart)
- Veri TR'de kalırsa m.9 yurt dışı aktarım yükümlülüğü doğmaz. Yalnızca barındırıcıyla veri işleyen sözleşmesi/DPA yeterli.
- Veri AB'de (Almanya/Finlandiya) tutulursa yurt dışı aktarım sayılır. 2024 değişikliği sonrası yollar: yeterlilik kararı, uygun güvence (standart sözleşme), BCR, istisnai haller. AB için Türkiye tarafından yeterlilik kararı bilinmiyor, teyit edilmeli.
- Standart sözleşme: Kurul'un 04.06.2024 tarihli kararıyla yayımlanan metin; imzadan itibaren 5 iş günü içinde Kurum'a bildirim (KEP/fiziki/modül). Metne izinsiz değişiklik yapılamaz. Yabancı dil sözleşmede Türkçe metin de imzalanmalı. Bildirim yapılmazsa idari para cezası (2026 için ~90 bin - 1,8 milyon TL aralığı bir kaynakta; güncel tutar teyit edilmeli).
- Pratik sonuç: pilotta Avrupa seçilirse Hetzner ile standart sözleşme imzası + Kurum bildirimi ayrı bir iş kalemi olur; TR seçilirse bu iş yok. Bu, ücret farkından daha büyük bir sürtünme olabilir.
- Kaynaklar: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim , https://www.kvkk.gov.tr/Icerik/8043/Standart-Sozlesme-Bildirim-Modulu-Hakkinda-Kamuoyu-Duyurusu , https://kvkk.gov.tr/Icerik/7991/Standard-Contracts

## 4. Kıyas ve öneri

| Ölçüt | Radore (TR) | Yerli VPS (TR) | Hetzner (AB) |
|---|---|---|---|
| Veri TR'de | Evet | Çoğunlukla (teyit) | Hayır |
| Sertifika kanıtı | En güçlü (açık PDF) | Zayıf/belirsiz | İyi (teyit) |
| Aylık maliyet (2 vCPU/4 GB) | ~$60-90 (KDV hariç, teyit) | ~$15-25 | ~EUR 17-20 + yedek ~EUR 2-4 |
| KVKK ek yük | Yok (DPA) | Yok (DPA) | Standart sözleşme + Kurum bildirimi |
| Pazartesi'ye yetişir | Belirsiz (satış süreci) | Büyük olasılıkla evet | Stok + doğrulama riski |
| Yönetilen PG sonra | Teyit edilmeli | Genelde yok | Yok (kendimiz) |

Maliyet farkı: TR kurumsal (Radore) ile AB (Hetzner) arası kabaca 3-4 kat, ama mutlak fark aylık birkaç bin TL mertebesinde; pilot için ihmal edilebilir. Hizmet kalitesi ve KVKK sadeliği daha belirleyici.

Öneri
1. "TR'de en güvenli + pratik": Radore cloud server (satış ile bugün/yarın iletişim; KVKK sözleşmesi ve yönetilen PG/yedek seçeneğini yazılı iste). Yedek: aynı sağlayıcı dışında ikinci TR konumuna (ör. başka firmanın nesne depolaması), şifreli.
2. "Avrupa en ucuz": Hetzner HEL1/FSN1 CPX22 ~EUR 17-20 + yedek. Yalnızca stok varsa ve standart sözleşme yükünü kabul edersek.
3. Pazartesi planı: Radore Pazartesiye yetişmezse geçici olarak sağlayıcı sayfası doğrulanmış bir yerli VPS (TR DC) ile başla; yalnızca malik ad/telefon + aidat olduğu için veri hassasiyeti orta. Pazartesi öncesi Burak sağlayıcıyla görüşür (BURAK-YAPACAK).
4. Kapatılması gereken boşluklar: Radore/Turkcell/TT için teklif; Docker izni; DPA metni; yönetilen PG; yedek fiyatı.

## Kaynaklar
- Radore cloud server fiyat: https://radore.com/services/cloud-server
- Radore sertifikalar: https://static.radore.com/pdf/certificates/ISO_270172021-IAS.pdf , https://static.radore.com/pdf/certificates/ISO_270182021-IAS.pdf , https://radore.com/blog/radore-basarisini-3-sertifika-ile-taclandirdi
- Radore KVKK uyumlu hosting: https://radore.com/services/kvkk-compliant-hosting
- Turkcell ISO 27017: https://www.businesswire.com/news/home/20200903005590/en/Turkcell-Achieves-ISOIEC-27017-Cloud-Security-Certification ; CSA STAR: https://cloudsecurityalliance.org/star/registry/turkcell
- Türksat Cloud: https://turksat.com.tr/en/ict/e-transformation-project/turksat-cloud
- Hetzner fiyat: https://www.hetzner.com/cloud/regular-performance ; zam: https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/
- Turhost VPS (aracı fiyat sayfası): https://www.whtop.com/tr/plans/turhost.com/88337
