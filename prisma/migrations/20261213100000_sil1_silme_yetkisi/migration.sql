-- SIL-1 (ONAY-77): silme yetkisi. Site.devirTarihi (null = kurulum aşaması), Kisi/DaireKisi/Duyuru.silinmeZamani (izli silme). Mevcut siteler devirTarihi NULL kalır; devri yönetici panelden "Yöneticiye devret" ile işaretler.
-- HareketDurumu.YOK_SAYILDI SQLite'ta metin olduğundan DDL gerektirmez.
ALTER TABLE "Site" ADD COLUMN "devirTarihi" DATETIME;
ALTER TABLE "Kisi" ADD COLUMN "silinmeZamani" DATETIME;
ALTER TABLE "DaireKisi" ADD COLUMN "silinmeZamani" DATETIME;
ALTER TABLE "Duyuru" ADD COLUMN "silinmeZamani" DATETIME;
