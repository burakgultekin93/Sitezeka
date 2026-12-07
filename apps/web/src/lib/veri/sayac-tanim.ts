// SY-1 Sayaç tanımlama (docs/spec/sayac-yakit.md §11). Yalnız tanım: okuma/dağıtım sayac.ts'te.
// Silme YOK: pasifleştirme (aktif=false); geçmiş okumalar kalır. Her işlem DenetimIzi (tablo "Sayac"). Her sorgu siteId.
// Okuma değerleri x1000 Int (hesap paketindeki okumaDegeri/okumaMilli).
import { HesapHatasi, milliOkuma, okumaDegeri, okumaMilli } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { denetimKullanicisi } from "@/lib/oturum";
import { siteGetir } from "./daireler";
import { dosyaOku } from "./aktarim";
import ExcelJS from "exceljs";

export class SayacTanimHatasi extends Error {}

export type TurKodu = "ISI" | "SU" | "DOGALGAZ";
export const TURLER: readonly TurKodu[] = ["ISI", "SU", "DOGALGAZ"];
export const TUR_ADI: Record<TurKodu, string> = { ISI: "Isı", SU: "Su", DOGALGAZ: "Doğalgaz" };
export const BIRIMLER = ["kWh", "m³", "birim"] as const;
const INT32_MAX = 2_147_483_647;
const MAX_EXCEL_SATIR = 500;
const OZEL = "Ortak alan";

const norm = (s: unknown) => String(s ?? "").trim().toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/\s+/g, " ");

export function turCoz(s: unknown): TurKodu | null {
  const n = norm(s);
  if (n === "isi" || n === "kalorimetre") return "ISI";
  if (n === "su") return "SU";
  if (n === "dogalgaz" || n === "dogal gaz") return "DOGALGAZ";
  return null;
}
export function birimCoz(s: unknown, tur: TurKodu): string {
  const n = norm(s);
  if (n === "") return tur === "ISI" ? "kWh" : tur === "SU" ? "m³" : "m³";
  if (n === "kwh") return "kWh";
  if (n === "m3" || n === "m³") return "m³";
  if (n === "birim") return "birim";
  throw new SayacTanimHatasi(`Birim "${String(s).trim()}" tanınmadı (kWh, m³ ya da birim).`);
}
/** Başlangıç okuması metni -> x1000 Int. Boş = 0. Negatif/geçersiz/aşırı büyük reddedilir. */
export function baslangicMilli(s: unknown): number {
  const m = String(s ?? "").trim();
  if (m === "") return 0;
  try {
    const d = okumaDegeri(m, "Başlangıç okuma");
    if (d.times(1000).gt(INT32_MAX)) throw new SayacTanimHatasi("Başlangıç okuma üst sınırı aşıyor.");
    return okumaMilli(d);
  } catch (e) {
    if (e instanceof HesapHatasi) throw new SayacTanimHatasi(e.message);
    throw e;
  }
}

const kodOf = (d: { no: string; blok: { ad: string } }) => daireKodu(d.blok.ad, d.no);
const siraAnahtari = (k: string): [string, number] => { const [a = "", b = "0"] = k.split("-"); return [a, Number(b) || 0]; };
const sirala = <T extends { bolum: string }>(l: T[]) => l.sort((a, b) => {
  if (a.bolum === OZEL) return b.bolum === OZEL ? 0 : 1;
  if (b.bolum === OZEL) return -1;
  const x = siraAnahtari(a.bolum), y = siraAnahtari(b.bolum);
  return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1];
});
const kim = async () => (await denetimKullanicisi())?.ad ?? "yonetici";

// ---------------------------------------------------------------- liste
export interface SayacKaydi {
  id: string; bolum: string; ortak: boolean; tur: TurKodu; birim: string; seriNo: string | null;
  /** 3 ondalıklı metin ("0.000"). */
  basOkuma: string; aktif: boolean; okumaSayisi: number;
}
export interface SayacListesi { sayaclar: SayacKaydi[]; bolumler: { id: string; kod: string; blok: string }[]; bloklar: string[]; sayacKullan: boolean }

