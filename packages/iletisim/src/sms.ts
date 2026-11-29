// SMS karakter / parça hesabı (spec K5). GSM-7: 160 (çok parçada 153); UCS-2 (Türkçe ş ğ ı İ ç vb.): 70 (çok parçada 67).
import { IletisimHatasi } from "./hata";

const GSM7_TEMEL =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM7_GENIS = "^{}\\[~]|€"; // her biri 2 birim sayılır
const TEMEL = new Set([...GSM7_TEMEL]);
const GENIS = new Set([...GSM7_GENIS]);

export type SmsKodlama = "GSM7" | "UCS2";
export interface SmsSayim {
  /** Kodlamaya göre birim sayısı (GSM-7: genişletilmiş karakter 2; UCS-2: UTF-16 birimi, emoji 2). */
  karakter: number;
  kodlama: SmsKodlama;
  parca: number;
  /** Mevcut son parçada kalan karakter hakkı. */
  kalanKarakter: number;
  /** Tek parça limiti ve çok parçalı parça limiti (önizleme metni için). */
  limitTek: number;
  limitParca: number;
}

export function smsSay(metin: string): SmsSayim {
  if (typeof metin !== "string" || metin.length === 0) throw new IletisimHatasi("Mesaj metni boş olamaz.");
  let gsm = true;
  let gsmBirim = 0;
  for (const c of metin) {
    if (TEMEL.has(c)) gsmBirim += 1;
    else if (GENIS.has(c)) gsmBirim += 2;
    else {
      gsm = false;
      break;
    }
  }
  const kodlama: SmsKodlama = gsm ? "GSM7" : "UCS2";
  const karakter = gsm ? gsmBirim : metin.length; // UCS-2: UTF-16 birimi (emoji = 2)
  const limitTek = gsm ? 160 : 70;
  const limitParca = gsm ? 153 : 67;
  const parca = karakter <= limitTek ? 1 : Math.ceil(karakter / limitParca);
  const kapasite = parca === 1 ? limitTek : parca * limitParca;
  return { karakter, kodlama, parca, kalanKarakter: kapasite - karakter, limitTek, limitParca };
}

/** İsteğe bağlı: Türkçe karakterleri sadeleştirir (yönetici seçer; varsayılan kapalı). */
export function turkceSadelestir(metin: string): string {
  const h: Record<string, string> = { ş: "s", Ş: "S", ğ: "g", Ğ: "G", ı: "i", İ: "I", ç: "c", Ç: "C" };
  return metin.replace(/[şŞğĞıİçÇ]/g, (c) => h[c]!);
}
