# YOL HARİTASI V3 — "Yönetimcell seviyesi" ve ötesi

Tarih: 2026-11-30 · Hazırlayan: Claude (analiz bağlamı) · Durum: **TASLAK, Burak onayı bekliyor** · Kod değişikliği yapılmadı.

Kaynaklar: `docs/arastirma/` altındaki 113 rakip ekran görüntüsü (Yönetimcell 68, Apartmind 21, Apartsoft 13, Biyos 11; tek tek bakıldı),
rapor-*.md (5 rapor), `docs/pazar/rakip-analizi-2.md`, `docs/DEVIR.md`, `docs/GOREVLER.md`, `docs/VIZYON.md`, `docs/PLAN-V2.md`,
uygulamanın kendi ekranları (`demo-ekran/prova`, `v212`, `g29-ekran`) ve kaynak kodu (`apps/web/src`).

---

## 1. Tek cümlelik teşhis

**İşlev olarak Yönetimcell'e büyük ölçüde yetiştik; ama "ürün" olarak değil.** V2 ile muhasebe çekirdeği, borçlandırma,
tahsilat/makbuz, kasa, gider, 13 rapor, Excel aktarım, iletişim, sayaç, hukuk ve genel kurul ekranları yapıldı. Rakip-analizi-2'deki
10 P0 maddesinin hepsi demo düzeyinde var. Burak'ın "hâlâ Yönetimcell seviyesinde değiliz" hissinin kaynağı başka:

1. **Dış kabuk yok.** Yönetimcell'de kullanıcı bir web sitesinden gelir, 2 dakikada kaydolur, telefonla doğrulanır, "sanal üyelerle hemen dene"
   der, 30 gün dener, menüden "Programı Satın Al"a basar. Bizde `/` doğrudan `/panel`'e gidiyor: tanıtım sitesi, kayıt, deneme, fiyat,
   yardım/video, canlı destek, satın alma yok. Yönetimcell'i "bitmiş ürün" gibi gösteren şey büyük ölçüde budur.
2. **Menü düzeni dağınık.** Bizde sol menüde **20 düz madde** var (Daireler, Bakiyeler, Cari hesaplar ayrı; Kasa ve banka, Banka, Tahsilat ayrı;
   "Yeni site kur" ana menüde). Yönetimcell 8 ana başlıkta topluyor (Giriş, Üyeler, Giderler, Kasalar, Raporlar, Borçlandır, Hukuki, Tanımlar).
   Kullanıcı "her şey nerede" sorusuna Yönetimcell'de daha hızlı cevap buluyor.
3. **Günlük iş tek desende değil.** Yönetimcell'in her ekranı aynı: üstte filtre satırı → yeşil **Sorgula** → tablo + toplam satırı →
   kırmızı **Yazdır / E-Posta Gönder**. Sıkıcı ama öğrenmesi 10 dakika. Bizde her ekran kendi düzeninde; uzun listeler sayfalanmıyor
   (ör. Daireler ve Banka ekranları tek sayfada yüzlerce satır), "yazdır / e-posta / Excel" her ekranda aynı yerde değil.
4. **Sakin tarafı ince.** Sakin portalı yalnızca bakiye + "ödedim" bildirimi; bildirimin onay ekranı panelde "yakında". Yönetimcell'de sakine
   şifre/davet SMS'i, web/mobil portal, kartla ödeme, hesap özeti e-postası var.
5. **Küçük ama "olgunluk" hissi veren parçalar eksik:** ajanda/not, iş takibi (arıza/talep), duyuru, adres etiketi, bilgi bankası,
   banka EFT talimatı, personel/avukat/demirbaş tanımları, kullanıcı (log) raporu, dosya arşivi, PWA kurulumu.
6. **Her şey simülasyon.** SMS, giriş kodu, AI, OCR, banka: hepsi DEMO_MODE. Gerçek bir yönetici bir hafta kullanamaz.

