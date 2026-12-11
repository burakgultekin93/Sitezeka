import { MuhasebeHatasi } from "./hata";
import type { Hesap } from "./tipler";

export const VARSAYILAN_HESAP_PLANI: readonly Hesap[] = [
  { kod: "100", ad: "Kasa (nakit)", tur: "AKTIF" },
  { kod: "102", ad: "Bankalar", tur: "AKTIF" },
  { kod: "120", ad: "Üye (Malik/Kiracı) cari hesapları", tur: "AKTIF" },
  { kod: "159", ad: "Verilen avanslar (tedarikçiye)", tur: "AKTIF" },
  { kod: "255", ad: "Demirbaşlar", tur: "AKTIF" },
  { kod: "320", ad: "Satıcılar (firma/tedarikçi cari)", tur: "PASIF" },
  { kod: "335", ad: "Personele borçlar", tur: "PASIF" },
  { kod: "340", ad: "Alınan avanslar (üye fazla ödeme/avans)", tur: "PASIF" },
  { kod: "341", ad: "İşletme avansı (üyelerden tahsil edilen, aidattan ayrı)", tur: "PASIF" },
  { kod: "360", ad: "Ödenecek vergi ve SGK", tur: "PASIF" },
  { kod: "380", ad: "Ertelenmiş gecikme tazminatı (tahsil edilince gelir olur; ONAY-65)", tur: "PASIF" },
  { kod: "500", ad: "Devir fonu (açılış karşılığı)", tur: "FON" },
  { kod: "590", ad: "Dönem gelir fazlası/açığı", tur: "FON" },
  { kod: "600", ad: "Aidat gelirleri", tur: "GELIR" },
  { kod: "601", ad: "Gider katılım payları", tur: "GELIR" },
  { kod: "602", ad: "Diğer gelirler (harici gelir)", tur: "GELIR" },
  { kod: "6021", ad: "Kira gelirleri (602 alt hesabı)", tur: "GELIR" },
  { kod: "6022", ad: "Reklam gelirleri (602 alt hesabı)", tur: "GELIR" },
  { kod: "6023", ad: "Faiz gelirleri (602 alt hesabı)", tur: "GELIR" },
  { kod: "603", ad: "Demirbaş ve ek bütçe katılım payları", tur: "GELIR" },
  { kod: "642", ad: "Gecikme tazminatı gelirleri", tur: "GELIR" },
  { kod: "710", ad: "Personel giderleri", tur: "GIDER" },
  { kod: "720", ad: "Enerji ve su giderleri", tur: "GIDER" },
  { kod: "721", ad: "Yakıt (ısınma) giderleri", tur: "GIDER" },
  { kod: "730", ad: "Bakım-onarım giderleri", tur: "GIDER" },
  { kod: "731", ad: "Temizlik, bahçe, güvenlik hizmetleri", tur: "GIDER" },
  { kod: "740", ad: "Sigorta giderleri", tur: "GIDER" },
  { kod: "750", ad: "Yönetim giderleri", tur: "GIDER" },
  { kod: "760", ad: "Vergi, harç ve aidatlar", tur: "GIDER" },
  { kod: "770", ad: "Diğer giderler", tur: "GIDER" },
  { kod: "780", ad: "Finansman giderleri", tur: "GIDER" },
  { kod: "799", ad: "Düzeltme/yuvarlama farkı", tur: "GIDER" },
];

const HARITA = new Map(VARSAYILAN_HESAP_PLANI.map((h) => [h.kod, h]));

export function hesapVarMi(kod: string, plan: readonly Hesap[] = VARSAYILAN_HESAP_PLANI): boolean {
  return plan === VARSAYILAN_HESAP_PLANI ? HARITA.has(kod) : plan.some((h) => h.kod === kod);
}

export function hesapAdi(kod: string): string {
  return HARITA.get(kod)?.ad ?? kod;
}

export function hesapTuru(kod: string): Hesap["tur"] | undefined {
  return HARITA.get(kod)?.tur;
}

