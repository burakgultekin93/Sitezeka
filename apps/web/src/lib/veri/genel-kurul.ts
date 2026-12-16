import { nisapAyari } from "./genel-kurul-ayar";
import { istanbulTarihi } from "@/lib/bugun";
import { blokGorunen, daireKodu } from "@/lib/daire-kod";
import { bilgiAmacliCiktiNotu, ibraMaddesiMi, nisapAlanlari, nisapHesapla, type BelgeVeri, type Daire, type Katilim, type NisapSonucu, type Oy } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { demoModuAcik } from "@/lib/oturum-imza";
import { siteGetir } from "./daireler";

const D = demoModuAcik();
const BOS = "________________";
const iso = (d: Date) => istanbulTarihi(d);
const trTarih = (d: Date) => iso(d).split("-").reverse().join(".");
const kodOf = (d: { blok: { ad: string }; no: string }) => `${daireKodu(d.blok.ad, d.no)}`;
const siraAnahtari = (k: string) => { const [b, n] = k.split("-"); return [b!, Number(n)] as const; };
export const kodSirala = (a: string, b: string) => { const x = siraAnahtari(a), y = siraAnahtari(b); return x[0].localeCompare(y[0]) || x[1] - y[1]; };

export interface GundemSatiri {
  id: string; sira: number; baslik: string; nisapTuru: "BASIT" | "NITELIKLI" | "OYBIRLIGI";
  /** GK-5: ibra maddesi (işaretli ya da başlıkta "ibra") ve bu maddede oy kullanamayan bölüm kodları (ONAY-60). */
  ibra: boolean; ibraEdilenDaireKodlari: string[];
}
export interface KatilimSatiri {
  daireKod: string; katilanAd: string | null; vekilMi: boolean; vekaletVerenAd: string | null; vekaletBelgeNo: string | null;
}
export interface OySatiri { gundemId: string; daireKod: string; deger: "KABUL" | "RET" | "CEKIMSER" }
export interface KararSatiri {
  gundemId: string; sira: number; metin: string; sonuc: "KABUL" | "RET" | "NISAP_YOK";
  kabulOy: number; retOy: number; cekimserOy: number; kabulPay: number; retPay: number; cekimserPay: number;
}
export interface ToplantiVeri {
  id: string; siteId: string; siteAd: string; tur: "OLAGAN" | "OLAGANUSTU"; birinciTarih: string; ikinciTarih: string | null;
  saat: string; yer: string; durum: string;
  gundem: GundemSatiri[]; katilimlar: KatilimSatiri[]; oylar: OySatiri[]; kararlar: KararSatiri[];
}
export interface MalikSatiri { daireId: string; kod: string; blok: string; malikler: string[]; arsaPayi: number; payda: number; payli: boolean }

function idDizisi(j: string): string[] { try { const a = JSON.parse(j) as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []; } catch { return []; } }

/** Sahte demo vekil adı sütunu için. */
export class ToplantiYokHatasi extends Error {
  constructor() { super("Bu sitede henüz genel kurul toplantısı yok."); this.name = "ToplantiYokHatasi"; }
}

/** Toplantı yoksa (yeni/boş site) fırlatmaz, null döner. Ekranlar bunu kullanır. */
export async function toplantiGetirVarsa(): Promise<ToplantiVeri | null> {
  const site = await siteGetir();
  const t = await db.toplanti.findFirst({
    where: { siteId: site.id }, orderBy: { birinciTarih: "desc" },
    include: {
      gundem: { orderBy: { sira: "asc" } },
      katilimlar: { include: { daire: { include: { blok: true } } } },
      oylar: { include: { daire: { include: { blok: true } } } },
      kararlar: { include: { gundem: true } },
    },
  });
  if (!t) return null;
  const kisiler = await db.kisi.findMany({ where: { siteId: site.id } });
  const ad = new Map(kisiler.map((k) => [k.id, k.ad]));
  const ibraIdleri = t.gundem.flatMap((g) => idDizisi(g.ibraEdilenDaireIds));
  const ibraDaireler = ibraIdleri.length ? await db.daire.findMany({ where: { siteId: site.id, id: { in: ibraIdleri } }, include: { blok: true } }) : [];
  const ibraKod = new Map(ibraDaireler.map((d) => [d.id, kodOf(d)]));
  return {
    id: t.id, siteId: site.id, siteAd: site.ad, tur: t.tur, birinciTarih: iso(t.birinciTarih),
    ikinciTarih: t.ikinciTarih ? iso(t.ikinciTarih) : null, saat: t.saat, yer: t.yer, durum: t.durum,
    gundem: t.gundem.map((g) => {
      const ibra = g.ibra || ibraMaddesiMi(g.baslik);
      return { id: g.id, sira: g.sira, baslik: g.baslik, nisapTuru: g.nisapTuru, ibra, ibraEdilenDaireKodlari: ibra ? idDizisi(g.ibraEdilenDaireIds).map((id) => ibraKod.get(id)).filter((x): x is string => !!x) : [] };
    }),
    katilimlar: t.katilimlar.map((k) => ({
      daireKod: kodOf(k.daire), katilanAd: k.katilanAd, vekilMi: k.vekilMi,
      vekaletVerenAd: k.vekaletVerenKisiId ? (ad.get(k.vekaletVerenKisiId) ?? null) : null, vekaletBelgeNo: k.vekaletBelgeNo,
    })).sort((a, b) => kodSirala(a.daireKod, b.daireKod)),
    oylar: t.oylar.map((o) => ({ gundemId: o.gundemId, daireKod: kodOf(o.daire), deger: o.deger })),
    kararlar: t.kararlar.map((k) => ({
      gundemId: k.gundemId, sira: k.gundem.sira, metin: k.metin, sonuc: k.sonuc,
      kabulOy: k.kabulOy, retOy: k.retOy, cekimserOy: k.cekimserOy, kabulPay: k.kabulPay, retPay: k.retPay, cekimserPay: k.cekimserPay,
    })).sort((a, b) => a.sira - b.sira),
  };
}

