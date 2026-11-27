# Spec: Tek Tıkla Genel Kurul (vay be #6)

## Kullanıcı değeri
Çağrı, hazirun, tutanak ve karar defterini isimleri elle yazarak hazırlama (~2-3 saat) yerine sihirbazla ~10 dakikada .docx olarak almak.

## Demo akışı
1. Genel Kurul > "Yeni toplantı": tarih, yer, gündem maddeleri (hazır liste + ekle).
2. Sistem malik listesi + arsa paylarından hazirun cetveli ve çağrı metnini üretir; önizleme.
3. Toplantı sonrası: katılım ve oy girişi (örnek veriyle) → nisap/oy sonucu otomatik → "Belgeleri indir" (.docx: çağrı, hazirun, tutanak, karar defteri).

## Kapsam
- İÇİ: tek site, malik + arsa payı, vekâlet (basit: vekil adı), katılım işaretleme, madde bazlı oy (kabul/ret), nisap göstergesi, 4 .docx belge.
- DIŞI: e-GKS entegrasyonu, elektronik oylama, ikinci toplantı otomasyonu, kat malikleri kurulu kararlarının icra boyutu, noter/tescil.

## Veri ihtiyacı (siteId her tabloda)
Malik(siteId, daireId, ad, arsaPayi, payda), GenelKurul(siteId, tarih, yer, tur[olagan/olaganustu], durum), GundemMaddesi(siteId, kuruId, sira, metin), Katilim(siteId, kuruId, malikId, vekilAd, katildi), Oy(siteId, maddeId, malikId, oy), Karar(siteId, maddeId, metin, sonuc), docx şablon dosyaları.

## AI kısmı
- Claude'a gider: gündem maddesinin kısa notu + toplantı sonucu (kabul/ret, oranlar) → karar metni ve tutanak ifadesi TASLAĞI (resmi dil). Kişi adları şablon/KOD ile doldurulur, LLM'e gönderilmez.
- Döner: metin paragrafı. DEMO_MODE: standart gündem maddeleri için hazır karar metinleri.
- İnsan onayı: tüm belgeler "TASLAK — AVUKAT ONAYI BEKLİYOR" başlıklı; sayısal sonuçlar kod hesabı.

## Hukuki risk
⚠️ EN YÜKSEK. Hukuk ajanına: KMK genel kurul nisapları (toplantı ve karar, ilk/ikinci toplantı, kat maliki sayısı + arsa payı birlikte), çağrı süresi/usulü, vekâlet sınırı, hazirun cetveli zorunlu içerik, karar defteri/noter tasdiki, şablon metinleri, KVKK (malik listesi paylaşımı).

## Kabul kriterleri
1. Seed sitesinden hazirun, tüm maliklerle ve toplam arsa payı payda ile eşleşen biçimde üretilir.
2. 4 belge .docx olarak indirilir, Word'de açılır, isim/pay alanları boş kalmaz.
3. Nisap göstergesi hukuk kuralları testlerindeki örneklerle uyumlu (hesap saf fonksiyon).
4. Her belgenin başında TASLAK ibaresi vardır.
5. Karar sonuçları katılım/oydan otomatik hesaplanır; elle isim yazmak gerekmez.

## Rakipten fark
Yönetimcell: genel kurul araçları var (VIZYON); ayrıntı bilinmiyor. Apsiyon: bilinmiyor. Fark: malik+arsa payı otomasyonu, nisap hesabı ve .docx paket.
