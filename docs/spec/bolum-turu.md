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

## Aşama 2 (P6-F, uygulandı)
Yardımcılar: `lib/birim.ts` -> `birimEtiketi(site)` artık belirtme/bulunma/çoğul çekimlerini de verir (`belirtme` işyerini, `bulunma` işyerinde, `cogulBelirtme`, `cogulTamlayan`); `birimMetni(metin, b)` serbest metindeki "daire" sözcüğünü ve çekimlerini (yalnız tam sözcük; "daireKod" gibi adlara dokunmaz) çevirir, "Daire" sitede metin aynen kalır; `ilkBuyuk`. İstemci bileşenleri için `components/birim-baglam.tsx` (`BirimSaglayici` yönetici düzeninde, `useBirim()`); sunucu sayfaları `birimEtiketi(await siteGetir())`.
Bağlanan ekranlar: Tahsilat (form, öneri listesi, makbuz listesi, Excel sütunu, iptal), Banka eşleştirme, İletişim (kitle adları `kitleAdlari(b)`, ekran metinleri, giden kutusu sütunu, asistan kuyruğu), Raporlar (kart açıklamaları; rapor başlık/sütun adı/dipnot/açıklama `raporGetir` sarmalayıcısında çevrilir -> ekran + Excel), Sayaç/yakıt, Hukuk (ihtar adayları, icra dosyaları, adres etiketi ekran metinleri), Faturalar (dağıtım tablosu, onay penceresi), sakin portalı (ekstre başlığı, daire seçici), platform ("Bölüm sayısı", "Bölüm" sütunu), `/daireler` blok filtresi (sitenin gerçek blokları; tek blokta gizli).
Dokunulmadı (bilerek): SMS şablon gövdeleri ve `{daire}` parametre adı, hukuki şablon/ihtar/icra Word metinleri, makbuz belgesi içindeki "Daire" satırı, eşleştirme/asistan paketlerinin ürettiği gerekçe cümleleri, bilgi bankası, Borçlandır, Genel kurul, Ayarlar, Kurulum sihirbazı.
Test: `e2e/mobil-p6.spec.ts` (işyeri sitesinde etiketler; 390px yatay taşma yok).

## Hâlâ kapsam dışı
Borçlandır, Genel kurul (oy/katılım), Ayarlar, Kurulum sihirbazı metinleri, Yardım/bilgi bankası, asistan yanıtları, hukuki şablon metinleri, makbuz belgesi, sakin portalı belge/ödeme bildirimi iç metinleri, yaş dilimi yardımcıları. Kod/rota adları (`/daireler`, `daireKod`) değişmez.
