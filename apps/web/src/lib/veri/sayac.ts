// Sayaç / yakıt (V2-08; docs/spec/sayac-yakit.md, ONAY-16). Okuma değerleri DB'de x1000 tamsayı; hesap packages/hesap/sayac.ts (saf).
// Dağıtım → borçlandırma HAZIR_TUTAR girdisi (daire başı hazır tutar); uygula/geri al borclandirma.ts üzerinden (defter motoruyla uzlaşır).
// Kalorimetre/ısı pay ölçer oranı VARSAYILANSIZ ayar (SiteAyar.sayacOrtakYuzde; DOĞRULANMADI): oran verilmeden/ayarlanmadan dağıtım uygulanamaz.
import { HesapHatasi, milliOkuma, okumaDegeri, okumaMilli, sapmaKontrol, sayacDagit, type OrtakAnahtar, type SapmaSonuc, type SayacPay } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import {
  borclandirmaGeriAl, borclandirmaOnizle, borclandirmaUygula, BorclandirmaHatasi, type BorclandirmaGirdi, type GeriAlSonuc, type Onizleme, type SorumluSecim, type UygulaSonuc,
} from "./borclandirma";
import { BUGUN, siteGetir } from "./daireler";

const KULLANICI = "yonetici";
const INT32_MAX = 2_147_483_647;
const gecerliDonem = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const gecerliTarih = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s;
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemAdi = (d: string) => `${AYLAR[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}`;

export class SayacHatasi extends Error {}

export type SayacTuruKodu = "ISI" | "SU" | "DOGALGAZ";
const DESTEKLENEN_DAGITIM: SayacTuruKodu[] = ["ISI"]; // borçlandırma türü YAKIT; SU/DOGALGAZ borç türü yok (Müdür'e not)

// ---------------------------------------------------------------- okumalar
export interface OkumaSatiri {
  sayacId: string;
  daireKod: string;
  seriNo: string | null;
  birim: string;
  /** Önceki okuma (3 ondalıklı metin). */
  onceki: string;
  /** Bu dönem okuması; yoksa null. */
  yeni: string | null;
  tuketim: string | null;
  tahmini: boolean;
  /** Önceki dönem tüketimi (en yeni sondaki 3'ün listesi). */
  gecmis: string[];
  uyari: SapmaSonuc | null;
  notu: string | null;
}
export interface OkumaOzeti { toplam: number; okunan: number; eksik: number; uyari: number; hata: number }
export interface OkumaListesi {
  donem: string;
  tur: SayacTuruKodu;
  /** Dönem borçlandırıldı: okuma düzenlenemez (önce dağıtımı geri al). */
  kilitli: boolean;
  satirlar: OkumaSatiri[];
  ozet: OkumaOzeti;
}

const fmt3 = (milli: number) => milliOkuma(milli).toFixed(3);
const kodOf = (d: { no: string; blok: { ad: string } }) => daireKodu(d.blok.ad, d.no);
const siraAnahtari = (k: string): [string, number] => [k.split("-")[0]!, Number(k.split("-")[1])];

async function sayaclarVeOkumalar(siteId: string, tur: SayacTuruKodu) {
  const sayaclar = await db.sayac.findMany({ where: { siteId, tur, aktif: true, ortak: false, daireId: { not: null } } });
  const daireler = await db.daire.findMany({ where: { siteId, id: { in: sayaclar.map((s) => s.daireId!) } }, include: { blok: true } });
  const kod = new Map(daireler.map((d) => [d.id, kodOf(d)]));
  const okumalar = await db.sayacOkuma.findMany({ where: { siteId, sayacId: { in: sayaclar.map((s) => s.id) } }, orderBy: { donem: "asc" } });
  const liste = sayaclar
    .map((s) => ({ s, daireKod: kod.get(s.daireId!)! }))
    .sort((a, b) => { const x = siraAnahtari(a.daireKod), y = siraAnahtari(b.daireKod); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]; });
  return { liste, okumalar };
}

export async function donemKilitliMi(siteId: string, donem: string, tur: SayacTuruKodu): Promise<boolean> {
  return (await db.sayacDagitim.count({ where: { siteId, donem, tur, durum: "UYGULANDI" } })) > 0;
}

