-- AlterTable
ALTER TABLE "DenetimIzi" ADD COLUMN "kullaniciId" TEXT;

-- CreateTable
CREATE TABLE "Kullanici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telefon" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "KullaniciRol" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kullaniciId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "daireId" TEXT,
    CONSTRAINT "KullaniciRol_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "KullaniciRol_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "KullaniciRol_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GirisKodu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telefon" TEXT NOT NULL,
    "kodHash" TEXT NOT NULL,
    "sonGecerlilik" DATETIME NOT NULL,
    "deneme" INTEGER NOT NULL DEFAULT 0,
    "kullanildi" BOOLEAN NOT NULL DEFAULT false,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Kullanici_telefon_key" ON "Kullanici"("telefon");

-- CreateIndex
CREATE INDEX "KullaniciRol_siteId_idx" ON "KullaniciRol"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "KullaniciRol_kullaniciId_siteId_rol_key" ON "KullaniciRol"("kullaniciId", "siteId", "rol");

-- CreateIndex
CREATE INDEX "GirisKodu_telefon_idx" ON "GirisKodu"("telefon");

-- CreateIndex
CREATE INDEX "DenetimIzi_kullaniciId_idx" ON "DenetimIzi"("kullaniciId");
