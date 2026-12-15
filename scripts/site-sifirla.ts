// SIF-1 (ONAY-77'nin site düzeyi hali): TEK bir sitenin girilmiş İŞLEM verisini sıfırlar; yapı (daire m²/arsa payı...) ve kişi kartları KALIR.
// Müşteri sıfırdan giriş yapacağı zaman platform sahibi tarafından çalıştırılır. KALICI silmedir (iz bırakmaz; ters fiş/İPTAL yok) ->
// bu yüzden yalnız üç bayrak birlikte verilince (--uygula --site <id> --onay "<site adı birebir>") ve ÖNCE şifreli yedek alınarak çalışır.
//
// VARSAYILAN = KURU ÇALIŞTIRMA: yalnız tablo başına SAYI yazar (isim/telefon/tutar sahibi YOK). Silme işlemi gerçek bir transaction içinde denenir
// ve GERİ ALINIR; böylece sayılar ve FK sırası kesindir (kuru çalışma kısa süreli yazma kilidi alır).
//   pilot sunucu:   ./scripts/pilot.sh site-sifirla --site <id>                                  (kuru)
//                   ./scripts/pilot.sh site-sifirla --site <id> --uygula --onay "<site adı>"      (yedek -> sil)
//   doğrudan:       node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/site-sifirla.ts --site <id> [...]
// Bayraklar (varsayılan KORU = silme):
//   --kasa-tanim-koru [false]   KasaHesap tanımları (kasa/banka hesapları). false/--kasa-tanim-sil: tanımlar da silinir. Hareketleri (fişler) HER ZAMAN silinir.
//   --ayar-koru [false]         AidatGrubu, BorclandirmaPlan, GiderGrubu (aidat grupları, planlar, gider grupları). false/--ayar-sil: silinir (Daire.aidatGrubuId boşaltılır).
//   --tedarikci-koru [false]    Tedarikci + tedarikçi cari tanımları. false/--tedarikci-sil: silinir.
//   --denetim-izi-sil [false]   VARSAYILAN: işlem kayıtlarına ait DenetimIzi satırları silinir (kişi/daire/kullanıcı/ayar izleri kalır). false/--denetim-izi-koru: hepsi kalır.
//   --bugun YYYY-MM-DD          yalnız test (bütünlük kontrolü tarihi); varsayılan İstanbul bugünü.
// Yedek: YEDEK_PAROLA (zorunlu, >=16), YEDEK_DIZIN (varsayılan <db klasörü>/yedek) — pilot-yedek.ts ile aynı mekanizma. Yedek başarısızsa HİÇBİR ŞEY silinmez.
// Çıkış kodu: 0 = başarı, 1 = hata/ret (hiçbir şey silinmedi).
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

import { PrismaClient } from "@prisma/client";
import { join, dirname, resolve } from "node:path";
import { argumanlar, dbYoluOku } from "./pilot-ortak";

// ------------------------------------------------------------------ sınıflandırma
export type Sinif = "SIL" | "KISMI" | "KOSULLU" | "KORU" | "ELLE";
export interface Giris {
  model: string;
  sinif: Sinif;
  /** KOSULLU: hangi bayrak silmeyi belirler */
  bayrak?: "kasaTanim" | "ayar" | "tedarikci";
  not?: string;
}

/** DenetimIzi.tablo değerlerinden İŞLEM kaydı sayılanlar (silinir). Listede olmayan değerler KALIR (belirsiz = silme). */
export const IZ_ISLEM_TABLOLARI = [
  "Tahakkuk", "Odeme", "Mahsup", "Makbuz", "OdemeBildirimi", "BorclandirmaIslem", "YevmiyeFis", "YevmiyeSatir", "BankaHareket",
  "Gider", "GiderDagitim", "GiderOdeme", "HariciGelir", "BankaTalimati", "BankaTalimatSatiri", "SayacOkuma", "SayacDagitim",
  "Toplanti", "GundemMaddesi", "Katilim", "Oy", "Karar", "CagriTebligi", "DilekTemenni", "HukukDosyasi", "HukukBelgesi", "IcraDosyasi",
  "IletisimGonderim", "IletisimAlici", "TaslakMesaj", "Duyuru", "DuzeltmeTalebi", "Yukumluluk", "YukumlulukKaydi",
  "IhlalKaydi", "IhlalAdimi", "CezaKarari", "Rapor", "SakinEkstre",
] as const;
/** Bayrağa bağlı iz tabloları (ilgili tanım siliniyorsa izleri de silinir). */
const IZ_BAYRAKLI: Record<"kasaTanim" | "ayar" | "tedarikci", string[]> = {
  kasaTanim: ["KasaHesap"],
  ayar: ["AidatGrubu", "BorclandirmaPlan", "GiderGrubu"],
  tedarikci: ["Tedarikci"],
};

