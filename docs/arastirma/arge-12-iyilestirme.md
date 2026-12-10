# ARGE-12 — Doku Yönetim'i nasıl daha iyi yaparız? (2026-12-10)

Kaynak: Pim 6 geri bildirimi, menu.ts, GOREVLER (SG-1, P6-B, GD-1, RP-1), docs/pazar/rakipler.md, YOL-HARITASI-V3. demo-ekran/ boş (yalnız .gitkeep), ekran görüntüsü yok; ekran değerlendirmesi menü ve bileşen dosyalarından. Tık sayıları tahmin, ölçülmedi: Pim 6 ile saat tutarak doğrulanmalı.

## 1. Yöneticinin en çok zaman alan 5 akışı

| Akış | Bugün (tahmini) | Yarıya iner mi: öneri |
|---|---|---|
| Borçlandır (aylık aidat) | ~12 adım: menü, kalem, dönem, dağıtım, m2, yuvarlama, önizleme, onay | "Geçen ayın aynısı" tek tık önerisi: önceki ayın kalem/yuvarlama/vade ayarı hazır gelir, yönetici yalnız değişeni düzeltir (~6 adım). Zamanlanmış borçlandırma (Apartsoft'ta var). |
| Tahsilat | ~8 adım/ödeme: Tahsilat, daire, tutar, yöntem, tarih, kaydet, makbuz | Daire kodu yazınca otomatik alanlar (tutar = vadesi gelmiş borç, tarih = bugün); "Kaydet ve sıradaki" ile art arda giriş (~4 adım). Banka ekstresinden gelenler zaten eşleştirme ile. |
| Gider / fatura | ~10 adım: Faturalar, giriş, tedarikçi, grup/alt grup, tutar, vade, dağıtım, kaydet | Tedarikçi son kullanılan grup/alt grubu ezberlesin (grup seçimi sıfırlanır); tekrarlayan fatura (kira, asansör bakımı) şablonu (~5 adım). OCR gerçek anahtarla bunu 3 adıma indirir. |
| Ay sonu | ~25 adım: raporlar, tahsilat/gider kontrolü, eksik yükümlülük, paket | Ay sonu ekranı "kontrol listesi" olarak çalışsın: tek sayfada eksik fatura, eşleşmeyen banka, açık talimat, onaylanmamış bildirim; her satır ilgili işleme tek tık (~12 adım). |
| Sakin iletişimi | ~9 adım: İletişim, kitle, şablon, metin, önizleme, gönder | Borçlu listesinden "Seçilenlere hatırlat" (borç listesi satırından kitle hazır gelir); şablon son seçilen hatırlar (~4 adım). SMS içeriğinde tutar yok kuralı (ONAY-22) korunur. |

## 2. Ön yüz önerileri (10 madde)

| # | Öneri | Etki | Efor | Dosya / ekran |
|---|---|---|---|---|
| 1 | **Tablo kaydırma ipucu:** geniş tablolarda sağda gölge gradyanı + sabit ilk sütun (daire/işyeri adı). Borçlandırma önizlemesi m2 sütunuyla genişledi, mobilde kayar | Yüksek | S | onizleme-tablosu.tsx, bakiye, cari ve rapor tabloları; ortak `KaydirmaliTablo` bileşeni |
| 2 | **Toplu işlem çubuğu** (satır seç, alt sabit çubuk: hatırlat, ihtar, Excel): bugün yalnız banka ve hukukta toplu var | Yüksek | M | daireler, bakiye, cari sayfaları; ortak `TopluEylemCubugu` |
| 3 | **Mobil tahsilat** (telefonda "Hızlı tahsilat": daire seç, tutar, yöntem, kaydet; 44px düğme açık iş) | Yüksek | M | tahsilat/page.tsx; global button.tsx 44px; yöneticiler sahada nakit/çek alıyor |
| 4 | **Panel kartları eyleme dönük:** "Bu hafta yapılacak 5 iş" (vadesi gelen fatura, eşleşmeyen hareket, bekleyen bildirim) + her kart tek tık; grafik ikinci planda | Yüksek | M | panel/page.tsx; menü rozetleri (RozetAnahtar) aynı veriyi kullanır |
| 5 | **İlk kurulum rehberi görünür kalsın:** /baslarken ilerleme çubuğu panelde ("5 adımın 3'ü tamam": daire, kişi, açılış bakiyesi, kasa/banka açılışı, aidat) | Yüksek | S | baslarken/page.tsx, panel; kasa/banka açılış bakiyesi ekranı zaten eksik (GOREVLER) |
| 6 | **Boş durum ekranları:** her listede "Henüz yok" yerine tek cümle + tek eylem düğmesi + Excel'den aktar bağlantısı (Giderler, Faturalar, Talimat, İcra) | Orta | S | ilgili sayfalar; ortak `BosDurum` bileşeni (varolan kullanımlar 84, tutarsız) |
| 7 | **Klavye kısayolları:** Ctrl+K var; ekle: `g t` tahsilat, `g b` borçlandır, `/` arama, `?` kısayol yardımı; Enter ile "Kaydet ve sıradaki" | Orta | S | komut-cubugu.tsx genişletilir; form bileşenleri |
| 8 | **Önizleme ayrı pencerede + aynı sayfa onayı:** büyük modal yapıldı (BR-2); aynı kalıbı gider dağıtımı ve sayaç dağıtımına yay, yazdır düğmesi ekle | Orta | M | dagitim-tablosu.tsx, sayac-ekrani.tsx |
| 9 | **Yükleme hızı:** Render/Radore'da ilk açılış yavaşsa iskelet (skeleton) yükleyiciler, rapor önbelleği süresini ay kapanışında uzat, ağır sayfalarda `loading.tsx` | Orta | M | (yonetici)/*/loading.tsx; raporlar/[tur] |
| 10 | **SMS'siz giriş sonrası güven ipuçları:** "Şifremi unuttum" akışı, son giriş zamanı, oturum cihaz listesi (SG-1 şifre girişi var, kurtarma eksik) | Orta | M | giris/page.tsx, hesap/sifre; güvenlik: hukuk/backend ile |

## 3. Rakipte olup bizde olmayan, pilotta işe yarayacak (en çok 5)

1. **Zamanlanmış/otomatik borçlandırma** (Apartsoft): aylık aidat kendiliğinden hazırlanır, yönetici onaylar (sessiz para işlemi yok: yalnız taslak üretir). Efor M.
2. **Sakin kartla ödeme / sanal POS** (Apsiyon, Yönetimcell): işyeri kiracıları için tahsilat hızı; PIL-5, sözleşme + ücret = Burak onayı, hukuk işaretli. Efor L.
3. **Sakin/kiracı talep-arıza kaydı** (Apsiyon): iş takibi IT ONAY-23 bekliyor; iş merkezinde asansör, ortak alan arızası sık. Efor M.
4. **Banka entegrasyonu ile otomatik hareket çekme** (Apsiyon, Yönetimcell Garanti): Pim 6 bugün ekstre yükleyecek (BK-1); otomatik çekme sonraki adım, banka sözleşmesi gerekir. Efor L.
5. **Yönetici mobil uygulaması / PWA** (Yönetimcell, Apsiyon): ayrı uygulama yerine PWA "ana ekrana ekle" + mobil tahsilat (madde 3) yeterli. Efor M.

## 4. Yapay zekâ ile ayrışma (3 fikir)

Tüm fikirlerde: AI önerir, insan onaylar; "neden" satırı; DEMO_MODE'da hazır çıktı; AI'ya yalnız daire kodu/maskeli veri (ONAY-05). Rakip Konsiyon asistan, OCR ve banka önerisi iddia ediyor (rakipler.md), bu yüzden ayrışma şeffaflıkta ve işe gömülü kullanımda.

1. **"Ay sonu kontrolü" AI özeti:** ay kapanmadan önce anormallik tarar (geçen aya göre %40 artan elektrik faturası, çift girilmiş fatura, tahsilat oranı düşüşü, gider grubunda olağandışı tutar) ve 5 satır "dikkat" listesi üretir. Kural tespit eder, AI açıklar/önceliklendirir. Girdi: grup toplamları, tutar, dönem (kişi yok). AI gerçekten gerekli: orta (tespit kural, anlatım AI). Demo değeri 4, efor M.
2. **Yönetim planı / karar → ayar önerisi:** (ONAY-50 C, anahtar gelince) yüklenen planın aidat, avans, gecikme maddelerini çıkarıp ayar önerisine çevirir; kaynak madde alıntısı ile. Hukuk ajanı metinleri işaretler; metinden çıkan hesap varsayımı avukat/Burak onayına tabi. Demo değeri 5, efor M (spec var).
3. **Doğal dille borçlu hatırlatma + sonuç tahmini:** "3 aydır ödemeyen işyerlerine nazik hatırlatma hazırla"; asistan taslak ve kitleyi hazırlar (TaslakMesaj), yönetici onaylar. Ekleme: geçmiş ödeme alışkanlığından "bu ay geç ödeme riski olan 4 daire" listesi (basit kural: son 3 ayın gecikmesi). Tahmin kuralla yapılır, AI yalnız dil. Demo değeri 4, efor S-M.

## 5. Önerilen ilk 5 iş (sıralı)

1. **Panelde "Bu hafta yapılacaklar" + kurulum ilerleme çubuğu** (madde 4+5). Kabul: yeni yönetici panelden en fazla 1 tıkla eksik kurulum adımına ve bekleyen 3 iş türüne ulaşır; e2e ile doğrulanır.
2. **Ortak KaydirmaliTablo + BosDurum bileşenleri** (madde 1+6). Kabul: 390px genişlikte borçlandırma önizlemesi, bakiye ve cari tablolarında kaydırma ipucu görünür, ilk sütun sabit kalır.
3. **Hızlı tahsilat (mobil, kaydet ve sıradaki)** (madde 3, akış 2). Kabul: Pim 6 yöneticisi telefonda bir tahsilatı 4 adımda ve her düğme en az 44px ile kaydeder.
4. **Borçlandır "geçen ayın aynısı" + zamanlanmış taslak** (akış 1, rakip 1). Kabul: ikinci ay borçlandırma 6 adımda biter; zamanlanmış taslak yalnız önizlemede bekler, onaysız tahakkuk oluşmaz.
5. **Ay sonu kontrol listesi + AI "dikkat" özeti** (akış 4, AI 1). Kabul: ay sonu ekranı eksik fatura, eşleşmeyen banka ve bekleyen bildirimi tek sayfada tıklanabilir listeler; DEMO_MODE'da hazır dikkat listesi çıkar, her satırda "neden" vardır.

Hukuk işareti (hukuk ajanına): sanal POS ve sakine otomatik hatırlatma metinleri, SMS içeriği kuralları (ONAY-22), şifre kurtarma ve oturum kaydı için KVKK etkisi, borçlandırma yuvarlamasının YP/kurul kararı uyumu (ONAY-57).
