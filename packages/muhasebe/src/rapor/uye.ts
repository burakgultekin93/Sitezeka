// R8 Bütçe/işletme projesi (gerçekleşen), R9 Borçlu listesi, R11 Yaşlandırma.
import { hesapAdi, hesapTuru } from "../hesap-plani";
import type { Tarih } from "../tipler";
import {
  ayBasi, bosRapor, donemAySayisi, donemDogrula, gunEkle, hesapNetleri, kanitHesapla, oranYuzde, tlYaz,
  type Rapor, type RaporBaglam, type RaporDonem, type RaporSutun,
} from "./ortak";

// ================================================================ R8 Bütçe / işletme projesi
export interface ButceKalemiGirdi {
  hesapKod: string; // 7xx
  tutarKurus: number;
  periyot: "AYLIK" | "YILLIK";
}
export interface ButceSatiri {
  hesapKod: string;
  grup: string;
  butceKurus: number;
  gerceklesenKurus: number;
  kalanKurus: number;
  kullanimYuzde: number | null;
  asim: boolean;
}

const BUTCE_SUTUN: RaporSutun[] = [
  { anahtar: "grup", ad: "Gider grubu", tur: "METIN" },
  { anahtar: "butce", ad: "Bütçe / tahmin", tur: "TUTAR" },
  { anahtar: "gerceklesen", ad: "Gerçekleşen", tur: "TUTAR" },
  { anahtar: "kalan", ad: "Kalan", tur: "TUTAR" },
  { anahtar: "kullanim", ad: "Kullanım %", tur: "YUZDE" },
  { anahtar: "uyari", ad: "Uyarı", tur: "METIN" },
];

/** Yarım yukarı bölme (pozitif tamsayılar). */
const bol = (pay: number, payda: number) => Math.floor((pay * 2 + payda) / (2 * payda));

/**
 * Bütçe verilirse dönem bütçesi = aylık × ay sayısı ya da yıllık × ay sayısı / 12 (yarım yukarı).
 * Bütçe YOKSA işletme projesi tahmini = dönemden önceki 12 takvim ayının (veri varsa o kadarının) aylık ortalaması × ay sayısı;
 * bu durum dipnotta belirtilir. Bütçe verisi kaynağı (ButceKalemi tablosu) henüz yoktur; girdiyle gelir.
 */