export async function sayacListesi(): Promise<SayacListesi> {
  const site = await siteGetir();
  const [sayaclar, daireler, okumaSayilari] = await Promise.all([
    db.sayac.findMany({ where: { siteId: site.id } }),
    db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } }),
    db.sayacOkuma.groupBy({ by: ["sayacId"], where: { siteId: site.id }, _count: { _all: true } }),
  ]);
  const kod = new Map(daireler.map((d) => [d.id, kodOf(d)]));
  const adet = new Map(okumaSayilari.map((g) => [g.sayacId, g._count._all]));
  const liste = sirala(sayaclar.map((s): SayacKaydi => ({
    id: s.id, bolum: s.daireId ? kod.get(s.daireId) ?? "?" : OZEL, ortak: s.ortak, tur: s.tur as TurKodu, birim: s.birim, seriNo: s.seriNo,
    basOkuma: milliOkuma(s.basOkuma).toFixed(3), aktif: s.aktif, okumaSayisi: adet.get(s.id) ?? 0,
  })));
  const bolumler = sirala(daireler.map((d) => ({ id: d.id, kod: kodOf(d), blok: d.blok.ad, bolum: kodOf(d) }))).map(({ id, kod: k, blok }) => ({ id, kod: k, blok }));
  return { sayaclar: liste, bolumler, bloklar: [...new Set(daireler.map((d) => d.blok.ad))].sort(), sayacKullan: site.ayar?.sayacKullan ?? true };
}

// ---------------------------------------------------------------- ortak yardımcılar
type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];
async function izYaz(tx: Tx, siteId: string, kayitId: string, islem: "OLUSTUR" | "DUZELT" | "IPTAL", kullanici: string, onceki: unknown, sonraki: unknown, neden: string) {
  await tx.denetimIzi.create({ data: { siteId, tablo: "Sayac", kayitId, islem, kullanici, onceki: onceki ? JSON.stringify(onceki) : null, sonraki: JSON.stringify(sonraki), neden } });
}
const seriTemizle = (s: unknown) => { const t = String(s ?? "").trim().slice(0, 40); return t === "" ? null : t; };
const turDogrula = (t: unknown): TurKodu => { if (!TURLER.includes(t as TurKodu)) throw new SayacTanimHatasi("Sayaç türü Isı, Su ya da Doğalgaz olmalı."); return t as TurKodu; };

async function seriCakisiyor(siteId: string, tur: TurKodu, seriNo: string | null, haricId?: string) {
  if (!seriNo) return false;
  return (await db.sayac.count({ where: { siteId, tur, seriNo, ...(haricId ? { id: { not: haricId } } : {}) } })) > 0;
}

// ---------------------------------------------------------------- toplu
export interface TopluSonuc { eklenen: number; atlanan: number; bolumSayisi: number }
/** "Her bölüme 1 sayaç": aynı türde AKTİF sayacı olan bölüm atlanır. Tümü tek işlemde. */
export async function topluTanimla(g: { tur: TurKodu; birim?: string; basOkuma?: string; blok?: string }): Promise<TopluSonuc> {
  const tur = turDogrula(g.tur);
  const birim = birimCoz(g.birim ?? "", tur);
  const bas = baslangicMilli(g.basOkuma);
  const site = await siteGetir();
  const daireler = await db.daire.findMany({ where: { siteId: site.id, ...(g.blok ? { blok: { ad: g.blok, siteId: site.id } } : {}) }, include: { blok: true } });
  if (daireler.length === 0) throw new SayacTanimHatasi(g.blok ? "Seçilen blokta bölüm yok." : "Sitede tanımlı bölüm yok.");
  const var_ = new Set((await db.sayac.findMany({ where: { siteId: site.id, tur, aktif: true, ortak: false, daireId: { in: daireler.map((d) => d.id) } }, select: { daireId: true } })).map((s) => s.daireId));
  const eklenecek = daireler.filter((d) => !var_.has(d.id));
  const k = await kim();
  await db.$transaction(async (tx) => {
    for (const d of eklenecek) {
      const s = await tx.sayac.create({ data: { siteId: site.id, daireId: d.id, tur, birim, basOkuma: bas, ortak: false, aktif: true } });
      await izYaz(tx, site.id, s.id, "OLUSTUR", k, null, { bolum: kodOf(d), tur, birim, basOkuma: bas }, "Sayaç tanımı (toplu)");
    }
  }, { timeout: 60_000, maxWait: 10_000 });
  return { eklenen: eklenecek.length, atlanan: daireler.length - eklenecek.length, bolumSayisi: daireler.length };
}

