-- CreateTable
CREATE TABLE "YonetimPlani" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "belgeId" TEXT,
    "surum" INTEGER NOT NULL,
    "alanlarJson" TEXT NOT NULL,
    "kaynak" TEXT NOT NULL DEFAULT 'MANUEL',
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "YonetimPlani_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "YonetimPlani_belgeId_fkey" FOREIGN KEY ("belgeId") REFERENCES "SiteBelgesi" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
-- CreateTable
CREATE TABLE "YonetimPlaniOneri" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "kuralKodu" TEXT NOT NULL,
    "risk" TEXT NOT NULL,
    "alanKodu" TEXT,
    "ayarAlani" TEXT,
    "oneriDegeri" TEXT,
    "desteklenir" BOOLEAN NOT NULL DEFAULT false,
    "uyariJson" TEXT NOT NULL,
    "karar" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "kararVeren" TEXT,
    "kararTarihi" DATETIME,
    "gerekce" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "YonetimPlaniOneri_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "YonetimPlaniOneri_planId_fkey" FOREIGN KEY ("planId") REFERENCES "YonetimPlani" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
-- CreateIndex
CREATE INDEX "YonetimPlani_siteId_idx" ON "YonetimPlani"("siteId");
-- CreateIndex
CREATE UNIQUE INDEX "YonetimPlani_siteId_surum_key" ON "YonetimPlani"("siteId", "surum");
-- CreateIndex
CREATE INDEX "YonetimPlaniOneri_siteId_karar_idx" ON "YonetimPlaniOneri"("siteId", "karar");
-- CreateIndex
CREATE UNIQUE INDEX "YonetimPlaniOneri_planId_kuralKodu_key" ON "YonetimPlaniOneri"("planId", "kuralKodu");
