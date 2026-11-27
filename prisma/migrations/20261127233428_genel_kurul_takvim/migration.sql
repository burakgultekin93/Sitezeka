-- CreateTable
CREATE TABLE "Toplanti" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "tur" TEXT NOT NULL DEFAULT 'OLAGAN',
    "birinciTarih" DATETIME NOT NULL,
    "ikinciTarih" DATETIME,
    "saat" TEXT NOT NULL DEFAULT '19:00',
    "yer" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "gerekce" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Toplanti_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GundemMaddesi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "baslik" TEXT NOT NULL,
    "nisapTuru" TEXT NOT NULL DEFAULT 'BASIT',
    CONSTRAINT "GundemMaddesi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GundemMaddesi_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Katilim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "katilanKisiId" TEXT,
    "katilanAd" TEXT,
    "vekilMi" BOOLEAN NOT NULL DEFAULT false,
    "vekaletVerenKisiId" TEXT,
    "vekaletBelgeNo" TEXT,
    CONSTRAINT "Katilim_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Katilim_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Katilim_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Oy" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "gundemId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "deger" TEXT NOT NULL,
    CONSTRAINT "Oy_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Oy_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Oy_gundemId_fkey" FOREIGN KEY ("gundemId") REFERENCES "GundemMaddesi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Oy_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Karar" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "toplantiId" TEXT NOT NULL,
    "gundemId" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "sonuc" TEXT NOT NULL,
    "kabulOy" INTEGER NOT NULL,
    "retOy" INTEGER NOT NULL,
    "cekimserOy" INTEGER NOT NULL,
    "kabulPay" INTEGER NOT NULL,
    "retPay" INTEGER NOT NULL,
    "cekimserPay" INTEGER NOT NULL,
    CONSTRAINT "Karar_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Karar_toplantiId_fkey" FOREIGN KEY ("toplantiId") REFERENCES "Toplanti" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Karar_gundemId_fkey" FOREIGN KEY ("gundemId") REFERENCES "GundemMaddesi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Yukumluluk" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "periyot" TEXT NOT NULL,
    "baslangic" DATETIME NOT NULL,
    "bitis" DATETIME,
    "vadeGunu" INTEGER NOT NULL DEFAULT 15,
    "aylar" TEXT,
    "sorumlu" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Yukumluluk_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Yukumluluk" ("ad", "aktif", "baslangic", "id", "periyot", "siteId", "sorumlu", "tur") SELECT "ad", "aktif", "baslangic", "id", "periyot", "siteId", "sorumlu", "tur" FROM "Yukumluluk";
DROP TABLE "Yukumluluk";
ALTER TABLE "new_Yukumluluk" RENAME TO "Yukumluluk";
CREATE INDEX "Yukumluluk_siteId_idx" ON "Yukumluluk"("siteId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Toplanti_siteId_idx" ON "Toplanti"("siteId");

-- CreateIndex
CREATE INDEX "GundemMaddesi_siteId_idx" ON "GundemMaddesi"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "GundemMaddesi_toplantiId_sira_key" ON "GundemMaddesi"("toplantiId", "sira");

-- CreateIndex
CREATE INDEX "Katilim_siteId_idx" ON "Katilim"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Katilim_toplantiId_daireId_key" ON "Katilim"("toplantiId", "daireId");

-- CreateIndex
CREATE INDEX "Oy_siteId_idx" ON "Oy"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Oy_gundemId_daireId_key" ON "Oy"("gundemId", "daireId");

-- CreateIndex
CREATE UNIQUE INDEX "Karar_gundemId_key" ON "Karar"("gundemId");

-- CreateIndex
CREATE INDEX "Karar_siteId_idx" ON "Karar"("siteId");
