-- P6-B: işletme avansı tazminat ayarı, genel kurul periyodu ve toplantı nisabı modu. Enum değerleri (ISLETME_AVANSI, M2_BIRIM, IKI_YILLIK) SQLite'ta DB kısıtı taşımaz.
ALTER TABLE "SiteAyar" ADD COLUMN "avansTazminat" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "SiteAyar" ADD COLUMN "genelKurulPeriyot" TEXT NOT NULL DEFAULT 'YILLIK';
ALTER TABLE "SiteAyar" ADD COLUMN "nisapModu" TEXT NOT NULL DEFAULT 'KANUNI';
ALTER TABLE "SiteAyar" ADD COLUMN "nisapSabitSayi" INTEGER;
ALTER TABLE "SiteAyar" ADD COLUMN "nisapOzelYuzde" INTEGER;

-- Hesap planına 341 (işletme avansı): mevcut sitelerde de hesap satırı oluşsun (kayıt eklenir, hiçbiri silinmez/değişmez).
INSERT INTO "Hesap" ("id", "siteId", "kod", "ad", "tur", "aktif")
SELECT lower(hex(randomblob(12))), s."id", '341', 'İşletme avansı (üyelerden tahsil edilen, aidattan ayrı)', 'PASIF', 1
FROM "Site" s WHERE NOT EXISTS (SELECT 1 FROM "Hesap" h WHERE h."siteId" = s."id" AND h."kod" = '341');
