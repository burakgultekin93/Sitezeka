# Pim 6 pilot hazırlığı (ANALİZ — kod okundu, hiçbir şey çalıştırılmadı/değiştirilmedi) · 2026-12-05
Kaynak: apps/web/src/lib/{oturum,oturum-imza,db}.ts, middleware.ts, lib/veri/{kurulum-actions,baslarken,aktarim,kasa-actions,daireler}.ts, Dockerfile, render.yaml, prisma/.

## 1. Kurulum akışı
- /kurulum = `KurulumSihirbazi` -> `siteKur` (kurulum-actions.ts:15). Tek transaction: Site, SiteAyar (varsayılanlar), 9 Kalem, "Nakit Kasa" (100), AidatGrubu (aidat girildiyse), Blok+Daire (arsa payı "eşit" ise 1/N, değilse 0 = girilmedi), her daireye "Malik bilgisi girilmedi" CariHesap, kurucuya YONETICI rolü, DenetimIzi. Demo sitenin adını reddeder; seed'e bağımlı değil.
- /baslarken = kontrol listesi (baslarken.ts): daire, malik, arsa payı, ilk aidat borçlandırma, banka hesabı; "sakin davet" yakında. Yalnız sayar, kendisi iş yapmaz.
- Boş DB'den (seed'siz) kurulabilir mi? KISMEN, bugün HAYIR: (a) boş DB'de Kullanici yok; siteKur oturum yoksa kurucuyu telefon `05550000001` ile arar (kurulum-actions.ts:~57), bulamazsa rolsüz site oluşur; (b) DEMO_MODE=false iken /kurulum oturum ister, oturum için kullanıcı ister -> tavuk-yumurta. Gerekli: bootstrap script (Kullanici + Site + YONETICI rolü). [M, 2-3 sa]
- Daire/malik Excel içe aktarma (aktarim.ts, tüm sorgular siteId'li, boş sitede blok/daire kendisi yaratır; `daireYaz` :208): kod okuma ile boş siteyle uyumlu görünüyor; e2e/gerçek dosya ile DENENMEDİ. Pim 6 gerçek Excel'i önceden bir test DB'sinde denenmeli (Burak'tan örnek dosya, sahte ad/TCKN ile).
- Aidat planı: sihirbazda tek tutar (sabit/arsa payı); kalem bazlı çoklu plan sihirbazda yok, ekran "borçlandırma" ile girilir. Pim 6 aidat kuralını (sabit mi arsa payı mı, kalemler) Burak netleştirmeli.
- Açılış bakiyesi: yeni site -> daire devri yok (0). Excel "DEVIR" yalnız daire devirleri için. Kasa/banka AÇILIŞ bakiyesi için özel ekran bulamadım (grep: kasa.ts'de acilis yok) -> gerçek kasa bakiyesi başlıyorsa geçici çözüm "harici gelir" fişi; muhasebe doğruluğu için ayrı küçük iş. [M]
- Banka hesabı: `kasaHesabiEkle({ad, tur:"BANKA"})` var; IBAN alanı yok (yalnız maske, tam IBAN bilerek saklanmıyor) — kabul edilebilir.
- Yönetici kullanıcı: kullanici-yonetim.ts (KULLANICI/DENETCI/KURUL ekler; YONETICI üretmez, bootstrap gerekir). Bu dosyalar henüz commit'siz (çalışma ağacında).

## 2. DEMO_MODE=false davranışı ve sabit varsayımlar
- GİRİŞ KIRIK: `kodGonder` (oturum.ts:~50) DEMO_MODE kapalıyken "SMS sağlayıcı tanımlı değil" döner -> kimse giriş yapamaz. Geçici çözüm önerisi (en az riskli): SMS yerine yönetici tarafından üretilen tek kullanımlık kod — `pnpm pilot:kod <telefon>` scripti GirisKodu satırını (HMAC, 5 dk) yazar, Burak kodu WhatsApp'tan iletir; mevcut kodDogrula/çerez aynen kullanılır. Alternatif sabit şifre = yeni kimlik doğrulama yüzeyi, ONAY gerekir. Tavsiye: kod scripti + ERISIM_SIFRE kapısı birlikte. [M, 3 sa]. Gerçek SMS (Netgsm vb.) pilot sonrası: sözleşme + para -> Burak onayı.
- OTURUM_GIZLI zorunlu (oturum-imza.ts:23); render.yaml generateValue var, iyi. DEMO_MODE hem Dockerfile ENV hem render.yaml'da "true" -> ikisi de değişmeli.
- Demo yönetici: oturum yoksa tüm istekler YONETICI sayılır (oturum.ts:~152) — yalnız DEMO_MODE; false'ta kapanır. İstenen budur; middleware.ts:19 ve oturum.ts:~153 doğru kapatıyor.
- BUGUN SABİT (en büyük gizli risk): `daireler.ts:7 BUGUN = DEMO_BUGUN` = packages/hesap/src/demo.ts: env `DEMO_BUGUN` yoksa "2026-11-28". ~45 dosyada (panel, tahsilat, gecikme, ekstre, raporlar, takvim, talimat, düzeltme...) vade/gecikme/yaş hesabı bu tarihe göre. Gerçek veride gecikme ve "bugün" yanlış olur. Hızlı yama: DEMO_BUGUN env'i her gün elle/cron ile güncelle + yeniden başlat (S ama kırılgan, gece yarısı bayatlar). Doğru çözüm: BUGUN'u `bugun()` fonksiyonuna çevir (TR saat dilimi) [L, 4-6 sa, çok dosya -> şu an çalışan başka ajanın dosyalarıyla çakışır]. Ara çözüm: `BUGUN` modül sabiti kalsın ama DEMO_MODE=false'ta açılışta gerçek tarih + günlük yeniden başlatma [S, 1 sa].
- Takvim: `takvim.ts:9-11` SON_AY="2027-12", TAKIP_BASI="2026-06-01" (pilot için 2026-12-01 mantıklı; eski aylar "eksik" görünür) [S].
- `oturum.ts:15 DEMO_SITE_ADI="Kalevar Demo Sitesi"`: kvkk.ts:61 aydınlatma metnine site_adi olarak Kalevar yazılıyor -> gerçek siteye yanlış ad basılır [S]; daireler.ts:8 SITE_ADI, site-secim.ts:14 demo rozeti, kurulum-actions.ts:25 (yalnız ad çakışması engeli, zararsız); oturum.ts:138 demoSiteId yalnız DEMO.
- Demo sıfırla: banka/actions.ts:184, faturalar/actions.ts:153, takvim/actions.ts:92 "yalnız DEMO_MODE" korumalı; false'ta çalışmadığını DOĞRULA (gerçek veriyi silebilir) [S, test].
- Sakin davet: sakin-davet.ts:81 demoda gerçek numarayı reddeder; DEMO kapanınca gerçek numara kabul edilir ama SMS sağlayıcı yok -> "GONDERILDI_DEMO" yazar (gönderilmez). Pilotta davet kapalı tutulmalı veya linki elle iletme.
- giris/page.tsx: "DEMO · sahte veri" alt yazısı sabit, demo kullanıcı listesi DEMO_MODE'a bağlı (iyi); başlık "SiteZeka demo" [S].
- AI: ay-sonu-aciklama.ts:119 anahtar yoksa veya DEMO_MODE açıksa hazır şablon (sorunsuz). asistan-actions.ts:20 anahtar yoksa demo cevap. Pilotta anahtarsız bırakmak güvenli; anahtar konursa gerçek site verisi Anthropic'e gider -> KVKK/aydınlatma onayı gerekir. Tavsiye: Pilot-1'de ANTHROPIC_API_KEY YOK.
- Seed'e bağlı sabitler: kurulum-actions.ts telefon 05550000001; seed-*.ts; kontrol.ts (Dockerfile'da build sırasında çalışır).

