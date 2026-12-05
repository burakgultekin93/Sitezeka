TASLAK — AVUKAT ONAYI BEKLİYOR

# Düzeltme Talebi — Hukuki Doğrulama Notu (ONAY-26)

Kapsam: `docs/spec/kullanici-yetki.md`. Kesin görüş değildir. Bu oturumda mevzuat.gov.tr'den teyit yapılmadı; tüm madde atıfları **DOĞRULANMADI** (hafızadan, avukat teyidi şart).

## 1. Ters kayıt + yeni kayıt yöntemi
- Site/apartman yönetimi (KMK) tacir değildir; yönetici gelir-gider kaydı ve karar defteri tutar (KMK m.32 karar defteri, m.34-35 yönetici görevleri, m.38-41 işletme projesi/hesap) — DOĞRULANMADI. Defter biçimini KMK ayrıntılı düzenlemez; "işletme hesabı + tahakkuk notu" mantığı ürün tercihidir.
- VUK defter/belge hükümleri (ör. m.215 kayıt nizamı, m.219 düzeltme/silme yasağı, m.253 saklama) site yönetimine doğrudan bağlayıcı değil; kıyas/iyi uygulama ölçütü olarak kullanılır — DOĞRULANMADI. Hesaplı vergi mükellefiyeti (stopaj, KDV, SGK bildirimi) varsa ayrıca değerlendirilmeli.
- Sonuç (taslak): Ters fiş + yeni fiş (silme yok, iz var, neden ve onaylayan kayıtlı) denetlenebilirlik açısından uygun ve savunulabilir görünür.
- Yerinde düzeltme riskleri: (a) denetçi/genel kurul/mahkemede "kayıt sonradan değiştirildi" itirazı ve ispat zorluğu; (b) kanuni ipotek (m.22), icra takibi ve gecikme tazminatı hesabında dayanak kaydın kaybolması; (c) malik hesap dökümünün geriye dönük değişmesi; (d) KVKK m.12 bütünlük/güvenlik ve hesap verebilirlik.
- Ürün kuralı: ters ve yeni fişte orijinal fiş no, talep no, gerekçe, talepEden, onaylayan, zaman zorunlu; düzeltme tarihi = işlem tarihi (geriye dönük tarih yok; etki dönemi ayrı alan).

## 2. Genel kurulca onaylanmış/ibra edilmiş yıl
- Yasak mı: KMK'da açık yasak hükmü bilmiyorum; ancak işletme projesi/hesapların kurulca onayı (m.38-41, m.29-30 karar yeter sayıları) karar niteliğindedir; yönetici tek başına kararı fiilen değiştiremez — DOĞRULANMADI. Karara itiraz/iptal süreleri (m.33 ve ilgili hükümler) ayrıca incelenmeli.
- Öneri: onaylı yıl için ürün düzeltme **onaylamaz**. Hata varsa (i) yönetici "yeni genel kurul gündem maddesi" önerisi üretir, (ii) kurul düzeltme/ibra kararı alırsa karar defteri kaydı ve karar no ile, (iii) düzeltme **açık dönemin ilk gününe** ters+yeni fişle yansır; onaylı yılın dökümü değişmez, "sonradan düzeltme notu" ile bağlanır.
- Not: ibra kararı hata/hile bakımından mutlak koruma sağlamaz mı? — avukata soru (S-3).

## 3. Saklama önerisi (saklama-imha.md ile uyumlu; yeni satır önerisi)
| No | Veri | Süre | Başlangıç | Gerekçe | Durum |
|---|---|---|---|---|---|
| S-15 | DuzeltmeTalebi (para kaydı: ODEME/GIDER/BORC_SATIRI) | S-1 ile aynı: 10 yıl | Talebin karara bağlanması | Düzeltilen kayıtla bütünlük; TBK zamanaşımı | Öneri |
| S-16 | DuzeltmeTalebi (DAIRE_KISI) eski/yeni kişi değerleri | Karar + 2 yıl; sonra eski/yeni değerler maskelenir, karar özeti kalır | Karar | Veri minimizasyonu; S-5 ile uyum | Öneri |
| S-17 | KullaniciIzin (izin geçmişi) | Yetki sona erdikten +2 yıl; para işlemi yetkisi içeriyorsa 10 yıl | Yetki sonu | Sorumluluk tespiti | Öneri |
| S-9 (mevcut) | DenetimIzi | Finansal içerik 10 yıl; diğeri 2 yıl | Kayıt | Zaten tanımlı | Teyit |
Dayanak (KVKK m.4, m.7, Saklama-İmha Yönetmeliği) DOĞRULANMADI.

## 4. İç düzeltme talebi ≠ KVKK m.11 başvurusu
- KVKK m.11/1-d,e (düzeltme hakkı), m.13 (başvuru usulü, 30 gün) — DOĞRULANMADI. Ekranda sakin yaptığı "Bilgimi düzelt" talebi iç iş akışıdır ve KVKK başvuru sürecinin yerine geçmez; yöneticinin geç onayı yasal süreyi etkileyebilir.
- Ekran uyarısı (tek cümle, taslak): "Bu form kayıt düzeltme talebidir; kişisel verilerinize ilişkin KVKK kapsamındaki yasal başvuru hakkınızı kullanmak için lütfen aydınlatma metnindeki başvuru yolunu kullanın."
- Ürün önerisi: talepte "KVKK başvurusu" kutusu işaretlenirse S-12 kaydı açılsın, 30 gün sayaç.

## 5. KULLANICI rolü (personel/muhasebe yardımcısı) gizlilik
- Gerekir (öneri): veri sorumlusu (site yönetimi) adına işlem yapan kişi için m.12 idari tedbir kapsamında gizlilik taahhüdü ve erişim notu; hizmet/iş sözleşmesine ek veya giriş ekranında onay. Dayanak m.12 DOĞRULANMADI.
- Kısa şablon (taslak): "Site yönetimi adına eriştiğim malik/kiracı verilerini yalnız görevim için kullanacağımı, üçüncü kişilerle paylaşmayacağımı, görevim sona erse de gizliliği sürdüreceğimi ve işlemlerimin denetim izinde kaydedildiğini kabul ederim. Ad/tarih/onay kaydı: ____". Onay kaydı (kim, ne zaman, sürüm) saklanır; S-8 benzeri 10 yıl.

## 6. Burak'a sorular
1. Onaylı yıl düzeltmesi: ürün tamamen reddetsin mi, yoksa "genel kurul kararı no" girilerek açılış dönemine düzeltme izni mi verilsin?
2. S-15…S-17 süreleri kabul mü (10 / 2 / 2-10 yıl)?
3. DAIRE_KISI eski/yeni değer maskeleme (2 yıl sonra) kabul mü?
4. Gizlilik taahhüdü giriş ekranında zorunlu onay mı, yoksa yönetici sözleşmesi mi?
5. Avukat teyidi: ibra kararının hata/hileye karşı kapsamı; VUK m.219 kıyas; kullanıcı tacir/vergi mükellefi sayılan sitelerde farklı akış gerekir mi?
