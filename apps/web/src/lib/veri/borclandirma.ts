// Borçlandırma (V2-S1; spec §5, ONAY-14/15). Para kuruş Int; hesap motoru/muhasebe paketleri saf, burada yalnız DB yazımı.
// Kurallar: tek transaction; tahakkuk/fiş silinmez (IPTAL + ters fiş); otomatik plan yalnız TASLAK üretir.
// Uygula/geri al sonrası defter motorla uzlaşır: gecikme tazminatı farkı + avans mahsup/sınıflama fişleri (daire düzeyinde).
import { cezaMahsupDisiSeti } from "./ceza-mahsup";
import { borcSorumlusu, odemeKapsami } from "./motor-esle";
import type { Prisma } from "@prisma/client";
import { istanbulTarihi } from "@/lib/bugun";
import { blokKisa, daireKodu } from "@/lib/daire-kod";
import { agirlikliDagit, avansTutari, ayEkle, bakiyeHesapla, donemEkle, donemFarki, HesapHatasi, m2BirimDagit, m2EksikBolumler, tutarYuvarla, yuvarlamaEtiketi, type Borc, type Yuvarlama } from "@sitezeka/hesap";
import {
  borclandirmaFisi, fisHatalari, mahsupFisi, tazminatFarkFisi, tazminatGelirFarkFisi, tersFis, type Fis,
} from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { birimEtiketi } from "@/lib/birim";
import { BUGUN, ayarDonustur, siteGetir } from "./daireler";
import { fisDonustur } from "./cari";
import { hazirTutarNormalle, hazirTutarPaylari, type HazirTutarSatiri } from "./borclandirma-hazir";

type Istemci = Prisma.TransactionClient;
const iso = (d: Date) => istanbulTarihi(d);
const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const gecerliTarih = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(gun(s)) === s;
const gecerliDonem = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export const KULLANICI = "yonetici";
const INT32_MAX = 2_147_483_647;

export class BorclandirmaHatasi extends Error {}

export type BorcTuru = "AIDAT" | "YAKIT" | "DEMIRBAS" | "EK_BUTCE" | "DIGER" | "ISLETME_AVANSI";
/** M2_BIRIM (P6-B): tutarKurus = m² başına BİRİM tutar (kuruş/m²); bölüm tutarı = oran × m². M2 ise TOPLAMI m²'ye göre paylaştırır. */
export type BorcYontemi = "SABIT" | "M2" | "M2_BIRIM" | "ARSA_PAYI" | "KISI_BASI" | "ESIT" | "AIDAT_GRUBU";
/** Borçlandırma girdisinde geçerli yöntemler: BorcYontemi + HAZIR_TUTAR (ONAY-16; plan/otomatik aylıkta kullanılmaz). */
export type GirdiYontemi = BorcYontemi | "HAZIR_TUTAR";
export type BorcHedef = "TUMU" | "BLOK" | "DAIRELER";
export type SorumluSecim = "MALIK" | "KIRACI" | "KIRACI_YOKSA_MALIK";

export const BORC_TURLERI: BorcTuru[] = ["AIDAT", "YAKIT", "DEMIRBAS", "EK_BUTCE", "DIGER", "ISLETME_AVANSI"];
const YONTEMLER: GirdiYontemi[] = ["SABIT", "M2", "M2_BIRIM", "ARSA_PAYI", "KISI_BASI", "ESIT", "AIDAT_GRUBU", "HAZIR_TUTAR"];
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const TUR_ETIKET: Record<BorcTuru, string> = { AIDAT: "aidatı", YAKIT: "yakıt borçlandırması", DEMIRBAS: "demirbaş borçlandırması", EK_BUTCE: "ek bütçe borçlandırması", DIGER: "borçlandırması", ISLETME_AVANSI: "işletme avansı" };

export interface BorclandirmaGirdi {
  tur: BorcTuru;
  /** "YYYY-AA" */
  donem: string;
  /** "YYYY-AA-GG"; gelecekte olabilir (ileri vade). */
  vade: string;
  yontem: GirdiYontemi;
  /** SABIT: daire başına BİRİM tutar; M2_BIRIM: m² başına birim tutar (kuruş/m²); M2/ARSA_PAYI/KISI_BASI/ESIT: TOPLAM tutar (kuruş artığı giderDagit kuralıyla); AIDAT_GRUBU: yok sayılır. */
  tutarKurus: number;
  /** HAZIR_TUTAR (ONAY-16): daire başına hazır tutar listesi (sayaç/Excel); hedef otomatik DAIRELER olur. */
  dairelerTutar?: HazirTutarSatiri[];
  hedef: BorcHedef;
  /** hedef=BLOK: blok id / "B" / "B Blok". */
  blokIds?: string[];
  /** hedef=DAIRELER: daire id ya da "B-7" kodu. */
  dairelerIds?: string[];
  aciklama: string;
  sorumlu: SorumluSecim;
  /** Gelecekte ise işlem ZAMANLANDI olur (uygulama zamanlanmisCalistir ile). Boş = hemen. */
  uygulamaTarihi?: string;
  /** Genel kurul karar no (aidat için önerilir). */
  kararNo?: string;
  /** ISLETME_AVANSI: kaç aylık aidat tutarında (1-24). Tutar = N × aylık aidat (yöntem SABIT ya da M2_BIRIM; tutarKurus = AYLIK birim). */
  avansAySayisi?: number;
  /** BR-1: bölüm tutarını TL adımına yuvarlar (varsayılan YOK = eski davranış). Yuvarlama varken kuruş artığı dağıtılmaz; fark özette görünür. */
  yuvarlama?: Yuvarlama;
}

export interface OnizlemeSatiri {
  daireId: string; // DB id
  daireKod: string; // "B-7"
  cariId: string;
  cariAd: string;
  sorumlu: "MALIK" | "KIRACI";
  /** Uygulanacak (yuvarlanmış) tutar. */
  tutarKurus: number;
  /** BR-1: yuvarlamasız tutar; yuvarlama yoksa tutarKurus ile aynı. */
  hamKurus: number;
  /** BR-1: tutarKurus ile aynı (yuvarlanmış), istemci kolaylığı için. */
  kurus: number;
  /** BR-1: bölüm m² (Daire.m2). */
  m2: number | null;
  /** BR-1: arsa payı (pay; payda ayrı). */
  arsaPayi: number | null;
  mukerrer: boolean;
}

export interface Onizleme {
  girdi: BorclandirmaGirdi;
  satirlar: OnizlemeSatiri[];
  toplamKurus: number;
  /** BR-1: yuvarlamasız toplam. */
  toplamHam: number;
  /** BR-1: yuvarlanmış toplam (= toplamKurus). */
  toplam: number;
  /** BR-1: toplam - toplamHam (yuvarlamanın toplamı değiştirdiği miktar, kuruş; işaretli). */
  fark: number;
  /** BR-1: önizlenen satırların m² toplamı. */
  m2Toplam: number;
  daireSayisi: number;
  uyarilar: string[];
  /** Doluysa uygulanamaz. */
  engeller: string[];
  uygulanabilir: boolean;
  mukerrerDaireler: string[];
  /** uygulamaTarihi gelecekte: Uygula ZAMANLANDI kaydı oluşturur. */
  zamanlanacak: boolean;
}

// ---------------------------------------------------------------- doğrulama / yardımcılar
function ayAdi(donem: string): string {
  return `${AYLAR[Number(donem.slice(5)) - 1]} ${donem.slice(0, 4)}`;
}
export function varsayilanAciklama(tur: BorcTuru, donem: string, avansAy?: number): string {
  if (tur === "ISLETME_AVANSI" && avansAy) return `${ayAdi(donem)} işletme avansı (${avansAy} aylık)`;
  return `${ayAdi(donem)} ${TUR_ETIKET[tur]}`;
}
function sonGun(yil: number, ay: number): number {
  return new Date(Date.UTC(yil, ay, 0)).getUTCDate();
}

