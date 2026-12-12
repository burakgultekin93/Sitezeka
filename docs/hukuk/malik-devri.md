TASLAK — AVUKAT ONAYI BEKLİYOR

# MD-1 — Malik / kiracı değişiminde borç ve cari devri: kural seti ve test senaryoları

Hazırlayan: hukuk ajanı (taslak). Son onay: avukat Burak Gültekin. Bu belge kesin hukuki görüş değildir.
Ürün spec'i: `docs/spec/malik-devri.md`. Numaralandırma: kural kartları MD-K01.., test senaryoları MD-T01.. (HS/K-xx düzenine uyar).

## 0. Kaynak durumu (dürüst not)

- KMK m.20 (giderlere katılma, avans, gecikme tazminatı) ve m.22 (gider borcunu ödememe, kanuni ipotek) konusu bu görevde
  yalnızca kısa ikincil kaynaktan (alomaliye.com 634 sayılı Kanun metin kopyası, 22-05-2026 tarihli) kontrol edildi; metin bozuk
  çıktığı için **devirde yeni/eski malik sorumluluğuna ilişkin hüküm (varsa fıkra no ile) okunamadı: DOĞRULANMADI.**
  Birincil kaynak: mevzuat.gov.tr (634 sayılı KMK). Önceki kayıt: `kurallar.md` K-10 ve K-28 (aynı belirsizlik).
- Bulunan tek Yargıtay referansı ikincil (blog/haber) ve devir konusunu doğrudan ele almıyor; bu belgede **içtihat atfı yapılmadı**.
  Avukat, UYAP/Yargıtay içtihat veritabanından devir sonrası sorumluluk kararlarını (esas/karar no, tarih) eklemelidir. DOĞRULANMADI.
- "Hafızadan" yazılan her hüküm aşağıda DOĞRULANMADI işaretlidir; yazılım varsayılanları bu yüzden **koruyucu** seçilmiştir
  (sorumluluğu kaldırmayan, kayıt silmeyen, para hareketi yapmayan).

## 1. Temel tasarım ilkesi: "devir" = takip sorumlusu atama, ibra değil

Ürün içindeki "Devret" işlemi, borç kalemlerinin **site içi takibinde** hangi malikin carisinde izleneceğini belirler.
Yönetici bu işlemle eski malikin borçtan kurtulduğuna (ibra) veya yeni malikin hukuken borcu üstlendiğine dair bir hüküm kurmaz.
Borcu hukuken üstlenme/nakil (TBK borcun üstlenilmesi; madde no DOĞRULANMADI, alacaklı olarak site/kat malikleri kurulunun onayı gerekebilir)
ayrı bir hukuki işlemdir; belge bunu yalnızca **beyan** olarak kaydeder. Belgede varsayılan cümle: "Bu tutanak eski malikin sorumluluğunu
kaldırmaz; aksi yönde yazılı yönetim/kurul kararı yoksa devredilen kalemler için eski malikin sorumluluğu saklıdır."

## 2. Kural kartları

### MD-K01 — Devir öncesi doğmuş borçtan sorumluluk (soru 1)
| Alan | İçerik |
|---|---|
| Kural | Devir tarihinden önce doğan aidat/gider/avans borcu, sistemde **varsayılan olarak eski malikin carisinde** kalır. Yeni malike geçen kalem yalnızca yönetici tarafından **kalem bazında seçilerek** ve devralan/devreden beyanı kaydıyla geçer. Seçim yoksa hiçbir kalem geçmez. |
| Mevzuat | KMK m.20 (ortak gider ve avans payı malikin borcudur) ve m.22 (borç ödenmemesi, kanuni ipotek): atıf DOĞRULANMADI. Yeni malikin devir öncesi borçtan müteselsil/ayrı sorumluluğu: **DOĞRULANMADI** (iki yaklaşım bilinmektedir: (a) borç şahsidir, doğduğu tarihteki malike aittir, yeni malik açık üstlenme olmadıkça sorumlu değildir; (b) ortak gider alacağı bağımsız bölüme bağlı olduğu için kanuni ipotek ve/veya müteselsil sorumluluk yeni malike karşı da ileri sürülebilir. Hangisinin güncel Yargıtay uygulaması olduğu doğrulanmadı.) |
| Yazılım karşılığı | Girdi: devir tarihi, eski malik, yeni malik, seçilen kalem kimlikleri. Çıktı: seçilen kalemler eski malik carisinden "devredildi" ile kapanır, yeni malik carisinde aynı tutar/vade ile açılır (MD-K07). Seçilmeyenler eski malik carisinde açık kalır. Sorumluluğu "kaldıran" alan yoktur; yalnız `takipCarisi` değişir. |
| İstisna | (1) Kanuni ipotek/icra riski: belge, yeni malik sorumluluğunun "saklı" olduğunu yazar (kaldırmaz, öne de sürmez). (2) Yönetim planında devir sorumluluğu hükmü varsa yönetici uyarı görür (plan metni sistemde tutulmuyor; kontrol yöneticide). |
| Durum | TASLAK (varsayılan koruyucu; sorumluluk analizi DOĞRULANMADI) |

