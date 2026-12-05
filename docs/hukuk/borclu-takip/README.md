TASLAK — AVUKAT ONAYI BEKLİYOR

# Borçlu Takip — Kademeli Akış Önerisi (AI-4)

Hazırlayan: Claude (hukuk bağlamı). Tarih: 2026-11-30. Metinler: `metinler.md`. Mevcut şablonlar: `../sablonlar/ihtar-toplu.md` (K-3), `../sablonlar/icra-takip-on-bilgi.md` (K-4 eki), hatırlatma dil incelemesi `../hatirlatma-incelemesi.md` (G-37).

**Bu akıştaki ay eşikleri, süreler ve tutar eşikleri ÜRÜN ÖNERİSİDİR. Hiçbiri kanundan gelmez. DOĞRULANMADI — kesin karar avukatındır (S-B01…S-B06).** Ürün her eşiği `SiteAyar` üzerinden ayarlanabilir yapmalı; hiçbir adım kendiliğinden gönderilmez, her adım yönetici onayı ister.

## 1. Hukuki çerçeve (kısa; atıflar DOĞRULANMADI)
- Gecikme tazminatı: KMK m.20 — ödemede gecikilen günler için aylık %5 (K-01, K-02). Ödeme günü belli olduğundan temerrüt için ayrıca ihtar gerekmediği değerlendirilmektedir (TBK m.117/2, belirli vade günü). **DOĞRULANMADI — S-B02.**
- Bu nedenle ihtar, takip için **ön şart olarak değil**, delil ve uzlaşma aracı olarak önerilir.
- **Burak kararı (2026-11-30):** Yöneticiler ihtarı gerekmese de çekmek istiyor. Ürün ihtarı **ne zorunlu kılar ne engeller**: ekranda yalnızca bilgilendirme notu gösterilir ("Ödeme günü belli aidatta temerrüt için ihtar gerekmeyebilir; yine de delil ve uzlaşma için çekilebilir. Net bilgi için avukatınıza danışın. — DOĞRULANMADI"). İhtar her kademede, her dairede, yönetici onayıyla üretilebilir.
- İcra: ilamsız takip (İİK m.58 vd.); kesinleşmiş işletme projesi / kurul kararı belgesinin İİK m.68/1 anlamında belge sayılması (K-29). DOĞRULANMADI.
- Kanuni ipotek (KMK m.22? numara çelişkili, K-10). Ürün yalnızca "avukata sor" notu düşer.
- Zamanaşımı: dönemsel edim → 5 yıl (TBK m.147/1) değerlendirmesi. DOĞRULANMADI — S-B05. Ürün, vadesinden 4 yıl geçen kalemi "zamanaşımı yaklaşıyor" diye işaretler.

## 2. Kademeli akış (öneri)
"Ay" = borcun vadesi geçmiş **başlamış** aidat dönemi sayısı (mevcut aday listesiyle uyumlu: ≥3 başlamış ay). Eşik aşımında ürün **öneri kartı** gösterir, metni üretir, gönderim yönetici onayıyla (demoda `SIMULE_EDILDI`).

| Kademe | Tetik (öneri) | Adım | Metin | Kanal (öneri) | Ton |
|---|---|---|---|---|---|
| K-0 | Vadeden 3 gün önce (opsiyonel, site ayarı) | Vade bilgilendirmesi | M-0 | Portal bildirimi / SMS (kısa) | Bilgi |
| K-1 | Vade + 7 gün, 1 ay açık | Nazik hatırlatma | M-1 (G-37 NAZIK) | SMS kısa + portal/e-posta detay | Nazik |
| K-2 | 2 ay açık **veya** K-1'den 30 gün sonra hâlâ açık | İhtar öncesi nezaket yazısı + görüşme/ödeme planı daveti | M-2 | E-posta + portal; isteğe bağlı elden | Resmî-nazik |
| K-3 | ≥3 başlamış ay **ve** toplam borç ≥ {{ihtar_esik_tutar}} (öneri: 1 aylık aidatın 2 katı) | İhtar (taahhütlü / noter) | `ihtar-toplu.md` + M-3 kapak notu | Noter veya iadeli taahhütlü (avukat seçer) | Resmî |
| K-4 | İhtardaki ödeme süresi ({{odeme_suresi_gun}}, öneri 15 gün) doldu, ödeme/plan yok | İcra öncesi son bilgilendirme + avukata ön bilgi formu | M-4 + `icra-takip-on-bilgi.md` | Taahhütlü / e-posta | Resmî, tehditsiz |
| K-5 | Avukat kararı | İcra takibi | Ürün dışı (avukat) | — | — |