export function girdiNormalle(g: BorclandirmaGirdi): BorclandirmaGirdi {
  if (!g || typeof g !== "object") throw new BorclandirmaHatasi("Borçlandırma bilgisi eksik.");
  if (!BORC_TURLERI.includes(g.tur)) throw new BorclandirmaHatasi(`Geçersiz borç türü: ${String(g.tur)}`);
  if (!gecerliDonem(g.donem)) throw new BorclandirmaHatasi("Dönem YYYY-AA biçiminde olmalı.");
  if (!gecerliTarih(g.vade)) throw new BorclandirmaHatasi("Vade tarihi geçerli bir tarih olmalı (YYYY-AA-GG).");
  if (!YONTEMLER.includes(g.yontem)) throw new BorclandirmaHatasi(`Geçersiz dağıtım yöntemi: ${String(g.yontem)}`);
  if (g.yontem === "HAZIR_TUTAR") g = hazirTutarNormalle(g, BorclandirmaHatasi);
  if (g.yontem !== "AIDAT_GRUBU" && g.yontem !== "HAZIR_TUTAR") {
    if (!Number.isInteger(g.tutarKurus) || g.tutarKurus <= 0) throw new BorclandirmaHatasi("Tutar kuruş cinsinden 0'dan büyük tam sayı olmalı.");
    if (g.tutarKurus > INT32_MAX) throw new BorclandirmaHatasi("Tutar üst sınırı aşıyor (en çok 21.474.836,47 TL).");
  }
  if (g.tur === "ISLETME_AVANSI") {
    if (g.yontem !== "SABIT" && g.yontem !== "M2_BIRIM") throw new BorclandirmaHatasi("İşletme avansı yalnız sabit tutar ya da m² başına tutar yöntemiyle girilir.");
    if (!Number.isInteger(g.avansAySayisi) || g.avansAySayisi! < 1 || g.avansAySayisi! > 24) throw new BorclandirmaHatasi("Avans kaç aylık aidat tutarında olacak? (1-24 arası tam sayı)");
  } else if (g.avansAySayisi !== undefined) throw new BorclandirmaHatasi("Ay sayısı yalnız işletme avansında kullanılır.");
  if (g.yontem === "AIDAT_GRUBU" && g.tur !== "AIDAT") throw new BorclandirmaHatasi("Aidat grubu yöntemi yalnız AIDAT türünde kullanılabilir.");
  if (!["TUMU", "BLOK", "DAIRELER"].includes(g.hedef)) throw new BorclandirmaHatasi("Hedef TUMU, BLOK ya da DAIRELER olmalı.");
  if (!["MALIK", "KIRACI", "KIRACI_YOKSA_MALIK"].includes(g.sorumlu)) throw new BorclandirmaHatasi("Sorumlu MALIK, KIRACI ya da KIRACI_YOKSA_MALIK olmalı.");
  if (g.uygulamaTarihi !== undefined && g.uygulamaTarihi !== "" && !gecerliTarih(g.uygulamaTarihi)) throw new BorclandirmaHatasi("Uygulama tarihi geçerli bir tarih olmalı.");
  if (g.yuvarlama !== undefined) {
    const y = g.yuvarlama as Partial<Yuvarlama> | null;
    if (!y || !["YOK", "KURUS_YOK", "BES", "ON"].includes(y.adim as string) || !["YAKIN", "YUKARI"].includes(y.yontem as string)) throw new BorclandirmaHatasi("Yuvarlama adımı YOK/KURUS_YOK/BES/ON, yöntemi YAKIN/YUKARI olmalı.");
  }
  const aciklama = (g.aciklama ?? "").trim().slice(0, 200) || varsayilanAciklama(g.tur, g.donem, g.avansAySayisi);
  return {
    tur: g.tur, donem: g.donem, vade: g.vade, yontem: g.yontem,
    tutarKurus: g.yontem === "AIDAT_GRUBU" || g.yontem === "HAZIR_TUTAR" ? 0 : g.tutarKurus, hedef: g.hedef,
    ...(g.yontem === "HAZIR_TUTAR" ? { dairelerTutar: g.dairelerTutar } : {}),
    ...(g.hedef === "BLOK" ? { blokIds: [...new Set(g.blokIds ?? [])] } : {}),
    ...(g.hedef === "DAIRELER" ? { dairelerIds: [...new Set(g.dairelerIds ?? [])] } : {}),
    aciklama, sorumlu: g.sorumlu,
    ...(g.tur === "ISLETME_AVANSI" ? { avansAySayisi: g.avansAySayisi } : {}),
    ...(g.yuvarlama && g.yuvarlama.adim !== "YOK" ? { yuvarlama: { adim: g.yuvarlama.adim, yontem: g.yuvarlama.yontem } } : {}),
    ...(g.uygulamaTarihi ? { uygulamaTarihi: g.uygulamaTarihi } : {}),
    ...(g.kararNo?.trim() ? { kararNo: g.kararNo.trim().slice(0, 60) } : {}),
  };
}

const DB_YONTEM = (y: GirdiYontemi) => (y === "AIDAT_GRUBU" ? "GRUP" : y);
const UI_YONTEM = (y: string): BorcYontemi => (y === "GRUP" ? "AIDAT_GRUBU" : (y as BorcYontemi));

