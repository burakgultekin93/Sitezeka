# KART-V2: Kişi kartı ve daire kartı — daha az tıklama, daha net eylem

Durum: ÖNERİ (Müdür onayı bekliyor). Kod yok. Kapsam: bir frontend turu.
İncelenen: kisi-karti.tsx, daire-islemleri.tsx, daire-kisayollari.tsx, kisayol-cubugu.tsx, ks1 ekran görüntüleri (1440/390), ui-1 spec.

## 1. Kısa tanı (8 madde)

1. **Sekme + simge + alt düğme = aynı iş, üç yol.** Daire kartında "Tahsilat", "Borç dökümü", "Cari hesap" hem sekme, hem kısayol simgesi (ilk 3 simge); "Tahsilat işle" ayrıca alt çubukta. Kişi kartında Tahsilat/Cari/Daireler de hem sekme hem simge. UI-1 ilkesi ("sekme = bilgi, düğme = eylem") bozuldu.
2. **Simgeler yalnız ikon, 7-8 adet.** Daire kartında cüzdan, dolar-belge, belge, iki ok, kişi, geçmiş, yazıcı. "Borç dökümü" ile "Cari ekstresi" ve "Hesap hareketleri" yan yana ve birbirine benzer; yeni kullanıcı ezberlemek zorunda. Tek vurgulu simge var, o da sekmeyle aynı işi yapıyor.
3. **Özet sekmesi "kimlik kartı", "durum" değil.** Daire Özet'inde m², arsa payı, bölüm türü (sabit bilgi) ilk bakışta; ama icra durumu (listede "İcrada" rozeti var, kartta yok), vadesi geçmiş kaç ay, son ihtar/borç yazısı, açık ödeme bildirimi, KVKK/rıza eksikliği yok. Kiracı satırı hizasız (ekran görüntüsü).
4. **İletişim bir tık uzakta.** Kişi kartında telefon yalnız `tel:` bağlantısı; WhatsApp yok, kopyala yok. Daire kartında telefon hiç görünmez, önce kişi kartına geçmek gerekir (2 tık + geri).
5. **Mobil kişi kartı (390).** Borç/Yaklaşan/Avans 3 kutu dikey dizilip ekranın yarısını yiyor; asıl iletişim bilgisi aşağıda. Sekme şeridi taşıyor ("Geçmiş" kesik). Kişi kartında alt eylem çubuğu yok, daire kartında var (tutarsız).
6. **Geçiş kopuk.** Daire → kişi: "← Daire A-2" geri düğmesi var (iyi). Kişi → daire → başka kişi sonrasında geri yığını tek seviye; kişiden açılan dairede kişi adına dönüş yok. Çok daireli kişide her geçiş önce "hangi daire?" şeridi soruyor (+1 tık).
7. **Klavye yok.** Panelde Esc dışında kısayol yok; Tahsilat en sık iş ama fareyle 2-3 tık.
8. **Yönetici notu / hatırlatma taslağı yok.** "Aradım, cuma ödeyecek" gibi not kartta tutulamıyor; yöneticinin zihni ve Excel'i kullanılıyor. (Not = yeni veri, kişisel veri riski: kısa ve opsiyonel tutulmalı.)

## 2. Soruların yanıtı (özet)

**Sık 5 iş ve tıklama (bugün → hedef), liste satırından başlayarak:**

| İş | Bugün | Hedef |
|---|---|---|
| Tahsilat gir | satır → kart → (simge ya da sekme ya da alt düğme) → form = 3 tık | satırda hover "Tahsilat" ya da kartta `T` = 1-2 tık |
| Bu dairenin borcu ne, neden? | kart açılır → Borç dökümü sekmesi = 2 tık | Özet'te "borç nedenleri" ilk 3 kalem satır içi = 1 tık |
| Sakini ara / yaz | daire → kişi (2) → telefon (3) | Özet'te malik/kiracı yanında 📞 / WhatsApp = 2 tık |
| Borç yazısı / hatırlatma | simge (yazıcı) ya da kişi → seçim şeridi = 2-4 tık | alt çubukta "Hatırlatma taslağı" = 2 tık |
| Makbuz bul / yeniden yazdır | kart → Tahsilat sekmesi → makbuz = 3 tık | Özet'te "Son ödeme" satırı makbuza bağlantı = 2 tık |