// ---------------------------------------------------------------- tek tek
export interface TekGirdi { daireId?: string | null; ortak?: boolean; tur: TurKodu; birim?: string; seriNo?: string; basOkuma?: string }
export async function sayacEkle(g: TekGirdi): Promise<{ id: string }> {
  const tur = turDogrula(g.tur);
  const birim = birimCoz(g.birim ?? "", tur);
  const bas = baslangicMilli(g.basOkuma);
  const seriNo = seriTemizle(g.seriNo);
  const site = await siteGetir();
  const ortak = !!g.ortak;
  let daireId: string | null = null;
  let etiket = OZEL;
  if (!ortak) {
    const d = g.daireId ? await db.daire.findFirst({ where: { id: g.daireId, siteId: site.id }, include: { blok: true } }) : null;
    if (!d) throw new SayacTanimHatasi("Bölüm seçin.");
    daireId = d.id; etiket = kodOf(d);
    if (await db.sayac.count({ where: { siteId: site.id, daireId, tur, aktif: true, ortak: false } })) throw new SayacTanimHatasi(`${etiket} bölümünde zaten aktif bir ${TUR_ADI[tur].toLowerCase()} sayacı var. Önce onu pasifleştirin.`);
  }
  if (await seriCakisiyor(site.id, tur, seriNo)) throw new SayacTanimHatasi(`"${seriNo}" seri numaralı ${TUR_ADI[tur].toLowerCase()} sayacı zaten kayıtlı.`);
  const k = await kim();
  return db.$transaction(async (tx) => {
    const s = await tx.sayac.create({ data: { siteId: site.id, daireId, tur, birim, seriNo, basOkuma: bas, ortak, aktif: true } });
    await izYaz(tx, site.id, s.id, "OLUSTUR", k, null, { bolum: etiket, tur, birim, seriNo, basOkuma: bas }, ortak ? "Ortak sayaç tanımı" : "Sayaç tanımı");
    return { id: s.id };
  });
}

/** Düzenle: seri no, birim, başlangıç okuma. Okuması olan sayaçta başlangıç değiştirilemez. */
export async function sayacDuzenle(id: string, g: { birim?: string; seriNo?: string; basOkuma?: string }): Promise<void> {
  const site = await siteGetir();
  const s = await db.sayac.findFirst({ where: { id, siteId: site.id } });
  if (!s) throw new SayacTanimHatasi("Sayaç bulunamadı.");
  const tur = s.tur as TurKodu;
  const veri: { birim?: string; seriNo?: string | null; basOkuma?: number } = {};
  if (g.birim !== undefined) veri.birim = birimCoz(g.birim, tur);
  if (g.seriNo !== undefined) {
    veri.seriNo = seriTemizle(g.seriNo);
    if (await seriCakisiyor(site.id, tur, veri.seriNo, s.id)) throw new SayacTanimHatasi(`"${veri.seriNo}" seri numaralı sayaç zaten kayıtlı.`);
  }
  if (g.basOkuma !== undefined) {
    const yeni = baslangicMilli(g.basOkuma);
    if (yeni !== s.basOkuma) {
      if (await db.sayacOkuma.count({ where: { siteId: site.id, sayacId: s.id } })) throw new SayacTanimHatasi("Bu sayacın okuması var; başlangıç okuması değiştirilemez. Hatalıysa sayacı pasifleştirip yenisini ekleyin.");
      veri.basOkuma = yeni;
    }
  }
  if (Object.keys(veri).length === 0) return;
  const k = await kim();
  await db.$transaction(async (tx) => {
    await tx.sayac.update({ where: { id: s.id }, data: veri });
    await izYaz(tx, site.id, s.id, "DUZELT", k, { birim: s.birim, seriNo: s.seriNo, basOkuma: s.basOkuma }, veri, "Sayaç düzenlendi");
  });
}

export async function sayacAktiflik(id: string, aktif: boolean, neden = ""): Promise<void> {
  const site = await siteGetir();
  const s = await db.sayac.findFirst({ where: { id, siteId: site.id } });
  if (!s) throw new SayacTanimHatasi("Sayaç bulunamadı.");
  if (s.aktif === aktif) return;
  if (aktif && !s.ortak && s.daireId && await db.sayac.count({ where: { siteId: site.id, daireId: s.daireId, tur: s.tur, aktif: true, ortak: false } })) {
    throw new SayacTanimHatasi("Bu bölümde aynı türde başka aktif sayaç var; önce onu pasifleştirin.");
  }
  const k = await kim();
  await db.$transaction(async (tx) => {
    await tx.sayac.update({ where: { id: s.id }, data: { aktif } });
    await izYaz(tx, site.id, s.id, aktif ? "DUZELT" : "IPTAL", k, { aktif: s.aktif }, { aktif }, neden.trim().slice(0, 200) || (aktif ? "Sayaç yeniden aktifleştirildi" : "Sayaç pasifleştirildi"));
  });
}

