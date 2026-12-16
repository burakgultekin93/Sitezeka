# TUR-1 — Yeni yönetici tanıtım turu

Amaç: yeni yönetici ilk girişte 60 sn içinde "ne nerede" öğrenir. Yeni paket yok; `apps/web/src/components/tur/`.

## Adımlar (9) — hedef: mevcut seçici, bulunamazsa/gizliyse ortada kart
1. Site adı/seçici `[data-testid=site-secici]` — birden fazla site, yeni site ekleme.
2. Gösterge Paneli `a[href="/panel"]` — günün işleri tek sayfada.
3. Daireler ve Sakinler `a[href="/daireler"]` — daire, malik, kiracı, borç geçmişi.
4. Borçlandır `a[href="/borclandir"]` — aylık aidat / ek borç, kaydetmeden önce özet.
5. Tahsilat `a[href="/tahsilat"]` — ödeme kaydı + sakinin "ödedim" bildirimleri (onayınızla).
6. Banka `a[href="/banka"]` — ekstre yükle, eşleşme önerileri, onayınız olmadan kayıt yok.
7. Giderler ve raporlar `a[href="/giderler"]` — fatura/gider girişi, Raporlar'dan Excel çıktı.
8. Arama ve AI `[data-testid=komut-ac]` — Ctrl+K arama; AI Asistan önerir, siz onaylarsınız.
9. Abonelik `a[href="/abonelik"]` — deneme süresi ve ödeme.
Menü başlığı kapalıysa (akordeon) ilgili `menu-grup-*` başlığı vurgulanır. Metinde "demo" geçmez.

## Ne zaman
- Otomatik: yalnız YÖNETİCİ rolü, panel sayfasında, gerçek (demo olmayan) oturumda, tarayıcıda daha önce görülmediyse; veya URL `?yeni=1` (yeni site kurulumu bağlantısı / test).
- Görüldü işareti: localStorage `sitezeka.tur.v1:<siteId>:<kullanıcı>`; Atla, Bitir, Esc hepsi işaretler. Şema değişikliği yok.
- Demo/e2e ortamında kendiliğinden açılmaz (DEMO_MODE açık); panelde "Tanıtım turunu başlat" düğmesi (`tur-baslat`) her zaman açar.

## Kabul kriterleri
- Kart: başlık, 1–2 cümle, "3/9", Geri/İleri/Atla (son adımda Bitir); spot ışığı hedefi çevreler.
- Klavye: Esc kapatır, ←/→ gezer, Tab kart içinde döner; odak kartta; role=dialog + aria-label/describedby; hareket azaltma saygı.
- 390px'te yatay taşma yok, kart ekran içinde, düğmeler >=44px.
- Atla sonrası yeniden yüklemede otomatik açılmaz; "Tanıtım turunu başlat" yeniden açar.
- Mevcut e2e'ler (demo) tur kartına takılmaz.

## Nasıl denenir
Panel > "Tanıtım turunu başlat"; ya da `/panel?yeni=1` (ilk kez). 390px'te menü kapalı olduğundan menü adımları ortada kart görünür.