/** SİLME SIRASI = dizinin sırası (çocuk -> ebeveyn). Burada olmayan modeller silinmez. Her şema modeli ya burada ya KORUNANLAR'da ya da siteId'siz listede olmalı (duman testi doğrular). */
export const SINIFLAMA: Giris[] = [
  { model: "Mahsup", sinif: "SIL" },
  { model: "Makbuz", sinif: "SIL" },
  { model: "OdemeBildirimi", sinif: "SIL" },
  { model: "IhlalAdimi", sinif: "SIL" },
  { model: "CezaKarari", sinif: "SIL" },
  { model: "IhlalKaydi", sinif: "SIL", not: "ihlal fotoğrafları diskte (ihlal-dosyalari/<siteId>) KALIR; elle temizlenir" },
  { model: "GiderOdeme", sinif: "SIL" },
  { model: "GiderDagitim", sinif: "SIL" },
  { model: "BankaTalimatSatiri", sinif: "SIL" },
  { model: "BankaTalimati", sinif: "SIL" },
  { model: "SayacDagitim", sinif: "SIL" },
  { model: "SayacOkuma", sinif: "SIL" },
  { model: "Odeme", sinif: "SIL" },
  { model: "Tahakkuk", sinif: "SIL" },
  { model: "Gider", sinif: "SIL" },
  { model: "BankaHareket", sinif: "SIL" },
  { model: "HariciGelir", sinif: "SIL" },
  { model: "YevmiyeSatir", sinif: "SIL", not: "açılış fişi dahil" },
  { model: "YevmiyeFis", sinif: "SIL", not: "açılış fişi dahil" },
  { model: "BorclandirmaIslem", sinif: "SIL" },
  { model: "Oy", sinif: "SIL" },
  { model: "Katilim", sinif: "SIL" },
  { model: "Karar", sinif: "SIL" },
  { model: "CagriTebligi", sinif: "SIL" },
  { model: "DilekTemenni", sinif: "SIL" },
  { model: "GundemMaddesi", sinif: "SIL" },
  { model: "Toplanti", sinif: "SIL" },
  { model: "HukukBelgesi", sinif: "SIL" },
  { model: "IcraDosyasi", sinif: "SIL" },
  { model: "HukukDosyasi", sinif: "SIL" },
  { model: "IletisimAlici", sinif: "SIL" },
  { model: "IletisimGonderim", sinif: "SIL" },
  { model: "TaslakMesaj", sinif: "SIL" },
  { model: "Duyuru", sinif: "SIL" },
  { model: "DuzeltmeTalebi", sinif: "SIL" },
  { model: "YukumlulukKaydi", sinif: "SIL" },
  { model: "Yukumluluk", sinif: "SIL" },
  { model: "IletisimSablon", sinif: "KISMI", not: "yalnız kod HD_MESAJ_* (site özel mesaj düzenlemesi) silinir; sistem şablonları kalır" },
  { model: "CariHesap", sinif: "KOSULLU", bayrak: "tedarikci", not: "kişi/daire cari TANIMLARI kalır (hareket = YevmiyeSatir, silinir); tedarikçi cari tanımı yalnız --tedarikci-sil ile silinir" },
  { model: "Tedarikci", sinif: "KOSULLU", bayrak: "tedarikci" },
  { model: "BorclandirmaPlan", sinif: "KOSULLU", bayrak: "ayar" },
  { model: "GiderGrubu", sinif: "KOSULLU", bayrak: "ayar" },
  { model: "AidatGrubu", sinif: "KOSULLU", bayrak: "ayar", not: "silinirse Daire.aidatGrubuId boşaltılır" },
  { model: "KasaHesap", sinif: "KOSULLU", bayrak: "kasaTanim", not: "hareketleri (fiş satırları) her zaman silinir" },
  { model: "DenetimIzi", sinif: "KISMI", not: "yalnız işlem tablolarına ait izler; kişi/daire/kullanıcı/ayar izleri ve tanınmayan tablolar kalır" },
];

