# SiteZeka Demosunu Kendi Mac'inde Açmak

Bu kılavuz yazılımcı olmayan biri için hazırlandı. Her adımı Terminal'e kopyalayıp Enter'a basarak ilerleyin.
Demo tamamen **sahte veriyle** çalışır ("Kalevar Demo Sitesi"). İnternet ya da API anahtarı gerekmez.

---

## 1. Gereksinimler

| Ne | Sürüm | Kontrol komutu |
|---|---|---|
| Node.js | **20 veya üstü** (LTS önerilir) | `node -v` |
| pnpm | güncel | `pnpm -v` |

Terminal'i açmak için: Spotlight (⌘ + Boşluk) → "Terminal" yazın → Enter.

**Node.js kurulumu (iki yoldan biri):**
- Kolay yol: https://nodejs.org adresinden "LTS" sürümünü indirip kurun.
- Homebrew kullanıyorsanız: `brew install node`

**pnpm kurulumu (Node kurulduktan sonra, tek satır):**

```bash
npm i -g pnpm
```

Kontrol: `node -v` ve `pnpm -v` iki sürüm numarası göstermeli. "command not found" alırsanız Terminal'i kapatıp yeniden açın.

---

## 2. Komutlar (sadece üçü)

Tüm komutlar proje klasöründe çalışır. Önce klasöre girin:

```bash
cd ~/Sitezeka
```

| Komut | Ne yapar | Ne zaman |
|---|---|---|
| `pnpm demo:hazirla` | Gerekli paketleri kurar, veritabanını hazırlar, demo verisini yazar (zaten varsa atlar) | İlk kurulumda bir kez |
| `pnpm demo` | Uygulamayı derler ve başlatır. Adres: **http://localhost:3000** | Her sunumda |
| `pnpm demo:sifirla` | Demo verisini baştan yazar (banka onayları, faturalar, genel kurul kayıtları vb. silinir ve demo haline döner) | İki gösterim arasında |

**Adım adım ilk kullanım:**

```bash
cd ~/Sitezeka
pnpm demo:hazirla
pnpm demo
```

`pnpm demo` çalışırken Terminal'de "Adres: http://localhost:3000" yazısını görünce tarayıcıda bu adresi açın.
Sunucuyu durdurmak için Terminal penceresinde **Ctrl + C** tuşlayın.

**Gösterimler arası sıfırlama:**

```bash
pnpm demo:sifirla
```

Sıfırlamadan önce Ctrl + C ile sunucuyu durdurmanız daha güvenlidir; sonra `pnpm demo` ile tekrar başlatın.

> **Uyarı: Geliştirme sunucusu açıkken `pnpm demo` çalıştırmayın.**
> `pnpm dev` (geliştirici modu) açıkken `pnpm demo` çalıştırırsanız iki sunucu aynı derleme klasörünü (`.next`) bozar.
> Önce `pnpm dev` çalışan Terminal penceresinde Ctrl + C yapın, sonra `pnpm demo` çalıştırın.
> Script bu durumu tespit ederse durur ve uyarı verir.

---

## 3. Demo turu (sunum sırası)

Sıra `docs/pazar/demo-senaryosu.md` ile aynıdır. Her adımda ekranda görmeniz gereken **kilit rakam** yazılıdır.
Rakamlar Kalevar Demo Sitesi'nin sahte verisine göredir (kaynak: son demo provası `demo-ekran/prova/` ve `demo-ekran/prova/sonuc.json`; ayrıca `demo-dosyalar/demo-veri/borc-ozeti.md`).

