TASLAK — AVUKAT ONAYI BEKLİYOR

# Spec: Malik / kiracı devri ("Devret" sihirbazı) — MD-1

Kural kaynağı: `docs/hukuk/malik-devri.md` (MD-K01..K09, MD-T01..T11). Spec önce, kod sonra: Müdür onayı olmadan kod yazılmaz.

## 1. Amaç
Cari hesaplarda malik (veya kiracı) değişince, yönetici hangi borçların yeni kişinin carisine geçeceğini **kalem kalem seçebilsin**;
seçilmeyenler eski kişinin carisinde izlensin; devir için **"Cari Devir Tutanağı"** (makbuz değil) üretilsin.
Devir = site içi takip carisi değişimi; ibra değildir (MD-K01).

## 2. Kullanıcı akışı
1. **Cari hesaplar** → daire → sekmeler: Eski malik | Aktif malik | Eski kiracı | Aktif kiracı (mevcut). Aktif malik/kiracı sekmesinde veya daire başlığında "Devret" düğmesi (yalnız `devir_yap` izni; yoksa gizli).
2. **Adım 1 — Devir bilgisi:** devir tarihi (varsayılan bugün; geçmiş izinli, onaylı döneme düşerse ONAY-25/26 uyarısı); mod (Malik / Kiracı); yeni kişi (aranabilir seçici: mevcut kişi veya yeni ekle); hissedarlı dairede "hangi malik devrediyor" seçimi; tapu/sözleşme tarihi (isteğe bağlı), dayanak notu.
3. **Adım 2 — Kalem seçimi:** eski kişinin açık kalemleri listesi (dönem, kalem, vade, kalan anapara, devir tarihine kadar tazminat, toplam). Satır başına: [ ] Anapara devret, [ ] Tazminat devret (anapara işaretsizken pasif; kiracı modunda her zaman pasif). Üstte "Tümünü seç / Hiçbirini seçme". Alacak/avans varsa ayrı satır "Alacağı devret" (beyan zorunlu). Varsayılan: **hiçbir kalem seçili değil** (anapara seçilince tazminat kutusu otomatik işaretlenir, kaldırılabilir).
4. **Adım 3 — Önizleme:** iki cari tablosu yan yana, "önce / sonra"; kontrol satırları: Σ çıkış = Σ giriş (anapara, tazminat ayrı), daire toplamı değişmedi ✔. Uyarılar: sorumluluk saklı notu; tazminat ayrı satır; aynı gün tahsilat varsa ödeyen kişi seçimi (zorunlu).
5. **Adım 4 — Onay ve belge:** beyan onay kutuları (üstlenme beyanı isteğe bağlı), "Devret" → işlem yazılır; belge önizlemesi ("Cari Devir Tutanağı"), yazdır/PDF/Word, nüsha seçimi (devreden/devralan/yönetici). Aynı gün tahsilat için "Tahsilat makbuzu" bağlantısı (ayrı belge).
6. **Sonuç:** Devir Geçmişi bölümünde kayıt; **Geri al** (ters + yeni; sonraki tahsilat yoksa) ve belgeyi yeniden yazdır.

## 3. Belge
- Ad: "Malik Değişimi Cari Devir Tutanağı" / "Kiracı Değişimi Cari Devir Tutanağı". "Makbuz" kullanılmaz. Başlık: `TASLAK — AVUKAT ONAYI BEKLİYOR`.
- İçerik: site adı + **logo**, **site IBAN'ı (tam)** + hesap sahibi, daire kodu, taraf adları, devir tarihi/düzenleme tarihi, devredilen kalemler, kalan kalemler (yalnız devreden+yönetici nüshasında), alacak/avans satırı, toplamlar, beyanlar (hukuk §4), imza alanları (devreden, devralan, yönetici), belge no.
- Tutanak numarası ardışık; iptal edilemez, geri alma yeni belge üretir.