/** Dönem okuma tablosu: önceki otomatik (önceki dönem yeni değeri, yoksa başlangıç okuması), tüketim ve sapma uyarıları. */
export async function okumalar(donem: string, tur: SayacTuruKodu = "ISI", secenek: { esik?: string } = {}): Promise<OkumaListesi> {
  if (!gecerliDonem(donem)) throw new SayacHatasi("Dönem YYYY-AA biçiminde olmalı.");
  const site = await siteGetir();
  const { liste, okumalar: tum } = await sayaclarVeOkumalar(site.id, tur);
  const bySayac = new Map<string, typeof tum>();
  for (const o of tum) (bySayac.get(o.sayacId) ?? bySayac.set(o.sayacId, []).get(o.sayacId)!).push(o);
  const satirlar: OkumaSatiri[] = liste.map(({ s, daireKod }) => {
    const hepsi = bySayac.get(s.id) ?? [];
    const onceki = [...hepsi].reverse().find((o) => o.donem < donem);
    const bu = hepsi.find((o) => o.donem === donem);
    const oncekiMilli = bu ? bu.onceki : onceki ? onceki.yeni : s.basOkuma;
    const gecmis = hepsi.filter((o) => o.donem < donem && !o.tahmini).slice(-3).map((o) => fmt3(o.tuketim));
    const uyari = bu ? sapmaKontrol(milliOkuma(bu.onceki), milliOkuma(bu.yeni), { gecmis, ...(secenek.esik ? { esik: secenek.esik } : {}) }) : null;
    return {
      sayacId: s.id, daireKod, seriNo: s.seriNo, birim: s.birim, onceki: fmt3(oncekiMilli), yeni: bu ? fmt3(bu.yeni) : null, tuketim: bu ? fmt3(bu.tuketim) : null,
      tahmini: bu?.tahmini ?? false, gecmis, uyari: uyari && uyari.seviye !== "OK" ? uyari : null, notu: bu?.notu ?? null,
    };
  });
  const okunan = satirlar.filter((x) => x.yeni !== null).length;
  return {
    donem, tur, kilitli: await donemKilitliMi(site.id, donem, tur), satirlar,
    ozet: {
      toplam: satirlar.length, okunan, eksik: satirlar.length - okunan,
      uyari: satirlar.filter((x) => x.uyari?.seviye === "UYARI").length, hata: satirlar.filter((x) => x.uyari?.seviye === "HATA").length,
    },
  };
}

export interface OkumaGirdisi {
  /** Daire kodu ("B-12") ya da sayaç id'si. */
  daireKod?: string;
  sayacId?: string;
  /** Yeni okuma ("1234,5" ya da "1234.5"); boş = bu dönem kaydedilmez. */
  yeni: string;
  /** Önceki okumayı elle ezmek (gerekçe zorunlu). */
  onceki?: string;
  notu?: string;
}
export interface OkumaKayitSonuc { kaydedilen: number; guncellenen: number; atlanan: number; uyarilar: { daireKod: string; uyari: SapmaSonuc }[] }

