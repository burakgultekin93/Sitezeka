-- CreateTable
CREATE TABLE "SakinDavet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "telefon" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "jetonHash" TEXT,
    "sonGecerlilik" DATETIME,
    "onayTarihi" DATETIME,
    "onaylayan" TEXT,
    "gonderimTarihi" DATETIME,
    "gonderimId" TEXT,
    "metin" TEXT,
    "girisTarihi" DATETIME,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SakinDavet_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SakinDavet_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SiteBelgesi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "baslik" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "dosyaYolu" TEXT NOT NULL,
    "sakineAcik" BOOLEAN NOT NULL DEFAULT false,
    "acilmaTarihi" DATETIME,
    "acan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SiteBelgesi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Duyuru" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "baslik" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "yayinTarihi" DATETIME NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Duyuru_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SakinDavet_jetonHash_key" ON "SakinDavet"("jetonHash");

-- CreateIndex
CREATE INDEX "SakinDavet_siteId_durum_idx" ON "SakinDavet"("siteId", "durum");

-- CreateIndex
CREATE INDEX "SakinDavet_siteId_daireId_idx" ON "SakinDavet"("siteId", "daireId");

-- CreateIndex
CREATE INDEX "SiteBelgesi_siteId_sakineAcik_idx" ON "SiteBelgesi"("siteId", "sakineAcik");

-- CreateIndex
CREATE INDEX "Duyuru_siteId_yayinTarihi_idx" ON "Duyuru"("siteId", "yayinTarihi");
