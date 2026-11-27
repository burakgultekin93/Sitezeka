-- CreateTable
CREATE TABLE "Site" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ad" TEXT NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SiteAyar" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "gecikmeYontemi" TEXT NOT NULL DEFAULT 'GUN_BAZLI',
    "gecikmeOraniAylik" TEXT NOT NULL DEFAULT '0.05',
    "gecikmeBolen" INTEGER NOT NULL DEFAULT 30,
    "mahsupSirasi" TEXT NOT NULL DEFAULT 'ESKI_BORC_ONCE',
    "tazminatSirasi" TEXT NOT NULL DEFAULT 'TAZMINAT_ONCE',
    "kalemSirasi" TEXT NOT NULL DEFAULT 'AIDAT,YAKIT,DEMIRBAS,ELEKTRIK,SU,DOGALGAZ,DIGER',
    "guncelleme" DATETIME NOT NULL,
    CONSTRAINT "SiteAyar_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Blok" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    CONSTRAINT "Blok_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Daire" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "blokId" TEXT NOT NULL,
    "no" TEXT NOT NULL,
    "m2" INTEGER NOT NULL,
    "kisiSayisi" INTEGER NOT NULL DEFAULT 1,
    "arsaPayi" INTEGER NOT NULL,
    "arsaPayiPayda" INTEGER NOT NULL,
    CONSTRAINT "Daire_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Daire_blokId_fkey" FOREIGN KEY ("blokId") REFERENCES "Blok" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Kisi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "telefon" TEXT,
    "eposta" TEXT,
    CONSTRAINT "Kisi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DaireKisi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "kisiId" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "baslangic" DATETIME NOT NULL,
    "bitis" DATETIME,
    CONSTRAINT "DaireKisi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DaireKisi_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DaireKisi_kisiId_fkey" FOREIGN KEY ("kisiId") REFERENCES "Kisi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Kalem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    CONSTRAINT "Kalem_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Tahakkuk" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "kalemId" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "vade" DATETIME NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "duzeltilenId" TEXT,
    "giderId" TEXT,
    "aciklama" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Tahakkuk_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Tahakkuk_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Tahakkuk_kalemId_fkey" FOREIGN KEY ("kalemId") REFERENCES "Kalem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Tahakkuk_duzeltilenId_fkey" FOREIGN KEY ("duzeltilenId") REFERENCES "Tahakkuk" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Odeme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "kaynak" TEXT NOT NULL DEFAULT 'MANUEL',
    "bankaHareketId" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "duzeltilenId" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Odeme_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Odeme_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Odeme_bankaHareketId_fkey" FOREIGN KEY ("bankaHareketId") REFERENCES "BankaHareket" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Odeme_duzeltilenId_fkey" FOREIGN KEY ("duzeltilenId") REFERENCES "Odeme" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Mahsup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "odemeId" TEXT NOT NULL,
    "tahakkukId" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "sira" INTEGER NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'AKTIF',
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Mahsup_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Mahsup_odemeId_fkey" FOREIGN KEY ("odemeId") REFERENCES "Odeme" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Mahsup_tahakkukId_fkey" FOREIGN KEY ("tahakkukId") REFERENCES "Tahakkuk" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Gider" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "kalemId" TEXT NOT NULL,
    "tedarikci" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "sonOdeme" DATETIME,
    "dagitimAnahtari" TEXT NOT NULL DEFAULT 'ESIT',
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "ocrGuven" TEXT,
    "belgeDosya" TEXT,
    "duzeltilenId" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Gider_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Gider_kalemId_fkey" FOREIGN KEY ("kalemId") REFERENCES "Kalem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Gider_duzeltilenId_fkey" FOREIGN KEY ("duzeltilenId") REFERENCES "Gider" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GiderDagitim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "giderId" TEXT NOT NULL,
    "daireId" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    CONSTRAINT "GiderDagitim_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GiderDagitim_giderId_fkey" FOREIGN KEY ("giderId") REFERENCES "Gider" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GiderDagitim_daireId_fkey" FOREIGN KEY ("daireId") REFERENCES "Daire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BankaHareket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "aciklama" TEXT NOT NULL,
    "tutarKurus" INTEGER NOT NULL,
    "hamSatir" TEXT NOT NULL,
    "dosyaHash" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'YENI',
    "oneriDaireId" TEXT,
    "guven" TEXT,
    "neden" TEXT,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BankaHareket_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BankaHareket_oneriDaireId_fkey" FOREIGN KEY ("oneriDaireId") REFERENCES "Daire" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Yukumluluk" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL,
    "periyot" TEXT NOT NULL,
    "baslangic" DATETIME NOT NULL,
    "sorumlu" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Yukumluluk_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "YukumlulukKaydi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "yukumlulukId" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "sonTarih" DATETIME NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "tamamlanma" DATETIME,
    "giderId" TEXT,
    "not" TEXT,
    CONSTRAINT "YukumlulukKaydi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "YukumlulukKaydi_yukumlulukId_fkey" FOREIGN KEY ("yukumlulukId") REFERENCES "Yukumluluk" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DenetimIzi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "tablo" TEXT NOT NULL,
    "kayitId" TEXT NOT NULL,
    "islem" TEXT NOT NULL,
    "kullanici" TEXT,
    "onceki" TEXT,
    "sonraki" TEXT,
    "neden" TEXT,
    "zaman" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DenetimIzi_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteAyar_siteId_key" ON "SiteAyar"("siteId");

