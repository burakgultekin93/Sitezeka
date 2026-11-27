import { ayEkle, tarihCoz, tarihKarsilastir } from "./tarih.js";
import { DUSUK_GUVEN_ESIGI, FATURA_ALANLARI, type FaturaAlani, type FaturaTaslagi, type MevcutFatura, type Uyari } from "./tipler.js";

const norm = (s: string): string => s.trim().toLocaleUpperCase("tr-TR").replace(/[\s.-]+/g, "");

function alanDegeri(f: FaturaTaslagi, a: FaturaAlani): unknown {
  switch (a) {
    case "tedarikci": return f.tedarikci;
    case "faturaTuru": return f.faturaTuru;
    case "donem": return f.donemBaslangic && f.donemBitis;
    case "sonOdemeTarihi": return f.sonOdemeTarihi;
    case "tutar": return f.tutarKurus;
    case "aboneNo": return f.aboneNo;
  }
}

/**
 * Fatura taslağının iş kuralı denetimi. Kaydı değiştirmez; yalnızca uyarı listesi döner.
 * Kurallar: tutar > 0; son ödeme >= dönem bitişi; dönem <= 3 ay; aynı abone+dönem mükerrer; güven < 80.
 */
export function faturaDogrula(f: FaturaTaslagi, mevcutlar: MevcutFatura[] = []): Uyari[] {
  const u: Uyari[] = [];

  if (f.tutarKurus === null) u.push({ kod: "EKSIK_ALAN", alan: "tutar", seviye: "HATA", mesaj: "Tutar okunamadı; elle girin." });
  else if (!Number.isSafeInteger(f.tutarKurus) || f.tutarKurus <= 0)
    u.push({ kod: "TUTAR_GECERSIZ", alan: "tutar", seviye: "HATA", mesaj: "Tutar sıfırdan büyük, kuruş cinsinden tamsayı olmalı." });

  const bas = f.donemBaslangic, bit = f.donemBitis, son = f.sonOdemeTarihi;
  let donemGecerli = false;
  if (bas === null || bit === null) {
    u.push({ kod: "EKSIK_ALAN", alan: "donem", seviye: "HATA", mesaj: "Fatura dönemi okunamadı; elle girin." });
  } else if (!tarihCoz(bas) || !tarihCoz(bit) || tarihKarsilastir(bas, bit) > 0) {
    u.push({ kod: "DONEM_GECERSIZ", alan: "donem", seviye: "HATA", mesaj: "Dönem tarihleri geçersiz ya da başlangıç bitişten sonra." });
  } else {
    donemGecerli = true;
    // 3 aylık sınır: başlangıç 1 Oca ise bitiş en geç 31 Mar (ayEkle(bas,3) - 1 gün) kabul edilir; pratikte bitiş <= bas+3ay.
    if (tarihKarsilastir(bit, ayEkle(bas, 3)) > 0)
      u.push({ kod: "DONEM_UZUN", alan: "donem", seviye: "UYARI", mesaj: "Fatura dönemi 3 aydan uzun; dönem tarihlerini kontrol edin." });
  }

  if (son === null) u.push({ kod: "EKSIK_ALAN", alan: "sonOdemeTarihi", seviye: "UYARI", mesaj: "Son ödeme tarihi okunamadı." });
  else if (!tarihCoz(son)) u.push({ kod: "SON_ODEME_ERKEN", alan: "sonOdemeTarihi", seviye: "HATA", mesaj: "Son ödeme tarihi geçersiz." });
  else if (donemGecerli && bit !== null && tarihKarsilastir(son, bit) < 0)
    u.push({ kod: "SON_ODEME_ERKEN", alan: "sonOdemeTarihi", seviye: "HATA", mesaj: "Son ödeme tarihi dönem bitişinden önce olamaz." });

  if (donemGecerli && bas !== null && bit !== null) {
    const abone = f.aboneNo ? norm(f.aboneNo) : null;
    const ted = f.tedarikci ? norm(f.tedarikci) : null;
    for (const m of mevcutlar) {
      if (m.donemBaslangic !== bas || m.donemBitis !== bit) continue;
      const mAbone = m.aboneNo ? norm(m.aboneNo) : null;
      const ayniKimlik = abone && mAbone ? abone === mAbone : ted !== null && m.tedarikci != null && norm(m.tedarikci) === ted;
      if (ayniKimlik) {
        u.push({ kod: "MUKERRER", seviye: "UYARI", mesaj: "Aynı abone ve dönem için fatura daha önce girilmiş; mükerrer olabilir." });
        break;
      }
    }
  }

  for (const a of FATURA_ALANLARI) {
    const g = f.alanGuven[a];
    if (g !== undefined && alanDegeri(f, a) != null && g < DUSUK_GUVEN_ESIGI)
      u.push({ kod: "DUSUK_GUVEN", alan: a, seviye: "UYARI", mesaj: `"${a}" alanı düşük güvenle okundu (%${g}); kontrol edin.` });
  }
  return u;
}
