// DA-2: hesap özeti (tarih aralıklı ekstre), cari özeti, borç dökümü ve Excel üretimi.
// Daire tarafı: sakin-ekstre.ts (bakiyeHesapla çıktısı) ile AYNI fonksiyon; cari tarafı cari.ts cariEkstre (defter). Yeni bakiye hesabı yok.
import ExcelJS from "exceljs";
import { gunFarki, kurusToplam } from "@sitezeka/hesap";
import { kodNorm } from "@/lib/daire-kod";
import { BUGUN, daireleriGetir, siteGetir, type DaireOzet } from "./daireler";
import { cariEkstre, cariListesi } from "./cari";
import { FinansHatasi } from "./finans-ortak";
import { kisiMaskele, type ListeTablosu, type VeriSecenek } from "./liste-filtre";
import { ekstreOlustur } from "./sakin-ekstre";
import { XLSX_MIME } from "./rapor-excel";

export { XLSX_MIME };
const gorunen = (ad: string, g: boolean) => (g ? ad : kisiMaskele(ad));

export interface OzetSatiri { tarih: string; aciklama: string; borc: number; alacak: number; bakiye: number }
export interface DaireHesapOzeti {
  daireKodu: string; dbId: string; malik: string; kiraci: string | null;
  /** Başlangıç öncesi bakiye (+ borçlu). */
  devir: number; satirlar: OzetSatiri[]; kapanis: number;
  toplamBorc: number; toplamAlacak: number;
  /** bakiyeHesapla güncel borç bakiyesi (vadesi gelmiş + yaklaşan) ve fazla ödeme; karşılaştırma için. */
  guncelBorcKurus: number; avansKurus: number;
}
export interface HesapOzetiSonuc {
  baslangic: string; bitis: string; hesapTarihi: string;
  daireler: DaireHesapOzeti[];
  toplam: { devir: number; borc: number; alacak: number; kapanis: number };
}
export interface HesapOzetiGirdi { daireIdler: string[] | "TUMU"; baslangic: string; bitis: string }

