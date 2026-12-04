-- CreateTable
CREATE TABLE "Avukat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "baroSicil" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Avukat_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IcraDosyasi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "avukatId" TEXT,
    "dosyaNo" TEXT NOT NULL,
    "acilis" DATETIME NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'ACIK',
    "takipKurus" INTEGER NOT NULL,
    "not" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "IcraDosyasi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IcraDosyasi_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IcraDosyasi_avukatId_fkey" FOREIGN KEY ("avukatId") REFERENCES "Avukat" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Avukat_siteId_idx" ON "Avukat"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Avukat_siteId_ad_key" ON "Avukat"("siteId", "ad");

-- CreateIndex
CREATE INDEX "IcraDosyasi_siteId_idx" ON "IcraDosyasi"("siteId");

-- CreateIndex
CREATE INDEX "IcraDosyasi_daireId_idx" ON "IcraDosyasi"("daireId");

-- CreateIndex
CREATE INDEX "IcraDosyasi_avukatId_idx" ON "IcraDosyasi"("avukatId");

-- CreateIndex
CREATE UNIQUE INDEX "IcraDosyasi_siteId_dosyaNo_key" ON "IcraDosyasi"("siteId", "dosyaNo");
