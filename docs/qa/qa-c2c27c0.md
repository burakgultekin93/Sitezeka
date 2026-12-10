# QA c2c27c0 (2026-12-11)
Birim 687/687 · e2e 169/169 (55 dosya) · build + lint exit 0 · boş DB'de 29 migration sırayla geçti.
Duman 12/13: b6 ~%6 kırılganlık (hex son karakter 'a' ise bozma etkisiz) — ürün hatası değil, backend düzeltecek.
QA "ceza mahsup birim testi yok" dedi; Müdür kontrolü: packages/hesap/tests/ki1-ihlal.test.ts içinde ONAY-63/CEZAI_SART testleri var (yanlış alarm).
apps/web/prisma/log/ .gitignore'a eklendi. PII taraması temiz.
