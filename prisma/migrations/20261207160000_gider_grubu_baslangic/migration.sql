-- Varsayılan gider grupları (yalnız VERİ; şema değişmez). İDEMPOTENT: (siteId,ad) varsa dokunmaz. Pilot/kayıtla kurulmuş, demo seed'siz sitelerde grup yoktu -> gider girilemiyordu.

INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Personel', '710', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Personel');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Elektrik', '720', 'ELEKTRIK' FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Elektrik');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Su', '720', 'SU' FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Su');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Doğalgaz', '720', 'DOGALGAZ' FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Doğalgaz');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Yakıt', '721', 'YAKIT' FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yakıt');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Asansör', '730', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Asansör');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Bakım', '730', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Bakım');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Temizlik', '731', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Temizlik');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Güvenlik', '731', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Güvenlik');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Sigorta', '740', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Sigorta');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Yönetim', '750', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Yönetim');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Vergi', '760', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Vergi');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Diğer', '770', 'DIGER' FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Diğer');
INSERT INTO "GiderGrubu" ("id","siteId","ad","hesapKod","kalemKodu")
SELECT 'gg_'||lower(hex(randomblob(12))), s."id", 'Banka masrafı', '780', NULL FROM "Site" s
WHERE NOT EXISTS (SELECT 1 FROM "GiderGrubu" x WHERE x."siteId"=s."id" AND x."ad"='Banka masrafı');
