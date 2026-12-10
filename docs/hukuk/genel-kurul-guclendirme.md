TASLAK — AVUKAT ONAYI BEKLİYOR

# HK-12 — Genel kurul ve karar modülü: hukuki güçlendirme (taslak)

Tarih: 2026-12-10. Hazırlayan: hukuk ajanı. Son onay: avukat Burak Gültekin. Bu belge hukuki görüş değildir; kesin hüküm içermez.

## 0. Kaynak durumu (önce oku)

- mevzuat.gov.tr 634 sayılı KMK PDF'i bu oturumda da okunamadı (sıkıştırılmış akış; WebFetch başarısız). Madde numaraları ve eşikler yalnızca ikincil kaynaklardan (hukukihaber.net, kazimceylan.av.tr, alomaliye .doc özeti, akademik makaleler) ve mevcut `kurallar.md` K-13..K-22 kartlarından alındı. Bu yüzden aşağıdaki **her madde atfı DOĞRULANMADI**'dır; "DOĞRULANDI" işareti taşıyan satır yoktur.
- Alomaliye'deki "634-sk-22-05-2026.doc" adı, metnin 7579 sayılı Kanun (RG 22.05.2026) sonrası güncel olabileceğini gösteriyor; içeriği okunamadı. 7579'un genel kurul hükümlerine (m.29-33) dokunup dokunmadığı **DOĞRULANMADI**.
- Eşikler kodda sabit değil ayar (config) olmalı. Mevcut `packages/genel-kurul` bu yönde (ayar.ts: periyot YILLIK/IKI_YILLIK; nisap KANUNI/SABIT_SAYI/OZEL_ORAN). Bu belgeyle uyum notu: IKI_YILLIK seçimi kodda zaten "yönetim planına dayanmalı" uyarısı taşıyor; uygun.
- Onaylı ürün varsayımları (değişmez, bu belge onları yeniden tartışmaz, yalnız avukat teyidine işaretler): çağrı süresi tam 15 gün (tarih farkı ≥16); karar nisabı sıkı model (toplam üzerinden); ikinci toplantıda taban KATILAN; oy birimi bağımsız bölüm, paylı bölümde tek oy.

