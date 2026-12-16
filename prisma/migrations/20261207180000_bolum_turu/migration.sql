-- BT-1: bağımsız bölüm türü + site birim adı. Yalnız ekleme: mevcut satırlar varsayılanı alır (Daire.tur=KONUT, Site.birimAdi='Daire'); veri değişmez/silinmez.
-- SQLite enum = TEXT; geçerli değerleri uygulama (Prisma) denetler.
ALTER TABLE "Daire" ADD COLUMN "tur" TEXT NOT NULL DEFAULT 'KONUT';
ALTER TABLE "Site" ADD COLUMN "birimAdi" TEXT NOT NULL DEFAULT 'Daire';