/** Toplu okuma kaydı. Hepsi ya da hiçbiri (herhangi bir satırda hata → hiçbiri yazılmaz). Borçlandırılmış dönemde engellenir. */
export async function okumaKaydet(donem: string, girdiler: OkumaGirdisi[], tur: SayacTuruKodu = "ISI", secenek: { tahmini?: boolean } = {}): Promise<OkumaKayitSonuc> {
  if (!gecerliDonem(donem)) throw new SayacHatasi("Dönem YYYY-AA biçiminde olmalı.");
  if (!Array.isArray(girdiler) || girdiler.length === 0) throw new SayacHatasi("Okuma girilmedi.");
  const site = await siteGetir();
  if (await donemKilitliMi(site.id, donem, tur)) throw new SayacHatasi(`${donemAdi(donem)} dönemi borçlandırıldı; okumayı değiştirmek için önce dağıtımı geri alın.`);
  const tablo = await okumalar(donem, tur);
  const kodHarita = new Map(tablo.satirlar.map((s) => [s.daireKod.toUpperCase(), s]));
  const idHarita = new Map(tablo.satirlar.map((s) => [s.sayacId, s]));
  const hatalar: string[] = [];
  const isler: { satir: OkumaSatiri; yeniMilli: number; oncekiMilli: number; notu?: string; uyari: SapmaSonuc }[] = [];
  const goruldu = new Set<string>();
  for (const g of girdiler) {
    const satir = g.sayacId ? idHarita.get(g.sayacId) : kodHarita.get((g.daireKod ?? "").trim().toUpperCase());
    const etiket = g.daireKod ?? g.sayacId ?? "?";
    if (!satir) { hatalar.push(`${etiket}: sayaç bulunamadı.`); continue; }
    if (goruldu.has(satir.sayacId)) { hatalar.push(`${satir.daireKod}: aynı dairede birden fazla okuma var.`); continue; }
    goruldu.add(satir.sayacId);
    if (String(g.yeni ?? "").trim() === "") continue; // boş: kaydedilmez
    try {
      const yeni = okumaDegeri(g.yeni, `${satir.daireKod} yeni okuma`);
      const onceki = g.onceki !== undefined && g.onceki !== "" ? okumaDegeri(g.onceki, `${satir.daireKod} önceki okuma`) : okumaDegeri(satir.onceki);
      if (yeni.times(1000).gt(INT32_MAX)) throw new HesapHatasi(`${satir.daireKod}: okuma üst sınırı aşıyor.`);
      const uyari = sapmaKontrol(onceki, yeni, { gecmis: satir.gecmis });
      if (uyari.seviye === "HATA") { hatalar.push(`${satir.daireKod}: ${uyari.mesaj}`); continue; }
      isler.push({ satir, yeniMilli: okumaMilli(yeni), oncekiMilli: okumaMilli(onceki), notu: g.notu?.trim().slice(0, 200) || undefined, uyari });
    } catch (e) {
      hatalar.push(e instanceof HesapHatasi ? e.message : `${satir.daireKod}: geçersiz değer.`);
    }
  }
  if (hatalar.length) throw new SayacHatasi(`Okumalar kaydedilmedi (${hatalar.length} hata): ${hatalar.slice(0, 8).join(" ")}${hatalar.length > 8 ? " …" : ""}`);
  if (isler.length === 0) return { kaydedilen: 0, guncellenen: 0, atlanan: girdiler.length, uyarilar: [] };

  let yeniSayisi = 0, guncel = 0;
  await db.$transaction(async (tx) => {
    for (const i of isler) {
      const var_ = await tx.sayacOkuma.findUnique({ where: { sayacId_donem: { sayacId: i.satir.sayacId, donem } } });
      const veri = { onceki: i.oncekiMilli, yeni: i.yeniMilli, tuketim: i.yeniMilli - i.oncekiMilli, tahmini: !!secenek.tahmini, notu: i.notu ?? null, kaynak: "ELLE", okuyan: KULLANICI, tarih: new Date() };
      const kayit = var_
        ? await tx.sayacOkuma.update({ where: { id: var_.id }, data: veri })
        : await tx.sayacOkuma.create({ data: { siteId: site.id, sayacId: i.satir.sayacId, donem, ...veri } });
      if (var_) guncel++; else yeniSayisi++;
      await tx.denetimIzi.create({
        data: {
          siteId: site.id, tablo: "SayacOkuma", kayitId: kayit.id, islem: var_ ? "DUZELT" : "OLUSTUR", kullanici: KULLANICI,
          onceki: var_ ? JSON.stringify({ onceki: var_.onceki, yeni: var_.yeni }) : null, sonraki: JSON.stringify({ daireKod: i.satir.daireKod, donem, onceki: i.oncekiMilli, yeni: i.yeniMilli, tahmini: !!secenek.tahmini, uyari: i.uyari.kod }),
          neden: i.notu ?? "Sayaç okuması",
        },
      });
    }
  }, { timeout: 60_000, maxWait: 10_000 });
  return {
    kaydedilen: yeniSayisi, guncellenen: guncel, atlanan: girdiler.length - isler.length,
    uyarilar: isler.filter((i) => i.uyari.seviye !== "OK").map((i) => ({ daireKod: i.satir.daireKod, uyari: i.uyari })),
  };
}