// ---------------------------------------------------------------- Excel
const SUTUNLAR = ["Bölüm", "Tür", "Birim", "Seri no", "Başlangıç okuma"] as const;
export const SAYAC_XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function sablonUret(ornekBolumler: string[] = ["A-1", "A-2"]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sayaçlar");
  ws.addRow([...SUTUNLAR]).font = { bold: true };
  ws.addRow([ornekBolumler[0] ?? "A-1", "Isı", "kWh", "ISI-0001", 0]);
  ws.addRow([ornekBolumler[1] ?? "A-2", "Isı", "kWh", "ISI-0002", 0]);
  ws.addRow(["Ortak", "Isı", "kWh", "ISI-ANA", 0]);
  ws.columns = [{ width: 12 }, { width: 12 }, { width: 10 }, { width: 18 }, { width: 18 }];
  const a = wb.addWorksheet("Açıklama");
  [
    ["Bölüm: bölüm kodu (örn. A-1). Binanın ortak sayacı için \"Ortak\" yazın."],
    ["Tür: Isı, Su ya da Doğalgaz."],
    ["Birim: kWh, m³ ya da birim (boş bırakılırsa türe göre kWh/m³)."],
    ["Seri no: isteğe bağlı; aynı türde tekrar edemez."],
    ["Başlangıç okuma: sayaç üzerindeki ilk değer (boşsa 0). En çok 3 ondalık."],
    ["Aynı türde aktif sayacı olan bölüm satırı atlanır. Hatalı satır varsa hiçbir kayıt eklenmez."],
  ].forEach((r) => a.addRow(r));
  a.getColumn(1).width = 100;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export interface ExcelSatir { satirNo: number; durum: "EKLENECEK" | "ATLANACAK" | "HATA"; bolum: string; tur: string; birim: string; seriNo: string; basOkuma: string; mesaj: string }
export interface ExcelOnizleme { satirlar: ExcelSatir[]; eklenecek: number; atlanacak: number; hata: number }
interface Hazir { satirNo: number; daireId: string | null; ortak: boolean; tur: TurKodu; birim: string; seriNo: string | null; bas: number; etiket: string }

async function excelCoz(base64: string): Promise<{ onizleme: ExcelOnizleme; hazir: Hazir[]; siteId: string }> {
  if (typeof base64 !== "string" || base64.length === 0) throw new SayacTanimHatasi("Dosya seçilmedi.");
  const buf = Buffer.from(base64, "base64");
  let dosya;
  try { dosya = await dosyaOku(buf, "sayaclar.xlsx"); } catch (e) { throw new SayacTanimHatasi(e instanceof Error ? e.message : "Dosya okunamadı."); }
  const sayfa = dosya.sayfalar[0];
  const tum = sayfa?.satirlar ?? [];
  // Başlık satırı: ilk 5 satırda "Bölüm" içeren.
  const bi = tum.slice(0, 5).findIndex((r) => norm(r[0]) === "bolum");
  if (bi < 0) throw new SayacTanimHatasi("Başlık satırı bulunamadı. Şablondaki sütunları kullanın: Bölüm, Tür, Birim, Seri no, Başlangıç okuma.");
  const veri = tum.slice(bi + 1).map((r, i) => ({ satirNo: bi + 2 + i, r })).filter((x) => x.r.some((h) => String(h ?? "").trim() !== ""));
  if (veri.length === 0) throw new SayacTanimHatasi("Dosyada sayaç satırı yok.");
  if (veri.length > MAX_EXCEL_SATIR) throw new SayacTanimHatasi(`En çok ${MAX_EXCEL_SATIR} satır yüklenebilir.`);
  const site = await siteGetir();
  const [daireler, sayaclar] = await Promise.all([
    db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } }),
    db.sayac.findMany({ where: { siteId: site.id } }),
  ]);
  const kodHarita = new Map(daireler.map((d) => [kodOf(d).toUpperCase(), d]));
  const aktifDaire = new Set(sayaclar.filter((s) => s.aktif && !s.ortak && s.daireId).map((s) => `${s.daireId}|${s.tur}`));
  const seriler = new Set(sayaclar.filter((s) => s.seriNo).map((s) => `${s.tur}|${s.seriNo}`));
  const dosyadaDaire = new Set<string>();
  const dosyadaSeri = new Set<string>();
  const satirlar: ExcelSatir[] = [];
  const hazir: Hazir[] = [];
  for (const { satirNo, r } of veri) {
    const ham = { bolum: String(r[0] ?? "").trim(), tur: String(r[1] ?? "").trim(), birim: String(r[2] ?? "").trim(), seriNo: String(r[3] ?? "").trim(), bas: String(r[4] ?? "").trim() };
    const sonuc = (durum: ExcelSatir["durum"], mesaj: string): void => { satirlar.push({ satirNo, durum, bolum: ham.bolum, tur: ham.tur, birim: ham.birim, seriNo: ham.seriNo, basOkuma: ham.bas, mesaj }); };
    try {
      const ortak = ["ortak", "ortak alan"].includes(norm(ham.bolum));
      const daire = ortak ? null : kodHarita.get(ham.bolum.toUpperCase()) ?? null;
      if (!ortak && !daire) throw new SayacTanimHatasi(`Bölüm "${ham.bolum}" bulunamadı.`);
      const tur = turCoz(ham.tur);
      if (!tur) throw new SayacTanimHatasi(`Tür "${ham.tur}" tanınmadı (Isı, Su, Doğalgaz).`);
      const birim = birimCoz(ham.birim, tur);
      const bas = baslangicMilli(ham.bas);
      const seriNo = seriTemizle(ham.seriNo);
      const etiket = daire ? kodOf(daire) : OZEL;
      if (daire) {
        const a = `${daire.id}|${tur}`;
        if (aktifDaire.has(a) || dosyadaDaire.has(a)) { sonuc("ATLANACAK", `${etiket} bölümünde aktif ${TUR_ADI[tur].toLowerCase()} sayacı var.`); continue; }
      }
      if (seriNo) {
        const sk = `${tur}|${seriNo}`;
        if (seriler.has(sk) || dosyadaSeri.has(sk)) throw new SayacTanimHatasi(`Seri no "${seriNo}" zaten kayıtlı ya da dosyada tekrar ediyor.`);
        dosyadaSeri.add(sk);
      }
      if (daire) dosyadaDaire.add(`${daire.id}|${tur}`);
      hazir.push({ satirNo, daireId: daire?.id ?? null, ortak, tur, birim, seriNo, bas, etiket });
      sonuc("EKLENECEK", "");
    } catch (e) {
      sonuc("HATA", e instanceof SayacTanimHatasi || e instanceof HesapHatasi ? e.message : "Satır okunamadı.");
    }
  }
  return {
    siteId: site.id, hazir,
    onizleme: { satirlar, eklenecek: satirlar.filter((s) => s.durum === "EKLENECEK").length, atlanacak: satirlar.filter((s) => s.durum === "ATLANACAK").length, hata: satirlar.filter((s) => s.durum === "HATA").length },
  };
}

