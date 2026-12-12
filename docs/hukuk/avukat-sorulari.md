TASLAK — AVUKAT ONAYI BEKLİYOR

# Avukata Soru Listesi (İŞ-08) — tek e-posta için derlenmiş

Güncelleme: 2026-11-30. Kaynaklar: `kurallar.md` (Açık hukuki sorular, K-13…K-29), `defter-rapor.md` §6, `hatirlatma-incelemesi.md` ONAY bölümü, `ONAY.md` (ONAY-04, ONAY-07), `BURAK-YAPACAK.md` İŞ-07/İŞ-08; yeni: `kvkk/`, `borclu-takip/`.
Biçim: her soruda ürünün **şu anki varsayımı** yazılıdır; avukat "uygun / değiştir: …" diye cevaplayabilir.
⭐ = demo/pilot öncesi kritik.

## A. Hesap (KMK m.20 ve mahsup) — mevcut sorular
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-H01 ⭐ | m.20 güncel metni (7579 değişikliği dahil): "geciktiği günler için aylık %5" ifadesi aynen yürürlükte mi? | Aylık %5, gün bazlı (ONAY-04) |
| S-H02 | Gün bazlı hesapta bölen 30 mu, ayın gün sayısı mı? | 30 sabit (ONAY-07; 31 günlük ayda %5,17 yan etkisi) |
| S-H03 | Tam ay yönteminde "tamamlanan ay" mı "başlanan ay" mı? | Tamamlanan ay (ONAY-07) |
| S-H04 | Vade resmî tatile denk gelirse vade kayar mı? | Kaymaz (ONAY-07) |
| S-H05 | Tazminata tazminat işlemez (basit hesap) — teyit | Basit (K-04) |
| S-H06 | Gecikme tazminatı TBK m.100 anlamında "faiz" sayılır mı; kısmi ödemede önce tazminata mahsup doğru mu? Yönetim planındaki farklı mahsup hükmü kanun sırasına üstün mü? | Önce en eski borç, aynı borçta önce tazminat (K-07). **Ayarda seçenekli** (Burak, 2026-11-30): "önce tazminat" varsayılan / "ana paradan düş"; madde metni + "yönetim planına bakın" uyarısı ile. Ayar metni: `ayar-metni-mahsup.md` — avukat bu metni de onaylasın |
| S-H07 | Devir (açılış) bakiyesine tazminat işletilmemesi doğru mu? | İşletilmez |
| S-H08 | Kuruş artığının dağıtım sırası | Daire sırası (A-1 önce) |
| S-H09 | Muafiyet, kapıcı dairesi, sığınak, blok bazlı giderlerde pay | Ayar; varsayılan yok (K-08) |

## B. Malik / kiracı / devir — mevcut sorular
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-M01 ⭐ | Kiracı sorumluluğu hükmünün madde numarası (m.20 son fıkra mı, m.22 mi) ve kapsamı | Kiracı müteselsil, kira süresiyle sınırlı (K-28) |
| S-M02 | Yakıt gideri için varsayılan sorumlu | MALIK; kiracı birincil yalnızca ayar + dayanak |
| S-M03 | Kiracıya ihtar kopyası gönderilebilir mi (KVKK + sorumluluk sınırı)? (ONAY-4) | Kapalı |
| S-M04 | Devirde eski borç yeni malike yansıtılır mı? | Yansıtılmaz |
| S-M05 | Kanuni ipotek hükmünün numarası ve ürünün yönlendirme yapıp yapmaması | Yalnız "avukata sor" notu |

## C. İşletme projesi, defterler — mevcut sorular
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-D01 ⭐ | 7579 sayılı Kanun (RG 22.05.2026) sonrası işletme projesi akışı: onay mercii, geçici proje, itiraz mercii/süresi; madde no (m.37?) | `itirazGun` ayarı; DOĞRULANMADI |
| S-D02 | İşletme defteri noter tasdiki zorunlu mu; saklama süresi | Tasdik opsiyonel; 10 yıl |
| S-D03 | Karar defteri tasdiki ve imza usulü (K-21) | Tasdik alanları opsiyonel |

