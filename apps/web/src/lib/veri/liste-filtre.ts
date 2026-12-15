// DA-2: Daireler ve Cari listeleri için ortak veri katmanı (durum sekmeleri, bakiye filtresi, liste tablosu).
// BAKİYE TEK KAYNAK: daire tarafı packages/hesap bakiyeHesapla (daireleriGetir üzerinden); cari tarafı defter (cari.ts, fiş vade tarihinde kesildiği için
// defter bakiyesi = vadesi gelmiş). Burada YENİ bakiye hesabı yoktur; yalnız mevcut sonucun vade'ye göre bölünmesi ve süzülmesi vardır.
// Vadesi gelmiş = vade <= hesap tarihi (vade günü dahil; tazminat o gün 0'dır). "Yaklaşan" = vade > hesap tarihi (ayrı gösterilir, "borç" sayılmaz).
import { db } from "@/lib/db";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { BUGUN, daireleriGetir, siteGetir, type DaireOzet } from "./daireler";
import { cariListesi, type CariSatiri } from "./cari";
import { FinansHatasi } from "./finans-ortak";
import { aramaEslesir } from "@/lib/arama-normal";

// ---------- Saf yardımcılar (test edilebilir) ----------

export type BakiyeFiltre = "ALACAKLI" | "BORCLU" | "BORCSUZ" | { minBorcKurus: number };
export interface BorcAlacak { borcKurus: number; alacakKurus: number }

/**
 * BORCLU: borç > 0 · ALACAKLI: alacak > 0 (fazla ödeme/avans) · BORCSUZ: borç = 0 (alacaklı da dahil; yaklaşan borç borç sayılmaz)
 * { minBorcKurus }: borç >= min ve borç > 0.
 */
export function bakiyeFiltreEsles(f: BakiyeFiltre | undefined, b: BorcAlacak): boolean {
  if (f === undefined) return true;
  if (f === "BORCLU") return b.borcKurus > 0;
  if (f === "ALACAKLI") return b.alacakKurus > 0;
  if (f === "BORCSUZ") return b.borcKurus === 0;
  if (!Number.isInteger(f.minBorcKurus) || f.minBorcKurus < 0) throw new FinansHatasi("Asgari borç kuruş cinsinden 0 veya pozitif tam sayı olmalı.");
  return b.borcKurus > 0 && b.borcKurus >= f.minBorcKurus;
}
export function bakiyeFiltreUygula<T>(liste: T[], f: BakiyeFiltre | undefined, getir: (x: T) => BorcAlacak): T[] {
  return f === undefined ? liste : liste.filter((x) => bakiyeFiltreEsles(f, getir(x)));
}
/** URL/JSON metninden filtre: "BORCLU" | "ALACAKLI" | "BORCSUZ" | "MIN:150000" (kuruş). Boş = filtre yok. */
export function bakiyeFiltreCoz(s: string | null | undefined): BakiyeFiltre | undefined {
  const m = (s ?? "").trim();
  if (!m) return undefined;
  if (m === "BORCLU" || m === "ALACAKLI" || m === "BORCSUZ") return m;
  const x = /^MIN:(\d+)$/.exec(m);
  if (x) return { minBorcKurus: Number(x[1]) };
  throw new FinansHatasi(`Geçersiz bakiye filtresi: ${m}`);
}

export interface VadeBolumu { vadesiGelmisKurus: number; yaklasanKurus: number; alacakKurus: number }
/** bakiyeHesapla çıktısındaki açık borçları vadeye göre böler. vadesiGelmis + yaklasan = bakiye.borcBakiyesiKurus (her zaman). */
export function vadeBolumle(borclar: { vade: string; toplamKurus: number }[], alacakKurus: number, bugun: string = BUGUN): VadeBolumu {
  let g = 0, y = 0;
  for (const b of borclar) { if (b.vade <= bugun) g += b.toplamKurus; else y += b.toplamKurus; }
  return { vadesiGelmisKurus: g, yaklasanKurus: y, alacakKurus };
}

export type DaireDurum = "AKTIF_OTURAN" | "AKTIF_MALIK" | "AKTIF_KIRACI" | "ESKI_MALIK" | "ESKI_KIRACI";
export const DAIRE_DURUMLARI: DaireDurum[] = ["AKTIF_OTURAN", "AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI"];
export type KisiKayit = { daireId: string; rol: "MALIK" | "KIRACI"; bitisVar: boolean };

