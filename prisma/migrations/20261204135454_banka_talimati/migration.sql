-- CreateTable
CREATE TABLE "BankaTalimati" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "no" INTEGER NOT NULL,
    "tur" TEXT NOT NULL,
    "kasaHesapId" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "aciklama" TEXT,
    "olusturan" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "odemeTarihi" DATETIME,
    "iptalNeden" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BankaTalimati_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BankaTalimatSatiri" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "talimatId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "giderId" TEXT NOT NULL,
    "tedarikciId" TEXT NOT NULL,
    "cariId" TEXT NOT NULL,
    "aliciAd" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "aciklama" TEXT,
    "belgeNo" TEXT,
    "ibanMaske" TEXT,
    "giderOdemeId" TEXT,
    "fisNo" INTEGER,
    CONSTRAINT "BankaTalimatSatiri_talimatId_fkey" FOREIGN KEY ("talimatId") REFERENCES "BankaTalimati" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "BankaTalimati_siteId_idx" ON "BankaTalimati"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "BankaTalimati_siteId_no_key" ON "BankaTalimati"("siteId", "no");

-- CreateIndex
CREATE INDEX "BankaTalimatSatiri_siteId_idx" ON "BankaTalimatSatiri"("siteId");

-- CreateIndex
CREATE INDEX "BankaTalimatSatiri_talimatId_idx" ON "BankaTalimatSatiri"("talimatId");

-- CreateIndex
CREATE INDEX "BankaTalimatSatiri_giderId_idx" ON "BankaTalimatSatiri"("giderId");
