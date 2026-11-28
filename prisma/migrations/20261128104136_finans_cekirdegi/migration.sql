-- AlterTable
ALTER TABLE "BankaHareket" ADD COLUMN "kasaHesapId" TEXT;

-- AlterTable
ALTER TABLE "Gider" ADD COLUMN "belgeNo" TEXT;
ALTER TABLE "Gider" ADD COLUMN "belgeTarihi" DATETIME;
ALTER TABLE "Gider" ADD COLUMN "fisId" TEXT;
ALTER TABLE "Gider" ADD COLUMN "giderGrubuId" TEXT;
ALTER TABLE "Gider" ADD COLUMN "tedarikciId" TEXT;

-- AlterTable
ALTER TABLE "Tahakkuk" ADD COLUMN "cariId" TEXT;
ALTER TABLE "Tahakkuk" ADD COLUMN "fisId" TEXT;
ALTER TABLE "Tahakkuk" ADD COLUMN "islemId" TEXT;

-- CreateTable
CREATE TABLE "Hesap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Hesap_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "YevmiyeFis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "no" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "tur" TEXT NOT NULL,
    "aciklama" TEXT NOT NULL,
    "kaynakTur" TEXT,
    "kaynakId" TEXT,
    "belgeNo" TEXT,
    "karsiTaraf" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "tersiOlanFisId" TEXT,
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "YevmiyeFis_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "YevmiyeSatir" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "fisId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "hesapKod" TEXT NOT NULL,
    "cariId" TEXT,
    "kasaHesapId" TEXT,
    "kalemKodu" TEXT,
    "borcKurus" INTEGER NOT NULL DEFAULT 0,
    "alacakKurus" INTEGER NOT NULL DEFAULT 0,
    "aciklama" TEXT,
    CONSTRAINT "YevmiyeSatir_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "YevmiyeSatir_fisId_fkey" FOREIGN KEY ("fisId") REFERENCES "YevmiyeFis" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CariHesap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "daireId" TEXT,
    "kisiId" TEXT,
    "tedarikciId" TEXT,
    "ad" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "acilis" DATETIME,
    "kapanis" DATETIME,
    CONSTRAINT "CariHesap_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "KasaHesap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "hesapKod" TEXT NOT NULL,
    "ibanSahte" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "sira" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "KasaHesap_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Makbuz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "no" INTEGER NOT NULL,
    "yil" INTEGER NOT NULL,
    "odemeId" TEXT NOT NULL,
    "cariId" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "yontem" TEXT NOT NULL,
    "kasaHesapId" TEXT NOT NULL,
    "odeyenSifat" TEXT,
    "adinaOdenen" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    CONSTRAINT "Makbuz_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AidatGrubu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    CONSTRAINT "AidatGrubu_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BorclandirmaIslem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "kalem" TEXT NOT NULL,
    "yontem" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "toplamKurus" INTEGER,
    "birimKurus" INTEGER,
    "vade" DATETIME NOT NULL,
    "sorumluKural" TEXT NOT NULL,
    "kapsam" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "uygulamaTarihi" DATETIME NOT NULL,
    "kararNo" TEXT,
    "fisId" TEXT,
    "tersFisId" TEXT,
    "planId" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BorclandirmaIslem_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BorclandirmaPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "kalem" TEXT NOT NULL,
    "yontem" TEXT NOT NULL,
    "parametre" TEXT NOT NULL,
    "gun" INTEGER NOT NULL,
    "vadeGunu" INTEGER NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "sonCalisanDonem" TEXT,
    CONSTRAINT "BorclandirmaPlan_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GiderGrubu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "hesapKod" TEXT NOT NULL,
    "kalemKodu" TEXT,
    CONSTRAINT "GiderGrubu_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Tedarikci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "vergiNoSahte" TEXT,
    "ibanSahte" TEXT,
    "giderGrubuId" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Tedarikci_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GiderOdeme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "giderId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "kasaHesapId" TEXT NOT NULL,
    "yontem" TEXT NOT NULL,
    "bankaHareketId" TEXT,
    "fisId" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "duzeltilenId" TEXT,
    CONSTRAINT "GiderOdeme_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HariciGelir" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "grup" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "kasaHesapId" TEXT NOT NULL,
    "aciklama" TEXT,
    "fisId" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    CONSTRAINT "HariciGelir_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Daire" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "blokId" TEXT NOT NULL,
    "no" TEXT NOT NULL,
    "m2" INTEGER NOT NULL,
    "kisiSayisi" INTEGER NOT NULL DEFAULT 1,
    "arsaPayi" INTEGER NOT NULL,
    "arsaPayiPayda" INTEGER NOT NULL,
    "aidatGrubuId" TEXT,
    CONSTRAINT "Daire_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Daire_blokId_fkey" FOREIGN KEY ("blokId") REFERENCES "Blok" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Daire_aidatGrubuId_fkey" FOREIGN KEY ("aidatGrubuId") REFERENCES "AidatGrubu" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Daire" ("arsaPayi", "arsaPayiPayda", "blokId", "id", "kisiSayisi", "m2", "no", "siteId") SELECT "arsaPayi", "arsaPayiPayda", "blokId", "id", "kisiSayisi", "m2", "no", "siteId" FROM "Daire";