/** Bir dairenin DaireKisi kayıtlarından durum listesi. Oturan: aktif kiracı varsa kiracı, yoksa malik (kişi varsa AKTIF_OTURAN). */
export function daireDurumlariHesapla(kayitlar: { rol: "MALIK" | "KIRACI"; bitisVar: boolean }[]): DaireDurum[] {
  const aktif = (r: "MALIK" | "KIRACI") => kayitlar.some((k) => k.rol === r && !k.bitisVar);
  const eski = (r: "MALIK" | "KIRACI") => kayitlar.some((k) => k.rol === r && k.bitisVar);
  const d: DaireDurum[] = [];
  if (aktif("KIRACI") || aktif("MALIK")) d.push("AKTIF_OTURAN");
  if (aktif("MALIK")) d.push("AKTIF_MALIK");
  if (aktif("KIRACI")) d.push("AKTIF_KIRACI");
  if (eski("MALIK")) d.push("ESKI_MALIK");
  if (eski("KIRACI")) d.push("ESKI_KIRACI");
  return d;
}

export type DaireSekmeSayilari = Record<DaireDurum | "TUMU", number>;
/** AKTIF_* sayıları daire, ESKI_* sayıları KİŞİ bazlıdır (eskiKisileriGetir uzunluğu). */
export function sekmeSayilariHesapla(durumlar: DaireDurum[][], eskiMalikKisi: number, eskiKiraciKisi: number): DaireSekmeSayilari {
  const s: DaireSekmeSayilari = { TUMU: durumlar.length, AKTIF_OTURAN: 0, AKTIF_MALIK: 0, AKTIF_KIRACI: 0, ESKI_MALIK: eskiMalikKisi, ESKI_KIRACI: eskiKiraciKisi };
  for (const d of durumlar) for (const x of ["AKTIF_OTURAN", "AKTIF_MALIK", "AKTIF_KIRACI"] as const) if (d.includes(x)) s[x]++;
  return s;
}

export const kisiMaskele = (ad: string) => ad.split(" ").map((p) => (p ? `${p[0]}***` : p)).join(" ");
const gorunen = (ad: string, gorur: boolean) => (gorur ? ad : kisiMaskele(ad));

// ---------- Daire listesi ----------

export interface VeriSecenek {
  /** okuma.kisi izni: false ise kişi adları maskelenir (K*** Y***). Varsayılan false (güvenli taraf). */
  kisiGorur?: boolean;
}
export interface DaireListeFiltre {
  /** ESKI_* seçilirse daire satırı değil eskiKisileriGetir kullanılır; burada ESKI_* dairede o rolde geçmiş kaydı olanları süzer. */
  durum?: DaireDurum;
  bakiye?: BakiyeFiltre;
  arama?: string;
  /** Daire kodu ("B-3") veya dbId; verilirse yalnız bunlar (seçilenler). */
  ids?: string[];
}
export interface DaireListeSatiri {
  id: string; dbId: string; blok: string; no: string; tur: DaireOzet["tur"];
  m2: number; arsaPayi: number; arsaPayiPayda: number;
  malikler: string[]; kiraci: string | null;
  /** Vadesi gelmiş borç (anapara + gecikme tazminatı) = "Borç". */
  borcKurus: number;
  /** Vadesi gelmemiş açık borç ("Yaklaşan"). */
  yaklasanKurus: number;
  /** Fazla ödeme / alacak bakiyesi. */
  alacakKurus: number;
  /** RP-8 (ONAY-80 A): alacağın içinde, kiracı borcuna UYGULANMAMIŞ malik devir avansı (yönetici onayı bekler). */
  malikAvansiKurus: number;
  /** Motor toplamı (bakiyeHesapla.borcBakiyesiKurus) = borcKurus + yaklasanKurus. */
  motorBorcKurus: number;
  durumlar: DaireDurum[];
}
export interface DaireListeSonuc { satirlar: DaireListeSatiri[]; sekmeSayilari: DaireSekmeSayilari; hesapTarihi: string }

async function siteKisiKayitlari(siteId: string) {
  return db.daireKisi.findMany({ where: { siteId }, select: { daireId: true, rol: true, bitis: true, kisiId: true } });
}

