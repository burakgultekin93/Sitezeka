TASLAK — AVUKAT ONAYI BEKLİYOR

# İş Takibi (P1-2) — Hukuki Metinler ve Saklama Önerisi

Kaynak spec: `docs/spec/is-takibi.md` (ONAY-23 A). Tüm madde atıfları DOĞRULANMADI (mevzuat.gov.tr'den avukat teyidi gerekir). Kesin hukuki görüş değildir.

## 1. Saklama önerisi (saklama-imha.md S-15…S-17 sonrası: S-18…)
Kayıt başlangıcı "kapanış" = talep KAPANDI veya IPTAL olduğu an. Mevcut S-14 (talep/arıza/şikâyet, kapanış + 2 yıl) bu veri için daha ayrıntılı S-18…S-21 ile ikame/ayrıştırma önerilir (avukat karar versin).

| No | Veri | Süre | Başlangıç | Gerekçe | Durum |
|---|---|---|---|---|---|
| S-18 | İş talebi (başlık, açıklama, yer, açan kullanıcı, atama, not) | Kapanış + 2 yıl; sonra anonimleştir (açan/daire/kişi alanları boşalır, kategori-tarih-gider bağı kalır) | Kapanış | Meşru menfaat, itiraz/sorumluluk tespiti; veri minimizasyonu (KVKK m.4, m.7: DOĞRULANMADI) | Öneri |
| S-19 | Talep fotoğrafı (`IsFoto` dosyası) | Kapanış + 90 gün; sonra dosya otomatik silinir (zamanlanmış iş, `silinmeTarihi` işlenir). Talep kapanmadan 12 ay geçerse (askıda) foto yine silinir | Kapanış | Foto yüz/plaka/ev içi içerebilir; talep amacı bitince gerekçe kalmaz; ihtilaf riski için 90 gün tampon | Öneri (süre Burak/avukat) |
| S-20 | Olay geçmişi (durum değişikliği günlüğü: kim, ne, ne zaman) | Kapanış + 5 yıl; kullanıcı kimliği S-18 ile aynı anda maskelenir, olay türü/zaman kalır | Kapanış | İş-gider ilişkisinin ispatı; gider S-1/S-2 (10 yıl) ile uyum | Öneri |
| S-21 | Talep-gider/maliyet bağı (`Gider.isTalebiId`) | Bağlı gider kaydı süresi (S-2: 10 yıl); talep anonimleşse de bağ kalır | Yıl sonu | Defter bütünlüğü | Öneri |
| (S-7 ile) | Talep bildirimi gönderim kayıtları | S-7 (3 yıl) | Gönderim | Yeni satır gerekmez | Mevcut |

Not: Yedeklerde (S-13) silinen foto en geç 35 gün içinde yok olur; DSAR/silme talebinde bu süre bildirilmeli. Sakinin silme talebi (KVKK m.7/m.11: DOĞRULANMADI) gelirse foto hemen silinir, talep metni S-18 anonimleştirmesine alınır.

## 2. Fotoğraf yükleme uyarı metni (form altı)
**Tek cümle:** "Fotoğrafta kişi yüzü, araç plakası veya başkasına ait bilgi/evrak görünmesin."
**Kısa açıklama (bilgi simgesi altında):** "Yalnızca arızayı gösteren bir fotoğraf yükleyin. Fotoğraf yalnızca siz, işi yürütenler ve site yönetimi tarafından görülür; iş kapandıktan yaklaşık 90 gün sonra otomatik silinir. Başkalarının görüntüsü veya kimlik, yazı, belge gibi bilgileri içeriyorsa lütfen yüklemeyin; yüklediyseniz talebinizden silebilirsiniz."
Onay kutusu önerisi (açık rıza değil, bilgilendirme teyidi): "Fotoğrafta başkasına ait kişisel veri bulunmadığını kabul ederim."

## 3. Bildirim şablonları
Yer tutucular: `{{site_adi}}`, `{{talep_no}}`, `{{baglanti}}`. SMS kuralı (ONAY-22): ad, daire, borç, talep başlığı yok; Türkçe karaktersiz (ASCII); tek parça. Karakter sayıları `{{baglanti}}` hariç; kısa bağlantı en çok ~35 karakter varsayımıyla toplam ≤70 hedefi. `{{site_adi}}` ve `{{talep_no}}` SMS'e girmez (uzunluk + ayırt edicilik); gerekirse yönetici ayarı.

| Olay | Portal içi (Türkçe) | SMS (ASCII) | SMS uzunluk (hariç bağlantı) |
|---|---|---|---|
| Talep alındı | "{{site_adi}}: {{talep_no}} numaralı talebiniz alındı. Durumunu {{baglanti}} adresinden izleyebilirsiniz." | `Talebiniz alindi. Takip: {{baglanti}}` | 25 |
| İşleme alındı | "{{talep_no}} numaralı talebiniz işleme alındı." | `Talebiniz isleme alindi. {{baglanti}}` | 25 |
| Atandı | "{{talep_no}} numaralı talebiniz ilgili ekibe/firmaya atandı." | `Talebiniz ilgili ekibe atandi. {{baglanti}}` | 31 |
| Tamamlandı | "{{talep_no}} numaralı talebiniz tamamlandı. Ayrıntı ve notlar: {{baglanti}}" | `Talebiniz tamamlandi. Ayrinti: {{baglanti}}` | 31 |
| Kapandı | "{{talep_no}} numaralı talebiniz kapatıldı. Sorun sürüyorsa yeni talep açabilirsiniz." | `Talebiniz kapatildi. Ayrinti: {{baglanti}}` | 30 |
| Beklemede | "{{talep_no}} numaralı talebiniz beklemeye alındı (ör. parça/onay bekleniyor). Ayrıntı: {{baglanti}}" | `Talebiniz beklemede. Ayrinti: {{baglanti}}` | 30 |

Kurallar: Beklemede nedeni (parça vb.) yalnız portalda; SMS'te yok. Bildirim ticari ileti değil, işlem/bilgilendirme mesajı sayılır (6563 / Yönetmelik ayrımı: DOĞRULANMADI); reklam/duyuru içeriği karıştırılmaz. İletişim tercihi "YOK" ise SMS gitmez, portal bildirimi görünür.

## 4. Tedarikçiye iş atama notu
Rol: Tedarikçi, site yönetiminin veri sorumlusu olduğu işte ya veri işleyen ya da ayrı veri sorumlusu olabilir; kendi adına hizmet veren firma genelde alıcı/üçüncü taraf olarak değerlendirilir (KVKK m.3, m.8: DOĞRULANMADI). Tedarikçi sözleşmesine gizlilik ve amaçla sınırlı kullanım maddesi önerilir.
Giden veri (minimum): talep no, kategori, arıza tanımı (sakin kimliği ayıklanmış), yer (blok / ortak alan; daire içi talepte yalnız blok + daire no), aciliyet, erişim için gerekli iletişim (yönetim/kapıcı hattı).
Gitmeyecek: sakin adı-soyadı, TCKN, borç/ödeme bilgisi, e-posta, fotoğraf (v1: foto paylaşımı yok, spec §8 ile uyumlu).
Telefon: **varsayılan = sakin telefonu paylaşılmaz**; erişim koordinasyonu yönetim/kapıcı üzerinden. Daire içi işte sakinle randevu gerekiyorsa sakinin telefonu **yalnız o iş için, iş atandığında maskeli (0532 *** ** 45) gösterilir**, açık numara sakinin portalda "randevu için paylaş" onayıyla açılır ve iş kapanınca görünmez olur.
Tedarikçi portalı v2 olduğundan v1'de aktarım e-posta/telefonla manuel; yurt dışı aktarım yok (m.9: DOĞRULANMADI).
Atama kaydı olay geçmişine yazılır (kime, ne zaman, hangi alanlar gitti).

## 5. Burak'a soru
1. Fotoğraf süresi: kapanış + 90 gün (S-19) ve talep gövdesi kapanış + 2 yıl (S-18) uygun mu? Foto için daha da kısa (30 gün) ister misiniz?
2. S-14 (talep/arıza/şikâyet, kapanış + 2 yıl) ile S-18'i birleştirelim mi, yoksa S-14 yalnız genel şikâyet kalsın mı?
3. Tedarikçiye daire içi işte sakin telefonu: yalnız maskeli + sakin onayıyla açılsın (öneri) mi, yoksa yönetici kararıyla açık mı verilsin?
4. Foto onay kutusu ("başkasına ait kişisel veri yok") zorunlu olsun mu, yoksa yalnız uyarı metni yeter mi?