// ---------------------------------------------------------------- önizleme (saf hesap + okuma)
async function onizleHesapla(c: Istemci | typeof db, siteId: string, ham: BorclandirmaGirdi, bugun: string, haricIslemId?: string): Promise<Onizleme> {
  const girdi = girdiNormalle(ham);
  const [ayar, daireler, cariler, site] = await Promise.all([
    c.siteAyar.findUniqueOrThrow({ where: { siteId } }),
    c.daire.findMany({ where: { siteId }, include: { blok: true, aidatGrubu: true } }),
    c.cariHesap.findMany({ where: { siteId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] }, aktif: true, kapanis: null, daireId: { not: null } } }),
    c.site.findUniqueOrThrow({ where: { id: siteId }, select: { birimAdi: true } }),
  ]);
  const kod = (d: (typeof daireler)[number]) => `${daireKodu(d.blok.ad, d.no)}`;
  const sirali = [...daireler].sort((a, b) => (a.blok.ad === b.blok.ad ? Number(a.no) - Number(b.no) : a.blok.ad < b.blok.ad ? -1 : 1));
  const engeller: string[] = [];
  const uyarilar: string[] = [];

  let hedefler = sirali;
  if (girdi.hedef === "BLOK") {
    const ist = girdi.blokIds ?? [];
    if (ist.length === 0) throw new BorclandirmaHatasi("Blok seçilmedi.");
    const secili = new Set<string>();
    for (const x of ist) {
      const b = daireler.find((d) => d.blok.id === x || d.blok.ad === x || blokKisa(d.blok.ad) === blokKisa(x))?.blok;
      if (!b) throw new BorclandirmaHatasi(`Blok bulunamadı: ${x}`);
      secili.add(b.id);
    }
    hedefler = sirali.filter((d) => secili.has(d.blokId));
  } else if (girdi.hedef === "DAIRELER") {
    const ist = girdi.dairelerIds ?? [];
    if (ist.length === 0) throw new BorclandirmaHatasi("Daire seçilmedi.");
    const secili = new Set<string>();
    for (const x of ist) {
      const d = daireler.find((y) => y.id === x || kod(y) === x.toUpperCase());
      if (!d) throw new BorclandirmaHatasi(`Daire bulunamadı: ${x}`);
      secili.add(d.id);
    }
    hedefler = sirali.filter((d) => secili.has(d.id));
  }
  if (hedefler.length === 0) throw new BorclandirmaHatasi("Borçlandırılacak daire yok.");

  const birimAdiKucuk = birimEtiketi(site).kucukTekil;
  // Dağıtım
  let paylar: number[];
  let hamPaylar: number[] = [];
  try {
    if (girdi.yontem === "AIDAT_GRUBU") {
      const grupsuz = hedefler.filter((d) => !d.aidatGrubu).map(kod);
      if (grupsuz.length) engeller.push(`Aidat grubu atanmamış daire: ${grupsuz.join(", ")}. Önce grup atayın.`);
      paylar = hedefler.map((d) => d.aidatGrubu?.tutarKurus ?? 0);
    } else if (girdi.yontem === "HAZIR_TUTAR") {
      paylar = hazirTutarPaylari(hedefler.map(kod), girdi.dairelerTutar ?? [], BorclandirmaHatasi);
    } else if (girdi.yontem === "M2_BIRIM") {
      // P6-B: m² başına birim fiyat. m²'si 0/boş bölüm varsa borçlandırma ENGELLENİR (sessizce 0 yazılmaz).
      const eksik = m2EksikBolumler(hedefler.map((d) => ({ id: kod(d), m2: d.m2 })));
      if (eksik.length) {
        engeller.push(`m² girilmemiş ${birimAdiKucuk} (${eksik.length}): ${eksik.join(", ")}. Önce Daireler ekranında m² girin; sonra borçlandırın.`);
        paylar = hedefler.map(() => 0);
      } else {
        paylar = m2BirimDagit(girdi.tutarKurus, hedefler.map((d) => ({ id: kod(d), m2: d.m2 }))).map((p) => p.payKurus);
      }
    } else if ((girdi.yontem === "ARSA_PAYI" || girdi.yontem === "M2") && hedefler.some((d) => (girdi.yontem === "ARSA_PAYI" ? d.arsaPayi : d.m2) <= 0)) {
      // Kurulumda "arsa payı sonra" seçildiyse paylar 0'dır: eksik veriyle dağıtmak girilmiş dairelere fazla borç yazar. Engellenir.
      const alanAd = girdi.yontem === "ARSA_PAYI" ? "Arsa payı" : "m²";
      const eksik = hedefler.filter((d) => (girdi.yontem === "ARSA_PAYI" ? d.arsaPayi : d.m2) <= 0).map(kod);
      engeller.push(`${alanAd} girilmemiş daire: ${eksik.slice(0, 8).join(", ")}${eksik.length > 8 ? "…" : ""} (${eksik.length}). Önce Daireler ekranında girin; sonra borçlandırın.`);
      paylar = hedefler.map(() => 0);
    } else {
      paylar = agirlikliDagit(
        girdi.tutarKurus,
        hedefler.map((d) => ({ id: d.id, arsaPayi: d.arsaPayi, m2: d.m2, kisiSayisi: d.kisiSayisi })),
        girdi.yontem,
      ).map((p) => p.payKurus);
    }
    // P6-B: işletme avansı = N × aylık aidat (aylık bölüm tutarı kuruşa yuvarlanmış; sabit ya da m² başına)
    if (girdi.tur === "ISLETME_AVANSI") paylar = paylar.map((p) => avansTutari(p, girdi.avansAySayisi!));
    // BR-1: yuvarlama (bölüm bazında; artık dağıtılmaz, fark özette)
    hamPaylar = [...paylar];
    if (girdi.yuvarlama && girdi.yuvarlama.adim !== "YOK") paylar = paylar.map((p) => tutarYuvarla(p, girdi.yuvarlama!.adim, girdi.yuvarlama!.yontem));
  } catch (e) {
    if (e instanceof HesapHatasi) throw new BorclandirmaHatasi(`Dağıtım hesaplanamadı: ${e.message}`);
    throw e;
  }

  // Cari çözümü
  const malikCari = new Map(cariler.filter((x) => x.tur === "UYE_MALIK").map((x) => [x.daireId!, x]));
  const kiraciCari = new Map(cariler.filter((x) => x.tur === "UYE_KIRACI").map((x) => [x.daireId!, x]));

  // Mükerrer: aynı (kalem, dönem, daire) için aktif tahakkuk
  const mevcut = await c.tahakkuk.findMany({
    where: { siteId, durum: "AKTIF", donem: girdi.donem, kalem: { kod: girdi.tur }, daireId: { in: hedefler.map((d) => d.id) } },
    select: { daireId: true },
  });
  const mukerrerSet = new Set(mevcut.map((m) => m.daireId));

  const satirlar: OnizlemeSatiri[] = [];
  const cariYok: string[] = [];
  const kiraciYok: string[] = [];
  const sifir: string[] = [];
  hedefler.forEach((d, i) => {
    const tutar = paylar[i]!;
    if (tutar > INT32_MAX) throw new BorclandirmaHatasi(`${kod(d)}: tutar üst sınırı aşıyor.`);
    if (tutar === 0) { sifir.push(kod(d)); return; }
    const malik = malikCari.get(d.id), kiraci = kiraciCari.get(d.id);
    let cari = malik, rol: "MALIK" | "KIRACI" = "MALIK";
    if (girdi.sorumlu === "KIRACI") {
      if (!kiraci) { kiraciYok.push(kod(d)); return; }
      cari = kiraci; rol = "KIRACI";
    } else if (girdi.sorumlu === "KIRACI_YOKSA_MALIK" && kiraci) {
      cari = kiraci; rol = "KIRACI";
    }
    if (!cari) { cariYok.push(kod(d)); return; }
    satirlar.push({ daireId: d.id, daireKod: kod(d), cariId: cari.id, cariAd: cari.ad, sorumlu: rol, tutarKurus: tutar, hamKurus: hamPaylar[i]!, kurus: tutar, m2: d.m2 ?? null, arsaPayi: d.arsaPayi ?? null, mukerrer: mukerrerSet.has(d.id) });
  });
  if (cariYok.length) engeller.push(`Cari hesabı olmayan daire: ${cariYok.join(", ")}.`);
  if (kiraciYok.length) engeller.push(`Aktif kiracı carisi olmayan daire (sorumlu=KIRACI): ${kiraciYok.join(", ")}. "Kiracı yoksa malik" seçeneğini kullanın ya da kiracı kaydı açın.`);
  if (sifir.length) uyarilar.push(`Tutarı 0 çıkan daire borçlandırılmadı: ${sifir.join(", ")}.`);
  if (satirlar.length === 0 && engeller.length === 0) engeller.push("Borçlandırılacak tutar yok.");

  const toplam = satirlar.reduce((s, x) => s + x.tutarKurus, 0);
  const toplamHam = satirlar.reduce((s, x) => s + x.hamKurus, 0);
  const m2Toplam = satirlar.reduce((s, x) => s + (x.m2 ?? 0), 0);
  const yuvarlamaVar = !!girdi.yuvarlama && girdi.yuvarlama.adim !== "YOK";
  if (yuvarlamaVar) uyarilar.push(`${yuvarlamaEtiketi(girdi.yuvarlama)}: toplam ${toplam - toplamHam >= 0 ? "+" : "-"}${Math.abs(toplam - toplamHam)} kuruş değişti.`);
  if (!yuvarlamaVar && girdi.yontem !== "SABIT" && girdi.yontem !== "M2_BIRIM" && girdi.yontem !== "AIDAT_GRUBU" && girdi.yontem !== "HAZIR_TUTAR" && sifir.length === 0 && cariYok.length === 0 && kiraciYok.length === 0 && toplam !== girdi.tutarKurus)
    engeller.push(`Dağıtım toplamı (${toplam}) girilen tutarla (${girdi.tutarKurus}) uyuşmuyor.`);

  const mukerrerDaireler = satirlar.filter((x) => x.mukerrer).map((x) => x.daireKod);
  if (mukerrerDaireler.length) {
    const ileti = `${girdi.donem} dönemi ${girdi.tur} için daha önce borçlandırılmış daire: ${mukerrerDaireler.length} (${mukerrerDaireler.slice(0, 8).join(", ")}${mukerrerDaireler.length > 8 ? "…" : ""}).`;
    if (girdi.tur === "EK_BUTCE") uyarilar.push(`${ileti} Ek bütçe bilinçli ikinci borçlandırma olarak izin verilir.`);
    else engeller.push(`${ileti} Çift borçlandırma engellendi; önce önceki işlemi geri alın.`);
  }
  const bekleyen = await c.borclandirmaIslem.count({
    where: { siteId, kalem: girdi.tur, donem: girdi.donem, durum: { in: ["TASLAK", "ZAMANLANDI"] }, ...(haricIslemId ? { id: { not: haricIslemId } } : {}) },
  });
  if (bekleyen) uyarilar.push(`Aynı tür ve dönem için bekleyen ${bekleyen} taslak/zamanlanmış işlem var.`);

  if (girdi.vade < `${girdi.donem}-01`) uyarilar.push("Vade, dönemin başlangıcından önce.");
  if (girdi.vade < bugun) uyarilar.push("Vade geçmiş: gecikme tazminatı uygulandığında hemen işlemeye başlar.");
  if (girdi.tur === "ISLETME_AVANSI") {
    uyarilar.push(`Avans aidattan ayrı kalemde izlenir. Gecikme tazminatı: ${ayar.avansTazminat ? "işler (site ayarı)" : "işlemez (varsayılan)"}. Avans iadesi/mahsubu bu sürümde yok.`);
    if (!girdi.kararNo) uyarilar.push("İşletme avansı genel kurul kararına/işletme projesine dayanmalı; karar no girilmedi.");
  }
  if (girdi.tur === "AIDAT" && !girdi.kararNo) uyarilar.push("Aidat tutarı genel kurul kararına/işletme projesine dayanmalı; karar no girilmedi.");
  const kilit = ayar.kilitTarihi ? iso(ayar.kilitTarihi) : null;
  const uygTarih = girdi.uygulamaTarihi && girdi.uygulamaTarihi <= bugun ? girdi.uygulamaTarihi : bugun;
  if (kilit && uygTarih < kilit) engeller.push(`Dönem kilitli (${kilit} öncesi); uygulama tarihi ${uygTarih}.`);

  return {
    girdi, satirlar, toplamKurus: toplam, toplamHam, toplam, fark: toplam - toplamHam, m2Toplam, daireSayisi: satirlar.length, uyarilar, engeller,
    uygulanabilir: engeller.length === 0, mukerrerDaireler,
    zamanlanacak: !!girdi.uygulamaTarihi && girdi.uygulamaTarihi > bugun,
  };
}

export async function borclandirmaOnizle(girdi: BorclandirmaGirdi, bugun: string = BUGUN): Promise<Onizleme> {
  const site = await siteGetir();
  return onizleHesapla(db, site.id, girdi, bugun);
}

// ---------------------------------------------------------------- defter yazımı
async function fisYaz(tx: Istemci, siteId: string, f: Fis, kilit: string | null): Promise<{ id: string; no: number }> {
  const h = fisHatalari(f, { kilitTarihi: kilit });
  if (h.length) throw new BorclandirmaHatasi(`Muhasebe fişi geçersiz: ${h.join("; ")}`);
  const a = await tx.siteAyar.update({ where: { siteId }, data: { sonFisNo: { increment: 1 } }, select: { sonFisNo: true } });
  const k = await tx.yevmiyeFis.create({
    data: {
      siteId, no: a.sonFisNo, tarih: gun(f.tarih), tur: f.tur, aciklama: f.aciklama, kaynakTur: f.kaynakTur, kaynakId: f.kaynakId,
      belgeNo: f.belgeNo, karsiTaraf: f.karsiTaraf, durum: f.durum, tersiOlanFisId: f.tersiOlanFisId, olusturan: KULLANICI,
      satirlar: {
        create: f.satirlar.map((s, i) => ({
          siteId, sira: i + 1, hesapKod: s.hesapKod, cariId: s.cariId, kasaHesapId: s.kasaHesapId, kalemKodu: s.kalemKodu as never,
          borcKurus: s.borcKurus, alacakKurus: s.alacakKurus, aciklama: s.aciklama,
        })),
      },
    },
  });
  return { id: k.id, no: k.no };
}