/** Her daire için durum listesi (anahtar: DaireOzet.dbId). */
export async function daireDurumlari(): Promise<Map<string, DaireDurum[]>> {
  const site = await siteGetir();
  const kayit = await siteKisiKayitlari(site.id);
  const g = new Map<string, { rol: "MALIK" | "KIRACI"; bitisVar: boolean }[]>();
  for (const k of kayit) (g.get(k.daireId) ?? g.set(k.daireId, []).get(k.daireId)!).push({ rol: k.rol as "MALIK" | "KIRACI", bitisVar: k.bitis !== null });
  return new Map([...g].map(([id, l]) => [id, daireDurumlariHesapla(l)]));
}

export async function daireListesiGetir(f: DaireListeFiltre = {}, s: VeriSecenek = {}): Promise<DaireListeSonuc> {
  const gorur = s.kisiGorur ?? false;
  const [daireler, durumHaritasi, eskiM, eskiK] = await Promise.all([daireleriGetir(), daireDurumlari(), eskiKisileriGetir("MALIK", s), eskiKisileriGetir("KIRACI", s)]);
  let satirlar = daireler.map((d): DaireListeSatiri => {
    const v = vadeBolumle(d.bakiye.borclar, d.bakiye.alacakBakiyesiKurus);
    return {
      id: d.id, dbId: d.dbId, blok: d.blok, no: d.no, tur: d.tur, m2: d.m2, arsaPayi: d.arsaPayi, arsaPayiPayda: d.arsaPayiPayda,
      malikler: d.malikler.map((a) => gorunen(a, gorur)), kiraci: d.kiraci === null ? null : gorunen(d.kiraci, gorur),
      borcKurus: v.vadesiGelmisKurus, yaklasanKurus: v.yaklasanKurus, alacakKurus: v.alacakKurus, malikAvansiKurus: d.bakiye.malikAvansiBekleyenKurus, motorBorcKurus: d.bakiye.borcBakiyesiKurus,
      durumlar: durumHaritasi.get(d.dbId) ?? [],
    };
  });
  if (f.ids) {
    const set = new Set(f.ids.map((x) => kodNorm(x)).concat(f.ids));
    satirlar = satirlar.filter((x) => set.has(x.id) || set.has(x.dbId));
  }
  if (f.arama?.trim()) {
    const q = f.arama;
    satirlar = satirlar.filter((x) => aramaEslesir([x.id, ...x.malikler, x.kiraci ?? ""], q));
  }
  satirlar = bakiyeFiltreUygula(satirlar, f.bakiye, (x) => ({ borcKurus: x.borcKurus, alacakKurus: x.alacakKurus }));
  // sekme sayıları durum süzgecinden ÖNCE hesaplanır (sekmeler birbirinden bağımsız sayılır)
  const sekmeSayilari = sekmeSayilariHesapla(satirlar.map((x) => x.durumlar), eskiM.length, eskiK.length);
  if (f.durum) satirlar = satirlar.filter((x) => x.durumlar.includes(f.durum!));
  return { satirlar, sekmeSayilari, hesapTarihi: BUGUN };
}

// ---------- Eski malik / kiracı (kişi bazlı) ----------

export interface EskiKisi {
  kisiId: string; ad: string; daireKodu: string; daireId: string; rol: "MALIK" | "KIRACI";
  baslangic: string; bitis: string;
  /** Kişinin o daireye bağlı cari (defter, 120 net) bakiyesi; cari yoksa tanımsız. + = borçlu. Dairenin bakiyesi değildir. */
  kalanBakiyeKurus?: number;
}

