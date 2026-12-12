-- KR-2: Kurulum v2. Daire.kat (nullable) + KurulumTaslagi (kullanıcı başına tek taslak; siteId'siz belgelenmiş istisna).
ALTER TABLE "Daire" ADD COLUMN "kat" TEXT;

CREATE TABLE "KurulumTaslagi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kullaniciId" TEXT NOT NULL,
    "adim" INTEGER NOT NULL DEFAULT 1,
    "surum" INTEGER NOT NULL DEFAULT 1,
    "veriJson" TEXT NOT NULL,
    "olusturma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellendi" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KurulumTaslagi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "KurulumTaslagi_kullaniciId_key" ON "KurulumTaslagi"("kullaniciId");
