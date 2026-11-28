# DEMO HAZIR — Müdür raporu (Burak için, sabah)

## Durum
Demo tamam. 6 "vay be" anı, sakin portalı ve yönetici paneli çalışıyor. Son test (Müdür kendisi koştu):
- Birim testleri: **198/198** (hesap 40, eşleştirme 44, genel kurul 35, fatura 28, asistan 28, takvim 23)
- Uçtan uca (Playwright): **30/30**. Demo provası da bunlardan biri: senaryonun 21 adımı ve kilit rakamları
- Tip kontrolü temiz · veritabanı ile hesap motoru farkı 0 kuruş · demo sıfırlandı, açılmaya hazır
- Gerçek kişisel veri yok (QA taraması), push yapılmadı, para harcanmadı, dışarı bir şey gitmedi

## Nasıl açılır (3 komut) — ayrıntı: docs/DEMO-NASIL.md
1. `pnpm demo:hazirla` (ilk sefer)
2. `pnpm demo` → tarayıcıda http://localhost:3000
3. Gösterimler arası: `pnpm demo:sifirla`
Senaryo (okunacak metin, itiraz-cevaplar): docs/pazar/demo-senaryosu.md
Yedek ekran görüntüleri: demo-ekran/prova/ (01…21 sırasıyla)

## Kilit rakamlar (ekranda görmeniz gerekenler)
Panel 16 gecikmiş, tahsilat %88,7 · Asistan "B blokta 3 aydan fazla borçlu" → 4 daire, 32.227,79 ₺, 4 taslak ·
B-7 4.589,78 ₺ · Banka 200 satır / 131 yüksek güven · Fatura elektrik 4.872,35 ₺ · Takvim 4 eksik ·
Genel kurul madde 4: sayı 25/48 var, arsa payı 5.485/12.000 yok → RET (demonun en güçlü anı) · 4 Word belgesi

## İncelemeniz gereken kararlar (toplu onayla aldım)
docs/ONAY.md (ONAY-01..09) ve docs/KARARLAR.md son ~15 satır. Önemlileri:
- Gecikme: gün bazlı (aylık %5 ÷ 30 × gün), mahsup önce en eski borç, önce tazminat
- Genel kurul: karar nisabı tüm bölümler üzerinden (sıkı), eşikler ayar; hepsi DOĞRULANMADI
- AI'ya isim gitmez (maskeli), AI önerisi toplu onaya girmez, hiçbir şey gönderilmez
- Faturadan doğan borç vadesi = son ödeme tarihi (geçmişse +15 gün)
- Demoda fiyat sözü verilmez

## Sizin işleriniz (docs/BURAK-YAPACAK.md)
- İŞ-08 Avukata soru listesi (genel kurul nisabı, vekâlet, hesap ayrıntıları) — en önemlisi
- İŞ-07 KMK metnini doğrula (m.20, m.22, genel kurul maddeleri; ajan mevzuat.gov.tr'yi okuyamadı)
- İŞ-03 HS-02, HS-13, HS-18 hesaplarını elle kontrol
- İŞ-05 Kalevar yöneticisiyle demo randevusu · İŞ-06 rakip derin araştırma · İŞ-04 Drive/rclone

## Bilinen sınırlar (demoda söylenmeyecek, pilot listesi)
Gerçek giriş/OTP yok · Excel (.xlsx) ve Yönetimcell içe aktarma yok (yalnız CSV) · gerçek Claude çağrısı yok (DEMO_MODE) ·
ödeme bildirimi onay ekranı "yakında" · SQLite (pilotta PostgreSQL) · yasal bakım periyotları DOĞRULANMADI.

## Öneri: sonraki adım
1) Siz demoyu bir kez baştan sona deneyin (20 dk) ve notlarınızı yazın. 2) İŞ-08 avukat. 3) Kalevar demosu.
Pilot planını (giriş, içe aktarma, PostgreSQL, gerçek AI) notlarınızdan sonra çıkarırım.