/** yyyy-aa-gg ve gerçek takvim günü (ay 13 / 30 Şubat reddedilir; Date taşmasına güvenmez). */
function gecerliTarih(t: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

function donemKontrol(baslangic: string, bitis: string) {
  for (const t of [baslangic, bitis]) if (!gecerliTarih(t)) throw new FinansHatasi(`Geçersiz tarih: ${t}`);
  if (baslangic > bitis) throw new FinansHatasi("Başlangıç tarihi bitişten sonra olamaz.");
}

/** Tek dairenin hesap özeti. Kapanış = devir + borç − alacak (sakin ekstresi ile aynı); bitis >= hesap tarihi ve vadesi gelecek borç yoksa = bakiyeHesapla bakiyesi. */
export async function hesapOzeti(g: HesapOzetiGirdi, s: VeriSecenek = {}): Promise<HesapOzetiSonuc> {
  const gorur = s.kisiGorur ?? false;
  donemKontrol(g.baslangic, g.bitis);
  const tum = await daireleriGetir(); // site süzgeçli (aktif site)
  let secilen: DaireOzet[];
  if (g.daireIdler === "TUMU") secilen = tum;
  else {
    if (g.daireIdler.length === 0) throw new FinansHatasi("Daire seçilmedi.");
    secilen = g.daireIdler.map((x) => {
      const d = tum.find((y) => y.id === kodNorm(x) || y.dbId === x);
      if (!d) throw new FinansHatasi(`Daire bulunamadı: ${x}`);
      return d;
    });
    secilen = [...new Map(secilen.map((d) => [d.dbId, d])).values()];
  }
  const daireler: DaireHesapOzeti[] = [];
  for (const d of secilen) {
    const e = await ekstreOlustur(d, d.id, { baslangic: g.baslangic, bitis: g.bitis });
    daireler.push({
      daireKodu: d.id, dbId: d.dbId, malik: d.malikler.map((a) => gorunen(a, gorur)).join(", "), kiraci: d.kiraci === null ? null : gorunen(d.kiraci, gorur),
      devir: e.acilisKurus,
      satirlar: e.satirlar.map((x) => ({ tarih: x.tarih, aciklama: x.aciklama, borc: x.borcKurus, alacak: x.alacakKurus, bakiye: x.bakiyeKurus })),
      kapanis: e.kapanisKurus, toplamBorc: e.toplamBorcKurus, toplamAlacak: e.toplamAlacakKurus,
      guncelBorcKurus: d.bakiye.borcBakiyesiKurus, avansKurus: d.bakiye.alacakBakiyesiKurus,
    });
  }
  return {
    baslangic: g.baslangic, bitis: g.bitis, hesapTarihi: BUGUN, daireler,
    toplam: {
      devir: kurusToplam(daireler.map((d) => d.devir)), borc: kurusToplam(daireler.map((d) => d.toplamBorc)),
      alacak: kurusToplam(daireler.map((d) => d.toplamAlacak)), kapanis: kurusToplam(daireler.map((d) => d.kapanis)),
    },
  };
}

export interface CariHesapOzeti {
  cariId: string; ad: string; tur: "MALIK" | "KIRACI" | "TEDARIKCI" | "PERSONEL"; daireKodu?: string;
  devir: number; satirlar: OzetSatiri[]; kapanis: number; toplamBorc: number; toplamAlacak: number;
  /** 340 avans bakiyesi (A-B). */
  avansKurus: number;
}
export interface CariOzetiSonuc { baslangic: string; bitis: string; hesapTarihi: string; cariler: CariHesapOzeti[]; toplam: { devir: number; borc: number; alacak: number; kapanis: number } }
export interface CariOzetiGirdi { cariIdler: string[] | "TUMU"; baslangic: string; bitis: string }

/** Cari özeti: cari.ts cariEkstre (defter) satırları. Üye: + = borçlu; tedarikçi/personel: − = ödenecek (cariEkstre işareti aynen). */
export async function cariOzeti(g: CariOzetiGirdi, s: VeriSecenek = {}): Promise<CariOzetiSonuc> {
  const gorur = s.kisiGorur ?? false;
  donemKontrol(g.baslangic, g.bitis);
  const idler = g.cariIdler === "TUMU" ? (await cariListesi()).map((c) => c.cariId) : [...new Set(g.cariIdler)];
  if (idler.length === 0) throw new FinansHatasi("Cari seçilmedi.");
  const cariler: CariHesapOzeti[] = [];
  for (const id of idler) {
    const e = await cariEkstre(id, { baslangic: g.baslangic, bitis: g.bitis }); // site süzgeçli; başka site kimliği "Cari bulunamadı" verir
    const uye = e.cari.tur === "MALIK" || e.cari.tur === "KIRACI";
    cariler.push({
      cariId: id, ad: uye ? gorunen(e.cari.ad, gorur) : e.cari.ad, tur: e.cari.tur, daireKodu: e.cari.daireKod,
      devir: e.acilisBakiyeKurus,
      satirlar: e.satirlar.map((x) => ({ tarih: x.tarih, aciklama: x.aciklama, borc: x.borcKurus, alacak: x.alacakKurus, bakiye: x.bakiyeKurus })),
      kapanis: e.kapanisBakiyeKurus, toplamBorc: e.toplamBorcKurus, toplamAlacak: e.toplamAlacakKurus, avansKurus: e.avansKurus,
    });
  }
  return {
    baslangic: g.baslangic, bitis: g.bitis, hesapTarihi: BUGUN, cariler,
    toplam: {
      devir: kurusToplam(cariler.map((d) => d.devir)), borc: kurusToplam(cariler.map((d) => d.toplamBorc)),
      alacak: kurusToplam(cariler.map((d) => d.toplamAlacak)), kapanis: kurusToplam(cariler.map((d) => d.kapanis)),
    },
  };
}

// ---------- Borç dökümü ----------

export interface BorcDokumSatiri {
  borcId: string; donem: string; kalem: string;
  /** Orijinal tahakkuk tutarı. */
  tutarKurus: number; vade: string;
  /** Vadeden hesap tarihine gün (vade günü dahil değil); vadesi gelmemişse 0. */
  gecikmeGun: number;
  /** Kalan gecikme tazminatı. */
  tazminatKurus: number; anaparaKalanKurus: number;
  /** anaparaKalan + tazminat. */
  kalanKurus: number;
  durum: "VADESI_GELMIS" | "YAKLASAN";
}
export interface BorcDokumu {
  daireKodu: string; dbId: string; hesapTarihi: string;
  vadesiGelmis: { satirlar: BorcDokumSatiri[]; anaparaKurus: number; tazminatKurus: number; toplamKurus: number };
  yaklasan: { satirlar: BorcDokumSatiri[]; anaparaKurus: number; tazminatKurus: number; toplamKurus: number };
  /** vadesiGelmis + yaklasan = bakiyeHesapla.borcBakiyesiKurus. */
  toplamAcikKurus: number; alacakKurus: number;
}

/** Saf: DaireOzet (bakiyeHesapla çıktısı) -> borç dökümü. Kalan > 0 olan kalemler; vade, dönem, kalem sırasıyla. */
export function borcDokumuOlustur(d: Pick<DaireOzet, "id" | "dbId" | "bakiye" | "borclar">, bugun: string = BUGUN): BorcDokumu {
  const bilgi = new Map(d.borclar.map((b) => [String(b.id), b]));
  const hepsi: BorcDokumSatiri[] = d.bakiye.borclar
    .filter((b) => b.toplamKurus > 0)
    .map((b) => {
      const ham = bilgi.get(String(b.id));
      return {
        borcId: String(b.id), donem: ham?.donem ?? "", kalem: b.kalem, tutarKurus: ham?.tutarKurus ?? b.anaparaKurus, vade: b.vade,
        gecikmeGun: b.vade < bugun ? gunFarki(b.vade, bugun) : 0, tazminatKurus: b.tazminatKurus, anaparaKalanKurus: b.anaparaKurus, kalanKurus: b.toplamKurus,
        durum: b.vade <= bugun ? "VADESI_GELMIS" as const : "YAKLASAN" as const,
      };
    })
    .sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : a.kalem.localeCompare(b.kalem)));
  const grup = (durum: BorcDokumSatiri["durum"]) => {
    const satirlar = hepsi.filter((x) => x.durum === durum);
    return { satirlar, anaparaKurus: kurusToplam(satirlar.map((x) => x.anaparaKalanKurus)), tazminatKurus: kurusToplam(satirlar.map((x) => x.tazminatKurus)), toplamKurus: kurusToplam(satirlar.map((x) => x.kalanKurus)) };
  };
  const vg = grup("VADESI_GELMIS"), yk = grup("YAKLASAN");
  return { daireKodu: d.id, dbId: d.dbId, hesapTarihi: bugun, vadesiGelmis: vg, yaklasan: yk, toplamAcikKurus: vg.toplamKurus + yk.toplamKurus, alacakKurus: d.bakiye.alacakBakiyesiKurus };
}

