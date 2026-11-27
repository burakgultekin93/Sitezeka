import { normalize, tokenlar } from "./normalize.js";
import type { AcikTahakkuk, Baglam, EkstreSatiri } from "./tipler.js";

/**
 * LLM'e gidecek açıklamayı maskeler (KVKK, ONAY-05=A): kişi adları, IBAN, TCKN,
 * telefon, e-posta ve referans numaraları çıkarılır. Daire kodu ve ay/kalem kelimeleri kalır.
 */
export function maskele(aciklama: string, baglam: Baglam): string {
  let s = aciklama;
  s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, " [EPOSTA] ");
  s = s.replace(/\bTR\s?\d{2}(?:\s?[0-9A-Za-z]{4}){3,7}(?:\s?\d{1,2})?\b/gi, " [IBAN] ");
  s = s.replace(/(?<!\d)(?:\+?90\s?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g, " [TEL] ");
  s = s.replace(/(?<!\d)\d{11}(?!\d)/g, " [TCKN] ");
  s = s.replace(/(?<!\d)\d{5,}(?!\d)/g, " [REF] ");
  let n = normalize(s.replace(/\[(EPOSTA|IBAN|TEL|TCKN|REF)\]/g, (m) => ` ZZ${m.slice(1, -1)}ZZ `));
  n = n.replace(/\bZZ(EPOSTA|IBAN|TEL|TCKN|REF)ZZ\b/g, (_m, g: string) => `[${g}]`);
  const adlar = new Set<string>();
  for (const d of baglam.daireler) for (const k of d.kisiler) for (const t of [...tokenlar(k.ad), ...tokenlar(k.soyad)]) if (t.length >= 2) adlar.add(t);
  const parcalar = n.split(" ").map((t) => (adlar.has(t) ? "[AD]" : t));
  // "[AD] Y" gibi baş harf artığını da kapat
  const out: string[] = [];
  for (let i = 0; i < parcalar.length; i++) {
    const t = parcalar[i]!;
    if (t.length === 1 && /[A-Z]/.test(t) && parcalar[i - 1] === "[AD]") continue;
    if (t === "[AD]" && out[out.length - 1] === "[AD]") continue;
    out.push(t);
  }
  return out.join(" ");
}

export interface AiAdayDaire {
  kod: string;
  acikKalemler: Array<Pick<AcikTahakkuk, "kalem" | "donem" | "tutarKurus">>;
}

/** LLM'e gönderilen tek satır: isim YOK; yalnızca daire kodu, maskeli açıklama, tutar, tarih. */
export interface AiIstek {
  sira: number;
  tarih: string;
  maskeliAciklama: string;
  tutarKurus: number;
  adayDaireler: AiAdayDaire[];
}

export interface AiCevap {
  sira: number;
  /** null = eşleşme yok */
  daire: string | null;
  kalem?: string;
  donem?: string;
  /** 0-100 (motor yine de AI_GUVEN_TAVANI ile kırpar) */
  guven: number;
  neden: string;
}

export type AiIstemci = (istekler: AiIstek[]) => Promise<AiCevap[]>;

export function aiIstegiOlustur(satir: EkstreSatiri, baglam: Baglam, adaylar: string[]): AiIstek {
  return {
    sira: satir.sira,
    tarih: satir.tarih,
    maskeliAciklama: maskele(satir.aciklama, baglam),
    tutarKurus: satir.tutarKurus,
    adayDaireler: adaylar.map((kod) => ({
      kod,
      acikKalemler: baglam.acikTahakkuklar
        .filter((a) => a.daire === kod)
        .map(({ kalem, donem, tutarKurus }) => ({ kalem, donem, tutarKurus })),
    })),
  };
}
