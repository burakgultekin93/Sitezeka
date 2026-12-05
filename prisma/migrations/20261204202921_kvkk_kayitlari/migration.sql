-- CreateTable
CREATE TABLE "AydinlatmaOkundu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "metinKodu" TEXT NOT NULL,
    "surum" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AydinlatmaOkundu_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RizaKaydi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "rizaKodu" TEXT NOT NULL,
    "islem" TEXT NOT NULL,
    "surum" TEXT NOT NULL,
    "kanal" TEXT NOT NULL DEFAULT 'PORTAL',
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RizaKaydi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "KvkkBasvuru" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "basvuran" TEXT NOT NULL,
    "daireKod" TEXT,
    "iletisim" TEXT,
    "talepTuru" TEXT NOT NULL,
    "aciklama" TEXT NOT NULL,
    "alinmaTarihi" DATETIME NOT NULL,
    "sonTarih" DATETIME NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'ACIK',
    "yanitSablonu" TEXT,
    "yanitMetni" TEXT,
    "yanitTarihi" DATETIME,
    CONSTRAINT "KvkkBasvuru_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AydinlatmaOkundu_siteId_idx" ON "AydinlatmaOkundu"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "AydinlatmaOkundu_siteId_daireId_metinKodu_surum_key" ON "AydinlatmaOkundu"("siteId", "daireId", "metinKodu", "surum");

-- CreateIndex
CREATE INDEX "RizaKaydi_siteId_daireId_rizaKodu_idx" ON "RizaKaydi"("siteId", "daireId", "rizaKodu");

-- CreateIndex
CREATE INDEX "KvkkBasvuru_siteId_durum_idx" ON "KvkkBasvuru"("siteId", "durum");