/**
 * Defteri motorla eşitler (daire düzeyinde): (1) cari başına gecikme tazminatı farkı (TAZMINAT_TAHAKKUK),
 * (2) 340 avans = motor alacak bakiyesi (AVANS_MAHSUP / AVANS_SINIFLAMA). Sonuçta 120 = motor borç kimliği korunur.
 * Not: motor daire düzeyindedir; kiracı carisi varsa avans düzeltmesi 340'ı tutan (ya da en borçlu) cariye yazılır.
 */
/**
 * ONAY-65 geçişi (bir kez, ileriye dönük; geçmiş fişlere dokunulmaz): önceki sistemde tazminat tahakkuk esasıyla 642'ye yazılmıştı.
 * Eski tip 642 satırı (açıklamasız, TAZMINAT_TAHAKKUK) varsa ve geçiş işareti (DenetimIzi tablo "Onay65Gecis") yoksa: tüm dairelerde
 * defterEsitle'nin 380 eşitlemesi çalışır; henüz tahsil edilmemiş tazminat (motor kalan) bugünkü tarihli 642 B / 380 A düzeltme fişleriyle
 * gelirden çıkarılıp ertelenir (kaynakTur "Onay65Gecis"). Açık döneme tek yönlü düzeltme: eski fişler ve dönemleri değişmez.
 */
export async function tazminatGecisiGerekirseUygula(tx: Istemci, siteId: string, bugun: string, ayarSatiri: Parameters<typeof ayarDonustur>[0], kilit: string | null): Promise<boolean> {
  const eski = await tx.yevmiyeSatir.count({ where: { siteId, hesapKod: "642", aciklama: null, fis: { tur: "TAZMINAT_TAHAKKUK" } } });
  if (eski === 0) return false;
  if ((await tx.denetimIzi.count({ where: { siteId, tablo: "Onay65Gecis" } })) > 0) return false;
  await tx.denetimIzi.create({ data: { siteId, tablo: "Onay65Gecis", kayitId: siteId, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tarih: bugun }), neden: "ONAY-65 geçişi: gecikme tazminatı geliri tahsil edilince yazılır; tahsil edilmemiş kısım ertelendi (geçmiş fişler değişmedi)" } });
  const tumDaireler = (await tx.daire.findMany({ where: { siteId }, select: { id: true } })).map((d) => d.id);
  await defterEsitle(tx, siteId, tumDaireler, bugun, siteId, ayarSatiri, kilit, "Onay65Gecis", true);
  return true;
}

export async function defterEsitle(tx: Istemci, siteId: string, daireIds: string[], bugun: string, kaynakId: string, ayarSatiri: Parameters<typeof ayarDonustur>[0], kilit: string | null, kaynakTur: string = "BorclandirmaIslem", gecisAtla: boolean = false): Promise<number> {
  const ayar = ayarDonustur(ayarSatiri);
  let fisSayisi = 0;
  if (!gecisAtla) await tazminatGecisiGerekirseUygula(tx, siteId, bugun, ayarSatiri, kilit);
  for (const daireId of [...new Set(daireIds)].sort()) {
    const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
    const malik = cariler.find((x) => x.tur === "UYE_MALIK");
    if (!malik) continue;
    const tah = await tx.tahakkuk.findMany({ where: { siteId, daireId, durum: "AKTIF" }, include: { kalem: true } });
    const od = await tx.odeme.findMany({ where: { siteId, daireId, durum: "AKTIF" } });
    const dis = await cezaMahsupDisiSeti(tx, siteId, daireId);
    const kiraciSeti = new Set(cariler.filter((x) => x.tur === "UYE_KIRACI").map((x) => x.id)); // RP-8
    const borclar: Borc[] = tah.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade), mahsupDisi: dis.has(t.id), sorumlu: borcSorumlusu(t.cariId, kiraciSeti) }));
    const r = bakiyeHesapla(borclar, od.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus, kapsam: odemeKapsami(o, kiraciSeti) })), bugun, ayar);

    const motorTaz = new Map<string, number>(cariler.map((x) => [x.id, 0]));
    for (const b of r.borclar) {
      const cid = tah.find((t) => t.id === b.id)?.cariId ?? malik.id;
      motorTaz.set(cid, (motorTaz.get(cid) ?? 0) + b.toplamTazminatTahakkuku);
    }
    const idler = cariler.map((x) => x.id);
    const yaz = await tx.yevmiyeSatir.findMany({ where: { siteId, cariId: { in: idler }, hesapKod: "120", fis: { tur: "TAZMINAT_TAHAKKUK", durum: "AKTIF" } } });
    for (const cid of idler) {
      const yazilmis = yaz.filter((s) => s.cariId === cid).reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
      const f = tazminatFarkFisi({ tarih: bugun, cariId: cid, motorToplamTazminatKurus: motorTaz.get(cid) ?? 0, yazilmisTazminatKurus: yazilmis, kaynakTur, kaynakId, siteId });
      if (f.satirlar.length) { await fisYaz(tx, siteId, f, kilit); fisSayisi++; }
    }

    const s340 = await tx.yevmiyeSatir.findMany({ where: { siteId, cariId: { in: idler }, hesapKod: { in: ["340", "120"] } } });
    const bak = (cid: string, hk: string) => s340.filter((s) => s.cariId === cid && s.hesapKod === hk).reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
    const defterAvans = idler.reduce((s, cid) => s - bak(cid, "340"), 0);
    const fark = defterAvans - r.alacakBakiyesiKurus;
    if (fark > 0) {
      // Defterde fazla avans: borca mahsup (340 B / 120 A) — avansı en çok tutan cari
      const cid = [...idler].sort((a, b) => bak(a, "340") - bak(b, "340"))[0]!;
      await fisYaz(tx, siteId, mahsupFisi({ tarih: bugun, cariId: cid, tutarKurus: fark, kaynakTur, kaynakId, siteId }), kilit);
      fisSayisi++;
    } else if (fark < 0) {
      // Motor daha fazla avans gösteriyor (ör. geri al): 120 B / 340 A — en borçlu cari
      const cid = [...idler].sort((a, b) => bak(b, "120") - bak(a, "120"))[0]!;
      await fisYaz(tx, siteId, mahsupFisi({ tarih: bugun, cariId: cid, tutarKurus: -fark, yon: "AVANSA", kaynakTur, kaynakId, siteId }), kilit);
      fisSayisi++;
    }

    // ONAY-65: 380 (ertelenmiş tazminat) bakiyesi = motor kalan tazminat. Fark (ör. avans mahsubuyla kapanan tazminat) 642'ye yansıtılır.
    // 380 satırları: cari satırlı fişlerden (tazminat tahakkuku, tahsilat, ters) + daireye bağlı gelir-eşitleme fişlerinden (kaynakId = daireId).
    const s380 = await tx.yevmiyeSatir.findMany({
      where: { siteId, hesapKod: "380", OR: [{ fis: { satirlar: { some: { cariId: { in: idler } } } } }, { fis: { kaynakTur: { in: ["TazminatGelir", "Onay65Gecis"] }, kaynakId: daireId } }] },
      select: { borcKurus: true, alacakKurus: true },
    });
    const bakiye380 = s380.reduce((t, x) => t + x.alacakKurus - x.borcKurus, 0);
    const gelirFark = bakiye380 - r.tazminatKalanToplamKurus;
    if (gelirFark !== 0) {
      const gf = tazminatGelirFarkFisi({ tarih: bugun, farkKurus: gelirFark, kaynakTur: kaynakTur === "Onay65Gecis" ? "Onay65Gecis" : "TazminatGelir", kaynakId: daireId, siteId });
      await fisYaz(tx, siteId, gf, kilit);
      fisSayisi++;
    }
  }
  return fisSayisi;
}

// ---------------------------------------------------------------- uygula
export interface UygulaSonuc {
  islemId: string;
  durum: "UYGULANDI" | "ZAMANLANDI" | "TASLAK";
  fisId?: string;
  fisNo?: number;
  toplamKurus: number;
  tahakkukSayisi: number;
  /** Tazminat/avans uzlaştırma için yazılan ek fiş sayısı. */
  ekFisSayisi: number;
  uyarilar: string[];
}

