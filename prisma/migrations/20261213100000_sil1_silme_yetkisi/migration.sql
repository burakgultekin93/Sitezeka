-- SIL-1 (ONAY-77): silme yetkisi. Site.devirTarihi (null = kurulum aşaması), Kisi/DaireKisi/Duyuru.silinmeZamani (izli silme).
-- HareketDurumu.YOK_SAYILDI SQLite'ta metin olduğundan DDL gerektirmez.
ALTER TABLE "Site" ADD COLUMN "devirTarihi" DATETIME;
ALTER TABLE "Kisi" ADD COLUMN "silinmeZamani" DATETIME;
ALTER TABLE "DaireKisi" ADD COLUMN "silinmeZamani" DATETIME;
ALTER TABLE "Duyuru" ADD COLUMN "silinmeZamani" DATETIME;
-- Mevcut siteler: pilot/deneme kurulum aşamasında sayılır (null); diğerleri migration anında devredilmiş.
UPDATE "Site" SET "devirTarihi" = CAST(strftime('%s','now') AS INTEGER) * 1000 WHERE "pilot" = 0 AND "deneme" = 0;