/** KORUNAN siteId'li modeller (satır sayısı önce = sonra olmalı). */
export const KORUNANLAR: Giris[] = [
  { model: "SiteAyar", sinif: "KORU", not: "satır kalır; yalnız sonFisNo=0, sonMakbuzNo=0, kilitTarihi=null (boş sistemde numaralama/dönem kilidi baştan)" },
  { model: "Blok", sinif: "KORU" },
  { model: "Daire", sinif: "KORU" },
  { model: "Kisi", sinif: "KORU" },
  { model: "DaireKisi", sinif: "KORU" },
  { model: "Kalem", sinif: "KORU", not: "kalem tanımı Tahakkuk/Gider'in zorunlu referansı; her zaman kalır (bayrak yok)" },
  { model: "Hesap", sinif: "KORU", not: "hesap planı" },
  { model: "KullaniciRol", sinif: "KORU" },
  { model: "KullaniciIzin", sinif: "KORU" },
  { model: "RizaKaydi", sinif: "KORU", not: "yasal kayıt" },
  { model: "AydinlatmaOkundu", sinif: "KORU", not: "yasal kayıt" },
  { model: "SakinDavet", sinif: "KORU" },
  { model: "Abonelik", sinif: "KORU", not: "platform faturalama" },
  { model: "OdemeKaydi", sinif: "KORU", not: "platform faturalama" },
  { model: "FaturaBilgisi", sinif: "KORU", not: "platform faturalama" },
  { model: "SiteIndirim", sinif: "KORU", not: "platform faturalama" },
  // ELLE KARAR: belirsiz -> SİLİNMEZ, listelenir
  { model: "KvkkBasvuru", sinif: "ELLE", not: "yasal başvuru kaydı (30 gün yanıt süresi); silinmez" },
  { model: "SiteBelgesi", sinif: "ELLE", not: "yüklenen belgeler (dosya diskte); silinmez" },
  { model: "YonetimPlani", sinif: "ELLE", not: "yönetim planı sürümleri (dosya diskte); silinmez" },
  { model: "YonetimPlaniOneri", sinif: "ELLE", not: "yönetim planı AI önerileri; silinmez" },
  { model: "Sayac", sinif: "ELLE", not: "sayaç TANIMI (okuma/dağıtım silinir); silinmez" },
  { model: "Avukat", sinif: "ELLE", not: "avukat tanımı; silinmez" },
];

/** siteId'si OLMAYAN modeller: bu betik hiçbirine dokunmaz. */
export const SITEID_YOK: Record<string, string> = {
  Site: "KORU (site satırı)",
  Kullanici: "KORU (giriş hesapları; siteye KullaniciRol ile bağlı)",
  KurulumTaslagi: "ELLE KARAR — kullanıcı başına kurulum sihirbazı taslağı; silinmez",
  GirisKodu: "KORU (geçici giriş kodları)",
  Plan: "KORU (platform)", PlanFiyat: "KORU (platform)", PlatformYonetici: "KORU (platform)", PlatformIzi: "KORU (platform işlem izi; yalnız hedefSiteId alanı var, silinmez)", KayitDenemesi: "KORU (platform)",
};

const delegate = (model: string) => model[0]!.toLowerCase() + model.slice(1);
const YANLIS = new Set(["false", "hayir", "hayır", "0", "no"]);

export interface Bayraklar { kasaTanimKoru: boolean; ayarKoru: boolean; tedarikciKoru: boolean; denetimIziSil: boolean }
export const VARSAYILAN_BAYRAK: Bayraklar = { kasaTanimKoru: true, ayarKoru: true, tedarikciKoru: true, denetimIziSil: true };

