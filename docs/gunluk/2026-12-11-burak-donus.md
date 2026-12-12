# Burak dönünce — notlar (2026-12-11 akşam)

## Push durumu
- GitHub'da: 353afcf (DA-1, DA-2, gider açıklama, hareket verisi, makbuz şeridi, kurulum v2 backend, rapor rakamları, arama, m² plan).
- Bu oturumda yerelde biriken işler aşağıda; QA'dan geçenler commit'li, push Burak dönünce.

## Biten / sürenler
- Commit 466b4cc (yerelde, push yok): UI-1 dalga 1, KK-1 kişi kartı, KR-2 kurulum v2 ekranları, RP-3c raporlar, borç yazısı yazdırma, MN-1 duman.
- Toplu QA: docs/qa/TOPLU-QA-2026-12-12.md — birim 707/707; e2e dev modu 206 geçti; yeni spec'ler yeşil.
- Build kırığı çözüldü: bayat pnpm hoist symlink'leri; `pnpm install --frozen-lockfile --force` ile düzeldi (lock değişmedi).
- ✅ DA-2 (dc72878), AR-1 ve RP-3b (353afcf), KR-2 (466b4cc) bitti.
- Sürüyor: üretim modu tam e2e (QA); push Burak onayıyla.

## Burak'a sorular
- Repo kökündeki .tmp-bundle/ (19 MB, untracked) silinsin mi?
- ONAY-29 (son tarih 12-12) ve ONAY-38 (son tarih 12-14) bekliyor.
- İŞ-17 e-posta yönlendirme acil.