export async function excelOnizle(base64: string): Promise<ExcelOnizleme> { return (await excelCoz(base64)).onizleme; }

/** Hepsi ya da hiçbiri: önizlemede HATA varsa hiçbir sayaç yazılmaz. */
export async function excelUygula(base64: string): Promise<{ eklenen: number; atlanan: number }> {
  const { onizleme, hazir, siteId } = await excelCoz(base64);
  if (onizleme.hata > 0) {
    const ilk = onizleme.satirlar.filter((s) => s.durum === "HATA").slice(0, 5).map((s) => `satır ${s.satirNo}: ${s.mesaj}`).join(" ");
    throw new SayacTanimHatasi(`${onizleme.hata} satırda hata var, hiçbir sayaç eklenmedi. ${ilk}`);
  }
  const k = await kim();
  await db.$transaction(async (tx) => {
    for (const h of hazir) {
      const s = await tx.sayac.create({ data: { siteId, daireId: h.daireId, tur: h.tur, birim: h.birim, seriNo: h.seriNo, basOkuma: h.bas, ortak: h.ortak, aktif: true } });
      await izYaz(tx, siteId, s.id, "OLUSTUR", k, null, { bolum: h.etiket, tur: h.tur, birim: h.birim, seriNo: h.seriNo, basOkuma: h.bas, satirNo: h.satirNo }, "Sayaç tanımı (Excel)");
    }
  }, { timeout: 60_000, maxWait: 10_000 });
  return { eklenen: hazir.length, atlanan: onizleme.atlanacak };
}

// ---------------------------------------------------------------- ayar
export async function sayacKullanimAyarla(acik: boolean): Promise<void> {
  const site = await siteGetir();
  const k = await kim();
  const onceki = site.ayar?.sayacKullan ?? true;
  if (onceki === acik) return;
  await db.$transaction(async (tx) => {
    await tx.siteAyar.update({ where: { siteId: site.id }, data: { sayacKullan: acik } });
    await tx.denetimIzi.create({ data: { siteId: site.id, tablo: "SiteAyar", kayitId: site.id, islem: "DUZELT", kullanici: k, onceki: JSON.stringify({ sayacKullan: onceki }), sonraki: JSON.stringify({ sayacKullan: acik }), neden: "Sayaç kullanımı ayarı" } });
  });
}