**Açılış — Panel**
- Adres: `/panel` (tarayıcıda http://localhost:3000/panel)
- Tıkla: Menüden "Panel". Borç özeti kartlarını göster.
- Kilit rakam: **16 gecikmiş daire**, tahsilat oranı **%88,7** (son 6 ay).

**Vay-be 1 — AI Asistan** (sağ alttaki Asistan düğmesi, ya da `/asistan`)
- Yazın veya hazır çipi seçin: "B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla".
- Kilit rakam: **B blok 4 daire, toplam 32.227,79 ₺** (B-3 18.241,33 + B-7 4.589,78 + B-11 3.335,62 + B-14 6.061,06). Hatırlatma: **4 ayrı taslak**, gönderim yok.
- Kontrol sorusu: "Tahsilat nasıl gidiyor?" → **%88,7 (son 6 ay)**; ikinci satırda Kasım ayı **%87,6**.

**Vay-be 2 — Fotoğraftan fatura** (`/faturalar`)
- Tıkla: "Fatura ekle" → "örnek fatura" düğmesi. Örnek görsel: `demo-dosyalar/faturalar/` klasöründe.
- Sol tarafta görsel, sağ tarafta okunan alanlar (tedarikçi, tür, dönem, tutar, son ödeme) görünür. Sarı alanlar sistemin emin olmadığı yerlerdir.
- Sırayla: "Dağıtım önizlemesi" → "Onayla ve kaydet".
- Kilit rakam: elektrik faturası **4.872,35 ₺**, arsa payına göre **48 daireye dağıtıldı**.
- Asansör bakım faturası (3.250,00 ₺): sarı alanlar "Fatura türü %62 emin değiliz" ve "Abone/tesisat no %71 emin değiliz"; üstte "AI notu: fatura türü listede yok".

**Vay-be 3 — Banka ekstresi eşleştirme** (`/banka`)
- Tıkla: "Ekstre yükle" → örnek dosya: `demo-dosyalar/demo-veri/banka-ekstresi.csv` (CSV dosyası; Excel'de de açılabilir).
- Yüksek güvenli satırlar önceden işaretlidir. "Seçilenleri onayla" ile toplu onay verin; her satırın "neden" açıklamasını gösterin.
- Kilit rakamlar: **200 satır · 131 yüksek güvenli · 63 kontrol gerekli · 6 eşleşmedi**. "Yüksek güvenlileri toplu onayla (131)" sonrası bekleyen **69**; "Demo verisini sıfırla" ile 200'e döner.

**Vay-be 4 — Kalem bazlı bakiye** (`/bakiye/B-3`, `/bakiye/B-7`, `/ayarlar/tahsilat`)
- Tıkla: Bakiye → B-3. "Birleşik / Kalem bazlı" anahtarını değiştirin.
- Kilit rakamlar:
  - **B-3 toplam: 18.241,33 ₺** (aidat 16.372,20 + yakıt 1.594,55 + demirbaş 274,58)
  - **B-7 toplam: 4.589,78 ₺**
- Ayarlar > Tahsilat (`/ayarlar/tahsilat`): mahsup sırasında yakıtı öne sürükleyin; örnek 1.000 ₺ ödemenin dağılımı anında değişir.

**Vay-be 5 — Yükümlülük takvimi** (`/takvim`)
- Ay görünümünü ve renkleri (yapıldı / bekliyor / gecikti) gösterin. "Eksik" listesini açın.
- Kilit rakam: **"Kasım 2026: 4 eksik"** (Bakım 3, Fatura 1: Asansör, Jeneratör, Hidrofor bakımı, Su faturası).

**Vay-be 6 — Genel kurul** (`/genel-kurul`)
- Hazırlık: "Demo verisini sıfırla" → "DOĞRULANMADI (avukat onayı bekliyor)" rozeti, 48 malik.
- Hazirun: "Demo: 32 katılımcı ekle" → **32/48 bölüm hazır, 8.067/12.000 arsa payı, nisap SAĞLANDI**.
- Oylama: "Demo: hızlı oylama" → Madde 1, 2, 3, 5 **KABUL**. **Madde 4 RET**: KABUL 25/48 bölüm, 5.485/12.000 arsa payı; kartta "Sayı çoğunluğu var (25/48), arsa payı çoğunluğu yok" uyarısı. Madde 6 dilek-temenni, karar alınmaz.
- Belgeler: karar defterinde 5 karar; çağrı, hazirun, tutanak, karar defteri 4 .docx olarak indirilir. Her belgenin başında "TASLAK — AVUKAT ONAYI BEKLİYOR" yazar.

**Kapanış**
- Özet: fatura, banka, bakiye, takvim, genel kurul — ay sonu bir saate iner; AI önerir, yönetici onaylar.
- Sakin portalı: `/sakin` → B Blok → **B-7**; **4.589,78 ₺** borç ve "Paranız nereye gitti?" bölümü. Mobil genişlikte (390px) de taşma yok.

---

## 3b. V2 ekranları (menüde; isteğe bağlı, süre varsa)

Her gösterimden önce sunucu kapalıyken `pnpm demo:sifirla`. Rakamlar sahte veriye göredir.

- **Panel** (`/panel`): yaşlandırma kartını açın (borcun gecikme yaşına göre dağılımı). Kilit rakam tanımlı değil; kartı gösterin, rakamı sayın.
- **Borçlandır** (`/borclandir`): Aralık aidatı için "Önizle" → arsa payıyla **48.123,45 ₺**; B-7 **4.589,78 → 5.255,49 ₺**. Sonra "Geri al" ile **4.589,78 ₺**'ye dönün.
- **Tahsilat** (`/tahsilat`, makbuz `/makbuz/[no]`): B-7'ye **1.000 ₺** tahsilat girin; makbuzda tutar "Bin Türk Lirası", B-7 **3.589,78 ₺**. Tahsilatı "İptal" edin; bakiye **4.589,78 ₺**'ye döner.
- **Cari** (`/cari`, `/cari/[id]`): bir dairenin cari hesabını açın, tahsilat hareketini gösterin. Kilit rakam tanımlı değil.
- **Kasa** (`/kasa`): tahsilat ve ödeme hareketlerini gösterin. Kilit rakam tanımlı değil.
- **Giderler** (`/giderler`): Kasım gider toplamı **52.471,00 ₺**. Bir giderde "Geri al" ile düzeltme anlatın.
- **Raporlar** (`/raporlar`, `/raporlar/[tur]`): "Bu dönem öne çıkanlar" kartında elektrik **11.260 → 15.201 ₺ (+%35)**. "Mizan dengeli" rozetini ve Excel indirmeyi gösterin.
- **Aktarım** (`/aktarim`): Yönetimcell/Excel sihirbazı: tür seç, yükle, sütun eşleştir (TCKN alınmaz), doğrula, uygula, geri al. Kilit rakam tanımlı değil.
- **İletişim** (`/iletisim`): borçlulara toplu SMS → **16 alıcı**, kredi **500 → 484**, durum "simüle edildi". Gerçek SMS gitmez.
- **Sayaç** (`/sayac`): sayaç okumaları ve yakıt/su dağıtımı. Kilit rakam tanımlı değil.
- **Hukuk** (`/hukuk`): ihtar adayları **B-3, B-7, B-11, B-14**. Her daire için ayrı .docx; başlıkta "TASLAK — AVUKAT ONAYI BEKLİYOR".
- **Kurulum / Başlarken** (`/kurulum`, `/baslarken`): kurulum sihirbazı ve başlangıç listesi. Sunum süresini saatle ölçün (2 dakika hedefi).
- **Giriş** (`/giris`): telefon + kod. Demo kullanıcılar: **0555 000 00 01** yönetici, **02** denetçi, **03** kurul üyesi, **07** sakin (B-7). Kod ekranda görünür; gerçek SMS gitmez.

---

## 4. Sorun giderme

| Belirti | Çözüm |
|---|---|
| "Port 3000 kullanımda" / adres açılmıyor | Başka bir `pnpm demo` veya `pnpm dev` açık olabilir. O Terminal pencerelerinde Ctrl + C yapın. Hâlâ sorun varsa Terminal'de `lsof -i :3000` yazın, çıkan **PID** numarasıyla `kill PID` çalıştırın. |
| "next dev bulundu" uyarısı | `pnpm dev` açık. Onun Terminal'inde Ctrl + C yapın, sonra `pnpm demo` çalıştırın. |
| Veriler karıştı, bir şey bozuldu | `pnpm demo:sifirla` (sunucu kapalıyken). Veri demo başlangıcına döner. |
| Sayfalar açılmıyor, beyaz ekran, garip hata | Derleme klasörü bozulmuş olabilir. Sunucuyu durdurun (Ctrl + C), sonra Terminal'de: `rm -rf ~/Sitezeka/apps/web/.next` ve ardından `pnpm demo`. (Sadece `.next` klasörü silinir; kodunuz etkilenmez.) |
| `pnpm: command not found` | `npm i -g pnpm` çalıştırın, Terminal'i yeniden açın. |
| Sürüm hatası / kurulum başarısız | `node -v` 20 veya üstü mü kontrol edin. Değilse Node.js'i LTS sürümüyle güncelleyin. |
| Her şey tamamen bozuldu | `cd ~/Sitezeka` → `pnpm demo:hazirla` (kurulum ve veriyi yeniden kontrol eder). |

---

## 5. Önemli uyarılar

- **Gerçek veri girmeyin.** Bu bir demodur. Gerçek kişi adı, TC kimlik no, telefon, IBAN veya gerçek apartman bilgisi girmeyin. Demodaki tüm isimler ve numaralar uydurmadır.
- **DEMO_MODE nedir?** Proje klasöründeki `.env` dosyasında `DEMO_MODE=true` ayarıdır (`pnpm demo:hazirla` bunu kendisi ekler). Yapay zekâ özellikleri bu modda **hazır cevaplarla** çalışır: internet bağlantısı, API anahtarı veya ücret gerekmez. Ödeme ve SMS gerçek değildir.
- **Hukuki metinler taslaktır.** Genel kurul ve hatırlatma metinlerinin başında "TASLAK — AVUKAT ONAYI BEKLİYOR" yazar. Bunlar avukat onayı olmadan kullanılmaz.
- **.env dosyasını paylaşmayın.** Bu dosya proje klasöründe durur; içinde anahtar bulunmamalıdır.
- Demo verisi `pnpm demo:sifirla` ile silinir ve yeniden yazılır. Önemli bir kayıt yaptıysanız sıfırlamadan önce not alın.
