# Üst Menü (yatay, açılır alt sekmeli) — SPEC TASLAK

Durum: Müdür onayı bekliyor · Hazırlayan: arge · Kod yok, yalnız tasarım.

## 1. Amaç ve kapsam
Pilot yöneticileri menünün üstte olmasını istiyor. Dar ekranda sol menü 288 px yer yer; üst menü içeriğe tam genişlik verir (tablolar, bilanço).
**Kapsam içi:** masaüstü (>=1024px) yatay menü + "Menü konumu" tercihi.
**Kapsam dışı:** yeni menü maddesi, mega-menü içeriği (görsel/arama), mobil değişikliği, menü.ts içeriği/izin mantığı.

## 2. Seçenek mi, varsayılan mı?
Öneri: **ikisi birden.** Kullanıcı ayarı "Menü konumu: Üst / Sol"; pilot sitede varsayılan **Üst**; demo ve diğer siteler Sol kalır (mevcut e2e ve ekran görüntüleri bozulmasın).
- **Saklama:** kullanıcı başına **sunucuda** (Kullanici ayar alanı; mevcut tercih tablosu yoksa tek alan: `menuKonumu`), localStorage **önbellek** olarak ayrıca tutulur (`sz-menu-konumu`) ki sayfa açılırken titreme olmasın. Gerekçe: yönetici ofis + ev + tablet kullanır; tercih cihazla değil kişiyle gitmeli. Site varsayılanı `SiteAyar.menuKonumuVarsayilan` (Üst/Sol); kullanıcı seçimi site varsayılanını ezer.
- Ayar yeri: kullanıcı menüsü (üst çubuk sağ) içinde iki seçenekli anahtar; ayrı ayar sayfası açılmaz.
- Sol menünün daraltma tercihi (`sz-menu-daraltilmis`) değişmez; Üst modda kullanılmaz.
- AÇIK SORU 1 (bkz. 8): sunucu alanı için şema değişikliği (migration + seed + kontrol) kabul mü?

## 3. Yerleşim (1280–1440 px)
**İki satır**, tek satır değil:
- **Satır 1 (h-14, mevcut üst çubuk):** logo/site adı + site seçici · arama (Ctrl+K) · AI Asistan · İletişim · tema · kullanıcı. Sol menü modunda olduğu gibi aynı bileşenler.
- **Satır 2 (h-11, yeni menü şeridi):** 8 başlık soldan sağa; ikon + ad. Şerit `sticky` üst çubukla birlikte; toplam yükseklik ~100 px (sol menüde kayıp yatay alan 288 px -> kazanç içerik genişliği).
- Tek satır reddedildi: 8 başlık + 6 üst çubuk öğesi 1280 px'e sığmaz.
- **Sığmama:** 1280 px'te 8 başlık ikon+metin ~ 1100 px; sığar. Sığmazsa (uzun rol başlığı, 1024–1180 px) metin kısalmaz; en sağdaki başlıklar **"Daha fazla ▾"** altına taşınır (ResizeObserver ile hesap; en az 5 başlık görünür kalır). Aşağıdaki panel kuralları "Daha fazla" için aynıdır.
- **Rozetler:** (a) madde rozeti (alt öğe yanında) panel içinde, sağda sayı; (b) grup rozeti (`MenuGrup.rozet`) başlığın sağ üstünde küçük nokta+sayı; sayı > 99 -> "99+". Panel kapalıyken bekleyen iş kaybolmasın diye grup rozeti zorunlu. Rozet bağlantısı (ör. "N gecikmiş daire") başlıkta değil, panelin en üstünde bir uyarı satırı olarak görünür.
- İçerik `max-w-6xl` kalır; şerit tam genişlik, içeriği ortalar.

