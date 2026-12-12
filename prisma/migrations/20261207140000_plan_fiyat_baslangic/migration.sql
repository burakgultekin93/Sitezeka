-- Plan/PlanFiyat başlangıç verisi (yalnız VERİ; şema değişmez). İDEMPOTENT: kayıt varsa hiçbir şey yapmaz, var olan fiyatı ezmez.
-- Rakamlar apps/web/src/lib/veri/ticari-tohum.ts ile birebir (ONAY-46). Yıllık = 10 aylık bedel. Tarih Prisma ile aynı biçimde (unix ms, integer).

INSERT INTO "Plan" ("kod","ad","aktif") SELECT 'PILOT','Pilot (ücretsiz)',0 WHERE NOT EXISTS (SELECT 1 FROM "Plan" WHERE "kod"='PILOT');
INSERT INTO "Plan" ("kod","ad","aktif") SELECT 'TEMEL','Temel',1 WHERE NOT EXISTS (SELECT 1 FROM "Plan" WHERE "kod"='TEMEL');
INSERT INTO "Plan" ("kod","ad","aktif") SELECT 'PROFESYONEL','Profesyonel',1 WHERE NOT EXISTS (SELECT 1 FROM "Plan" WHERE "kod"='PROFESYONEL');

INSERT INTO "PlanFiyat" ("id","planKodu","donem","daireBasiKurus","tabanKurus","kademeJson","gecerlilikBaslangic")
SELECT 'pf_temel_aylik_v1','TEMEL','AYLIK',1200,25000,'[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]',CAST(strftime('%s','now') AS INTEGER)*1000
WHERE NOT EXISTS (SELECT 1 FROM "PlanFiyat" WHERE "planKodu"='TEMEL' AND "donem"='AYLIK');
INSERT INTO "PlanFiyat" ("id","planKodu","donem","daireBasiKurus","tabanKurus","kademeJson","gecerlilikBaslangic")
SELECT 'pf_temel_yillik_v1','TEMEL','YILLIK',12000,250000,'[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]',CAST(strftime('%s','now') AS INTEGER)*1000
WHERE NOT EXISTS (SELECT 1 FROM "PlanFiyat" WHERE "planKodu"='TEMEL' AND "donem"='YILLIK');
INSERT INTO "PlanFiyat" ("id","planKodu","donem","daireBasiKurus","tabanKurus","kademeJson","gecerlilikBaslangic")
SELECT 'pf_profesyonel_aylik_v1','PROFESYONEL','AYLIK',1800,60000,'[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]',CAST(strftime('%s','now') AS INTEGER)*1000
WHERE NOT EXISTS (SELECT 1 FROM "PlanFiyat" WHERE "planKodu"='PROFESYONEL' AND "donem"='AYLIK');
INSERT INTO "PlanFiyat" ("id","planKodu","donem","daireBasiKurus","tabanKurus","kademeJson","gecerlilikBaslangic")
SELECT 'pf_profesyonel_yillik_v1','PROFESYONEL','YILLIK',18000,600000,'[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]',CAST(strftime('%s','now') AS INTEGER)*1000
WHERE NOT EXISTS (SELECT 1 FROM "PlanFiyat" WHERE "planKodu"='PROFESYONEL' AND "donem"='YILLIK');