## D. Genel kurul — mevcut sorular (K-13…K-22)
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-G01 ⭐ | Karar nisabı: tüm bölümler üzerinden mi, katılanlar üzerinden mi? İkinci toplantıda taban | İlk: TOPLAM (sıkı); ikinci: KATILAN (K-16) |
| S-G02 | Çağrıda 15 gün sayımı (çağrı ve toplantı günü dahil mi); e-posta/SMS çağrı geçerli mi | `cagriMinGun=15`, sayım yöntemi açık (ONAY-GK-2); e-posta/SMS tek başına yeterli sayılmaz uyarısı |
| S-G03 | Paylı bölümde oy (tek oy, temsilci) ve temsilsiz paydaş payı; malik başına oy üst sınırı (üçte bir?) | Bölüm başına tek oy; temsil yetkisi yoksa oy sayılmaz + uyarı (ONAY-GK-5) |
| S-G04 | Vekâlet %5 sınırının yuvarlanması; sıfır çıkarsa en az 1 mi; vekilin kendi oyu dahil mi; aşan vekâletin hangisi düşer | ≤40 bölümde 2, aksi halde floor(N×%5); fazla vekâleti kullanıcı seçer (ONAY-GK-6) |
| S-G05 | Nitelikli çoğunluk/oybirliği gerektiren konu listesi | K-17 listesi |
| S-G06 | Kiracının vekil olabilmesi, toplantıya katılımı | K-20 |
| S-G07 | Kararın bildirimi ve iptal davası süresi | Ayar `iptalDavaSuresiAy`, yalnız hatırlatma |
| S-G08 | Genel kurul konusunda kullanılabilecek Yargıtay kararları (esas/karar no ile) | Yok; uydurma yok |

## E. Borçlu takip — YENİ (`borclu-takip/`)
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-B01 ⭐ | **Kaç aylık borçta ihtar çekilmesini önerirsiniz?** Tutar eşiği olmalı mı? | ≥3 başlamış ay ve ≥2 aylık aidat tutarı (K-3) |
| S-B02 | Ödeme günü belli aidatta temerrüt için ihtar gerekmez (TBK m.117/2) değerlendirmesi doğru mu? İhtarın icra öncesi pratik gereği var mı? | **Burak kararı (2026-11-30):** ihtar gerekmeyebilir bilgisi gösterilir, ama yöneticiler isterse ihtar her aşamada çekilebilir (ne zorunlu ne engelli). Soru yalnızca bilgi notunun doğruluğunu teyit içindir; ürün davranışını değiştirmez |
| S-B03 | Yalnızca gecikme tazminatından oluşan borç için ihtar/icra önerilmeli mi? | Önerilmez |
| S-B04 | Kiracıya hatırlatma (K-1/K-2) gönderilebilir mi; K-3 sonrası yalnız malik mi? | K-1/K-2 aidat kiracıdaysa kiracıya; K-3+ yalnız malik |
| S-B05 | Aidat alacağında zamanaşımı 5 yıl (TBK m.147/1) mı; ödeme planı/kısmi ödeme kesme etkisi | 5 yıl; 4. yılda uyarı |
| S-B06 | Ödeme planı mutabakat notu borç ikrarı sayılır mı; yönetici tazminattan feragat edebilir mi, yoksa kurul kararı mı gerekir? | Feragat için kurul kararı (öneri) |
| S-B07 | Hatırlatma metinlerinin başlığı "YÖNETİCİ ONAYI" mı "AVUKAT ONAYI" mı (G-37)? | Avukat onaylı şablon + yönetici onaylı gönderim |
| S-B08 | M-4'te "dosya avukata iletilecektir" demek, avukat henüz atanmamışsa sorun yaratır mı? | Avukat yoksa "hukuki değerlendirme için" |
| S-B09 | İhtar: noter mi, iadeli taahhütlü mü önerilir; noterde kat malikleri kurulu adına yöneticinin yetki belgesi ne olmalı? | Avukat seçer |
| S-B10 | Metinlerde m.20 atfı yazılmalı mı, yoksa "ilgili hüküm" denmeli mi? | "İlgili hükmü uyarınca" + avukat onayıyla madde no |
| S-B11 | Borçlu listesinin kat malikleri kurulunda okunması / denetçi raporuna daire bazlı girmesi hukuka uygun mu (ölçülülük)? | Kurula toplu, denetçiye daire bazlı |

