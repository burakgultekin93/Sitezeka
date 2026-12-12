TASLAK — AVUKAT ONAYI BEKLİYOR

# Spec — Kural ihlali ve ceza modülü (HK-13)

Tarih: 2026-12-10. Hukuki görüş değildir; son onay avukat Burak Gültekin'dedir. Kaynak çalışma: `docs/hukuk/yaptirim-ceza.md` (HK-12), karar: KARARLAR 2026-12-10 (ONAY-59 değişti).
Kaynak durumu: KMK, Kabahatler Kanunu ve TBK madde numaraları ile Y18.HD 2010/7759 E., 2010/12174 K. atfı **DOĞRULANMADI** (ikincil kaynak; mevzuat.gov.tr metni okunamadı). Burada madde numarası yazılan her yer teyit bekler.

## 1. Kullanıcı değeri

Yönetici, site kurallarının (gürültü, otopark, evcil hayvan, ortak alan) ihlalini tarih, yer, foto ve tutanakla düzenli kaydeder; uyarı, ihtar ve ceza adımlarını sırayla ve belgeli yürütür. Sakin, kendisine ne için ne kadar tahakkuk yapıldığını, dayanağın ne olduğunu ve itiraz/dava hakkını açıkça görür. Böylece yönetici savunulabilir bir dosya tutar, sakin sürpriz yaşamaz, avukat gerektiğinde hazır delil paketini devralır.

## 2. Akış

| Adım | Ne olur | Veri / çıktı | Not |
|---|---|---|---|
| 1. İhlal kaydı | Yönetici ihlali girer | tür, tarih/saat, yer, açıklama, foto (ops.), tanık (ops.), tutanağı tutan, daire kodu | Kayıt silinmez; iptal = ters kayıt |
| 2. Tutanak | İhlal tutanağı oluşur | Tutanak no, tutan kullanıcı, imza satırları (el ile) | Tutanaksız ceza kararı yok (R-04) |
| 3. Uyarı | Yazılı, **tutarsız** | Uyarı yazısı taslağı | İlk adım; ayar ile zorunlu olabilir (R-09) |
| 4. İhtar | Kural + süre + sonuç bildirimi | İhtar taslağı | Dışarı gönderim ONAY; yöntem yönetici seçer (taahhütlü/noter) |
| 5. Ceza kararı | Dayanak türü: `YONETIM_PLANI_MADDESI` / `KAT_MALIKLERI_KURULU_KARARI` / `YONETIM_KARARI`; karar tarihi + no; tutar; gerekçe | Karar kaydı | Dayanak YP maddesi dışındaysa **dayanaksız** sayılır; zorunlu bilgi metni (Bölüm 4.1-b) |
| 6. Tahakkuk | `KalemKodu = CEZAI_SART` (öneri) ile daire borcuna kalem; yönetici onayı | Kalem + `DenetimIzi` | Mahsupta **en son**; gecikme tazminatı **işlemez**; aidat/avans bakiyesine karışmaz, ayrı satır |
| 7. İtiraz | Sakin portalından veya yöneticiye (yönetici adına kayıt) | İtiraz kaydı: tarih, gerekçe, ek | İtiraz kaydı açıkken icra aktarımı yok (R-11) |
| 8. Sonuç | `KESINLESTI` veya `IPTAL` | İptal = ters kayıt + gerekçe | İptalde kalem ters fişle kapanır |
| 9. Hukuk/icra aktarımı | Yalnız `KESINLESTI` + itirazsız/itirazı reddedilmiş | `HukukDosyasi` taslağı, delil paketi | Avukat yürütür; ihlal bedeli için takip önerilmez, yalnız taslak (S-Y01) |
| Paralel | Belediye/kolluk başvuru taslağı | Şablon 4.7 | Yaptırımı kamu kurumu verir; ürün yalnız taslak hazırlar, göndermez |

