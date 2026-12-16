// "Bu dönem neden gider arttı?" — KURAL TABANLI açıklama (AI yok). Her sayı girdideki fişlerden türer.
import { hesapAdi, hesapTuru } from "../hesap-plani";
import type { Fis } from "../tipler";
import { hesapNetleri, icinde, tlYaz, yuzdeDegisim, yuzdeYaz, type TamDonem } from "./ortak";

/** Bir grubun katkısı sayılması için mutlak fark eşiği (kuruş) ve yüzde eşiği. */
export const ESIK_KURUS = 10_000; // 100 ₺
export const ESIK_YUZDE = 10;

/** Mevsimsel not kural tablosu: grup hesap kodu -> ayların listesi -> not. */
const MEVSIM: { hesapKod: string; aylar: number[]; not: string }[] = [
  { hesapKod: "721", aylar: [11, 12, 1, 2, 3], not: "ısınma sezonu (mevsimsel)" },
  { hesapKod: "720", aylar: [12, 1, 2], not: "kış dönemi enerji tüketimi (mevsimsel)" },
];

export interface GiderKatki {
  hesapKod: string;
  grup: string;
  oncekiKurus: number;
  simdiKurus: number;
  farkKurus: number;
  yuzde: number | null;
  enBuyukKalem?: { tedarikci: string; belgeNo: string; tutarKurus: number };
  tekSeferlik: boolean;
  mevsimNotu?: string;
}
export interface GiderAciklamasi {
  oncekiToplamKurus: number;
  simdiToplamKurus: number;
  farkKurus: number;
  yuzde: number | null;
  yon: "ARTTI" | "AZALDI" | "DEGISMEDI";
  katkilar: GiderKatki[];
  metin: string[];
}

const giderToplam = (m: Map<string, number>) => [...m].filter(([k]) => hesapTuru(k) === "GIDER").reduce((s, [, v]) => s + v, 0);

export function giderArtisAciklamasi(fisler: Fis[], donem: TamDonem, onceki: TamDonem, enFazla = 3): GiderAciklamasi {
  const simdi = hesapNetleri(fisler, donem);
  const once = hesapNetleri(fisler, onceki);
  const st = giderToplam(simdi), ot = giderToplam(once);
  const fark = st - ot;
  const yuzde = yuzdeDegisim(st, ot);
  const yon = fark > 0 ? "ARTTI" : fark < 0 ? "AZALDI" : "DEGISMEDI";
  const isaret = fark >= 0 ? 1 : -1;

  if (st === 0 && ot === 0)
    return { oncekiToplamKurus: 0, simdiToplamKurus: 0, farkKurus: 0, yuzde: null, yon: "DEGISMEDI", katkilar: [], metin: ["Bu dönemde ve önceki dönemde gider kaydı yok."] };

  const kodlar = [...new Set([...simdi.keys(), ...once.keys()])].filter((k) => hesapTuru(k) === "GIDER");
  const aday: GiderKatki[] = kodlar.map((kod) => {
    const s = simdi.get(kod) ?? 0, o = once.get(kod) ?? 0;
    return { hesapKod: kod, grup: hesapAdi(kod), oncekiKurus: o, simdiKurus: s, farkKurus: s - o, yuzde: yuzdeDegisim(s, o), tekSeferlik: false };
  });
  const uygun = aday
    .filter((x) => x.farkKurus * isaret > 0 && Math.abs(x.farkKurus) >= ESIK_KURUS && (x.yuzde === null || Math.abs(x.yuzde) >= ESIK_YUZDE))
    .sort((a, b) => Math.abs(b.farkKurus) - Math.abs(a.farkKurus) || (a.hesapKod < b.hesapKod ? -1 : 1))
    .slice(0, enFazla);

  const ay = +donem.bitis.slice(5, 7);
  for (const k of uygun) {
    // En büyük tek fatura (dönemdeki GIDER_TAHAKKUK satırı) ve tek seferlik etiketi
    let enBuyuk: GiderKatki["enBuyukKalem"];
    for (const f of fisler) {
      if (f.tur !== "GIDER_TAHAKKUK" || f.durum === "TERS" || !icinde(f.tarih, donem)) continue;
      const t = f.satirlar.filter((s) => s.hesapKod === k.hesapKod).reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
      if (t > (enBuyuk?.tutarKurus ?? 0)) enBuyuk = { tedarikci: f.karsiTaraf ?? "", belgeNo: f.belgeNo ?? "", tutarKurus: t };
    }
    if (enBuyuk) {
      k.enBuyukKalem = enBuyuk;
      const oncedenVar = fisler.some((f) => f.tur === "GIDER_TAHAKKUK" && f.tarih < donem.baslangic && f.karsiTaraf === enBuyuk!.tedarikci && f.satirlar.some((s) => s.hesapKod === k.hesapKod));
      k.tekSeferlik = !oncedenVar && !!enBuyuk.tedarikci;
    }
    const ms = MEVSIM.find((x) => x.hesapKod === k.hesapKod && x.aylar.includes(ay));
    if (ms && isaret > 0) k.mevsimNotu = ms.not;
  }

  const metin: string[] = [];
  const fl = (n: number) => tlYaz(Math.abs(n));
  const yz = yuzde === null ? "" : `, ${yuzdeYaz(Math.abs(yuzde))}`;
  if (uygun.length === 0) {
    metin.push(`Gider önceki döneme göre belirgin değişim göstermedi (${tlYaz(ot)} → ${tlYaz(st)}${fark !== 0 ? `, ${fark > 0 ? "+" : "-"}${fl(fark)}${yz}` : ""}).`);
  } else {
    metin.push(`Gider önceki döneme göre ${yuzde === null ? "" : yuzdeYaz(Math.abs(yuzde)) + " "}${fark > 0 ? "arttı" : "azaldı"} (${tlYaz(ot)} → ${tlYaz(st)}, ${fark > 0 ? "+" : "-"}${fl(fark)}).`);
    for (const k of uygun) {
      let s = `${k.grup} gideri ${tlYaz(k.oncekiKurus)} → ${tlYaz(k.simdiKurus)} (${k.farkKurus > 0 ? "+" : "-"}${fl(k.farkKurus)}${k.yuzde === null ? ", önceki dönemde yok ya da çok küçüktü (ilk dönem)" : ", " + yuzdeYaz(Math.abs(k.yuzde))})`;
      if (k.enBuyukKalem) s += `; en büyük kalem: ${[k.enBuyukKalem.tedarikci, k.enBuyukKalem.belgeNo].filter(Boolean).join(" ")} ${tlYaz(k.enBuyukKalem.tutarKurus)}`;
      if (k.tekSeferlik) s += " — Tek seferlik olabilir";
      if (k.mevsimNotu) s += ` — ${k.mevsimNotu}`;
      metin.push(s + ".");
    }
  }
  return { oncekiToplamKurus: ot, simdiToplamKurus: st, farkKurus: fark, yuzde, yon, katkilar: uygun, metin };
}
