// Rapor seti (V2-05): DB'den fişleri ve motoru toplar, saf rapor fonksiyonlarını (packages/muhasebe/src/rapor) çağırır. Salt okunur.
import { tahsilatOrani } from "@sitezeka/hesap";
import { daireKodu } from "@/lib/daire-kod";
import {
  bilanco, borcluListesi, butceGerceklesen, cariEkstreRaporu, denetimRaporuVerisi, faaliyetRaporuVerisi, gelirGiderTablosu, giderRaporu, isletmeDefteriRaporu,
  kasaDefteriRaporu, mizanRaporu, tahsilatRaporu, yaslandirma, MuhasebeHatasi,
  type BorcluFiltre, type BorcluGirdi, type ButceKalemiGirdi, type DenetimGirdi, type FaaliyetGirdi, type Fis, type MotorBakiye, type Rapor, type RaporBaglam,
} from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { fisDonustur } from "./cari";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { birimEtiketi, birimMetni } from "@/lib/birim";
import { surumluOnbellek } from "./surum-onbellek";

export const RAPOR_TURLERI = [
  { tur: "tahsilat", ad: "Tahsilat Raporu", grup: "Finans" },
  { tur: "gider", ad: "Gider Raporu", grup: "Finans" },
  { tur: "kasa-defteri", ad: "Kasa Defteri", grup: "Finans" },
  { tur: "gelir-gider", ad: "Gelir-Gider Tablosu", grup: "Finans" },
  { tur: "mizan", ad: "Mizan", grup: "Finans" },
  { tur: "isletme-defteri", ad: "İşletme Defteri", grup: "Resmî / Genel kurul" },
  { tur: "bilanco", ad: "Bilanço", grup: "Resmî / Genel kurul" },
  { tur: "butce", ad: "Bütçe / İşletme Projesi", grup: "Resmî / Genel kurul" },
  { tur: "borclu", ad: "Borçlu Listesi", grup: "Üye / Borç" },
  { tur: "cari-ekstre", ad: "Cari Ekstre (toplu)", grup: "Üye / Borç" },
  { tur: "yaslandirma", ad: "Yaşlandırma", grup: "Üye / Borç" },
  { tur: "denetim", ad: "Denetim Raporu", grup: "Resmî / Genel kurul" },
  { tur: "faaliyet", ad: "Faaliyet Raporu", grup: "Resmî / Genel kurul" },
] as const;
export type RaporTuru = (typeof RAPOR_TURLERI)[number]["tur"];
export const raporTuruMu = (t: string): t is RaporTuru => RAPOR_TURLERI.some((x) => x.tur === t);

export interface RaporSecenek {
  baslangic: string;
  bitis: string;
  kasaId?: string;
  cariIdleri?: string[];
  butce?: ButceKalemiGirdi[];
  borcluFiltre?: BorcluFiltre;
  denetim?: DenetimGirdi;
  faaliyet?: FaaliyetGirdi;
}

export const HAZIRLAYAN = process.env.DEMO_MODE !== "false" ? "Demo Yönetici (sahte)" : "";
export const YONETICI_UNVAN = "Site Yöneticisi";

const dairKodu = (blok: string, no: string) => `${daireKodu(blok, no)}`;

export interface RaporVeriKaynagi { baglam: RaporBaglam; borclu: BorcluGirdi[]; yasBorclar: { daireKod: string; anaparaKurus: number; vade: string }[]; oran: number }

/**
 * Tüm raporların ortak girdisi: tek okuma turu. Veri değişmedikçe sunucu önbelleğinden gelir
 * (dönem/ay değiştirmek yalnız tarih süzgecini değiştirir; fişleri ve bakiyeleri her tıklamada baştan okumak gerekmez).
 */
export async function raporBaglamiKur(): Promise<RaporVeriKaynagi> {
  const site = await siteGetir();
  return surumluOnbellek(`rapor-baglam:${site.id}`, () => baglamHesapla(site));
}

