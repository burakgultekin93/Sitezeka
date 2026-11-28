# PLAN-V2 — Yönetimcell paritesi + AI farkı (Müdür, 2026-11-29)

Kaynak: docs/pazar/rakip-analizi-2.md (118 satır matris, P0×10, P1×12) + Burak'ın 114 rakip ekranı.
Tez: Yönetimcell'in kapsamını (muhasebe, rapor, iletişim, hukuk) eksiksiz karşıla; üstüne AI + denetlenebilir onay + hukuki hesap koy.
Kural: hâlâ DEMO aşaması — gerçek SMS, gerçek ödeme, banka API yok; bunlar "simülasyon" (giden kutusu, sahte POS) olarak gösterilir.

## Mimari karar (V2'nin temeli)
**Muhasebe çekirdeği (packages/muhasebe):** her işlem (borçlandırma, tahsilat, gider, virman, devir) çift taraflı yevmiye kaydı üretir.
Mizan, işletme defteri, bilanço, kasa defteri, cari ekstre bu kayıtlardan türetilir → raporlar her zaman tutarlı.
Mevcut hesap motoru (gecikme, mahsup, dağıtım) aynen kalır; muhasebe onun çıktısını kaydeder. Para = kuruş Int, decimal.js.

## Dalga 1 — Finans çekirdeği (P0-1, P0-2, P0-3, P0-7)
| ID | İş | Sahip |
|---|---|---|
| V2-00 | Spec: finans çekirdeği (hesap planı, yevmiye, cari, kasa, borçlandırma, gider) | arge (+ backend görüşü) |
| V2-00H | Hukuk: site yönetiminde tutulması gereken defterler/raporlar (işletme defteri, karar defteri, denetim raporu, faaliyet raporu); ihtar/vekaletname şablonları | hukuk |
| V2-01 | Borçlandırma: toplu, otomatik aylık (zamanlanmış), ileri tarihli, aidat grubu; dağıtım sabit / m² / arsa payı / kişi başı; borç türleri; işlem geçmişi + geri al | backend → frontend |
| V2-02 | Cari: malik ve kiracı ayrı cari, devir (açılış) bakiyesi, avans, cari ekstre (PDF/yazdır) | backend → frontend |
| V2-03 | Tahsilat ve kasa: elle tahsilat + makbuz (numaralı, yazdır), kasa/banka hesapları, virman, harici gelir, kasa defteri | backend → frontend |
| V2-04 | Gider: tedarikçi/personel cari, gider grupları, ödenecekler listesi, kısmi ödeme | backend → frontend |

## Dalga 2 — Rapor, aktarım, iletişim, sayaç (P0-4, P0-5, P0-6, P0-8)
| V2-05 | Rapor seti: tahsilat, gider, kasa, gelir-gider, mizan, işletme defteri, bilanço, bütçe/işletme projesi, borçlu listesi; Excel + yazdırılabilir PDF | backend → frontend |
| V2-06 | Excel (.xlsx) içe aktarma: daire/üye/devir/banka; sütun eşleştirme sihirbazı; satır satır açıklayıcı hata; Yönetimcell biçimi ön tanımlı (gerçek örnek gelince — İŞ-01) | backend → frontend |
| V2-07 | İletişim merkezi: toplu SMS/e-posta, parametreli şablon, borç bildirimi, kiracı borcunu malike bildir, sakin davet, "aynı kişiye birleştir"; DEMO: giden kutusu simülasyonu + kredi sayacı | backend → frontend |
| V2-08 | Sayaç/yakıt: okuma girişi (toplu tablo), tüketim farkı, dağıtım (ortak alan payı + tüketim), borçlandırma | backend → frontend |

## Dalga 3 — Giriş, hukuk, ilk deneyim (P0-9, P0-10, P1-10, P1-12)
| V2-09 | Giriş: telefon + tek kullanımlık kod (DEMO: kod ekranda), roller (yönetici, kurul üyesi, denetçi, sakin), rol bazlı menü, denetim izi kullanıcıyla | backend → frontend |
| V2-10 | Hukuk işlemleri: toplu ihtar taslağı (borçlu listesinden), icra işareti/dosya, vekaletname, antetli evrak — hepsi TASLAK | hukuk → backend → frontend |
| V2-11 | İlk deneyim: blok + daire sayısıyla kurulum sihirbazı, "Başlarken" listesi, "örnek veriyle dene", boş durum yönlendirmeleri | frontend |
| V2-12 | Panel: yaşlandırma kartı (vadesi gelmemiş / bugün / 1-30 / 31-90 / 90+), kasa-banka bakiyeleri, grafik | frontend |

## Sonra (P1/P2 — Burak geri bildirimi sonrası)
Gerçek Claude + gerçek OCR (P1-1), banka entegrasyonu, sanal POS, sakin PWA, arıza/talep, WhatsApp, çoklu site paneli, web sitesi, rezervasyon.

## Her dalga sonunda
QA turu + prova testi güncellemesi + demo senaryosu güncellemesi + Burak'a kısa rapor.

## Onaylar (toplu onay kapsamında Müdür kararı; ONAY.md ONAY-10..13)
- Yeni paket: `exceljs` (MIT, ücretsiz) — Excel okuma/yazma (V2-05, V2-06).
- PDF: paket yok; yazdırma dostu sayfa + tarayıcıdan "PDF olarak kaydet".
- SMS/e-posta: demoda simülasyon; gerçek sağlayıcı (İleti Merkezi) para harcar → pilot öncesi Burak.
- Fiyat modeli: kod gerektirmez; seçenekler ONAY-13'te, karar Burak'ın.