### MD-K02 — Gecikme tazminatı devirde (soru 2)
| Alan | İçerik |
|---|---|
| Kural | Tazminat anaparaya bağlıdır; tek başına devredilemez. (a) Anapara devredilirse **devir tarihine kadar birikmiş tazminat** ayrı satır ("devir öncesi tazminat", sabit tutar) olarak anapara ile birlikte seçilebilir; **varsayılan kutu: anaparayı izler (işaretli)**, yönetici kaldırabilir. (b) Tazminat eski malikte kalırsa sabit satır olarak eski carisinde durur, **işlemez** (üzerinde anapara yok). (c) Devir sonrası tazminat: devredilen anapara için **yeni malik carisinde, aynı vade tarihinden** gün bazlı işlemeye devam eder (HS-02 yöntemi; aylık %5 ÷ 30 × gün, ROUND_HALF_UP, basit). Devir tarihinde dondurulmuş tazminata faiz işletilmez. |
| Mevzuat | KMK m.20 "geciktiği günler için aylık %5" (güncel metin DOĞRULANMADI, bkz. K-02/K-03); faize faiz yasağı için TBK m.121 (DOĞRULANMADI). Devirde tazminatın kime ait olduğu: DOĞRULANMADI. |
| Yazılım karşılığı | `devirOncesiTazminat = tazminat(anapara, vade, devirTarihi)` (mevcut `hesap` fonksiyonu, yeni formül yok). Anapara yeni cari: vade korunur; bakiye anındaki toplam tazminat = (devir öncesi sabit satır, yeni malikte ise) + (devir sonrası gün × günlük). Toplam, vade→bugün tek parça hesapla aynı çıkmalıdır (MD-T04 doğrular). |
| İstisna | Tazminat kutusu anapara kutusu işaretsizken işaretlenemez (engel). Kiracı carisine tazminat geçmez (MD-K04). |
| Durum | TASLAK |

### MD-K03 — Avans / alacak (fazla ödeme) bakiyesi (soru 3)
| Alan | İçerik |
|---|---|
| Kural | Eski malikin fazla ödemesi/avansı **eski malikte kalır**. Yeni malike geçişi yalnızca eski malikin **açık yazılı beyanı** ve yöneticinin kaydıyla yapılır (ayrı "alacak devri" satırı, belgede ayrı imza). İade ayrı bir ödeme işlemidir (yönetici onayıyla; sessiz iade yok). Eski malikin alacağı, yeni malikin borcuna **otomatik mahsup edilmez** (HS-24 / "sessiz para işlemi yok"). |
| Mevzuat | Sözleşmesel (alacağın devri, TBK m.183 vd.; madde no DOĞRULANMADI). Fazla ödemenin akıbeti için KMK hükmü bilinmiyor: DOĞRULANMADI. |
| Yazılım karşılığı | Mahsup motoru **cari bazlı** çalışır; bir carinin alacağı başka caride borç kapatmaz. `bakiyeHesapla` daire toplamı hâlâ net gösterebilir; ancak "tahsil edilecek tutar" cari bazlıdır (spec §6, backend ONAY). |
| İstisna | Eski malik carisi pasifleştirilirken alacak varsa kapanış engellenir; ya iade ya devir ya "beklemede" notu gerekir. |
| Durum | TASLAK |

