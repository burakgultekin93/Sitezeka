-- GK-5: genel kurul 5 kritik kural
ALTER TABLE "SiteAyar" ADD COLUMN "planElektronikCagri" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "SiteAyar" ADD COLUMN "katMulkiyetiDurumu" TEXT NOT NULL DEFAULT 'KAT_MULKIYETI';
ALTER TABLE "GundemMaddesi" ADD COLUMN "ibra" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "GundemMaddesi" ADD COLUMN "ibraEdilenDaireIds" TEXT NOT NULL DEFAULT '[]';

CREATE TABLE "CagriTebligi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "kisiId" TEXT NOT NULL,
    "yontem" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "ekler" TEXT NOT NULL DEFAULT '[]',
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CagriTebligi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CagriTebligi_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CagriTebligi_toplantiId_kisiId_key" ON "CagriTebligi"("toplantiId", "kisiId");
CREATE INDEX "CagriTebligi_siteId_idx" ON "CagriTebligi"("siteId");

CREATE TABLE "DilekTemenni" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DilekTemenni_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DilekTemenni_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "DilekTemenni_siteId_idx" ON "DilekTemenni"("siteId");
