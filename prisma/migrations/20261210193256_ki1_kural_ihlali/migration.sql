-- CreateTable
CREATE TABLE "IhlalKaydi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "saat" TEXT,
    "yer" TEXT NOT NULL,
    "aciklama" TEXT NOT NULL,
    "ihlalEden" TEXT NOT NULL DEFAULT 'MALIK',
    "tutanakNo" TEXT,
    "tutanakTutan" TEXT,
    "taniklar" TEXT NOT NULL DEFAULT '[]',
    "fotolar" TEXT NOT NULL DEFAULT '[]',
    "durum" TEXT NOT NULL DEFAULT 'ACIK',
    "kapanis" DATETIME,
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IhlalKaydi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IhlalKaydi_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IhlalAdimi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ihlalId" TEXT NOT NULL,
    "cezaId" TEXT,
    "tur" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "sonuc" TEXT,
    "gerekce" TEXT,
    "sureGun" INTEGER,
    "atlama" BOOLEAN NOT NULL DEFAULT false,
    "yontem" TEXT,
    "metin" TEXT,
    "metinHash" TEXT,
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IhlalAdimi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IhlalAdimi_ihlalId_fkey" FOREIGN KEY ("ihlalId") REFERENCES "IhlalKaydi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "IhlalAdimi_cezaId_fkey" FOREIGN KEY ("cezaId") REFERENCES "CezaKarari" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CezaKarari" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ihlalId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "dayanakTuru" TEXT NOT NULL,
    "ypMadde" TEXT,
    "kararTarihi" DATETIME NOT NULL,
    "kararNo" TEXT,
    "tutarKurus" INTEGER NOT NULL,
    "muhatap" TEXT NOT NULL DEFAULT 'MALIK',
    "cariId" TEXT,
    "gerekce" TEXT,
    "bilgiMetni" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "uyariAtlandi" BOOLEAN NOT NULL DEFAULT false,
    "tahakkukId" TEXT,
    "fisId" TEXT,
    "tersFisId" TEXT,
    "bildirimTarihi" DATETIME NOT NULL,
    "itirazGun" INTEGER NOT NULL,
    "itirazSonTarih" DATETIME NOT NULL,
    "olusturan" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kapanis" DATETIME,
    CONSTRAINT "CezaKarari_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CezaKarari_ihlalId_fkey" FOREIGN KEY ("ihlalId") REFERENCES "IhlalKaydi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CezaKarari_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CezaKarari_tahakkukId_fkey" FOREIGN KEY ("tahakkukId") REFERENCES "Tahakkuk" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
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
    "avansTazminat" BOOLEAN NOT NULL DEFAULT false,
    "genelKurulPeriyot" TEXT NOT NULL DEFAULT 'YILLIK',
    "nisapModu" TEXT NOT NULL DEFAULT 'KANUNI',
    "nisapSabitSayi" INTEGER,
    "nisapOzelYuzde" INTEGER,
    "sayacOrtakYuzde" TEXT,
    "sayacKullan" BOOLEAN NOT NULL DEFAULT true,
    "planElektronikCagri" BOOLEAN NOT NULL DEFAULT false,
    "katMulkiyetiDurumu" TEXT NOT NULL DEFAULT 'KAT_MULKIYETI',
    "otomatikTaslak" BOOLEAN NOT NULL DEFAULT false,
    "ihlalModulu" BOOLEAN NOT NULL DEFAULT false,
    "uyariZorunlu" BOOLEAN NOT NULL DEFAULT true,
    "cezaUstSinirKurus" INTEGER,
    "itirazGun" INTEGER NOT NULL DEFAULT 15,
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "SiteAyar_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_SiteAyar" ("avansTazminat", "devirTazminat", "gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "genelKurulPeriyot", "guncelleme", "id", "kalemSirasi", "katMulkiyetiDurumu", "kilitTarihi", "mahsupSirasi", "nisapModu", "nisapOzelYuzde", "nisapSabitSayi", "otomatikTaslak", "planElektronikCagri", "sayacKullan", "sayacOrtakYuzde", "siteId", "smsKredi", "sonFisNo", "sonMakbuzNo", "sorumluKurallari", "tazminatSirasi") SELECT "avansTazminat", "devirTazminat", "gecikmeBolen", "gecikmeOraniAylik", "gecikmeYontemi", "genelKurulPeriyot", "guncelleme", "id", "kalemSirasi", "katMulkiyetiDurumu", "kilitTarihi", "mahsupSirasi", "nisapModu", "nisapOzelYuzde", "nisapSabitSayi", "otomatikTaslak", "planElektronikCagri", "sayacKullan", "sayacOrtakYuzde", "siteId", "smsKredi", "sonFisNo", "sonMakbuzNo", "sorumluKurallari", "tazminatSirasi" FROM "SiteAyar";
DROP TABLE "SiteAyar";
ALTER TABLE "new_SiteAyar" RENAME TO "SiteAyar";
CREATE UNIQUE INDEX "SiteAyar_siteId_key" ON "SiteAyar"("siteId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "IhlalKaydi_siteId_idx" ON "IhlalKaydi"("siteId");

-- CreateIndex
CREATE INDEX "IhlalKaydi_siteId_daireId_idx" ON "IhlalKaydi"("siteId", "daireId");

-- CreateIndex
CREATE UNIQUE INDEX "IhlalKaydi_siteId_tutanakNo_key" ON "IhlalKaydi"("siteId", "tutanakNo");

-- CreateIndex
CREATE INDEX "IhlalAdimi_siteId_idx" ON "IhlalAdimi"("siteId");

-- CreateIndex
CREATE INDEX "IhlalAdimi_ihlalId_idx" ON "IhlalAdimi"("ihlalId");

-- CreateIndex
CREATE INDEX "IhlalAdimi_cezaId_idx" ON "IhlalAdimi"("cezaId");

-- CreateIndex
CREATE UNIQUE INDEX "CezaKarari_tahakkukId_key" ON "CezaKarari"("tahakkukId");

-- CreateIndex
CREATE INDEX "CezaKarari_siteId_idx" ON "CezaKarari"("siteId");

-- CreateIndex
CREATE INDEX "CezaKarari_ihlalId_idx" ON "CezaKarari"("ihlalId");

-- CreateIndex
CREATE INDEX "CezaKarari_siteId_daireId_idx" ON "CezaKarari"("siteId", "daireId");
