TASLAK — AVUKAT ONAYI BEKLİYOR (tavsiye metinleri `docs/hukuk/yonetim-plani-analizi.md` kaynaklıdır)

# Spec: Yönetim Planı Yükle → Temel Bilgiler → Öneriler (YP-AI adım 2)

Durum: ONAY-50 yolu C varsayıldı (Aşama 1 AI'sız, Aşama 2 AI). Spec onayı Müdür'de; kod yok.

## 1. Kullanıcı değeri
Site yöneticisi kurulum sonrası yönetim planını yükler, 8-10 temel hükmü (dağıtım esası, gecikme oranı, vade günü,
çağrı süresi...) kısa bir formda kendisi girer/işaretler. Sistem, girilen alanlara göre YP-R01…R27 kontrol listesini
çalıştırır ve risk renkli öneri kartları üretir ("gecikme oranı planda %10, kanuni %5 öner; Uygula/Yoksay").
Bugün: planı baştan sona okuyup ayarları elle düşünmek (~60-90 dk, hata riski). Aşama 1: ~10 dk. Aşama 2 (AI):
form önceden dolu gelir, yönetici yalnız doğrular (~3 dk). Aşama 1 tek başına değer üretir: kural tabanlı tavsiye, AI şart değil.
AI/sistem kendiliğinden ayar değiştirmez; yalnız yönetici "Uygula" derse değişir ve `DenetimIzi`'ne yazılır.

## 2. Akış
1. Kurulum sihirbazı bitince panelde kart: "Yönetim planınızı yükleyin" (Atla / Yükle). Atlanırsa Ayarlar > Yönetim planı'ndan her zaman erişilir.
2. Yükle (PDF/DOCX/JPG, en çok 20 MB) → `SiteBelgesi(tur=YONETIM_PLANI)` olarak saklanır.
3. Alan formu: önce 10 temel alan, "Diğer alanlar (10)" katlanır. Her alan: değer + "Planda yok / emin değilim" + sayfa no (isteğe bağlı).
4. "Kontrol et" → öneri ekranı. Her kart: risk rengi, kural kodu, tavsiye metni, önerilen ayar (varsa), Uygula / Yoksay.
5. Sonra düzenlenebilir: form yeniden açılır, yeni sürüm oluşur (eski sürüm silinmez).
Tanıtım turuna bir adım eklenir (TUR-1 uzantısı, AÇIK SORU: şart değil).

## 3. Ekranlar
- **Yükleme:** sürükle-bırak, dosya adı, yükleme tarihi, "Kişisel veri içerebilir; yalnız sunucunuzda saklanır" notu. Sahte/boş durum: "Henüz plan yüklenmedi".
- **Alan formu (ilk 10, #=analiz sıra no):** dagitimEsasi(1), gecikmeOrani(2), gecikmeYontemi(3), aidatVadeGunu(4), cagriSuresiGun(7), tebligatUsulu(8),
  toplantiNisabi(9), kiraciSorumlulugu(13), mahsupHukmu(19), olaganToplantiAyi(6). Diğer: periyot, yönetici, denetçi, işletme projesi, yakıt/ısınma,
  muaf bölümler, kapıcı, ortak alan, evcil hayvan, değişiklik hükmü, plan tarihi, bölüm sayısı. Her alan seçim kutusu/sayı; serbest metin yok (veri minimizasyonu).
- **Öneri kartları:** YÜKSEK kırmızı, ORTA turuncu, DÜŞÜK gri/mavi; yukarıdan YÜKSEK. Her kartta sabit alt satır: "Taslaktır, avukatınıza danışın."
  Üst özet: "3 yüksek, 4 orta, 2 düşük". Uygula → onay penceresi (eski değer → yeni değer) → ayar yazılır. Yoksay → gerekçe isteğe bağlı, kart gri.
- **Uygulanabilir ayarlar (Aşama 1):** `gecikmeOraniAylik`, `gecikmeYontemi` (TAM_AY için dayanak alanı zorunlu), `tazminatSirasi/mahsupSirasi`,
  olağan toplantı ayı, `cagriMinGun`, `kararModeli`, `sorumluKurallari` (kiracı yalnız anapara). M2/KISI/OZEL dağıtım: "desteklenmiyor, elle" notu, ayar değişmez.
  Bilgi-yalnız alanlar (ortak alan, evcil hayvan, yönetici...) kart olarak görünür, "Uygula" düğmesi yoktur.
- **Metin dili:** "plana göre görünüyor"; "hukuka aykırı" denmez. Atıflar (KMK m.20/22/37…) DOĞRULANMADI notuyla gösterilir.

## 4. Veri modeli önerisi (Prisma; migration + seed + kontrol.ts + duman testi birlikte)
- `YonetimPlani`: id, siteId, belgeId (SiteBelgesi), surum Int, alanlarJson (alan→`{deger, durum BULUNDU|BULUNAMADI|BELIRSIZ, kaynakSayfa?, guven?, alinti?}`),
  kaynak MANUEL|AI, durum TASLAK|KONTROL_EDILDI|ARSIV, olusturan, olusturma. Eski sürüm silinmez.
- `YonetimPlaniOneri`: id, siteId, planId, kuralKodu (YP-Rxx), risk, alanKodu?, oneriDegeri?, karar BEKLIYOR|UYGULANDI|YOKSAYILDI, kararVeren, kararTarihi, gerekce?.
  Karar tek yönlüdür; UYGULANDI → ilgili `SiteAyar` alanı + `DenetimIzi` (eski/yeni değer, kural kodu).
- `SiteBelgesi.tur` değerine `YONETIM_PLANI` eklenir (alan zaten String). Para alanı yok. KVKK: plan PDF'i saklama süresi AÇIK SORU (hukuk, ONAY-27 ile).

## 5. Saf fonksiyon (kod yok, arayüz)
Yeni paket `packages/yonetim-plani` (saf, UI/DB bağımsız; `packages/hesap` kalıbı; oranlar decimal.js ile karşılaştırılır):
- `kontrolListesi(alanlar: PlanAlanlari, baglam: {dairesayisi, tazminatVarsayilan, toplulukYapi?}, ayar?: Esikler) → Uyari[]`
  `Uyari = {kod, risk, alanKodu, tavsiye, oneri?: {ayarAlani, deger}, atif: "K-xx", dogrulandi: false}`
- Eşikler (0.05, 15 gün, 4/5, 10 yıl) sabit değil `Esikler` config'i.
- Aşama 2: `planMaskele(metin, {kisiListesi}) → {maskeliMetin, atlananSayfalar, malikSatirSayisi, toplamPay}`;
  `cikarimSemasi` (Zod/JSON şema: alan başına deger/kaynakSayfa/alinti≤200/guven/durum); `planiCikar(girdi, {demo}) → PlanAlanlari`.

## 6. Aşama 2 — AI arayüzü
- Girdi: yalnız metin katmanı, maskeli (TCKN/TEL/EPOSTA/IBAN/PLAKA/ad → köşeli etiketler; malik tablosu ve imza/kimlik görselleri hiç gönderilmez, yalnız satır sayısı + toplam pay).
- PDF doğrudan API'ye (belge girdisi) yalnız maskeleme önizlemesi onaylandıktan sonra ve tablo sayfaları çıkarılmış kopyayla; ham PDF gönderimi için avukat kararı bekler (AÇIK SORU, ONAY-51 bağlantılı).
- Ekran: "AI'ya şu metin gidecek" önizlemesi + "Gönder" onayı; onaysız gönderim yok. Etiket: "Yapay zekâ — geliştirme aşamasında".
- Çıktı: aynı `PlanAlanlari` JSON'u; `guven < 0.7` veya BELIRSIZ → forma DOLMAZ, "Planda bulamadım / emin değilim" görünür.
  Dolan alanlarda sayfa + alıntı + güven gösterilir ("neden"); `kaynak=AI`; yönetici düzeltirse `MANUEL`'e döner.
- DEMO_MODE / anahtar yok: `demo-dosyalar/yonetim-plani-ornek` için hazır JSON (YPT-1, YPT-3, YPT-4 benzeri 3 profil); dışarı çağrı yok.
- Log: ham ve maskesiz metin loglanmaz. Maliyet: sayfa/token üst sınırı, hata → Aşama 1 formuna düşer (AI hatası akışı bozmaz).

## 7. Kurallar
- Plan sessizse ürün varsayılanı önerilir (gün bazlı, aylık %5, bölen 30, 15 gün çağrı, ocak) — hukuk onayı ONAY maddesi 2.
- R01: yalnız uyarı + "%5 ile öner" kartı; sistem oranı kendiliğinden düşürmez. R12 yalnız bilgi (engelleyici değil; AÇIK SORU ONAY maddesi 3).
- R25 için kurulumdaki daire sayısı kullanılır; R26 yalnız Aşama 2'de (OCR güveni), Aşama 1'de "dosya taranmış görsel" işaretlenirse tetiklenir.
- Her Uygula/Yoksay/form kaydı `DenetimIzi`; izin: yalnız yönetici/yetkili rol (`yetki.ts`); sakin görmez.

## 8. Kenar durumlar
Plan yok/atlandı (kart kapanır, ayarlar varsayılan kalır) · yanlış dosya türü/büyük dosya · aynı plan tekrar yüklendi (yeni sürüm) · ayar sonradan elle değişmiş
(Uygula'da "mevcut değer farklı" uyarısı) · TAM_AY için dayanak boş (Uygula kapalı) · tüm alanlar "emin değilim" (yalnız R-bulunamadı kartları) · onaylı dönem/yılı etkileyen ayar (uyarı, ONAY-25/26 kuralları) · çok eski plan (R27).

## 9. Kabul kriterleri
1. Form kaydı `YonetimPlani` sürümü yaratır; sürüm silinmez.
2. YPT-1…YPT-8 birim testleri `packages/yonetim-plani` içinde geçer: beklenen uyarı kümeleri birebir (YPT-1 sıfır uyarı; YPT-2 R01+R04, öneri 0.05; YPT-3 R06,R03,R24,R15,R18,R19; YPT-4 R10+R12; YPT-5 R08,R22,R20; YPT-6 R09,R21; YPT-7 R16,R23,R14,R13; YPT-8 R26,R25 + maskeleme assert: istekte ham TCKN/ad yok).
3. Her R-kuralı için en az bir tetikleyen ve bir tetiklemeyen birim testi; eşik sınırları (0.05, 15 gün).
4. Uygula yalnız onaydan sonra ayar yazar; DenetimIzi'nde eski/yeni değer ve kural kodu vardır; Yoksay ayarı değiştirmez.
5. Her kartta "Taslaktır, avukatınıza danışın" ve TASLAK başlığı vardır; madde atıfları "doğrulanmadı" etiketlidir.
6. Aşama 2: güven <0.7 forma dolmaz; DEMO_MODE'da ağ çağrısı sıfır (test); maskeleme önizlemesi onaysız gönderim yok.
7. Pilot DB'de gerçek plan sohbete/repoya yazılmaz; seed yalnız sahte plan metni içerir. e2e: yükle → form → kart → Uygula → ayar değişti.

## 10. Demo senaryosu (vay anı)
Yönetici planı yükler → "AI hazır doldurdu" (DEMO) → "gecikme tazminatı %10, tam ay" kırmızı kart "kanuni %5 / gün bazlı öner" → Uygula → ayar ve iz güncellenir. Bir dakikada.

## 11. Görev bölümü
- **B1** `packages/yonetim-plani`: tipler, `kontrolListesi`, R01…R27, birim testleri YPT-1…7 (dosyalar: types.ts, kurallar.ts, esikler.ts, test).
- **B2** Prisma: YonetimPlani, YonetimPlaniOneri, migration, seed (sahte plan), kontrol.ts, duman testi.
- **B3** `lib/veri/yonetim-plani.ts` + `-actions.ts`: kaydet/sürüm, kontrol et, uygula/yoksay (ayar yazımı + DenetimIzi + yetki); belge yükleme `SiteBelgesi`.
- **F1** Ayarlar > Yönetim planı sayfası: yükleme + alan formu (10 + diğer). Panel kartı ve sihirbaz sonrası yönlendirme.
- **F2** Öneri kartları (risk renkleri, Uygula onay penceresi, sürüm geçmişi); tur adımı; e2e.
- **B4 (Aşama 2)** `planMaskele`, `cikarimSemasi`, `planiCikar` + DEMO hazır cevaplar, YPT-8 testi. **F3** maskeleme önizleme + "AI hazır doldurdu" etiketi, düşük güven alanları.

## 12. Kapsam dışı
Planın tam metin analizi/özeti, planı otomatik uygulama, sakine plan sunma, plan değişikliği taslağı üretme, m²/kişi/özel dağıtım motoru,
çok dilli plan, malik listesinin plandan daire kaydına aktarılması, avukat yorumunun ürün içi kaydı.

## 13. Riskler / AÇIK SORU
Atıflar doğrulanmadı (K-01, m.20/22/37) · tavsiye metinleri avukat onayı olmadan üretime çıkmaz · AI yurt dışı aktarım/KVKK m.9 ve plan saklama süresi (avukat) ·
yanlış AI çıkarımı (güven eşiği + insan onayı azaltır) · yönetici "Uygula"yı körlemesine basabilir (onay penceresinde eski→yeni fark) ·
form uzunluğu (10 alan sınırı) · ONAY-50 sonucu değişirse Aşama 2 ertelenir, Aşama 1 değişmez.
