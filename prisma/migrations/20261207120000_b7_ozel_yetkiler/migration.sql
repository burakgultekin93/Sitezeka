-- AlterTable
ALTER TABLE "Abonelik" ADD COLUMN "faturaDaireSayisi" INTEGER;

-- AlterTable
ALTER TABLE "PlatformIzi" ADD COLUMN "onceki" TEXT;
ALTER TABLE "PlatformIzi" ADD COLUMN "sonraki" TEXT;

-- CreateTable
CREATE TABLE "SiteIndirim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "aktifSiteId" TEXT,
    "tur" TEXT NOT NULL,
    "yuzdeBp" INTEGER,
    "sabitKurus" INTEGER,
    "bitis" DATETIME,
    "aciklama" TEXT NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "olusturanId" TEXT NOT NULL,
    "pasifTarihi" DATETIME,
    "pasifNedeni" TEXT,
    CONSTRAINT "SiteIndirim_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteIndirim_aktifSiteId_key" ON "SiteIndirim"("aktifSiteId");

-- CreateIndex
CREATE INDEX "SiteIndirim_siteId_olusturma_idx" ON "SiteIndirim"("siteId", "olusturma");