/** DaireKisi.bitis dolu kayıtlar. Aynı kişinin aynı dairede aynı rolde hâlâ aktif kaydı varsa (yeniden kayıt) listeye girmez. */
export async function eskiKisileriGetir(rol: "MALIK" | "KIRACI", s: VeriSecenek = {}): Promise<EskiKisi[]> {
  const gorur = s.kisiGorur ?? false;
  const site = await siteGetir();
  const siteId = site.id;
  const [kayit, aktif] = await Promise.all([
    db.daireKisi.findMany({ where: { siteId, rol, bitis: { not: null } }, include: { kisi: true, daire: { include: { blok: true } } }, orderBy: [{ bitis: "desc" }] }),
    db.daireKisi.findMany({ where: { siteId, rol, bitis: null }, select: { daireId: true, kisiId: true } }),
  ]);
  const aktifSet = new Set(aktif.map((a) => `${a.daireId}|${a.kisiId}`));
  const cariler = await db.cariHesap.findMany({ where: { siteId, tur: rol === "MALIK" ? "UYE_MALIK" : "UYE_KIRACI", kisiId: { not: null } }, select: { id: true, kisiId: true, daireId: true } });
  const cariBakiye = cariler.length ? new Map((await cariListesi()).map((c) => [c.cariId, c.bakiyeKurus])) : new Map<string, number>();
  const cariOf = new Map(cariler.map((c) => [`${c.daireId}|${c.kisiId}`, c.id]));
  return kayit
    .filter((k) => !aktifSet.has(`${k.daireId}|${k.kisiId}`))
    .map((k): EskiKisi => {
      const cid = cariOf.get(`${k.daireId}|${k.kisiId}`);
      return {
        kisiId: k.kisiId, ad: gorunen(k.kisi.ad, gorur), daireKodu: daireKodu(k.daire.blok.ad, k.daire.no), daireId: k.daireId, rol,
        baslangic: istanbulTarihi(k.baslangic), bitis: istanbulTarihi(k.bitis!),
        ...(cid !== undefined && cariBakiye.has(cid) ? { kalanBakiyeKurus: cariBakiye.get(cid)! } : {}),
      };
    });
}

// ---------- Cari listesi (kişi/cari bazlı) ----------

export type CariDurum = "AKTIF_MALIK" | "AKTIF_KIRACI" | "ESKI_MALIK" | "ESKI_KIRACI" | "TEDARIKCI" | "PERSONEL";
export interface CariListeFiltre2 { durum?: CariDurum; bakiye?: BakiyeFiltre; arama?: string; ids?: string[] }
export interface CariListeSatiri extends CariSatiri {
  durum: CariDurum;
  /** Borç-pozitif işaretli değerler: üyede net (+ borçlu); tedarikçi/personelde ödenecek = alacaklı (borcKurus 0). */
  borcKurus: number;
  alacakKurus: number;
}
export type CariSekmeSayilari = Record<CariDurum | "TUMU", number>;

export function cariDurumu(c: Pick<CariSatiri, "tur" | "aktif">): CariDurum {
  if (c.tur === "TEDARIKCI" || c.tur === "PERSONEL") return c.tur;
  return `${c.aktif ? "AKTIF" : "ESKI"}_${c.tur}` as CariDurum;
}
/** Cari bakiyesini borç/alacak yönüne çevirir. Üye: net>0 borç, net<0 alacak(avans). Tedarikçi/personel: bakiye>0 = ödenecek = bizim borcumuz => cari ALACAKLI. */
export function cariBorcAlacak(c: Pick<CariSatiri, "tur" | "netKurus">): BorcAlacak {
  const n = c.netKurus;
  if (c.tur === "TEDARIKCI" || c.tur === "PERSONEL") return { borcKurus: n < 0 ? -n : 0, alacakKurus: n > 0 ? n : 0 };
  return { borcKurus: n > 0 ? n : 0, alacakKurus: n < 0 ? -n : 0 };
}

export async function cariListeGetir(f: CariListeFiltre2 = {}, s: VeriSecenek = {}): Promise<{ satirlar: CariListeSatiri[]; sekmeSayilari: CariSekmeSayilari }> {
  const gorur = s.kisiGorur ?? false;
  let satirlar = (await cariListesi({ arama: f.arama })).map((c): CariListeSatiri => {
    const ba = cariBorcAlacak(c);
    const uye = c.tur === "MALIK" || c.tur === "KIRACI";
    return { ...c, ad: uye ? gorunen(c.ad, gorur) : c.ad, durum: cariDurumu(c), ...ba };
  });
  if (f.ids) { const set = new Set(f.ids); satirlar = satirlar.filter((x) => set.has(x.cariId)); }
  satirlar = bakiyeFiltreUygula(satirlar, f.bakiye, (x) => ({ borcKurus: x.borcKurus, alacakKurus: x.alacakKurus }));
  const sekmeSayilari: CariSekmeSayilari = { TUMU: satirlar.length, AKTIF_MALIK: 0, AKTIF_KIRACI: 0, ESKI_MALIK: 0, ESKI_KIRACI: 0, TEDARIKCI: 0, PERSONEL: 0 };
  for (const x of satirlar) sekmeSayilari[x.durum]++;
  if (f.durum) satirlar = satirlar.filter((x) => x.durum === f.durum);
  return { satirlar, sekmeSayilari };
}

// ---------- Liste tablosu (Excel / Yazdır ortak kaynağı) ----------

