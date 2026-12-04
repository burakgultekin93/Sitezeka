# Karar Kaydı

| Tarih | Karar | Gerekçe | Kim |
|---|---|---|---|
| 2026-11-28 | Önce demo; ödeme (PayTR) ve gerçek SMS sonraki aşama | Hızlı geri bildirim, düşük maliyet | Burak |
| 2026-11-28 | 8 ajanlı yapı; Müdür = ana oturum (opus, sadece plan/denetim), basit işler haiku | Kalite + Pro plan limiti | Burak |
| 2026-11-28 | Kod GitHub'da, belgeler Google Drive'da | Drive kod senkronuna uygun değil; çift kopya | Burak |
| 2026-11-28 | Para hesabı decimal.js, kuruş hassasiyeti, ROUND_HALF_UP | Finansal doğruluk | Müdür (Burak onayı bekliyor) |
| 2026-11-27 | Ana oturum her zaman Müdür (opus, settings.json `agent: mudur`); Müdür yetkileri (ajan başlatma, görev dağıtma, onay, push/birleştirme) yalnızca onda; 7 alt ajan sonnet/haiku, en az yetki | Tek yönetim noktası, limit kontrolü | Burak |
| 2026-11-28 | SMS sağlayıcı pilotta İleti Merkezi ile test, sonra hacim teklifi (Netgsm/Turkcell) | Ücretsiz test kredisi, net API | Burak (öneri) |
| 2026-11-28 | Demoda fatura dağıtım anahtarı 2 tane: eşit + arsa payı; varsayılan mahsup sırasını hukuk önerir, Burak onaylar | Kapsam küçük; hukuki konu | Müdür |
| 2026-11-28 | Pilotta kişisel veri Claude API'ye yalnızca maskeli gider (isim yok, daire kodu); alan minimizasyonu (ONAY-05=A) | KVKK + AI özellikleri korunur | Burak |
| 2026-11-28 | Ürün adı geçici olarak SiteZeka (ONAY-01) | Demo öncesi kesinleşir | Burak |
| 2026-11-28 | Teknoloji yığını CLAUDE.md'deki gibi onaylandı (ONAY-02) | Aşama 1 başlayabilir | Burak |
| 2026-11-28 | AI: DEMO_MODE hazır cevap, API anahtarı isteğe bağlı (ONAY-03) | Maliyet sıfır, demo bozulmaz | Burak |
| 2026-11-28 | Gecikme tazminatı: iki yöntem site ayarı, varsayılan gün bazlı (aylık %5 ÷ 30 × gün); tam ay yalnız yönetim planı/kurul kararı dayanağıyla (ONAY-04) | KMK m.20 "geciktiği günler" ifadesi (DOĞRULANMADI, İŞ-07) | Burak |
| 2026-11-28 | Mahsup: site ayarı, varsayılan ESKI_BORC_ONCE + TAZMINAT_ONCE (ONAY-06) | TBK m.100 okuması | Burak |
| 2026-11-28 | Hesap ayrıntıları: bölen 30, dönem sonu yuvarlama, B'de tamamlanan ay, kuruş artığı A-1'den sırayla, tatil kaydırması yok (ONAY-07) | Demo için; avukata soru listesi | Burak |
| 2026-11-28 | Müdür, denetimden geçen her işi Burak'a sormadan commit eder ve onaylı planı (PLAN-DEMO) kendisi yürütür; Burak'a yalnızca push/birleştirme, para harcama, dışarı giden iş, yeni teknoloji/paket ve yeni hukuki/hesap varsayımı sorulur | Hız; Burak'ın yükünü azaltmak | Burak |
| 2026-11-28 | Para alanları kuruş Int (demo/SQLite); pilotta PostgreSQL'e geçişte BigInt/Decimal; toplamlar uygulamada decimal.js ile; siteId çapraz-tenant kontrolü servis katmanında | 32-bit sınır (~21,4 M ₺) tek tutar için yeterli; float yok | Müdür |
| 2026-11-28 | Fazla ödeme demoda alacak bakiyesi olarak gösterilir, sonraki borca otomatik mahsup edilmez (HS-24; ileride site ayarı) | AI/sistem sessiz para işlemi yapmaz ilkesi; DOĞRULANMADI | Müdür |
| 2026-11-28 | Kuruş artığı (ONAY-07 açıklaması): kesri büyük olana; beraberlikte önce arsa payı büyük, sonra A-1 sırası (kurallar.md s.86). ESIT anahtarda da aynı kural | Motor ve kural kartı uyumlu; avukat listesine (İŞ-08) eklendi | Müdür |
| 2026-11-28 | Demo bitene kadar Burak tüm Müdür önerilerini önceden onayladı; Müdür onay beklemeden önerdiği seçenekle ilerler, kararları ONAY.md'ye 'toplu onay' olarak işler. Demo sonunda Burak hepsini inceleyip rapor verecek. İstisna: para harcama, dışarı gönderim, push yapılmaz | Demo hızı | Burak |
| 2026-11-28 | Asistan: "3 aydan fazla" = en az 3 aylık vadesi geçmiş açık aidat (>=3); hatırlatmada anapara + motor tazminatı yazılır (toplu onay) | Demo verisiyle uyum, rakam uydurmama | Müdür |
| 2026-11-28 | Faturadan oluşan tahakkukun vadesi = faturanın son ödeme tarihi; geçmişteyse bugün+15 gün (toplu onay) | Yeni borç anında gecikmiş görünmesin | Müdür |
| 2026-11-28 | Hatırlatma dili (G-37, toplu onay): gecikme yöntemi ONAY-04 gibi; atıf "KMK m.20 uyarınca"; ürün başlığı "TASLAK — YÖNETİCİ ONAYI BEKLİYOR (gönderilmedi)" kalır; malik adı yoksa "Sayın {daire} sakini"; pilot SMS'te tutar dökümü yok, yalnızca portal bağlantısı | Hukuk incelemesi; KVKK/İYS riski düşük tutma | Müdür |
| 2026-11-28 | Sakin portalı demo girişi daire koduyla (kimlik doğrulama yok; pilotta OTP zorunlu); ödeme bildirimi DenetimIzi'nde bekler, bakiye değişmez; pilotta ayrı OdemeBildirimi tablosu (toplu onay) | Demo kapsamı küçük; AI/sistem sessiz para işlemi yapmaz | Müdür |
| 2026-11-28 | Demo kapanışında fiyat/ücretsiz deneme sözü verilmez ("konuşuruz"); fiyat Burak'ın demo sonrası kararı | Fiyat dışarı giden taahhüt | Müdür |
| 2026-11-29 | Finans seed: Ekim ortak giderleri demo için ödenmemiş (Ödenecekler listesi dolu görünsün); aidattan karşılanan giderler yalnız 7xx/320 fişi | Demo gösterimi; 120 uzlaşması korunur | Müdür |
| 2026-11-29 | Toplu SMS varsayılanı 'sadeleştir' (Türkçe karakter → GSM-7, tek parça); e-postada Türkçe karakter korunur; SMS'te tutar 'TL' | Kredi tasarrufu (borç SMS'i 3 parça yerine 1) | Müdür (toplu onay) |
| 2026-12-01 | Menü 8 başlığa toplandı (alt adresler aynı); başlıklarda bekleyen iş rozeti (gecikmiş daire, eşleşmeyen banka hareketi, girilmemiş fatura, eksik yükümlülük); AI Asistan ve İletişim üst çubukta; 'Elle giriş her yerde': fatura (Fotoğraf çek/yükle + Elle gir), banka hareketi, daire/devir (aktarım doğrulamasıyla; demo sitede kapalı); listelerde ortak arama/sayfalama/yazdır (Daireler, Cari, Banka) | Burak onayı (V3 P0-1, P0-1b, P0-2, P0-8); elle girilen kayıt aynı doğrulama ve denetim izinden geçer | Burak + Müdür |
| 2026-12-01 | Ayarlar>Tahsilat: mahsup ve tazminat/anapara sırası seçenekli, her seçenekte GEÇİCİ dayanak metni (TASLAK) + 'yönetim planını da kontrol edin' uyarısı; Hukuk: ihtar tüm borçlu dairelere her zaman çekilebilir, 'gerekmeyebilir' yalnız bilgi notu | Burak talebi 2026-11-30; metinler docs/hukuk/ayar-mahsup-metinleri.md (hukuk bağlamı kesinleştirecek) | Burak + Müdür |
| 2026-12-01 | Rapor/mizan hızı: rapor bağlamı ve menü rozetleri sunucu içi sürümlü önbellekte (her `db` yazması sürümü artırır, 60 sn güvenlik ömrü); rapor dönem düğmeleri 250 ms bekleyip tam sayfa yükler (istemci geçişi yayın derlemesinde bazen ekrana yansımıyordu) | Render ücretsiz planda (0,1 CPU) ay/dönem tıklamaları sunucuyu kilitliyordu; 12 hızlı tıkta sunucu işi ~1,2 sn CPU -> ~20 ms | Müdür (Burak bildirimi) |
| 2026-12-04 | Hukuk varsayımları onaylandı: docs/hukuk/avukat-sorulari.md'deki mevcut varsayımlar (gecikme tazminatı gün bazlı, kiracı müteselsil, nisap modeli, ihtar eşiği vb.) ürün varsayılanı olarak kesinleşir; İŞ-07 ve İŞ-08 kapandı. Hukuki metinlerde "TASLAK — AVUKAT ONAYI BEKLİYOR" başlığı kuralı sürer | Burak avukat gözüyle inceledi | Burak |
| 2026-12-04 | Menü, renklendirme ve tema başka oturumda yapılıyor: bu dönemde menü bileşenine, globals.css'e, tailwind ayarına ve kenar menüye DOKUNULMAZ | Çakışma önleme | Burak |
