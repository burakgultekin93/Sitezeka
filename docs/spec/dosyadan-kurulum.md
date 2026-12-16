TASLAK — AVUKAT ONAYI BEKLİYOR (hukuki değerlendirme içeren bölümler için)

# Spec: Dosyadan Kurulum ("belgelerini yükle, sistem taslak kurulum üretsin")

Durum: öneri (Müdür onayı bekliyor). Kaynak: PIM6-KUR görevi (ilk gerçek pilot sitenin elle, dosyalardan kurulması). Bu belgede kişisel veri yoktur; örnekler sahtedir ("Örnek İş Merkezi").

## 1. Neden

Pilot sitenin kurulumu "kaç daire var" sorusuyla başlatıldı ve yanlış yapıyla (125 daire) kuruldu; gerçek yapı yönetim planında 31 bölümdü. Gerçek yönetici elinde zaten dosya vardır: yönetim planı (PDF/fotoğraf), bölüm listesi (Excel), avans/aidat çizelgesi, kurul kararı. Kurulumun doğru yolu, bu dosyalardan taslak kurulum çıkarmak ve **tutarsızlıkları kurulumdan önce** göstermektir. Bu, ürünün "yöneticinin işini azaltan" vaadinin ilk dakikasıdır.

## 2. PIM6-KUR'da izlenen yöntem (elle yapılan işin kaydı)

| Adım | Girdi | Çıkarılan | Yöntem |
|---|---|---|---|
| 1 | Yönetim planı (taranmış PDF, 23 sf) | 20 plan alanı + madde/sayfa referansı, bölüm tablosu (no, kat, nitelik, pay, malik, hisse) | Sayfa sayfa okuma (görsel), OCR yalnız yardımcı; çıkarım `PlanAlanlari` biçiminde |
| 2 | Bölüm listesi (Excel) | bölüm no, kat, brüt/net m², malik, kiracı, iletişim | exceljs ile okuma, kural tabanlı sütun tanıma |
| 3 | Avans çizelgesi (Excel) | birim aidat, avans katsayısı (ay), malik icmali, dükkân bazlı çizelge | Formül hücreleri kayıtlı sonuç içermeyebilir: ham XML okuma gerekti |
| 4 | Kurul kararı (görsel) | YK üyeleri, başkan/yönetici, denetim kurulu, imza yetkisi, eksikler | Görsel okuma |
| 5 | Çapraz doğrulama | 12 tutarsızlık | aşağıda §3 |
| 6 | Çıktı üretimi | içe aktarım dosyaları (daire; kişi), kontrol listesi (avans), kurulum raporu | repodaki `packages/aktarim` biçimine **birebir** başlıklar; kuru çalıştırma ile doğrulama |
| 7 | Geçiş yolu | var olan (yanlış) kurulumla uyum | araç yok → yedekle + sıfırdan kur önerisi |

İnsan kararı gereken noktalar (sistem kendi başına karar VERMEZ):
- Hangi değer doğru: plan tablosu mu liste mi (örn. bir bölümde 899 ↔ 889 m²).
- Malik kimliği: şirket mi şahıs mı; hisseli bölümde ortak eksik mi.
- Telefonun malike mi kiracıya mı ait olduğu (tahmin edilir, işaretlenir, yönetici onaylar).
- Aidat tutarı ve avansın kalemi/vadesi (plan rakam vermiyor; kurul kararı gerekir).
- Yönetim planı öneri kartları: "Uygula / Yoksay" (mevcut YP ekranı mantığı).
- Mevcut kurulum geçersizse sıfırlama (veri kaybı riski) kararı.

## 3. Doğrulamalar (kural listesi; hepsi saf fonksiyon, birim testli olacak)

| Kod | Kontrol | Çıktı |
|---|---|---|
| DK-01 | Bölüm sayısı: plan ↔ liste ↔ sistem (mevcut daire sayısı) | YP-R25 genişletilmiş: sayılar ve fark |
| DK-02 | Bölüm no tekil ve ardışık (eksik/mükerrer no) | hata |
| DK-03 | Arsa payı toplamı = payda (plan tablosu içi) | hata/uyarı (fark kadar) |
| DK-04 | Plan tablosundaki pay/m² ↔ liste m² (bölüm bazında) | tutarsızlık satırı (bölüm no, plan değeri, liste değeri, para etkisi) |
| DK-05 | Gider dağıtım ölçütü ↔ kullanılan sütun (brüt/net) | "netten sütunu kullanılmayacak" uyarısı |
| DK-06 | Plan ölçütü "m²" iken arsa payı = m² mi (eşitse M2 ve ARSA_PAYI aynı sonuç) | bilgi |
| DK-07 | Hisseli bölüm: plan 1/2–1/2 ↔ listede tek malik | tutarsızlık (hukuki) |
| DK-08 | Malik adı farkı (plan ↔ liste) | "tapu güncelliğini doğrula" |
| DK-09 | Kişi mükerrerliği (aynı ad+telefon birden çok bölümde = tek kişi; ad farklı yazımları) | bilgi/uyarı |
| DK-10 | Telefon biçimi ve atama (malik/kiracı) | uyarı + "tahmin" etiketi |
| DK-11 | Kiracı alanında firma/kişi karışımı, "…Bey/Hanım" eksik ad | uyarı |
| DK-12 | Avans: birim aidat × katsayı × toplam m² = çizelge toplamı | hata/uyarı |
| DK-13 | Kurul kararı ↔ plan: üye sayısı, başkan dahil mi, denetim yapısı, boş alanlar, imza | hukuki tutarsızlık listesi |
| DK-14 | Kurul üyesi ↔ malik listesi (plan "bağımsız bölüm sahibi/vekil" şartı varsa) | bilgi |
| DK-15 | Belge bütünlüğü: sayfa atlaması (madde ortasında biten sayfa), okunamayan sayfa | YP-R26 genişletilmiş |
| DK-16 | Plan/karar tarihleri ve tescil bilgisi var mı | bilgi |

