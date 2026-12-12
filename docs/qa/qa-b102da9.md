# QA b102da9 → bbcd96b (2026-12-10)
Birim 648/648 · e2e 162 geçti, 1 kaldı (mobil-p6 raporlar 390px taşma), 2 çalışmadı · dumanlar (br1, br3, p6b, b6, rp1, sk1, tz, f3, v2s2) TAMAM.
BR-3: ayar kapalıyken otomatik taslak hiçbir şey yazmıyor (doğrulandı).

| # | Önem | Bulgu | Sahibi |
|---|---|---|---|
| 1 | KRİTİK | pnpm build kırık: packages/genel-kurul/src/belge.ts (node:fs/path/url) index üzerinden "use client" ayar-karti.tsx'e giriyor (GK-5, 4f685be) | frontend/backend |
| 2 | YÜKSEK | lint TS2308: itirazSonTarihi hesap/ihlal.ts ve hukuk.ts'den çift export (KI-1, devam eden iş) | backend |
| 3 | ORTA | /raporlar/* 390px'te 261px yatay taşma: KaydirmaliTablo grid öğesinde min-w-0/overflow yok (UX-1) | frontend |
| 4 | DÜŞÜK | Borçlandır önizleme 390px: kaydırma ipucu görünmüyor, son satır yarım | frontend |
| 5 | DÜŞÜK | Cari 390px: ad sütunu 3-4 satıra kırılıyor | frontend |
| 6 | DÜŞÜK | e2e izlenen dosyaları değiştiriyor (geri alındı) | süreç |
Gizlilik log taraması: 0 eşleşme.