## 3. Veritabanı
- schema.prisma: provider sqlite; 59 model; Decimal/Float YOK (para Int kuruş / String) -> PG'de tip sorunu yok. Enum'lar var (PG'de native enum olur, sorun değil).
- Migration'lar SQLite SQL'i (DATETIME, PRAGMA/RedefineTables) -> PG'ye taşınmaz; 13 migration atılıp tek yeni "ilk" PG migration'ı üretilir (veri yok, pilot sıfırdan: sorun değil). migration_lock.toml değişir.
- db.ts: `new PrismaClient({ datasourceUrl: "file:"+dbYolu })` SABİT dosya yolu (prisma/dev.db); DATABASE_URL PG ise yok sayılır -> db.ts değişmeli [S]. Raw SQL: uygulama kodunda yok ($queryRaw yok); yalnız e2e/yardimci/site-sil.ts (sqlite_master) — test-yalnız.
- Dockerfile build'de migrate+seed çalıştırır (DB imajın içinde) -> deploy = veri kaybı. PG'de seed adımı kalkmalı, `migrate deploy` açılışta çalışmalı.
- PG tahmini: şema/provider + db.ts + Dockerfile/render + test DB'lerinin (e2e *.db) uyarlanması + tüm testlerin PG'de koşması = 1-1,5 gün (en büyük risk testler/e2e altyapısı, SQLite dosya kopyalarına dayanıyor). Pazartesiye YETİŞMEZ.
- Alternatif (önerilen): tek sunucu + KALICI DİSK + SQLite. Render ücretsiz plan disk vermez; ücretli Render (Starter + 1 GB disk, para = Burak onayı) ya da kendi VPS/Fly volume. db.ts yolu `DATABASE_URL`'den okunacak şekilde [S]. Günlük yedek: cron `sqlite3 .backup` + şifreli kopya (3 sa kurmak+geri yükleme denemesi). Riskler: tek yazar (eşzamanlı yazmada kilit; 1 site/az kullanıcı için kabul), disk kaybı = veri kaybı (yedek dışarıda olmalı), ölçek yok. Kabul edilebilir süre: 4-8 hafta, tek site, <=1 eşzamanlı yönetici; ikinci site/ödeme entegrasyonundan önce PG'ye geç.

## 4. Çoklu site
ÖNERİ: Pim 6 için AYRI KURULUM (ayrı uygulama + ayrı DB, seed'siz). Gerekçe: (1) aynı DB'de demo kullanıcıları 05550000001-... ve herkese açık demo yönetici akışı var; DEMO_MODE=false demoyu da bozar; (2) DEMO_MODE tüm süreç için tek bayrak (demo ve gerçek aynı anda çalışamaz); (3) BUGUN/DEMO_BUGUN tek global tarih: demo 2026-11-28'e kilitli kalmak ister, pilot gerçek tarih; (4) KVKK: gerçek kişisel veri ile sahte veri ayrı olmalı, demo Render'da herkese açık; (5) demo sıfırla gerçek veriyi etkilememeli. Kod multi-tenant (siteId) ama sızıntı yüzeyini test etmedik. Maliyet: ikinci servis (Render free ile olmaz; disk gerekir).

## 5. Minimum güvenlik
- HTTPS: Render/Fly otomatik; çerez `secure` production'da (oturum.ts), httpOnly, sameSite=lax, imzalı jeton (HMAC, OTURUM_GIZLI). Eksik: giriş denemesi limiti IP bazlı yok (telefon bazlı 5 kod/10 dk + 5 deneme var, yeterli), CSRF'ye ek bir şey yok (server action + lax çerez).
- ERISIM_SIFRE kapısı pilotta açık kalsın (erisim.ts).
- Yedek/geri yükleme: HİÇ YOK bugün. Yapılmalı + bir kez geri yükleme denenmeli.
- Şifreli alanlar: yok; telefon/e-posta/ad düz metin. Tam IBAN/TCKN saklanmıyor (ibanMaske) — iyi. Pilot için disk şifrelemesi (sağlayıcı) + yedek şifreleme (gpg/age) yeterli kabul; alan düzeyi şifreleme sonraya.
- Log: DenetimIzi tablosu (kullanıcı+işlem) var; sunucu/erişim logu sağlayıcıda. Hukuki: gerçek kişisel veri işlenecekse aydınlatma metni TASLAK (avukat onayı), VERBİS/KVKK yükümlülüğü Burak+avukat kararı -> ONAY.md.

## 6. Pazartesi'ye asgari pilot (Salı: Pim 6 ile ilk kurulum)
Yetişebilir (toplam ~14-16 sa; 2 ajan paralel ile Pazartesi öğlene sığar, ama zorlayıcı):
1. Bootstrap scripti: Kullanici+Site+YONETICI (kurulum mantığı yeniden kullanılır) — 3 sa
2. Pilot giriş (script ile kod üretimi) + DEMO_MODE=false uçtan uca deneme — 3 sa
3. BUGUN: DEMO_MODE=false'ta gerçek tarih + günlük yeniden başlatma (ara çözüm) — 1,5 sa; kvkk.ts site adı, TAKIP_BASI, giris başlığı — 1 sa
4. db.ts yolu env'den + Dockerfile/render pilot varyantı (seed'siz, kalıcı disk) — 2 sa (disk ücreti için Burak onayı ŞART, Pazartesi sabahına kadar)
5. Günlük yedek + geri yükleme denemesi — 3 sa
6. Excel içe aktarma boş-site uçtan uca deneme (sahte Pim 6 benzeri dosya) + QA — 2 sa
Pazartesi'ye YETİŞMEYEN: PostgreSQL geçişi; gerçek SMS; BUGUN'un tam doğru (`bugun()`, L) çözümü; kasa/banka açılış bakiyesi ekranı; alan şifreleme; aydınlatma metni avukat onayı (Burak'ın avukatı); kalem bazlı çoklu aidat planı sihirbazı; sakin portalı/davet (kapalı kalsın); AI açma.
Salı için Burak'tan gereken: Pim 6 daire listesi/malik/arsa payı Excel'i (Pazartesi öğlene kadar), aidat kuralı, kasa/banka açılış tutarı, kullanıcı telefonları, hosting/disk onayı.
Gerçekçi uyarı: tarih/giriş/yedek 1-3. maddeler bitmeden gerçek veri GİRİLMEMELİ; yetişmezse Salı "demo ortamında prova, veri girişi Çarşamba" olarak kaydır.
