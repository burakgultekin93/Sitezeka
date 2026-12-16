-- CreateTable
CREATE TABLE "Plan" (
    "kod" TEXT NOT NULL PRIMARY KEY,
    "ad" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "ozellikJson" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PlanFiyat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planKodu" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "daireBasiKurus" INTEGER NOT NULL,
    "tabanKurus" INTEGER NOT NULL,
    "kademeJson" TEXT NOT NULL DEFAULT '[]',
    "gecerlilikBaslangic" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlanFiyat_planKodu_fkey" FOREIGN KEY ("planKodu") REFERENCES "Plan" ("kod") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Abonelik" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "planKodu" TEXT NOT NULL,
    "donem" TEXT NOT NULL DEFAULT 'AYLIK',
    "durum" TEXT NOT NULL,
    "baslangic" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "denemeBitis" DATETIME,
    "donemBaslangic" DATETIME,
    "donemBitis" DATETIME,
    "daireSayisiFiyatlanan" INTEGER,
    "fiyatKilidiJson" TEXT,
    "notPlatform" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "Abonelik_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Abonelik_planKodu_fkey" FOREIGN KEY ("planKodu") REFERENCES "Plan" ("kod") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OdemeKaydi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "abonelikId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "kdvKurus" INTEGER NOT NULL DEFAULT 0,
    "yontem" TEXT NOT NULL DEFAULT 'HAVALE',
    "bildirimTarihi" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "havaleTarihi" DATETIME,
    "aciklamaKodu" TEXT,
    "dekontNo" TEXT,
    "faturaNo" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "onaylayan" TEXT,
    "onayTarihi" DATETIME,
    "redNedeni" TEXT,
    CONSTRAINT "OdemeKaydi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OdemeKaydi_abonelikId_fkey" FOREIGN KEY ("abonelikId") REFERENCES "Abonelik" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FaturaBilgisi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "unvan" TEXT NOT NULL,
    "vkn" TEXT NOT NULL,
    "vergiDairesi" TEXT NOT NULL,
    "adres" TEXT NOT NULL,
    "eposta" TEXT,
    CONSTRAINT "FaturaBilgisi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformYonetici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kullaniciId" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "totpSir" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlatformYonetici_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformIzi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "zaman" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platformKullaniciId" TEXT NOT NULL,
    "eylem" TEXT NOT NULL,
    "hedefSiteId" TEXT,
    "neden" TEXT
);

-- CreateTable
CREATE TABLE "KayitDenemesi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tur" TEXT NOT NULL,
    "epostaOzeti" TEXT NOT NULL,
    "ipOzeti" TEXT NOT NULL,
    "zaman" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sonuc" TEXT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Kullanici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telefon" TEXT,
    "ad" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "eposta" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "girisEposta" TEXT,
    "epostaDogrulandi" BOOLEAN NOT NULL DEFAULT false,
    "sifreOzeti" TEXT,
    "sifreTuzu" TEXT,
    "iletisimTelefon" TEXT,
    "sonGiris" DATETIME,
    "kvkkOnayTarihi" DATETIME,
    "kosulOnayTarihi" DATETIME,
    "kosulSurumu" TEXT
);
INSERT INTO "new_Kullanici" ("ad", "aktif", "eposta", "id", "olusturma", "telefon") SELECT "ad", "aktif", "eposta", "id", "olusturma", "telefon" FROM "Kullanici";
DROP TABLE "Kullanici";
ALTER TABLE "new_Kullanici" RENAME TO "Kullanici";
CREATE UNIQUE INDEX "Kullanici_telefon_key" ON "Kullanici"("telefon");
CREATE UNIQUE INDEX "Kullanici_girisEposta_key" ON "Kullanici"("girisEposta");
CREATE TABLE "new_Site" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ad" TEXT NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "pilot" BOOLEAN NOT NULL DEFAULT false,
    "il" TEXT,
    "ilce" TEXT,
    "unvan" TEXT,
    "vkn" TEXT,
    "vergiDairesi" TEXT,
    "adres" TEXT,
    "logoYol" TEXT,
    "siteIban" TEXT,
    "siteIbanSahibi" TEXT
);
INSERT INTO "new_Site" ("ad", "id", "olusturma") SELECT "ad", "id", "olusturma" FROM "Site";
DROP TABLE "Site";
ALTER TABLE "new_Site" RENAME TO "Site";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "PlanFiyat_planKodu_donem_gecerlilikBaslangic_idx" ON "PlanFiyat"("planKodu", "donem", "gecerlilikBaslangic");

-- CreateIndex
CREATE UNIQUE INDEX "Abonelik_siteId_key" ON "Abonelik"("siteId");

-- CreateIndex
CREATE INDEX "Abonelik_durum_denemeBitis_idx" ON "Abonelik"("durum", "denemeBitis");

-- CreateIndex
CREATE INDEX "OdemeKaydi_siteId_durum_idx" ON "OdemeKaydi"("siteId", "durum");

-- CreateIndex
CREATE UNIQUE INDEX "FaturaBilgisi_siteId_key" ON "FaturaBilgisi"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformYonetici_kullaniciId_key" ON "PlatformYonetici"("kullaniciId");

-- CreateIndex
CREATE INDEX "PlatformIzi_zaman_idx" ON "PlatformIzi"("zaman");

-- CreateIndex
CREATE INDEX "KayitDenemesi_tur_epostaOzeti_zaman_idx" ON "KayitDenemesi"("tur", "epostaOzeti", "zaman");

-- CreateIndex
CREATE INDEX "KayitDenemesi_tur_ipOzeti_zaman_idx" ON "KayitDenemesi"("tur", "ipOzeti", "zaman");

-- CreateIndex
CREATE INDEX "KayitDenemesi_zaman_idx" ON "KayitDenemesi"("zaman");

-- ---------------------------------------------------------------------------------------------------------------
-- B1 veri taşıma (idempotent; veri SİLMEZ/DEĞİŞTİRMEZ, yalnız ekler):
--  1) Sistem planı PILOT (ücretsiz, bitişsiz; yeni müşteri bunu seçemez: aktif=0).
--  2) Bu migration anında VAR OLAN her site (pilot kurulumda Pim 6) pilot=1 + Abonelik(PILOT) alır; zaten aboneliği olan siteye dokunulmaz.
--     Not: migration sonrası pilot:kur ile kurulan site de aynı kaydı pilotKur içinde alır (bkz. scripts/pilot-kur.ts).
-- ---------------------------------------------------------------------------------------------------------------
INSERT INTO "Plan" ("kod", "ad", "aktif", "ozellikJson", "olusturma")
SELECT 'PILOT', 'Pilot (ücretsiz)', 0, NULL, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Plan" WHERE "kod" = 'PILOT');

INSERT INTO "Abonelik" ("id", "siteId", "planKodu", "donem", "durum", "baslangic", "olusturma", "guncelleme")
SELECT 'abn' || lower(hex(randomblob(12))), s."id", 'PILOT', 'AYLIK', 'PILOT', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "Abonelik" a WHERE a."siteId" = s."id");

UPDATE "Site" SET "pilot" = 1 WHERE "id" IN (SELECT "siteId" FROM "Abonelik" WHERE "planKodu" = 'PILOT');