## 4. Açılır panel davranışı
- **Açılma:** fare başlığa girince; **hover intent** — açılış gecikmesi 80 ms, kapanış gecikmesi **200 ms**. Fare başlıktan panele çaprazlama giderken kapanmaz (başlık ile panel arası boşluk yok; panel başlığın hemen altında, 200 ms toleransla). Bir panel açıkken komşu başlığa geçiş gecikmesiz (anında değişir).
- **Tıklama:** başlığa tıklama paneli açar/kapatır (dokunmatik, tablet). Başlığın kendisi sayfa değil, yalnız panel açar; tıklamayla açılmış panel dışarı tıklanınca/Esc ile kapanır.
- **Panel:** başlığa hizalı, min 280 px, tek sütun liste (<=7 madde) — mega-menü yok. Her madde: ikon + ad + (varsa) **tek satır açıklama** (menü.ts'ye isteğe bağlı `aciklama?: string`; yoksa gizlenir; yalnız en sık 10 maddeye yazılır, kalan boş kalabilir). Açıklama olmadan da çalışır.
- **Aktif sayfa:** o başlığın altı çizgili/tema rengi dolgu; panelde aktif madde `aria-current="page"` + sol çizgi vurgusu. Tema renkleri CSS değişkeninden (7 tema; kontrast >= 4.5:1 her temada).
- **Klavye ve ARIA (W3C APG "Disclosure Navigation" kalıbı, `role="menu"` KULLANILMAZ):** `<nav aria-label="Ana menü">` > `<ul>`; her başlık `<button aria-expanded aria-controls>`; panel `<ul>` içinde normal `<a>` bağlantıları. Gerekçe: site gezinmesinde APG, `menu` rolünü uygulama menüleri için ayırır; disclosure ekran okuyucuyla daha az sürprizlidir.
  - Tab: başlıktan başlığa; Enter/Boşluk paneli açar, odak ilk maddeye geçer. Panel içinde Tab/Shift+Tab maddeler arasında gezer; panel sonunda odak sıradaki başlığa geçer.
  - Yukarı/Aşağı: panel içinde madde değiştirir; Sol/Sağ: komşu başlığa geçer (paneli açık tutar). Home/End: ilk/son madde. Esc: paneli kapatır, odağı başlığa döndürür.
  - Odak halkası görünür (`focus-visible`, 2 px). `prefers-reduced-motion`: animasyon yok.
- Panel açılırken içerik kaymaz (panel `absolute`, z-30; içeriği iter değil).

## 5. Mobil (<1024 px)
Değişmez: mevcut çekmece menü ve hamburger. Üst modda 2. satır `hidden lg:block`. Tercih mobilde yok sayılır.

## 6. Teknik ilkeler (kod yok)
- **Aynı `menu.ts`:** `menuRoleGore` ve `ustCubukRoleGore` çıktısı iki görünümde ortak; rol/izin süzgeci tek yerde. Yeni bileşen: `ust-menu.tsx` (kabuk yalnız konuma göre ikisinden birini çizer). `MENU_GRUPLARI` içeriği değişmez; yalnız isteğe bağlı `aciklama` alanı eklenir.
- Rozet verisi mevcut kaynaktan; ikinci istek atılmaz (sayfa yükleme kuralı: KARARLAR 2026-12-01).
- **Yazdırma:** şerit ve paneller `print:!hidden`.
- **e2e:** mevcut `data-testid="yan-menu"` testleri (`ui1-dalga1.spec.ts`, 6 yer) Sol modda aynen çalışır; testler Sol'u sabitlemek için yeni test kimliği gerekmez, çünkü varsayılan Sol kalır (pilot dışı). Yeni kimlikler: `ust-menu`, `ust-menu-baslik-<grupAdi>`, `ust-menu-panel`, `ust-menu-daha-fazla`. Üst modda `yan-menu` DOM'da bulunmaz.
- Sunucu render: tercih sunucuda bilindiği için ilk boyamada doğru menü gelir (titreme yok).

## 7. Kabul kriterleri
**Ekran görüntüleri** (`demo-ekran/ust-menu/`): (1) 1440 Üst, panel kapalı; (2) 1280 Üst, panel kapalı (sığma); (3) 1440 panel açık (Finans benzeri, açıklamalı); (4) rozetli: grup rozeti + panel içi madde rozeti + uyarı satırı; (5) klavye odağı (başlıkta ve panel maddesinde); (6) 1100 px "Daha fazla" açık; (7) Sol modu 1440 (gerileme yok); (8) 7 temadan en az 2'si.
**Test maddeleri:**
1. Pilot site kullanıcısı varsayılan Üst görür; Sol'a geçince sunucuda kalır, başka tarayıcıda da Sol.
2. Hover: başlık üstünde panel açılır; fare çapraz panele giderken kapanmaz; 200 ms dışarıda kalınca kapanır.
3. Tıklama aç/kapa; dışarı tıklama ve Esc kapatır, odak başlığa döner.
4. Klavye: Tab/Enter/oklar/Home/End/Esc yukarıdaki gibi; `aria-expanded` doğru güncellenir; axe (otomatik erişilebilirlik) hatasız.
5. Rol süzgeci: KURUL_UYESI/DENETCI/SAKIN dışı rol yetkisiz maddeyi görmez; boş kalan başlık gizlenir.
6. Aktif sayfa `aria-current="page"`; alt sayfada (ör. `/tahsilat/bildirimler`) doğru başlık vurgulanır.
7. <1024 px: çekmece aynen çalışır, şerit yok. Yazdırma önizlemesinde menü yok.
8. Mevcut e2e takımı Sol modda 37/37 yeşil kalır.

## 8. Açık sorular (Burak'a)
1. Tercihi kullanıcı başına sunucuda tutmak için küçük şema değişikliği (migration) kabul mü? (Alternatif: yalnız localStorage; cihaz değişince Sol'a döner.)
2. Pilot sitenin varsayılanı Üst olsun; demo ve yeni siteler Sol mu kalsın, yoksa tümü Üst mü?
3. Alt öğelere kısa açıklama satırı ister misiniz? (Önerim: ilk sürümde evet, ~10 madde; metinleri arge yazar, hukuk/ürün adı gerektirmez.)