const KALEM_AD: Record<string, string> = { ISLETME_AVANSI: "İşletme avansı", AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", EK_BUTCE: "Ek bütçe", DIGER: "Diğer" };

async function islemKaydiYaz(tx: Istemci, siteId: string, o: Onizleme, durum: "TASLAK" | "ZAMANLANDI" | "UYGULANDI", uygTarih: string, planId?: string, mevcutId?: string) {
  const g = o.girdi;
  const veri = {
    ad: g.yuvarlama && g.yuvarlama.adim !== "YOK" ? `${g.aciklama} (${yuvarlamaEtiketi(g.yuvarlama)})` : g.aciklama, kalem: g.tur, yontem: DB_YONTEM(g.yontem) as never, donem: g.donem,
    toplamKurus: g.yontem === "SABIT" || g.yontem === "M2_BIRIM" || g.yontem === "AIDAT_GRUBU" || g.yontem === "HAZIR_TUTAR" ? o.toplamKurus : g.tutarKurus,
    birimKurus: g.yontem === "SABIT" || g.yontem === "M2_BIRIM" ? g.tutarKurus : null,
    vade: gun(g.vade), sorumluKural: g.sorumlu, kapsam: JSON.stringify({ surum: 1, girdi: g }), durum, uygulamaTarihi: gun(uygTarih), kararNo: g.kararNo ?? null,
  };
  if (mevcutId) return tx.borclandirmaIslem.update({ where: { id: mevcutId }, data: veri });
  return tx.borclandirmaIslem.create({ data: { siteId, planId, ...veri } });
}

async function uygulaCekirdek(girdi: BorclandirmaGirdi, secenek: { islemId?: string; bugun: string; ancakZamanla?: boolean; planId?: string; hemenUygula?: boolean }): Promise<UygulaSonuc> {
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => uygulaTx(tx, siteId, girdi, secenek), { timeout: 60_000, maxWait: 10_000 });
}

/** uygulaCekirdek gövdesi (açık transaction; SIL-1 "geri al" iz kaydını aynı transaction'da yazabilsin diye ayrıldı). */
async function uygulaTx(tx: Istemci, siteId: string, girdi: BorclandirmaGirdi, secenek: { islemId?: string; bugun: string; ancakZamanla?: boolean; planId?: string; hemenUygula?: boolean }): Promise<UygulaSonuc> {
  const { bugun } = secenek;
  {
    const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayar.kilitTarihi ? iso(ayar.kilitTarihi) : null;
    const o = await onizleHesapla(tx, siteId, girdi, bugun, secenek.islemId);
    if (!o.uygulanabilir) throw new BorclandirmaHatasi(`Borçlandırma uygulanamaz: ${o.engeller.join(" ")}`);
    const g = o.girdi;
    const gelecek = !secenek.hemenUygula && !!g.uygulamaTarihi && g.uygulamaTarihi > bugun;
    if (gelecek) {
      const islem = await islemKaydiYaz(tx, siteId, o, "ZAMANLANDI", g.uygulamaTarihi!, secenek.planId, secenek.islemId);
      await tx.denetimIzi.create({ data: { siteId, tablo: "BorclandirmaIslem", kayitId: islem.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ durum: "ZAMANLANDI", uygulamaTarihi: g.uygulamaTarihi, toplamKurus: o.toplamKurus }), neden: "Borçlandırma zamanlandı" } });
      return { islemId: islem.id, durum: "ZAMANLANDI" as const, toplamKurus: o.toplamKurus, tahakkukSayisi: 0, ekFisSayisi: 0, uyarilar: o.uyarilar };
    }
    const tarih = g.uygulamaTarihi && g.uygulamaTarihi <= bugun && !secenek.hemenUygula ? g.uygulamaTarihi : bugun;
    let kalem = await tx.kalem.findUnique({ where: { siteId_kod: { siteId, kod: g.tur } } });
    if (!kalem) kalem = await tx.kalem.create({ data: { siteId, kod: g.tur, ad: KALEM_AD[g.tur] ?? g.tur } });
    const islem = await islemKaydiYaz(tx, siteId, o, "UYGULANDI", tarih, secenek.planId, secenek.islemId);

    const tahIds: string[] = [];
    for (const s of o.satirlar) {
      const t = await tx.tahakkuk.create({
        data: { siteId, daireId: s.daireId, kalemId: kalem.id, donem: g.donem, tutarKurus: s.tutarKurus, vade: gun(g.vade), cariId: s.cariId, islemId: islem.id, aciklama: g.aciklama },
      });
      tahIds.push(t.id);
    }
    // YK-B (ONAY-24 2-A, ONAY-25): fiş vade tarihinde kesilir. Vadesi gelmemiş borçlandırma tahakkuk olarak kaydedilir ama gelire ve 120'ye girmez;
    // vade günü gelince `vadesiGelenleriFisle` (istek anı + günlük cron) fişi vade tarihli keser.
    const vadesiGelmedi = g.vade > bugun;
    let fisBilgi: { id: string; no: number } | null = null;
    if (!vadesiGelmedi) {
      const fis = borclandirmaFisi({
        siteId, tarih, kalem: g.tur, aciklama: `${g.aciklama} (${g.donem})`, kaynakTur: "BorclandirmaIslem", kaynakId: islem.id,
        paylar: o.satirlar.map((s) => ({ cariId: s.cariId, tutarKurus: s.tutarKurus })),
      });
      fisBilgi = await fisYaz(tx, siteId, fis, kilit);
      await tx.tahakkuk.updateMany({ where: { islemId: islem.id }, data: { fisId: fisBilgi.id } });
      await tx.borclandirmaIslem.update({ where: { id: islem.id }, data: { fisId: fisBilgi.id } });
    }
    await tx.denetimIzi.createMany({
      data: [
        { siteId, tablo: "BorclandirmaIslem", kayitId: islem.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ durum: "UYGULANDI", fisNo: fisBilgi?.no ?? null, fisBekliyor: vadesiGelmedi ? g.vade : undefined, toplamKurus: o.toplamKurus, tahakkukSayisi: tahIds.length, ...(g.yuvarlama && g.yuvarlama.adim !== "YOK" ? { yuvarlama: yuvarlamaEtiketi(g.yuvarlama), toplamHam: o.toplamHam } : {}) }), neden: (g.yuvarlama && g.yuvarlama.adim !== "YOK" ? `Borçlandırma uygulandı (${yuvarlamaEtiketi(g.yuvarlama)})` : "Borçlandırma uygulandı") + (vadesiGelmedi ? `; vadesi gelmediği için muhasebe fişi vade tarihinde (${g.vade}) kesilecek` : "") },
        ...tahIds.map((id, i) => ({ siteId, tablo: "Tahakkuk", kayitId: id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ daireKod: o.satirlar[i]!.daireKod, tutarKurus: o.satirlar[i]!.tutarKurus, donem: g.donem, kalem: g.tur, islemId: islem.id }), neden: g.aciklama })),
      ],
    });
    const ek = await defterEsitle(tx, siteId, o.satirlar.map((s) => s.daireId), bugun, islem.id, ayar, kilit);
    return { islemId: islem.id, durum: "UYGULANDI" as const, fisId: fisBilgi?.id, fisNo: fisBilgi?.no, toplamKurus: o.toplamKurus, tahakkukSayisi: tahIds.length, ekFisSayisi: ek, uyarilar: o.uyarilar };
  }
}

/** Önizlemeyi uygular (güncel verilerle yeniden hesaplanır; toplam/daire sayısı farklıysa reddeder). */
export async function borclandirmaUygula(onizleme: Onizleme, bugun: string = BUGUN): Promise<UygulaSonuc> {
  if (!onizleme?.girdi) throw new BorclandirmaHatasi("Önizleme eksik.");
  const taze = await borclandirmaOnizle(onizleme.girdi, bugun);
  if (taze.toplamKurus !== onizleme.toplamKurus || taze.daireSayisi !== onizleme.daireSayisi)
    throw new BorclandirmaHatasi("Önizleme güncel değil (veri değişti); lütfen yeniden önizleyin.");
  return uygulaCekirdek(onizleme.girdi, { bugun });
}

// ---------------------------------------------------------------- taslak / zamanlanmış
function girdiOku(islem: { kapsam: string; kalem: string; yontem: string; donem: string; vade: Date; sorumluKural: string; ad: string; toplamKurus: number | null; birimKurus: number | null; kararNo: string | null; uygulamaTarihi: Date }): BorclandirmaGirdi {
  try {
    const k = JSON.parse(islem.kapsam) as { girdi?: BorclandirmaGirdi };
    if (k.girdi) return k.girdi;
  } catch { /* eski biçim */ }
  // Eski seed taslağı: kapsam {tur:"TUM_SITE"}
  const yontem = UI_YONTEM(islem.yontem);
  return {
    tur: islem.kalem as BorcTuru, donem: islem.donem, vade: iso(islem.vade), yontem,
    tutarKurus: yontem === "SABIT" ? islem.birimKurus ?? 0 : yontem === "AIDAT_GRUBU" ? 0 : islem.toplamKurus ?? 0,
    hedef: "TUMU", aciklama: islem.ad, sorumlu: islem.sorumluKural as SorumluSecim, uygulamaTarihi: iso(islem.uygulamaTarihi), ...(islem.kararNo ? { kararNo: islem.kararNo } : {}),
  };
}

