# P6-B — Pim 6 canlı kullanım paketi (kabul kriterleri)

Durum: uygulandı (2026-12-08). Test: `apps/web` `pnpm test` (scripts/p6b-duman.ts) + `packages/*` vitest.

## 1) İkinci yönetici
- K1.1 Ayarlar → Kullanıcılar: rol listesinde "Yönetici"; ekleme ve rol atama çalışır. SAKIN buradan atanamaz.
- K1.2 Rol yalnız o site (KullaniciRol.siteId). Başka sitenin listesinde görünmez, başka siteden değiştirilemez ("bulunamadı"); jeton/çerezle başka siteye geçilemez.
- K1.3 Yönetici kendi rolünü değiştiremez / kendini pasifleştiremez. Sitede en az 1 AKTİF yönetici kalmalı (rol düşürme ve pasifleştirmede).
- K1.4 Her adım DenetimIzi (KULLANICI_EKLENDI, ROL_DEGISTI: "Yönetici rolü verildi" / "Yöneticilikten alındı").

## 2) m² başına aidat (yöntem M2_BIRIM)
- K2.1 Bölüm tutarı = oran(kuruş/m²) × Daire.m2, kuruşa ROUND_HALF_UP (`packages/hesap` m2BirimTutar/m2BirimDagit). "M2" (toplamı m²'ye böl) ayrı yöntem olarak kalır.
- K2.2 m²'si 0/boş bölüm varsa önizleme engel verir, bölüm kodları listelenir, uygulama reddedilir, hiçbir kayıt yazılmaz.
- K2.3 Örnek: 31 bölüm, Σm²=2523, 27,50 TL/m² => 69.382,50 TL (6.938.250 kuruş).

## 3) İşletme avansı (tür ISLETME_AVANSI; yeni KalemKodu, hesap 341)
- K3.1 Tek seferlik; tutar = N × aylık aidat (N: 1-24). Aylık aidat sabit tutar ya da m² başına; aylık bölüm tutarı önce kuruşa yuvarlanır, sonra N ile çarpılır (`avansTutari`). Vade tarihi seçilir.
- K3.2 Aidattan ayrı kalem; bakiye `bakiyeHesapla` kalem bazlı; mahsup sırasında kalem listesinde yok = sona.
- K3.3 Muhasebe: 120 B / 341 A (gelir değil; 28. hesap, migration mevcut sitelere ekler).
- K3.4 Gecikme tazminatı site ayarı `avansTazminat` (varsayılan false = işlemez). **Burak onayı: varsayılan uygulanmaz** (hesap varsayımı).
- K3.5 Bu turda YOK (sonraki aşama): avans iadesi, avansın aidata mahsubu, avans için otomatik plan. Düzeltme talebi ekranı avans kalemini henüz desteklemez (geri al kullanılır).

## 4) Genel kurul ayarları (SiteAyar)
- K4.1 `genelKurulPeriyot`: YILLIK (varsayılan) | IKI_YILLIK. Takvim: yeni periyot IKI_YILLIK (24 ay), şablon "Olağan genel kurul toplantısı" (YASAL, doğrulanmadı); ayar değişince mevcut yükümlülüğün periyodu güncellenir (iz yazılır).
- K4.2 `nisapModu` (yalnız TOPLANTI nisabı; karar nisabı değişmez): KANUNI (varsayılan) | SABIT_SAYI (en az n bölüm; arsa payı ölçütü aranmaz) | OZEL_ORAN (en az %y, sayı ve arsa payı ayrı ayrı). İkinci toplantıda nisap yine aranmaz.
- K4.3 Doğrulama: sayı 1..toplam bölüm, oran 1..100 tam sayı; kullanılmayan alan temizlenir.
- K4.4 Ekran: Ayarlar → "Genel kurul ayarları" kartı (/ayarlar/genel-kurul); sayı/oran ya da 2 yıl seçilince uyarı: "Yönetim planınızda yazılı olmalı. TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır."

## Açık sorular (Müdür/Burak/hukuk)
- SABIT_SAYI'da arsa payı ölçütünün düşmesi ve "en az" (≥) eşiği hukuk varsayımıdır; avukat onayı bekler.
- 2 yılda bir olağan toplantı kanunun yıllık öngörüsüyle çelişebilir; yalnız yönetim planı dayanağıyla önerilir.
