TASLAK — AVUKAT ONAYI BEKLİYOR

# Ayar Metni — Kısmi Ödemenin Mahsup Sırası (S-H06)

Kullanım: Ayarlar ekranında "Ödeme mahsup sırası" bölümünün metni (UX bağlamı yerleştirir). Kural kartı: `kurallar.md` K-07. Yalnız belge; kod yok.

## Ekranda gösterilecek metin

**Kısmi ödeme nasıl dağıtılsın?**
Bir daire borcunun bir kısmını ödediğinde, ödemenin önce gecikme tazminatına mı yoksa ana paraya mı sayılacağını burada seçersiniz.

( ● ) **Önce gecikme tazminatına, sonra ana paraya (önerilen varsayılan)**
Ödeme önce o kalemin işlemiş gecikme tazminatını, kalan tutar ana parayı kapatır. Ödeme birden çok döneme aitse önce en eski dönem kapanır.

( ○ ) **Doğrudan ana paradan düş**
Ödeme önce ana paraya sayılır; gecikme tazminatı kalan ana para üzerinden işlemeye ve ayrıca açık kalmaya devam eder. Ödeme birden çok döneme aitse önce en eski dönem kapanır.

( ○ ) **Yönetim planında farklı düzenleme var** (not alanı açılır)
Yönetim planının ilgili maddesini yazın; sistem yukarıdaki iki seçenekten hangisine karşılık geldiğini sizin seçiminizle uygular. Tamamen farklı bir sıra için avukata danışın.

> **Net bilgi için yönetim planına bakın.** Kanun varsayılan sırayı gösterir; yönetim planı veya kat malikleri kurulu kararı farklı bir sıra belirleyebilir. Yönetim planınızda mahsup/ödeme sırası hükmü varsa, o hükme uygun seçeneği işaretleyin.

Ödemeyi yapan kişi ödeme sırasında hangi borca/kaleme saymak istediğini açıkça belirtmişse, bu beyan seçilen ayardan **önce** uygulanır (ödemede "belirleme" alanı).

## İlgili madde metinleri (açılır "Mevzuat" kutusu)

**TBK m.100 — faiz ve giderlerin ödenmesi sırası**
Metnin özü: Borçlu, ana borcun yanında faiz ve giderleri de ödemekle yükümlü ise yaptığı ödeme, aksine bir anlaşma veya belirleme yoksa, önce giderlere, sonra faize, en sonunda ana paraya sayılır.
*Durum: DOĞRULANMADI. Madde numarası ve metin birincil kaynaktan (mevzuat.gov.tr, 6098 sayılı Kanun) okunmadı; yukarıdaki cümle hafızadan özettir, tırnak içinde alıntı değildir.*

**TBK m.101 — birden çok borç varsa ödemenin hangisine sayılacağı**
Metnin özü: Borçlu ödeme sırasında hangi borca saydığını belirtebilir; belirtmezse kanundaki ölçütler (muaccel, teminatsız, daha ağır, en eski borç gibi) uygulanır.
*Durum: DOĞRULANMADI (madde no ve ölçütlerin sırası).*

**KMK m.20 — gecikme tazminatı**
Metnin özü: Kat maliki, ortak gider ve avans paylarını ödemekte geciktiği günler için aylık yüzde beş gecikme tazminatı öder.
*Durum: DOĞRULANMADI (güncel metin ve 7579 değişikliği). Bkz. K-01, S-H01.*

**Önemli not:** Gecikme tazminatının TBK m.100'deki "faiz" sayılıp sayılmadığı tartışmalıdır (DOĞRULANMADI, S-H06). Bu yüzden "tazminata önce" seçeneği **TBK m.100'ün kıyasen uygulanması yorumuna** dayanır; kesin kanun hükmü olarak sunulmaz.

## Seçeneklerin sonucu (örnek, sahte sayı; ekranda "örnekle gör" bağlantısı)
Ana para 1.000,00 ₺, işlemiş tazminat 150,00 ₺, ödeme 400,00 ₺:

| Seçenek | Tazminattan kapanan | Anaparadan kapanan | Kalan |
|---|---|---|---|
| Önce tazminat | 150,00 ₺ | 250,00 ₺ | Ana para 750,00 ₺, tazminat 0,00 ₺ |
| Önce ana para | 0,00 ₺ | 400,00 ₺ | Ana para 600,00 ₺, tazminat 150,00 ₺ (+ işlemeye devam) |

Kalan ana paraya tazminat işlemeye devam ettiğinden iki yolun toplamı zamanla ayrışır. Ekran bunu, seçim değişikliğinin **geçmiş ödemeleri değiştirmediğini** (yalnız yeni ödemelerden itibaren geçerli olduğunu) belirtmelidir.

## Teknik karşılık (UX/backend bağlamı için)
- `tazminatSirasi`: `TAZMINAT_ONCE` (varsayılan) | `ANAPARA_ONCE`
- `mahsupSirasi`: `ESKI_BORC_ONCE` (varsayılan) | `KALEM_SIRASI` (ayrı bir ayar satırı; metni: "Birden çok kalem varsa önce en eski vadeli kalem / kalem sırası")
- Üçüncü radyo ("yönetim planında farklı") yalnızca `yonetimPlaniNotu` metin alanı + yukarıdaki iki değerden biri; serbest sıra desteklenmez.
- Ayar değişikliği `DenetimIzi`'ne yazılır, geçmiş mahsupları yeniden hesaplamaz (kayıt silinmez kuralı).
- Test: iki seçenekle aynı ödeme, bakiyenin kuruşu tutuyor; ödemede belirleme ayardan önce uygulanıyor.

## Avukata sorular
S-H06 (güncellendi, `avukat-sorulari.md`): tazminatın TBK m.100'de "faiz" sayılması; yönetim planı hükmünün kanun sırasına üstünlüğü; ürün ayar metninin yeterliliği.
