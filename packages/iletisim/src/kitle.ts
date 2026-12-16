// Kitle seçimi (saf). Kurallar: spec §4/§6 K2 (kendi verisi), K3 (kiracı borcu yalnız malike), K8 (tercih YOK atlanır).
import { IletisimHatasi } from "./hata";
import type { Alici, AliciDaire, AtlananAlici, Kanal, KisiBilgi, KitleDaire, KitleFiltre } from "./tipler";

/** Telefonu yalnız rakama indirir; 90 / 0 ön ekini atar, son 10 hane. Geçersizse null. */
export function telefonNormalle(t: string | null | undefined): string | null {
  if (!t) return null;
  let d = t.replace(/\D/g, "");
  if (d.startsWith("90") && d.length === 12) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  return d.length === 10 ? d : null;
}
export const epostaGecerli = (e: string | null | undefined): boolean => !!e && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** `05xx xxx 12 34` biçiminde maskeler. */
export function telefonMaskele(t: string | null | undefined): string {
  const n = telefonNormalle(t);
  if (!n) return "—";
  return `05xx xxx ${n.slice(6, 8)} ${n.slice(8, 10)}`;
}
/** `k***@ornek.test` */
export function epostaMaskele(e: string | null | undefined): string {
  if (!epostaGecerli(e)) return "—";
  const [yerel, alan] = e!.trim().split("@") as [string, string];
  return `${yerel[0]}***@${alan}`;
}

const anahtarOf = (k: KisiBilgi): string => {
  const t = telefonNormalle(k.telefon);
  if (t) return `T:${t}`;
  if (epostaGecerli(k.eposta)) return `E:${k.eposta!.trim().toLowerCase()}`;
  return `K:${k.kisiId}`;
};

function aliciUret(k: KisiBilgi, rol: "MALIK" | "KIRACI", d: AliciDaire, ek: { kiraciAd?: string } = {}): Alici {
  return {
    anahtar: anahtarOf(k), kisiId: k.kisiId, ad: k.ad, rol, telefon: k.telefon ?? null, eposta: k.eposta ?? null,
    tercih: k.tercih ?? "IKISI", daireler: [d], borcKurus: d.borcKurus, anaparaKurus: d.anaparaKurus, tazminatKurus: d.tazminatKurus, ...ek,
  };
}

const YAS_DILIMLERI = ["GELMEMIS", "0-30", "31-60", "61-90", "90+"];