export async function toplantiGetir(): Promise<ToplantiVeri> {
  const t = await toplantiGetirVarsa();
  if (!t) throw new ToplantiYokHatasi();
  return t;
}

/** Daire, malik(ler), arsa payı, paylı mı. Yalnızca malikler (kiracı basılmaz, K-20). */
export async function malikListesi(): Promise<MalikSatiri[]> {
  const site = await siteGetir();
  const daireler = await db.daire.findMany({
    where: { siteId: site.id },
    include: { blok: true, kisiler: { where: { rol: "MALIK", bitis: null }, include: { kisi: true } } },
  });
  return daireler.map((d) => ({
    daireId: d.id, kod: kodOf(d), blok: blokGorunen(d.blok.ad), malikler: d.kisiler.map((k) => k.kisi.ad),
    arsaPayi: d.arsaPayi, payda: d.arsaPayiPayda, payli: d.kisiler.length > 1,
  })).sort((a, b) => kodSirala(a.kod, b.kod));
}

export const motorDaireleri = (m: MalikSatiri[]): Daire[] => m.map((x) => ({ id: x.kod, arsaPayi: x.arsaPayi, malikSayisi: Math.max(1, x.malikler.length) }));

/** Vekil kimliği: aynı kişi birden çok bölümün vekili olabilir; ada göre eşleşir. */
export function motorKatilimlari(k: KatilimSatiri[]): Katilim[] {
  return k.map((x) => ({ daireId: x.daireKod, temsilciVar: true, ...(x.vekilMi && x.katilanAd ? { vekilId: x.katilanAd } : {}) }));
}
export const motorOylari = (o: OySatiri[]): Oy[] => o.map((x) => ({ gundemId: x.gundemId, daireId: x.daireKod, deger: x.deger }));

/** Hazirun/nisap durumu. katilimlar verilmezse DB'deki mevcut toplantıdan okunur. */
export async function hazirunDurumu(katilimlar?: KatilimSatiri[], oylar?: OySatiri[]): Promise<NisapSonucu> {
  const [m, t, nAyar] = await Promise.all([malikListesi(), toplantiGetir(), nisapAyari()]);
  return nisapHesapla(motorDaireleri(m), motorKatilimlari(katilimlar ?? t.katilimlar), motorOylari(oylar ?? t.oylar), nAyar, {
    sira: 1, gundem: t.gundem.map((g) => ({ id: g.id, nisapTuru: g.nisapTuru, ibra: g.ibra, ibraEdilenDaireler: g.ibraEdilenDaireKodlari })),
  });
}

