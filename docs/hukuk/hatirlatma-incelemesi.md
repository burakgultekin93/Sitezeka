TASLAK — AVUKAT ONAYI BEKLİYOR

# Borç hatırlatma taslakları — dil incelemesi (G-37)

Kapsam: `packages/asistan/src/araclar.ts` (satır 188-226, `taslakMetni`, `hatirlatmaTaslagi`) ve `tests/asistan.test.ts` (satır 244-249). `bicim.ts` içinde hatırlatma şablonu bulunamadı (yalnızca biçim yardımcıları; DOĞRULANMADI: tam okunmadı, arama sonucu boş).
Not: Bu belge kesin hukuki görüş değildir; mevzuat atıfları Resmî Gazete/mevzuat.gov.tr metninden doğrulanana kadar DOĞRULANMADI'dır.

## 1. Mevcut metin: bulgular

Mevcut şablon (özet): "{tarih} itibarıyla {daire} no'lu bağımsız bölümünüze ait toplam borç X olarak görünmektedir (anapara, gecikme tazminatı; kalemler). N aylık aidat ödemeniz açık görünmektedir." + NAZIK: "ödemenizi yapmışsanız dikkate almayınız... ödeme planı için ulaşabilirsiniz"; RESMI: "en kısa sürede ödenmesini, ödeme yapılmışsa dekontun iletilmesini rica ederiz".

Olumlu:
- Tehdit, icra, haciz, dava, ihtar ifadesi yok; test (satır 244-249) bunu regex ile denetliyor.
- "görünmektedir" dili (kayıt esaslı, kesin hüküm değil) uygun; "yanlışlık" ve ödeme planı kapısı NAZIK tonda var.
- Taslak, yönetici onayı olmadan gönderilmiyor; her daireye ayrı metin.

Eksik / riskli:
1. Gecikme tazminatının dayanağı yok: "gecikme tazminatı" tutarı açıklamasız yazılıyor. KMK m.20 atfı ve hesap yöntemi (oran, dönem) belirtilmeli. Oran/yöntem metne SABİT yazılmamalı; kural DOĞRULANMADI (m.20 güncel metni, 7579 değişikliği kontrol edilecek) ve hesap varsayımı (basit/bileşik, ay kesri) Müdür/Burak ONAY maddesi.
2. Tutarların "bilgi amaçlı / kayıtlara göre" niteliği ve hesap tarihi açık yazılmıyor; tarih var ama "kayıtlarımıza göre, bilgilendirme amaçlı" yok. Ödemeden sonra tutar değişebilir (tazminat işlemeye devam eder) uyarısı yok.
3. Ödeme yolu yok (IBAN/ödeme kanalı, açıklamaya yazılacak daire bilgisi). Yer tutucu olarak `{{odeme_yolu}}` eklenmesi önerilir; gerçek IBAN demo'da kullanılmaz.
4. İtiraz/iletişim kanalı genel ("bize ulaşabilirsiniz"); somut kanal ve hata bildirme imkânı yok.
5. RESMI tonda "en kısa sürede ödenmesini ... rica ederiz" belirsiz süre; baskı sayılmaz ama süre önerisi (`{{son_odeme_onerisi}}`) "öneri" olarak sunulmalı, bağlayıcı süre/ihtar etkisi çağrıştırmamalı. İhtarname ayrı şablondur (sablonlar/ihtarname); bu metin ihtar değildir ve öyle görünmemelidir.
6. "No'lu bağımsız bölüm maliki/kiracısı" hitabı (malik adı yoksa): kiracıya borç bildirimi hukuki ilişki açısından sorunlu olabilir (aidat borçlusu kural olarak kat maliki; kiracı sorumluluğu sözleşmeye/m.20 son fıkra kurgusuna bağlı, DOĞRULANMADI). Hitap malik adı yoksa taslak üretilmemeli veya yönetici uyarısı verilmeli.
7. "N aylık aidat ödemeniz açık" cümlesi kişiyi damgalayıcı sayılmaz; yine de gecikme süresi vurgusu RESMI tonda gereksiz. Önerilen metinde kaldırıldı/yumuşatıldı.
8. Başlık "TASLAK — YÖNETİCİ ONAYI BEKLİYOR" (araclar.ts:190). Proje kuralı hukuki metinlerde `TASLAK — AVUKAT ONAYI BEKLİYOR` ister; hatırlatma günlük yönetim yazışması olduğundan yönetici onayı mantıklı olabilir, ama fark Müdür'e ONAY maddesi (kural 4 ile uyum).
9. Test regex'i `/ihtar/` yakalıyor ama "yasal yollara", "hukuki işlem", "sonuçlarına katlanmak", "tahsil", "ilan", "pano", "diğer sakinler" ifadelerini yakalamıyor. Genişletilmeli.

## 2. KVKK

