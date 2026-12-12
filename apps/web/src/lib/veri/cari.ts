// Cari listesi + ekstre (V2-S1; spec §4). Para kuruş Int. Salt okunur.
// Üye carisi: 120 (B-A) = cari borcu, 340 = avans. Tedarikçi/personel: 320/335 (A-B) = ödenecek.
import { cariEkstre as cariEkstreMotoru, type Fis, type EkstreSatiri } from "@sitezeka/muhasebe";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { aramaEslesir } from "@/lib/arama-normal";

const iso = (d: Date) => istanbulTarihi(d);

export type CariFiltreTur = "MALIK" | "KIRACI" | "TEDARIKCI";

export interface CariSatiri {
  cariId: string;
  tur: "MALIK" | "KIRACI" | "TEDARIKCI" | "PERSONEL";
  ad: string;
  daireId?: string; // "B-7" (daireleriGetir ile aynı kimlik)
  daireKod?: string;
  aktif: boolean;
  /** Üye: 120 bakiyesi (B-A, + = borçlu). Tedarikçi/personel: 320/335 (A-B, + = ödenecek). */
  bakiyeKurus: number;
  /** 340 avans bakiyesi (A-B). Tedarikçide 0. */
  avansKurus: number;
  /** Üye: bakiye - avans (+ = borçlu). Tedarikçi: bakiye. */
  netKurus: number;
  /** Üye: dairenin motor borcBakiyesi (bakiyeHesapla). Dairede tek cari/borçlu varsa bakiyeKurus ile birebir aynıdır; kiracı carisi varsa malik+kiracı toplamı ile aynıdır. */
  daireMotorBorcKurus?: number;
  /** K3 (RP-3b): dairenin "Borç"u = vadesi gelmiş anapara + tazminat (bakiyeHesapla.vadesiGelmisKurus). cari net (120 − 340) yalnız vadesi gelmiş ve fişi kesilmiş borcu içerir; Yaklaşan cari nete girmez (ONAY-24/25). */
  daireVadesiGelmisKurus?: number;
  /** K3: dairenin "Yaklaşan"ı = vadesi gelmemiş açık borç (bakiyeHesapla.yaklasanKurus). */
  daireYaklasanKurus?: number;
}

export interface CariListeFiltre {
  tur?: CariFiltreTur;
  arama?: string;
  sadeceBorclu?: boolean;
}

const TUR_ESLE = { UYE_MALIK: "MALIK", UYE_KIRACI: "KIRACI", TEDARIKCI: "TEDARIKCI", PERSONEL: "PERSONEL" } as const;

/** Prisma satırlarından saf Fis nesnesi (muhasebe paketi girdisi). */
export function fisDonustur(f: {
  id: string; siteId: string; no: number; tarih: Date; tur: string; aciklama: string; kaynakTur: string | null; kaynakId: string | null;
  belgeNo: string | null; karsiTaraf: string | null; durum: string; tersiOlanFisId: string | null;
  satirlar: { hesapKod: string; cariId: string | null; kasaHesapId: string | null; kalemKodu: string | null; borcKurus: number; alacakKurus: number; aciklama: string | null; sira: number }[];
}): Fis {
  return {
    id: f.id, siteId: f.siteId, no: f.no, tarih: iso(f.tarih), tur: f.tur as Fis["tur"], aciklama: f.aciklama,
    kaynakTur: f.kaynakTur ?? undefined, kaynakId: f.kaynakId ?? undefined, belgeNo: f.belgeNo ?? undefined, karsiTaraf: f.karsiTaraf ?? undefined,
    durum: f.durum as Fis["durum"], tersiOlanFisId: f.tersiOlanFisId ?? undefined,
    satirlar: [...f.satirlar].sort((a, b) => a.sira - b.sira).map((x) => ({
      hesapKod: x.hesapKod, cariId: x.cariId ?? undefined, kasaHesapId: x.kasaHesapId ?? undefined, kalemKodu: x.kalemKodu ?? undefined,
      borcKurus: x.borcKurus, alacakKurus: x.alacakKurus, aciklama: x.aciklama ?? undefined,
    })),
  };
}