## F. KVKK — YENİ (`kvkk/`)
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-K01 ⭐ | Veri sorumlusu kim: kat malikleri kurulu mu, yönetici mi, profesyonel yönetim şirketi mi? | Site yönetimi (kurul adına yönetici); şirket varsa ayrı değerlendirme |
| S-K02 | SiteZeka'nın kendi veri sorumluluğu (yönetici hesabı, faturalama, analitik) için ayrı aydınlatma yeterli mi? | Ayrı kısa metin |
| S-K03 | Yönetici değişiminde eski yöneticinin verisi/erişimi: devir usulü | Karar tarihinde erişim kapanır, veri yeni yöneticiye geçer |
| S-K04 ⭐ | Site/apartman yönetimleri VERBİS kaydından istisna mı? Saklama-imha politikası zorunlu mu? | Bilinmiyor; DOĞRULANMADI |
| S-K05 ⭐ | Claude API'ye (ABD) maskeli veri gönderimi: maskeli veri anonim sayılır mı? Sayılmazsa m.9 (7499 sonrası) hangi güvence — standart sözleşme ve Kurula bildirim kimde? | Maskeli gönderim (ONAY-05 A) |
| S-K06 | Barındırma Türkiye'de zorunlu mu, tercih mi? | Tercih (PIL-1) |
| S-K07 | Aidat/borç SMS'i ticari elektronik ileti değil; İYS onayı gerekmez — teyit | Gerekmez |
| S-K08 | Kat malikinin hesap inceleme hakkı ile diğer maliklerin borç bilgisinin gizliliği nasıl dengelenir? | Toplu bilgi verilir, kişi bazlı borç verilmez |
| S-K09 | Aydınlatma metninde hukuki sebep eşleştirmesi (§3 tablosu) doğru mu; meşru menfaat dayanağı kullanılabilir mi? | Tablo |
| S-K10 | Eksik başvuruda 30 günlük süre durur mu, yeniden mi başlar? | Nötr ifade |
| S-K11 | Saklama süreleri tablosu (S-1…S-14), özellikle mali kayıt 10 yıl ve karar defteri süresiz | Tablo |
| S-K12 | Veri işleyen sözleşmesinde sorumluluk sınırı ve 24 saat ihlal bildirimi makul mü; küçük apartmanda tüketici hukuku uygulanır mı? | Öneri |
| S-K13 | TCKN hangi aşamada toplanmalı (yalnız icra aşaması mı)? | Yalnız takip açılacaksa |
| S-K14 | Kamera, plaka tanıma, biyometrik giriş ürün kapsamına alınırsa ayrı aydınlatma/rıza | Kapsam dışı |

