TASLAK — AVUKAT ONAYI BEKLİYOR

# Genel Kurul Şablonları — Yer Tutucu Sözleşmesi (G-28 → G-29)

Şablonlar: `cagri.md`, `hazirun.md`, `tutanak.md`, `karar-defteri.md`. Kurallar: `docs/hukuk/kurallar.md` K-13..K-22. Test: `docs/hukuk/test-senaryolari.md` GK-01..GK-06.

## Sözdizimi (Mustache benzeri)
- `{{ad}}` düz değer; hepsi **string olarak biçimlenmiş** gelir (tarih `gg.aa.yyyy`, saat `SS:dd`, tam sayı binlik ayraçsız, oran `%xx,x`).
- `{{#liste}}...{{/liste}}` dizi için tekrar; boolean/nesne için koşullu blok (doluysa göster).
- `{{^x}}...{{/x}}` ters koşul (kullanılmıyor, ayrılmış).
- Boş alan **bırakılmaz**: değer yoksa kod `—` basar ve üretimi uyarı listesine yazar (kabul kriteri 2). HTML yorumları (`<!-- AVUKAT NOTU -->`) .docx'e **basılmaz**.
- Şablon ilk satırı `TASLAK — AVUKAT ONAYI BEKLİYOR` .docx'te üst bilgi/ilk paragraf olarak korunur.
- Kişi adları kodla doldurulur, LLM'e gönderilmez (spec AI kısmı). Sadece `karar_metni` ve `gorusme_ozeti` LLM/DEMO_MODE taslağı olabilir.

## Tek değerler (kök)
| Yer tutucu | Tip | Kaynak |
|---|---|---|
| site_adi, site_adres | string | `Site` (siteId) |
| yonetici_ad, yonetici_unvan | string | site yöneticisi (demo: sahte) |
| malik_hitap | string | sabit "Kat Maliki" (kişiye özel çağrıda ad) |
| toplanti_turu | "Olağan"/"Olağanüstü" | `GenelKurul.tur` |
| toplanti_sirasi | 1 / 2 | `GenelKurul` (sira, varsayılan 1) |
| toplanti_tarihi, toplanti_saati, toplanti_yeri | string | sihirbaz adım 1 |
| cagri_tarihi, cagri_yontemi | string | sihirbaz (yöntem: "imza karşılığı çağrı"/"taahhütlü mektup") |
| ikinci_toplanti (blok), ikinci_toplanti_tarihi/saati/yeri | blok/string | sihirbaz; çağrıda zorunlu (K-14), tarih ≥ ilk + 7 gün |
| olaganustu (blok), talep_eden, olaganustu_gerekce | blok/string | `tur=olaganustu` ise (K-13) |
| ikinci_toplanti_modu | blok | tutanakta sira=2 ise |
| acilis_saati, kapanis_saati, acilis_yapan | string | toplantı sonrası giriş |
| divan_baskan, divan_yazman, divan_oy_toplayici, divan_oylama_sonucu | string | toplantı sonrası giriş (malik listesinden seçim) |
| sayfa_sayisi, nusha_sayisi, hazirun_sayfa | int→string | belge üreticisi |
| iptal_sure_hatirlatma | string | `karar tarihi + iptalDavaSuresiAy` (ayar, K-22; yalnızca hatırlatma) |

## Nisap / toplam alanları (hesap motoru, saf fonksiyon çıktısı)
| Yer tutucu | Tip | Kaynak |
|---|---|---|
| toplam_oy | int | bağımsız bölüm sayısı (demo 48) |
| toplam_pay | int | arsa payı toplamı = payda (demo 12000) |
| hazir_oy, hazir_pay | int | katılımdan (paylı bölüm tek oy; vekil sınırı sonrası) |
| hazir_oy_oran, hazir_pay_oran | string | hazır / toplam, `%xx,x` |
| gereken_oy, gereken_pay | int | `floor(toplam/2)+1` (K-15; ikinci toplantıda "—") |
| oy_durum, pay_durum | "Sağlandı"/"Sağlanmadı" | karşılaştırma |
| nisap_durumu | string | "Sağlandı"/"Sağlanmadı"/"İkinci toplantı: nisap aranmaz" |
| nisap_aciklama | string | kod üretir; "kurallar K-15 taslağı, DOĞRULANMADI" ibaresi |
| uyarilar[].metin | string | vekâlet aşımı, paylı oy, çağrı süresi vb. |