export async function cariListesi(f: CariListeFiltre = {}): Promise<CariSatiri[]> {
  const site = await siteGetir();
  const siteId = site.id;
  const turler =
    f.tur === "MALIK" ? ["UYE_MALIK"] : f.tur === "KIRACI" ? ["UYE_KIRACI"] : f.tur === "TEDARIKCI" ? ["TEDARIKCI", "PERSONEL"] : undefined;
  const cariler = await db.cariHesap.findMany({
    where: { siteId, ...(turler ? { tur: { in: turler as ("UYE_MALIK" | "UYE_KIRACI" | "TEDARIKCI" | "PERSONEL")[] } } : {}) },
  });
  const daireler = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
  const kodOf = new Map(daireler.map((d) => [d.id, `${daireKodu(d.blok.ad, d.no)}`]));
  const gruplar = await db.yevmiyeSatir.groupBy({
    by: ["cariId", "hesapKod"],
    where: { siteId, cariId: { in: cariler.map((c) => c.id) } },
    _sum: { borcKurus: true, alacakKurus: true },
  });
  const b = new Map<string, { b: number; a: number }>();
  for (const g of gruplar) b.set(`${g.cariId}|${g.hesapKod}`, { b: g._sum.borcKurus ?? 0, a: g._sum.alacakKurus ?? 0 });
  const daireListesi = await daireleriGetir();
  const motor = new Map(daireListesi.map((d) => [d.id, d.defterBorcKurus])); // YK-B: defter 120 beklenen (yalnız vadesi gelmiş, fişi kesilmiş borç)
  const vadeBolum = new Map(daireListesi.map((d) => [d.id, { vg: d.bakiye.vadesiGelmisKurus, yk: d.bakiye.yaklasanKurus }]));

  let liste: CariSatiri[] = cariler.map((c) => {
    const tur = TUR_ESLE[c.tur];
    const daireKod = c.daireId ? kodOf.get(c.daireId) : undefined;
    if (c.tur === "UYE_MALIK" || c.tur === "UYE_KIRACI") {
      const x120 = b.get(`${c.id}|120`) ?? { b: 0, a: 0 };
      const x340 = b.get(`${c.id}|340`) ?? { b: 0, a: 0 };
      const bakiye = x120.b - x120.a;
      const avans = x340.a - x340.b;
      return {
        cariId: c.id, tur, ad: c.ad, daireId: daireKod, daireKod, aktif: c.aktif && !c.kapanis,
        bakiyeKurus: bakiye, avansKurus: avans, netKurus: bakiye - avans,
        daireMotorBorcKurus: daireKod ? motor.get(daireKod) : undefined,
        daireVadesiGelmisKurus: daireKod ? vadeBolum.get(daireKod)?.vg : undefined,
        daireYaklasanKurus: daireKod ? vadeBolum.get(daireKod)?.yk : undefined,
      };
    }
    const x = [b.get(`${c.id}|320`), b.get(`${c.id}|335`)].reduce((s, y) => s + ((y?.a ?? 0) - (y?.b ?? 0)), 0);
    return { cariId: c.id, tur, ad: c.ad, aktif: c.aktif, bakiyeKurus: x, avansKurus: 0, netKurus: x };
  });
  if (f.arama?.trim()) {
    const q = f.arama;
    liste = liste.filter((c) => aramaEslesir([c.ad, c.daireKod], q));
  }
  if (f.sadeceBorclu) liste = liste.filter((c) => c.netKurus > 0);
  const sira = { MALIK: 0, KIRACI: 1, TEDARIKCI: 2, PERSONEL: 3 } as const;
  const dairelerSirasi = (k?: string) => {
    if (!k) return [9, 0] as const;
    const [bl, no] = k.split("-");
    return [bl!.charCodeAt(0), Number(no)] as const;
  };
  return liste.sort((x, y) => {
    const a = dairelerSirasi(x.daireKod), c = dairelerSirasi(y.daireKod);
    return a[0] - c[0] || a[1] - c[1] || sira[x.tur] - sira[y.tur] || x.ad.localeCompare(y.ad, "tr");
  });
}

export interface EkstreDonem { baslangic?: string; bitis?: string }