- Metin yalnızca ilgili daireye özel üretiliyor (daire bazlı ayrı taslak); doğru. Başka daire/kişi adı, toplam site borcu, sıralama metne girmemeli (şu an girmiyor).
- Borç bilgisi kişisel veridir (kimliği belirli kişiye bağlı mali bilgi; özel nitelikli değil, ancak yüksek etki). Yönetim = veri sorumlusu, SiteZeka = veri işleyen (6698 m.3, m.12; DOĞRULANMADI madde atıfları).
- Ortak alana (pano, WhatsApp grubu, asansör ilanı) asılması/paylaşılması: ayrı UYARI gerekir. Bu metin yalnız muhataba iletim için tasarlanmıştır; ortak alanda paylaşım veri işleme amacına ve ölçülülük ilkesine aykırılık riski taşır (m.4; DOĞRULANMADI). Önerilen: UI'da taslak ekranında sabit uyarı ve "Kopyala" yerine kanal bazlı gönder; grup kanalına gönderim seçeneği hiç sunulmasın.
- Aydınlatma atfı: Mesaj içinde uzun aydınlatma gerekmez; ancak tek satırlık atıf ("Kişisel verileriniz site yönetimi tarafından aidat takibi amacıyla işlenir; ayrıntılar için aydınlatma metnine bakınız: {{aydinlatma_baglanti}}") önerilir. Aydınlatma yükümlülüğü asıl olarak veri toplanırken (m.10) yerine getirilir; bu atıf ek güvence.
- SMS gibi kısa kanalda tutar ve daire ayrıntısı yerine "bilgi için portal/iletişim" yaklaşımı (veri minimizasyonu) düşünülmeli; telefon başka kişide olabilir.
- Loglama: taslak metni DB'de saklanıyorsa saklama-imha politikasına bağlanmalı. LLM'e giden veride isim/tutar maskeleme (llmVeri yalnız daire/ton gönderiyor) uygun.

## 3. İYS / ticari ileti (kısa not)