Sınırlar: Hizmet kısıtlama (su, ısınma, asansör, ortak alan erişimi) özelliği ve başlığı yoktur. Pano ilanı / borçlu listesi üretilmez. "İdari para cezası" terimi başlıkta, menüde, kalem adında, bildirim başlığında kullanılmaz; yalnız bilgi metnindeki "idari para cezası niteliğinde değildir" cümlesinde geçer. Önerilen kalem görünen adı: **"Cezai şart (kural ihlali bedeli)"**; modül adı: **"Kural ihlali ve cezai şart"**.

Yargı yolu bilgisi her ceza satırında bulunur (dayanak varsa da, yoksa da). Sakin SMS'i yalnız "portalda yeni bilgi var" (ONAY-22); tutar/ihlal SMS'te yok.

## 3. İhlal türleri kataloğu

Gerçek idari yaptırım sütunu: kamu kurumunun verebileceği yaptırım. Madde numaraları DOĞRULANMADI; başvuru taslağında numara yazılmaz, "ilgili mevzuat" denir. Site yaptırımı hiçbir satırda idari yaptırım yerine geçmez.

| # | İhlal türü (kod) | Gerçek idari yaptırım hangi kurumdan | Başvuru taslağı |
|---|---|---|---|
| 1 | Gürültü / huzur ve sükûnu bozma (`GURULTU`) | Kolluk (polis/jandarma) ve belediye zabıta; Kabahatler Kanunu huzur ve sükûnu bozma (m.36, DOĞRULANMADI); ALO 155/156/153 başvuru kanalları | Evet |
| 2 | Otopark / yangın yolu / engelli yeri ihlali (`OTOPARK`) | Trafik zabıtası/polis (Karayolları Trafik Kanunu; madde DOĞRULANMADI); belediye otopark mevzuatı | Evet |
| 3 | Çevre kirliliği / çöpün uygunsuz bırakılması (`COP_CEVRE`) | Belediye zabıta/çevre koruma; Çevre Kanunu (DOĞRULANMADI) | Evet |
| 4 | Evcil hayvan kuralları (ortak alanda tasmasız, dışkı) (`EVCIL_HAYVAN`) | Belediye (Hayvanları Koruma Kanunu ve belediye mevzuatı; DOĞRULANMADI) | Evet |
| 5 | Ortak alan hasarı (`ORTAK_ALAN_HASAR`) | Kamu idaresi yaptırımı genelde yok; özel hukuk tazminatı; kasıtlı ise suç duyurusu için savcılık | Hayır (hasar tespiti/avukat) |
| 6 | Yetkisiz tadilat / ortak yere müdahale (`TADILAT`) | Belediye imar/yapı denetim (3194 İmar Kanunu; DOĞRULANMADI); KMK m.18/m.24 çerçevesi mahkemeden (DOĞRULANMADI) | Evet (belediye) |
| 7 | Balkon/cephe kullanımı (kapatma, klima, çamaşır) (`CEPHE_BALKON`) | Belediye imar; plan hükmü | Evet (belediye) |
| 8 | Kısıtlı alanda sigara/yangın riski, yanıcı madde depolama (`YANGIN_RISK`) | İtfaiye; belediye | Evet (itfaiye) |
| 9 | Güvenlik ihlali (kapı/turnike açık bırakma, yabancı sokma) (`GUVENLIK`) | Genelde idari yaptırım yok; kolluk (şüpheli durumda) | Kısmen |
| 10 | Ortak alanın izinsiz kullanımı / eşya bırakma (`ORTAK_ALAN_KULLANIM`) | Yok (özel hukuk); belediye (kaldırım/yangın merdiveni işgali) | Kısmen |
| 11 | Konutun ticari/izinsiz kullanımı (pansiyon, Airbnb tipi) (`KULLANIM_AMACI`) | Turizm/Valilik (izin), belediye; KMK m.26 (DOĞRULANMADI) | Evet (ilgili kurum) |
| 12 | Aidat dışı diğer plan ihlali (`DIGER_PLAN_IHLALI`) | Yok | Hayır |