-- CreateIndex
CREATE INDEX "Blok_siteId_idx" ON "Blok"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Blok_siteId_ad_key" ON "Blok"("siteId", "ad");

-- CreateIndex
CREATE INDEX "Daire_siteId_idx" ON "Daire"("siteId");

-- CreateIndex
CREATE INDEX "Daire_blokId_idx" ON "Daire"("blokId");

-- CreateIndex
CREATE UNIQUE INDEX "Daire_siteId_blokId_no_key" ON "Daire"("siteId", "blokId", "no");

-- CreateIndex
CREATE INDEX "Kisi_siteId_idx" ON "Kisi"("siteId");

-- CreateIndex
CREATE INDEX "DaireKisi_siteId_idx" ON "DaireKisi"("siteId");

-- CreateIndex
CREATE INDEX "DaireKisi_daireId_idx" ON "DaireKisi"("daireId");

-- CreateIndex
CREATE INDEX "DaireKisi_kisiId_idx" ON "DaireKisi"("kisiId");

-- CreateIndex
CREATE INDEX "Kalem_siteId_idx" ON "Kalem"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Kalem_siteId_kod_key" ON "Kalem"("siteId", "kod");

-- CreateIndex
CREATE UNIQUE INDEX "Tahakkuk_duzeltilenId_key" ON "Tahakkuk"("duzeltilenId");

-- CreateIndex
CREATE INDEX "Tahakkuk_siteId_idx" ON "Tahakkuk"("siteId");

-- CreateIndex
CREATE INDEX "Tahakkuk_siteId_daireId_donem_idx" ON "Tahakkuk"("siteId", "daireId", "donem");

-- CreateIndex
CREATE INDEX "Tahakkuk_kalemId_idx" ON "Tahakkuk"("kalemId");

-- CreateIndex
CREATE UNIQUE INDEX "Odeme_bankaHareketId_key" ON "Odeme"("bankaHareketId");

-- CreateIndex
CREATE UNIQUE INDEX "Odeme_duzeltilenId_key" ON "Odeme"("duzeltilenId");

-- CreateIndex
CREATE INDEX "Odeme_siteId_idx" ON "Odeme"("siteId");

-- CreateIndex
CREATE INDEX "Odeme_siteId_daireId_tarih_idx" ON "Odeme"("siteId", "daireId", "tarih");

-- CreateIndex
CREATE INDEX "Mahsup_siteId_idx" ON "Mahsup"("siteId");

-- CreateIndex
CREATE INDEX "Mahsup_odemeId_idx" ON "Mahsup"("odemeId");

-- CreateIndex
CREATE INDEX "Mahsup_tahakkukId_idx" ON "Mahsup"("tahakkukId");

-- CreateIndex
CREATE UNIQUE INDEX "Gider_duzeltilenId_key" ON "Gider"("duzeltilenId");

-- CreateIndex
CREATE INDEX "Gider_siteId_idx" ON "Gider"("siteId");

-- CreateIndex
CREATE INDEX "Gider_kalemId_idx" ON "Gider"("kalemId");

-- CreateIndex
CREATE INDEX "GiderDagitim_siteId_idx" ON "GiderDagitim"("siteId");

-- CreateIndex
CREATE INDEX "GiderDagitim_giderId_idx" ON "GiderDagitim"("giderId");

-- CreateIndex
CREATE INDEX "GiderDagitim_daireId_idx" ON "GiderDagitim"("daireId");

-- CreateIndex
CREATE INDEX "BankaHareket_siteId_idx" ON "BankaHareket"("siteId");

-- CreateIndex
CREATE INDEX "BankaHareket_siteId_durum_idx" ON "BankaHareket"("siteId", "durum");

-- CreateIndex
CREATE UNIQUE INDEX "BankaHareket_siteId_dosyaHash_hamSatir_key" ON "BankaHareket"("siteId", "dosyaHash", "hamSatir");

-- CreateIndex
CREATE INDEX "Yukumluluk_siteId_idx" ON "Yukumluluk"("siteId");

-- CreateIndex
CREATE INDEX "YukumlulukKaydi_siteId_idx" ON "YukumlulukKaydi"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "YukumlulukKaydi_yukumlulukId_donem_key" ON "YukumlulukKaydi"("yukumlulukId", "donem");

-- CreateIndex
CREATE INDEX "DenetimIzi_siteId_idx" ON "DenetimIzi"("siteId");

-- CreateIndex
CREATE INDEX "DenetimIzi_tablo_kayitId_idx" ON "DenetimIzi"("tablo", "kayitId");