/** daireId: daire kodu ("B-3") veya dbId. Aktif site dışı daire bulunamaz. */
export async function borcDokumu(daireId: string): Promise<BorcDokumu> {
  const d = (await daireleriGetir()).find((x) => x.id === kodNorm(daireId) || x.dbId === daireId);
  if (!d) throw new FinansHatasi("Daire bulunamadı.");
  return borcDokumuOlustur(d);
}

// ---------- Excel ----------

const TUTAR_FORMAT = '#,##0.00 "₺";[Red]-#,##0.00 "₺"';
const tl = (k: number) => Number((k / 100).toFixed(2));
const tr = (t: string) => t.split("-").reverse().join(".");
const UST_STIL = { bold: true, color: { argb: "FFFFFFFF" } } as const;

interface OzetKayit { sayfa: string; baslik: string; bilgi: string[]; devir: number; satirlar: OzetSatiri[]; kapanis: number }

function sayfaAdlari(adlar: string[]): string[] {
  const kullanilan = new Set<string>(["Özet"]);
  return adlar.map((a) => {
    const temel = (a.replace(/[:\\/?*[\]]/g, "-").trim().slice(0, 28) || "Sayfa");
    let ad = temel, n = 2;
    while (kullanilan.has(ad.toLocaleLowerCase("tr"))) ad = `${temel.slice(0, 26)}-${n++}`;
    kullanilan.add(ad.toLocaleLowerCase("tr"));
    return ad;
  });
}