/** Kalem -> gelir hesabı (spec §2). DEVIR gelir değildir. */
export function kalemHesabi(kalem: string): string {
  switch (kalem) {
    case "AIDAT":
      return "600";
    case "YAKIT":
    case "ELEKTRIK":
    case "SU":
    case "DOGALGAZ":
      return "601";
    case "DEMIRBAS":
    case "EK_BUTCE":
      return "603";
    case "DIGER":
    case "CEZAI_SART": // KI-1: kural ihlali bedeli (cezai şart) = diğer gelirler; aidat/gecikme tazminatından ayrı kalem kodu
      return "602";
    case "ISLETME_AVANSI": // P6-B: gelir değil, üyelerden alınan işletme avansı (pasif 341)
      return "341";
    default:
      throw new MuhasebeHatasi(`Kalem için gelir hesabı yok: ${kalem}`);
  }
}

/**
 * ONAY-66: harici gelir türü -> 602 alt hesabı. "Diğer" = 602'nin kendisidir (eski 602 kayıtları otomatik "diğer" sayılır, fişlere dokunulmaz).
 * Bilinmeyen/boş tür DIGER.
 */
export type HariciGelirTuruKodu = "KIRA" | "REKLAM" | "FAIZ" | "DIGER";
export const HARICI_GELIR_HESABI: Readonly<Record<HariciGelirTuruKodu, string>> = { KIRA: "6021", REKLAM: "6022", FAIZ: "6023", DIGER: "602" };
export function hariciGelirHesabi(tur?: string): string {
  return (HARICI_GELIR_HESABI as Record<string, string>)[tur ?? "DIGER"] ?? "602";
}
/** 602 ve alt hesapları (gelir toplamı kontrolleri için). */
export const DIGER_GELIR_HESAPLARI = ["602", "6021", "6022", "6023"] as const;

/** ONAY-65: tahsilde gelir olacak gecikme tazminatı için ertelenmiş hesap (pasif). */
export const ERTELENMIS_TAZMINAT_HESABI = "380";

/** Gider grubu -> gider hesabı (spec §2; kullanıcı düzenleyebilir, bu varsayılandır). */
export const GIDER_GRUBU_HESABI: Readonly<Record<string, string>> = {
  Personel: "710",
  Elektrik: "720",
  Su: "720",
  Doğalgaz: "720",
  Yakıt: "721",
  Asansör: "730",
  Bakım: "730",
  Temizlik: "731",
  Güvenlik: "731",
  Sigorta: "740",
  Yönetim: "750",
  Hukuk: "750",
  Vergi: "760",
  Diğer: "770",
  "Banka masrafı": "780",
};

/** ESKİ düz liste (GD-1 öncesi; yalnız 20261207160000 migration'ının/eski site simülasyonunun karşılığı). Yeni kurulum VARSAYILAN_GIDER_AGACI (gider-agaci.ts) kullanır. */
export const VARSAYILAN_GIDER_GRUPLARI: { ad: string; kalem?: "ELEKTRIK" | "SU" | "DOGALGAZ" | "YAKIT" | "DIGER" }[] = [
  { ad: "Personel" }, { ad: "Elektrik", kalem: "ELEKTRIK" }, { ad: "Su", kalem: "SU" }, { ad: "Doğalgaz", kalem: "DOGALGAZ" },
  { ad: "Yakıt", kalem: "YAKIT" }, { ad: "Asansör" }, { ad: "Bakım" }, { ad: "Temizlik" }, { ad: "Güvenlik" },
  { ad: "Sigorta" }, { ad: "Yönetim" }, { ad: "Vergi" }, { ad: "Diğer", kalem: "DIGER" }, { ad: "Banka masrafı" },
];

export function giderGrubuHesabi(grup: string): string {
  return GIDER_GRUBU_HESABI[grup] ?? "770";
}

/** K4: etiket zorunlulukları. */
export const KASA_HESAPLARI = ["100", "102"] as const;
export const CARI_ZORUNLU_HESAPLAR = ["120", "320", "335", "340", "159"] as const;