export function butceGerceklesen(b: RaporBaglam, donem: RaporDonem, butce?: ButceKalemiGirdi[]): Rapor {
  const d = donemDogrula(donem);
  const ayS = donemAySayisi(d);
  const r = bosRapor("Bütçe / İşletme Projesi — Gerçekleşen", b, d, BUTCE_SUTUN, [], "TAHAKKUK");
  const gerc = hesapNetleri(b.fisler, d);
  const butceMap = new Map<string, number>();
  let tahminMi = false;
  if (butce && butce.length) {
    for (const k of butce) {
      const v = k.periyot === "AYLIK" ? k.tutarKurus * ayS : bol(k.tutarKurus * ayS, 12);
      butceMap.set(k.hesapKod, (butceMap.get(k.hesapKod) ?? 0) + v);
    }
    r.dipnotlar.unshift("Bütçe: yönetimin girdiği işletme projesi/bütçe kalemleri (dönem payı).");
  } else {
    tahminMi = true;
    const pencereBas = ayBasi(d.baslangic, -12), pencereBit = gunEkle(d.baslangic, -1);
    const gecmis = hesapNetleri(b.fisler, { baslangic: pencereBas, bitis: pencereBit });
    // Veri olan ay sayısı (en az 1, en çok 12): ilk gider hareketinden pencere sonuna.
    let ilk: Tarih | undefined;
    for (const f of b.fisler)
      if (f.tarih >= pencereBas && f.tarih <= pencereBit && f.satirlar.some((s) => hesapTuru(s.hesapKod) === "GIDER") && (!ilk || f.tarih < ilk)) ilk = f.tarih;
    const veriAy = ilk ? Math.min(12, Math.max(1, donemAySayisi({ baslangic: ilk, bitis: pencereBit }))) : 0;
    if (veriAy > 0)
      for (const [kod, net] of gecmis) if (hesapTuru(kod) === "GIDER" && net > 0) butceMap.set(kod, bol(net * ayS, veriAy));
    r.dipnotlar.unshift(
      veriAy > 0
        ? `Bütçe girilmediği için işletme projesi TAHMİNİ kullanıldı: dönemden önceki ${veriAy} ayın aylık gider ortalaması × ${ayS} ay (${pencereBas} – ${pencereBit}). Gerçek işletme projesi onayı yerine geçmez.`
        : "Bütçe girilmedi ve önceki 12 ayda gider kaydı yok; tahmin üretilemedi.",
    );
  }
  const kodlar = [...new Set([...butceMap.keys(), ...[...gerc.keys()].filter((k) => hesapTuru(k) === "GIDER")])].sort();
  let bt = 0, gt = 0;
  const satirlar: ButceSatiri[] = kodlar.map((kod) => {
    const bu = butceMap.get(kod) ?? 0, ge = gerc.get(kod) ?? 0;
    return { hesapKod: kod, grup: hesapAdi(kod), butceKurus: bu, gerceklesenKurus: ge, kalanKurus: bu - ge, kullanimYuzde: bu === 0 ? null : oranYuzde(ge, bu), asim: bu > 0 && ge > bu };
  });
  for (const s of satirlar) {
    bt += s.butceKurus; gt += s.gerceklesenKurus;
    r.satirlar.push({ grup: s.grup, butce: s.butceKurus, gerceklesen: s.gerceklesenKurus, kalan: s.kalanKurus, kullanim: s.kullanimYuzde, uyari: s.asim ? "Bütçe aşıldı" : s.butceKurus === 0 && s.gerceklesenKurus > 0 ? "Bütçesiz gider" : "" });
  }
  r.toplamlar = { grup: "TOPLAM", butce: bt, gerceklesen: gt, kalan: bt - gt, kullanim: bt === 0 ? null : oranYuzde(gt, bt), uyari: gt > bt && bt > 0 ? "Bütçe aşıldı" : "" };
  r.ozet = { butce: bt, gerceklesen: gt, kalan: bt - gt, ayAdedi: ayS, tahmin: tahminMi ? 1 : 0 };
  const daire = b.cariler.filter((c) => c.daireKod).map((c) => c.daireKod);
  const daireSayisi = new Set(daire).size;
  if (daireSayisi > 0 && bt > 0) {
    r.ozet.tahminiAylikAidatKurus = bol(bt, ayS * daireSayisi);
    r.dipnotlar.push(`Tahmini aylık aidat (eşit dağıtımla, ${daireSayisi} daire): ${tlYaz(r.ozet.tahminiAylikAidatKurus!)} — yalnızca bilgi; dağıtım anahtarı site ayarındadır.`);
  }
  r.ek = { satirlar, tahminMi };
  return r;
}

// ================================================================ R9 Borçlu listesi
export interface BorcluGirdi {
  daireKod: string; // "B-7"
  blok: string;
  cariAd: string;
  rol: string; // MALIK | KIRACI
  /** Motor kalem bakiyeleri: kalem kodu -> {anapara, tazminat}. RP-3b K3: YALNIZ vadesi gelmiş borçlar ("Borç"). */
  kalemler: Record<string, { anaparaKurus: number; tazminatKurus: number }>;
  /** K3: vadesi gelmemiş açık borç ("Yaklaşan"; bakiyeHesapla.yaklasanKurus). Yoksa 0. */
  yaklasanKurus?: number;
  /** YK-B: yaklaşan içinde muhasebe fişi HENÜZ kesilmemiş (vade gününde kesilir) kısım; defter 120'de yoktur. */
  yaklasanFissizKurus?: number;
  avansKurus?: number;
}
export interface BorcluFiltre { blok?: string; minBorcKurus?: number; tazminatDahil?: boolean; avansGoster?: boolean; rol?: string }
export interface BorcluSatiri {
  daireKod: string; cariAd: string; rol: string;
  devrKurus: number; aidatKurus: number; yakitKurus: number; demirbasKurus: number; digerKurus: number; tazminatKurus: number;
  /** Vadesi gelmiş borç (anapara + tazminat). */
  toplamKurus: number;
  /** Yaklaşan (vadesi gelmemiş) açık borç; `toplamKurus`a DAHİL DEĞİL. */
  yaklasanKurus: number;
  avansKurus: number;
}