- Borç/aidat bildirimi, ticari ileti değil, işlem/bilgilendirme niteliğindedir (6563 ve Yönetmelik; DOĞRULANMADI, tanım maddesi doğrulanacak). İYS onayı kural olarak gerekmez; ancak metne reklam/tanıtım/kampanya içeriği eklenmemeli (SiteZeka'yı tanıtan satır, link vb. ileti niteliğini değiştirebilir).
- Pilot SMS: gönderici başlığı/operatör kayıtları, "bilgilendirme" etiketi, kişi başına gönderim kaydı (kim/ne zaman onayladı), muhatap telefonu doğrulaması, yanlış numara riski (başkasına borç bilgisi gitmesi = KVKK ihlali), vazgeçme/ret kanalı yine de sunulmalı. Demo'da gerçek SMS yok.
- SMS'e tam borç dökümü koymayın; kısa metin + portal/iletişim.

## 4. Önerilen tam metinler

Her ikisi başta `TASLAK — YÖNETİCİ ONAYI BEKLİYOR (gönderilmedi)` taşır (başlık kararı bkz. 1.8). Yer tutucular: {{daire}}, {{malik_ad}}, {{donemler}}, {{anapara}}, {{tazminat}}, {{toplam}}, {{son_odeme_onerisi}}, {{iletisim}}; ek öneri: {{tarih}}, {{site_ad}}, {{odeme_yolu}}, {{aydinlatma_baglanti}}.

### NAZIK
```
Sayın {{malik_ad}},

{{site_ad}} yönetiminden iyi günler dileriz.
Kayıtlarımıza göre {{tarih}} itibarıyla {{daire}} no'lu bağımsız bölümünüze ait {{donemler}} dönemlerine ilişkin ödenmemiş tutar görünmektedir:
Anapara: {{anapara}}
Gecikme tazminatı: {{tazminat}} (Kat Mülkiyeti Kanunu m.20 uyarınca hesaplanmıştır [DOĞRULANMADI: atıf avukat onayında kesinleşecek])
Toplam: {{toplam}}
Bu tutarlar bilgilendirme amaçlıdır; ödeme tarihine göre değişebilir.

Ödemeyi yaptıysanız bu mesajı dikkate almayınız. Bir yanlışlık gördüğünüzü düşünüyorsanız veya ödeme konusunda görüşmek isterseniz {{iletisim}} üzerinden bize ulaşabilirsiniz.
Ödeme yolu: {{odeme_yolu}} (açıklama kısmına daire numaranızı yazmanız eşleştirmeyi kolaylaştırır). Önerilen ödeme tarihi: {{son_odeme_onerisi}}.

Bu mesaj yalnızca sizinle paylaşılmıştır. Kişisel verileriniz aidat takibi amacıyla işlenir: {{aydinlatma_baglanti}}

Teşekkür ederiz.
{{site_ad}} Yönetimi
```

### RESMI
```
Sayın {{malik_ad}},

{{tarih}} tarihli kayıtlarımıza göre {{daire}} no'lu bağımsız bölümünüze ait {{donemler}} dönemleri için aşağıdaki tutarlar ödenmemiş görünmektedir:
Anapara: {{anapara}}
Gecikme tazminatı: {{tazminat}} (Kat Mülkiyeti Kanunu m.20 uyarınca hesaplanmıştır [DOĞRULANMADI])
Toplam: {{toplam}}
Tutarlar bilgi amaçlıdır; ödeme tarihine göre güncellenebilir.

Ödemenin {{son_odeme_onerisi}} tarihine kadar {{odeme_yolu}} üzerinden yapılmasını rica ederiz. Ödeme yapılmışsa dekontun, tutarlara itiraz veya düzeltme talebiniz varsa gerekçenizin {{iletisim}} adresine iletilmesi yeterlidir. Ödeme planı için görüşme talep edebilirsiniz.

Bu bildirim yalnızca ilgili bağımsız bölüm maliki için hazırlanmıştır; üçüncü kişilerle veya ortak alanlarda paylaşılmamalıdır. Kişisel verilere ilişkin bilgilendirme: {{aydinlatma_baglanti}}

{{site_ad}} Yönetimi
```

Üslup notları: "yasal yollara", "icra", "ihtar", "haciz", "dava", "gecikmeniz sebebiyle", "son uyarı", "derhal" kullanılmamıştır. Süre "öneri/rica" olarak sunulmuştur.

## 5. Backend kod değişikliği listesi

1. `packages/asistan/src/araclar.ts` `taslakMetni`: tutarları ayrı satırlara böl; m.20 atıf cümlesi (atıf metni sabit sabitte, DOĞRULANMADI işareti avukat onayına kadar kalsın); "bilgilendirme amaçlıdır, ödeme tarihine göre değişebilir" satırı ekle.
2. Aynı fonksiyon: `{{odeme_yolu}}`, `{{iletisim}}`, `{{son_odeme_onerisi}}`, `{{aydinlatma_baglanti}}` alanlarını `AsistanVeri` içindeki site ayarlarından doldur (demo: sahte değer); eksikse metinde "[eksik: ...]" bırakıp yöneticiye uyarı ver.
3. `taslakMetni`: RESMI tondaki "en kısa sürede" ifadesini öneri tarihli "rica" cümlesiyle değiştir; "N aylık aidat ödemeniz açık" cümlesini kaldır ({{donemler}} ile değiştir).
4. `taslakMetni`: malik adı yoksa "maliki/kiracısı" hitabı yerine taslak üretme veya uyarı döndür (`hatirlatmaTaslagi` içinde `uyari` alanı).
5. `packages/asistan/src/tipler.ts`: `Taslak` tipine `uyari?: string[]` ve `kanal?: "EPOSTA"|"SMS"|"PORTAL"` ekle; "GRUP/PANO" kanalı tanımlama.
6. `hatirlatmaTaslagi` çıktısına (`filtre`/`ozet`) sabit KVKK uyarısı: "Metin yalnızca ilgili daireye özeldir; pano/WhatsApp grubunda paylaşmayın." UI (apps/web) taslak ekranında aynı uyarıyı göster (frontend'e bildir).
7. SMS kanalı (pilot) için ayrı kısa şablon: tutar dökümü yok, "ayrıntı için {{iletisim}}"; reklam/tanıtım içeriği yok.
8. `packages/asistan/tests/asistan.test.ts` (satır 244-249): regex'i `/icra|haciz|dava|ihtar|yasal yol|hukuki işlem|son uyarı|derhal|tahsil/i` olarak genişlet; ek testler: m.20 atfı ve "bilgi" ifadesi var; başka daire kodu/ismi içermiyor; yer tutucu kalıntısı `{{` yok; ortak alan uyarısı çıktıda var.
9. Başlık sabiti (`TASLAK_BASLIK`, araclar.ts:190): "YÖNETİCİ" mi "AVUKAT" mı kararı bekleniyor (aşağıda ONAY).
10. `bicim.ts`: hatırlatma şablonu yok; değişiklik gerekmez (tl/tarih biçimi kullanılıyor).

## ONAY / açık sorular (Müdür → Burak)
- Gecikme tazminatı: oran, basit/bileşik, ay kesri hesabı ve m.20 güncel metin (7579) doğrulaması.
- Metne m.20 atfının yazılıp yazılmayacağı ve atıf cümlesi.
- Başlık: "YÖNETİCİ ONAYI" vs "AVUKAT ONAYI".
- Kiracıya hitap/gönderim yapılıp yapılmayacağı.
- SMS pilotunda içerik düzeyi (tutar yazılsın mı).
