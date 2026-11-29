-- CreateTable
CREATE TABLE "IletisimSablon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "ton" TEXT,
    "hukuki" BOOLEAN NOT NULL DEFAULT false,
    "sms" TEXT NOT NULL,
    "epostaKonu" TEXT,
    "epostaGovde" TEXT,
    "kitleJson" TEXT,
    "sistem" BOOLEAN NOT NULL DEFAULT false,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IletisimSablon_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IletisimGonderim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "sablonKod" TEXT,
    "kanal" TEXT NOT NULL,
    "kitleJson" TEXT NOT NULL,
    "birlestir" BOOLEAN NOT NULL DEFAULT false,
    "aliciSayisi" INTEGER NOT NULL,
    "atlananSayisi" INTEGER NOT NULL DEFAULT 0,
    "smsAdedi" INTEGER NOT NULL DEFAULT 0,
    "durum" TEXT NOT NULL,
    "zamanlama" DATETIME,
    "islemTarihi" DATETIME,
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IletisimGonderim_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IletisimAlici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "gonderimId" TEXT NOT NULL,
    "daireKod" TEXT NOT NULL,
    "kisiAd" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "kanal" TEXT NOT NULL,
    "hedef" TEXT NOT NULL,
    "konu" TEXT,
    "metin" TEXT NOT NULL,
    "karakter" INTEGER NOT NULL DEFAULT 0,
    "parca" INTEGER NOT NULL DEFAULT 0,
    "kredi" INTEGER NOT NULL DEFAULT 0,
    "durum" TEXT NOT NULL,
    "hata" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IletisimAlici_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IletisimAlici_gonderimId_fkey" FOREIGN KEY ("gonderimId") REFERENCES "IletisimGonderim" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Sayac" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT,
    "tur" TEXT NOT NULL,
    "birim" TEXT NOT NULL DEFAULT 'birim',
    "seriNo" TEXT,
    "basOkuma" INTEGER NOT NULL DEFAULT 0,
    "ortak" BOOLEAN NOT NULL DEFAULT false,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Sayac_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SayacOkuma" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "sayacId" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "onceki" INTEGER NOT NULL,
    "yeni" INTEGER NOT NULL,
    "tuketim" INTEGER NOT NULL,
    "tahmini" BOOLEAN NOT NULL DEFAULT false,
    "kaynak" TEXT NOT NULL DEFAULT 'ELLE',
    "notu" TEXT,
    "okuyan" TEXT,
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SayacOkuma_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SayacOkuma_sayacId_fkey" FOREIGN KEY ("sayacId") REFERENCES "Sayac" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SayacDagitim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "toplamKurus" INTEGER NOT NULL,
    "ortakYuzde" TEXT NOT NULL,
    "ortakAnahtar" TEXT NOT NULL,
    "giderId" TEXT,
    "durum" TEXT NOT NULL,
    "satirlarJson" TEXT NOT NULL,
    "islemId" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SayacDagitim_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Kisi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "telefon" TEXT,
    "eposta" TEXT,
    "iletisimTercihi" TEXT NOT NULL DEFAULT 'IKISI',
    CONSTRAINT "Kisi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Kisi" ("ad", "eposta", "id", "siteId", "telefon") SELECT "ad", "eposta", "id", "siteId", "telefon" FROM "Kisi";
DROP TABLE "Kisi";
ALTER TABLE "new_Kisi" RENAME TO "Kisi";
CREATE INDEX "Kisi_siteId_idx" ON "Kisi"("siteId");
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
    "smsKredi" INTEGER NOT NULL DEFAULT 500,
    "sayacOrtakYuzde" TEXT,
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "SiteAyar_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_SiteAyar" ("devirTazminat", "gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "guncelleme", "id", "kalemSirasi", "kilitTarihi", "mahsupSirasi", "siteId", "sonFisNo", "sonMakbuzNo", "sorumluKurallari", "tazminatSirasi") SELECT "devirTazminat", "gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "guncelleme", "id", "kalemSirasi", "kilitTarihi", "mahsupSirasi", "siteId", "sonFisNo", "sonMakbuzNo", "sorumluKurallari", "tazminatSirasi" FROM "SiteAyar";
DROP TABLE "SiteAyar";
ALTER TABLE "new_SiteAyar" RENAME TO "SiteAyar";
CREATE UNIQUE INDEX "SiteAyar_siteId_key" ON "SiteAyar"("siteId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "IletisimSablon_siteId_idx" ON "IletisimSablon"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "IletisimSablon_siteId_kod_key" ON "IletisimSablon"("siteId", "kod");

-- CreateIndex
CREATE INDEX "IletisimGonderim_siteId_durum_idx" ON "IletisimGonderim"("siteId", "durum");

-- CreateIndex
CREATE INDEX "IletisimAlici_siteId_idx" ON "IletisimAlici"("siteId");

-- CreateIndex
CREATE INDEX "IletisimAlici_gonderimId_idx" ON "IletisimAlici"("gonderimId");

-- CreateIndex
CREATE INDEX "Sayac_siteId_idx" ON "Sayac"("siteId");

-- CreateIndex
CREATE INDEX "Sayac_daireId_idx" ON "Sayac"("daireId");

-- CreateIndex
CREATE UNIQUE INDEX "Sayac_siteId_tur_seriNo_key" ON "Sayac"("siteId", "tur", "seriNo");

-- CreateIndex
CREATE INDEX "SayacOkuma_siteId_donem_idx" ON "SayacOkuma"("siteId", "donem");

-- CreateIndex
CREATE UNIQUE INDEX "SayacOkuma_sayacId_donem_key" ON "SayacOkuma"("sayacId", "donem");

-- CreateIndex
CREATE INDEX "SayacDagitim_siteId_donem_idx" ON "SayacDagitim"("siteId", "donem");
