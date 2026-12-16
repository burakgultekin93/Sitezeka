-- CreateTable
CREATE TABLE "KullaniciIzin" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "izin" TEXT NOT NULL,
    "islem" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "veren" TEXT NOT NULL,
    CONSTRAINT "KullaniciIzin_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DuzeltmeTalebi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kayitTuru" TEXT NOT NULL,
    "kayitId" TEXT NOT NULL,
    "degisiklik" TEXT NOT NULL,
    "gerekce" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "talepEden" TEXT NOT NULL,
    "talepEdenAd" TEXT NOT NULL,
    "talepTarihi" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kararVeren" TEXT,
    "kararVerenAd" TEXT,
    "kararGerekcesi" TEXT,
    "kararTarihi" DATETIME,
    "uygulananFisIdleri" TEXT,
    "kayitSurum" TEXT
);

-- CreateIndex
CREATE INDEX "KullaniciIzin_siteId_kullaniciId_idx" ON "KullaniciIzin"("siteId", "kullaniciId");

-- CreateIndex
CREATE INDEX "DuzeltmeTalebi_siteId_durum_idx" ON "DuzeltmeTalebi"("siteId", "durum");

-- CreateIndex
CREATE INDEX "DuzeltmeTalebi_siteId_kayitTuru_kayitId_idx" ON "DuzeltmeTalebi"("siteId", "kayitTuru", "kayitId");


-- AlterTable
ALTER TABLE "Kullanici" ADD COLUMN "eposta" TEXT;
