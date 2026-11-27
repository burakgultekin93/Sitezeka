# Burak'ın Onayını Bekleyenler

Format: `[ONAY-xx] Konu | Seçenekler | Müdür önerisi + neden | Etki | Son tarih | Burak kararı`

| ID | Konu | Seçenekler | Öneri | Etki | Son tarih | Karar |
|---|---|---|---|---|---|---|
| ONAY-01 | Ürün adı | SiteZeka / başka | Geçici olarak SiteZeka | Marka, alan adı | Demo öncesi | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-02 | Teknoloji yığını (CLAUDE.md) | Onay / değişiklik | Onay | Tüm kod | Aşama 1 öncesi | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-03 | Demo AI çağrıları için API anahtarı | Evet (birkaç $) / DEMO_MODE | DEMO_MODE + isteğe bağlı API | Maliyet | Aşama 2 | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-04 | Gecikme tazminatı hesap yöntemi | A) Gün bazlı kıst (aylık %5 ÷ 30 × gün) / B) Tam ay (BASIT_TAM_AY) / C) İkisi de, site ayarı | C, varsayılan A: KMK m.20 metni "ödemede geciktiği günler için aylık %5" diyor (güncel metinden DOĞRULANMADI). `hesap-motoru` skill'indeki HS-01 örneği 31.01→28.02 (28 gün) için tam 1 ay (50,00 ₺) veriyor; gün bazlıda sonuç 46,67 ₺ olur | Hesap motoru, test senaryoları | Aşama 1 öncesi (G-04) | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-05 | Pilotta kişisel veri (borç, ekstre) Claude API'ye gidecek mi | A) Maskeleyip gönder (daire kodu, isim yok) / B) Hiç gönderme, yalnızca sayısal özet / C) Türkiye'de barındırılan model | A: alan minimizasyonu + KVKK aydınlatma; demo zaten sahte veri + DEMO_MODE | KVKK, AI özellikleri | Pilot öncesi | A (Burak, 2026-11-28) |
| ONAY-06 | Varsayılan mahsup sırası (kısmi ödeme) | A) Önce en eski borç, kalem içinde önce tazminat (ESKI_BORC_ONCE + TAZMINAT_ONCE) / B) Önce anapara / C) Site ayarı, varsayılan A | C (varsayılan A): TBK m.100 okumasına en yakın; HS-13 bunu test ediyor. Tazminatın TBK anlamında "faiz" sayılıp sayılmadığı DOĞRULANMADI | Kalem bakiye, hesap motoru | G-12 öncesi | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-07 | Hesap ayrıntı varsayımları (tek paket) | Bölen 30 sabit · yuvarlama her dönem sonunda · B yönteminde yalnız tamamlanan ay · kuruş artığı daire sırasıyla (A-1 önce) · vade tatile denk gelirse kaydırma yok | Hepsini demo için onayla, avukata soru listesi olarak sakla (yan etki: 31 günlük ay %5,17) | Hesap motoru testleri | G-12 öncesi | ✅ Öneri gibi onaylandı (Burak, 2026-11-28) |
| ONAY-08 | Genel kurul .docx üretimi için yeni paket | A) `docx` (npm, MIT, ücretsiz, bağımlılıksız) / B) Paketsiz: HTML → yazdır/PDF / C) Şablon .docx + `docxtemplater` | A: saf JS, sunucu tarafında çalışır, Word'de düzenlenebilir çıktı; maliyet yok | G-29 | Aşama 2 (G-29 öncesi) | |