// ---------------------------------------------------------------- dağıtım
export interface DagitimGirdisi {
  donem: string;
  tur?: SayacTuruKodu;
  /** Fatura toplamı (kuruş). */
  toplamKurus: number;
  /** Ortak alan % (varsayılansız: verilmezse SiteAyar.sayacOrtakYuzde; o da yoksa engel). */
  ortakYuzde?: string;
  ortakAnahtar?: OrtakAnahtar;
  /** İlgili Gider (varsa; aynı gider iki kez dağıtılamaz). */
  giderId?: string;
  /** "YYYY-AA-GG"; varsayılan: sonraki ayın 10'u. */
  vade?: string;
  aciklama?: string;
  /** Okunmayan sayaçlar tahmini (önceki dönem tüketimi) ile hesaplansın mı? Varsayılan hayır (eksik okuma engel). */
  eksikTahmini?: boolean;
  kararNo?: string;
}
export interface DagitimSatiri extends Omit<SayacPay, "tuketim"> {
  daireKod: string;
  tuketim: string;
  tahmini: boolean;
  uyari: SapmaSonuc | null;
}
export interface DagitimOnizleme {
  girdi: DagitimGirdisi & { ortakYuzde: string; ortakAnahtar: OrtakAnahtar; vade: string; aciklama: string };
  satirlar: DagitimSatiri[];
  toplamKurus: number;
  ortakToplamKurus: number;
  tuketimToplamKurus: number;
  /** Σ daire payı = fatura (kuruş farkı yok) doğrulaması. */
  toplamEsit: boolean;
  eksikOkuma: string[];
  uyarilar: string[];
  engeller: string[];
  uygulanabilir: boolean;
  /** Borçlandırma önizlemesi (HAZIR_TUTAR); dagitimUygula bunu uygular. engel varsa null. */
  borclandirma: Onizleme | null;
  /** borclandirmaOnizle'ye giden girdi (HAZIR_TUTAR). */
  borclandirmaGirdi: BorclandirmaGirdi | null;
}

function sonrakiAyOnu(donem: string): string {
  const y = Number(donem.slice(0, 4)), a = Number(donem.slice(5));
  return a === 12 ? `${y + 1}-01-10` : `${y}-${String(a + 1).padStart(2, "0")}-10`;
}