const BORCLU_SUTUN = (avans: boolean): RaporSutun[] => [
  { anahtar: "daire", ad: "Daire", tur: "METIN" },
  { anahtar: "cari", ad: "Cari", tur: "METIN" },
  { anahtar: "rol", ad: "Rol", tur: "METIN" },
  { anahtar: "devreden", ad: "Devreden", tur: "TUTAR" },
  { anahtar: "aidat", ad: "Aidat", tur: "TUTAR" },
  { anahtar: "yakit", ad: "Yakıt", tur: "TUTAR" },
  { anahtar: "demirbas", ad: "Demirbaş", tur: "TUTAR" },
  { anahtar: "diger", ad: "Diğer kalemler", tur: "TUTAR" },
  { anahtar: "tazminat", ad: "Gecikme tazminatı", tur: "TUTAR" },
  { anahtar: "toplam", ad: "Borç (vadesi gelmiş)", tur: "TUTAR" },
  { anahtar: "yaklasan", ad: "Yaklaşan (vadesi gelmemiş)", tur: "TUTAR" },
  ...(avans ? [{ anahtar: "avans", ad: "Avans (A)", tur: "TUTAR" as const }] : []),
];

export function borcluSatiriKur(g: BorcluGirdi): BorcluSatiri {
  let devr = 0, aidat = 0, yakit = 0, dem = 0, dig = 0, taz = 0;
  for (const [k, v] of Object.entries(g.kalemler)) {
    taz += v.tazminatKurus;
    if (k === "DEVIR") devr += v.anaparaKurus;
    else if (k === "AIDAT") aidat += v.anaparaKurus;
    else if (k === "YAKIT") yakit += v.anaparaKurus;
    else if (k === "DEMIRBAS") dem += v.anaparaKurus;
    else dig += v.anaparaKurus;
  }
  return { daireKod: g.daireKod, cariAd: g.cariAd, rol: g.rol, devrKurus: devr, aidatKurus: aidat, yakitKurus: yakit, demirbasKurus: dem, digerKurus: dig, tazminatKurus: taz, toplamKurus: devr + aidat + yakit + dem + dig + taz, yaklasanKurus: g.yaklasanKurus ?? 0, avansKurus: g.avansKurus ?? 0 };
}