**Tekrar/çift yol:** madde 1 ve 2. Çözüm: sekme = bilgi; eylem = yalnız alt çubuk + 2 etiketli düğme; çoğu simge "⋯ Diğer" altına.
**Simge:** en sık 2 eylem etiketli düğme (Tahsilat işle = birincil dolu; Hatırlatma taslağı = ikincil), geri kalanı simge ya da "⋯". Sıra: para (tahsilat) → iletişim → belge (yazdır, ekstre) → geçmiş. Renk: yalnız birincil dolu; diğerleri nötr (borç turuncu, alacak yeşil kuralı korunur).
**Breadcrumb:** tam breadcrumb gerekmez; başlık üstünde tek satır iz yeterli: `A-2 › Tuğba Eroğlu` (her parça tıklanır). Geri düğmesi bunun yerine geçer.

## 3. Öneriler

| # | Öneri | Değer | Efor | Öncelik |
|---|---|---|---|---|
| 1 | Alt eylem çubuğu iki kartta ortak: birincil "Tahsilat işle" (kişi kartında da; çok daireli kişide son borçlu daire önseçili), ikincil "Hatırlatma taslağı", sağda "⋯ Diğer" | Tek kalıp; Tahsilat 1-2 tık | M | 1 |
| 2 | Kısayol simgelerini 7-8 → en çok 4'e indir: Tahsilat (vurgu, **etiketli** masaüstünde), Kişi/Daire kartı, Yazdır, "⋯" (ekstre, hareketler, eski kişiler, borç yazısı). Sekmeyle çakışanlar (Borç dökümü, Cari) simge olmaktan çıkar | Çift yol biter; anlaşılırlık | S | 1 |
| 3 | Özet "durum bandı": sakin satırı (ad + 📞 + WhatsApp + kopyala), rozet şeridi (İcrada, N ay gecikmiş, bekleyen ödeme bildirimi, rıza/KVKK eksik, son ihtar tarihi). Sabit bilgiler (m², arsa payı, tür) alta, soluk | İlk bakışta "ne yapmalıyım" | M | 1 |
| 4 | Telefon/WhatsApp tıkla: `tel:` ve `https://wa.me/<no>` (yeni sekme, mesaj metni önceden **yazılmaz**; yalnız sohbet açılır). Demo modunda (`DEMO_MODE=true`) bağlantı yerine "Demo: arama/WhatsApp simüle edildi" bilgi kutusu | 2 tık ile iletişim | S | 1 |
| 5 | Klavye: kart açıkken `T` tahsilat, `K` kişi/daire karşı kart, `Y` yazdır, `?` kısayol listesi, `←/Esc` geri/kapat. Girdi alanındayken devre dışı; ipuçları simge ve düğmede yazılı | Hız (güç kullanıcısı) | S | 2 |
| 6 | Hatırlatma taslağı: tek düğme, kural tabanlı metin (maskeli: tutar/daire yok, yalnız "portalda yeni bilgi"; SMS kuralı ONAY-22) ya da yönetici için **panoya kopyalanacak** uzun taslak; durumu `TASLAK`, asla "gönderildi" yazmaz. AI gerekmez | Sık iş, 2 tık | M | 2 |
| 7 | Mobil 390: bakiye üçlüsü tek yatay satır (Borç büyük, diğerleri küçük yan yana); sekme şeridi kaydırılabilir + aktif görünür; alt çubuk sticky (safe-area); 📞 büyük dokunma hedefi | Telefonda kullanılabilirlik | S | 1 |
| 8 | İz satırı `A-2 › Tuğba Eroğlu` (tıklanır) ve kişi→daire→kişi geçişinde 2 seviyeli geri | Gidip-gelme netliği | S | 2 |
| 9 | Hızlı not (kişi başına tek satır, son 3 not): yeni tablo, saklama ve KVKK kuralı gerekir | Yönetici zihin yükü | M-L | 3 (bu tura alma; hukuk ajanı + ONAY) |
| 10 | Son ödeme satırından makbuza doğrudan bağlantı | -1 tık | S | 3 |
| 11 | Özette "borç nedenleri" ilk 3 kalem | -1 tık | M | 3 |