export interface CariEkstreSonuc {
  cari: { cariId: string; tur: CariSatiri["tur"]; ad: string; daireKod?: string };
  donem: EkstreDonem;
  hesapTarihi: string;
  acilisBakiyeKurus: number;
  acilisYonu: "B" | "A" | "-";
  satirlar: EkstreSatiri[];
  toplamBorcKurus: number;
  toplamAlacakKurus: number;
  /** Kapanış = açılış + borç - alacak (120 + 340 satırlarının net'i; + = borçlu). Tedarikçide - = ödenecek. */
  kapanisBakiyeKurus: number;
  kapanisYonu: "B" | "A" | "-";
  /** 340 avans bakiyesi (bitişe kadar; A-B). */
  avansKurus: number;
  /** Üye cari ise dairenin güncel motor özeti (bakiyeHesapla; daire düzeyinde, hesap tarihi = bugün). Gecikme tazminatı dahil. */
  motor?: {
    daireKod: string; borcBakiyesiKurus: number; anaparaKurus: number; tazminatKalanKurus: number; alacakBakiyesiKurus: number;
    kalemler: { kalem: string; anaparaKurus: number; tazminatKurus: number; toplamKurus: number }[];
  };
}

export async function cariEkstre(cariId: string, donem: EkstreDonem = {}): Promise<CariEkstreSonuc> {
  const site = await siteGetir();
  const siteId = site.id;
  const cari = await db.cariHesap.findFirst({ where: { id: cariId, siteId } });
  if (!cari) throw new Error("Cari bulunamadı.");
  for (const t of [donem.baslangic, donem.bitis]) {
    if (t && (!/^\d{4}-\d{2}-\d{2}$/.test(t) || iso(new Date(`${t}T00:00:00Z`)) !== t)) throw new Error(`Geçersiz tarih: ${t}`);
  }
  if (donem.baslangic && donem.bitis && donem.baslangic > donem.bitis) throw new Error("Başlangıç tarihi bitişten sonra olamaz.");
  const rows = await db.yevmiyeFis.findMany({
    where: { siteId, satirlar: { some: { cariId } } },
    include: { satirlar: true },
    orderBy: [{ tarih: "asc" }, { no: "asc" }],
  });
  const fisler = rows.map(fisDonustur);
  const e = cariEkstreMotoru(fisler, cariId, donem);
  const bitis = donem.bitis;
  let avans = 0;
  for (const f of fisler) {
    if (bitis && f.tarih > bitis) continue;
    for (const s of f.satirlar) if (s.cariId === cariId && s.hesapKod === "340") avans += s.alacakKurus - s.borcKurus;
  }
  let daireKod: string | undefined;
  let motor: CariEkstreSonuc["motor"];
  if (cari.daireId) {
    const d = await db.daire.findFirst({ where: { id: cari.daireId, siteId }, include: { blok: true } });
    if (d) {
      daireKod = `${daireKodu(d.blok.ad, d.no)}`;
      const o = (await daireleriGetir()).find((x) => x.id === daireKod);
      if (o)
        motor = {
          daireKod, borcBakiyesiKurus: o.bakiye.borcBakiyesiKurus, anaparaKurus: o.bakiye.anaparaToplamKurus,
          tazminatKalanKurus: o.bakiye.tazminatKalanToplamKurus, alacakBakiyesiKurus: o.bakiye.alacakBakiyesiKurus,
          kalemler: Object.entries(o.bakiye.kalemBakiyeleri).map(([kalem, v]) => ({ kalem, anaparaKurus: v.anaparaKurus, tazminatKurus: v.tazminatKurus, toplamKurus: v.toplamKurus })),
        };
    }
  }
  const yon = (n: number): "B" | "A" | "-" => (n > 0 ? "B" : n < 0 ? "A" : "-");
  return {
    cari: { cariId, tur: TUR_ESLE[cari.tur], ad: cari.ad, daireKod },
    donem, hesapTarihi: bitis ?? BUGUN,
    acilisBakiyeKurus: e.acilisBakiyeKurus, acilisYonu: yon(e.acilisBakiyeKurus),
    satirlar: e.satirlar, toplamBorcKurus: e.toplamBorcKurus, toplamAlacakKurus: e.toplamAlacakKurus,
    kapanisBakiyeKurus: e.netBakiyeKurus, kapanisYonu: e.netYonu, avansKurus: avans, motor,
  };
}