DROP TABLE "Daire";
ALTER TABLE "new_Daire" RENAME TO "Daire";
CREATE INDEX "Daire_siteId_idx" ON "Daire"("siteId");
CREATE INDEX "Daire_blokId_idx" ON "Daire"("blokId");
CREATE UNIQUE INDEX "Daire_siteId_blokId_no_key" ON "Daire"("siteId", "blokId", "no");
CREATE TABLE "new_Odeme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "kaynak" TEXT NOT NULL DEFAULT 'MANUEL',
    "cariId" TEXT,
    "kasaHesapId" TEXT,
    "yontem" TEXT NOT NULL DEFAULT 'NAKIT',
    "fisId" TEXT,
    "odeyenSifat" TEXT,
    "adinaOdenen" TEXT,
    "bankaHareketId" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "duzeltilenId" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Odeme_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Odeme_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Odeme_bankaHareketId_fkey" FOREIGN KEY ("bankaHareketId") REFERENCES "BankaHareket" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Odeme_duzeltilenId_fkey" FOREIGN KEY ("duzeltilenId") REFERENCES "Odeme" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Odeme" ("bankaHareketId", "daireId", "durum", "duzeltilenId", "id", "kaynak", "olusturma", "siteId", "tarih", "tutarKurus") SELECT "bankaHareketId", "daireId", "durum", "duzeltilenId", "id", "kaynak", "olusturma", "siteId", "tarih", "tutarKurus" FROM "Odeme";
