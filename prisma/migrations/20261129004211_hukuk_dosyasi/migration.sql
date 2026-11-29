-- CreateTable
CREATE TABLE "HukukDosyasi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "cariId" TEXT,
    "tur" TEXT NOT NULL DEFAULT 'IHTAR',
    "acilis" DATETIME NOT NULL,
    "borcAnlik" TEXT NOT NULL,
    "avukatAd" TEXT,
    "not" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "HukukDosyasi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "HukukDosyasi_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HukukBelgesi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "dosyaId" TEXT,
    "tur" TEXT NOT NULL,
    "no" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "icerikHash" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    CONSTRAINT "HukukBelgesi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "HukukBelgesi_dosyaId_fkey" FOREIGN KEY ("dosyaId") REFERENCES "HukukDosyasi" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "HukukDosyasi_siteId_idx" ON "HukukDosyasi"("siteId");

-- CreateIndex
CREATE INDEX "HukukDosyasi_daireId_idx" ON "HukukDosyasi"("daireId");

-- CreateIndex
CREATE INDEX "HukukBelgesi_siteId_idx" ON "HukukBelgesi"("siteId");

-- CreateIndex
CREATE INDEX "HukukBelgesi_dosyaId_idx" ON "HukukBelgesi"("dosyaId");
