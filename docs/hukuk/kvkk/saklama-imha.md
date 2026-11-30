TASLAK — AVUKAT ONAYI BEKLİYOR

# Saklama ve İmha Süreleri (öneri tablosu)

İlke: KVKK m.4/2-d (gerekli süre kadar saklama), m.7 (silme, yok etme, anonimleştirme); Silme/Yok Etme/Anonimleştirme Yönetmeliği (RG 28.10.2017) — DOĞRULANMADI.
Süreler **öneridir**; dayanak sütunu bir kanunun açıkça o süreyi öngördüğü anlamına gelmez. Kanunda süre bulunmayan kalemler "amaç + zamanaşımı" mantığıyla önerildi. Hepsi `SiteAyar` üzerinden değiştirilebilir olmalı.

| # | Veri / kayıt | Önerilen süre | Başlangıç | Gerekçe / dayanak | Durum |
|---|---|---|---|---|---|
| S-1 | Borçlandırma, tahsilat, makbuz, mahsup kayıtları | 10 yıl | Kaydın ait olduğu yılın sonu | Dönemsel edim alacaklarında 5 yıl zamanaşımı (TBK m.147/1) + hesap verme, dava ve denetim riski; muhafazakâr 10 yıl (TBK m.146 genel süre) | DOĞRULANMADI (aidatın m.147 kapsamı avukat teyidi) |
| S-2 | Gelir-gider (işletme) defteri, gider belgeleri | 10 yıl | Yıl sonu | K-24 varsayılanı (`saklamaYil=10`) | DOĞRULANMADI |
| S-3 | Kat malikleri kurulu karar defteri, tutanak, hazirun, vekâletname | Süresiz (kalıcı) | — | Kurul kararları süresiz hüküm doğurur; tapu/ipotek ve iptal tartışmaları | Öneri; avukat teyidi |
| S-4 | İhtar, icra ön bilgi, dava/takip yazışmaları | Dosya kapanışı + 10 yıl | Dosyanın kesin kapanışı | Hakların korunması (m.5/2-e) | Öneri |
| S-5 | Malik/kiracı kimlik ve iletişim bilgisi | Mülkiyet/oturma sona erdikten sonra: borç yoksa 2 yıl, borç varsa borç kapanışı + S-1 | İlişkinin sona ermesi | Amaçla sınırlılık; olası itiraz ve devir sorunları | Öneri |
| S-6 | TCKN | Yalnızca takip açılacak/açılmış borçlularda; takip dosyası ile birlikte (S-4) | — | Veri minimizasyonu | Öneri |
| S-7 | Borç hatırlatma ve SMS/e-posta gönderim kayıtları (metin + alıcı + zaman) | 3 yıl | Gönderim | Bildirim ispatı; ileti kayıtları için ilgili yönetmelik süresi DOĞRULANMADI | DOĞRULANMADI |
| S-8 | Açık rıza / aydınlatma "okudum" kayıtları | Rızanın geri alınması veya ilişkinin sona ermesinden itibaren 10 yıl | — | İspat yükü veri sorumlusunda | Öneri |
| S-9 | Portal giriş kayıtları, denetim izi (`DenetimIzi`) | 2 yıl (finansal işlem kaydı içeren denetim izi: S-1 ile aynı) | Kayıt | m.12 güvenlik; işlem ispatı | Öneri |
| S-10 | Banka ekstresi ham dosyası (yüklenen Excel) | Eşleştirme sonrası 1 yıl; eşleşen hareket S-1'e girer | Yükleme | Ham dosya başka kişilerin verisini de içerebilir | Öneri |
| S-11 | Yapay zekâ istek/yanıt günlükleri | 30 gün | Kayıt | Hata ayıklama; maskeli veri | Öneri |
| S-12 | KVKK başvuruları ve yanıtları | 10 yıl | Yanıt | İspat; Kurula şikâyet ihtimali | Öneri |
| S-13 | Yedekler | 35 günlük döngü | — | Silinen veri yedekte en geç döngü sonunda yok olur | Öneri |
| S-14 | Talep/arıza/şikâyet kayıtları | Kapanış + 2 yıl | Kapanış | Meşru menfaat | Öneri |

## İmha usulü (öneri)
- Periyodik imha: **6 ayda bir** (Yönetmelikteki azami süre; DOĞRULANMADI). Ürün süresi dolan kayıtları listeler, yönetici onayıyla imha eder; otomatik sessiz silme yok.
- Mali kayıtlar silinmez, **anonimleştirilir**: kişi adı/iletişim kaldırılır, daire kodu ve tutar kalır (raporların toplamları bozulmaz). Bu, proje kuralı "kayıt silinmez" ile uyumludur.
- Her imha işlemi tutanakla (`DenetimIzi` + imha raporu) kayıt altına alınır; tutanak S-12 süresince saklanır.
- Saklama-imha politikası belgesinin yazılması VERBİS kayıt yükümlülüğüne bağlıdır (S-K04).

## Çakışma kuralı
Bir kayıt birden fazla satıra giriyorsa **en uzun** süre uygulanır. Devam eden takip/dava varsa süre işlemez (kilit).