/** Faturayı okumalara göre dağıtır; borçlandırma HAZIR_TUTAR girdisi ve önizlemesini üretir. DB'ye yazmaz. */
export async function dagitimOnizle(g: DagitimGirdisi, bugun: string = BUGUN): Promise<DagitimOnizleme> {
  const tur = g.tur ?? "ISI";
  if (!gecerliDonem(g.donem)) throw new SayacHatasi("Dönem YYYY-AA biçiminde olmalı.");
  if (!Number.isInteger(g.toplamKurus) || g.toplamKurus <= 0) throw new SayacHatasi("Fatura tutarı kuruş cinsinden 0'dan büyük tam sayı olmalı.");
  if (g.toplamKurus > INT32_MAX) throw new SayacHatasi("Tutar üst sınırı aşıyor (en çok 21.474.836,47 TL).");
  if (g.vade !== undefined && !gecerliTarih(g.vade)) throw new SayacHatasi("Vade tarihi geçerli bir tarih olmalı (YYYY-AA-GG).");
  const site = await siteGetir();
  const siteId = site.id;
  const engeller: string[] = [];
  const uyarilar: string[] = [];
  if (!DESTEKLENEN_DAGITIM.includes(tur)) engeller.push(`${tur} sayaçlarının borçlandırması henüz desteklenmiyor (şimdilik yalnız ısı/yakıt).`);

  const ortakYuzde = (g.ortakYuzde ?? site.ayar!.sayacOrtakYuzde ?? "").toString().trim().replace(",", ".");
  if (ortakYuzde === "") engeller.push("Ortak alan oranı belirlenmemiş: kalorimetre/ısı pay ölçer oranı varsayılansızdır (ayarlardan girin ya da oranı belirtin; mevzuat kaynağını kontrol edin; yönetim planı/genel kurul kararı geçerlidir).");
  else if (!/^\d+(\.\d+)?$/.test(ortakYuzde) || Number(ortakYuzde) > 100) engeller.push("Ortak alan oranı 0-100 arasında bir sayı olmalı.");
  const ortakAnahtar = g.ortakAnahtar ?? "ARSA_PAYI";

  if (await donemKilitliMi(siteId, g.donem, tur)) engeller.push(`${donemAdi(g.donem)} ${tur} dönemi zaten borçlandırılmış; yeniden dağıtmak için önce geri alın.`);
  if (g.giderId) {
    const baska = await db.sayacDagitim.count({ where: { siteId, giderId: g.giderId, durum: "UYGULANDI" } });
    if (baska > 0) engeller.push("Bu gider zaten bir dağıtımda kullanıldı (aynı gider iki kez dağıtılamaz).");
    const gider = await db.gider.findFirst({ where: { id: g.giderId, siteId } });
    if (!gider) engeller.push("Gider bulunamadı.");
    else if (gider.tutarKurus !== g.toplamKurus) engeller.push(`Fatura tutarı giderle uyuşmuyor (gider ${gider.tutarKurus} kuruş); dağıtım eski olabilir.`);
  }

  const tablo = await okumalar(g.donem, tur);
  const daireBilgi = new Map((await db.daire.findMany({ where: { siteId }, include: { blok: true } })).map((d) => [kodOf(d), d]));
  const eksikOkuma = tablo.satirlar.filter((s) => s.yeni === null).map((s) => s.daireKod);
  const tuketimler = tablo.satirlar.map((s) => {
    let t = s.tuketim;
    let tahmini = s.tahmini;
    if (t === null && g.eksikTahmini && s.gecmis.length) {
      t = s.gecmis[s.gecmis.length - 1]!; // son dönem tüketimi (etiketli tahmin)
      tahmini = true;
    }
    return { s, tuketim: t ?? "0", tahmini };
  });
  if (eksikOkuma.length && !g.eksikTahmini) engeller.push(`${eksikOkuma.length} dairenin okuması eksik (${eksikOkuma.slice(0, 6).join(", ")}${eksikOkuma.length > 6 ? " …" : ""}). Okumaları girin ya da tahmini tüketimle devam edin.`);
  if (eksikOkuma.length && g.eksikTahmini) uyarilar.push(`${eksikOkuma.length} daire için tüketim TAHMİNİ (son okunan dönem) kullanıldı; satırlar "tahmini" etiketlidir.`);
  const hatali = tablo.satirlar.filter((s) => s.uyari?.seviye === "HATA");
  if (hatali.length) engeller.push(`${hatali.length} dairede ters okuma var: ${hatali.map((h) => h.daireKod).join(", ")}.`);
  const uyarili = tablo.satirlar.filter((s) => s.uyari?.seviye === "UYARI");
  if (uyarili.length) uyarilar.push(`${uyarili.length} dairede tüketim sapması var (${uyarili.map((u) => u.daireKod).join(", ")}); dağıtımdan önce okumaları kontrol edin.`);
  if (tuketimler.length === 0) engeller.push("Dağıtılacak sayaç yok.");

  let satirlar: DagitimSatiri[] = [];
  let sonuc: ReturnType<typeof sayacDagit> | null = null;
  if (!engeller.length || engeller.every((e) => !/oran|tutar|sayaç yok|desteklenmiyor/.test(e))) {
    try {
      sonuc = sayacDagit({
        toplamTutar: g.toplamKurus, ortakAlanYuzde: ortakYuzde === "" ? 0 : ortakYuzde, ortakAnahtar,
        tuketimler: tuketimler.map((x) => ({ id: x.s.daireKod, tuketim: x.tuketim, arsaPayi: daireBilgi.get(x.s.daireKod)?.arsaPayi, m2: daireBilgi.get(x.s.daireKod)?.m2 })),
      });
      if (sonuc.uyarilar.length) uyarilar.push(...sonuc.uyarilar);
      const tHarita = new Map(tuketimler.map((x) => [x.s.daireKod, x]));
      satirlar = sonuc.satirlar.map((p) => ({ ...p, daireKod: p.id, tuketim: p.tuketim, tahmini: tHarita.get(p.id)!.tahmini, uyari: tHarita.get(p.id)!.s.uyari }));
    } catch (e) {
      if (e instanceof HesapHatasi) engeller.push(e.message);
      else throw e;
    }
  }

  const girdi = {
    ...g, tur, ortakYuzde, ortakAnahtar, vade: g.vade ?? sonrakiAyOnu(g.donem), aciklama: (g.aciklama ?? "").trim().slice(0, 200) || `${donemAdi(g.donem)} yakıt faturası (sayaç tüketimine göre)`,
  };
  let borclandirmaGirdi: BorclandirmaGirdi | null = null;
  let borclandirma: Onizleme | null = null;
  if (sonuc && !engeller.length) {
    const sorumluAyar = (() => { try { return (JSON.parse(site.ayar!.sorumluKurallari) as Record<string, string>)["YAKIT"]; } catch { return undefined; } })();
    const sorumlu: SorumluSecim = sorumluAyar === "KIRACI" || sorumluAyar === "KIRACI_YOKSA_MALIK" ? sorumluAyar : "MALIK";
    borclandirmaGirdi = {
      tur: "YAKIT", donem: g.donem, vade: girdi.vade, yontem: "HAZIR_TUTAR", tutarKurus: 0, hedef: "DAIRELER", aciklama: girdi.aciklama, sorumlu,
      dairelerTutar: satirlar.map((s) => ({ daireKod: s.daireKod, tutarKurus: s.toplamKurus })), ...(g.kararNo ? { kararNo: g.kararNo } : {}),
    };
    try {
      borclandirma = await borclandirmaOnizle(borclandirmaGirdi, bugun);
      if (!borclandirma.uygulanabilir) engeller.push(...borclandirma.engeller);
      uyarilar.push(...borclandirma.uyarilar);
    } catch (e) {
      if (e instanceof BorclandirmaHatasi) engeller.push(e.message);
      else throw e;
    }
  }
  const toplam = satirlar.reduce((t, s) => t + s.toplamKurus, 0);
  return {
    girdi, satirlar, toplamKurus: toplam, ortakToplamKurus: sonuc?.ortakToplamKurus ?? 0, tuketimToplamKurus: sonuc?.tuketimToplamKurus ?? 0, toplamEsit: !!sonuc && toplam === g.toplamKurus,
    eksikOkuma, uyarilar: [...new Set(uyarilar)], engeller: [...new Set(engeller)], uygulanabilir: !engeller.length && !!sonuc && !!borclandirma?.uygulanabilir, borclandirma, borclandirmaGirdi,
  };
}