/** Filtreye uyan daireler için alıcı listesi. birlestir: aynı anahtar (telefon/e-posta) tek alıcı, daireler ve tutarlar toplanır. */
export function kitleSec(filtre: KitleFiltre, daireler: KitleDaire[], secenek: { birlestir?: boolean } = {}): Alici[] {
  const f = filtre;
  let ham: Alici[] = [];
  const malikAlici = (d: KitleDaire): Alici | null =>
    d.malik ? aliciUret(d.malik, "MALIK", { daireKod: d.daireKod, borcKurus: d.borcKurus, anaparaKurus: d.anaparaKurus, tazminatKurus: d.tazminatKurus }) : null;

  switch (f.tur) {
    case "TUMU":
      for (const d of daireler) {
        const m = malikAlici(d);
        if (m) ham.push(m);
        if (d.kiraci) ham.push(aliciUret(d.kiraci, "KIRACI", { daireKod: d.daireKod, borcKurus: d.kiraciBorcKurus, anaparaKurus: d.kiraciBorcKurus, tazminatKurus: 0 }));
      }
      break;
    case "BLOK": {
      const bl = new Set((f.bloklar ?? []).map((b) => b.replace(/ Blok$/, "").toUpperCase()));
      if (bl.size === 0) throw new IletisimHatasi("Blok seçilmedi.");
      for (const d of daireler.filter((x) => bl.has(x.blok.toUpperCase()))) {
        const m = malikAlici(d);
        if (m) ham.push(m);
      }
      break;
    }
    case "BORCLULAR": {
      const min = Math.max(1, f.minBorcKurus ?? 1);
      for (const d of daireler.filter((x) => x.borcKurus >= min)) {
        const m = malikAlici(d);
        if (m) ham.push(m);
      }
      break;
    }
    case "YAS_DILIMI": {
      const hedef = new Set(f.dilimler ?? []);
      if (hedef.size === 0) throw new IletisimHatasi("Yaşlandırma dilimi seçilmedi.");
      for (const k of hedef) if (!YAS_DILIMLERI.includes(k)) throw new IletisimHatasi(`Geçersiz yaşlandırma dilimi: ${k}`);
      for (const d of daireler.filter((x) => x.borcKurus > 0 && x.yasDilimleri.some((y) => hedef.has(y)))) {
        const m = malikAlici(d);
        if (m) ham.push(m);
      }
      break;
    }
    case "KIRACILAR":
      for (const d of daireler) if (d.kiraci) ham.push(aliciUret(d.kiraci, "KIRACI", { daireKod: d.daireKod, borcKurus: d.kiraciBorcKurus, anaparaKurus: d.kiraciBorcKurus, tazminatKurus: 0 }));
      break;
    case "MALIKLER":
      for (const d of daireler) {
        const m = malikAlici(d);
        if (m) ham.push(m);
      }
      break;
    case "KIRACI_BORCLU_MALIKLER":
      for (const d of daireler.filter((x) => x.kiraci && x.kiraciBorcKurus > 0 && x.malik)) {
        ham.push(aliciUret(d.malik!, "MALIK", { daireKod: d.daireKod, borcKurus: d.kiraciBorcKurus, anaparaKurus: d.kiraciBorcKurus, tazminatKurus: 0 }, { kiraciAd: d.kiraci!.ad }));
      }
      break;
    case "SECILI": {
      if (!Array.isArray(f.kisiler) || f.kisiler.length === 0) throw new IletisimHatasi("Kişi seçilmedi.");
      const hedef = new Set(f.kisiler.map((k) => `${k.rol}|${k.kisiId}`));
      for (const d of daireler) {
        if (d.malik && hedef.has(`MALIK|${d.malik.kisiId}`)) { const m = malikAlici(d); if (m) ham.push(m); }
        if (d.kiraci && hedef.has(`KIRACI|${d.kiraci.kisiId}`)) ham.push(aliciUret(d.kiraci, "KIRACI", { daireKod: d.daireKod, borcKurus: d.kiraciBorcKurus, anaparaKurus: d.kiraciBorcKurus, tazminatKurus: 0 }));
      }
      break;
    }
    default:
      throw new IletisimHatasi(`Bilinmeyen kitle türü: ${String((f as { tur?: string }).tur)}`);
  }

  if (!secenek.birlestir) return ham;
  const harita = new Map<string, Alici>();
  for (const a of ham) {
    const k = `${a.rol}|${a.anahtar}`; // malik ile kiracıyı karıştırma (K3)
    const var_ = harita.get(k);
    if (!var_) {
      harita.set(k, { ...a, daireler: [...a.daireler] });
      continue;
    }
    var_.daireler.push(...a.daireler);
    var_.borcKurus += a.borcKurus;
    var_.anaparaKurus += a.anaparaKurus;
    var_.tazminatKurus += a.tazminatKurus;
    if (a.kiraciAd && !var_.kiraciAd?.includes(a.kiraciAd)) var_.kiraciAd = [var_.kiraciAd, a.kiraciAd].filter(Boolean).join(", ");
  }
  ham = [...harita.values()];
  return ham;
}

/** Kanal için ulaşılabilir alıcılar; ulaşılamayanlar neden ile atlananlara gider (tercih YOK, telefon/e-posta yok). */
export function kanaladaGonderilebilir(alicilar: Alici[], kanal: Kanal): { uygun: Alici[]; atlanan: AtlananAlici[] } {
  const uygun: Alici[] = [];
  const atlanan: AtlananAlici[] = [];
  for (const a of alicilar) {
    const daireler = a.daireler.map((d) => d.daireKod);
    let neden: string | null = null;
    if (a.tercih === "YOK") neden = "iletişim izni yok";
    else if (kanal === "SMS" && a.tercih === "EPOSTA") neden = "yalnız e-posta tercih etmiş";
    else if (kanal === "EPOSTA" && a.tercih === "SMS") neden = "yalnız SMS tercih etmiş";
    else if (kanal === "SMS" && !telefonNormalle(a.telefon)) neden = "telefon yok/geçersiz";
    else if (kanal === "EPOSTA" && !epostaGecerli(a.eposta)) neden = "e-posta yok/geçersiz";
    if (neden) atlanan.push({ ad: a.ad, daireler, neden });
    else uygun.push(a);
  }
  return { uygun, atlanan };
}
