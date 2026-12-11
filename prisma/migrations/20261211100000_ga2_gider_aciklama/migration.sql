-- GA-2: Gider.aciklama alanı. Eski kayıtlar DenetimIzi (ilk OLUSTUR) kaydından doldurulur:
-- önce sonraki.aciklama (en az 3 karakter), yoksa genel olmayan neden. Bulunamazsa boş kalır ("" = açıklamasız; onay engeli sürer).
-- Yeniden çalıştırılsa zararsız (sütun ekleme yalnız bir kez; UPDATE yalnız boş açıklamaları doldurur).
ALTER TABLE "Gider" ADD COLUMN "aciklama" TEXT NOT NULL DEFAULT '';

UPDATE "Gider" SET "aciklama" = COALESCE((
  SELECT CASE
    WHEN json_valid(d."sonraki") AND length(trim(COALESCE(CAST(json_extract(d."sonraki", '$.aciklama') AS TEXT), ''))) >= 3
      THEN trim(CAST(json_extract(d."sonraki", '$.aciklama') AS TEXT))
    WHEN d."neden" IS NOT NULL AND length(trim(d."neden")) >= 3
         AND d."neden" NOT IN ('Gider kaydı (tahakkuk fişi)', 'Fatura elle girildi, yönetici kontrol edip onayladı', 'Fatura fotoğraftan okundu, yönetici kontrol edip onayladı')
      THEN trim(d."neden")
    ELSE ''
  END
  FROM "DenetimIzi" d
  WHERE d."siteId" = "Gider"."siteId" AND d."tablo" = 'Gider' AND d."kayitId" = "Gider"."id" AND d."islem" = 'OLUSTUR'
  ORDER BY d."zaman" ASC, d."id" ASC LIMIT 1
), '') WHERE "aciklama" = '';