async function baglamHesapla(site: Awaited<ReturnType<typeof siteGetir>>): Promise<RaporVeriKaynagi> {
  const siteId = site.id;
  await (await import("./vade-fis")).vadeFisleKosullu(siteId, BUGUN); // YK-B: fişler okunmadan önce vadesi gelenler fişlenir
  const [fisSatirlari, kasalar, cariRows, daireRows, odemeler, giderler, daireler, giderGruplari] = await Promise.all([
    db.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: true }, orderBy: [{ tarih: "asc" }, { no: "asc" }] }),
    db.kasaHesap.findMany({ where: { siteId }, orderBy: { sira: "asc" } }),
    db.cariHesap.findMany({ where: { siteId } }),
    db.daire.findMany({ where: { siteId }, include: { blok: true } }),
    db.giderOdeme.groupBy({ by: ["giderId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } }),
    db.gider.findMany({ where: { siteId, fisId: { not: null } }, select: { id: true, fisId: true, giderGrubuId: true } }),
    daireleriGetir(),
    db.giderGrubu.findMany({ where: { siteId }, select: { id: true, ad: true, ustGrupId: true, sira: true } }),
  ]);
  const fisler: Fis[] = fisSatirlari.map(fisDonustur);
  const kodOf = new Map(daireRows.map((d) => [d.id, dairKodu(d.blok.ad, d.no)]));
  const cariler = cariRows.map((c) => ({ cariId: c.id, ad: c.ad, tur: c.tur, daireKod: c.daireId ? kodOf.get(c.daireId) : undefined }));
  // Uzlaştırma (kontrol.ts K-C ile aynı): motor daire düzeyindedir, üye carileri daire koduna çevrilir.
  const uyeDaire = new Map(cariler.filter((c) => (c.tur === "UYE_MALIK" || c.tur === "UYE_KIRACI") && c.daireKod).map((c) => [c.cariId, c.daireKod!]));
  const uzlastirmaFisleri: Fis[] = fisler.map((f) => ({ ...f, satirlar: f.satirlar.map((x) => (x.cariId && uyeDaire.has(x.cariId) ? { ...x, cariId: uyeDaire.get(x.cariId)! } : x)) }));
  const motorBakiyeleri: MotorBakiye[] = [...new Set(uyeDaire.values())].map((k) => {
    const d = daireler.find((x) => x.id === k);
    return { cariId: k, borcBakiyesiKurus: d?.defterBorcKurus ?? 0, // YK-B: defter 120 = vadesi gelmiş + fişi kesilmiş yaklaşan
       alacakBakiyesiKurus: d?.bakiye.alacakBakiyesiKurus ?? 0 };
  });
  const odenenGider = new Map(odemeler.map((o) => [o.giderId, o._sum.tutarKurus ?? 0]));
  const giderOdenen: Record<string, number> = {};
  for (const g of giderler) if (g.fisId && odenenGider.has(g.id)) giderOdenen[g.fisId] = odenenGider.get(g.id)!;

  // RP-2: gider fişi -> ana/alt grup (Gider.giderGrubuId alt grubu seçer; üst grup yoksa grubun kendisi ana grup)
  const grupById = new Map(giderGruplari.map((g) => [g.id, g]));
  const giderFisGrubu: NonNullable<RaporBaglam["giderFisGrubu"]> = {};
  for (const g of giderler) {
    const alt = g.giderGrubuId ? grupById.get(g.giderGrubuId) : undefined;
    if (!g.fisId || !alt) continue;
    const ust = alt.ustGrupId ? grupById.get(alt.ustGrupId) : undefined;
    giderFisGrubu[g.fisId] = ust ? { grup: ust.ad, altGrup: alt.ad, grupSira: ust.sira, altSira: alt.sira } : { grup: alt.ad, grupSira: alt.sira };
  }

  const malik = new Map(cariler.filter((c) => c.tur === "UYE_MALIK" && c.daireKod).map((c) => [c.daireKod!, c.ad]));
  // K3 (RP-3b): "Borç" = vadesi gelmiş (anapara + tazminat), "Yaklaşan" ayrı. YK-B: fişi kesilmemiş Yaklaşan defter 120'ye girmez.
  const borclu: BorcluGirdi[] = daireler.map((d) => {
    const kalemler: BorcluGirdi["kalemler"] = {};
    for (const x of d.bakiye.borclar) {
      if (x.vade > BUGUN) continue;
      const k = (kalemler[x.kalem] ??= { anaparaKurus: 0, tazminatKurus: 0 });
      k.anaparaKurus += x.anaparaKurus; k.tazminatKurus += x.tazminatKurus;
    }
    return { daireKod: d.id, blok: d.blok, cariAd: malik.get(d.id) ?? d.sakin, rol: "MALIK", kalemler, yaklasanKurus: d.bakiye.yaklasanKurus, yaklasanFissizKurus: d.bakiye.borcBakiyesiKurus - d.defterBorcKurus, avansKurus: d.bakiye.alacakBakiyesiKurus };
  });
  const oran = tahsilatOrani(
    daireler.flatMap((d) => d.borclar.map((b) => ({ id: b.id, anaparaKurus: b.anaparaKurus, vade: b.vade }))),
    daireler.flatMap((d) => d.bakiye.mahsuplar),
    BUGUN,
  ).oran;
  return {
    baglam: {
      siteAdi: site.ad, uretimTarihi: BUGUN, veriZamani: new Date().toISOString(), hazirlayanYonetici: HAZIRLAYAN, yoneticiUnvan: YONETICI_UNVAN,
      fisler, kasalar: kasalar.map((k) => ({ id: k.id, ad: k.ad, hesapKod: k.hesapKod as "100" | "102" })), cariler, motorBakiyeleri, uzlastirmaFisleri, giderOdenen, giderFisGrubu,
    },
    borclu,
    yasBorclar: daireler.flatMap((d) => d.bakiye.borclar.map((b) => ({ daireKod: d.id, anaparaKurus: b.anaparaKurus, vade: b.vade }))),
    oran,
  };
}