export function bayrakOku(s: Record<string, string | true>): Bayraklar {
  const koru = (ad: string): boolean => {
    if (s[`${ad}-koru`] !== undefined) return !YANLIS.has(String(s[`${ad}-koru`]).toLowerCase());
    if (s[`${ad}-sil`] !== undefined) return YANLIS.has(String(s[`${ad}-sil`]).toLowerCase());
    return true;
  };
  let iz = true;
  if (s["denetim-izi-sil"] !== undefined) iz = !YANLIS.has(String(s["denetim-izi-sil"]).toLowerCase());
  if (s["denetim-izi-koru"] !== undefined && !YANLIS.has(String(s["denetim-izi-koru"]).toLowerCase())) iz = false;
  return { kasaTanimKoru: koru("kasa-tanim"), ayarKoru: koru("ayar"), tedarikciKoru: koru("tedarikci"), denetimIziSil: iz };
}

const bayrakSilinir = (b: Bayraklar, ad: "kasaTanim" | "ayar" | "tedarikci") => !(ad === "kasaTanim" ? b.kasaTanimKoru : ad === "ayar" ? b.ayarKoru : b.tedarikciKoru);

type Tx = PrismaClient | Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const del = (c: Tx, model: string): any => (c as any)[delegate(model)];

/** Bu girişte SİLİNECEK satırları seçen where (silinmeyecekse null). */
export function silWhere(g: Giris, siteId: string, b: Bayraklar): Record<string, unknown> | null {
  if (g.sinif === "SIL") return { siteId };
  if (g.sinif === "KOSULLU") {
    if (!bayrakSilinir(b, g.bayrak!)) return null;
    return g.model === "CariHesap" ? { siteId, tedarikciId: { not: null } } : { siteId };
  }
  if (g.sinif === "KISMI") {
    if (g.model === "IletisimSablon") return { siteId, kod: { startsWith: "HD_MESAJ_" } };
    if (g.model === "DenetimIzi") {
      if (!b.denetimIziSil) return null;
      const tablolar: string[] = [...IZ_ISLEM_TABLOLARI];
      for (const k of ["kasaTanim", "ayar", "tedarikci"] as const) if (bayrakSilinir(b, k)) tablolar.push(...IZ_BAYRAKLI[k]);
      return { siteId, tablo: { in: tablolar } };
    }
  }
  return null;
}

export interface TabloSonuc { model: string; sinif: Sinif; once: number; silinecek: number; sonra: number; not?: string }
export interface SifirlaSonuc {
  tablolar: TabloSonuc[];
  toplamSilinecek: number;
  ayarSayacSifirlanacak: boolean;
  kalanIz: { tablo: string; adet: number }[];
  bozukOnce: string[]; bozukSonra: string[];
  digerSiteSayilariEsit: boolean;
  yedek?: { dosya: string; dosyaArsivi: string | null; boyut: number };
  uygulandi: boolean;
}

class GeriAl extends Error {}

async function sayilar(c: Tx, siteId: string, b: Bayraklar): Promise<Map<string, { toplam: number; silinecek: number }>> {
  const m = new Map<string, { toplam: number; silinecek: number }>();
  for (const g of [...SINIFLAMA, ...KORUNANLAR]) {
    const w = silWhere(g, siteId, b);
    const toplam: number = await del(c, g.model).count({ where: { siteId } });
    m.set(g.model, { toplam, silinecek: w ? await del(c, g.model).count({ where: w }) : 0 });
  }
  return m;
}

/** Diğer sitelerin tablo sayıları (siteId != hedef). Aynı kalmalı. */
async function digerSiteler(c: Tx, siteId: string): Promise<string> {
  const out: string[] = [];
  for (const g of [...SINIFLAMA, ...KORUNANLAR]) out.push(`${g.model}=${await del(c, g.model).count({ where: { siteId: { not: siteId } } })}`);
  out.push(`Site=${await c.site.count({ where: { id: { not: siteId } } })}`);
  return out.join(",");
}

