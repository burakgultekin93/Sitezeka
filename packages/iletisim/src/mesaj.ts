// Alıcı başına mesaj üretimi (saf). Her alıcıya yalnız KENDİ verisi (K2): metne başka alıcı/daire girmez.
import { IletisimHatasi, ParametreHatasi } from "./hata";
import { kanaladaGonderilebilir } from "./kitle";
import { bilinmeyenParametreler, parametreDoldur, type ParametreVeri } from "./parametre";
import { smsSay, turkceSadelestir, type SmsSayim } from "./sms";
import type { Alici, AtlananAlici, Kanal } from "./tipler";

/** Mesajlarda "TL" (₺ GSM-7 dışıdır; SMS'i gereksiz UCS-2 yapmasın). */
export const tlMetin = (kurus: number): string => {
  const neg = kurus < 0;
  const k = Math.abs(kurus);
  return `${neg ? "-" : ""}${Math.trunc(k / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(k % 100).padStart(2, "0")} TL`;
};

/** Site/dönem düzeyi ortak değerler (alıcıya bağlı olmayanlar). */
export type OrtakVeri = ParametreVeri;

export interface Mesaj {
  alici: Alici;
  konu?: string;
  metin: string;
  /** SMS kanalında sayım; e-postada undefined. */
  sms?: SmsSayim;
  /** SMS kredisi (e-posta 0). */
  kredi: number;
}

export interface MesajUretimi {
  mesajlar: Mesaj[];
  atlananlar: AtlananAlici[];
  toplamKredi: number;
}

/** Alıcıdan türeyen parametreler. */
export function aliciVerisi(a: Alici): ParametreVeri {
  const kod = a.daireler.map((d) => d.daireKod).join(", ");
  return {
    ad: a.ad,
    daire: kod,
    borc: a.borcKurus > 0 ? tlMetin(a.borcKurus) : undefined,
    anapara: a.anaparaKurus > 0 ? tlMetin(a.anaparaKurus) : undefined,
    tazminat: tlMetin(a.tazminatKurus),
    ...(a.rol === "MALIK" ? { malik_ad: a.ad } : {}),
    ...(a.kiraciAd ? { kiraci_ad: a.kiraciAd } : {}),
  };
}

export interface MesajSecenek {
  kanal: Kanal;
  /** e-posta konu şablonu */
  konu?: string;
  /** Türkçe karakterleri sadeleştir (yalnız SMS; varsayılan kapalı). */
  sadelestir?: boolean;
  /** Alıcıya özgü ek parametreler (ör. davet_kodu). */
  aliciEk?: (a: Alici) => ParametreVeri;
}

/**
 * Şablonu her uygun alıcı için doldurur. Bilinmeyen parametre = hata (hiç üretilmez);
 * verisi eksik alıcı (ör. borç yok) "atlandı: gerekçe" listesine gider.
 */
export function mesajlariUret(govde: string, alicilar: Alici[], ortak: OrtakVeri, secenek: MesajSecenek): MesajUretimi {
  const bil = bilinmeyenParametreler(govde).concat(secenek.konu ? bilinmeyenParametreler(secenek.konu) : []);
  if (bil.length) throw new ParametreHatasi(`Bilinmeyen parametre: ${bil.map((p) => `{${p}}`).join(", ")}`, [], bil);
  if (!govde.trim()) throw new IletisimHatasi("Mesaj metni boş olamaz.");
  const { uygun, atlanan } = kanaladaGonderilebilir(alicilar, secenek.kanal);
  const mesajlar: Mesaj[] = [];
  const atlananlar = [...atlanan];
  for (const a of uygun) {
    const veri = { ...ortak, ...aliciVerisi(a), ...(secenek.aliciEk?.(a) ?? {}) };
    try {
      let metin = parametreDoldur(govde, veri);
      const konu = secenek.konu ? parametreDoldur(secenek.konu, veri) : undefined;
      if (secenek.kanal === "SMS") {
        if (secenek.sadelestir) metin = turkceSadelestir(metin);
        const sms = smsSay(metin);
        mesajlar.push({ alici: a, metin, sms, kredi: sms.parca });
      } else {
        mesajlar.push({ alici: a, konu, metin, kredi: 0 });
      }
    } catch (e) {
      if (!(e instanceof ParametreHatasi)) throw e;
      const neden = e.eksik.includes("borc") || e.eksik.includes("anapara") ? "borç yok" : `eksik veri: ${e.eksik.join(", ")}`;
      atlananlar.push({ ad: a.ad, daireler: a.daireler.map((d) => d.daireKod), neden });
    }
  }
  return { mesajlar, atlananlar, toplamKredi: mesajlar.reduce((s, m) => s + m.kredi, 0) };
}