async function ozetXlsx(siteAd: string, baslik: string, donem: string, hesapTarihi: string, ozetBasliklari: string[], kayitlar: OzetKayit[], ozetSatirlari: (string | number | null)[][]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Doku Yönetim";
  wb.created = new Date(`${hesapTarihi}T00:00:00.000Z`);
  const oz = wb.addWorksheet("Özet");
  oz.addRow([baslik]).font = { bold: true, size: 14 };
  oz.addRow([siteAd]).font = { bold: true };
  oz.addRow([`Dönem: ${donem}`]);
  oz.addRow([`Hesap tarihi: ${tr(hesapTarihi)}`]).font = { italic: true };
  oz.addRow([]);
  const ust = oz.addRow(ozetBasliklari);
  ust.font = UST_STIL; ust.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  oz.views = [{ state: "frozen", ySplit: ust.number }];
  ozetBasliklari.forEach((b, i) => { const k = oz.getColumn(i + 1); k.width = i < 3 ? 26 : 16; if (i >= 3) k.numFmt = TUTAR_FORMAT; });
  for (const r of ozetSatirlari) oz.addRow(r.map((v, i) => (i >= 3 && typeof v === "number" ? tl(v) : v)));
  const adlar = sayfaAdlari(kayitlar.map((k) => k.sayfa));
  kayitlar.forEach((k, idx) => {
    const ws = wb.addWorksheet(adlar[idx]!);
    ws.addRow([k.baslik]).font = { bold: true, size: 13 };
    for (const b of k.bilgi) ws.addRow([b]);
    ws.addRow([`Dönem: ${donem}`]);
    ws.addRow([]);
    const h = ws.addRow(["Tarih", "Açıklama", "Borç", "Alacak", "Bakiye"]);
    h.font = UST_STIL; h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
    ws.getColumn(1).width = 12; ws.getColumn(2).width = 60;
    for (const c of [3, 4, 5]) { ws.getColumn(c).width = 16; ws.getColumn(c).numFmt = TUTAR_FORMAT; }
    ws.getColumn(1).numFmt = "dd.mm.yyyy";
    ws.addRow([null, "Devir (dönem başı bakiye)", null, null, tl(k.devir)]).font = { italic: true };
    for (const s of k.satirlar) ws.addRow([new Date(`${s.tarih}T00:00:00.000Z`), s.aciklama, s.borc ? tl(s.borc) : null, s.alacak ? tl(s.alacak) : null, tl(s.bakiye)]);
    ws.addRow([null, "Kapanış", tl(kurusToplam(k.satirlar.map((x) => x.borc))), tl(kurusToplam(k.satirlar.map((x) => x.alacak))), tl(k.kapanis)]).font = { bold: true };
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Tek dosya: "Özet" + her daire için ayrı sayfa. */
export async function hesapOzetiXlsx(o: HesapOzetiSonuc): Promise<Buffer> {
  const site = await siteGetir();
  const kayit: OzetKayit[] = o.daireler.map((d) => ({
    sayfa: d.daireKodu, baslik: `Hesap özeti — ${d.daireKodu}`, bilgi: [`Malik: ${d.malik || "-"}`, `Kiracı: ${d.kiraci ?? "-"}`], devir: d.devir, satirlar: d.satirlar, kapanis: d.kapanis,
  }));
  const satirlar: (string | number | null)[][] = o.daireler.map((d) => [d.daireKodu, d.malik, d.kiraci, d.devir, d.toplamBorc, d.toplamAlacak, d.kapanis]);
  satirlar.push(["Toplam", null, null, o.toplam.devir, o.toplam.borc, o.toplam.alacak, o.toplam.kapanis]);
  return ozetXlsx(site.ad, "Hesap özeti", `${tr(o.baslangic)} – ${tr(o.bitis)}`, o.hesapTarihi, ["Daire", "Malik", "Kiracı", "Devir", "Borç", "Alacak", "Kapanış"], kayit, satirlar);
}
export async function cariOzetiXlsx(o: CariOzetiSonuc): Promise<Buffer> {
  const site = await siteGetir();
  const kayit: OzetKayit[] = o.cariler.map((c) => ({
    sayfa: c.daireKodu ? `${c.daireKodu} ${c.ad}` : c.ad, baslik: `Cari özeti — ${c.ad}`, bilgi: [`Tür: ${c.tur}`, ...(c.daireKodu ? [`Daire: ${c.daireKodu}`] : [])], devir: c.devir, satirlar: c.satirlar, kapanis: c.kapanis,
  }));
  const satirlar: (string | number | null)[][] = o.cariler.map((c) => [c.ad, c.tur, c.daireKodu ?? null, c.devir, c.toplamBorc, c.toplamAlacak, c.kapanis]);
  satirlar.push(["Toplam", null, null, o.toplam.devir, o.toplam.borc, o.toplam.alacak, o.toplam.kapanis]);
  return ozetXlsx(site.ad, "Cari özeti", `${tr(o.baslangic)} – ${tr(o.bitis)}`, o.hesapTarihi, ["Cari", "Tür", "Daire", "Devir", "Borç", "Alacak", "Kapanış"], kayit, satirlar);
}

/** Liste tablosu (liste-filtre.listeTablosu) -> tek sayfalı xlsx; toplamlar decimal.js ile. */
export async function listeXlsx(t: ListeTablosu): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Doku Yönetim";
  const ws = wb.addWorksheet(t.baslik.replace(/[:\\/?*[\]]/g, "-").slice(0, 31) || "Liste");
  ws.addRow([t.baslik]).font = { bold: true, size: 14 };
  for (const n of t.notlar) ws.addRow([n]).font = { italic: true };
  ws.addRow([]);
  const ust = ws.addRow(t.sutunlar.map((x) => x.ad));
  ust.font = UST_STIL; ust.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  ws.views = [{ state: "frozen", ySplit: ust.number }];
  t.sutunlar.forEach((x, i) => { const k = ws.getColumn(i + 1); k.width = x.tur === "METIN" ? 28 : 16; if (x.tur === "TUTAR") k.numFmt = TUTAR_FORMAT; if (x.tur === "TARIH") k.numFmt = "dd.mm.yyyy"; });
  for (const r of t.satirlar) {
    ws.addRow(t.sutunlar.map((x, i) => {
      const v = r[i];
      if (v === null || v === undefined || v === "") return null;
      if (x.tur === "TUTAR" && typeof v === "number") return tl(v);
      if (x.tur === "TARIH" && typeof v === "string") return new Date(`${v}T00:00:00.000Z`);
      return v;
    }));
  }
  if (t.sutunlar.some((x) => x.topla)) {
    ws.addRow(t.sutunlar.map((x, i) => (i === 0 ? "Toplam" : x.topla ? tl(kurusToplam(t.satirlar.map((r) => (typeof r[i] === "number" ? (r[i] as number) : 0)))) : null))).font = { bold: true };
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