/** Motor çıktısı (hesap tarihi = bugün) + kalem kırılımı. K3: Borç = vadesi gelmiş (anapara + tazminat); Yaklaşan ayrı. Borç + Yaklaşan (süzgeçsiz) = defter 120 bakiyesi. */
export function borcluListesi(b: RaporBaglam, donem: RaporDonem, girdi: BorcluGirdi[], filtre: BorcluFiltre = {}): Rapor {
  const d = donemDogrula(donem);
  const tazDahil = filtre.tazminatDahil !== false;
  const avans = filtre.avansGoster === true;
  const r = bosRapor("Borçlu Listesi (Taşınmaz Borç)", b, d, BORCLU_SUTUN(avans), [
    "KVKK: borç listesi kişisel veri içerir; ortak alana asılmamalı, yalnız yetkili kişilerle paylaşılmalıdır.",
    "Tutarlar hesap motorundan (güncel hesap tarihi) alınır; kalem bazlıdır. Borç = vadesi gelmiş anapara + gecikme tazminatı; vadesi gelmemiş tutar \"Yaklaşan\" olarak ayrı gösterilir, borca dahil değildir.",
  ], "ANLIK");
  const tum = girdi.map(borcluSatiriKur);
  const toplamOf = (s: BorcluSatiri) => (tazDahil ? s.toplamKurus : s.toplamKurus - s.tazminatKurus);
  const secili = tum
    .filter((s) => toplamOf(s) > 0 && toplamOf(s) >= (filtre.minBorcKurus ?? 0) && (!filtre.blok || s.daireKod.startsWith(`${filtre.blok}-`)) && (!filtre.rol || s.rol === filtre.rol))
    .sort((x, y) => toplamOf(y) - toplamOf(x) || x.daireKod.localeCompare(y.daireKod, "tr", { numeric: true }));
  const topl = { devreden: 0, aidat: 0, yakit: 0, demirbas: 0, diger: 0, tazminat: 0, toplam: 0, yaklasan: 0, avans: 0 };
  for (const s of secili) {
    const t = toplamOf(s);
    topl.devreden += s.devrKurus; topl.aidat += s.aidatKurus; topl.yakit += s.yakitKurus; topl.demirbas += s.demirbasKurus; topl.diger += s.digerKurus;
    topl.tazminat += tazDahil ? s.tazminatKurus : 0; topl.toplam += t; topl.yaklasan += s.yaklasanKurus; topl.avans += s.avansKurus;
    r.satirlar.push({ daire: s.daireKod, cari: s.cariAd, rol: s.rol, devreden: s.devrKurus, aidat: s.aidatKurus, yakit: s.yakitKurus, demirbas: s.demirbasKurus, diger: s.digerKurus, tazminat: tazDahil ? s.tazminatKurus : 0, toplam: t, yaklasan: s.yaklasanKurus, ...(avans ? { avans: s.avansKurus } : {}) });
  }
  r.toplamlar = { daire: "TOPLAM", cari: `${secili.length} daire`, rol: "", devreden: topl.devreden, aidat: topl.aidat, yakit: topl.yakit, demirbas: topl.demirbas, diger: topl.diger, tazminat: topl.tazminat, toplam: topl.toplam, yaklasan: topl.yaklasan, ...(avans ? { avans: topl.avans } : {}) };
  // Kanıt: süzgeçsiz toplam = defter 120 bakiyesi (B−A)
  const defter120 = [...hesapNetleri(b.fisler, {})].filter(([k]) => k === "120").reduce((s, [, v]) => s + v, 0);
  const tumVadesiGelmis = tum.reduce((s, x) => s + x.toplamKurus, 0);
  const tumYaklasan = tum.reduce((s, x) => s + x.yaklasanKurus, 0);
  const tumToplam = tumVadesiGelmis + tumYaklasan;
  // YK-B (ONAY-24 2-A): fişi vade gününde kesilecek yaklaşan defter 120'de değildir; defter 120 = Borç + fişli yaklaşan.
  const yaklasanFissiz = girdi.reduce((t, x) => t + (x.yaklasanFissizKurus ?? 0), 0);
  const defterBeklenen = tumToplam - yaklasanFissiz;
  r.ozet = { ...topl, borcluDaireSayisi: secili.length, tumVadesiGelmis, tumYaklasan, tumBorcToplam: tumToplam, defter120, yaklasanFissiz };
  const kanit = kanitHesapla(b);
  r.kanit = { ...kanit, defterMotorEsit: kanit.defterMotorEsit && defterBeklenen === defter120 };
  if (defterBeklenen !== defter120) r.dipnotlar.unshift(`UYARI: motor toplamı — vadesi gelmiş ${tlYaz(tumVadesiGelmis)} + defterde kayıtlı yaklaşan ${tlYaz(tumYaklasan - yaklasanFissiz)} = ${tlYaz(defterBeklenen)} — ile defter 120 bakiyesi (${tlYaz(defter120)}) eşit değil.`);
  if (yaklasanFissiz > 0) r.dipnotlar.push(`Yaklaşan ${tlYaz(tumYaklasan)} içinde ${tlYaz(yaklasanFissiz)} tutarın muhasebe fişi vade gününde kesilir (şimdilik defterde ve gelirde yoktur).`);
  if (!tazDahil) r.dipnotlar.push("Gecikme tazminatı hariç gösterilmektedir.");
  return r;
}