/** Taslağı (ya da zamanlanmış işlemi) yönetici onayıyla HEMEN uygular. */
export async function taslakOnayla(islemId: string, bugun: string = BUGUN): Promise<UygulaSonuc> {
  const site = await siteGetir();
  const islem = await db.borclandirmaIslem.findFirst({ where: { id: islemId, siteId: site.id } });
  if (!islem) throw new BorclandirmaHatasi("İşlem bulunamadı.");
  if (islem.durum !== "TASLAK" && islem.durum !== "ZAMANLANDI") throw new BorclandirmaHatasi(`Yalnız taslak/zamanlanmış işlem onaylanabilir (durum: ${islem.durum}).`);
  return uygulaCekirdek(girdiOku(islem), { islemId, bugun, hemenUygula: true, planId: islem.planId ?? undefined });
}

/** Zamanı gelmiş (uygulamaTarihi <= bugun) ZAMANLANDI işlemleri uygular (demo: "tarihi simüle et"). */
export async function zamanlanmisCalistir(bugun: string = BUGUN): Promise<{ islemId: string; sonuc?: UygulaSonuc; hata?: string }[]> {
  if (!gecerliTarih(bugun)) throw new BorclandirmaHatasi("Geçersiz tarih.");
  const site = await siteGetir();
  const liste = await db.borclandirmaIslem.findMany({ where: { siteId: site.id, durum: "ZAMANLANDI", uygulamaTarihi: { lte: gun(bugun) } }, orderBy: { uygulamaTarihi: "asc" } });
  const out: { islemId: string; sonuc?: UygulaSonuc; hata?: string }[] = [];
  for (const i of liste) {
    try { out.push({ islemId: i.id, sonuc: await uygulaCekirdek(girdiOku(i), { islemId: i.id, bugun, hemenUygula: true, planId: i.planId ?? undefined }) }); }
    catch (e) { out.push({ islemId: i.id, hata: (e as Error).message }); }
  }
  return out;
}

// ---------------------------------------------------------------- geri al
export interface GeriAlSonuc { islemId: string; tersFisId: string; tersFisNo: number; iptalTahakkukSayisi: number; ekFisSayisi: number }