## 4. Önerilen ilk tur kapsamı (en fazla 8)

1. Ortak alt eylem çubuğu: iki kartta "Tahsilat işle" + "Hatırlatma taslağı" + "⋯" (öneri 1, 6).
2. Kısayol simgelerini en çok 4'e indir, Tahsilat etiketli; kalanlar "⋯" altında (öneri 2).
3. Özet durum bandı: rozet şeridi (icra, gecikme ayı, bekleyen ödeme bildirimi, rıza eksik) için mevcut veriyi kullan; yeni sorgu yalnız gerekliyse (öneri 3).
4. Sakin satırı: 📞 / WhatsApp / kopyala; demo kuralı (öneri 4).
5. Klavye `T`, `K`, `Y`, `?` + Esc (öneri 5).
6. Mobil 390: kompakt bakiye satırı, sticky alt çubuk, sekme kaydırma (öneri 7).
7. Kiracı satır hizası ve kişi kartı "Tahsilat işle" düğmesi tutarlılığı (kozmetik).
8. İz satırı `A-2 › Kişi` (öneri 8).

Dışarıda: hızlı not (hukuk/KVKK onayı), borç nedenleri, makbuz bağlantısı.

## 5. Kabul kriterleri

- Daire kartında Tahsilat'a satırdan 2 tıkta, kart açıkken `T` ile 1 tuşta ulaşılır; form odağı tutar alanındadır.
- Aynı eylem için en çok iki yol vardır (alt çubuk + klavye); sekme ile çakışan simge kalmaz. Eski kısayol testid'leri e2e'de güncellenir.
- Özet'te borçlu bir daire için ilk ekranda (1440 ve 390) borç, telefon eylemi ve en az bir durum rozeti görünür; icralı dairede "İcrada" rozeti kartta da görünür.
- Telefon/WhatsApp bağlantıları pilotta (`DEMO_MODE=false`) gerçek açılır; demoda hiçbir dış bağlantı açılmaz, "simüle edildi" gösterilir. WhatsApp'a mesaj metni önceden doldurulmaz.
- Hatırlatma taslağı hiçbir şey göndermez; çıktı `TASLAK` etiketli, SMS metninde tutar/daire/ad yok; DenetimIzi'ne "taslak hazırlandı" yazılır (kişi adı iz metninde yok).
- Sessiz para işlemi yok: kişi kartındaki "Tahsilat işle" mevcut formu (onay adımlı) açar, kendiliğinden kayıt yapmaz; "T" yalnız formu açar.
- Kişisel veri: yeni alan/tablo yok; maskeli kişide (yetkisiz) telefon/WhatsApp düğmesi hiç çıkmaz.
- 390px: yatay kaydırma yok (sekme şeridi hariç), dokunma hedefi ≥44px, alt çubuk safe-area ile görünür; ekran görüntüsü 1440 ve 390 `demo-ekran/kart-v2/`.
- Mevcut e2e (37/37) yeşil; yeni e2e: `T` kısayolu, rozet şeridi, demo telefon davranışı.

## 6. Burak'a sorular (en fazla 3)

1. Tahsilat, kişi kartında da birincil düğme olsun mu (çok daireli kişide hangi daireye işleneceği önseçili ve görünür)? Önerim: evet.
2. WhatsApp bağlantısı pilotta açık olsun mu (yalnız sohbet açar; mesaj yazmaz, veri sunucudan çıkmaz, ama telefon numarası WhatsApp'a gider)? KVKK açısından hukuk görüşü ister misiniz? Önerim: evet, hukuk ajanına bir not.
3. "Hızlı not" ikinci tura kalsın mı (kişisel veri içerebilir; saklama süresi ve erişim kuralı ONAY gerektirir)? Önerim: kalsın.

AÇIK SORU: Rozet şeridindeki "rıza eksik" mevcut RizaKaydi verisinden güvenilir hesaplanabiliyor mu (backend doğrulasın); yoksa ilk turda rozet çıkarılır.