/** Belge şablonu verisi (DB'den). Kişi adları kodla doldurulur; telefon/e-posta/TCKN yok. */
export async function belgeVerisiKur(): Promise<{ veri: BelgeVeri; toplanti: ToplantiVeri }> {
  const [m, t] = await Promise.all([malikListesi(), toplantiGetir()]);
  const r = await hazirunDurumu(t.katilimlar, t.oylar);
  const bilgiDurumu = (await db.siteAyar.findUnique({ where: { siteId: t.siteId }, select: { katMulkiyetiDurumu: true } }))?.katMulkiyetiDurumu;
  const katilim = new Map(t.katilimlar.map((k) => [k.daireKod, k]));
  const dusen = new Set(r.vekalet.dusenDaireler);
  const malikler: BelgeVeri[] = m.map((x, i) => {
    const k = katilim.get(x.kod);
    return {
      sira: String(i + 1), daire_kodu: x.kod, malik_ad: x.malikler.join("; ") || "—",
      arsa_payi: `${x.arsaPayi}/${x.payda}`, katildi: k ? "Evet" : "Hayır",
      vekil_ad: k?.vekilMi ? (k.katilanAd ?? "—") : "—", vekil_belge_no: k?.vekilMi ? (k.vekaletBelgeNo ?? "—") : "—",
      oy_sayilir: k && !dusen.has(x.kod) ? "Evet" : "Hayır",
    };
  });
  const yil = t.birinciTarih.slice(0, 4);
  const kararOf = new Map(t.kararlar.map((k) => [k.gundemId, k]));
  const maddeler: BelgeVeri[] = r.gundem.map((g) => {
    const gd = t.gundem.find((x) => x.id === g.gundemId)!;
    const k = kararOf.get(g.gundemId);
    const alinmaz = kararAlinmazMi(gd.baslik);
    const sonuc = alinmaz ? "KARAR ALINMAZ" : g.sonuc === "KABUL" ? "KABUL" : g.sonuc === "RET" ? "RET" : "NİSAP SAĞLANMADI";
    return {
      sira: String(gd.sira), metin: gd.baslik, gorusme_ozeti: D ? "Madde görüşüldü (demo taslak özet)." : "Madde görüşüldü.",
      kabul_oy: String(g.kabulOy), ret_oy: String(g.retOy), cekimser_oy: String(g.cekimserOy),
      kabul_pay: String(g.kabulPay), ret_pay: String(g.retPay), cekimser_pay: String(g.cekimserPay),
      nisap_turu_aciklama: "Toplam üzerinden sayı ve arsa payı çoğunluğu", sonuc,
      karar_metni: alinmaz ? "Bu maddede karar alınmaz; dilek ve temenniler tutanağa geçirilmiştir" + (D ? " (demo taslak)." : ".") : (k?.metin ?? kararMetni(gd.sira, g.sonuc)), karar_no: `${yil}/${gd.sira}`, muhalifler: [],
    };
  });
  const ikinci = t.ikinciTarih;
  const veri: BelgeVeri = {
    site_adi: t.siteAd, site_adres: D ? "Demo Mah. Örnek Sok. No:1 (sahte)" : BOS,
    yonetici_ad: D ? "Demo Yönetici" : BOS, yonetici_unvan: "Site Yöneticisi", malik_hitap: "Kat Maliki",
    toplanti_turu: t.tur === "OLAGAN" ? "Olağan" : "Olağanüstü", toplanti_sirasi: "1",
    toplanti_tarihi: trTarih(new Date(t.birinciTarih)), toplanti_saati: t.saat, toplanti_yeri: t.yer,
    cagri_tarihi: trTarih(new Date(Date.parse(t.birinciTarih) - 18 * 86400000)), cagri_yontemi: "imza karşılığı çağrı",
    ikinci_toplanti: !!ikinci,
    ...(ikinci ? { ikinci_toplanti_tarihi: trTarih(new Date(ikinci)), ikinci_toplanti_saati: t.saat, ikinci_toplanti_yeri: t.yer } : {}),
    gundem: t.gundem.map((g) => ({ sira: String(g.sira), metin: g.baslik })),
    acilis_saati: "19:10", kapanis_saati: "21:00", acilis_yapan: D ? "Demo Yönetici" : BOS,
    divan_baskan: D ? "Demo Malik 1" : BOS, divan_yazman: D ? "Demo Malik 2" : BOS, divan_oy_toplayici: D ? "Demo Malik 3" : BOS, divan_oylama_sonucu: "Oybirliğiyle kabul edildi",
    sayfa_sayisi: "3", nusha_sayisi: "2", hazirun_sayfa: "2", iptal_sure_hatirlatma: "karar tarihinden itibaren 1 ay (bilgi)",
    ...nisapAlanlari(r),
    ...((): BelgeVeri => { const n = bilgiAmacliCiktiNotu(bilgiDurumu); return n ? { bilgi_amacli_notu: n } : {}; })(),
    malikler, maddeler, kararlar: maddeler.filter((m) => m.sonuc !== "KARAR ALINMAZ"),
    imzalar: malikler.filter((x) => x.katildi === "Evet").map((x) => ({ daire_kodu: x.daire_kodu, ad: x.vekil_ad !== "—" ? x.vekil_ad : x.malik_ad })),
  };
  return { veri, toplanti: t };
}

/** Dilek-temenni gibi maddelerde karar alınmaz (docs/hukuk/kurallar.md gündem önerisi). */
export const kararAlinmazMi = (baslik: string) => /dilek/i.test(baslik);

export function kararMetni(sira: number, sonuc: string): string {
  return `Gündemin ${sira}. maddesi${D ? " (demo taslak)" : ""}: ${sonuc === "KABUL" ? "kabul edilmiştir" : sonuc === "RET" ? "kabul edilmemiştir" : "toplantı/karar nisabı sağlanamadığından karar alınamamıştır"}.`;
}
