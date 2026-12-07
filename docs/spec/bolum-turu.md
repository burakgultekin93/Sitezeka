# BT-1 — Bağımsız bölüm türü ve birim adı (spec, kısa)

Neden: Pim 6 bir iş merkezi (31 işyeri); sistem her bölümü "Daire" gösteriyor. Hesap motoruna ve paraya DOKUNULMAZ; yalnız etiket + sınıflama.

## Veri
- `enum BolumTuru { KONUT ISYERI DEPO OTOPARK DIGER }`; `Daire.tur @default(KONUT)` (bölüm bazında).
- `Site.birimAdi String @default("Daire")`; geçerli: "Daire" | "İşyeri" | "Bölüm" (arayüz etiketi, site bazında).
- Migration `20261207180000_bolum_turu`: yalnız ADD COLUMN + varsayılan; mevcut veri değişmez, silinmez.

## Kabul kriterleri
1. Migration temiz DB'de ve mevcut demo DB kopyasında çalışır; eski bölümler KONUT, siteler "Daire".
2. `pilot:kur --tip is_merkezi` (ya da `--bolum-turu isyeri`): tüm bölümler ISYERI, birimAdi "İşyeri"; DenetimIzi'nde yazılı. Bayraksız kurulum aynen eskisi gibi (KONUT/"Daire").
3. Excel daire şablonuna isteğe bağlı "Tür" sütunu (Konut/İşyeri/Depo/Otopark/Diğer). Boş = değiştirme; yeni bölümde boşsa site varsayılanı (birimAdi İşyeri ise ISYERI); geçersiz değer = satır hatası (TUR). Önizleme özetinde tür sayıları ("tür: 5 işyeri"). Geri al, eski türü geri yazar.
4. `./scripts/pilot.sh aktar --site <id|ad> --tur daireler|kisiler --dosya <yol> [--uygula] [--mod guncelle|atla] [--hatali-atla]`: varsayılan KURU ÇALIŞMA; çıktıda yalnız sayılar + satır no/hata kodu (hücre değeri, ad, telefon ASLA). `--uygula` web'deki aynı `uygula()` (tek transaction, tümü-ya-hiç, DenetimIzi "pilot:aktar (CLI)"). `daireler` = bölüm sütunları, `kisiler` = kişi sütunları. Demo siteye aktarım reddedilir.
5. Platform özel yetkisi: "birim adı değiştir" ve "tüm bölümlerin türünü ayarla": neden zorunlu, tek transaction, PlatformIzi + site DenetimIzi (eski→yeni), oturumsuz red, başka siteye dokunmaz.
6. `birimEtiketi(site)` → tekil/çoğul/küçük/tamlayan/yönelme ("İşyeri", "İşyerleri", "işyerinin", "işyerine"); bilinmeyen değer "Daire"ye düşer.
7. Aşama-1 ekranlar etiketi kullanır: Daireler listesi (başlık, sütun, Tür rozeti, Excel), bakiye detayı (geri bağlantısı, tür), panel (kartlar), cari listesi (sütun, arama), sakin portalı başlığı. Varsayılan sitede metinler DEĞİŞMEZ.
8. `pnpm test` yeşil; `scripts/bolum-turu-duman.ts` geçer; ilgili e2e `--uretim` geçer.

## Aşama 2 (kapsam dışı; etiket henüz "daire" diyen ekranlar)
Borçlandır, Tahsilat, Banka eşleştirme, İletişim (kitle/şablon metinleri), Raporlar (13 rapor + Excel başlıkları), Genel kurul (oy/katılım), Sayaç/yakıt, Hukuk (icra/ihtar metinleri), Takvim, Faturalar (dağıtım), Kurulum sihirbazı metinleri, Ayarlar, Yardım/bilgi bankası, asistan yanıtları, sakin portalı alt sayfaları (ekstre/belgeler/ödeme bildirimi), yönetici paneli yaş dilimi yardımcıları, `/daireler` blok filtresi (A/B/C sabit; çok bloklu iş merkezi için dinamik olmalı), platform "Daire sayısı" etiketleri. Kod/rota adları (`/daireler`, `daireKod`) değişmez.