## 4. Veri ihtiyacı (öneri; migration + seed + kontrol.ts + duman testi birlikte)
- `DevirIslem`: id, siteId, daireId, tur (MALIK|KIRACI), devirTarihi, kayitTarihi, eskiKisiId, yeniKisiId, durum (AKTIF|GERI_ALINDI), beyanMetni, uzerlenmeBeyani (bool), belgeNo, olusturanKullaniciId, geriAlmaIslemId?.
- `DevirKalem`: id, siteId, devirIslemId, kaynakTahakkukId, anaparaKurus (Int), devirOncesiTazminatKurus (Int), tazminatDevredildi (bool), vade, yon (CIKIS|GIRIS).
- `CariHesap`: yeni alan yok; yeni malik carisi `DaireKisi.baslangic` ile açılır, eski `kapanis`.
- `Tahakkuk` (veya cari ataması): sorumlu cari bağı geçmişli tutulur (atama değişir, tarih/işlem kimliğiyle; silinmez).
- `SiteAyar`: `siteIbanTam` (yalnız site hesabı), `siteLogoDosya` (ONAY gerek, MD-K08). Kişi IBAN'ı kuralı değişmez.
- `DenetimIzi`: devir ve geri alma kayıtları.
- Hesap: mahsup motoru **cari bazlı** olmalı (bir caride alacak başka caride borç kapatmaz); `bakiyeHesapla` daire toplamı bilgi amaçlı sürer. Yeni formül yok: tazminat için mevcut `hesap` fonksiyonları.
- Hissedarlı daire: cari kırılımı hisse oranında; kuruş artığı mevcut kural.

## 5. Kabul kriterleri
1. MD-T01..T11 birebir geçer (kuruşlu tutarlar).
2. Her devirde Σ çıkış = Σ giriş (anapara ve tazminat ayrı); daire toplam bakiyesi işlem öncesi = sonrası.
3. Kayıt silinmez; geri alma ters+yeni; tüm işlemler `DenetimIzi`'nde.
4. Tazminat tek başına devredilemez; kiracı carisine tazminat yazılamaz.
5. Seçim yoksa belge yine üretilir ("devredilen kalem: yok").
6. Eski malikin alacağı yeni malikin borcunu otomatik kapatmaz.
7. Sakin portalı: yeni malik yalnız devredilen kalemlerini görür; eski malik verisi görünmez. Devralan nüshasında kalan kalemler yok.
8. Belge "makbuz" ifadesi içermez; "Bu belge tahsilat makbuzu değildir" cümlesi vardır.
9. Yetkisiz kullanıcı "Devret" görmez; sunucu tarafı da reddeder.
10. Bayat önizleme (araya tahsilat/başka devir) uygulanmaz (`ONIZLEME_ESKIDI`).
11. Gerçek kişi verisi/IBAN seed'e yazılmaz (IBAN `________`).
12. Her hukuki metinde TASLAK başlığı.

## 6. Kapsam dışı (şimdilik)
Kalemi kısmen bölerek devretme; pro-rata aidat; yeni malike otomatik ipotek/icra işlemi; muhasebe alt hesap transfer fişi; e-posta/SMS ile belge gönderimi (ayrı onay).

## 7. Burak'a AÇIK SORULAR (önerili)
1. **Sorumluluk varsayılanı:** Devret = yalnız iç takip carisi değişimi, eski malik ibra edilmez, belgede "sorumluluk saklı" cümlesi; yeni malik üstlenme beyanı isteğe bağlı. **Önerim: evet.** (Yeni malikin m.20/22 uyarınca doğrudan sorumluluğu DOĞRULANMADI; sizin görüşünüz belirleyici.)
2. **Tazminat:** anapara seçilince tazminat kutusu varsayılan işaretli; sabit satır faiz işletmez; devir sonrası tazminat yeni cariye aynı vadeden işler (ara yuvarlama farkı ≤ 0,01 TL). **Önerim: evet.**
3. **Avans/alacak:** eski malikte kalır; yeni malike ancak yazılı beyanla; otomatik mahsup yok; eski cari alacak varken kapanmaz. **Önerim: evet.**
4. **Tam IBAN ve logo:** Site IBAN'ı (tam) `SiteAyar`'da tutulsun mu (kişi IBAN'ı için "yalnız maske" kuralı korunur)? **Önerim: evet, yalnız site hesabı; ayrı karar kaydı.**
5. **Aidat dönemi bölünmesi ve hissedar:** Devir ayında aidat vade tarihindeki malike yazılır (gün bölme yok); hissedarlı dairede devir satan hissedarın payına düşen kısmı etkiler. **Önerim: evet.**