export interface DagitimKaydi {
  id: string; donem: string; tur: string; ad: string; toplamKurus: number; ortakYuzde: string; ortakAnahtar: string; giderId: string | null; durum: "TASLAK" | "UYGULANDI" | "GERI_ALINDI";
  islemId: string | null; olusturma: string; satirlar: { daireKod: string; tuketimMilli: number; ortakKurus: number; tuketimKurus: number; toplamKurus: number }[];
}
const kayitDonustur = (d: { id: string; donem: string; tur: string; ad: string; toplamKurus: number; ortakYuzde: string; ortakAnahtar: string; giderId: string | null; durum: string; islemId: string | null; olusturma: Date; satirlarJson: string }): DagitimKaydi => ({
  id: d.id, donem: d.donem, tur: d.tur, ad: d.ad, toplamKurus: d.toplamKurus, ortakYuzde: d.ortakYuzde, ortakAnahtar: d.ortakAnahtar, giderId: d.giderId, durum: d.durum as DagitimKaydi["durum"],
  islemId: d.islemId, olusturma: d.olusturma.toISOString(), satirlar: JSON.parse(d.satirlarJson) as DagitimKaydi["satirlar"],
});

/** Kayıtlı dağıtım taslakları/uygulananlar (yeniden eski). */
export async function dagitimlar(donem?: string): Promise<DagitimKaydi[]> {
  const site = await siteGetir();
  const l = await db.sayacDagitim.findMany({ where: { siteId: site.id, ...(donem ? { donem } : {}) }, orderBy: { olusturma: "desc" } });
  return l.map(kayitDonustur);
}

