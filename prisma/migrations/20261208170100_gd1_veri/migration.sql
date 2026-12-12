-- GD-1 veri: varsayılan gider ağacı + eski 14 grubun eşlenmesi. İDEMPOTENT (kod/ad ile korunur), her siteId için; mevcut gider/tedarikçi bağları (id) korunur.
-- Bu dosya packages/muhasebe/src/gider-agaci.ts listesinden üretilmiştir; ağaç değişirse yeni migration yazın (bu dosyayı düzenlemeyin).
-- 0) Eski 14 grup -> yeni kod/ad (id korunur: gider ve tedarikçi bağları bozulmaz). Ad çakışırsa eski ad kalır. Kalem ve hesap kodu DEĞİŞMEZ.
UPDATE "GiderGrubu" SET "kod"='PERSONEL.MAAS', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Maaş' AND y."id"<>"GiderGrubu"."id") THEN 'Maaş' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Personel' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='PERSONEL.MAAS');
UPDATE "GiderGrubu" SET "kod"='GENEL.BANKA', "sira"=40,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Banka masrafı' AND y."id"<>"GiderGrubu"."id") THEN 'Banka masrafı' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Banka masrafı' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='GENEL.BANKA');
UPDATE "GiderGrubu" SET "kod"='GENEL.YONETIM', "sira"=70,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Yönetim gideri' AND y."id"<>"GiderGrubu"."id") THEN 'Yönetim gideri' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Yönetim' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='GENEL.YONETIM');
UPDATE "GiderGrubu" SET "kod"='ENERJI.ELEKTRIK', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Elektrik (ortak alan)' AND y."id"<>"GiderGrubu"."id") THEN 'Elektrik (ortak alan)' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Elektrik' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='ENERJI.ELEKTRIK');
UPDATE "GiderGrubu" SET "kod"='ENERJI.SU', "sira"=20,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Su' AND y."id"<>"GiderGrubu"."id") THEN 'Su' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Su' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='ENERJI.SU');
UPDATE "GiderGrubu" SET "kod"='ENERJI.DOGALGAZ', "sira"=30,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Doğalgaz' AND y."id"<>"GiderGrubu"."id") THEN 'Doğalgaz' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Doğalgaz' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='ENERJI.DOGALGAZ');
UPDATE "GiderGrubu" SET "kod"='ENERJI.YAKIT', "sira"=50,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Yakıt' AND y."id"<>"GiderGrubu"."id") THEN 'Yakıt' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Yakıt' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='ENERJI.YAKIT');
UPDATE "GiderGrubu" SET "kod"='BAKIM.ASANSOR', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Asansör bakımı' AND y."id"<>"GiderGrubu"."id") THEN 'Asansör bakımı' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Asansör' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='BAKIM.ASANSOR');
UPDATE "GiderGrubu" SET "kod"='BAKIM.GENEL', "sira"=80,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Genel bakım' AND y."id"<>"GiderGrubu"."id") THEN 'Genel bakım' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Bakım' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='BAKIM.GENEL');
UPDATE "GiderGrubu" SET "kod"='HIZMET.TEMIZLIK', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Temizlik' AND y."id"<>"GiderGrubu"."id") THEN 'Temizlik' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Temizlik' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='HIZMET.TEMIZLIK');
UPDATE "GiderGrubu" SET "kod"='HIZMET.GUVENLIK', "sira"=20,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Güvenlik' AND y."id"<>"GiderGrubu"."id") THEN 'Güvenlik' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Güvenlik' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='HIZMET.GUVENLIK');
UPDATE "GiderGrubu" SET "kod"='SIGORTA.BINA', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Bina sigortası' AND y."id"<>"GiderGrubu"."id") THEN 'Bina sigortası' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Sigorta' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='SIGORTA.BINA');
UPDATE "GiderGrubu" SET "kod"='SIGORTA.VERGI', "sira"=50,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Vergi (genel)' AND y."id"<>"GiderGrubu"."id") THEN 'Vergi (genel)' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Vergi' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='SIGORTA.VERGI');
UPDATE "GiderGrubu" SET "kod"='DIGER.DIGER', "sira"=10,
  "ad"=CASE WHEN NOT EXISTS (SELECT 1 FROM "GiderGrubu" y WHERE y."siteId"="GiderGrubu"."siteId" AND y."ad"='Diğer giderler' AND y."id"<>"GiderGrubu"."id") THEN 'Diğer giderler' ELSE "ad" END
