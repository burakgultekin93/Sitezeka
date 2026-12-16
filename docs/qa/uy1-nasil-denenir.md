# UY-1 Üyeler bölümü: nasıl denenir

Demo verisi (sahte). Hiçbir SMS/e-posta gerçekten gitmez.

1. Menü: "Üyeler" grubu: Üye listesi, Taşınmaz listesi (eski "Daireler", başlık "Taşınmaz listesi (daireler)"), Toplu SMS gönder, Toplu e-posta gönder, Cari hesaplar, Bakiyeler, Hesap durumu PDF.
2. /uyeler: kişi bazlı tablo. Aynı kişi birden çok dairede ise her rol ayrı satır. Süzgeç sekmeleri: Tümü, Aktif malikler, Aktif kiracılar, Eski malikler, Eski kiracılar, Yeni malikler, Yeni kiracılar (30/90/180 gün seçilir, `?gun=`), Borçlular. Arama, blok, sayfalama, Excel.
   "Hissedar" = aynı bölümde birden çok aktif malik olan malik.
3. Ad -> kişi kartı; daire kodu -> daire kartı (Esc kapatır).
4. Satır seç (ya da başlıktaki kutu), "Süzgeçteki N kişinin tümünü seç". "Toplu SMS gönder" -> /iletisim (kitle: "Üye listesinden seçilen kişiler"); önizleme ve "Simüle et" mevcut kurallarla (SMS'te tutar yok). Eski üyeler SMS/e-posta eylemine alınmaz.
5. "Toplu e-posta gönder": pencere. Şablon seçici (Hesap durumu bilgilendirme / Nazik / Ciddi / Genel duyuru; ton otomatik önerilir, kişi başına değiştirilir). Her kişi: adres, konu, metin (düzenlenebilir) ve kopyalama düğmeleri, "PDF'i indir", "E-posta programında aç" (mailto; PDF'i elle eklersiniz). E-postası olmayan kişi atlanır ve listelenir. "Tüm PDF'leri ZIP indir". Kiracı PDF'inde tazminat yok.
6. Denetim: kopyalama ve mailto `DenetimIzi` (tablo UyeEposta) yalnız tür + sayı; PDF indirmeleri HesapDurumuPdf kaydıdır.
7. Metin kaynağı: `apps/web/src/lib/eposta-sablonlari.ts` (hukuk bölüm 8, TASLAK).
8. Yetki: liste `okuma.kisi`; toplu eylemler `iletisim.gonder` (e-posta ayrıca `okuma.kisi` + `okuma.mali`).
9. Test: `pnpm test:e2e:izole uy1`.