## Liste: gundem[] (çağrı)
`sira` (int), `metin` (string), `nisap_turu` (BASIT/DORTTE_BIR_BES/OYBIRLIGI; şablonda basılmaz). Kaynak: `GundemMaddesi`.

## Liste: malikler[] (çağrı imza eki, hazirun)
| Alan | Tip | Kaynak / not |
|---|---|---|
| sira | int | sıra no |
| daire_kodu | string | `Daire` (ör. A-1) — paylı bölümde **tek satır**, paydaşlar `malik_ad` içinde "Ad1; Ad2" |
| malik_ad | string | `Malik.ad` (demo: sahte isimler) |
| arsa_payi | string | `pay/payda` biçiminde (ör. 250/12000); paylı bölümde toplam bölüm payı |
| katildi | "Evet"/"Hayır" | `Katilim.katildi` |
| vekil_ad, vekil_belge_no | string | `Katilim.vekilAd`; belge no ops. (yoksa "—") |
| oy_sayilir | "Evet"/"Hayır" | motor: paylı temsil yoksa/vekil sınırı aşımında Hayır |

KVKK: çağrı eki ve hazirun yalnızca ad, daire, pay içerir; telefon, e-posta, TCKN, IBAN **asla** basılmaz. Kiracı verisi basılmaz (K-20). Belge dağıtımı malik listesini paylaşır: gizlilik/aydınlatma (şablon KVKK metni G-28 kapsamı dışı, ayrı görev) avukat onayı.

## Liste: maddeler[] (tutanak) ve kararlar[] (karar defteri)
| Alan | Tip | Kaynak |
|---|---|---|
| sira, metin | int, string | `GundemMaddesi` |
| gorusme_ozeti | string | LLM/DEMO taslağı (kişi adı yok) |
| kabul_oy, ret_oy, cekimser_oy | int | `Oy` (bölüm bazlı) |
| kabul_pay, ret_pay, cekimser_pay | int | oy veren bölüm arsa payı toplamı |
| nisap_turu_aciklama | string | "Toplam üzerinden sayı ve arsa payı çoğunluğu" vb. (model ayarı) |
| sonuc | "KABUL"/"RET"/"NİSAP SAĞLANMADI" | motor |
| karar_metni | string | LLM/DEMO taslağı (`Karar.metin`) |
| karar_no | string | `{{yıl}}/{{sıra}}` (karar defteri ardışık; ilk tutarlılık kontrolü avukat) |
| muhalifler[].daire_kodu, .muhalif_ad, .muhalefet_gerekce | string | karşı oy girişi (ops.) |
| imzalar[].daire_kodu, .ad | string | yalnızca `katildi=Evet` olanlar (vekil varsa vekil adı) |

## Demo için önerilen standart gündem (DEMO_MODE hazır karar metniyle)
1. Divan oluşturulması (başkan, yazman, oy toplayıcı seçimi)
2. Yönetim kurulu/yöneticinin faaliyet ve hesap raporunun görüşülmesi, ibrası
3. Denetçi raporunun okunması
4. Bir sonraki dönem işletme projesi ve aidat/avans miktarının belirlenmesi
5. Yöneticinin seçilmesi / görev süresi
6. Dilek ve temenniler (karar alınmaz)

## G-29 için kabul notları
- Hazirun `toplam_pay` ile malik listesi arsa payı toplamı eşit olmalı (demo 12000); eşit değilse üretim durur.
- Madde 6 (dilek-temenni) karar defterine yazılmaz; `karar_metni` boş madde atlanır.
- Tüm sayılar tam sayı; oranlar yalnızca gösterim.
- Yer tutucu adları değişirse bu dosya ve GK-01..06 aynı PR'da güncellenir.