Not: Aidat gecikmesi bu katalogda yok; onun yaptırımı gecikme tazminatıdır (KMK m.20, DOĞRULANMADI). Aidat gecikmesine ayrıca ceza kaydı **açılamaz** (R-05).

## 4. Metinler

Yer tutucular: `[SITE_ADI]`, `[YP_MADDE]`, `[KARAR_TARIHI]`, `[KARAR_NO]`, `[IHLAL_TARIHI]`, `[IHLAL_YERI]`, `[IHLAL_ACIKLAMASI]`, `[TUTAR]`, `[DAIRE_KODU]`, `[SAKIN_HITABI]`, `[TUTANAK_NO]`, `[SURE_GUN]`, `[KARAR_ORGANI]`, `[YONETICI_ADI]`, `[TARIH]`. Ad-soyad yalnız çıktı belgesinde; veritabanı/AI'ya daire kodu gider.

### 4.1 Zorunlu bilgi metinleri (ceza kaydı, sakin bildirimi, sakin portalı satırı; gizlenemez, kısaltılamaz — R-01)

**a) Dayanaklı** (Müdür önerisi, kabul edildi):
> İşbu ceza, idari para cezası niteliğinde değildir. [SITE_ADI] Yönetim Planı'nın [YP_MADDE] maddesi uyarınca kararlaştırılmış cezai şart olarak, [IHLAL_TARIHI] / [IHLAL_YERI] / [IHLAL_ACIKLAMASI] nedeniyle [TUTAR] TL tahakkuk ettirilmiştir. İhlal tutanağı ektedir. Bilgi: Bu karara karşı yargı yolu açıktır; ilgili kat maliki/sakin kararın iptali için dava açabilir.

**b) Dayanaksız** (Müdür önerisi, kabul edildi; ⚠️ işareti ekranda uyarı simgesi olarak çıkar, yazdırılan belgede "UYARI:" yazılır):
> İşbu ceza, idari para cezası niteliğinde değildir. [KARAR_TARIHI] tarihli [KARAR_ORGANI: yönetim / kat malikleri kurulu] kararıyla [IHLAL_TARIHI] / [IHLAL_YERI] / [IHLAL_ACIKLAMASI] nedeniyle [TUTAR] TL tahakkuk ettirilmiştir. İhlal tutanağı ektedir. ⚠️ Bilgi: Bu ceza yönetim planında açık bir dayanağa sahip değildir; karara karşı dava yolu açık olup ilgili kat maliki/sakin tarafından iptal edilebilir.