Kullanılan Yargıtay atıfları (hepsi ikincil kaynaktan; karar metni görülmedi; Yargıtay Karar Arama'da teyit edilmeli):
- Y18.HD 31.10.2001, 2001/9313 E., 2001/9612 K.: gerekli nisap sağlanmadan alınan karar geçersiz. (kaynak: hukukihaber.net, "Yargıtay kararları ışığında kat malikleri kurulu kararlarının hükümsüzlüğü davaları")
- Y18.HD 24.05.2005, 2005/2688 E., 2005/5432 K.: kurul kararı m.29-32 kurallarına uygunluk yönünden her olayda incelenir.
- YHGK 17.12.2003, 2003/18-565 E., 2003/790 K.: iptal davasında karara olumlu oy veren malikler davalı gösterilmeli (husumet).
- YHGK 02.04.2014, 2013/11-1048 E., 2014/430 K.: "yokluk" kavramı (kurucu unsuru eksik işlem hiç doğmamış sayılır).
- Y18.HD 27.06.2016, 2016/5474 E., 2016/10269 K.: riskli yapı yıkım kararında bir aylık süre uygulanmaz.
- Y6.HD 16.05.1991 (esas/karar numarası kaynakta bozuk yazılmış: "8255/17-689"; DOĞRULANMADI): toplantı yapılmadan noter senediyle alınan rıza yasal şartı karşılamaz.

---

## 1a. Karar türleri kataloğu

Okuma notu: "Nisap" sütunu ürün varsayımı olarak kodlanacak değerdir; hepsi DOĞRULANMADI. "Yönetim planı önceliği": plan farklı/ağır nisap koyabilir; ürün her kart için "yönetim planı maddesi no" alanı tutmalı (nisap ayarı: KANUNI / SABIT_SAYI / OZEL_ORAN, ayar.ts). Toplantı nisabı bütün kartlarda aynıdır: ilk toplantıda sayı ve arsa payı bakımından yarıdan fazlası (KMK m.30; DOĞRULANMADI); ikinci toplantıda toplantı nisabı aranmaz (m.30; DOĞRULANMADI) fakat "nitelikli" kartlarda ikinci toplantı kolaylığı ürün tarafından KAPALI tutulur (K-16/K-17). Bu yüzden tabloda toplantı nisabı sütunu yalnız farkı yazar.

| # | Karar türü | Karar nisabı (varsayım) | KMK atfı | Oybirliği / özel çoğunluk | Gereken belge | Yetki ayrımı (kurul / yönetici / yönetim kurulu) | Durum |
|---|---|---|---|---|---|---|---|
| 1 | İşletme projesi onayı | Basit (sıkı model); yıl içinde itiraz/değişiklik süreci ayrıca | m.38-41 (7579 sonrası akış DOĞRULANMADI; S-D01) | Hayır | Yönetici/yönetim kurulu hazırlıklı proje taslağı, tebliğ kaydı, kurul kararı, (varsa) itiraz kaydı | Hazırlama + tebliğ: yönetici; onay: kurul. Yönetici tek başına bağlayıcı proje çıkaramaz (varsayım) | DOĞRULANMADI |
| 2 | Aidat artışı / ortak gider avansı | Basit; ya projeye ya karara dayanır | m.20, m.38 (DOĞRULANMADI) | Hayır | İşletme projesi veya karar; hesap tablosu | Artış kararı: kurul (plan yetki vermişse yönetim kurulu). Yönetici yalnız kurul/plan sınırında tahsil eder | DOĞRULANMADI |
| 3 | Yönetici seçimi | Basit | m.34-35, m.30 | Hayır | Aday kabulü, gündem, karar defteri kaydı; kimlik/ikametgâh (KVKK: veri azaltımı) | Seçen: kurul. Plan "yönetim kurulu" öngörüyorsa kurul/plan ayrımı yönetim planına bakar | DOĞRULANMADI |
| 4 | Yönetici/denetçi ibrası | Basit; **menfaat çatışması**: ibra edilen yöneticinin (malikse) oyu tartışmalı | m.30; ibra için madde no BULUNAMADI | Hayır (ama bkz. avukat sorusu) | Faaliyet + hesap raporu, denetçi raporu, gündemde ayrı ibra maddesi | Kurul. İbra, hesabın gündemde açıkça yer almasını gerektirir (varsayım) | DOĞRULANMADI |
| 5 | Denetçi seçimi | Basit | m.34-37 (denetçi; DOĞRULANMADI) | Hayır | Aday kabulü, karar kaydı | Kurul seçer; yönetici denetçi atayamaz | DOĞRULANMADI |
| 6 | Avans (ortak gider avansı toplama) | Basit; plan/proje dayanağı | m.20, m.38 | Hayır | Proje/karar, tahakkuk tablosu | Kurul (plan/proje); yönetici tahsil eder. Onaylı varsayım: avansa gecikme tazminatı işlemiyor | DOĞRULANMADI |
| 7 | Yönetim planı değişikliği | Beşte dört (sayı ve arsa payı birlikte) | m.28 (m.19 ile karıştırma: DOĞRULANMADI) | Özel çoğunluk (4/5); ikinci toplantı kolaylığı yok | Değişiklik metni, 4/5 imza/karar, **tapuya tescil/şerh** (usul DOĞRULANMADI) | Yalnız kurul. Yönetici/yönetim kurulu planı değiştiremez | DOĞRULANMADI |
| 8 | Faydalı yenilik (ortak yer) | Beşte dört (ikincil kaynakta "yazılı rıza") | m.19 (DOĞRULANMADI) | Özel çoğunluk | Proje/keşif, maliyet dağılımı, imza listesi | Kurul; yönetici uygular | DOĞRULANMADI |
| 9 | Lüks yenilik | Faydalı yeniliğe göre daha ağır (oybirliği görüşü ikincil kaynakta; DOĞRULANMADI) | m.19 (DOĞRULANMADI) | Oybirliği ihtimali: avukata sor | Aynı + katılmayanın giderden muaf kalması konusu | Kurul | DOĞRULANMADI |
| 10 | Ortak yerlerin kullanımı (düzen) | Basit (düzen/kural); yer **tahsisi** kalıcı ise yönetim planı | m.28, m.19 (DOĞRULANMADI) | Tahsisin niteliğine göre değişir | Karar + kroki | Kural koyma: kurul; günlük uygulama: yönetici | DOĞRULANMADI |
| 11 | Ortak yer / çatı / bahçe kiralama (ticari kullanım, baz istasyonu vb.) | **Basit sayılmamalı**; ikincil kaynaklarda kiralama için daha ağır nisap/oybirliği görüşleri var (DOĞRULANMADI) | madde BULUNAMADI | Oybirliği ihtimali (avukata sor) | Kira sözleşmesi, karar, gelir kaydı | Kurul; yönetici tek başına kiralayamaz (varsayım) | DOĞRULANMADI |
| 12 | Güvenlik kamerası (ortak alan) | Yönetim planına ve niteliğe göre basit veya 4/5; KVKK ayrı | m.19/m.28 çevresi, DOĞRULANMADI; KVKK m.4, m.10 (DOĞRULANMADI) | Belirsiz | Karar, aydınlatma levhası, saklama süresi politikası | Kurul karar verir; veri sorumlusu site yönetimi | DOĞRULANMADI |
| 13 | Otopark düzeni | Kullanım düzeni basit; kalıcı tahsis/değişiklik özel | m.19, m.28 (DOĞRULANMADI) | Değişken | Karar + kroki | Kurul / yönetici (uygulama) | DOĞRULANMADI |
| 14 | Evcil hayvan kuralları | Yönetim planında hüküm varsa o geçerli; kurul kararıyla genel **yasak** koymak hukuka aykırılık riski taşır (DOĞRULANMADI) | m.28; Hayvanları Koruma Kanunu (5199; madde BULUNAMADI) | Plan değişikliği gerekebilir (4/5) | Plan hükmü, karar | Kurul; yönetici yaptırım (idari para cezası) uygulayamaz, bkz. `yaptirim-ceza.md` | DOĞRULANMADI |
| 15 | Temsilciler kurulu | Toplu yapıda temsilci sistemi yönetim planında; karar nisabı plana göre | m.69 vd. (DOĞRULANMADI) | Plan | Plan, temsilci seçim tutanağı | Temsilciler kurulu yalnız planın verdiği yetkiyi kullanır | DOĞRULANMADI; ürün ilk sürümde destek vermez |
| 16 | Olağanüstü toplantı talebi | Çağrı hakkı: yönetici/denetçi/malik üçte biri | m.29 (DOĞRULANMADI) | – | Talep dilekçeleri | Yönetici çağırmazsa hâkim müdahalesi (m.33; DOĞRULANMADI) | DOĞRULANMADI |
| 17 | Gider/borç ödememe, hukuki takip yetkisi | Yönetici kanun gereği takip eder; kurul kararı gerekmez (m.20/22: DOĞRULANMADI) | m.20, m.22 | – | Borç dökümü, ihtar | Yönetici | DOĞRULANMADI |

Kat malikleri kurulu ile yönetim kurulu/yönetici ayrımı (ürün kuralı): kurul = karar organı (yönetim planı, proje, bütçe, atama, yenilik); yönetici = yürütme (tahsil, ihtar, kararı uygulama, çağrı, defter); "yönetim kurulu" yalnız yönetim planı öngörürse vardır ve yetkisi plandan gelir. Ürün: her kararda "yetki kaynağı" alanı (KANUN / YONETIM_PLANI / KURUL_KARARI) tutulmalı.

---

## 1b. Toplantı akışında eksikler ve öneriler

| Konu | Mevcut kural kartı | Eksik / öneri | Durum |
|---|---|---|---|
| Çağrı usulü | K-14: imza karşılığı veya taahhütlü mektup, 15 gün | (1) Taahhütlü mektup iadeli mi (tebellüğ) — iade/tebliğ edilemezse sonuç: **DOĞRULANMADI**. (2) E-posta/SMS/WhatsApp tek başına yeterli sayılmaz uyarısı korunmalı. Elektronik çağrı için yönetim planında açık hüküm + malikin yazılı onayı (e-posta adresi beyanı) ayrı avukat sorusu. (3) Ürün: çağrı yöntemi alanı (İMZA / TAAHHÜTLÜ / ELEKTRONİK-planda-hüküm-var), her malik için "tebliğ kanıtı" (imza tarihi, PTT barkod no). Kanıt yoksa toplantı kaydı "çağrı belgesi eksik" uyarısı alır; engel değil. | DOĞRULANMADI |
| Gündem dışı madde | K-14: gündem dışı karar engellenir/uyarılır | Kural: karar yalnız çağrıdaki gündem maddeleri hakkında; "dilek ve temenniler" altında görüşme kaydı olur ama **karar sayılmaz**. Tüm malikler hazır ve gündemi kabul ederse istisna görüşü ikincil kaynakta; ürün bu istisnayı otomatik uygulamaz, avukat teyidi bekler. | DOĞRULANMADI |
| Vekâlet | K-19: yazılı vekâlet; vekil sınırı N≤40 ise 2, aksi halde %5 | Vekâletnamenin yazılı olması; noter şartı mı, adi yazılı mı: **DOĞRULANMADI**. Ürün: vekâlet belgesi no/tarih, vekil adı, yetki kapsamı (tek toplantı / belirli gündem), kiracının vekil olması ayrı satır. Vekil sınırı aşıldığında fazla vekâletler toplam dışı + uyarı (K-19). Yuvarlama (kesirli %5) ONAY-GK-6'da. Vekilin kendi malikliği oy sayısını artırır mı: varsayım "ayrı sayılır". | DOĞRULANMADI |
| Elektronik/çevrim içi genel kurul | Yok | Kat malikleri kurulunun elektronik ortamda yapılabilmesine ilişkin KMK hükmü (m.29 çevresi) ve uygulama esasları **DOĞRULANMADI**; "e-GKS" benzeri sistemin KMK kapsamındaki karşılığı bulunamadı. Ürün kararı: ürün çevrim içi toplantıyı **yönetmez**; yalnız "bu toplantı çevrim içi/karma yapıldı" notu + imza kanıtı yükleme alanı. Elektronik imza geçerliliği (6070 sayılı Kanun; madde DOĞRULANMADI) avukat konusu. | DOĞRULANMADI |
| Karar defteri (noter) | K-21: ürün noter onaylı deftere yazılacak metni üretir | Doğru yaklaşım korunmalı: ürün dijital defter ikamesi olmamalı. Ek: deftere yazım süresi, sayfa numarası, karşı oy gerekçesi imzası (m.32; DOĞRULANMADI). Karar defteri noter onayı yoksa kararın geçerliliği ayrı tartışma (yokluk/geçersizlik ayrımı; YHGK 2013/11-1048 E. 2014/430 K., kaynağı ikincil). | DOĞRULANMADI |
| Tutanak | Şablon var | Tutanak ile karar defteri aynı şey değil: tutanak (toplantı yönetimi, hazirun, gündem, oylar) ürün çıktısı; kalıcı karar kaydı defterde. Hazirun cetveli ve çağrı belgesi tutanağa ek olarak saklanmalı (S-15..S-17 saklama süreleri; KVKK). | DOĞRULANMADI |
| Karara itiraz / iptal davası | K-22 | Aykırı oy veya toplantıda bulunmayan malik için karar/öğrenme tarihinden bir ay, her halde karar tarihinden altı ay; sulh hukuk mahkemesi; husumet olumlu oy verenlere (YHGK 2003/18-565 E. 2003/790 K.). Yok/mutlak butlan: süre aranmaz (kaynak ikincil). Ürün yalnız **hatırlatma** üretir. Ay hesabı (31 Ocak + 1 ay): ayarlı, avukat teyidi. Süre bitişi "bilgi" etiketi taşır. | DOĞRULANMADI |
| Kararın tebliği | K-22 | Katılmayan maliklere kararın bildirilmesi: yöntem ve yükümlü (yönetici) **DOĞRULANMADI**. Ürün: karar bildirimi taslağı, bildirim kanıtı kaydı, "öğrenme tarihi" alanı (bildirim kanıtı varsa ona dayanır). Dışarı giden her gönderim ONAY (CLAUDE.md kuralı); SMS yalnız "portalda yeni bilgi var". | DOĞRULANMADI |

---

## 1c. Ürüne dönüştürülecek kurallar (tek satır, kabul kriteri)

| ID | Kural | Kabul kriteri |
|---|---|---|
| GK-01 | Her gündem maddesi bir `kararTuru` ve `yetkiKaynagi` taşır | Madde kaydı tür olmadan kaydedilemez; tür katalog 1a ile eşleşir |
| GK-02 | `nisapTuru` ∈ {BASIT, DORTTE_BIR_BES, OYBIRLIGI}; tür kataloğa göre önerilir, kullanıcı değiştirirse "avukat onayına tabi" uyarısı | Nitelikli tür seçilirse ikinci toplantı kolaylığı kapanır |
| GK-03 | Yönetim planı maddesi no/alanı (opsiyonel) her karar türünde tutulur | Plan farklı nisap belirtmişse ayar (SABIT_SAYI/OZEL_ORAN) kayıtta gösterilir |
| GK-04 | Çağrı tebliğ kanıtı: yöntem + tarih + (varsa) PTT barkod/imza | Her malik için kanıt yoksa uyarı "çağrı belgesi eksik" (engel değil) |
| GK-05 | Çağrı elektronik ise yalnız plan hükmü işaretliyse "geçerli olabilir" notu | Plan hükmü yoksa kırmızı uyarı: "e-posta/SMS tek başına yeterli sayılmayabilir" |
| GK-06 | Çağrı süresi: toplantı − çağrı ≥ 16 gün (tam 15 gün; onaylı) | 15 gün farkta uyarı; 16 gün farkta temiz |
| GK-07 | İkinci toplantı tarihi çağrıya zorunlu; ≥ ilk toplantı + 7 gün (ayar) | Tarih yoksa kaydetmez; 6 gün farkta uyarı |
| GK-08 | Gündem dışı madde için karar kaydı engellenir; "dilek-temenni" notu karar sayılmaz | Gündemde olmayan maddeye oy girilemez |
| GK-09 | Vekâlet: vekil belgesi no/tarih, kapsam; vekil sınırı N≤40→2, aksi %5 (floor) | Sınır aşımı fazla vekâletleri toplam dışı bırakır, uyarı verir |
| GK-10 | Paylı bölümde tek oy; `temsilciMalikId` zorunlu | Temsilci yoksa oy 0 + uyarı |
| GK-11 | Toplantı nisabı sıkı model (sayı VE pay, `2x>toplam`) | İlk toplantı eşitlik = sağlanmaz |
| GK-12 | İkinci toplantıda taban katılanlar; nitelikli maddede kapalı | Nitelikli madde ikinci toplantıda sonuç "nisap yok" |
| GK-13 | İbra maddesinde yönetici-malik oyu "menfaat çatışması" işaretlenir; sayım ayarla (varsayılan: dahil, uyarı) | Uyarı metni görünür; karar sayısı ayara göre |
| GK-14 | Tutanak ve karar defteri çıktıları ayrı; deftere "noter onaylı deftere elle geçirilir" uyarısı | Çıktı sonunda uyarı satırı vardır |
| GK-15 | Karşı oy gerekçesi alanı (muhalefet şerhi) | Karşı oy girildiğinde gerekçe alanı zorunlu |
| GK-16 | İptal süresi hatırlatma: min(karar/öğrenme + 1 ay, karar + 6 ay) ayarlı | Hatırlatma "bilgi" etiketli; hukuki hesap iddiası yok |
| GK-17 | Karar bildirimi taslağı + bildirim kanıtı kaydı | Gönderim ONAY gerekli; SMS içeriği tutar/ad içermez |
| GK-18 | Her genel kurul belgesi başında `TASLAK — AVUKAT ONAYI BEKLİYOR` | Şablon testinde ilk satır doğrulanır |
| GK-19 | Çevrim içi/karma toplantı yalnız not+kanıt alanı; ürün canlı oylama yapmaz | Toplantı kaydında "yöntem" alanı; çevrim içi seçiliyse imza kanıtı yükleme uyarısı |
| GK-20 | Sakin kimlik bilgisi (TCKN, adres) hazirunda gösterilmez; daire kodu + ad-soyad (veri azaltımı) | KVKK testi: hazirunda TCKN alanı yok |

---

## 1d. Test senaryoları (backend birebir yazabilir)

Ortak yapı: N = 48 bağımsız bölüm, T = 12000 arsa payı (demo). `2x > toplam` tam sayı karşılaştırma. Hepsi varsayım; DOĞRULANMADI maddelere dayanır, ürün varsayımı olarak test edilir.

| # | Girdi | Beklenen | Gerekçe |
|---|---|---|---|
| GKT-01 | İlk toplantı; katılan 24 oy, 7000 pay | Toplantı nisabı YOK | 2*24=48, 48 > 48 değil |
| GKT-02 | İlk toplantı; katılan 25 oy, 5990 pay | Toplantı nisabı YOK | 2*5990=11980 ≤ 12000 (pay sağlanmıyor) |
| GKT-03 | İlk toplantı; katılan 25 oy, 6001 pay; kabul 25 oy, 6001 pay; BASIT | Toplantı VAR, karar KABUL | Sıkı model: kabul toplamın yarısından fazla |
| GKT-04 | İlk toplantı; katılan 30 oy, 7000 pay; kabul 24 oy, 6500 pay; BASIT | Toplantı VAR, karar KABUL DEĞİL | Sıkı model: 2*24=48 ≤ 48 |
| GKT-05 | İkinci toplantı; katılan 10 oy, 2000 pay; kabul 6 oy, 1100 pay; BASIT | Toplantı nisabı aranmaz, karar KABUL | KATILAN tabanı: 12>10 ve 2200>2000 |
| GKT-06 | İkinci toplantı; aynı sayılar; madde DORTTE_BIR_BES | Karar KABUL DEĞİL; "ikinci toplantı kolaylığı kapalı" | Nitelikli madde ikinci toplantıda kolaylık yok |
| GKT-07 | 4/5: kabul 38 oy, 9600 pay | KABUL DEĞİL (oy) | ceil(4*48/5)=39; 38<39 |
| GKT-08 | 4/5: kabul 39 oy, 9599 pay | KABUL DEĞİL (pay) | 5*9599=47995 < 4*12000=48000 |
| GKT-09 | 4/5: kabul 39 oy, 9600 pay | KABUL | 5*39=195≥192 ve 5*9600=48000≥48000 |
| GKT-10 | Toplantı 2026-12-31; çağrı 2026-12-16 (fark 15) | Çağrı süresi UYARISI | Onaylı kural: fark ≥16 gerekir |
| GKT-11 | Toplantı 2026-12-31; çağrı 2026-12-15 (fark 16) | Çağrı süresi temiz | Aynı kural |
| GKT-12 | Vekil V 3 malikten vekâlet; N=48 | Limit 2; 1 vekâlet toplam dışı + uyarı; kullanıcı hangisini seçer | floor(48*5/100)=2; N>40 |
| GKT-13 | N=40 yapıda vekil 3 vekâlet | Limit 2; 1 dışı | N≤40 → 2 |
| GKT-14 | N=100 yapıda vekil 6 vekâlet | Limit 5; 1 dışı | floor(100*5/100)=5 |
| GKT-15 | Gündemde olmayan "kamera alımı" için oy girişi | Engellenir: "gündem dışı karar alınamaz" | GK-08 |
| GKT-16 | Paylı bölüm (2 paydaş), temsilci seçilmemiş, katıldı | Bu bölüm 0 oy + uyarı | GK-10 |
| GKT-17 | Paylı bölüm, temsilci seçilmiş paydaş katıldı | 1 oy (bölüm payı tam) | Bölüm başına tek oy |
| GKT-18 | Karar 2026-03-10; aykırı oy veren; ayar 1 ay/6 ay | Hatırlatma 2026-04-10 | karar+1 ay; azami 2026-09-10 daha geç |
| GKT-19 | Karar 2026-03-10; katılmayan malik, öğrenme 2026-09-01 | Hatırlatma 2026-09-10 | min(2026-10-01, 2026-09-10) |
| GKT-20 | Karar 2026-01-31; 1 ay ekleme | Hatırlatma 2026-02-28 (ay sonu kuralı ayarı) | Ay sonu hesabı avukat teyidine tabi, varsayılan: ayın son günü |
| GKT-21 | Yönetici-malik, ibra maddesi, ibra için yönetici oyu "dahil" ayarı | Menfaat çatışması uyarısı görünür; sonuç ayara göre hesaplanır | GK-13 |
| GKT-22 | Ayar IKI_YILLIK, yönetim planı dayanak alanı boş | Uyarı metni (PERIYOT_UYARISI) | ayar.ts; engel değil |
| GKT-23 | Çağrı yöntemi ELEKTRONIK, plan hükmü işaretsiz | Kırmızı uyarı; kayıt engellenmez | GK-05 |
| GKT-24 | Şablon çıktısı (çağrı, hazirun, tutanak, karar defteri) | İlk satır `TASLAK — AVUKAT ONAYI BEKLİYOR` | GK-18 |

---

## 1e. Küçük yapı (Pim 6 küçük işyeri yapısı ve küçük apartman) için sadeleştirilmiş akış önerisi

Not: Pim 6'nın bağımsız bölüm sayısı ve hukuki niteliği (kat mülkiyeti kurulu mu, kat irtifaklı mı, müşterek mülkiyet mi) İŞ-13 verisine bağlıdır. **Kat mülkiyeti kurulmamış paylı mülkiyette KMK genel kurul kuralları uygulanmayabilir** (Medeni Kanun paylı mülkiyet hükümleri; madde DOĞRULANMADI). Ürün kurulumda "tapu/yönetim planı var mı" sorusu sormalı; yanıt "yok/bilmiyorum" ise genel kurul modülünü "bilgi amaçlı" etiketiyle açmalı.

Sadeleştirilmiş akış (≤ ~8 bölüm; eşik ürün ayarı, hukuki değil):
1. **Tek ekran sihirbazı:** tarih + yer + gündem şablonu seç (ibra, bütçe/aidat, yönetici/denetçi, dilek) → çağrı mektubu taslağı.
2. **Çağrı kanıtı:** her malik için "imza karşılığı" kutusu varsayılan; 15 gün uyarısı korunur (sıfır istisna).
3. **Hazirun + vekâlet:** küçük yapıda N≤40 vekil sınırı=2; ekran bunu bir cümleyle gösterir.
4. **Tek sayfa tutanak + karar listesi:** oy sayısı ve arsa payı yan yana; nisap sonucu tek satır.
5. **Noter onaylı deftere yazım uyarısı** + **iptal süresi hatırlatması** (yalnız hatırlatma).
6. İşyeri ağırlıklı yapıda arsa payı eşitsiz olabilir: ürün "sayı VE pay" ikisini birlikte gösterir; pay çoğunluğu sağlanmazsa sonuç "pay yönünden eksik" ayrı mesaj.
7. Küçük yapıda "yönetim kurulu" varsayılmaz; yönetici tek organ (plan yoksa).
8. Temsilciler kurulu, olağanüstü toplantı gerekçesi ekranları gizli (ileri ayar).

Onay gerektirenler: ONAY-GK-A (küçük yapı eşiği ürün ayarı olarak kaç), ONAY-GK-B (kat mülkiyeti kurulmamış yapıda modül davranışı), ONAY-GK-C (ibra oy sayımı varsayılanı), ONAY-GK-D (ay sonu hesabı), ONAY-GK-E (e-posta çağrısı için plan hükmü şartı).

Sources:
- https://www.hukukihaber.net/yargitay-kararlari-isiginda-kat-malikleri-kurulu-kararlarinin-hukumsuzlugu-davalari-634-skanun-m33
- https://www.kazimceylan.av.tr/kat-malikleri-kurulu-kararinin-iptali-dava-dilekcesi-ornegi
- https://www.alomaliye.com/wp-content/uploads/2002/10/634-sk-22-05-2026.doc