Para etkisi gösterimi: tutarsızlık satırında etkilenen tutar `Decimal`/kuruş ile hesaplanır (örn. 10 m² × 27,50 TL × 2 ay).

## 4. Ürün akışı

```
1. Kurulum sihirbazı ilk adım: "Belgelerin var mı?"  (Hayır → mevcut elle kurulum)
2. Dosyaları yükle: yönetim planı (PDF/foto), bölüm listesi (xlsx/csv), avans/aidat çizelgesi, kurul kararı (görsel)
3. Sistem TASLAK KURULUM üretir (hiçbir şey yazmaz):
     a. Yapı taslağı (blok, bölüm no, tür, pay, m², kat)
     b. Kişi taslağı (malik/kiracı) — "tahmin" etiketli alanlarla
     c. Yönetim planı alanları + YP-R01…R27 öneri kartları
     d. Tutarsızlık listesi (DK-01…DK-16), önem sırasıyla, para etkisiyle
     e. Kurul/rol önerisi (yetki-paket rollerine eşleme)
     f. Aidat/avans önizlemesi (Borçlandır önizlemesiyle aynı motor)
4. Yönetici maddeleri tek tek "Kabul / Düzelt / Yoksay" der; kararlar DenetimIzi'ne yazılır.
5. Onay → tek transaction'da kurulum (site, bloklar, daireler, kişiler); tutarsızlık kararları saklanır.
6. Rapor: yönetici için okunaklı "Kurulum raporu" (yazdırılabilir HTML), kişisel veri içeren kısım yalnız site içinde.
```

Aşamalar (ONAY-50 C ile uyumlu):

