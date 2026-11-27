-- CreateTable
CREATE TABLE "TaslakMesaj" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daire" TEXT,
    "tur" TEXT NOT NULL,
    "ton" TEXT,
    "metin" TEXT NOT NULL,
    "kaynak" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "olusturan" TEXT,
    "olusturmaTarihi" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TaslakMesaj_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "TaslakMesaj_siteId_idx" ON "TaslakMesaj"("siteId");

-- CreateIndex
CREATE INDEX "TaslakMesaj_siteId_durum_idx" ON "TaslakMesaj"("siteId", "durum");