### İhtar serbestliği (kural)
- Kademe tablosu **öneridir**; "İhtar hazırla" düğmesi K-0'dan K-4'e her aşamada, eşik dolmasa da açıktır. Eşik altında yalnızca bilgi notu çıkar ("Önerilen kademe: K-2. İhtar yine de hazırlanabilir."), engel/onay duvarı yoktur.
- Her ihtar yine yönetici onayından geçer ve dışarı otomatik gitmez (proje kuralı).
- Aşağıdaki durdurma kuralları **uyarıdır**, kilit değildir (ölüm, iflas, itiraz, ödeme planı vb. durumda "Yine de hazırla" seçeneği + "avukata danış" notu).
- K-1/K-2 yasak kelime kuralı (ihtar, icra vb.) yalnız o kademenin **nazik metinleri** içindir; ihtar şablonunu etkilemez.

### Durdurma / bekletme kuralları (her kademede kontrol; uyarı niteliğinde)
1. **Ödeme planı** yapılmışsa: akış durur; taksit gecikirse K-2'den devam (tekrar K-1 değil).
2. **Hesap itirazı** varsa: inceleme bitene kadar durur (borç kaydına itiraz = Y-5).
3. **Kısmi ödeme** borcu eşik altına indirdiyse kademe geri düşer.
4. **Malik ölümü, mirasçı belirsizliği, iflas/konkordato, haciz/satış süreci, tapu devri** işaretliyse: otomatik öneri yok, "avukata danış" kartı.
5. **Muhatap kiracıysa**: K-3 ve sonrası yalnızca malike (kiracıya ihtar ONAY-4/S-B04).
6. Borç yalnızca **gecikme tazminatından** ibaretse: K-3 önerilmez (orantılılık; S-B03).
7. Aynı daire için 30 gün içinde ikinci yazılı bildirim önerilmez (taciz algısı).
8. Hafta sonu / resmî tatilde ve 09:00-20:00 dışında gönderim önerilmez (ürün kuralı, hukuki değil).

## 3. Dil kuralları (tüm kademeler)
- Yasak ifadeler (her kademede): "son uyarı", "derhal", "aksi halde mal varlığınıza", "haciz", "teşhir", "ilan edilecektir", "komşularınız", "sitede herkes", borçlu sıralaması, başka daire kodu.
- K-1 ve K-2'de ayrıca yasak: "icra", "ihtar", "dava", "yasal yol", "avukat". (G-37 test regex'i bu listeyle genişletilir.)
- K-3 ve K-4'te yalnızca **olgusal** dil: "hukuki yollara başvurulabilecektir"; sonuç kesinleştirilmez, takip giderleri tutarı yazılmaz.
- "Avukatımız" ifadesi yalnızca yönetimin bir avukata vekâlet verdiği kayıtlıysa (`HukukDosyasi.avukat` dolu) kullanılır. Avukatsız "avukatımız" yazmak yanıltıcıdır.
- Tutar her metinde "kayıtlarımıza göre", hesap tarihi ve "ödeme tarihine göre değişebilir" ibaresiyle yazılır.
- Her metinde düzeltme/itiraz kanalı ve ödeme planı kapısı bulunur (K-4 dahil).
- İcra öncesi bilgilendirme ödeme emri formuna benzetilmez (başlık, "icra dairesi", "dosya no" gibi unsurlar yok).

## 4. Yapay zekâ rolü
- AI yalnızca **kademe önerir ve metni kişiselleştirmeye yardım eder**; borç tutarı ve kademe kural motorundan gelir (`packages/hesap`).
- AI'ya isim, telefon, TCKN gitmez (ONAY-05 A). Ton seçimi kurallıdır, serbest üretim değildir.
- Her öneri kartında: "Bu öneri hukuki görüş değildir. İhtar ve icra kararı için avukatınıza danışın."

## 5. KVKK kuralları (borç metinleri)
- Metin yalnızca ilgili bağımsız bölümün muhatabına; grup/pano kanalı hiç sunulmaz.
- SMS'te tutar dökümü yok; "ayrıntı portalda" (telefonun başkasında olma riski).
- Borçlu listesi yönetici ekranında kalır; kurula/denetçiye dağıtım biçimi S-K08 cevabına göre.
- Her gönderim kaydı (kim onayladı, ne zaman, hangi kanal, metin sürümü) S-7 süresince saklanır.
- Metin sonunda tek satır aydınlatma atfı (`{{aydinlatma_baglanti}}`).

## 6. Ürüne çeviri (Müdür görev açar; kod bu görevde yok)
- `SiteAyar`: `k1Gun`, `k2Ay`, `k3Ay`, `ihtarEsikTutar`, `odemeSuresiGun`, `k0Aktif`.
- Daire başına `takipKademesi` hesaplanır (saf fonksiyon + test). Durdurma bayrakları: `odemePlani`, `itiraz`, `ozelDurum`.
- "Borçlu takip" ekranı: kademe sütunu, önerilen adım, metni gör/düzenle, onayla → `SIMULE_EDILDI`.
- Test: eşik sınırları (2 ay 29 gün / 3. ayın 1. günü), plan varken öneri yok, kiracıya K-3 yok, yasak kelime regex'i.