**Görünüm konusunda iyi haber:** ekranlarımız Yönetimcell'den daha modern ve okunaklı (ör. panel "Bugün yapılacaklar", yaşlandırma çubuğu,
6 aylık grafik, kalem bazlı bakiye). Görsel olarak geride değiliz; **bilgi mimarisi, tutarlılık ve ürün kabuğu** olarak gerideyiz.
Bu yüzden ilk iş "yeni özellik" değil, **düzen + kabuk**tur.

---

## 2. Yönetimcell ile ekran ekran kıyas (özet)

| Alan | Yönetimcell (ekran görüntüsü) | SiteZeka bugün | Fark |
|---|---|---|---|
| Kayıt / deneme | 30 gün kartsız, telefon+SMS, 2 müşteri tipi, kampanyalar | Yok (demo girişi) | **Büyük** |
| İlk kurulum | 3 yol: sanal üye, kolay kurulum tablosu, Excel şablonu | Sihirbaz + Başlarken + Excel aktarım | Eşit / iyi |
| Ana sayfa | Pasif kartlar, reklam, 25+21 anlamsız rozet | "Bugün yapılacaklar", yaşlandırma, grafik | **Biz öndeyiz** |
| Menü | 8 grup, açılır alt menüler | 20 düz madde | Geride |
| Liste ekranları | Filtre + Sorgula + toplam + Yazdır/E-posta, sayfalama | Ekran ekran farklı, sayfalama yok | Geride |
| Üye/cari | Malik/kiracı ayrı cari, B/A gösterimi, satırda 3 işlem | Var (cari + bakiye + daireler 3 ayrı ekran) | Eşit ama dağınık |
| Borçlandırma | Aidat/Yakıt/Demirbaş, ileri tarihli | Var + önizle/geri al | **Biz öndeyiz** |
| Kasa/banka | Nakit, Banka-1/2, virman, harici tahsilat, **EFT talimatı**, banka entegrasyonu | Var (talimat ve gerçek entegrasyon yok) | Küçük açık |
| Raporlar | ~25 rapor, günlük/aylık bilanço, işletme projesi, kullanıcı raporu, dosya arşivi | 13 rapor | Orta açık |
| İletişim | 4 SMS modu, 4 e-posta modu, ileri tarih, kredi, harici liste | Var (simülasyon) | Eşit (gerçek değil) |
| Hukuk | Tebligat, icra üye/dosya (avukat bazlı), çağrı, vekaletname, hazirun, karar defteri, antetli evrak, adres etiketi, bilgi bankası | İhtar, icra ön bilgi, vekaletname, antetli evrak, genel kurul sihirbazı + **nisap hesabı** | Biz derinde öndeyiz; adres etiketi, bilgi bankası, avukat tanımı yok |
| Sakin | Web portal + mobil uygulama + kartla ödeme | Bakiye + "ödedim" | **Büyük** |
| Operasyon | Ajanda, notlar, iş takibi, gelen mesajlar, güvenlik/denetçi uygulaması | Yükümlülük takvimi | Orta açık |
| Destek | Yardım her sayfada, eğitim videoları, röportajlar, canlı destek | Yok | Orta açık |
| AI | Yok | Asistan, banka eşleştirme gerekçesi, fatura okuma, nisap (hepsi demo) | **Biz öndeyiz** (gerçek değil) |

Apartmind'den alınacak tek görsel ders: **her sayfada üstte komut çubuğu** ("MindBOT'a yapmak istediğinizi söyleyin") + AI iş listesi.
Biyos'tan: 7 maddelik sade sol menü, "Başlarken" listesi, açık yaşlandırma. Apartsoft'tan: zamanlanmış borçlandırma, varsayılan sanal POS kasası.
Kaçınılacaklar: anlamsız bildirim rozetleri, sürekli satış baskısı, nedensiz hata mesajı, boş durumda yalnız "0,00" satırı.

---

## 3. Öncelikli eksikler