export type ListeEkran = "daireler" | "cari";
export interface ListeSutun { ad: string; tur: "METIN" | "TUTAR" | "SAYI" | "TARIH"; topla?: boolean }
export interface ListeTablosu { baslik: string; dosya: string; notlar: string[]; sutunlar: ListeSutun[]; satirlar: (string | number | null)[][] }
export interface ListeIstegi { ekran: ListeEkran; ids?: string[]; durum?: string; bakiye?: BakiyeFiltre; arama?: string }

const DURUM_AD: Record<DaireDurum, string> = { AKTIF_OTURAN: "Oturan", AKTIF_MALIK: "Malik", AKTIF_KIRACI: "Kiracı", ESKI_MALIK: "Eski malik", ESKI_KIRACI: "Eski kiracı" };

/** Excel ve yazdırma sayfası AYNI tabloyu kullanır. ids verilirse yalnız seçilenler, yoksa filtredeki tümü. */
export async function listeTablosu(i: ListeIstegi, s: VeriSecenek = {}): Promise<ListeTablosu> {
  const notlar = [`Hesap tarihi: ${BUGUN.split("-").reverse().join(".")}`, "Borç = vadesi gelmiş (gecikme tazminatı dahil); Yaklaşan ayrı gösterilir."];
  if (i.ekran === "daireler") {
    const d = i.durum as DaireDurum | undefined;
    if (d && !DAIRE_DURUMLARI.includes(d)) throw new FinansHatasi(`Geçersiz durum: ${i.durum}`);
    if (d === "ESKI_MALIK" || d === "ESKI_KIRACI") {
      const eski = (await eskiKisileriGetir(d === "ESKI_MALIK" ? "MALIK" : "KIRACI", s)).filter((x) => !i.ids || i.ids.includes(x.kisiId));
      return {
        baslik: DURUM_AD[d], dosya: `daireler-${d.toLowerCase()}`, notlar,
        sutunlar: [{ ad: "Ad", tur: "METIN" }, { ad: "Daire", tur: "METIN" }, { ad: "Başlangıç", tur: "TARIH" }, { ad: "Bitiş", tur: "TARIH" }, { ad: "Cari bakiye", tur: "TUTAR", topla: true }],
        satirlar: eski.map((x) => [x.ad, x.daireKodu, x.baslangic, x.bitis, x.kalanBakiyeKurus ?? null]),
      };
    }
    const { satirlar } = await daireListesiGetir({ ids: i.ids, durum: d, bakiye: i.bakiye, arama: i.arama }, s);
    return {
      baslik: d ? `Daireler — ${DURUM_AD[d]}` : "Daireler", dosya: d ? `daireler-${d.toLowerCase()}` : "daireler", notlar,
      sutunlar: [
        { ad: "Daire", tur: "METIN" }, { ad: "Malik", tur: "METIN" }, { ad: "Kiracı", tur: "METIN" }, { ad: "m²", tur: "SAYI" }, { ad: "Arsa payı", tur: "METIN" },
        { ad: "Borç (vadesi gelmiş)", tur: "TUTAR", topla: true }, { ad: "Yaklaşan", tur: "TUTAR", topla: true }, { ad: "Alacak", tur: "TUTAR", topla: true },
      ],
      satirlar: satirlar.map((x) => [x.id, x.malikler.join(", "), x.kiraci, x.m2, `${x.arsaPayi}/${x.arsaPayiPayda}`, x.borcKurus, x.yaklasanKurus, x.alacakKurus]),
    };
  }
  const { satirlar } = await cariListeGetir({ ids: i.ids, durum: i.durum as CariDurum | undefined, bakiye: i.bakiye, arama: i.arama }, s);
  return {
    baslik: "Cari hesaplar", dosya: "cari", notlar: [...notlar, "Tedarikçi/personelde Borç sütunu = bize olan borç yönünün tersidir; Alacak = ödenecek tutar."],
    sutunlar: [{ ad: "Cari", tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Daire", tur: "METIN" }, { ad: "Borç", tur: "TUTAR", topla: true }, { ad: "Alacak", tur: "TUTAR", topla: true }, { ad: "Durum", tur: "METIN" }],
    satirlar: satirlar.map((x) => [x.ad, x.tur, x.daireKod ?? null, x.borcKurus, x.alacakKurus, x.aktif ? "Aktif" : "Pasif"]),
  };
}
