TASLAK — AVUKAT ONAYI BEKLİYOR

# KVKK Notu: Kişi/Daire Kartındaki "WhatsApp" Düğmesi (ONAY-73)

Tarih: 2026-12-12 · Hazırlayan: hukuk ajanı (taslak; son onay avukat Burak Gültekin'dedir)

## 0. Olgu (ürün tasarımı)
Düğme yalnızca `https://wa.me/<telefon>` bağlantısını yöneticinin kendi cihazında yeni sekmede açar. Mesaj metni önceden doldurulmaz, sunucudan WhatsApp'a veri gitmez, toplu gönderim yoktur. Yetkisiz/maskeli kullanıcıda düğme görünmez. Sonraki yazışma, yöneticinin kendi WhatsApp hesabında ve kendi iradesiyle yürür.

## 1. Hukuki dayanak ve aydınlatma metni
- **Sistem tarafı:** Telefon numarası, yönetimin zaten işlediği iletişim verisidir. Düğme numarayı yeni bir alıcıya aktarmaz. Numara yalnızca yöneticinin tarayıcısında bağlantıya dönüşür. Dayanak, mevcut amaçla (duyuru, bilgilendirme, talep takibi) aynıdır: aydınlatma metni §3'te "meşru menfaat (f)", borç/hukuki süreçte (a)/(e) bentleri (KVKK m.5/2). Yeni bir işleme amacı doğmadığı değerlendirilmektedir. Bu değerlendirme DOĞRULANMADI, avukat onayına tabidir.
- **WhatsApp tarafı:** Mesajlaşma başladıktan sonra veriyi WhatsApp/Meta işler. Bu işleme SiteZeka sisteminin dışında, yöneticinin kendi hesabında gerçekleşir. Bu işlemde yazılımın veri işleyen veya aktaran sıfatı olduğu görüşü DOĞRULANMADI. Sebep: sunucudan Meta'ya veri akışı yok.
- **Yurt dışı aktarım (m.9):** Sistem Meta'ya veri aktarmadığı için ürün kaynaklı yeni bir m.9 aktarımı doğmadığı düşünülmektedir. Kanun m.9 metni ve güncel mevzuat son halinin kontrolü yapılmadı: DOĞRULANMADI (mevzuat.gov.tr'den teyit edilmeli).
- **Aydınlatma metni değişikliği:** Zorunlu görünmüyor, ancak §4'teki "WhatsApp grubu" cümlesi yalnızca grup paylaşımını yasaklıyor. Yazışma kanalı olarak WhatsApp kullanımı açıkça anlatılmıyor. Şeffaflık için avukat uygun görürse §4 sonuna şu cümle önerilir:

  > "Yönetim, sizinle iletişim için telefon numaranız üzerinden WhatsApp gibi mesajlaşma uygulamalarını kullanabilir. Bu uygulamalar üzerinden yapılan yazışmalar ilgili uygulama sağlayıcısının (yurt dışında yerleşik olabilir) kendi gizlilik koşullarına tabidir; yazılım bu yazışmalara içerik aktarmaz. Borç bilgileriniz toplu veya ortak alanlarda paylaşılmaz."

## 2. Yöneticiye düğme yanında 1 cümlelik uyarı (öneri)
> "WhatsApp yazışması sistem dışındadır; borç tutarı, T.C. kimlik no, IBAN gibi kişisel bilgileri yazarken dikkat edin ve gruplara değil yalnızca ilgili kişiye yazın."

## 3. Ürün kuralları (yazılım karşılığı)
1. Bağlantı yalnızca `https://wa.me/<telefon>` biçiminde üretilir. `?text=` parametresi eklenmez, mesaj önceden doldurulmaz.
2. Telefon yalnızca rakam, uluslararası biçimde (ör. 90...) normalize edilir. Geçersiz/boş numarada düğme çıkmaz.
3. Yeni sekme açılır (`target="_blank"`, `rel="noopener noreferrer"`).
4. Sunucudan WhatsApp/Meta'ya istek, API çağrısı veya Business API entegrasyonu yoktur.
5. Toplu gönderim, otomatik hatırlatma ve kitle seçimiyle WhatsApp yok. Toplu iletişim yalnızca mevcut SMS simülasyon hattından yapılır.
6. Düğme yalnız telefon verisini görme yetkisi olan kullanıcıda görünür. Maskeli/yetkisiz kullanıcıda numara ve düğme çıkmaz.
7. Borç/tutar/daire bilgisi mesaja otomatik eklenmez (ONAY-22 ile uyumlu: iletilerde tutar/borç yok).
8. Tıklama için DenetimIzi kaydı gerekip gerekmediği ONAY maddesidir (aşağıda, §4-5). Varsayılan öneri: kayıt tutulur, mesaj içeriği tutulmaz.
9. Demo modunda (`DEMO_MODE`) sahte numara kullanılır. Gerçek numaraya bağlantı üretilmez.

## 4. Avukata açık noktalar
1. Düğme, yönetimin kendi cihazından yapılan bir iletişim sayılıp yeni bir veri işleme faaliyeti doğurmuyor mu? Aydınlatma metni §4'e ek cümle şart mı, tavsiye mi?
2. Yöneticinin WhatsApp'ı sonradan serbest yazışma için kullanması (örn. borç hatırlatma) durumunda hukuki sebep ve m.12 tedbirleri (kişisel cihaz/hesap) yönetici yükümlülüğü olarak nasıl yazılmalı? Yönetici gizlilik taahhüdüne madde eklensin mi?
3. Yöneticinin kendi hesabıyla Meta'ya yaptığı bu paylaşım için veri sorumlusu (site yönetimi) açısından m.9 sonucu doğar mı?
4. Borç içerikli yazışmanın WhatsApp'ta yapılması ile ONAY-22 ilkesi arasındaki sınır: ürün içi uyarı yeterli mi, yoksa yasaklama dili mi gerekir?
5. Tıklama izinin (DenetimIzi) tutulması veri minimizasyonu açısından uygun mu, saklama süresi ne olmalı (S-17 ile hizalama)?
6. Numaranın mesajlaşma uygulamasında kullanılması için kişiden ayrıca bilgi veya rıza alınması gerekir mi?

## 5. Müdür'e ONAY maddesi önerisi
- Aydınlatma §4 ek cümlesi (yukarıda) ve düğme yanı uyarısı metni onayı.
- WhatsApp tıklama izi tutulsun mu (öneri: evet, yalnız kişi/tarih, içerik yok).

Kaynak/Doğrulama: KVKK m.5, 9, 12 atıfları aydınlatma metni ve proje belgelerinden alındı. mevzuat.gov.tr'den doğrulanmadı: DOĞRULANMADI.