async function toplantiSayilari(baslangic: string, bitis: string): Promise<{ gk: number; karar: number }> {
  const siteId = (await siteGetir()).id;
  const t = await db.toplanti.findMany({ where: { siteId, birinciTarih: { gte: new Date(`${baslangic}T00:00:00Z`), lte: new Date(`${bitis}T23:59:59Z`) } }, select: { id: true } });
  const karar = t.length ? await db.karar.count({ where: { siteId, toplantiId: { in: t.map((x) => x.id) } } }) : 0;
  return { gk: t.length, karar };
}

/** Dönem hataları (ters aralık vb.) MuhasebeHatasi olarak fırlar. */
/** BT-1 Aşama 2: rapor başlıkları, sütun adları ve açıklamalar site birim adına ("İşyeri") çevrilir. Hesap/veri değişmez; "Daire" sitede aynen. */
export async function raporGetir(tur: RaporTuru, s: RaporSecenek, kaynak?: RaporVeriKaynagi): Promise<Rapor> {
  const r = await raporGetirHam(tur, s, kaynak);
  const b = birimEtiketi(await siteGetir());
  if (b.tekil === "Daire") return r;
  const m = (x: string) => birimMetni(x, b);
  return { ...r, baslik: m(r.baslik), sutunlar: r.sutunlar.map((c) => ({ ...c, ad: m(c.ad) })), dipnotlar: r.dipnotlar.map(m), ...(r.aciklama ? { aciklama: r.aciklama.map(m) } : {}) };
}

async function raporGetirHam(tur: RaporTuru, s: RaporSecenek, kaynak?: RaporVeriKaynagi): Promise<Rapor> {
  const k = kaynak ?? (await raporBaglamiKur());
  const b = k.baglam;
  const d = { baslangic: s.baslangic, bitis: s.bitis };
  switch (tur) {
    case "tahsilat": return tahsilatRaporu(b, d);
    case "gider": return giderRaporu(b, d);
    case "kasa-defteri": return kasaDefteriRaporu(b, d, s.kasaId);
    case "gelir-gider": return gelirGiderTablosu(b, d);
    case "mizan": return mizanRaporu(b, d);
    case "isletme-defteri": return isletmeDefteriRaporu(b, d);
    case "bilanco": return bilanco(b, s.bitis);
    case "butce": return butceGerceklesen(b, d, s.butce);
    case "borclu": return borcluListesi(b, d, k.borclu, s.borcluFiltre);
    case "yaslandirma": return yaslandirma(b, d, k.yasBorclar, BUGUN);
    case "cari-ekstre": {
      const ids = s.cariIdleri?.length ? s.cariIdleri : b.cariler.filter((c) => c.tur === "UYE_MALIK").map((c) => c.cariId);
      return cariEkstreRaporu(b, d, ids);
    }
    case "denetim": {
      if (!d.baslangic || !d.bitis) throw new MuhasebeHatasi("Rapor dönemi için başlangıç ve bitiş tarihi zorunlu.");
      return denetimRaporuVerisi(b, d, { tahsilatOrani: k.oran, ...s.denetim });
    }
    case "faaliyet": {
      const t = d.baslangic && d.bitis && d.baslangic <= d.bitis ? await toplantiSayilari(d.baslangic, d.bitis) : undefined;
      return faaliyetRaporuVerisi(b, d, { tahsilatOrani: k.oran, ...(t ? { gkSayisi: t.gk, kararSayisi: t.karar } : {}), ...s.faaliyet });
    }
  }
}