export interface SifirlaSecenek {
  siteId: string;
  uygula: boolean;
  /** --uygula için zorunlu: site adı birebir */
  onay?: string;
  bayrak?: Partial<Bayraklar>;
  bugun: string;
  yedekDizin?: string;
  yedekParola?: string;
  /** testte yedek kapatılamaz; yalnız bağlantıyı dışarıdan vermek için */
  client?: PrismaClient;
}

export async function siteSifirla(o: SifirlaSecenek): Promise<SifirlaSonuc> {
  const b: Bayraklar = { ...VARSAYILAN_BAYRAK, ...o.bayrak };
  const db = o.client ?? new PrismaClient();
  try {
    const site = await db.site.findUnique({ where: { id: o.siteId }, select: { id: true, ad: true } });
    if (!site) throw new Error("Site bulunamadı (--site <id>).");
    if (o.uygula && o.onay !== site.ad) throw new Error('--onay "<site adı>" site adıyla birebir eşleşmiyor; HİÇBİR ŞEY SİLİNMEDİ.');
    const { butunlukKontrol } = await import("../apps/web/src/lib/veri/butunluk");
    const bozuk = (l: { kod: string; ok: boolean }[]) => l.filter((x) => !x.ok).map((x) => x.kod);

    // ---- ön sayım (transaction dışı) -> iş var mı?
    const ayar = await db.siteAyar.findUniqueOrThrow({ where: { siteId: o.siteId } });
    const ayarSayacSifirlanacak = ayar.sonFisNo !== 0 || ayar.sonMakbuzNo !== 0 || ayar.kilitTarihi !== null;
    const on = await sayilar(db, o.siteId, b);
    const toplamSilinecek = [...on.values()].reduce((t, x) => t + x.silinecek, 0);
    const isVar = toplamSilinecek > 0 || ayarSayacSifirlanacak;

    // ---- yedek (yalnız gerçek uygulamada ve yapılacak iş varken). Başarısızsa HİÇBİR ŞEY silinmez.
    let yedek: SifirlaSonuc["yedek"];
    if (o.uygula && isVar) {
      const { yedekAl } = await import("./pilot-yedek");
      const dbYolu = dbYoluOku();
      const dizin = resolve(o.yedekDizin ?? join(dirname(dbYolu), "yedek"));
      let y;
      try { y = await yedekAl({ dbYolu, dizin, parola: o.yedekParola ?? "", saklaGun: Number(process.env.YEDEK_SAKLA_GUN ?? 30) }); }
      catch (e) { throw new Error(`Yedek alınamadı; HİÇBİR ŞEY SİLİNMEDİ. Neden: ${e instanceof Error ? e.message : e}`); }
      yedek = { dosya: y.dosya, dosyaArsivi: y.dosyaArsivi, boyut: y.boyut };
    }

    // ---- tek transaction: sil -> doğrula -> (kuru ise geri al)
    let sonuc!: SifirlaSonuc;
    const is = async (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => {
      const diger0 = await digerSiteler(tx, o.siteId);
      const once = bozuk(await butunlukKontrol(tx as never, o.siteId, o.bugun));
      const silinen = new Map<string, number>();
      // DenetimIzi'ne ait bayraklı/IletisimSablon kayıtları sırayla; DenetimIzi EN SON silinir (silme sırasında iz yazılmaz zaten)
      for (const g of SINIFLAMA) {
        if (g.model === "DenetimIzi") continue;
        const w = silWhere(g, o.siteId, b);
        if (!w) continue;
        if (g.model === "AidatGrubu") await tx.daire.updateMany({ where: { siteId: o.siteId, aidatGrubuId: { not: null } }, data: { aidatGrubuId: null } });
        const r = await del(tx, g.model).deleteMany({ where: w });
        silinen.set(g.model, r.count);
      }
      const izW = silWhere(SINIFLAMA.find((x) => x.model === "DenetimIzi")!, o.siteId, b);
      if (izW) silinen.set("DenetimIzi", (await tx.denetimIzi.deleteMany({ where: izW })).count);
      if (ayarSayacSifirlanacak) await tx.siteAyar.update({ where: { siteId: o.siteId }, data: { sonFisNo: 0, sonMakbuzNo: 0, kilitTarihi: null } });

      // doğrulama
      const sonra = await sayilar(tx, o.siteId, b);
      for (const g of [...SINIFLAMA, ...KORUNANLAR]) {
        const o0 = on.get(g.model)!, s0 = sonra.get(g.model)!;
        const beklenen = o0.toplam - (silinen.get(g.model) ?? 0);
        if (s0.toplam !== beklenen) throw new Error(`Doğrulama: ${g.model} sayısı beklenenden farklı (${s0.toplam} ≠ ${beklenen}); geri alındı.`);
        if (s0.silinecek !== 0) throw new Error(`Doğrulama: ${g.model} silinecek satır kaldı (${s0.silinecek}); geri alındı.`);
        if ((g.sinif === "KORU" || g.sinif === "ELLE") && s0.toplam !== o0.toplam) throw new Error(`Doğrulama: korunan ${g.model} değişti; geri alındı.`);
      }
      if ((await digerSiteler(tx, o.siteId)) !== diger0) throw new Error("Doğrulama: DİĞER sitelerin sayıları değişti; geri alındı.");
      const fk = await tx.$queryRawUnsafe<unknown[]>("PRAGMA foreign_key_check");
      if (fk.length) throw new Error(`Doğrulama: foreign key ihlali (${fk.length}); geri alındı.`);
      const sonraBozuk = bozuk(await butunlukKontrol(tx as never, o.siteId, o.bugun));
      if (sonraBozuk.length) throw new Error(`Doğrulama: bütünlük kontrolü bozuk [${sonraBozuk.join(" | ")}]; geri alındı.`);
      // defter = motor: işlem verisi kalmadı -> fiş/tahakkuk/ödeme 0 (her iki taraf da 0)
      const kalan = (await tx.yevmiyeFis.count({ where: { siteId: o.siteId } })) + (await tx.tahakkuk.count({ where: { siteId: o.siteId } })) + (await tx.odeme.count({ where: { siteId: o.siteId } }));
      if (kalan !== 0) throw new Error("Doğrulama: defter/motor kayıtları sıfırlanmadı; geri alındı.");

      const iz = await tx.denetimIzi.groupBy({ by: ["tablo"], where: { siteId: o.siteId }, _count: { _all: true } });
      sonuc = {
        tablolar: [...SINIFLAMA, ...KORUNANLAR].map((g) => ({ model: g.model, sinif: g.sinif, once: on.get(g.model)!.toplam, silinecek: on.get(g.model)!.silinecek, sonra: sonra.get(g.model)!.toplam, not: g.not })),
        toplamSilinecek, ayarSayacSifirlanacak,
        kalanIz: iz.map((x) => ({ tablo: x.tablo, adet: x._count._all })).sort((a, c) => c.adet - a.adet),
        bozukOnce: once, bozukSonra: sonraBozuk, digerSiteSayilariEsit: true, yedek, uygulandi: false,
      };
      if (!o.uygula || !isVar) throw new GeriAl();
    };
    try {
      await db.$transaction(is, { timeout: 300_000, maxWait: 30_000 });
      sonuc.uygulandi = true;
    } catch (e) {
      if (!(e instanceof GeriAl)) {
        throw new Error(`${e instanceof Error ? e.message : e}${yedek ? ` · Yedek alınmıştı (veri DEĞİŞMEDİ): ${yedek.dosya}` : ""}`);
      }
    }
    return sonuc;
  } finally {
    if (!o.client) await db.$disconnect();
  }
}

// ------------------------------------------------------------------ CLI
const sinifAd: Record<Sinif, string> = { SIL: "SİL", KISMI: "KISMİ SİL", KOSULLU: "KOŞULLU", KORU: "KORU", ELLE: "ELLE KARAR (korunur)" };

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL tanımlı değil.");
  const { secenek } = argumanlar();
  const uygula = secenek["uygula"] === true;
  const siteId = typeof secenek["site"] === "string" ? secenek["site"] : "";
  const onay = typeof secenek["onay"] === "string" ? secenek["onay"] : undefined;
  if (!siteId) throw new Error("--site <id> zorunlu.");
  if (uygula && (!onay || !siteId)) throw new Error('Uygulamak için --uygula + --site <id> + --onay "<site adı birebir>" üçü birlikte gerekir.');
  const { istanbulTarihi } = await import("../apps/web/src/lib/bugun");
  const bugun = typeof secenek["bugun"] === "string" ? secenek["bugun"] : istanbulTarihi();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bugun)) throw new Error("--bugun YYYY-MM-DD olmalı.");
  const b = bayrakOku(secenek);
  const db = new PrismaClient();
  try {
    const site = await db.site.findUnique({ where: { id: siteId }, select: { ad: true } });
    if (!site) throw new Error("Site bulunamadı (--site <id>).");
    console.log(`site-sifirla: ${uygula ? "UYGULA (KALICI, İZ BIRAKMAZ)" : "KURU ÇALIŞTIRMA (yazmaz; silme denenir ve geri alınır)"} · site ${siteId} · "${site.ad}"`);
    console.log(`bayraklar: kasa-tanim=${b.kasaTanimKoru ? "KORU" : "SİL"} · ayar=${b.ayarKoru ? "KORU" : "SİL"} · tedarikçi=${b.tedarikciKoru ? "KORU" : "SİL"} · denetim-izi=${b.denetimIziSil ? "işlem izleri SİLİNİR" : "KORU"}`);
    console.log("\nSINIFLAMA (siteId'li tablolar; silme sırasıyla)");
    for (const s of ["SIL", "KISMI", "KOSULLU", "KORU", "ELLE"] as Sinif[]) {
      const l = [...SINIFLAMA, ...KORUNANLAR].filter((g) => g.sinif === s);
      console.log(`  ${sinifAd[s].padEnd(22)} ${l.map((g) => g.model).join(", ")}`);
    }
    console.log(`  siteId'siz (dokunulmaz) ${Object.entries(SITEID_YOK).map(([k, v]) => `${k} [${v}]`).join(", ")}`);

    const r = await siteSifirla({ siteId, uygula, onay, bayrak: b, bugun, yedekDizin: process.env.YEDEK_DIZIN, yedekParola: process.env.YEDEK_PAROLA, client: db });
    console.log("\nTABLO                       sınıf                  önce  silinecek  sonra");
    for (const t of r.tablolar) console.log(`${t.model.padEnd(27)} ${sinifAd[t.sinif].padEnd(22)} ${String(t.once).padStart(5)} ${String(t.silinecek).padStart(10)} ${String(t.sonra).padStart(6)}${t.not ? `   # ${t.not}` : ""}`);
    console.log(`\nDenetimIzi kalan (tablo → adet): ${r.kalanIz.map((x) => `${x.tablo}=${x.adet}`).join(", ") || "-"}`);
    console.log(`SiteAyar numaralama/kilit sıfırlanacak: ${r.ayarSayacSifirlanacak ? "evet" : "hayır (zaten 0)"}`);
    console.log(`bütünlük kontrolü bozuk (önce → sonra): [${r.bozukOnce.join(" | ")}] → [${r.bozukSonra.join(" | ")}] · defter=motor: fiş/tahakkuk/ödeme 0 · diğer siteler değişmedi · FK kontrolü temiz`);
    if (r.toplamSilinecek === 0 && !r.ayarSayacSifirlanacak) console.log("\nyapılacak iş yok (0 satır).");
    else if (r.uygulandi) {
      console.log(`\nUYGULANDI: ${r.toplamSilinecek} satır silindi.`);
      if (r.yedek) console.log(`yedek: ${r.yedek.dosya}${r.yedek.dosyaArsivi ? ` + ${r.yedek.dosyaArsivi}` : ""} (geri yükleme: ./scripts/pilot.sh geri-yukle)`);
    } else console.log(`\nKURU ÇALIŞTIRMA: ${r.toplamSilinecek} satır silinecekti; hiçbir şey yazılmadı. Uygulamak için: --uygula --onay "<site adı birebir>"`);
  } finally { await db.$disconnect(); }
}

if (require.main === module) main().catch((e) => { console.error("[site-sifirla] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