Büyüklük tahmini: S ≤ 2 gün, M ≈ 1 hafta, L 2+ hafta (ajan hızıyla; tahmindir).
Bağlamlar: **UX** = Arayüz/UX · **FIN** = Finans-muhasebe · **SAK** = Sakin portalı + iletişim · **HUK** = Hukuk (KMK/KVKK) · **PIL** = Pilot altyapısı.

### P0 — "Yönetimcell seviyesi" hissini bunlar verir (önce bunlar)

| # | İş | Neden | Bağlam | Boyut |
|---|---|---|---|---|
| P0-1 | **Menüyü 7-8 gruba topla.** Öneri: Ana sayfa · Daireler ve sakinler (daireler, cari, bakiyeler tek yerde, sekmeli) · Tahsilat ve kasa (tahsilat, kasa, banka eşleştirme) · Gider ve faturalar · Borçlandır (aidat, yakıt/sayaç, demirbaş) · Raporlar · Hukuk ve genel kurul · Ayarlar (tanımlar, kullanıcılar, aktarım, yeni site). AI Asistan menüden çıkıp üst çubuğa taşınır (P0-3). | 20 düz madde dağınık görünüyor; kullanıcı Yönetimcell'in 8 başlığına alışkın | UX | S |
| P0-1b | **Menüde sayı rozetleri** (Burak'ın notu, 2026-11-30): her menü başlığının yanında bekleyen iş adedi. Örnek: Tahsilat ve kasa **200** (eşleşmeyi bekleyen banka hareketi) · Daireler ve sakinler **16** (gecikmiş) · Gider ve faturalar **1** (girilmemiş fatura) · Takvim/yükümlülük **4** (eksik) · Ödeme bildirimi **3** (onay bekleyen) · İletişim (zamanlanmış/taslak). Kurallar: yalnızca yapılacak iş sayılır, tıklayınca o filtreli listeye gider, renk aciliyete göre (kırmızı: gecikmiş/yasal süre, sarı: bekleyen), 0 ise rozet gizlenir; panel kartlarıyla aynı veri kaynağından gelir. Yönetimcell'deki açıklamasız "25 / 21" rozet hatasına düşülmez; rozetin üstüne gelince ne saydığı yazar. Mobil menüde ve sekme başlığında da toplam görünür. | Menüde iş sayısı görünmeyince yönetici hangi ekrana gitmesi gerektiğini bilmiyor; rakiplerde sayı var | UX | S |
| P0-2 | **Tek liste deseni:** her liste ekranında aynı filtre çubuğu, arama, sayfalama (25/50/100), toplam satırı, sağ üstte aynı yerde "Excel · Yazdır · E-posta" düğmeleri, toplu seçim + işlem çubuğu. Ortak `ListeEkrani` bileşeni; Daireler, Cari, Tahsilat, Banka, Giderler, Raporlar buna geçer. | Yönetimcell'in en güçlü yanı tutarlılık; bizde uzun sayfalar ve farklı düzenler var | UX | M |
| P0-3 | **Üst çubukta global arama + komut çubuğu** (Ctrl+K): "B-7", "Mehmet Karaca", "tahsilat gir", "elektrik faturası" yazınca ilgili ekrana/işleme gider; AI sorusu da buradan. | Apartmind'in en iyi fikri; AI'ı ayrı sayfadan çıkarıp işe bağlar | UX | M |
| P0-4 | **Tanıtım sitesi + kayıt + deneme akışı:** ana sayfa (değer önerisi, ekran görüntüleri, fiyat, SSS), "Ücretsiz dene" → telefon + kod → site adı + daire sayısı → "örnek veriyle dene / kendi verimi aktar". Demo aşamasında kod ekranda, ödeme yok. | Yönetimcell'i "gerçek ürün" gösteren ilk izlenim; Kalevar'a ve diğer yönetimlere gösterilecek yüz | UX (+ pazarlama metni) | M |
| P0-5 | **Ödeme bildirimi onay ekranı** (panelde "yakında" duran kart): sakin "ödedim" der → yönetici kuyruğunda görür → banka hareketiyle eşleşme önerisi → onay → makbuz. | Panelde "yakında" yazısı demo güvenini düşürüyor; sakin döngüsünü kapatır | SAK + FIN | S |
| P0-6 | **"Yakında" ve yarım kalanları temizle:** V2-07 iletişim frontend ve V2-08 sayaç frontend GOREVLER.md'de 🔄 görünüyor (ekranlar var; görev panosu güncellenmeli, testsiz iletişim ekranına test). Gelir-gider rapor açıklamasındaki yüzde hatası (DEVIR §10). Denetçinin adresle gizli sayfaya girmesi. | Yarım iş hissini siler | UX + FIN | S |
| P0-7 | **Yardım katmanı:** her sayfada "?" (ne işe yarar, 3 adımda nasıl), boş durumlarda yönlendirme (çoğu var), kısa "nasıl yapılır" videoları için yer (video Burak'ın işi). | Yönetimcell her sayfada Yardım + eğitim videosu sunuyor | UX | S |

### P1 — Olgunluk ve günlük kullanım (pilot öncesi)

| # | İş | Bağlam | Boyut |
|---|---|---|---|
| P1-1 | **Sakin portalı v2 + PWA:** telefonla giriş, kalem bazlı borç, ekstre indirme, duyurular, talep/arıza açma, belge (karar, bilanço) görme, ana ekrana ekle (PWA manifest). Sakine davet/şifre SMS'i (Yönetimcell'deki "Site Sakini Şifrelerini Gönder"). | SAK | L |
| P1-2 | **İş takibi / arıza-talep:** sakin veya yönetici açar, atama, öncelik, durum, fotoğraf, sakine bildirim. | SAK | M |
| P1-3 | **Duyuru panosu + ajanda/notlar:** yönetici duyuru yayınlar (portal + SMS/e-posta), takvime not/faaliyet; mevcut yükümlülük takvimiyle tek takvim. | SAK + UX | S-M |
| P1-4 | **Rapor setini Yönetimcell'e tamamla:** günlük/aylık bilanço, aylık özet bilanço, işletme projesi (gelecek yıl bütçesi → aidat önerisi), gider grubu raporu, taşınmaz borç raporu, kullanıcı/işlem (log) raporu, dosya arşivi; her rapora "e-posta ile gönder". | FIN | M |
| P1-5 | **Tanımlar:** personel (maaş/SGK ödemesi gider olarak), avukat (icra dosyası avukata bağlı), demirbaş listesi, harici tahsilat grupları, gider grupları tek "Tanımlar" ekranında. | FIN + HUK | M |
| P1-6 | **Banka EFT/havale talimatı** (tedarikçi/personel seç → talimat listesi → yazdır/Excel) ve "banka hareketini Excel'den al"ın kasa altında görünmesi. | FIN | S |
| P1-7 | **Hukuk tamamlayıcıları:** adres etiketi yazdır, icra dosyası listesi (avukat bazlı, kalan borç), **bilgi bankası** (KMK/KVKK/iş hukuku notları + örnek yazışmalar: ibraname, hizmet sözleşmesi, kapıcı sözleşmesi) — hepsi TASLAK; Burak'ın avukat gözüyle yazılması en büyük farkımız. | HUK | M |
| P1-8 | **KVKK paketi:** aydınlatma metni, açık rıza (AI ayrı), ticari ileti onayı (İYS), veri işleyen sözleşmesi taslağı, TCKN ekranlarına erişim kaydı ve maskeleme. | HUK | M |
| P1-9 | **Profesyonel yönetim firması paneli:** tüm sitelerin tahsilat oranı, gecikme, eksik işler tek tabloda; site değiştirmeden işlem. (Kalevar = ilk müşteri, bu yüzden P1'in başında.) | UX + FIN | M |

### P2 — Sonra (pilot sonrası)

| # | İş | Bağlam |
|---|---|---|
| P2-1 | Site web sitesi (duyuru, iletişim, galeri) — Yönetimcell bunu ücretli satıyor | SAK |
| P2-2 | Rezervasyon (spor salonu, toplantı odası), anket/sakin oylaması | SAK |
| P2-3 | Güvenlik/kapı uygulaması, ziyaretçi kaydı | SAK |
| P2-4 | Muhasebe yazılımına dışa aktarım (fiş/hesap kodu) | FIN |
| P2-5 | WhatsApp Business ile borç/ekstre bildirimi (KVKK ve maliyet onayıyla) | SAK + HUK |
| P2-6 | İngilizce arayüz | UX |

### Pilot altyapısı (P0-P1'e paralel yürür; para harcayan her adım Burak onayı ister)

| # | İş | Not | Boyut |
|---|---|---|---|
| PIL-1 | SQLite → PostgreSQL, Türkiye'de barındırma, günlük yedek + geri yükleme provası | KVKK + Yönetimcell "günlük yedekleme" vaadi | M |
| PIL-2 | Gerçek SMS (giriş kodu + bildirim): İleti Merkezi / Netgsm | **Ücretli → ONAY** | S-M |
| PIL-3 | Gerçek e-posta gönderimi (rapor, ekstre, davet) | Ücretli olabilir → ONAY | S |
| PIL-4 | Gerçek Claude API (anahtar varsa canlı, yoksa DEMO_MODE), maliyet sınırı, kullanım kaydı | **Ücretli → ONAY** | M |
| PIL-5 | Sanal POS / ödeme kuruluşu (PayTR, iyzico vb.) ile sakin kartla ödeme | Sözleşme + ücret → ONAY; P1 sonu | L |
| PIL-6 | Banka hareketi otomatik çekme (banka API veya entegratör) | Ücretli → ONAY; P2'ye kayabilir | L |
| PIL-7 | Rol/yetki sertleştirme (denetçi adres açığı), denetim izi raporu, hata izleme | Güvenlik | S-M |
| PIL-8 | Gerçek Yönetimcell dışa aktarım dosyasıyla aktarım testi (İŞ-01 bekliyor) | Burak'ın işi: örnek dosya | S |

---

## 4. AI'ın gerçekten fark yaratacağı 7 yer

Yönetimcell'de AI yok; Apartmind'inki sohbet kutusu ve büyük kısmı "yakında". Bizim kuralımız aynı kalır: **AI önerir, gerekçesini söyler, insan onaylar.**

1. **Ay sonu kapanış paketi (en büyük fark).** Tek düğme: "Kasım'ı kapat". AI; eşleşmemiş banka hareketlerini, girilmemiş faturaları,
   yapılmamış bakımları, borçlandırılmamış daireleri, gecikenleri toplar → her birine önerilen işlemi hazırlar → yönetici tek ekranda
   onaylar → bilanço + faaliyet özeti + sakin bildirimleri taslak olarak hazır. Vizyondaki "ay sonu işi 1 saat" sözünün ekranı budur. (FIN + UX)
2. **Banka ekstresi eşleştirme (gerçek).** Açıklama metninden daire/kişi bulma, kısmi ödeme ve toplu ödemeyi bölme, gerekçe + güven puanı.
   Bugün kurala dayalı demo; gerçek ekstrelerle Claude'a geçmeli. (FIN + PIL-4)
3. **Fatura/dekont fotoğrafından kayıt (gerçek OCR).** Elektrik, su, doğalgaz, asansör faturası → tutar, dönem, son ödeme → dağıtım önizlemesi.
   Kalevar'ın 1 numaralı şikâyeti. (FIN + PIL-4)
4. **Borçlu takip asistanı (avukat farkı).** Borçluyu yaşa göre ayırır, KMK m.20 gecikme tazminatını hesaplar, kademeli dil önerir
   (nazik hatırlatma → ihtar → icra ön bilgi), her metin TASLAK etiketli. Yönetimcell'in statik tebligat metnine karşı en net farkımız. (HUK)
5. **Mevzuat soru-cevap, kaynaklı.** "Kiracı genel kurula katılabilir mi?", "Asansör bakımı kimin borcu?" → KMK madde atıflı, kısa cevap,
   "avukata danışın" eşiği. İçeriği Burak'ın avukat bilgisi besler (bilgi bankası P1-7 ile aynı kaynak). (HUK)
6. **Sakin soru-cevap (portal/WhatsApp).** "Borcum ne?", "Bu ay neden arttı?", "Asansör ne zaman tamir olacak?" → yöneticiye gelen telefon
   ve mesajı azaltır. Sakine yalnız kendi verisi gösterilir. (SAK)
7. **Anomali ve açıklama.** "Elektrik bu ay %40 arttı, sebebi: …", mükerrer fatura, olağandışı sayaç okuması, genel kurul için otomatik
   faaliyet raporu metni. (FIN)

Ek: Yönetimcell/Excel aktarımında akıllı sütun eşleştirme (var, gerçek dosyayla doğrulanmalı) ve genel kurul tutanağının notlardan taslağı.

---

## 5. Bağlamlara göre iş dağılımı ve önerilen sıra

| Bağlam | İlk işleri | Sonra |
|---|---|---|
| **1. Arayüz/UX** | P0-1 menü + P0-1b sayı rozetleri, P0-2 liste deseni, P0-3 komut çubuğu, P0-7 yardım | P0-4 tanıtım sitesi + kayıt, P1-9 firma paneli |
| **2. Finans-muhasebe** | P0-6 rapor hatası, P0-5 (onay kuyruğunun hesap tarafı) | P1-4 rapor tamamlama, P1-5 tanımlar, P1-6 talimat, AI-1 ay sonu paketi |
| **3. Sakin portalı + iletişim** | P0-5 ödeme bildirimi onayı | P1-1 portal v2 + PWA, P1-2 talep, P1-3 duyuru |
| **4. Hukuk (KMK/KVKK)** | P1-8 KVKK paketi, AI-4 borçlu takip metinleri | P1-7 bilgi bankası + adres etiketi + icra dosyası |
| **5. Pilot altyapısı** | PIL-1 PostgreSQL + yedek, PIL-7 yetki | PIL-2/3/4 (onaydan sonra), PIL-5/6 |

**Öneri:** Önce **Arayüz/UX** bağlamıyla başlayalım (P0-1, P0-2, P0-3). Bunlar 1-2 haftada "dağınık demo"yu "düzenli ürün"e çevirir ve
sonraki her bağlamın ekranları bu yeni iskelete oturur. Aynı anda **Hukuk** bağlamı (kod yazmadan, metin ağırlıklı: KVKK paketi + borçlu
takip metinleri + bilgi bankası) paralel yürüyebilir; çünkü Burak'ın avukat bilgisi orada en hızlı değere dönüşür ve UX işleriyle çakışmaz.

---

## 6. Burak'tan gereken kararlar / işler

1. **Hangi bağlamla başlıyoruz?** (öneri: Arayüz/UX + paralel Hukuk)
2. **Menü gruplaması** (P0-1'deki 8 başlık) uygun mu?
3. **Tanıtım sitesi (P0-4)** şimdi mi, pilot öncesi mi? Ürün adı hâlâ geçici ("SiteZeka"); site yapılacaksa ad/marka kararı (ONAY) gerekir.
4. Fiyat modeli (ONAY-13) hâlâ açık; tanıtım sitesindeki fiyat sayfası buna bağlı.
5. Bekleyen Burak işleri: İŞ-01 Yönetimcell dışa aktarım örneği, İŞ-08 avukat doğrulaması, İŞ-07 mevzuat metni.
