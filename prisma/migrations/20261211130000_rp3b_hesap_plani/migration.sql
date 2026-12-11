-- RP-3b (ONAY-65/66): mevcut sitelerin hesap planına 380 (ertelenmiş gecikme tazminatı) ve 602 alt hesapları (6021 kira, 6022 reklam, 6023 faiz) eklenir.
-- Yalnız ekleme; mevcut hesaplara, fişlere ve satırlara DOKUNULMAZ (mevcut 602 kayıtları "diğer" sayılır). Tekrar çalıştırmaya dayanıklı (NOT EXISTS).
-- Şema değişikliği yok (FisTuru değişmedi). Gecikme tazminatı geçişi (642 -> 380 ertelemesi) veri katmanında, ilk yazmada bir kez çalışır (borclandirma.ts tazminatGecisiGerekirseUygula).
INSERT INTO "Hesap" ("id", "siteId", "kod", "ad", "tur", "aktif")
SELECT 'rp3b' || lower(hex(randomblob(10))), s."id", v."kod", v."ad", v."tur", 1
FROM "Site" s
CROSS JOIN (
  SELECT '380' AS "kod", 'Ertelenmiş gecikme tazminatı (tahsil edilince gelir olur; ONAY-65)' AS "ad", 'PASIF' AS "tur"
  UNION ALL SELECT '6021', 'Kira gelirleri (602 alt hesabı)', 'GELIR'
  UNION ALL SELECT '6022', 'Reklam gelirleri (602 alt hesabı)', 'GELIR'
  UNION ALL SELECT '6023', 'Faiz gelirleri (602 alt hesabı)', 'GELIR'
) v
WHERE EXISTS (SELECT 1 FROM "Hesap" h0 WHERE h0."siteId" = s."id")
  AND NOT EXISTS (SELECT 1 FROM "Hesap" h WHERE h."siteId" = s."id" AND h."kod" = v."kod");