// ================================================================ R11 Yaşlandırma
export type YasDilim = "GELMEMIS" | "0-30" | "31-60" | "61-90" | "90+";
export const YAS_DILIMLERI: { kod: YasDilim; ad: string }[] = [
  { kod: "GELMEMIS", ad: "Vadesi gelmemiş" },
  { kod: "0-30", ad: "0-30 gün" },
  { kod: "31-60", ad: "31-60 gün" },
  { kod: "61-90", ad: "61-90 gün" },
  { kod: "90+", ad: "90+ gün" },
];
export interface YasBorc { daireKod: string; anaparaKurus: number; vade: Tarih }

const gunNo = (t: Tarih) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / 86_400_000;
export function yasDilimi(vade: Tarih, bugun: Tarih): YasDilim {
  const g = gunNo(bugun) - gunNo(vade);
  if (g < 0) return "GELMEMIS";
  if (g <= 30) return "0-30";
  if (g <= 60) return "31-60";
  if (g <= 90) return "61-90";
  return "90+";
}

const YAS_SUTUN: RaporSutun[] = [
  { anahtar: "dilim", ad: "Vade dilimi", tur: "METIN" },
  { anahtar: "daire", ad: "Daire sayısı", tur: "SAYI" },
  { anahtar: "tutar", ad: "Açık anapara", tur: "TUTAR" },
  { anahtar: "yuzde", ad: "Pay %", tur: "YUZDE" },
];

/** Açık anapara borçları (tazminat hariç) vadeye göre; `bugun` hesap tarihidir. Dilim toplamı = toplam anapara. */
export function yaslandirma(b: RaporBaglam, donem: RaporDonem, borclar: YasBorc[], bugun: Tarih): Rapor {
  const d = donemDogrula(donem);
  const r = bosRapor("Yaşlandırma (Vadeye Göre Açık Borç)", b, d, YAS_SUTUN, [
    `Hesap tarihi: ${bugun}. Yalnızca açık anapara; gecikme tazminatı dahil değildir (tazminat Borçlu Listesi'nde ayrı sütundur). Dilim = hesap tarihi − vade (gün). "Vadesi gelmemiş" dilimi Yaklaşan'dır, Borç toplamına girmez.`,
  ], "ANLIK");
  const toplam = borclar.filter((x) => x.anaparaKurus > 0).reduce((s, x) => s + x.anaparaKurus, 0);
  const daireT = new Set<string>();
  let say = 0;
  for (const dl of YAS_DILIMLERI) {
    const uygun = borclar.filter((x) => x.anaparaKurus > 0 && yasDilimi(x.vade, bugun) === dl.kod);
    const tutar = uygun.reduce((s, x) => s + x.anaparaKurus, 0);
    const daireler = new Set(uygun.map((x) => x.daireKod));
    for (const x of daireler) daireT.add(x);
    say += daireler.size;
    r.satirlar.push({ dilim: dl.ad, daire: daireler.size, tutar, yuzde: oranYuzde(tutar, toplam) });
    r.ozet[`dilim:${dl.kod}`] = tutar;
    r.ozet[`daire:${dl.kod}`] = daireler.size;
  }
  r.toplamlar = { dilim: "TOPLAM", daire: daireT.size, tutar: toplam, yuzde: toplam === 0 ? 0 : 100 };
  r.ozet.toplam = toplam;
  r.ozet.vadesiGelmisAnapara = toplam - (r.ozet["dilim:GELMEMIS"] ?? 0);
  r.ozet.yaklasan = r.ozet["dilim:GELMEMIS"] ?? 0;
  r.ozet.daireSayisi = daireT.size;
  void say;
  return r;
}
