# GD-1 Gider grup / alt grup ağacı + fatura türü = alt grup

## Karar
- Gider iki seviyeli sınıflanır: ana grup -> alt grup. `Gider.giderGrubuId` ve `Tedarikci.giderGrubuId` her zaman bir ALT grubu gösterir; ana grup `GiderGrubu.ustGrupId` ile türetilir.
- Fatura türü = gider alt grubu (tek sınıflandırma). Eski OCR/DEMO değerleri ELEKTRIK/SU/DOGALGAZ/DIGER sırasıyla `ENERJI.ELEKTRIK`, `ENERJI.SU`, `ENERJI.DOGALGAZ`, `DIGER.DIGER` alt grubuna eşlenir (geri uyum).
- Silme yok: yönetici kendi ana/alt grubunu ekler, yeniden adlandırır, pasifleştirir. Pasif alt grup yeni girişte seçilemez; eski kayıtlar görünmeye devam eder.
- Şema: `GiderGrubu.kod` (sabit anahtar, özel gruplarda null), `ustGrupId` (null = ana), `sira`, `aktif`. Ad sitede benzersiz kalır (`@@unique([siteId, ad])`), `@@unique([siteId, kod])`.
- Varsayılan ağaç tek kaynak: `packages/muhasebe/src/gider-agaci.ts` (9 ana grup; kurulum, demo seed ve migration `20261208170100_gd1_veri` bundan). Hesap kodu (7xx) alt grupta saklanır; özel alt grup ana grubun hesabını devralır (istenirse 7xx seçilir).

## Kabul kriterleri
1. Yeni kurulumda 9 ana grup + alt gruplar oluşur; her satırın 7xx hesabı hesap planında vardır.
2. Migration idempotenttir (ikinci çalıştırma değişiklik yapmaz), her siteId için çalışır; eski 14 grup id'si korunarak ilgili alt gruba eşlenir (kalem ve hesap kodu değişmez), mevcut gider/tedarikçi bağları bozulmaz; özel gruplar "Diğer" ana grubunun altına alınır.
3. Gider/tedarikçi/fatura yeni girişte yalnız aktif ALT grup (ve aktif ana grup) kabul eder; ana grup ya da pasif grup anlaşılır hatayla reddedilir. Düzeltme akışı (giderKaydetTx) bu denetimi atlar.
4. Ana grup eklemek ilk alt grupla birlikte olur; aynı ad (tr büyük/küçük duyarsız) reddedilir; en çok iki seviye.
5. Yeniden adlandırma, pasifleştirme, etkinleştirme: `gider.gir` izni, her biri `DenetimIzi` (önceki/sonraki), siteId filtreli.
6. Ödenecekler listesi ana grup (altındakilerin tümü) veya alt gruba göre süzülür; satırda ana grup görünür; pasif alt grup kullanan kayıt listede kalır.
7. Fatura ekranı iki seviyeli liste kullanır; DEMO/OCR eski tür alt gruba eşlenir; faturalar `giderGrubuId` ile kaydedilir, kalem alt grubun `kalemKodu`ndan (yoksa DIGER) gelir.
8. Mizan/defter dengeli; `prisma/kontrol.ts` K-A..K-I yeşil.

## Test
packages/muhasebe `gider-agaci.test.ts`, packages/fatura `gd1-tur.test.ts`, `scripts/gd1-duman.ts` (apps/web test zinciri), e2e `gd1.spec.ts`.