WHERE "kod" IS NULL AND "ad"='Diğer' AND "ustGrupId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "GiderGrubu" z WHERE z."siteId"="GiderGrubu"."siteId" AND z."kod"='DIGER.DIGER');
-- 1) Ana gruplar (aynı adlı başka grup varsa ' (ana grup)' eklenir; kod ile tekildir).
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Personel') THEN 'Personel (ana grup)' ELSE 'Personel' END, '710', NULL, 'ANA.PERSONEL', NULL, 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.PERSONEL');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Genel masraflar') THEN 'Genel masraflar (ana grup)' ELSE 'Genel masraflar' END, '750', NULL, 'ANA.GENEL', NULL, 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.GENEL');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Enerji ve abonelik') THEN 'Enerji ve abonelik (ana grup)' ELSE 'Enerji ve abonelik' END, '720', NULL, 'ANA.ENERJI', NULL, 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.ENERJI');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Bakım ve onarım') THEN 'Bakım ve onarım (ana grup)' ELSE 'Bakım ve onarım' END, '730', NULL, 'ANA.BAKIM', NULL, 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.BAKIM');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Hizmet alımı') THEN 'Hizmet alımı (ana grup)' ELSE 'Hizmet alımı' END, '731', NULL, 'ANA.HIZMET', NULL, 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.HIZMET');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Sigorta ve vergi') THEN 'Sigorta ve vergi (ana grup)' ELSE 'Sigorta ve vergi' END, '740', NULL, 'ANA.SIGORTA', NULL, 60, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.SIGORTA');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Danışmanlık ve hukuk') THEN 'Danışmanlık ve hukuk (ana grup)' ELSE 'Danışmanlık ve hukuk' END, '750', NULL, 'ANA.DANISMANLIK', NULL, 70, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.DANISMANLIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Malzeme') THEN 'Malzeme (ana grup)' ELSE 'Malzeme' END, '730', NULL, 'ANA.MALZEME', NULL, 80, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.MALZEME');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Diğer') THEN 'Diğer (ana grup)' ELSE 'Diğer' END, '770', NULL, 'ANA.DIGER', NULL, 90, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ANA.DIGER');
-- 2) Eşlenen eski gruplar ana grubunun altına.
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.PERSONEL')
WHERE "kod"='PERSONEL.MAAS' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.GENEL')
WHERE "kod"='GENEL.BANKA' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.GENEL')
WHERE "kod"='GENEL.YONETIM' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.ENERJI')
WHERE "kod"='ENERJI.ELEKTRIK' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.ENERJI')
WHERE "kod"='ENERJI.SU' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.ENERJI')
WHERE "kod"='ENERJI.DOGALGAZ' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.ENERJI')
WHERE "kod"='ENERJI.YAKIT' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.BAKIM')
WHERE "kod"='BAKIM.ASANSOR' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.BAKIM')
WHERE "kod"='BAKIM.GENEL' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.HIZMET')
WHERE "kod"='HIZMET.TEMIZLIK' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.HIZMET')
WHERE "kod"='HIZMET.GUVENLIK' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.SIGORTA')
WHERE "kod"='SIGORTA.BINA' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.SIGORTA')
WHERE "kod"='SIGORTA.VERGI' AND "ustGrupId" IS NULL;
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.DIGER')
WHERE "kod"='DIGER.DIGER' AND "ustGrupId" IS NULL;
-- 3) Özel (kodsuz, üstsüz) gruplar -> 'Diğer' ana grubunun altına (kayıtları bozulmaz).
UPDATE "GiderGrubu" SET "ustGrupId"=(SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"="GiderGrubu"."siteId" AND m."kod"='ANA.DIGER'), "sira"=1000
WHERE "kod" IS NULL AND "ustGrupId" IS NULL;
-- 4) Eksik alt gruplar (ad çakışırsa ' (varsayılan)' eklenir).
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Maaş') THEN 'Maaş (varsayılan)' ELSE 'Maaş' END, '710', NULL, 'PERSONEL.MAAS',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.MAAS');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Ek mesai') THEN 'Ek mesai (varsayılan)' ELSE 'Ek mesai' END, '710', NULL, 'PERSONEL.EK_MESAI',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.EK_MESAI');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Prim/ikramiye') THEN 'Prim/ikramiye (varsayılan)' ELSE 'Prim/ikramiye' END, '710', NULL, 'PERSONEL.PRIM',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.PRIM');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Kıdem tazminatı') THEN 'Kıdem tazminatı (varsayılan)' ELSE 'Kıdem tazminatı' END, '710', NULL, 'PERSONEL.KIDEM',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.KIDEM');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='İhbar tazminatı') THEN 'İhbar tazminatı (varsayılan)' ELSE 'İhbar tazminatı' END, '710', NULL, 'PERSONEL.IHBAR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.IHBAR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='SGK primi') THEN 'SGK primi (varsayılan)' ELSE 'SGK primi' END, '710', NULL, 'PERSONEL.SGK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 60, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.SGK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Vergi/stopaj') THEN 'Vergi/stopaj (varsayılan)' ELSE 'Vergi/stopaj' END, '710', NULL, 'PERSONEL.VERGI',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 70, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.VERGI');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yemek/yol') THEN 'Yemek/yol (varsayılan)' ELSE 'Yemek/yol' END, '710', NULL, 'PERSONEL.YEMEK_YOL',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.PERSONEL'), 80, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='PERSONEL.YEMEK_YOL');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Kırtasiye') THEN 'Kırtasiye (varsayılan)' ELSE 'Kırtasiye' END, '750', NULL, 'GENEL.KIRTASIYE',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.KIRTASIYE');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Ofis malzemesi') THEN 'Ofis malzemesi (varsayılan)' ELSE 'Ofis malzemesi' END, '750', NULL, 'GENEL.OFIS',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.OFIS');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Kargo/posta') THEN 'Kargo/posta (varsayılan)' ELSE 'Kargo/posta' END, '750', NULL, 'GENEL.KARGO',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.KARGO');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Banka masrafı') THEN 'Banka masrafı (varsayılan)' ELSE 'Banka masrafı' END, '780', NULL, 'GENEL.BANKA',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.BANKA');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Noter') THEN 'Noter (varsayılan)' ELSE 'Noter' END, '750', NULL, 'GENEL.NOTER',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.NOTER');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Temsil/ağırlama') THEN 'Temsil/ağırlama (varsayılan)' ELSE 'Temsil/ağırlama' END, '750', NULL, 'GENEL.TEMSIL',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 60, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.TEMSIL');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yönetim gideri') THEN 'Yönetim gideri (varsayılan)' ELSE 'Yönetim gideri' END, '750', NULL, 'GENEL.YONETIM',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.GENEL'), 70, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='GENEL.YONETIM');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Elektrik (ortak alan)') THEN 'Elektrik (ortak alan) (varsayılan)' ELSE 'Elektrik (ortak alan)' END, '720', 'ELEKTRIK', 'ENERJI.ELEKTRIK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.ENERJI'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ENERJI.ELEKTRIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Su') THEN 'Su (varsayılan)' ELSE 'Su' END, '720', 'SU', 'ENERJI.SU',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.ENERJI'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ENERJI.SU');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Doğalgaz') THEN 'Doğalgaz (varsayılan)' ELSE 'Doğalgaz' END, '720', 'DOGALGAZ', 'ENERJI.DOGALGAZ',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.ENERJI'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ENERJI.DOGALGAZ');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='İnternet/telefon') THEN 'İnternet/telefon (varsayılan)' ELSE 'İnternet/telefon' END, '750', NULL, 'ENERJI.INTERNET',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.ENERJI'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ENERJI.INTERNET');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yakıt') THEN 'Yakıt (varsayılan)' ELSE 'Yakıt' END, '721', 'YAKIT', 'ENERJI.YAKIT',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.ENERJI'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='ENERJI.YAKIT');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Asansör bakımı') THEN 'Asansör bakımı (varsayılan)' ELSE 'Asansör bakımı' END, '730', NULL, 'BAKIM.ASANSOR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.ASANSOR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Jeneratör') THEN 'Jeneratör (varsayılan)' ELSE 'Jeneratör' END, '730', NULL, 'BAKIM.JENERATOR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.JENERATOR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Hidrofor/pompa') THEN 'Hidrofor/pompa (varsayılan)' ELSE 'Hidrofor/pompa' END, '730', NULL, 'BAKIM.HIDROFOR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.HIDROFOR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yangın sistemi') THEN 'Yangın sistemi (varsayılan)' ELSE 'Yangın sistemi' END, '730', NULL, 'BAKIM.YANGIN',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.YANGIN');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Boya/badana') THEN 'Boya/badana (varsayılan)' ELSE 'Boya/badana' END, '730', NULL, 'BAKIM.BOYA',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.BOYA');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Tesisat') THEN 'Tesisat (varsayılan)' ELSE 'Tesisat' END, '730', NULL, 'BAKIM.TESISAT',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 60, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.TESISAT');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Çatı/cephe') THEN 'Çatı/cephe (varsayılan)' ELSE 'Çatı/cephe' END, '730', NULL, 'BAKIM.CATI_CEPHE',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 70, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.CATI_CEPHE');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Genel bakım') THEN 'Genel bakım (varsayılan)' ELSE 'Genel bakım' END, '730', NULL, 'BAKIM.GENEL',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.BAKIM'), 80, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='BAKIM.GENEL');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Temizlik') THEN 'Temizlik (varsayılan)' ELSE 'Temizlik' END, '731', NULL, 'HIZMET.TEMIZLIK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.HIZMET'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='HIZMET.TEMIZLIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Güvenlik') THEN 'Güvenlik (varsayılan)' ELSE 'Güvenlik' END, '731', NULL, 'HIZMET.GUVENLIK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.HIZMET'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='HIZMET.GUVENLIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Peyzaj/bahçe') THEN 'Peyzaj/bahçe (varsayılan)' ELSE 'Peyzaj/bahçe' END, '731', NULL, 'HIZMET.PEYZAJ',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.HIZMET'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='HIZMET.PEYZAJ');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='İlaçlama') THEN 'İlaçlama (varsayılan)' ELSE 'İlaçlama' END, '731', NULL, 'HIZMET.ILACLAMA',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.HIZMET'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='HIZMET.ILACLAMA');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Çöp/atık') THEN 'Çöp/atık (varsayılan)' ELSE 'Çöp/atık' END, '731', NULL, 'HIZMET.COP',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.HIZMET'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='HIZMET.COP');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Bina sigortası') THEN 'Bina sigortası (varsayılan)' ELSE 'Bina sigortası' END, '740', NULL, 'SIGORTA.BINA',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.SIGORTA'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='SIGORTA.BINA');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Asansör sigortası') THEN 'Asansör sigortası (varsayılan)' ELSE 'Asansör sigortası' END, '740', NULL, 'SIGORTA.ASANSOR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.SIGORTA'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='SIGORTA.ASANSOR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Emlak vergisi') THEN 'Emlak vergisi (varsayılan)' ELSE 'Emlak vergisi' END, '760', NULL, 'SIGORTA.EMLAK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.SIGORTA'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='SIGORTA.EMLAK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Diğer harç') THEN 'Diğer harç (varsayılan)' ELSE 'Diğer harç' END, '760', NULL, 'SIGORTA.HARC',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.SIGORTA'), 40, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='SIGORTA.HARC');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Vergi (genel)') THEN 'Vergi (genel) (varsayılan)' ELSE 'Vergi (genel)' END, '760', NULL, 'SIGORTA.VERGI',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.SIGORTA'), 50, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='SIGORTA.VERGI');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Mali müşavir') THEN 'Mali müşavir (varsayılan)' ELSE 'Mali müşavir' END, '750', NULL, 'DANISMANLIK.MALI_MUSAVIR',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.DANISMANLIK'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='DANISMANLIK.MALI_MUSAVIR');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Avukat') THEN 'Avukat (varsayılan)' ELSE 'Avukat' END, '750', NULL, 'DANISMANLIK.AVUKAT',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.DANISMANLIK'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='DANISMANLIK.AVUKAT');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Bilirkişi/ekspertiz') THEN 'Bilirkişi/ekspertiz (varsayılan)' ELSE 'Bilirkişi/ekspertiz' END, '750', NULL, 'DANISMANLIK.BILIRKISI',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.DANISMANLIK'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='DANISMANLIK.BILIRKISI');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Temizlik malzemesi') THEN 'Temizlik malzemesi (varsayılan)' ELSE 'Temizlik malzemesi' END, '731', NULL, 'MALZEME.TEMIZLIK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.MALZEME'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='MALZEME.TEMIZLIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Elektrik malzemesi') THEN 'Elektrik malzemesi (varsayılan)' ELSE 'Elektrik malzemesi' END, '730', NULL, 'MALZEME.ELEKTRIK',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.MALZEME'), 20, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='MALZEME.ELEKTRIK');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Hırdavat') THEN 'Hırdavat (varsayılan)' ELSE 'Hırdavat' END, '730', NULL, 'MALZEME.HIRDAVAT',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.MALZEME'), 30, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='MALZEME.HIRDAVAT');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu","kod","ustGrupId","sira","aktif")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", CASE WHEN EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Diğer giderler') THEN 'Diğer giderler (varsayılan)' ELSE 'Diğer giderler' END, '770', 'DIGER', 'DIGER.DIGER',
  (SELECT m."id" FROM "GiderGrubu" m WHERE m."siteId"=s."id" AND m."kod"='ANA.DIGER'), 10, 1 FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."kod"='DIGER.DIGER');