### MD-K04 — Kiracı değişimi (soru 4)
| Alan | İçerik |
|---|---|
| Kural | Kiracı yalnız **anaparadan** sorumludur (CLAUDE.md §2/10, K-28). Eski kiracı çıkınca açık anapara (a) eski kiracı carisinde kalır (varsayılan) veya (b) yönetici seçimiyle yeni kiracıya geçer **yalnızca yeni kiracının açık beyanı** varsa. **Gecikme tazminatı kiracı carisine hiç yazılmaz/geçmez**; malik carisinde izlenir. Kiracı sorumluluğu kira bedeliyle/oturma süresiyle sınırlı olabilir (K-28, madde no DOĞRULANMADI); devredilen toplam, sistemin bildiği kira bedelini aşarsa uyarı (engel değil). Kiracının ödemesi "malik adına ödeme" olarak işlenir ve malik borcundan düşer. |
| Mevzuat | KMK m.22 (kiracı hükmü numarası çelişkili: DOĞRULANMADI), Yargıtay 20. HD 2016/1981 E., 2017/3785 K. (ikincil blog atfı; birincil doğrulanmadı: DOĞRULANMADI — "kiracı, kira miktarı kadar malikle müteselsil sorumlu" şeklinde aktarılıyor). |
| Yazılım karşılığı | Devret sihirbazı "kiracı" modunda tazminat kutusunu devre dışı bırakır; yeni kiracı seçili anapara kalemlerinin yalnızca anapara kısmını alır. |
| İstisna | Kiracı yoksa/boşsa (malik oturuyor) mod gösterilmez. |
| Durum | TASLAK |

### MD-K05 — Devir belgesinin adı ve içeriği (soru 5)
| Alan | İçerik |
|---|---|
| Kural | Belge **"Malik Değişimi Cari Devir Tutanağı"** (kiracıda: "Kiracı Değişimi Cari Devir Tutanağı") olarak adlandırılır. **"Makbuz" denmez**: makbuz yalnız para tahsilinde düzenlenir (K-29). Aynı gün tahsilat da yapıldıysa o tahsilat için ayrı "Tahsilat Makbuzu" kesilir; tutanağa yalnızca referans verilir. |
| İçerik (zorunlu) | Site adı, logo, tam IBAN (bkz. MD-K08 veri notu); daire kodu; devreden malik (ad), devralan malik (ad); devir tarihi ve düzenleme tarihi; devredilen kalemler tablosu (dönem, kalem, vade, anapara, devir öncesi tazminat, toplam); **kalan (devredilmeyen) kalemler** tablosu (eski malik carisinde kalan); alacak/avans satırı (varsa); toplamlar; beyan cümleleri (§4); imza alanları (devreden, devralan, yönetici). |
| Mevzuat | K-29 makbuz/ihtar; imzalı belgenin damga vergisi durumu DOĞRULANMADI (avukat/mali müşavir). |
| Yazılım karşılığı | `docx`/yazdırılabilir HTML (mevcut altyapı). Başlıkta `TASLAK — AVUKAT ONAYI BEKLİYOR` (ONAY ile ürün varsayılanı olsa da taslak başlıklıdır). Tutanak numarası: ardışık, silinmez; iptal = "İPTAL" damgası + yeni belge. |
| Durum | TASLAK; metin için `docs/hukuk/sablonlar/malik-devir-tutanagi.md` (bu görevde yazılmadı, kural onayından sonra) |

### MD-K06 — KVKK: eski/yeni malik verisi (soru 6)
| Alan | İçerik |
|---|---|
| Kural | (a) Eski malikin kişisel kaydı, devirden sonra silinmez; ONAY-27 S-15 (kişisel kayıt 10 yıl) ve borç/cari kaydı ile **aynı süre**ye bağlanır; süre devir tarihinden değil, **son hareket/borç kapanışından** itibaren işler (borç sürüyorsa süre başlamaz). (b) Yeni malik, **yalnızca kendi carisine devredilen kalemleri** (dönem, tutar, vade) görür; eski malikin kalan borçlarını, tahsilat geçmişini, iletişim bilgisini, avansını görmez. Sakin portalı yeni malikte devir tarihinden önceki döneme ait başka kalem göstermez. (c) Devir tutanağı iki tarafın kimliğini birlikte içerir: çıktısı yalnız iki tarafa ve yöneticiye verilir; "kalan kalemler" tablosu devralana verilen nüshada **gizlenir** (yalnız devreden + yönetici nüshası tam). (d) Aydınlatma: devir işlemi, veri sorumlusu (site yönetimi) için hukuki yükümlülük/meşru menfaat/sözleşme; açık rıza gerekmez (KVKK m.5/2, madde no DOĞRULANMADI). (e) Ödenmemiş borç eski malikten yeni malike "açıklanır" ise, devreden malikin rızası/beyanı tutanakta aranır. |
| Mevzuat | 6698 KVKK m.4 (ilkeler), m.5 (işleme şartları), m.7 (imha) — madde numaraları `skill kvkk`/mevzuat.gov.tr ile teyide muhtaç: DOĞRULANMADI. ONAY-27 S-15..S-21 (proje kararı). |
| Yazılım karşılığı | Rol/izin: sakin görünümü `cariId` filtreli; belge nüshası `nusha: DEVREDEN | DEVRALAN | YONETICI`. Eski malik carisi "eski malik" sekmesinde saklanır, yeni malik portalında görünmez. |
| İstisna | Yasal talep/icra: yönetici ve avukat tam görür. |
| Durum | TASLAK |