**c) Portal satırı kısa etiketi** (tutarın yanında, metin a/b'nin tamamına açılır bağlantı): dayanaklı: "Yargı yolu açık"; dayanaksız: "Dayanak yok; dava yolu açık, iptal edilebilir". Kısa etiket tam metnin yerine geçmez; bildirim ve belgede tam metin bulunur.

### 4.2 Uyarı yazısı
> [TARIH]
> [DAIRE_KODU] sayılı bağımsız bölüm — [SAKIN_HITABI]
> Konu: Site kurallarına ilişkin yazılı uyarı (tutarsız)
> [IHLAL_TARIHI] tarihinde [IHLAL_YERI] alanında [IHLAL_ACIKLAMASI] durumu tespit edilmiş, [TUTANAK_NO] sayılı tutanak düzenlenmiştir. İlgili kural: [YP_MADDE / KURAL_ACIKLAMASI]. Kuralın bundan sonra gözetilmesini rica ederiz. Bu yazı bir yaptırım içermez; yalnız bilgilendirme ve uyarı amaçlıdır. Görüşünüz varsa [YONETICI_ADI] ile iletişime geçebilirsiniz.
> [SITE_ADI] Yönetimi

### 4.3 İhtar yazısı
> [TARIH]
> [DAIRE_KODU] — [SAKIN_HITABI]
> Konu: İhtar (ikinci bildirim)
> Daha önce [UYARI_TARIHI] tarihli yazı ile bildirilen [IHLAL_ACIKLAMASI] durumunun devam ettiği / tekrarlandığı ([IHLAL_TARIHI], [TUTANAK_NO]) görülmüştür. İlgili kural: [YP_MADDE / KURAL]. İhlalin [SURE_GUN] gün içinde giderilmesi gerekmektedir. Aksi halde [YP_MADDE varsa: yönetim planındaki cezai şart hükmünün uygulanması gündeme gelebilecek / yoksa: konunun kat malikleri kuruluna ve gerekirse hukuki yollara taşınacak]tır. Bu yazı bir ceza kararı değildir. Savunma ve görüşlerinizi yazılı bildirebilirsiniz.
> [SITE_ADI] Yönetimi
> (Gönderim yöntemi yönetici seçimidir; dışarı gönderim ONAY.)

### 4.4 Ceza bildirimi
> [TARIH]
> [DAIRE_KODU] — [SAKIN_HITABI]
> Konu: Kural ihlali ve cezai şart bildirimi
> [Bilgi metni 4.1-a veya 4.1-b, tam metin]
> Karar tarihi/no: [KARAR_TARIHI] / [KARAR_NO]. Tutar [TUTAR] TL; ayrı kalem olarak (aidat ve gecikme tazminatından bağımsız) borç hesabınıza işlenmiştir; bu tutara gecikme tazminatı uygulanmaz. İtirazınızı [SURE_GUN] gün içinde sakin portalından veya yönetime yazılı bildirebilirsiniz; itiraz, yargı yoluna başvuru hakkınızı etkilemez.
> [SITE_ADI] Yönetimi

### 4.5 İtiraz cevabı (iki varyant)
> Kabul / iptal: [TARIH]. [DAIRE_KODU] sayılı bağımsız bölüm için [KARAR_NO] sayılı karara yönelik itirazınız incelenmiş; [GEREKCE] nedeniyle kabul edilmiş, tahakkuk ters kayıtla iptal edilmiştir.
> Ret: [TARIH]. İtirazınız [GEREKCE] nedeniyle uygun bulunmamıştır. Karar [KARAR_NO] kesinleşmiştir. [Bilgi metni 4.1-a/b'nin "yargı yolu / dava" cümlesi tekrar edilir.] Kararın iptali için yetkili mahkemeye başvuru hakkınız saklıdır; süre bakımından avukatınıza danışmanız önerilir.

### 4.6 Delil/tutanak şablonu (ek)
> İhlal Tutanağı No [TUTANAK_NO] — Tarih/saat: [IHLAL_TARIHI] — Yer: [IHLAL_YERI] — İhlal türü: [TUR] — Açıklama: [IHLAL_ACIKLAMASI] — Delil: [foto sayısı / tanık sayısı] — Tutanağı tutan: [GOREVLI] — İmza: ____

### 4.7 Belediye / kolluk başvuru taslağı
> [TARIH]
> [ZABITA MUDURLUGU / EMNIYET-JANDARMA / ILGILI KURUM] Makamına
> Konu: [GURULTU / OTOPARK / COP_CEVRE ...] şikâyeti / bilgi
> [SITE_ADI] adresinde, [IHLAL_TARIHI] tarihinde [IHLAL_YERI] konumunda [IHLAL_ACIKLAMASI] olayı yaşanmıştır. Olay tutanak ve [foto/tanık sayısı] ile belgelenmiştir; tutanak talep halinde sunulacaktır. İlgili mevzuat çerçevesinde gereğinin yapılmasını arz ederim.
> [YONETICI_ADI], Site Yöneticisi — [İletişim]
> Not: Taslakta ihlal eden kişinin adı/TCKN'si yer almaz; daire/plaka bilgisi gerekliyse yönetici elle ekler. Gönderim yönetici/avukat kararıyla; asılsız/kasıtlı şikâyet hukuki risk taşır (iftira, KVKK).

## 5. Kurallar (R-xx) ve kabul kriterleri

| No | Kural | Kabul kriteri |
|---|---|---|
| R-01 | Dayanaksız cezada zorunlu bilgi metni (4.1-b) kayıtta, bildirimde ve portal satırında gösterilir; gizlenemez/kısaltılamaz. Dayanaklı cezada 4.1-a gösterilir. | Dayanak türü `YONETIM_PLANI_MADDESI` değilse metin 4.1-b; kullanıcı kapatamaz; bildirim PDF/HTML ve portal API çıktısında metin bulunur; metin yoksa bildirim üretilmez. |
| R-02 | YP maddesi seçilirse madde no zorunlu; boşsa dayanak türü `YONETIM_PLANI_MADDESI` kaydedilemez. | Madde no boşken kayıt hatası. |
| R-03 | Aynı ihlale (aynı ihlal kaydı) iki ceza yok. | Aktif (iptal edilmemiş) cezası olan ihlal kaydına ikinci ceza reddedilir; iptal sonrası yeniden karar mümkün. |
| R-04 | Tutanak olmadan ceza yok. | `tutanakNo` boşsa ceza kararı kaydedilemez. |
| R-05 | Aidat/avans gecikmesi için ceza kaydı yok (çifte yaptırım). | Tür `DIGER` dahil aidat gecikmesi kategorisi yok; kalem `CEZAI_SART` aidat kaleminden türetilemez. |
| R-06 | Tutar üst sınırı ayarı: site ayarında `cezaUstSinirKurus` (varsayılan boş = uyarı yok; doluysa aşan tutar reddedilir). Plan tutarı varsa üst sınır = plan tutarı. | Aşan tutar kaydedilmez; sınır doluyken sınırsız yok. Mutlak rakam önerilmez (TBK indirim riski, DOĞRULANMADI). |
| R-07 | Kiracıya ceza: **öneri** — ceza kaydında "ihlal eden" (malik/kiracı/misafir) ve "muhatap daire" ayrı tutulur. Tahakkuk muhatabı varsayılan olarak **maliktir** (yönetim planı malikleri bağlar); ihlal kiracıdansa kiracıya ve malike yazılı bildirim gider, malik rücu hakkını kendi kira ilişkisinde kullanır. Kiracıya doğrudan tahakkuk yalnız ayar açıkken ve plan hükmü varsa. KMK'da kiracının uyma yükümü (m.18 ile ilgili, DOĞRULANMADI) ve cezai şartın kiracıyı bağlayıp bağlamayacağı **DOĞRULANMADI**; S-Y09. Mevcut ürün kuralı "kiracı yalnız anaparadan sorumlu" ile uyumludur. | Kiracı ihlalinde varsayılan tahakkuk maliktedir; malike bildirim zorunlu; doğrudan kiracıya tahakkuk ayar kapalıyken engellenir. |
| R-08 | Sessiz para işlemi yok: tahakkuk yönetici onayı ister; AI ceza kararı/tahakkuku yapmaz, yalnız taslak yazar. | Onay olmadan kalem oluşmaz. |
| R-09 | Sıra: ayar `uyariZorunlu` (varsayılan AÇIK): ceza kararından önce en az bir uyarı kaydı olmalı; ilk ihlalde yönetici gerekçeyle atlayabilir (iz). | Uyarısız ceza ayar açıkken reddedilir; atlama gerekçe + `DenetimIzi`. |
| R-10 | Mahsup: `CEZAI_SART` en sonda; tazminat işlemez; ödeme önce aidat/avans, tazminat, sonra ihlal bedeli. | `bakiyeHesapla` ceza kalemini ayrı satır döner; kısmi ödeme önce diğer kalemlere gider; ceza kalemine gecikme tazminatı 0. |
| R-11 | İtiraz açıkken (sonuçlanmadan) icra/hukuk aktarımı yok; sonuç `KESINLESTI` olmadan aktarım yok. | Aktarım butonu pasif. |
| R-12 | İptal = ters kayıt; silme yok; onaylı döneme düzeltme açık döneme ters+yeni fiş (ONAY-25/26). | Silme yok; iptal sonrası bakiye düşer. |
| R-13 | "İdari para cezası" terimi yalnız bilgi metnindeki sabit cümlede. | Başlık/menü/kalem adı/e-posta konusunda geçmez (metin testi/grep). |
| R-14 | Hizmet kısıtlama yok. | Kod/ekranda ilgili alan veya eylem yok. |
| R-15 | Pano ilanı / borçlu listesi üretilmez; ihlal listesi yalnız yönetici ve ilgili daire içindir. | Herkese açık liste/çıktı yok. |
| R-16 | Yargı yolu bilgisi dayanak olsa da olmasa da gösterilir (4.1-a/b). | Dayanaklı satırda "yargı yolu açık" etiketi vardır. |
| R-17 | Cezai şart kalemi ve ayarı modül açık değilse görünmez; modül açılışı yönetici kararıdır, dayanak zorunluluğu **yoktur** (ONAY-59). Dayanaksız ilk ceza girişinde yönetici ek uyarı onaylar ("Bu ceza dayanaksız; iptal edilebilir"). | Modül dayanaksız açılabilir; dayanaksız ilk kayıtta onay kutusu zorunlu. |
| R-18 | Kayıt ve bildirimlerde gerçek ad yok, daire kodu var; AI'ya ad/foto gitmez. | AI girdisinde ad/foto bulunmaz. |

## 6. KVKK

- Veri sorumlusu site yönetimi; SiteZeka veri işleyen (mevcut sözleşme çerçevesi). İhlal kaydı, foto, tanık ve ceza kararı **kişisel veri**dir; hukuki sebep: meşru menfaat ve hakkın tesisi/kullanılması (KVKK m.5; madde DOĞRULANMADI). Aydınlatma metnine "kural ihlali kaydı" amacı eklenir (kvkk/aydinlatma-metni.md; ayrı iş).
- Foto/video: yalnız ihlali gösteren çerçeve; yüz/plaka/başka kişi varsa maskeleme uyarısı; sakin portalında foto gösterilmez (yalnız yönetici ve avukat). Kamera kaydı kapsam dışı.
- Tanık: kimlik bilgisi minimum; ad/soyad şifreli veya yalnız "tanık sayısı" + gerektiğinde yönetici/avukat erişimi. Tanık, ihlal edene gösterilmez (adı portalda yok).
- Saklama (ONAY-59 çerçevesi): ihlal dosyası **kapanış (kesinleşme/iptal/sonuç) + 2 yıl**; sonra foto silinir, kayıt maskelenir/anonimleşir (daire kodu, kişi ve açıklama kaldırılır); tahakkuk muhasebe kaydı ayrı süre (10 yıl; mevcut finansal kayıt kuralı). İmha logu tutulur.
- Portalda kim neyi görür: ilgili daire sakini (malik, aktif kiracı) yalnız **kendi** dairesinin ihlal/ceza kaydı: tür, tarih, yer, tutar, dayanak türü, bilgi metni, itiraz durumu, tutanak özeti; foto ve tanık yok. Diğer sakinler hiçbir şey görmez. Yönetici ve yetkili kullanıcı tümünü; avukat atanmış dosyayı görür. Kiracı ihlalinde malik de bildirimi görür (R-07).
- Başka kişilere ifşa yok; WhatsApp grubu/pano çıktısı üretilmez. SMS'te tutar/ihlal yok.

## 7. Test senaryoları

| # | Girdi | Beklenen çıktı | Kural |
|---|---|---|---|
| T-01 | Dayanak türü `KAT_MALIKLERI_KURULU_KARARI`, tutar 500,00 TL, tutanak var | Kayıt oluşur; bildirimde ve portal satırında 4.1-b metni; "dayanak yok" etiketi | R-01 |
| T-02 | Dayanak `YONETIM_PLANI_MADDESI`, madde "12", tutar 500,00 TL | Bildirim 4.1-a metni; "Yargı yolu açık" etiketi; 4.1-b yok | R-01, R-16 |
| T-03 | Dayanak `YONETIM_PLANI_MADDESI`, madde boş | Kayıt reddedilir (madde no zorunlu) | R-02 |
| T-04 | Aynı ihlal kaydına ikinci ceza (ilk aktif) | İkinci kayıt reddedilir | R-03 |
| T-05 | Aynı ihlal; ilk ceza `IPTAL`, ikinci karar | İkinci karar kabul edilir | R-03 |
| T-06 | Tutanak no boş | Ceza kararı reddedilir | R-04 |
| T-07 | `cezaUstSinirKurus` = 100000 (1.000,00 TL); tutar 1.000,01 TL | Reddedilir; 1.000,00 kabul | R-06 |
| T-08 | Daire: aidat borcu 1.000,00 TL (vadesi geçmiş), ceza 300,00 TL; ödeme 1.000,00 TL | Ödeme aidata gider; ceza 300,00 açık kalır | R-10 |
| T-09 | Ceza 300,00 TL; vadesi 60 gün geçti | Tazminat 0,00; ceza kalemi ayrı satır | R-10 |
| T-10 | Ödeme 1.200,00 TL; borç: aidat 1.000,00 + tazminat 50,00 + ceza 300,00 | Aidat 1.000 + tazminat 50 kapanır; ceza 150,00 açık | R-10 |
| T-11 | Kiracı kaynaklı ihlal, varsayılan ayar | Tahakkuk malik dairesinde; kiracı ve malike bildirim; kiracıya doğrudan tahakkuk engellenir | R-07 |
| T-12 | İtiraz kaydı açık; "icraya aktar" | Eylem pasif/hata | R-11 |
| T-13 | Tahakkuk sonrası iptal | Ters kayıt; bakiye eski; kayıt silinmez; `DenetimIzi` satırı | R-12 |
| T-14 | Bildirim başlığı/kalem adı kontrolü | "idari para cezası" yalnız sabit bilgi cümlesinde | R-13 |
| T-15 | Uyarısız ceza, `uyariZorunlu` açık | Reddedilir; gerekçeli atlama ile kabul + iz | R-09 |
| T-16 | Aidat gecikmesi için ceza açma denemesi | Reddedilir (tür yok) | R-05 |
| T-17 | Dayanaksız ilk ceza girişi, onay kutusu işaretsiz | Kayıt engellenir | R-17 |
| T-18 | Sakin portalı: başka dairenin ihlali | Görünmez; kendi dairesi: foto/tanık yok | Bölüm 6 |

## 8. Avukata ek sorular (G bölümüne eklendi: S-Y09..S-Y11)

- S-Y09 ⭐: Cezai şart yönetim planında yer alsa da ihlali yapan **kiracı** ise muhatap kim; plan kiracıyı bağlar mı, malike tahakkuk ve rücu doğru mu (KMK m.18 ve ilgili hükümler)?
- S-Y10 ⭐: Yönetim planında dayanak olmadan kurul/yönetim kararıyla cezai şart tahakkuku **bilgi metniyle birlikte** sunulursa hukuki sorumluluk (haksız fiil, tazminat) doğar mı; metin yeterli koruma sağlar mı; dayanaksız tutarın borç bakiyesinde gösterilmesi riski?
- S-Y11: İtiraz/dava süresi ve "iptal" kavramı: bilgi metnindeki "kararın iptali için dava açabilir" ifadesi doğru mu (KMK m.33 süreleri mi, genel hükümler mi); metin ifadesi önerisi?

## 9. Onay maddeleri (Müdür'e)

- Kalem adı "Cezai şart (kural ihlali bedeli)", `KalemKodu.CEZAI_SART` (şema değişikliği ve backend onayı).
- R-07 kiracı varsayılanı (malik muhatap).
- R-06 tutar üst sınırı ayarı varsayılan boş mu, zorunlu mu?
- R-09 `uyariZorunlu` varsayılan AÇIK.
- İtiraz süresi gün sayısı ayarı (öneri 15 gün; dayanak yok, sözleşme kolaylığı; DOĞRULANMADI).
