-- GD-1: gider grubu iki seviyeli ağaç (yalnız ek sütun/indeks; mevcut satırlar bozulmaz). Veri: 20261208170100_gd1_veri.
ALTER TABLE "GiderGrubu" ADD COLUMN "kod" TEXT;
ALTER TABLE "GiderGrubu" ADD COLUMN "ustGrupId" TEXT REFERENCES "GiderGrubu" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GiderGrubu" ADD COLUMN "sira" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "GiderGrubu" ADD COLUMN "aktif" BOOLEAN NOT NULL DEFAULT true;
CREATE UNIQUE INDEX "GiderGrubu_siteId_kod_key" ON "GiderGrubu"("siteId", "kod");
CREATE INDEX "GiderGrubu_ustGrupId_idx" ON "GiderGrubu"("ustGrupId");
