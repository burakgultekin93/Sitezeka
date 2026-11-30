TASLAK — AVUKAT ONAYI BEKLİYOR

# Veri İşleme Sözleşmesi — Ana Hatlar

Taraflar: **Veri sorumlusu** = {{site_adi}} Yönetimi (kat malikleri kurulu adına {{yonetici_ad}}) · **Veri işleyen** = {{saglayici_unvan}} (SiteZeka).
Dayanak: KVKK m.3 (tanımlar), m.12 (veri güvenliği; veri sorumlusunun veri işleyenle birlikte sorumluluğu), m.9 (yurt dışı aktarım) — hepsi DOĞRULANMADI.
Bu belge madde başlıkları ve önerilen içeriktir; tam metin avukat tarafından yazılır. Hizmet sözleşmesinin (abonelik) eki olarak düşünülmüştür.

| # | Başlık | Önerilen içerik | Avukat kararı |
|---|---|---|---|
| 1 | Konu ve kapsam | Veri işleyen, site yönetim yazılımı hizmeti kapsamında, yalnızca veri sorumlusunun yazılı (yazılım ayarları dahil) talimatıyla işler. | |
| 2 | İşleme tablosu (Ek-1) | İlgili kişi grupları: malik, kiracı, sakin, vekil, yönetici/kurul üyesi, personel, tedarikçi yetkilisi. Veri kategorileri: aydınlatma-metni.md §2. Amaç: hizmetin sunulması. Süre: sözleşme süresi + §12. | |
| 3 | Talimata bağlılık | Talimat dışı işleme yok; talimat hukuka aykırı görünüyorsa veri işleyen bildirir. Veri işleyen verileri kendi amacı (reklam, model eğitimi, satış) için kullanamaz. | Model eğitimi yasağı açık yazılsın mı? (öneri: evet) |
| 4 | Gizlilik | Erişimi olan personel gizlilik taahhüdü altında; sözleşme bitse de devam eder. | |
| 5 | Teknik ve idari tedbirler (Ek-2) | Şifreli iletim (TLS), şifreli yedek, rol bazlı yetki, TCKN maskeleme ve görüntüleme kaydı, denetim izi, günlük yedek + geri yükleme provası, erişim kayıtlarının saklanması, personel eğitimi. | Kurulun "Kişisel Veri Güvenliği Rehberi" ile uyum kontrolü |
| 6 | Barındırma yeri | Varsayılan Türkiye'de barındırma (yol haritası PIL-1). Yurt dışı ise m.9 güvenceleri. | S-K06 |
| 7 | Alt veri işleyenler (Ek-3) | Liste: barındırma, SMS aracı, e-posta aracı, yapay zekâ sağlayıcı (Claude API — yalnızca maskeli veri), yedekleme. Genel yazılı izin + değişiklikte önceden bildirim ve itiraz hakkı. Aynı yükümlülükler alt işleyene aktarılır. | Yurt dışındaki alt işleyenler için standart sözleşme ve Kurula bildirim yükümlülüğü kimde? (S-K05) |
| 8 | İhlal bildirimi | Veri işleyen, ihlali öğrendiği andan itibaren **en geç 24 saat** içinde veri sorumlusuna bildirir (öneri); veri sorumlusu Kurula ve ilgili kişilere bildirimi yapar (Kurul kararına göre 72 saat — DOĞRULANMADI). Bildirim içeriği: ne oldu, hangi veri, kaç kişi, alınan önlem. | 24 saat makul mü |
| 9 | İlgili kişi başvurularına destek | Veri işleyen başvuruyu doğrudan cevaplamaz, 2 iş günü içinde veri sorumlusuna yönlendirir; dışa aktarma, düzeltme, silme için araç sağlar. | |
| 10 | Denetim hakkı | Veri sorumlusu yılda bir, makul önceden bildirimle bilgi/belge isteyebilir; yerinde denetim masrafı talep edene ait. | |
| 11 | Sorumluluk | Veri işleyen talimata aykırı veya güvenlik tedbirini almadığı için doğan zarardan sorumlu; sınırlama tutarı. Kanunen birlikte sorumluluk (m.12/2) iç ilişkide rücu ile dengelenir. | Sorumluluk sınırının geçerliliği ve tutarı |
| 12 | Sözleşme sonu | Bitişte 30 gün içinde veri sorumlusu verisini dışa aktarır (Excel/PDF), ardından veri işleyen siler; yedeklerdeki kopyalar yedek döngüsü sonunda (en geç 35 gün) imha. İmha tutanağı verilir. Kanunen saklanması gerekenler veri sorumlusunun sorumluluğundadır. | |
| 13 | Yönetici değişimi | Yeni yönetici seçildiğinde hesap ve veri yeni yöneticiye devredilir; eski yöneticinin erişimi karar tarihinde kapanır. Kanıt: kurul kararı. | S-K03 |
| 14 | Uygulanacak hukuk, yetki | Türk hukuku; {{yetkili_mahkeme}}. | Tüketici sayılma ihtimali (küçük apartman) |

## Ek-1 İşleme tablosu özeti
| Grup | Kategori | Amaç | Saklama |
|---|---|---|---|
| Malik/paydaş | Kimlik, iletişim, bölüm, finansal, hukuki işlem, kurul | Aidat, tahsilat, kurul, takip | saklama-imha.md |
| Kiracı/sakin | Kimlik, iletişim, oturma tarihi, ödeme | Tahsilat, duyuru | saklama-imha.md |
| Yönetici/kurul üyesi/denetçi | Kimlik, iletişim, kullanıcı kaydı | Yetki, denetim izi | saklama-imha.md |
| Tedarikçi yetkilisi, personel | Kimlik, iletişim, ödeme | Gider takibi | saklama-imha.md |

## Not
SiteZeka'nın kendi müşterisi olan yöneticinin hesap/faturalama verisi bu sözleşmenin konusu değildir; SiteZeka orada veri sorumlusudur.