export async function borclandirmaGeriAl(islemId: string, gerekce: string, bugun: string = BUGUN): Promise<GeriAlSonuc> {
  if (!gerekce || gerekce.trim().length < 3) throw new BorclandirmaHatasi("Geri alma gerekçesi zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const islem = await tx.borclandirmaIslem.findFirst({ where: { id: islemId, siteId } });
    if (!islem) throw new BorclandirmaHatasi("İşlem bulunamadı.");
    if (islem.durum === "GERI_ALINDI") throw new BorclandirmaHatasi("Bu işlem zaten geri alınmış.");
    if (islem.durum !== "UYGULANDI") throw new BorclandirmaHatasi(`Yalnız uygulanmış işlem geri alınabilir (durum: ${islem.durum}).`);
    // YK-B: vadesi gelmemiş işlemde fiş henüz kesilmemiştir (islem.fisId boş): geri almada ters fiş gerekmez, tahakkuklar İPTAL edilir.
    // KY-B: düzeltme talebiyle tek satırı düzeltilmiş işlem toplu geri alınamaz (satırın payı kısmi ters fişle zaten çevrildi; çift ters olur).
    if (await tx.tahakkuk.count({ where: { siteId, islemId, durum: "IPTAL" } })) throw new BorclandirmaHatasi("Bu işlemde düzeltme talebiyle iptal edilmiş borç satırı var; toplu geri alınamaz. Kalan satırları tek tek düzeltin.");
    const tah = await tx.tahakkuk.findMany({ where: { siteId, islemId, durum: "AKTIF" }, include: { daire: { include: { blok: true } } } });
    const mahsuplu = await tx.mahsup.findMany({ where: { siteId, durum: "AKTIF", tahakkukId: { in: tah.map((t) => t.id) } }, select: { tahakkukId: true } });
    if (mahsuplu.length) {
      const kodlar = [...new Set(mahsuplu.map((m) => tah.find((t) => t.id === m.tahakkukId)!.daire))].map((d) => `${daireKodu(d.blok.ad, d.no)}`);
      throw new BorclandirmaHatasi(`Geri alınamaz: ${kodlar.length} daireye (${kodlar.slice(0, 8).join(", ")}${kodlar.length > 8 ? "…" : ""}) ödeme mahsup edilmiş. Önce ilgili tahsilatları düzeltin (iptal/ters kayıt), sonra tekrar deneyin.`);
    }
    const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayar.kilitTarihi ? iso(ayar.kilitTarihi) : null;
    let yazilan: { id: string; no: number } | null = null;
    let fisNo: number | null = null;
    if (islem.fisId) {
      const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: islem.fisId, siteId }, include: { satirlar: true } });
      if (!fisRow) throw new BorclandirmaHatasi("Borçlandırma fişi bulunamadı.");
      if (fisRow.durum !== "AKTIF") throw new BorclandirmaHatasi(`Borçlandırma fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
      let ters: Fis;
      try { ters = tersFis(fisDonustur(fisRow), gerekce, bugun, { kilitTarihi: kilit }).ters; }
      catch (e) { throw new BorclandirmaHatasi((e as Error).message); }
      ters.kaynakTur = "BorclandirmaIslem"; ters.kaynakId = islemId; ters.siteId = siteId;
      yazilan = await fisYaz(tx, siteId, ters, kilit);
      await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
      fisNo = fisRow.no;
    }

    await tx.tahakkuk.updateMany({ where: { siteId, islemId, durum: "AKTIF" }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.createMany({
      data: [
        ...tah.map((t) => ({ siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF", tutarKurus: t.tutarKurus }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: yazilan?.no ?? null }), neden: gerekce.trim() })),
        { siteId, tablo: "BorclandirmaIslem", kayitId: islemId, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "UYGULANDI", fisNo }), sonraki: JSON.stringify({ durum: "GERI_ALINDI", tersFisNo: yazilan?.no ?? null }), neden: gerekce.trim() },
      ],
    });
    await tx.borclandirmaIslem.update({ where: { id: islemId }, data: { durum: "GERI_ALINDI", tersFisId: yazilan?.id ?? null } });
    const ek = await defterEsitle(tx, siteId, tah.map((t) => t.daireId), bugun, islemId, ayar, kilit);
    return { islemId, tersFisId: yazilan?.id ?? "", tersFisNo: yazilan?.no ?? 0, iptalTahakkukSayisi: tah.length, ekFisSayisi: ek };
  }, { timeout: 60_000, maxWait: 10_000 });
}

/**
 * SIL-1 "Geri al": geri alınmış (GERI_ALINDI) işlemi AYNI girdiyle YENİ işlem olarak yeniden uygular (güncel veriyle yeniden hesaplanır;
 * eski işlem GERI_ALINDI kalır, iz zinciri DenetimIzi GERI_ALINDI ile bağlanır). Tek transaction.
 */
export async function borclandirmaTekrarUygula(islemId: string, gerekce: string, bugun: string = BUGUN): Promise<UygulaSonuc & { eskiIslemId: string }> {
  if (!gerekce || gerekce.trim().length < 3) throw new BorclandirmaHatasi("Geri alma gerekçesi zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const islem = await tx.borclandirmaIslem.findFirst({ where: { id: islemId, siteId } });
    if (!islem) throw new BorclandirmaHatasi("İşlem bulunamadı.");
    if (islem.durum !== "GERI_ALINDI") throw new BorclandirmaHatasi(`Yalnız silinmiş (geri alınmış) borçlandırma geri getirilebilir (durum: ${islem.durum}).`);
    if (await tx.denetimIzi.count({ where: { siteId, tablo: "BorclandirmaIslem", kayitId: islemId, islem: "GERI_ALINDI" } })) throw new BorclandirmaHatasi("Bu borçlandırma zaten geri getirilmiş.");
    const sonuc = await uygulaTx(tx, siteId, girdiOku(islem), { bugun, hemenUygula: true });
    await tx.denetimIzi.create({ data: { siteId, tablo: "BorclandirmaIslem", kayitId: islemId, islem: "GERI_ALINDI", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "GERI_ALINDI" }), sonraki: JSON.stringify({ yeniIslemId: sonuc.islemId, toplamKurus: sonuc.toplamKurus, tahakkukSayisi: sonuc.tahakkukSayisi }), neden: gerekce.trim() } });
    return { ...sonuc, eskiIslemId: islemId };
  }, { timeout: 60_000, maxWait: 10_000 });
}

// ---------------------------------------------------------------- plan (otomatik aylık; yalnız TASLAK üretir)
export interface PlanGirdi {
  id?: string;
  ad: string;
  tur: BorcTuru;
  yontem: BorcYontemi;
  tutarKurus: number;
  /** Ayın günü (1-28): bu günden itibaren taslak üretilir. */
  gun: number;
  /** Vade günü (1-28); gun'dan küçükse vade bir sonraki aya düşer. */
  vadeGunu: number;
  hedef: BorcHedef;
  blokIds?: string[];
  dairelerIds?: string[];
  sorumlu: SorumluSecim;
  aciklama?: string;
  kararNo?: string;
  aktif?: boolean;
}
export interface PlanKaydi extends Omit<PlanGirdi, "id" | "aktif"> { id: string; aktif: boolean; sonCalisanDonem: string | null }

function planGirdiDogrula(p: PlanGirdi): void {
  if (!p.ad?.trim()) throw new BorclandirmaHatasi("Plan adı zorunlu.");
  if (!Number.isInteger(p.gun) || p.gun < 1 || p.gun > 28) throw new BorclandirmaHatasi("Plan günü 1-28 arası olmalı.");
  if (!Number.isInteger(p.vadeGunu) || p.vadeGunu < 1 || p.vadeGunu > 28) throw new BorclandirmaHatasi("Vade günü 1-28 arası olmalı.");
  girdiNormalle({ tur: p.tur, donem: "2000-01", vade: "2000-01-15", yontem: p.yontem, tutarKurus: p.tutarKurus, hedef: p.hedef, blokIds: p.blokIds, dairelerIds: p.dairelerIds, aciklama: p.aciklama ?? "", sorumlu: p.sorumlu });
}

export async function planKaydet(p: PlanGirdi): Promise<PlanKaydi> {
  planGirdiDogrula(p);
  const site = await siteGetir();
  const data = {
    ad: p.ad.trim(), kalem: p.tur, yontem: DB_YONTEM(p.yontem) as never, gun: p.gun, vadeGunu: p.vadeGunu, aktif: p.aktif ?? true,
    parametre: JSON.stringify({ tutarKurus: p.yontem === "AIDAT_GRUBU" ? 0 : p.tutarKurus, hedef: p.hedef, blokIds: p.blokIds, dairelerIds: p.dairelerIds, sorumlu: p.sorumlu, aciklama: p.aciklama?.trim() ?? "", kararNo: p.kararNo?.trim() ?? "" }),
  };
  let satir;
  if (p.id) {
    const var_ = await db.borclandirmaPlan.findFirst({ where: { id: p.id, siteId: site.id } });
    if (!var_) throw new BorclandirmaHatasi("Plan bulunamadı.");
    satir = await db.borclandirmaPlan.update({ where: { id: p.id }, data });
  } else satir = await db.borclandirmaPlan.create({ data: { siteId: site.id, ...data } });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "BorclandirmaPlan", kayitId: satir.id, islem: p.id ? "DUZELT" : "OLUSTUR", kullanici: KULLANICI, sonraki: data.parametre } });
  return planDonustur(satir);
}

export function planDonustur(s: { id: string; ad: string; kalem: string; yontem: string; parametre: string; gun: number; vadeGunu: number; aktif: boolean; sonCalisanDonem: string | null }): PlanKaydi {
  const x = JSON.parse(s.parametre) as { tutarKurus: number; hedef: BorcHedef; blokIds?: string[]; dairelerIds?: string[]; sorumlu: SorumluSecim; aciklama?: string; kararNo?: string };
  return {
    id: s.id, ad: s.ad, tur: s.kalem as BorcTuru, yontem: UI_YONTEM(s.yontem), tutarKurus: x.tutarKurus, gun: s.gun, vadeGunu: s.vadeGunu,
    hedef: x.hedef, blokIds: x.blokIds, dairelerIds: x.dairelerIds, sorumlu: x.sorumlu, aciklama: x.aciklama, kararNo: x.kararNo || undefined,
    aktif: s.aktif, sonCalisanDonem: s.sonCalisanDonem,
  };
}

export async function planlariListele(): Promise<PlanKaydi[]> {
  const site = await siteGetir();
  return (await db.borclandirmaPlan.findMany({ where: { siteId: site.id }, orderBy: { ad: "asc" } })).map(planDonustur);
}

export interface PlanCalistirSonuc { planId: string; planAd: string; sonuc: "TASLAK_URETILDI" | "ATLANDI"; islemId?: string; neden?: string }

/**
 * Aktif planlar için bugunun ayına ait TASLAK üretir (UYGULAMAZ; ONAY-15). Aynı plan aynı dönemde iki kez çalışmaz;
 * aynı tür+dönem için zaten aktif borçlandırma ya da bekleyen taslak varsa atlanır.
 */
export async function planCalistir(bugun: string = BUGUN): Promise<PlanCalistirSonuc[]> {
  if (!gecerliTarih(bugun)) throw new BorclandirmaHatasi("Geçersiz tarih.");
  const site = await siteGetir();
  const siteId = site.id;
  const donem = bugun.slice(0, 7);
  const gunNo = Number(bugun.slice(8));
  const out: PlanCalistirSonuc[] = [];
  for (const p of (await db.borclandirmaPlan.findMany({ where: { siteId, aktif: true }, orderBy: { ad: "asc" } })).map(planDonustur)) {
    const atla = (neden: string) => out.push({ planId: p.id, planAd: p.ad, sonuc: "ATLANDI", neden });
    if (p.sonCalisanDonem === donem) { atla(`${donem} için bu plan zaten çalıştı.`); continue; }
    if (gunNo < p.gun) { atla(`Plan günü (${p.gun}) henüz gelmedi.`); continue; }
    let vadeAy = donem;
    if (p.vadeGunu < p.gun) { const y = Number(donem.slice(0, 4)), m = Number(donem.slice(5)); vadeAy = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; }
    const vade = `${vadeAy}-${String(p.vadeGunu).padStart(2, "0")}`;
    const girdi: BorclandirmaGirdi = {
      tur: p.tur, donem, vade, yontem: p.yontem, tutarKurus: p.tutarKurus, hedef: p.hedef, blokIds: p.blokIds, dairelerIds: p.dairelerIds,
      aciklama: p.aciklama?.trim() || varsayilanAciklama(p.tur, donem), sorumlu: p.sorumlu, uygulamaTarihi: `${donem}-${String(p.gun).padStart(2, "0")}`, kararNo: p.kararNo,
    };
    let o: Onizleme;
    try { o = await onizleHesapla(db, siteId, girdi, bugun); } catch (e) { atla((e as Error).message); continue; }
    // m² başına tutar: m²'si olmayan bölüm varsa taslak hazırlanmaz (elle borçlandırmayla aynı kural; sessizce 0 yazılmaz).
    if (p.yontem === "M2_BIRIM" && !o.uygulanabilir) { atla(o.engeller.join(" ")); continue; }
    const bekleyen = await db.borclandirmaIslem.count({ where: { siteId, kalem: p.tur, donem, durum: { in: ["TASLAK", "ZAMANLANDI"] } } });
    if (bekleyen) { atla(`${donem} ${p.tur} için bekleyen taslak zaten var.`); continue; }
    if (o.mukerrerDaireler.length && p.tur !== "EK_BUTCE") { atla(`${donem} ${p.tur} zaten borçlandırılmış (${o.mukerrerDaireler.length} daire).`); continue; }
    const islem = await db.$transaction(async (tx) => {
      const i = await islemKaydiYaz(tx, siteId, o, "TASLAK", girdi.uygulamaTarihi!, p.id);
      await tx.borclandirmaPlan.update({ where: { id: p.id }, data: { sonCalisanDonem: donem } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "BorclandirmaIslem", kayitId: i.id, islem: "OLUSTUR", kullanici: "plan", sonraki: JSON.stringify({ durum: "TASLAK", planId: p.id, donem, toplamKurus: o.toplamKurus }), neden: "Otomatik plan taslağı; yönetici onayı bekliyor" } });
      return i;
    });
    out.push({ planId: p.id, planAd: p.ad, sonuc: "TASLAK_URETILDI", islemId: islem.id });
  }
  return out;
}

// ---------------------------------------------------------------- geçmiş
export interface IslemOzet {
  id: string;
  ad: string;
  tur: BorcTuru;
  yontem: BorcYontemi;
  donem: string;
  vade: string;
  durum: "TASLAK" | "ZAMANLANDI" | "UYGULANDI" | "GERI_ALINDI";
  sorumlu: SorumluSecim;
  /** Uygulanmamış taslakta girdiden hesaplanan toplam olabilir (AIDAT_GRUBU taslağında null). */
  toplamKurus: number | null;
  daireSayisi: number | null;
  uygulamaTarihi: string;
  fisNo?: number;
  tersFisNo?: number;
  planId?: string;
  kararNo?: string;
  olusturma: string;
}

export async function islemGecmisi(): Promise<IslemOzet[]> {
  const site = await siteGetir();
  const siteId = site.id;
  const liste = await db.borclandirmaIslem.findMany({ where: { siteId }, orderBy: [{ olusturma: "desc" }] });
  const fisIds = liste.flatMap((i) => [i.fisId, i.tersFisId]).filter((x): x is string => !!x);
  const fisler = await db.yevmiyeFis.findMany({ where: { siteId, id: { in: fisIds } }, select: { id: true, no: true } });
  const no = new Map(fisler.map((f) => [f.id, f.no]));
  const sayim = await db.tahakkuk.groupBy({ by: ["islemId"], where: { siteId, islemId: { in: liste.map((i) => i.id) } }, _count: { _all: true }, _sum: { tutarKurus: true } });
  const sy = new Map(sayim.map((s) => [s.islemId, s]));
  return liste.map((i) => {
    const s = sy.get(i.id);
    return {
      id: i.id, ad: i.ad, tur: i.kalem as BorcTuru, yontem: UI_YONTEM(i.yontem), donem: i.donem, vade: iso(i.vade), durum: i.durum,
      sorumlu: i.sorumluKural, toplamKurus: s?._sum.tutarKurus ?? i.toplamKurus, daireSayisi: s?._count._all ?? null,
      uygulamaTarihi: iso(i.uygulamaTarihi), fisNo: i.fisId ? no.get(i.fisId) : undefined, tersFisNo: i.tersFisId ? no.get(i.tersFisId) : undefined,
      planId: i.planId ?? undefined, kararNo: i.kararNo ?? undefined, olusturma: i.olusturma.toISOString(),
    };
  });
}

/** Taslak/zamanlanmış işlemin güncel önizlemesi (onay ekranı için). */
export async function islemOnizle(islemId: string, bugun: string = BUGUN): Promise<Onizleme> {
  const site = await siteGetir();
  const islem = await db.borclandirmaIslem.findFirst({ where: { id: islemId, siteId: site.id } });
  if (!islem) throw new BorclandirmaHatasi("İşlem bulunamadı.");
  return onizleHesapla(db, site.id, girdiOku(islem), bugun, islemId);
}

// ---------------------------------------------------------------- BR-3: geçen ayın aynısı + aylık otomatik taslak
export interface GecenAySonuc {
  girdi: BorclandirmaGirdi;
  kaynakIslemId: string;
  kaynakDonem: string;
  /** Hedef dönem için zaten uygulanmış/bekleyen işlem vb. */
  uyarilar: string[];
}

/** Açıklamadaki "Aralık 2026" ifadesini yeni dönemin ay adıyla değiştirir; bulunamazsa varsayılan açıklama. */
export function aciklamaDonemGuncelle(aciklama: string, eskiDonem: string, yeniDonem: string, tur: BorcTuru): string {
  const eski = ayAdi(eskiDonem);
  return aciklama.includes(eski) ? aciklama.split(eski).join(ayAdi(yeniDonem)) : varsayilanAciklama(tur, yeniDonem);
}

/**
 * Son UYGULANMIŞ aidat borçlandırmasının girdisini bir ay ileri alarak döndürür (yöntem, tutar/oran, kapsam, yuvarlama, sorumlu, vade günü).
 * hedefDonem verilmezse son dönem + 1 ay. Hiç uygulanmış aidat yoksa null. Hiçbir şey yazmaz.
 */
export async function gecenAyinAynisi(siteId: string, hedefDonem?: string): Promise<GecenAySonuc | null> {
  if (hedefDonem !== undefined && !gecerliDonem(hedefDonem)) throw new BorclandirmaHatasi("Dönem YYYY-AA biçiminde olmalı.");
  const kaynak = await db.borclandirmaIslem.findFirst({ where: { siteId, kalem: "AIDAT", durum: "UYGULANDI" }, orderBy: [{ donem: "desc" }, { olusturma: "desc" }] });
  if (!kaynak) return null;
  const eski = girdiOku(kaynak);
  const yeniDonem = hedefDonem ?? donemEkle(eski.donem, 1);
  const fark = donemFarki(eski.donem, yeniDonem);
  const { uygulamaTarihi: _u, ...kalan } = eski;
  const girdi: BorclandirmaGirdi = {
    ...kalan, donem: yeniDonem, vade: ayEkle(eski.vade, fark),
    aciklama: aciklamaDonemGuncelle(eski.aciklama, eski.donem, yeniDonem, eski.tur),
  };
  const uyarilar: string[] = [];
  const var_ = await db.borclandirmaIslem.findMany({ where: { siteId, kalem: "AIDAT", donem: yeniDonem, durum: { in: ["UYGULANDI", "TASLAK", "ZAMANLANDI"] } }, select: { durum: true } });
  if (var_.some((x) => x.durum === "UYGULANDI")) uyarilar.push(`${ayAdi(yeniDonem)} için aidat zaten borçlandırılmış; yeniden yazarsanız mükerrer olur.`);
  const bekleyen = var_.filter((x) => x.durum !== "UYGULANDI").length;
  if (bekleyen) uyarilar.push(`${ayAdi(yeniDonem)} için bekleyen ${bekleyen} aidat taslağı/zamanlanmış işlem var.`);
  return { girdi, kaynakIslemId: kaynak.id, kaynakDonem: eski.donem, uyarilar };
}

export async function gecenAyinAynisiSite(): Promise<GecenAySonuc | null> {
  return gecenAyinAynisi((await siteGetir()).id);
}

export interface OtomatikTaslakSonuc {
  durum: "KAPALI" | "KAYNAK_YOK" | "ZATEN_VAR" | "ENGEL" | "TASLAK_URETILDI";
  islemId?: string;
  donem?: string;
  neden?: string;
}

/**
 * Ayar açıksa bugunun ayı için aidat TASLAĞI üretir (UYGULAMAZ; tahakkuk/fiş yazılmaz).
 * Dönem başına en fazla 1 kez: o dönem için herhangi bir aidat işlemi (taslak, zamanlanmış, uygulanmış, geri alınmış) varsa üretmez.
 */
export async function otomatikTaslakHazirla(bugun: string = BUGUN): Promise<OtomatikTaslakSonuc> {
  if (!gecerliTarih(bugun)) throw new BorclandirmaHatasi("Geçersiz tarih.");
  const site = await siteGetir();
  const siteId = site.id;
  const donem = bugun.slice(0, 7);
  const ayar = await db.siteAyar.findUnique({ where: { siteId }, select: { otomatikTaslak: true } });
  if (!ayar?.otomatikTaslak) return { durum: "KAPALI" };
  const kaynak = await gecenAyinAynisi(siteId, donem);
  if (!kaynak) return { durum: "KAYNAK_YOK", donem };
  if (kaynak.kaynakDonem >= donem) return { durum: "ZATEN_VAR", donem, neden: "Bu ay (ya da sonrası) için aidat zaten borçlandırılmış." };
  let o: Onizleme;
  try { o = await onizleHesapla(db, siteId, kaynak.girdi, bugun); } catch (e) { return { durum: "ENGEL", donem, neden: (e as Error).message }; }
  if (!o.uygulanabilir) return { durum: "ENGEL", donem, neden: o.engeller.join(" ") };
  return db.$transaction(async (tx) => {
    const mevcut = await tx.borclandirmaIslem.findFirst({ where: { siteId, kalem: "AIDAT", donem }, orderBy: { olusturma: "asc" } });
    if (mevcut) return { durum: "ZATEN_VAR" as const, donem, islemId: mevcut.id };
    const i = await islemKaydiYaz(tx, siteId, o, "TASLAK", bugun);
    await tx.denetimIzi.create({ data: { siteId, tablo: "BorclandirmaIslem", kayitId: i.id, islem: "OLUSTUR", kullanici: "otomatik-taslak", sonraki: JSON.stringify({ durum: "TASLAK", donem, toplamKurus: o.toplamKurus, kaynakIslemId: kaynak.kaynakIslemId }), neden: "Aylık otomatik aidat taslağı; yönetici onayı bekliyor (tahakkuk yazılmadı)" } });
    return { durum: "TASLAK_URETILDI" as const, donem, islemId: i.id };
  });
}

export async function otomatikTaslakAyari(): Promise<boolean> {
  const site = await siteGetir();
  return !!(await db.siteAyar.findUnique({ where: { siteId: site.id }, select: { otomatikTaslak: true } }))?.otomatikTaslak;
}

export async function otomatikTaslakAyarla(acik: boolean): Promise<boolean> {
  if (typeof acik !== "boolean") throw new BorclandirmaHatasi("Geçersiz değer.");
  const site = await siteGetir();
  const onceki = await otomatikTaslakAyari();
  if (onceki === acik) return acik;
  await db.$transaction([
    db.siteAyar.update({ where: { siteId: site.id }, data: { otomatikTaslak: acik } }),
    db.denetimIzi.create({ data: { siteId: site.id, tablo: "SiteAyar", kayitId: site.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ otomatikTaslak: onceki }), sonraki: JSON.stringify({ otomatikTaslak: acik }), neden: "Aylık otomatik aidat taslağı ayarı" } }),
  ]);
  return acik;
}

/** Ekranda gösterilecek: bu dönemin otomatik taslağı (varsa). */
export async function bekleyenOtomatikTaslak(bugun: string = BUGUN): Promise<{ islemId: string; ad: string; donem: string } | null> {
  const site = await siteGetir();
  const donem = bugun.slice(0, 7);
  const i = await db.borclandirmaIslem.findFirst({ where: { siteId: site.id, kalem: "AIDAT", donem, durum: "TASLAK", planId: null }, orderBy: { olusturma: "desc" } });
  if (!i) return null;
  const iz = await db.denetimIzi.findFirst({ where: { siteId: site.id, tablo: "BorclandirmaIslem", kayitId: i.id, kullanici: "otomatik-taslak" } });
  return iz ? { islemId: i.id, ad: i.ad, donem } : null;
}