### MD-K07 — Muhasebe/cari etkisi (soru 7)
| Alan | İçerik |
|---|---|
| Kural | Devirde **muhasebe yevmiye kaydı gerekmez**: daire bazlı alacak hesabı (120) toplamı değişmez; yalnızca **cari alt kırılım** (hangi malik carisinde takip) değişir. Cari düzeyinde kayıt: eski malik carisinde kalem **"DEVIR_CIKIS" ters kaydıyla** kapanır, yeni malik carisinde **"DEVIR_GIRIS" yeni kaydı** (aynı anapara, aynı vade, sabit devir öncesi tazminat ayrı satır) açılır; ikisi aynı `DevirIslem` kimliğine bağlıdır. Silme yok; geri alma = ters + yeni devir (MD-T10). |
| Doğrulama kuralı | Her `DevirIslem` için: Σ(çıkış) = Σ(giriş) (anapara ve tazminat ayrı ayrı); daire toplam bakiyesi işlem öncesi = sonrası (kuruşu kuruşuna). |
| Not | Eğer ileride cari hesaplar muhasebede alt hesap (120.xx) ile tutulursa transfer fişi gerekir; bu görevde gerekmez (ONAY-25/26'ya göre onaylı döneme dokunulmaz, devir **kayıt tarihi açık dönemde** yapılır). |
| Durum | TASLAK |

### MD-K08 — Tam IBAN ve logo (veri minimizasyonu çatışması)
CLAUDE.md §2/5: "tam IBAN hiçbir tabloda tutulmaz, yalnız maske." Burak'ın talebi: makbuz/tutanakta sitenin **tam IBAN'ı**. Bu bir **site/işletme** hesabıdır
(gerçek kişi hesabı değil, ödeme için zaten sakinlere verilen bilgi); yine de karar kaydı gerekir. Öneri: **tam IBAN yalnızca SiteAyar'da, yönetici
tarafından girilen site hesabı için** tutulur (kişi IBAN'ı için kural aynen sürer); demo/seed'de `________`. ONAY-C (spec açık soru 4).

### MD-K09 — Diğer kurallar
1. **Devir tarihi** = yeni malikin sorumluluk başlangıcı (genelde tapu tarihi). Tapu belgesi nüshası/tarihi alanı (sistem belge saklıyorsa) önerilir; belge yoksa uyarı.
2. **Devir gününde aidat:** aidat dönemi (ay) devir tarihine kadarki günlere eski, sonraki günlere yeni malike **bölünmez** (varsayılan): o ayın tahakkuku **vade tarihindeki** malike yazılır (fiş vade tarihinde kesilir, CLAUDE.md §2/10). Gün bazlı pro-rata yalnız yönetim planı dayanağıyla (ayar, varsayılan kapalı). DOĞRULANMADI (uygulama).
3. **Aynı gün devir+tahsilat:** devir tarihi yeni malikin ilk günüdür; devir günü yapılan tahsilatta **ödeyen kişi seçilir** (zorunlu); işlem sırası kayıt zamanı; önizleme sürümü eskiyse (araya tahsilat girdi) yeniden hesap (optimistic kilit).
4. **Kalem kısmen ödenmişse** kalan anapara devredilir; yapılan ödemeler eski malikte kalır (kısmi kalem bölme yok; tek parça "kalan").
5. **Hissedarlı daire:** borç cari kırılımı hisse oranında tutulur; devir yalnız satan hissedarın payına düşen kısmı etkiler (kuruş artığı: kesri büyük, beraberlikte arsa payı büyük, sonra A-1 sırası; mevcut kural). Paylı malikler dış ilişkide müteselsil olabilir (DOĞRULANMADI); sistem bunu iç takipten ayrı tutar.
6. **Onay:** devir yalnız `devir_yap` izniyle; DenetimIzi'ne yazılır.
7. **Geriye dönük devir:** devir tarihi onaylı döneme düşüyorsa ONAY-25/26 kuralları (açık döneme ters+yeni); cari kaydı **kayıt tarihiyle** yazılır, `devirTarihi` alan olarak kalır.

## 3. Yazılım kuralı özeti (girdi → hesap → çıktı)

- Girdi: `daireId`, `devirTarihi`, `eskiKisiId`, `yeniKisiId`, `kalemSecimleri[{tahakkukId, anaparaGec: bool, tazminatGec: bool}]`, `alacakGec: bool + beyanId`, `odeyenKisiId` (aynı gün tahsilat), `beyanMetni`.
- Hesap: her seçili kalem için `kalanAnapara` ve `devirOncesiTazminat(devirTarihi)` (mevcut motor). Hissedarlıda pay dağıtımı (mevcut kuruş artığı).
- Çıktı: `DevirIslem` + `DevirKalem[]` (çıkış/giriş çifti) + `DenetimIzi` + belge (tutanak) + (varsa) hatırlatma.
- İstisna/ret: aynı kalem tekrar devir (zaten devredilmiş → önce geri al), kalem başka cariye ait, tazminat tek başına, devir tarihi yeni malikin `DaireKisi.baslangic` değerinden önce, tahsilat sonrası bayat önizleme.

## 4. Belge beyan cümleleri (taslak, şablonda kullanılacak)

1. "Devreden ve devralan, aşağıdaki kalemlerin devir tarihinden itibaren devralan adına izlenmesini kabul etmiştir." (devredilen varsa)
2. "Bu tutanak, eski malikin ... kalemlerden dolayı sorumluluğunu kaldırmaz; sorumluluk saklıdır." (varsayılan)
3. "Devralan, yukarıdaki devredilen kalemlerin ödenmesini üstlendiğini beyan eder." (yalnız `uzerlenme=EVET` işaretliyse)
4. "Devreden maliğin devir tarihindeki alacak/avansı ... TL'dir; ... (eski malikte kalır / yeni malike devredilir)."
5. "Bu belge tahsilat makbuzu değildir."

## 5. Test senaryoları (backend birebir yazar)

Ortak varsayımlar: Daire `A-5`, arsa payı 1/100 (hissedar senaryosu hariç). Bugün/Hesap tarihi, aksi yazılmadıkça **2026-07-15**. Devir tarihi **2026-06-15**.
Tazminat = anapara × 0,05 ÷ 30 × gün (gün = vade ile hesap tarihi arası takvim günü farkı), ROUND_HALF_UP, kuruşa; basit (HS-02/HS-04 yöntemi).
Ödeme mahsup sırası varsayılan ESKI_BORC_ONCE + TAZMINAT_ONCE. Tutarlar TL, kuruşlu. EM = eski malik, YM = yeni malik.

Başlangıç tablo (T01..T03, T10):
| Kalem | Vade | Anapara |
|---|---|---|
| K1 Nisan aidat | 2026-04-10 | 1.250,50 |
| K2 Mayıs aidat | 2026-05-10 | 1.250,50 |
| K3 Haziran aidat+yakıt | 2026-06-10 | 1.375,75 |
Toplam anapara: 3.876,75. (Bu senaryolarda yalnız **anapara** kontrol edilir; tazminat T04'te.)

### MD-T01 — Kısmi devir (yalnız K3)
- Girdi: devir 2026-06-15, YM=B, seçim: K3 (anapara).
- Beklenen: EM carisi anapara **2.501,00** (K1+K2), YM carisi **1.375,75** (K3, vade 2026-06-10). Daire toplam **3.876,75** (değişmez). Cari kaydı: EM'de K3 `DEVIR_CIKIS`, YM'de K3 `DEVIR_GIRIS`, tutar eşit.
- Gerekçe: MD-K01, MD-K07. Seçilmeyen kalemler eski malikte.

### MD-T02 — Tümü devir
- Girdi: K1+K2+K3 seçili.
- Beklenen: EM anapara **0,00**; YM **3.876,75**; EM carisi (başka alacak/borç yoksa) pasifleşebilir (`kapanis`=devir tarihi); daire toplam **3.876,75**.
- Gerekçe: MD-K01; pasifleşme yalnız bakiye 0 ve alacak yoksa (MD-K03).

### MD-T03 — Hiç devir yok
- Girdi: seçim boş, belge yine üretilebilir ("devredilen kalem: yok").
- Beklenen: EM **3.876,75**, YM **0,00**; YM carisi açılır. Devir tarihinden sonra vadesi gelen yeni tahakkuk (2026-07-10, 1.375,75) **YM carisine** yazılır; EM **3.876,75** değişmez; daire toplamı **5.252,50**.
- Gerekçe: MD-K01, MD-K09/2 (fiş vade tarihindeki malike yazılır).

### MD-T04 — Tazminatlı kalem (üç varyant)
Kalem: anapara **1.000,00**, vade **2026-05-16**; devir 2026-06-15 → 30 gün; hesap tarihi 2026-07-15 → toplam 60 gün.
- Devir tarihine kadar tazminat: 1.000,00 × 0,05 ÷ 30 × 30 = **50,00**.
- **(a) Anapara+tazminat birlikte geçer:** YM'de anapara 1.000,00 (vade 2026-05-16) + sabit "devir öncesi tazminat" 50,00; devir sonrası 30 gün: 50,00. 2026-07-15'te YM toplam = 1.000,00 + 50,00 + 50,00 = **1.100,00**; EM **0,00**. Kontrol: tek parça hesap 60 gün → 1.000×0,05÷30×60 = **100,00** (toplam tazminat 100,00 = 50,00 + 50,00) ✔.
- **(b) Yalnız anapara geçer, tazminat eski malikte kalır:** EM: sabit 50,00 (işlemez, 07-15'te de **50,00**); YM: anapara 1.000,00 + devir sonrası tazminat 50,00 = **1.050,00**. Daire toplam **1.100,00** ✔.
- **(c) Yalnız tazminat seçili, anapara seçili değil:** **reddedilir** (hata kodu `TAZMINAT_TEK_BASINA`).
- Gerekçe: MD-K02. Faize faiz yok (sabit 50,00 üzerine tazminat işlemez).

### MD-T05 — Avanslı eski malik
- Durum: EM'nin vadesi gelmiş borcu yok; fazla ödeme **alacak 750,25**. Devir 2026-06-15, YM=B. Sonra 2026-07-10 aidat **1.375,75** (YM'ye yazılır).
- Varsayılan (alacak devretme işaretsiz): EM carisi **alacak 750,25** (kalır); YM carisi **borç 1.375,75** (açık, EM alacağı **mahsup edilmez**). Daire toplamı (bilgi) net **625,50 borç**, ama "tahsil edilecek (YM)" **1.375,75**.
- Varyant: `alacakGec=true` + beyan kaydı → EM alacak **0,00**, YM alacak 750,25 → YM'nin aidatı otomatik mahsup edilmez; yönetici ayrıca "mahsup et" der (sessiz mahsup yok): YM borcu 1.375,75 − 750,25 = **625,50** yalnız mahsup işlemi sonrası.
- Beyan yoksa `alacakGec` reddedilir (`BEYAN_GEREKLI`).
- Gerekçe: MD-K03, HS-24.

### MD-T06 — Hissedarlı daire (2 maliklerden biri satıyor)
- Daire A-7, malikler: M1 (pay 1/2), M2 (pay 1/2). Kalem: Haziran aidat **1.375,75**, vade 2026-06-10. Cari kırılımı: toplam 1.375,75 / 2 = 687,875 → beraberlikte A-1 sırası: **M1 687,88; M2 687,87**.
- M2 payını Y'ye satar (devir 2026-06-15), kalem seçili.
- Beklenen: M1 **687,88** (değişmez); M2 **0,00**; Y **687,87**; daire toplamı **1.375,75** ✔.
- Seçilmezse: M2 **687,87**, Y **0,00**.
- Gerekçe: MD-K09/5; kuruş artığı kuralı (K-05/mevcut).

### MD-T07 — Kiracı değişimi (yalnız anapara)
- Kalem: aidat anapara **1.250,50**, vade 2026-05-16 (eski kiracı EK'nın dönemi). Devir 2026-06-15; gün = 30. Tazminat (malik carisinde): 1.250,50 × 0,05 ÷ 30 × 30 = 62,525 → **62,53**.
- Hiç devir yok: EK carisi anapara **1.250,50**; malik carisinde tazminat **62,53** (EK'de **0,00 tazminat**).
- Anapara yeni kiracıya (YK, açık beyanla) geçerse: EK **0,00**, YK **1.250,50**; malik carisinde tazminat **62,53** değişmez (07-15'te: 60 gün → 1.250,50×0,05÷30×60 = **125,05**, ROUND_HALF_UP 125,05).
- Tazminat kutusu kiracı modunda **devre dışı**; API'ye `tazminatGec=true` gönderilirse red (`KIRACIYA_TAZMINAT_YOK`).
- Gerekçe: MD-K04, K-28.

### MD-T08 — Aynı gün devir + tahsilat
Kalemler (vade devir günü; tazminat 0): K1 **1.375,75**, K2 **1.250,50**, vade ikisi de 2026-06-15; devir tarihi 2026-06-15.
- **(a)** EM aynı gün **1.000,00** öder (tahsilat devirden önce kayıtlı), sonra devir, seçim: K2. Beklenen: K1 kalan **375,75** (EM'de), K2 **1.250,50** (YM'de). EM ödemesi K2'ye gitmez.
- **(b)** Devir kaydedildikten sonra tarihi 2026-06-15 olan EM ödemesi **1.500,00** girilir (`odeyen=EM`): mahsup yalnız EM carisinde: K1 kapanır (1.375,75), kalan **124,25 EM alacağı**; K2 (YM) **1.250,50** açık kalır, mahsup edilmez.
- **(c)** Önizleme alındıktan sonra araya 1.000,00 tahsilat girerse devir uygulanmadan önce `ONIZLEME_ESKIDI` hatası; yeniden önizleme sonrası (a) sonucu.
- Gerekçe: MD-K09/3, MD-K03.

### MD-T09 — Doğrulama hataları
- Kalem EM carisine ait değil → red. Tutarlar (Σ çıkış ≠ Σ giriş) → motor iç hata (olmamalı; test amaçlı sahte giriş). Devir tarihi YM `baslangic` tarihinden önce → red. Zaten devredilmiş kalem tekrar seçilemez.

### MD-T10 — Geri alma (ters + yeni)
- T01 sonucu geri alınır: YM'deki K3 `GERI_ALMA_CIKIS`, EM'de `GERI_ALMA_GIRIS` (yeni kayıt); önceki kayıtlar silinmez. Sonuç: EM **3.876,75**, YM **0,00**; DenetimIzi'nde 2 işlem. Geri alma yalnız YM carisinde o kalem için sonraki tahsilat yoksa; varsa red (`GERI_ALMA_ODEME_VAR`).

### MD-T11 — Devir sonrası tazminat işleyişi (tek parça uyumu)
- Kalem 1.000,00, vade 2026-05-16, devir 2026-06-15, hesap tarihi 2026-06-15 (devir günü): YM tazminat **50,00** (sabit satır) + devir sonrası **0,00**; toplam 1.050,00. Bir gün sonra (06-16) devir sonrası **1,67** (1.000×0,05÷30 = 1,6667 → 1,67); toplam 1.051,67; tek parça 31 gün = 51,6667 → **51,67** ✔ (sabit 50,00 + 1,67 = 51,67 uyuşur). Not: 61 günlük hesapta ara yuvarlama farkı çıkabilir; test yalnız üç günlük yukarıdaki değerleri kontrol eder; fark ≤ 0,01 olabilir → ONAY (spec açık soru 2).

## 6. ONAY / açık madde listesi (Müdür → Burak)

1. Sorumluluk varsayılanı: eski malik; yeni malikin sorumluluğu saklı; devir = iç takip atama (ibra değil) — onay.
2. Tazminat: anaparayı izler (varsayılan işaretli); sabit satır işlemez; ara yuvarlama farkı ≤ 0,01 kabulü — onay.
3. Avans eski malikte kalır; devri açık beyanla; otomatik mahsup yok — onay.
4. Tam IBAN (yalnız site hesabı) SiteAyar'da; logo dosyası — onay (CLAUDE §2/5 istisnası).
5. Cari bazlı mahsup + hissedar cari kırılımı: `bakiyeHesapla` bugünkü daire bazlı; cari bazlı "tahsil edilecek" için motor değişikliği gerekir — backend ONAY.
6. Avukat doğrulaması: m.20/m.22 devir hükmü, TBK borç nakli, damga vergisi, içtihat numaraları — **DOĞRULANMADI** (İŞ olarak Burak'a).
