import { Decimal } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { dagitimOnizle, type MevcutFatura } from "@sitezeka/fatura";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "./daireler";
import { demoModuAcik } from "./banka";
import type { Anahtar, FaturaSayfaVeri, GiderOzet, OnizlemeSeti, OnizlemeSonuc } from "./fatura-tipler";

/** Seed'in aidattan karşılanan ortak giderlerine koyduğu işaret (prisma/seed.ts ile AYNI değer). */
export const AIDATTAN_KARSILANDI = "AIDATTAN_KARSILANDI";
/** Fatura kaynaklı giderler: seed'in aidattan karşılanan giderleri hariç. */
export const FATURA_KAYNAKLI = { OR: [{ belgeDosya: null }, { belgeDosya: { not: AIDATTAN_KARSILANDI } }] };

export const ORNEKLER = [
  { ad: "elektrik-ortak-alan.svg", baslik: "Elektrik (ortak alan)" },
  { ad: "su.svg", baslik: "Su" },
  { ad: "asansor-bakim.svg", baslik: "Asansör bakım" },
];

export const ARSA_YOK_NEDENI = "Kullanılamaz: arsa payları girilmemiş. Önce Daireler ekranından arsa paylarını girin ya da eşit dağıtımı seçin.";

const BEKLENEN_TURLER = ["ELEKTRIK", "SU", "DOGALGAZ"] as const;

/** Daireler arsa payı sırasıyla; blok + numara sırası. */
export async function dagitimDaireleri() {
  const site = await siteGetir();
  const daireler = await db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } });
  return daireler
    .map((d) => ({ id: d.id, kod: `${daireKodu(d.blok.ad, d.no)}`, blok: d.blok.ad, no: d.no, arsaPayi: d.arsaPayi }))
    .sort((a, b) => a.blok.localeCompare(b.blok) || Number(a.no) - Number(b.no));
}

export async function onizlemeSeti(tutarKurus: number | null): Promise<OnizlemeSeti> {
  if (tutarKurus === null || !Number.isSafeInteger(tutarKurus) || tutarKurus <= 0) return null;
  const daireler = await dagitimDaireleri();
  const hesapla = (anahtar: Anahtar): OnizlemeSonuc => {
    const o = dagitimOnizle({ tutarKurus }, daireler.map((d) => ({ id: d.id, kod: d.kod, arsaPayi: d.arsaPayi })), anahtar);
    return {
      anahtar, toplamKurus: o.toplamKurus,
      satirlar: o.satirlar.map((s) => ({ id: s.id, kod: s.kod ?? s.id, payKurus: s.payKurus, yuzde: new Decimal(s.payKurus).div(tutarKurus).times(100).toFixed(2).replace(".", ",") })),
      ozet: { minKurus: o.ozet.minKurus, maxKurus: o.ozet.maxKurus, ortalamaKurus: o.ozet.ortalamaKurus, dahilSayisi: o.ozet.dahilSayisi },
    };
  };
  const esit = hesapla("ESIT");
  // Arsa payı girilmemiş sitede (toplam ağırlık 0) ARSA_PAYI kullanılamaz; ESIT yine çalışır.
  if (daireler.length === 0 || daireler.every((d) => !(d.arsaPayi > 0))) return { ESIT: esit, ARSA_PAYI: null, arsaPayiNeden: ARSA_YOK_NEDENI };
  try { return { ESIT: esit, ARSA_PAYI: hesapla("ARSA_PAYI"), arsaPayiNeden: null }; }
  catch { return { ESIT: esit, ARSA_PAYI: null, arsaPayiNeden: ARSA_YOK_NEDENI }; }
}

/** Mükerrer denetimi için daha önce girilmiş (iptal edilmemiş) faturalar; ayrıntı denetim izinden gelir. */
export async function mevcutFaturalar(): Promise<MevcutFatura[]> {
  const site = await siteGetir();
  const giderler = await db.gider.findMany({ where: { siteId: site.id, durum: { not: "IPTAL" } }, select: { id: true } });
  if (giderler.length === 0) return [];
  const izler = await db.denetimIzi.findMany({ where: { siteId: site.id, tablo: "Gider", islem: "OLUSTUR", kayitId: { in: giderler.map((g) => g.id) } } });
  const liste: MevcutFatura[] = [];
  for (const iz of izler) {
    try {
      const j = JSON.parse(iz.sonraki ?? "{}") as Partial<MevcutFatura>;
      if (j.donemBaslangic && j.donemBitis) liste.push({ aboneNo: j.aboneNo ?? null, tedarikci: j.tedarikci ?? null, donemBaslangic: j.donemBaslangic, donemBitis: j.donemBitis });
    } catch { /* bozuk iz yok sayılır */ }
  }
  return liste;
}

function oncekiAy(ref: string = BUGUN): string {
  const [y, m] = ref.split("-").map(Number) as [number, number];
  const t = y * 12 + (m - 1) - 1;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

/** Bu ay ya da geçen ay için beklenen fatura türlerinden (elektrik, su, doğalgaz) kaydı olmayanların sayısı. */
/** donem verilirse (YYYY-AA, ay sonu paketi) o dönem ve önceki ay; verilmezse bugünden itibaren (rozet/panel ile aynı kural). */
export async function eksikFaturaSayisi(donem?: string): Promise<number> {
  const site = await siteGetir();
  const giderler = await db.gider.findMany({
    where: { siteId: site.id, durum: { not: "IPTAL" }, donem: donem ? { gte: oncekiAy(donem), lte: donem } : { gte: oncekiAy() } },
    include: { kalem: true },
  });
  const var_ = new Set(giderler.map((g) => g.kalem.kod));
  return BEKLENEN_TURLER.filter((k) => !var_.has(k)).length;
}

export async function faturaSayfaVeri(): Promise<FaturaSayfaVeri> {
  const site = await siteGetir();
  const giderler = await db.gider.findMany({
    where: { siteId: site.id, durum: { not: "IPTAL" }, ...FATURA_KAYNAKLI }, include: { kalem: true }, orderBy: { olusturma: "desc" },
  });
  const liste: GiderOzet[] = giderler.map((g) => ({
    id: g.id, tarih: istanbulTarihi(g.olusturma), tedarikci: g.tedarikci, tur: g.kalem.kod, donem: g.donem,
    tutarKurus: g.tutarKurus, anahtar: g.dagitimAnahtari, aciklama: g.aciklama,
  }));
  return { giderler: liste, demoMode: demoModuAcik(), ornekler: demoModuAcik() ? ORNEKLER : [], eksikSayisi: await eksikFaturaSayisi() };
}