**Aşama 1 — kural tabanlı + Excel (AI yok, bugün yapılabilir).** Yönetici dosyaları yükler. Excel/CSV sütun tanıma mevcut `sutunTahmin` ile; bölüm tablosu için plan tablosu **elle girilir/yapıştırılır** (PDF'ten tablo çıkarımı yok). Yönetim planı alanları mevcut Yönetim Planı formundan elle. Yeni olan: çapraz doğrulama motoru (DK-01…DK-16), tutarsızlık listesi ekranı, kurulumu bu doğrulamaların sonucundan başlatma, "mevcut kurulumla karşılaştır".

**Aşama 2 — AI (Claude API; ONAY-50 anahtar gelince; para + veri çıkışı).** PDF/fotoğraftan plan alanları ve bölüm tablosu çıkarımı (`PlanAlanlari` JSON şeması; güven < 0,7 ise "emin değilim"), kurul kararı görselinden rol çıkarımı, kişi sütunlarının ve ad yazımlarının düzeltme önerisi. Kural: AI'ya ad/telefon/TCKN **gitmez** (maskeleme, `yonetim-plani-analizi.md` §3); malik tabloları AI'ya hiç gönderilmez, yalnız satır sayısı ve toplam pay gider. DEMO_MODE'da hazır sonuç. Sonuç yine "taslak"tır; yönetici onaylamadan hiçbir şey yazılmaz.

## 5. Güvenlik / KVKK

- Yüklenen dosyalar yalnız pilot sunucuda, saklama süresi `docs/hukuk/kvkk/saklama-imha.md` ile (kurulum sonrası kişisel liste dosyası için "kurulumdan sonra sil" seçeneği).
- Tam TCKN/IBAN okunmaz, saklanmaz (mevcut aktarım kuralı).
- Taslak kurulum aşamasında DB'ye kişisel veri yazılmaz; yalnız onaydan sonra.
- Tutarsızlık listesi kişi adı içerebilir: yalnız site içinde ve izinli rollere (ayar.degistir) gösterilir; log'a/AI'ya maskeli gider.
- Hukuki değerlendirme metinleri `TASLAK — AVUKAT ONAYI BEKLİYOR`; kesin dil yok ("plan metnine göre görünüyor").

## 6. Gerekli görevler

Backend
- B-DK1: `packages/kurulum-dogrulama` (saf): DK-01…DK-16, girdi = planTablosu[] + liste[] + avans[] + kurul[] + mevcutKurulum; çıktı = Tutarsizlik[] (kod, düzey K/H/B, bölüm, değerler, para etkisi kuruş). Birim testler: eşleşen, tek bölüm farkı, hisse farkı, eksik/mükerrer no, kuruş yuvarlama, boş girdi.
- B-DK2: Avans/aidat çizelgesi okuyucu (formül sonucu yoksa değeri yeniden hesapla; ham XML yedek yolu) — `packages/aktarim` içine yeni `HedefTur: BIRIM_LISTESI`? Karar: mevcut tür genişletilmez; ayrı okuyucu.
- B-DK3: `taslakKurulum` servisi (yazmaz; önizleme): yapı + kişi + alan + tutarsızlık + rol önerisi çıktısı; onay sonrası `kurulum-cekirdek` ile tek transaction.
- B-DK4: Mevcut siteyi "yeniden kur" yolu: daire pasifleştirme/birleştirme **ya da** işlem yoksa güvenli sıfırlama sihirbazı (şema değişikliği gerektirir; bildirilecek; ayrı spec). Bugün yalnız yedek+sıfırdan kur komut yolu var.
- B-DK5: Daire `tur`/`kat` alanı (şema değişikliği; frontend'e bildirilecek) — bugün yok; yalnız bilgi sayfasında tutuluyor.
- B-DK6 (Aşama 2): AI çıkarım katmanı (ONAY-50), maskeleme testi (YPT-8 uyumlu).

Frontend
- F-DK1: Kurulum sihirbazına "Belgelerin var mı?" dalı, dosya yükleme alanları, ilerleme.
- F-DK2: Taslak kurulum önizleme ekranı (yapı/kişi tablosu, "tahmin" rozetleri).
- F-DK3: Tutarsızlık listesi ekranı (düzey rozeti, para etkisi, Kabul/Düzelt/Yoksay).
- F-DK4: Yazdırılabilir "Kurulum raporu".

Hukuk
- H-DK1: DK-07/08/13 tavsiye metinleri (hisse, malik değişimi, kurul kararı eksikleri) avukat okuması.

Müdür kararı gerekenler (AÇIK SORU)
1. Avansın kalemi (AIDAT / EK_BUTCE / DIGER) ve ürün davranışı: "bir kereliğine, aidatın N katı" kuralı site ayarı olsun mu?
2. Gider dağıtım ölçütü "brüt m²" iken Kalem.dagitimAnahtari'nda M2 desteği: Borçlandır'da M2 var; kalem anahtarı ESIT/ARSA_PAYI. Eşitleme gerekir mi?
3. İş merkezi bağımsız bölüm "türü" (dükkân/ofis/depo) şemada yok; eklensin mi?
4. Genel kurul yeter sayısı "sabit sayı (13)" olarak planda geçiyor; `genel-kurul` paketinde sabit sayı nisabı modeli var mı? (Yoksa ayar eklenmeli.)
5. Genel kurul periyodu "iki yılda bir" ve çağrı "asma ile" için takvim/şablon desteği.

## 7. Kabul ölçütleri

1. Aynı girdilerle (sahte örnek: 5 bölümlü iş merkezi) tutarsızlık motoru, bilinen 6 tutarsızlığı (pay farkı, hisse, mükerrer no, toplam≠payda, kurul eksiği, sayfa atlaması) bulur; para etkisi kuruş doğru.
2. Üretilen içe aktarım dosyaları `aktarimOnizle` kuru çalıştırmada hata 0 verir; boş DB'de "N daire eklenecek".
3. Taslak aşamada DB'ye hiçbir yazma yok (test: tablo sayıları değişmez).
4. Onay sonrası bakiye/denetim izi kontrolleri (K-A…K-G) yeşil.
5. "Kişisel veri içermeyen" örnek dosyalarla e2e; gerçek veri repoya girmez.
6. Tüm hukuki çıktılar TASLAK başlıklı; "kesin" dili yok.

## 8. Örnek (sahte)

Girdi: plan tablosu 5 bölüm, paylar 100/100/100/100/101, payda 500; liste m² 100/100/100/100/100; bölüm 5'te plan "1/2–1/2 iki malik", listede tek malik.
Çıktı:
- DK-03: pay toplamı 501 ≠ payda 500 (hata).
- DK-04: bölüm 5: plan 101, liste 100; aylık etki 1 m² × 27,50 = 27,50 TL; 2 aylık avans etkisi 55,00 TL.
- DK-07: bölüm 5 hisseli (plan) ↔ tek malik (liste), hukuki tutarsızlık.