## G. Genel kurul güçlendirme ve yaptırım/ceza — YENİ (HK-12, 2026-12-10; `genel-kurul-guclendirme.md`, `yaptirim-ceza.md`)
| No | Soru | Ürün varsayımı |
|---|---|---|
| S-Y01 ⭐ | Yönetim planında açık hüküm varsa, aidat dışı kural ihlallerine (gürültü, otopark, evcil hayvan vb.) para cezası/cezai şart uygulanabilir mi; geçerlilik şartları, tutar sınırı ve TBK indirim riski? (Y18.HD 2010/7759 E., 2010/12174 K. teyit.) | Plan dayanağı yoksa KAPALI; var ise yönetici onayıyla ihlal bedeli kalemi |
| S-Y02 ⭐ | Kurul/yönetici "idari para cezası" kesemez teyidi; ürün terimi kullanmasın doğru mu? | Terim yasak |
| S-Y03 ⭐ | Borç ödemeyen malike ısınma/su/asansör/ortak alan erişimi kısıtlamasına dair güncel Yargıtay yaklaşımı (Y5.HD 2021/2517 E., 2021/6034 K. özeti doğru mu?) | Ürün hiç sunmaz |
| S-Y04 | Genel kurul toplantı ve karar nisabı: sıkı (toplam) model; ikinci toplantıda taban katılan; nitelikli maddede ikinci toplantı kolaylığı yok (m.30, m.28, m.19 madde/oran teyidi, 7579 etkisi) | Onaylı model |
| S-Y05 | Elektronik çağrı ve çevrim içi genel kurul: KMK'da dayanak var mı; plan hükmü ve malik beyanı yeterli mi; e-imza | Yalnız not+kanıt; ürün yönetmez |
| S-Y06 | İbra oylamasında yönetici-malikin oyu, kendi hesabını ibrada sayılır mı? Yönetim planı değişikliği, faydalı/lüks yenilik, ortak yer kiralama, kamera için doğru nisap? | Ayar; ibra dahil+uyarı |
| S-Y07 | İptal davası süresi (1 ay/6 ay), "öğrenme" tarihinin ispatı ve ay sonu hesabı (31 Ocak+1 ay); yok/mutlak butlan istisnası; kararın tebliği yükümlüsü ve yöntemi | Yalnız hatırlatma |
| S-Y08 | Kat mülkiyeti kurulmamış/paylı mülkiyetli küçük işyeri yapısında (Pim 6 olasılığı) KMK genel kurul kuralları uygulanır mı; modül nasıl etiketlenmeli? | "Bilgi amaçlı" etiket |
| S-Y09 ⭐ | (HK-13) Plan'da cezai şart olsa da ihlal eden kiracı ise muhatap kim; plan kiracıyı bağlar mı; malike tahakkuk + rücu doğru mu (KMK m.18 vb., DOĞRULANMADI)? | Varsayılan muhatap malik; kiracıya doğrudan tahakkuk ayar kapalı |
| S-Y10 ⭐ | (HK-13, ONAY-59 değişti) Plan dayanağı olmadan kurul/yönetim kararıyla cezai şart tahakkuku, "dayanak yok; dava yolu açık, iptal edilebilir" bilgi metniyle sunulursa sorumluluk (haksız fiil/tazminat) doğar mı; metin koruma sağlar mı? | Modül dayanaksız açılır; zorunlu bilgi metni gizlenemez |
| S-Y11 | (HK-13) Bilgi metnindeki "kararın iptali için dava açabilir" ifadesi ve süre (KMK m.33 mi genel hükümler mi) doğru mu; önerilen ifade? | Süre metinde yazılmaz; avukata danışın notu |

## Mevzuat teyidi (İŞ-07 ile birlikte yapılacak)
- Ek (HK-12): KMK m.18/19/24/25/28-33 madde numaraları; Kabahatler Kanunu m.2/4/16/17/22/27; TBK m.179-182.
- 634 KMK: m.20, m.22, işletme projesi maddesi, 7579 değişikliği.
- 6698 KVKK: m.5, m.6, m.9 (7499 sonrası), m.10–m.14; Aydınlatma ve Başvuru Tebliğleri; İmha Yönetmeliği (6 ay periyot); ihlal bildirimi 72 saat Kurul kararı.
- TBK m.117/2, m.146, m.147/1; İİK m.58, m.68/1.
