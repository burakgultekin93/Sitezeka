// Sayfa yardımı: sayfa yolu -> içerik. "?" düğmesinin yan paneli buradan beslenir.
// Dil: sade Türkçe, yöneticiye hitap eder. `video` yoksa panelde video bölümü hiç görünmez.
export interface YardimIcerik {
  baslik: string;
  /** Bu sayfa ne işe yarar (1-2 cümle) */
  neIseYarar: string;
  /** 3 adımda nasıl */
  adimlar: [string, string, string];
  /** İsteğe bağlı: yalnız gerçek bir video dosyası/bağlantısı varsa doldurun. */
  video?: { kaynak: string; baslik: string };
}

export const YARDIM: Record<string, YardimIcerik> = {
  "/panel": {
    baslik: "Bugün yapılacaklar",
    neIseYarar: "Geciken ödemeleri, yaklaşan yasal işleri, eşleşmeyi bekleyen banka hareketlerini ve eksik faturaları tek ekranda görürsünüz. Önce size iş çıkaranlar, sonra rakamlar gelir.",
    adimlar: ["Üstteki iş kartlarından acil olanı seçin.", "Açılan sayfada işi tamamlayın (ödeme girin, hareketi eşleştirin, fatura ekleyin).", "Panele dönün; tamamlanan iş listeden kaybolur."],
  },
  "/takvim": {
    baslik: "Takvim",
    neIseYarar: "Bakım, fatura ve yasal yükümlülüklerin hangisinin yapıldığını, hangisinin unutulduğunu gösterir.",
    adimlar: ["Eksik olarak işaretli maddeye bakın.", "\"Yapıldı\" düğmesine basıp tarihi ve not alanını doldurun.", "Madde yeşile döner; belge varsa ekleyin."],
  },
  "/daireler": {
    baslik: "Daireler",
    neIseYarar: "Sitedeki tüm daireleri, oturan kişiyi ve güncel borcu bir listede görürsünüz.",
    adimlar: ["Arama kutusuna daire no veya kişi adı yazın.", "\"Gecikmiş\" süzgecini seçerek yalnız borçlu daireleri listeleyin.", "Bir daireye tıklayıp kalem kalem borç durumunu açın."],
  },
  "/cari": {
    baslik: "Cari hesaplar",
    neIseYarar: "Her malik, kiracı ve tedarikçinin ayrı hesabını gösterir. Kime ne borcunuz, kimin size ne borcu var buradan görülür.",
    adimlar: ["Listeden ya da arama kutusundan kişiyi bulun.", "Satıra tıklayıp hesap ekstresini açın.", "Gerekirse ekstreyi yazdırın ya da Excel'e aktarın."],
  },
  "/cari/[id]": {
    baslik: "Hesap ekstresi",
    neIseYarar: "Seçtiğiniz kişi veya firmanın tüm borç ve ödeme hareketlerini tarih sırasıyla gösterir.",
    adimlar: ["Tarih aralığını seçin.", "Satırlardaki borç (turuncu) ve ödeme (yeşil) hareketlerini kontrol edin.", "Ekstreyi yazdırın veya Excel'e aktarın."],
  },
  "/bakiye/[daire]": {
    baslik: "Daire bakiyesi",
    neIseYarar: "Bu dairenin borcunu kalem kalem (aidat, yakıt, gecikme bedeli) ve ödemelerin hangi borca düştüğünü gösterir.",
    adimlar: ["Üstteki kartlardan toplam borcu ve kalemleri okuyun.", "Alttaki dökümde her ödemenin hangi borca düştüğüne bakın.", "Ödeme geldiyse \"Tahsilat gir\" ile kaydedin."],
  },
  "/tahsilat": {
    baslik: "Tahsilat",
    neIseYarar: "Dairenin yaptığı ödemeyi kaydedersiniz. Para en eski borçtan başlayarak düşer; kaydetmeden önce nasıl düşeceğini görürsünüz.",
    adimlar: ["Daireyi, tutarı ve ödeme tarihini girin.", "Önizlemede paranın hangi borçlara düştüğünü kontrol edin.", "Onaylayın; makbuz hazır olur."],
  },
  "/tahsilat/bildirimler": {
    baslik: "Ödeme bildirimleri",
    neIseYarar: "Sakinlerin portaldan \"ödedim\" diye bildirdiği ödemeleri onaylarsınız. Sistem bankada karşılığını arar; siz onaylamadan hiçbir şey kaydedilmez.",
    adimlar: ["Bildirimin yanındaki banka eşleşmesine bakın; gerekirse doğru hareketi seçin.", "\"Onayla\"ya basın, paranın hangi borçlara düşeceğini kontrol edin.", "Onaylayın; makbuz kesilir. Yanlışsa \"Reddet\" deyip nedenini yazın."],
  },
  "/kasa": {
    baslik: "Kasa ve banka",
    neIseYarar: "Sitenin parasının hangi hesapta ne kadar olduğunu gösterir. Hesaplar arası aktarım ve aidat dışı gelirleri de buradan girersiniz.",
    adimlar: ["Hesap bakiyelerine ve dönem hareketlerine bakın.", "Hesaplar arası para aktardıysanız \"Virman\" ile kaydedin.", "Aidat dışı bir gelir varsa \"Gelir ekle\" ile girin."],
  },
  "/banka": {
    baslik: "Banka ekstresi",
    neIseYarar: "Bankadan indirdiğiniz ekstreyi yükleyip hareketleri dairelerle eşleştirirsiniz. Sistem öneri yapar; siz onaylarsınız.",
    adimlar: ["Banka ekstresi dosyanızı yükleyin.", "Önerilen eşleşmeleri gözden geçirin, yanlışı düzeltin.", "Doğru olanları tek seferde onaylayın."],
  },
  "/giderler": {
    baslik: "Giderler",
    neIseYarar: "Faturaları ve ödemeleri bir arada gösterir: neyi ne zaman ödemeniz gerektiğini görürsünüz.",
    adimlar: ["Ödenecek gideri listeden bulun.", "\"Öde\" düğmesine basıp tutarı (kısmi ya da tam) ve tarihi girin.", "Hangi hesaptan ödediğinizi seçip kaydedin."],
  },
  "/ileri-tarihli": {
    baslik: "İleri tarihli borç",
    neIseYarar: "Vadesi henüz gelmemiş borçları daire ve ay bazında görürsünüz. Vadesi gelmeden gecikme bedeli işlemez; tahminler soluk ve \"Tahmin\" etiketiyle ayrı gösterilir.",
    adimlar: ["Blok, kalem ya da tahmin süzgecini seçin.", "Bir dairenin adına tıklayıp ödeme planını açın.", "Planı yazdırın ya da Excel'e aktarın."],
  },
  "/talimat": {
    baslik: "Ödeme talimatı",
    neIseYarar: "Ay sonunda ödenecek faturaları ve maaşları tek listede toplarsınız. Listeyi yazdırıp ya da Excel'e alıp bankada kendiniz ödersiniz; sistem bankaya para göndermez.",
    adimlar: ["\"Yeni talimat\" ile ödenecekleri seçin.", "Listeyi yazdırın ya da Excel'e aktarın, ödemeyi bankada yapın.", "Ödemeyi yaptıktan sonra \"Ödendi\" deyip muhasebe kaydını onaylayın."],
  },
  "/talimat/yeni": {
    baslik: "Yeni ödeme talimatı",
    neIseYarar: "Türü seçer, ödenecek kalemleri işaretler ve hangi hesaptan ödeyeceğinizi belirlersiniz. Kaydedince taslak oluşur; para hareketi olmaz.",
    adimlar: ["Tedarikçi, personel ya da karışık türünü seçin.", "Ödenecekleri işaretleyin; gerekirse tutarı düşürün.", "Banka hesabını seçip taslağı kaydedin."],
  },
  "/talimat/[id]": {
    baslik: "Ödeme talimatı detayı",
    neIseYarar: "Talimattaki satırları, uyarıları ve toplamı görürsünüz. IBAN ekranda maskeli, çıktıda boş bırakılır.",
    adimlar: ["Satırları ve uyarıları kontrol edin.", "Yazdırın ya da Excel'e aktarın; ödemeyi bankada yapın.", "\"Ödendi\" ile muhasebe kaydını önizleyip onaylayın; vazgeçerseniz gerekçeyle iptal edin."],
  },
  "/faturalar": {
    baslik: "Faturalar",
    neIseYarar: "Fatura fotoğrafını yüklersiniz; sistem alanları okur, siz kontrol edip dairelere dağıtırsınız.",
    adimlar: ["Fatura fotoğrafını ya da dosyasını yükleyin.", "Okunan tutar, tarih ve firma bilgisini kontrol edin; yanlışı düzeltin.", "Onaylayıp dairelere dağıtın."],
  },
  "/borclandir": {
    baslik: "Borçlandır",
    neIseYarar: "Daire hesaplarına aidat ve diğer borçları yazarsınız. Her adımda ne olacağı gösterilir; uyguladığınız her şey geri alınabilir.",
    adimlar: ["Borç türünü, dönemi ve son ödeme tarihini seçin.", "Önizlemede her dairenin tutarını kontrol edin.", "Onaylayın; gerekirse geçmişten geri alın."],
  },
  "/sayac": {
    baslik: "Sayaç ve yakıt",
    neIseYarar: "Daire sayaç okumalarını girer, yakıt faturasını daireler arasında paylaştırırsınız. Onaylamadan borç yazılmaz.",
    adimlar: ["Dönemi seçip okumaları girin ya da Excel'den alın.", "Önizlemede her dairenin payını kontrol edin.", "Onaylayınca paylar borç olarak yazılır."],
  },
  "/raporlar": {
    baslik: "Raporlar",
    neIseYarar: "Mizan, gelir-gider, bilanço gibi raporları dönem seçerek alırsınız. Rakamlar defterden gelir, elle girilmez.",
    adimlar: ["Listeden raporu seçin.", "Dönemi belirleyin (bu ay, geçen ay, özel tarih).", "Excel'e aktarın ya da yazdırın."],
  },
  "/raporlar/[tur]": {
    baslik: "Rapor",
    neIseYarar: "Seçtiğiniz raporu dönem için gösterir. Toplamlar defterle karşılaştırılır; fark varsa uyarı çıkar.",
    adimlar: ["Üstten dönemi seçin.", "Tabloyu ve toplam satırını kontrol edin.", "Excel'e aktarın ya da yazdırın."],
  },
  "/hukuk/bilgi-bankasi": {
    baslik: "Hukuk bilgi bankası",
    neIseYarar: "Aidat, genel kurul, icra ve kişisel veri konularında sade özetler. Hukuki görüş değildir; her maddede ne zaman avukata gidileceği yazılıdır.",
    adimlar: ["Üstten kategori seçin ya da aradığınız sözcüğü yazın.", "Maddeyi açıp özetini okuyun.", "Sarı ya da kırmızı kutu varsa işlem yapmadan önce avukata danışın."],
  },
  "/hukuk/bilgi-bankasi/[slug]": {
    baslik: "Bilgi bankası maddesi",
    neIseYarar: "Seçtiğiniz konunun sade anlatımı. “Kaynağı kontrol edin” rozeti, madde numaralarını resmî kaynaktan doğrulamanız gerektiğini gösterir.",
    adimlar: ["Metni okuyun.", "En alttaki hukuki destek notuna bakın.", "Emin değilseniz hukuki destek alın."],
  },
  "/hukuk/icra-dosyalari": {
    baslik: "İcra dosyaları",
    neIseYarar: "Avukata verdiğiniz icra dosyalarını, hangi avukatta olduğunu ve kalan borcu görürsünüz. Kalan borç her gün borç kayıtlarından yeniden hesaplanır.",
    adimlar: ["Üstten avukata ya da duruma göre süzün.", "Yeni dosya için Yeni icra dosyası düğmesini kullanın.", "Kapanan dosyayı Düzenle ile kapatın ve nedenini yazın."],
  },
  "/hukuk/adres-etiketi": {
    baslik: "Adres etiketi",
    neIseYarar: "Mektup göndereceğiniz dairelerin sahipleri için A4 etiket sayfası hazırlar. Etikete yalnız ad ve adres basılır; borç tutarı basılmaz.",
    adimlar: ["Daireleri seçin (tümü, blok, borçlular ya da tek tek).", "Önizlemeyi kontrol edin; adresi eksik daireler listelenir.", "Yazdır düğmesine basın; kâğıt boyutu A4, ölçek %100 olsun."],
  },
  "/ay-sonu": {
    baslik: "Ay sonu paketi",
    neIseYarar: "Dönemi kapatmadan önce eksikleri kontrol eder, yönetim kuruluna sunacağınız özet paketi ve yapay zekâ taslağı açıklamayı hazırlar. Hiçbir kayıt oluşturmaz.",
    adimlar: ["Kontrol listesindeki eksikleri Çöz bağlantısıyla giderin (isterseniz yine de devam edebilirsiniz).", "Paketi ve açıklama metnini okuyun, gerekirse düzeltin.", "Paketi indirin; açılan onay penceresinde taslak uyarısını onaylayın."],
  },
  "/hukuk": {
    baslik: "Hukuk işlemleri",
    neIseYarar: "Geciken borçlar için ihtarname hazırlar, dosyaları izlersiniz. Hiçbir belge sizin onayınız olmadan dışarı çıkmaz.",
    adimlar: ["İhtar adayı olan daireleri listeden seçin.", "Hazırlanan taslağı okuyun ve gerekirse düzeltin.", "Avukatınıza gösterip onayladıktan sonra çıktısını alın."],
  },
  "/genel-kurul": {
    baslik: "Genel Kurul",
    neIseYarar: "Toplantı çağrısından karar defterine kadar tüm belgeleri adım adım hazırlar. Yaklaşık 5 dakikada biter.",
    adimlar: ["Toplantı tarihini ve gündemi girin.", "Hazırlanan çağrı ve katılım listesini kontrol edin.", "Toplantıdan sonra kararları işleyip belgeleri indirin."],
  },
  "/iletisim": {
    baslik: "İletişim",
    neIseYarar: "Sakinlere SMS ve e-posta hazırlarsınız. Önce ilk üç alıcının mesajını görürsünüz; siz onaylamadan hiçbir şey gönderilmez.",
    adimlar: ["Kimlere gideceğini ve şablonu seçin.", "Önizlemedeki örnek mesajları okuyun.", "Onaylayıp gönderin ya da bir tarihe zamanlayın."],
  },
  "/asistan": {
    baslik: "AI Asistan",
    neIseYarar: "Sorunuzu yazarsınız; asistan rakamları hesap motorundan alır ve taslak hazırlar. Siz onaylamadan hiçbir işlem yapmaz.",
    adimlar: ["Sorunuzu yazın ya da örneklerden birini seçin.", "Cevabın altındaki kaynak ve \"neden\" açıklamasına bakın.", "Taslağı beğenirseniz kaydedin; beğenmezseniz düzeltin."],
  },
  "/ayarlar/tahsilat": {
    baslik: "Tahsilat ayarları",
    neIseYarar: "Ödemelerin borçlara hangi sırayla düşeceğini ve gecikme bedelinin nasıl hesaplanacağını seçersiniz.",
    adimlar: ["Dağıtım sırasını seçin.", "Gecikme bedeli kuralını belirleyin.", "Kaydedin; yeni kural sonraki ödemelerde geçerli olur."],
  },
  "/ayarlar/yonetim-plani": {
    baslik: "Yönetim planı",
    neIseYarar: "Sitenizin yönetim planında yazan hükümleri işaretlersiniz; sistem bunları ayarlarınızla karşılaştırıp taslak öneriler çıkarır. Siz onaylamadan hiçbir ayar değişmez.",
    adimlar: ["Planı yükleyin ve bildiğiniz alanları işaretleyin.", "Bilmediğiniz alanı boş bırakın; plan sessizse \"Planda yok\" deyin.", "Çıkan önerilerde \"Uygula\" ya da \"Yoksay\" seçin."],
  },
  "/ayarlar/kvkk": {
    baslik: "KVKK",
    neIseYarar: "Kişisel verilerin korunması için hazırlanan tüm metinleri okur, yazdırır ya da PDF olarak kaydedersiniz. ",
    adimlar: ["Soldaki listeden bir metin seçin.", "Metni sağda okuyun; boş alanlar site bilgilerinizle dolacaktır.", "\"Yazdır\" düğmesiyle çıktı alın veya PDF kaydedin."],
  },
  "/giris/kvkk": {
    baslik: "Aydınlatma metni",
    neIseYarar: "Kişisel verilerinizin kim tarafından, ne amaçla ve ne kadar süre işlendiğini anlatan metni okursunuz. Okumak bir onay değildir.",
    adimlar: ["Metni baştan sona okuyun.", "Sorunuz varsa metindeki başvuru yolunu kullanın.", "\"Geri dön\" ile kaldığınız yere dönün."],
  },
  "/giris": {
    baslik: "Giriş",
    neIseYarar: "Telefon numaranıza gelen tek kullanımlık kodla giriş yaparsınız. Şifre gerekmez. Altındaki bağlantıdan aydınlatma metnini okuyabilirsiniz.",
    adimlar: ["Telefon numaranızı yazın.", "Telefonunuza gelen 6 haneli kodu girin.", "Ekranınız otomatik açılır."],
  },
  "/sakin": {
    baslik: "Sakin portalı",
    neIseYarar: "Dairenizi seçip borcunuzu, ödemelerinizi ve site giderlerini görürsünüz.",
    adimlar: ["Bloğunuzu seçin.", "Dairenizi seçin.", "Borç ve ödeme bilgilerinizi okuyun."],
  },
  "/sakin/[id]": {
    baslik: "Daireniz",
    neIseYarar: "Borcunuzu, ödemelerinizi ve gizlilik tercihlerinizi görürsünüz. Rıza kutuları boş gelir; işaretlemek isteğe bağlıdır.",
    adimlar: ["Borç kartına bakın.", "Ödeme yaptıysanız \"Ödeme bildir\" ile haber verin.", "Gizlilik bölümünden aydınlatma metnini okuyun, isterseniz tercih verin."],
  },
  "/aktarim": {
    baslik: "Veri aktarımı",
    neIseYarar: "Excel dosyanızdan daire, devir bakiyesi ve banka hareketlerini sisteme alırsınız. Önce kontrol edersiniz, sonra onaylarsınız.",
    adimlar: ["Hazır şablonu indirip doldurun ya da kendi dosyanızı yükleyin.", "Kontrol sonucundaki uyarıları düzeltin.", "Onaylayın; gerekirse aktarımı geri alın."],
  },
  "/kurulum": {
    baslik: "Yeni site kur",
    neIseYarar: "Yeni bir site eklersiniz. Daireleri sizin yerinize oluştururuz; yaklaşık 2 dakika sürer.",
    adimlar: ["Site adını ve konumunu girin.", "Blok ve daire sayısını yazın.", "Özeti kontrol edip kurulumu bitirin."],
  },
  "/baslarken": {
    baslik: "Başlarken",
    neIseYarar: "Yeni sitenizi kullanıma hazırlamak için yapmanız gereken ilk işleri sırayla gösterir.",
    adimlar: ["Sıradaki adımı seçin.", "Açılan sayfada bilgileri girin.", "Bu sayfaya dönüp bir sonraki adıma geçin."],
  },
};

/** Gerçek adresi (örn. /bakiye/B-7) içerik anahtarına çevirir. İçerik yoksa null. */
export function yardimBul(yol: string): YardimIcerik | null {
  const temiz = yol.split("?")[0]!.replace(/\/+$/, "") || "/";
  if (YARDIM[temiz]) return YARDIM[temiz]!;
  const parca = temiz.split("/").filter(Boolean);
  if (parca.length === 3 && parca[0] === "hukuk" && parca[1] === "bilgi-bankasi") return YARDIM["/hukuk/bilgi-bankasi/[slug]"] ?? null;
  if (parca.length === 2) {
    const sablon = `/${parca[0]}/${parca[0] === "raporlar" ? "[tur]" : parca[0] === "bakiye" ? "[daire]" : "[id]"}`;
    if (YARDIM[sablon]) return YARDIM[sablon]!;
  }
  return null;
}
