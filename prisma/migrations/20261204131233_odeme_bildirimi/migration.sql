-- CreateTable
CREATE TABLE "OdemeBildirimi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "not" TEXT,
    "bildiren" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kararZamani" DATETIME,
    "kararVeren" TEXT,
    "redNedeni" TEXT,
    "odemeId" TEXT,
    "bankaHareketId" TEXT,
    "makbuzNo" TEXT,
    CONSTRAINT "OdemeBildirimi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OdemeBildirimi_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "OdemeBildirimi_odemeId_key" ON "OdemeBildirimi"("odemeId");

-- CreateIndex
CREATE UNIQUE INDEX "OdemeBildirimi_bankaHareketId_key" ON "OdemeBildirimi"("bankaHareketId");

-- CreateIndex
CREATE INDEX "OdemeBildirimi_siteId_durum_idx" ON "OdemeBildirimi"("siteId", "durum");

-- CreateIndex
CREATE INDEX "OdemeBildirimi_siteId_daireId_idx" ON "OdemeBildirimi"("siteId", "daireId");