DROP TABLE "Odeme";
ALTER TABLE "new_Odeme" RENAME TO "Odeme";
CREATE UNIQUE INDEX "Odeme_bankaHareketId_key" ON "Odeme"("bankaHareketId");
CREATE UNIQUE INDEX "Odeme_duzeltilenId_key" ON "Odeme"("duzeltilenId");
CREATE INDEX "Odeme_siteId_idx" ON "Odeme"("siteId");
CREATE INDEX "Odeme_siteId_daireId_tarih_idx" ON "Odeme"("siteId", "daireId", "tarih");
CREATE TABLE "new_SiteAyar" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "gecikmeYontemi" TEXT NOT NULL DEFAULT 'GUN_BAZLI',
    "gecikmeOraniAylik" TEXT NOT NULL DEFAULT '0.05',
    "gecikmeBolen" INTEGER NOT NULL DEFAULT 30,
    "mahsupSirasi" TEXT NOT NULL DEFAULT 'ESKI_BORC_ONCE',
    "tazminatSirasi" TEXT NOT NULL DEFAULT 'TAZMINAT_ONCE',
    "kalemSirasi" TEXT NOT NULL DEFAULT 'AIDAT,YAKIT,DEMIRBAS,ELEKTRIK,SU,DOGALGAZ,DIGER',
    "sonFisNo" INTEGER NOT NULL DEFAULT 0,
    "sonMakbuzNo" INTEGER NOT NULL DEFAULT 0,
    "kilitTarihi" DATETIME,
    "sorumluKurallari" TEXT NOT NULL DEFAULT '{"AIDAT":"MALIK","YAKIT":"MALIK","DEMIRBAS":"MALIK","EK_BUTCE":"MALIK","ELEKTRIK":"MALIK","SU":"MALIK","DOGALGAZ":"MALIK","DIGER":"MALIK","DEVIR":"MALIK"}',
    "devirTazminat" BOOLEAN NOT NULL DEFAULT false,
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "SiteAyar_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_SiteAyar" ("gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "guncelleme", "id", "kalemSirasi", "mahsupSirasi", "siteId", "tazminatSirasi") SELECT "gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "guncelleme", "id", "kalemSirasi", "mahsupSirasi", "siteId", "tazminatSirasi" FROM "SiteAyar";
DROP TABLE "SiteAyar";
ALTER TABLE "new_SiteAyar" RENAME TO "SiteAyar";
CREATE UNIQUE INDEX "SiteAyar_siteId_key" ON "SiteAyar"("siteId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Hesap_siteId_idx" ON "Hesap"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Hesap_siteId_kod_key" ON "Hesap"("siteId", "kod");

-- CreateIndex
CREATE UNIQUE INDEX "YevmiyeFis_tersiOlanFisId_key" ON "YevmiyeFis"("tersiOlanFisId");

-- CreateIndex
CREATE INDEX "YevmiyeFis_siteId_tarih_idx" ON "YevmiyeFis"("siteId", "tarih");

-- CreateIndex
CREATE INDEX "YevmiyeFis_kaynakTur_kaynakId_idx" ON "YevmiyeFis"("kaynakTur", "kaynakId");

-- CreateIndex
CREATE UNIQUE INDEX "YevmiyeFis_siteId_no_key" ON "YevmiyeFis"("siteId", "no");

-- CreateIndex
CREATE INDEX "YevmiyeSatir_siteId_hesapKod_idx" ON "YevmiyeSatir"("siteId", "hesapKod");

-- CreateIndex
CREATE INDEX "YevmiyeSatir_cariId_idx" ON "YevmiyeSatir"("cariId");

-- CreateIndex
CREATE INDEX "YevmiyeSatir_kasaHesapId_idx" ON "YevmiyeSatir"("kasaHesapId");

-- CreateIndex
CREATE INDEX "YevmiyeSatir_fisId_idx" ON "YevmiyeSatir"("fisId");

-- CreateIndex
CREATE INDEX "CariHesap_siteId_tur_idx" ON "CariHesap"("siteId", "tur");

-- CreateIndex
CREATE INDEX "CariHesap_daireId_idx" ON "CariHesap"("daireId");

-- CreateIndex
CREATE INDEX "KasaHesap_siteId_idx" ON "KasaHesap"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Makbuz_odemeId_key" ON "Makbuz"("odemeId");

-- CreateIndex
CREATE INDEX "Makbuz_siteId_idx" ON "Makbuz"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Makbuz_siteId_yil_no_key" ON "Makbuz"("siteId", "yil", "no");

-- CreateIndex
CREATE INDEX "AidatGrubu_siteId_idx" ON "AidatGrubu"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "AidatGrubu_siteId_ad_key" ON "AidatGrubu"("siteId", "ad");

-- CreateIndex
CREATE INDEX "BorclandirmaIslem_siteId_durum_idx" ON "BorclandirmaIslem"("siteId", "durum");

-- CreateIndex
CREATE INDEX "BorclandirmaPlan_siteId_idx" ON "BorclandirmaPlan"("siteId");

-- CreateIndex
CREATE INDEX "GiderGrubu_siteId_idx" ON "GiderGrubu"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "GiderGrubu_siteId_ad_key" ON "GiderGrubu"("siteId", "ad");

-- CreateIndex
CREATE INDEX "Tedarikci_siteId_idx" ON "Tedarikci"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "GiderOdeme_bankaHareketId_key" ON "GiderOdeme"("bankaHareketId");

-- CreateIndex
CREATE UNIQUE INDEX "GiderOdeme_duzeltilenId_key" ON "GiderOdeme"("duzeltilenId");

-- CreateIndex
CREATE INDEX "GiderOdeme_siteId_idx" ON "GiderOdeme"("siteId");

-- CreateIndex
CREATE INDEX "GiderOdeme_giderId_idx" ON "GiderOdeme"("giderId");

-- CreateIndex
CREATE INDEX "HariciGelir_siteId_idx" ON "HariciGelir"("siteId");
