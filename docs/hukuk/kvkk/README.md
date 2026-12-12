TASLAK — AVUKAT ONAYI BEKLİYOR

# KVKK Paketi (P1-8) — İçindekiler ve Kaynak Durumu

Hazırlayan: Claude (hukuk bağlamı). Tarih: 2026-11-30. Son onay: avukat Burak Gültekin.
Bu klasördeki her metin taslaktır; kesin hukuki görüş değildir.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `aydinlatma-metni.md` | Malik/kiracı/sakin için aydınlatma metni (6698 m.10) |
| `acik-riza.md` | Açık rıza gereken / gerekmeyen durumlar tablosu + rıza metni taslakları |
| `veri-isleyen-sozlesmesi.md` | Site yönetimi (veri sorumlusu) ↔ SiteZeka (veri işleyen) sözleşmesi ana hatları |
| `saklama-imha.md` | Veri kategorisi bazında önerilen saklama süreleri, imha usulü |
| `basvuru-yanit.md` | İlgili kişi (sakin) başvurusuna yanıt şablonları (m.11, m.13) |

Borç hatırlatma ve ihtar metinlerindeki KVKK kuralları: `../borclu-takip/README.md` §5.
Avukata gidecek sorular: `../avukat-sorulari.md` (KVKK bölümü: S-K01…).

## Rol ayrımı (ürünün temel varsayımı)
- **Veri sorumlusu:** site/apartman yönetimi (kat malikleri kurulu adına yönetici / yönetim kurulu). Verinin neden ve nasıl işleneceğini o belirler.
- **Veri işleyen:** SiteZeka (yazılım sağlayıcı). Yalnızca yönetimin talimatıyla, yönetim adına işler.
- **Alt veri işleyenler:** barındırma sağlayıcısı, SMS/e-posta aracı, yapay zekâ sağlayıcısı (Claude API), yedekleme hizmeti.
- İstisna: SiteZeka'nın kendi müşteri ilişkisi (yöneticinin hesap bilgisi, faturalama, ürün analitiği) için SiteZeka **ayrıca veri sorumlusudur**. Bunun için ayrı, kısa bir SiteZeka aydınlatma metni gerekir (bu pakette yok; S-K02).

Yönetici ücretli profesyonel bir şirketse (ör. site yönetim şirketi) rol dağılımı değişebilir: şirket kendi adına mı, kat malikleri kurulu adına mı veri sorumlusudur? Bu durum avukata soruldu (S-K01).

## Kaynak durumu (önce okunmalı)
- Madde numaraları 6698 sayılı Kanun'un bilinen yapısına göre yazıldı; **bu oturumda mevzuat.gov.tr birincil metninden okunmadı.** Aşağıdaki tabloda her atfın durumu var.
- 7499 sayılı Kanun (RG 12.03.2024) ile m.6 (özel nitelikli veri), m.9 (yurt dışına aktarım) ve m.18 değişti; değişikliklerin 01.06.2024'te yürürlüğe girdiği bilgisi hafızadan: **DOĞRULANMADI**.
- Kurul kararı numarası verilmedi; uydurma karar yok.

| Atıf | Konu | Durum |
|---|---|---|
| 6698 m.3 | Tanımlar (veri sorumlusu, veri işleyen, açık rıza) | DOĞRULANMADI (yapı bilinir) |
| 6698 m.4 | Genel ilkeler (hukuka uygunluk, amaçla sınırlılık, ölçülülük, gerekli süre kadar saklama) | DOĞRULANMADI |
| 6698 m.5/1-2 | İşleme şartları: açık rıza; (a) kanunda öngörülme, (c) sözleşme, (ç) hukuki yükümlülük, (e) hakkın tesisi/kullanılması/korunması, (f) meşru menfaat | DOĞRULANMADI (bent harfleri kontrol) |
| 6698 m.6 | Özel nitelikli kişisel veri (7499 sonrası yeni metin) | DOĞRULANMADI |
| 6698 m.7 | Silme, yok etme, anonimleştirme | DOĞRULANMADI |
| 6698 m.8, m.9 | Yurt içi / yurt dışı aktarım (m.9: 7499 sonrası yeterlilik kararı, uygun güvenceler, standart sözleşme bildirimi) | DOĞRULANMADI |
| 6698 m.10 | Aydınlatma yükümlülüğü | DOĞRULANMADI |
| 6698 m.11 | İlgili kişinin hakları | DOĞRULANMADI |
| 6698 m.12 | Veri güvenliği; veri işleyenle birlikte sorumluluk; ihlal bildirimi | DOĞRULANMADI |
| 6698 m.13 | Başvuru; en geç 30 gün içinde cevap | DOĞRULANMADI |
| 6698 m.14 | Kurula şikâyet (30 gün / 60 gün) | DOĞRULANMADI |
| 6698 m.16 | VERBİS kaydı; site yönetimlerinin istisna kapsamında olup olmadığı | DOĞRULANMADI (S-K04) |
| Aydınlatma Tebliği (RG 10.03.2018) | Aydınlatmanın usul ve esasları | DOĞRULANMADI |
| Başvuru Tebliği (RG 10.03.2018) | Başvuru yöntemleri (yazılı, KEP, e-imza, kayıtlı e-posta) | DOĞRULANMADI |
| Silme/Yok Etme/Anonimleştirme Yönetmeliği (RG 28.10.2017) | Saklama-imha politikası, periyodik imha (en geç 6 ay) | DOĞRULANMADI |
| 72 saat ihlal bildirimi | Kurul kararıyla belirlenen süre | DOĞRULANMADI |

## Ürüne yansıyacak işler (kod değil, liste; Müdür sonra görev açar)
1. Sakin portalında ilk girişte aydınlatma metni gösterimi + "okudum" kaydı (tarih, sürüm). Bu bir **rıza değildir**, okundu kaydıdır.
2. Açık rıza gereken işlemler için ayrı, önceden işaretlenmemiş onay kutuları (acik-riza.md §3).
3. TCKN alanı: varsayılan gizli, görüntüleme erişim kaydına (`DenetimIzi`) yazılır; yalnızca yönetici rolü.
4. Saklama süreleri `SiteAyar` üzerinden ayarlanabilir; varsayılanlar saklama-imha.md tablosundan.
5. "Başvurular" ekranı: gelen KVKK başvurusu, 30 günlük süre sayacı, yanıt şablonu.
6. Borç bilgisi ortak kanala (WhatsApp grubu, pano) gönderilemez; seçenek hiç sunulmaz.