export interface DagitimUygulaSonuc { dagitimId: string; borclandirma: UygulaSonuc }

/** Dağıtımı borçlandırır (HAZIR_TUTAR → borclandirmaUygula): tahakkuk + yevmiye fişi. Kayıt UYGULANDI olur. taslakId verilirse o taslak güncellenir. */
export async function dagitimUygula(g: DagitimGirdisi, taslakId?: string, bugun: string = BUGUN): Promise<DagitimUygulaSonuc> {
  const o = await dagitimOnizle(g, bugun);
  if (!o.uygulanabilir || !o.borclandirma) throw new SayacHatasi(`Dağıtım uygulanamaz: ${o.engeller.join(" ")}`);
  const site = await siteGetir();
  const veri = {
    donem: g.donem, tur: o.girdi.tur ?? "ISI", ad: o.girdi.aciklama, toplamKurus: g.toplamKurus, ortakYuzde: o.girdi.ortakYuzde, ortakAnahtar: o.girdi.ortakAnahtar, giderId: g.giderId ?? null,
    satirlarJson: JSON.stringify(o.satirlar.map((s) => ({ daireKod: s.daireKod, tuketimMilli: okumaMilli(s.tuketim), ortakKurus: s.ortakKurus, tuketimKurus: s.tuketimKurus, toplamKurus: s.toplamKurus }))),
  };
  let kayitId: string;
  if (taslakId) {
    const t = await db.sayacDagitim.findFirst({ where: { id: taslakId, siteId: site.id } });
    if (!t || t.durum !== "TASLAK") throw new SayacHatasi("Taslak bulunamadı ya da zaten uygulanmış.");
    kayitId = (await db.sayacDagitim.update({ where: { id: t.id }, data: veri })).id;
  } else kayitId = (await db.sayacDagitim.create({ data: { siteId: site.id, durum: "TASLAK", ...veri } })).id;
  const sonuc = await borclandirmaUygula(o.borclandirma, bugun); // asıl para işlemi (tek transaction, fiş dengeli)
  await db.sayacDagitim.update({ where: { id: kayitId }, data: { durum: "UYGULANDI", islemId: sonuc.islemId } });
  await db.denetimIzi.create({
    data: { siteId: site.id, tablo: "SayacDagitim", kayitId, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ durum: "UYGULANDI", islemId: sonuc.islemId, toplamKurus: sonuc.toplamKurus, daire: sonuc.tahakkukSayisi }), neden: veri.ad },
  });
  return { dagitimId: kayitId, borclandirma: sonuc };
}

/** Dağıtımı geri alır (tahakkuklar iptal + ters fiş); okumalar korunur, dönem yeniden dağıtılabilir. */
export async function dagitimGeriAl(dagitimId: string, gerekce: string, bugun: string = BUGUN): Promise<{ dagitimId: string; geriAl: GeriAlSonuc }> {
  const site = await siteGetir();
  const d = await db.sayacDagitim.findFirst({ where: { id: dagitimId, siteId: site.id } });
  if (!d) throw new SayacHatasi("Dağıtım bulunamadı.");
  if (d.durum !== "UYGULANDI" || !d.islemId) throw new SayacHatasi("Yalnız uygulanmış dağıtım geri alınabilir.");
  const sonuc = await borclandirmaGeriAl(d.islemId, gerekce, bugun);
  await db.sayacDagitim.update({ where: { id: d.id }, data: { durum: "GERI_ALINDI" } });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "SayacDagitim", kayitId: d.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "UYGULANDI" }), sonraki: JSON.stringify({ durum: "GERI_ALINDI" }), neden: gerekce } });
  return { dagitimId: d.id, geriAl: sonuc };
}

/** Okuması kayıtlı dönemler (YYYY-AA), eskiden yeniye. Dönem sekmeleri bunları da gösterir. */
export async function okumaDonemleri(): Promise<string[]> {
  const siteId = (await siteGetir()).id;
  const r = await db.sayacOkuma.findMany({ where: { siteId }, distinct: ["donem"], select: { donem: true } });
  return r.map((x) => x.donem).sort();
}
