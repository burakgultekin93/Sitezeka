// SIL-1 (ONAY-77): platform sahibi için KAYIT DÜZEYİNDE KALICI SİLME ve "Yöneticiye devret".
// Burak kararı (KARARLAR 2026-12-13): kalıcı silmede HİÇ İZ YOK: ne sitede (DenetimIzi) ne platformda (PlatformIzi) bu işlemin satırı yazılmaz.
// (Spec'teki PlatformIzi içeriksiz satır önerisi REDDEDİLDİ.) Koruma yalnız şunlar: destek modu + aktif PlatformYonetici + TOTP yeniden doğrulama +
// Site.devirTarihi IS NULL (devir öncesi) + kayıt adı yazarak onay + silme öncesi yedek (son 10 dk içinde yedek varsa yeniden alınmaz; alınamazsa silme yok)
// + tek transaction + bütünlük kontrolü (K-A…K-G eşdeğeri) bozulursa rollback.
// Kapsam kuralları: mahsuplu tahakkuk ve ödemeli gider SİLİNMEZ (önce bağlı tahsilat/ödeme kalıcı silinir). Fiş/makbuz no boşluğu kabul.
// Oturum/çerez bilmez: action (app/(yonetici)/silme-kalici-actions.ts) destek bağlamından adminId/siteId'yi verir.
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { BUGUN } from "@/lib/veri/daireler";
import { defterEsitle } from "@/lib/veri/borclandirma";
import { butunlukKontrol, yeniBozulanlar } from "@/lib/veri/butunluk";
import { iso, type Istemci } from "@/lib/veri/finans-ortak";
import { SIL_TABLO, SIL_TUR_AD, silTuruDogrula, type SilTuru } from "@/lib/veri/silme";
import { makbuzNoMetni, mahsupYenile } from "@/lib/veri/tahsilat";
import { veriSurumunuArtir } from "@/lib/veri/surum-onbellek";
import { hata, iz, nedenDogrula } from "@/lib/platform/eylem";
import { sirCoz } from "@/lib/platform/sir";
import { silmeOncesiYedek, sonYedekDosyasi } from "@/lib/platform/site-sil";
import { totpDogrula } from "@/lib/platform/totp";

export const YEDEK_ONEK = "kayit-silme";

// ---------------------------------------------------------------- devir
/** Tek yönlü: devirTarihi dolunca kalıcı silme kapanır, geri açılmaz. PlatformIzi + sitenin DenetimIzi'ne DEVIR yazılır. */
export async function siteyiDevret(adminId: string, g: { siteId: string; neden: unknown }, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const s = await tx.site.findUnique({ where: { id: String(g.siteId ?? "") }, select: { id: true, devirTarihi: true } });
    if (!s) return hata("Site bulunamadı.");
    if (s.devirTarihi) return hata("Site zaten yöneticiye devredilmiş (tek yönlü; geri alınamaz).");
    const k = await tx.site.updateMany({ where: { id: s.id, devirTarihi: null }, data: { devirTarihi: simdi } });
    if (k.count !== 1) return hata("Site zaten yöneticiye devredilmiş.");
    await iz(tx, adminId, "YONETICIYE_DEVIR", s.id, neden, { once: { devirTarihi: null }, sonra: { devirTarihi: simdi.toISOString() } }, { tablo: "Site", kayitId: s.id });
    return { devirTarihi: simdi.toISOString() };
  });
}

// ---------------------------------------------------------------- plan (kuru çalıştırma)
export interface KaliciPlan {
  tur: SilTuru;
  /** Kullanıcının birebir yazacağı onay metni (kayıt adı/numarası). */
  ad: string;
  sayimlar: { etiket: string; sayi: number }[];
  /** Silinemiyorsa neden (boşsa silinebilir). */
  engel?: string;
  ids: {
    odeme: string[]; mahsup: string[]; makbuz: string[]; fis: string[]; tahakkuk: string[]; gider: string[]; giderDagitim: string[]; giderOdeme: string[];
    hariciGelir: string[]; islem: string[]; duyuru: string[]; kisi: string[]; daireKisi: string[]; banka: string[]; cari: string[];
  };
  /** YENI'ye döndürülecek (silinmeyen) banka hareketleri. */
  bankaSifirla: string[];
  /** Çözülecek ödeme bildirimleri (odemeId/bankaHareketId bağı kaldırılır, BEKLIYOR'a döner). */
  bildirimCoz: string[];
  /** Paylı BORCLANDIRMA fişinden çıkarılacak satır çifti (tahakkuk bazlı). */
  fisPayCikar: { fisId: string; cariId: string; tutarKurus: number }[];
  /** Ad sıfırlanacak malik carileri (kişi silme). */
  cariAdSifirla: string[];
  daireIds: string[];
  /** DenetimIzi temizliği için silinen/etkilenen kayıtlar (tablo, id). */
  izHedefleri: { tablo: string; id: string }[];
}

const bos = (): KaliciPlan["ids"] => ({ odeme: [], mahsup: [], makbuz: [], fis: [], tahakkuk: [], gider: [], giderDagitim: [], giderOdeme: [], hariciGelir: [], islem: [], duyuru: [], kisi: [], daireKisi: [], banka: [], cari: [] });
const tekil = (a: string[]) => [...new Set(a.filter(Boolean))];

/** duzeltilenId zinciri (iki yönlü bağlı bileşen). */
async function zincir(basla: string[], ebeveyn: (ids: string[]) => Promise<{ id: string; duzeltilenId: string | null }[]>, cocuk: (ids: string[]) => Promise<{ id: string; duzeltilenId: string | null }[]>): Promise<string[]> {
  const set = new Set(basla);
  let kuyruk = [...basla];
  while (kuyruk.length) {
    const yeni: string[] = [];
    for (const r of await ebeveyn(kuyruk)) if (r.duzeltilenId && !set.has(r.duzeltilenId)) { set.add(r.duzeltilenId); yeni.push(r.duzeltilenId); }
    for (const r of await cocuk(kuyruk)) if (!set.has(r.id)) { set.add(r.id); yeni.push(r.id); }
    kuyruk = yeni;
  }
  return [...set];
}

/** Kaynak etiketli (kaynakTur/kaynakId) fişler + onların ters fişleri (tersiOlanFisId). `haric`: dokunulmayacak (paylı) fişler. */
async function fisToplama(c: Istemci, siteId: string, dogrudan: (string | null)[], kaynaklar: { tur: string; idler: string[] }[], haric: Set<string> = new Set()): Promise<string[]> {
  const set = new Set(dogrudan.filter((x): x is string => !!x));
  for (const k of kaynaklar) if (k.idler.length) for (const f of await c.yevmiyeFis.findMany({ where: { siteId, kaynakTur: k.tur, kaynakId: { in: k.idler } }, select: { id: true } })) set.add(f.id);
  let kuyruk = [...set];
  while (kuyruk.length) {
    const ters = await c.yevmiyeFis.findMany({ where: { siteId, tersiOlanFisId: { in: kuyruk } }, select: { id: true } });
    kuyruk = ters.map((t) => t.id).filter((id) => !set.has(id));
    for (const id of kuyruk) set.add(id);
  }
  for (const h of haric) set.delete(h);
  return [...set];
}

export async function kaliciPlan(c: Istemci | typeof db, siteId: string, turHam: unknown, id: string): Promise<KaliciPlan> {
  const tur = silTuruDogrula(turHam);
  const ids = bos();
  const plan: KaliciPlan = { tur, ad: "", sayimlar: [], ids, bankaSifirla: [], bildirimCoz: [], fisPayCikar: [], cariAdSifirla: [], daireIds: [], izHedefleri: [] };
  const cc = c as Istemci;
  const engel = (m: string) => { if (!plan.engel) plan.engel = m; };

  if (tur === "TAHSILAT") {
    const o = await cc.odeme.findFirst({ where: { id, siteId }, include: { daire: { include: { blok: true } } } });
    if (!o) return hata("Tahsilat bulunamadı.");
    ids.odeme = await zincir([o.id],
      (l) => cc.odeme.findMany({ where: { siteId, id: { in: l } }, select: { id: true, duzeltilenId: true } }),
      (l) => cc.odeme.findMany({ where: { siteId, duzeltilenId: { in: l } }, select: { id: true, duzeltilenId: true } }));
    const od = await cc.odeme.findMany({ where: { siteId, id: { in: ids.odeme } } });
    ids.mahsup = (await cc.mahsup.findMany({ where: { siteId, odemeId: { in: ids.odeme } }, select: { id: true } })).map((x) => x.id);
    const mk = await cc.makbuz.findMany({ where: { siteId, odemeId: { in: ids.odeme } } });
    ids.makbuz = mk.map((x) => x.id);
    ids.fis = await fisToplama(cc, siteId, od.map((x) => x.fisId), [{ tur: "Odeme", idler: ids.odeme }]);
    plan.bankaSifirla = tekil(od.map((x) => x.bankaHareketId ?? ""));
    plan.bildirimCoz = (await cc.odemeBildirimi.findMany({ where: { siteId, OR: [{ odemeId: { in: ids.odeme } }, ...(plan.bankaSifirla.length ? [{ bankaHareketId: { in: plan.bankaSifirla } }] : [])] }, select: { id: true } })).map((x) => x.id);
    plan.daireIds = tekil(od.map((x) => x.daireId));
    const m0 = mk.find((x) => x.odemeId === o.id);
    plan.ad = m0 ? makbuzNoMetni(m0.yil, m0.no) : daireKodu(o.daire.blok.ad, o.daire.no);
  } else if (tur === "HARICI_GELIR") {
    const h = await cc.hariciGelir.findFirst({ where: { id, siteId } });
    if (!h) return hata("Harici gelir kaydı bulunamadı.");
    ids.hariciGelir = [h.id];
    ids.fis = await fisToplama(cc, siteId, [h.fisId], [{ tur: "HariciGelir", idler: [h.id] }]);
    plan.ad = h.grup;
  } else if (tur === "GIDER_ODEME") {
    const o = await cc.giderOdeme.findFirst({ where: { id, siteId } });
    if (!o) return hata("Gider ödemesi bulunamadı.");
    ids.giderOdeme = await zincir([o.id],
      (l) => cc.giderOdeme.findMany({ where: { siteId, id: { in: l } }, select: { id: true, duzeltilenId: true } }),
      (l) => cc.giderOdeme.findMany({ where: { siteId, duzeltilenId: { in: l } }, select: { id: true, duzeltilenId: true } }));
    const od = await cc.giderOdeme.findMany({ where: { siteId, id: { in: ids.giderOdeme } } });
    ids.fis = await fisToplama(cc, siteId, od.map((x) => x.fisId), [{ tur: "GiderOdeme", idler: ids.giderOdeme }]);
    plan.bankaSifirla = tekil(od.map((x) => x.bankaHareketId ?? ""));
    const g = await cc.gider.findFirst({ where: { id: o.giderId, siteId }, select: { tedarikci: true } });
    plan.ad = g?.tedarikci ?? "Gider ödemesi";
  } else if (tur === "GIDER") {
    const g = await cc.gider.findFirst({ where: { id, siteId } });
    if (!g) return hata("Gider bulunamadı.");
    ids.gider = await zincir([g.id],
      (l) => cc.gider.findMany({ where: { siteId, id: { in: l } }, select: { id: true, duzeltilenId: true } }),
      (l) => cc.gider.findMany({ where: { siteId, duzeltilenId: { in: l } }, select: { id: true, duzeltilenId: true } }));
    const gl = await cc.gider.findMany({ where: { siteId, id: { in: ids.gider } } });
    if (await cc.giderOdeme.count({ where: { siteId, giderId: { in: ids.gider } } })) engel("Bu gidere ödeme kaydı bağlı; önce gider ödemesini kalıcı silin.");
    const tah = await cc.tahakkuk.findMany({ where: { siteId, giderId: { in: ids.gider } } });
    ids.tahakkuk = tah.map((t) => t.id);
    if (ids.tahakkuk.length && (await cc.mahsup.count({ where: { siteId, tahakkukId: { in: ids.tahakkuk } } }))) engel("Bu giderin dağıtım borçlarına ödeme mahsup edilmiş; önce ilgili tahsilatı kalıcı silin.");
    if (ids.tahakkuk.length && (await cc.cezaKarari.count({ where: { siteId, tahakkukId: { in: ids.tahakkuk } } }))) engel("Dağıtım borçlarından biri ceza kararına bağlı.");
    ids.giderDagitim = (await cc.giderDagitim.findMany({ where: { siteId, giderId: { in: ids.gider } }, select: { id: true } })).map((x) => x.id);
    ids.fis = await fisToplama(cc, siteId, [...gl.map((x) => x.fisId), ...tah.map((t) => t.fisId)], [{ tur: "Gider", idler: ids.gider }, { tur: "Tahakkuk", idler: ids.tahakkuk }]);
    plan.daireIds = tekil(tah.map((t) => t.daireId));
    plan.ad = g.tedarikci;
  } else if (tur === "TAHAKKUK" || tur === "BORCLANDIRMA") {
    let tah;
    if (tur === "TAHAKKUK") {
      const t = await cc.tahakkuk.findFirst({ where: { id, siteId }, include: { daire: { include: { blok: true } } } });
      if (!t) return hata("Borç satırı bulunamadı.");
      if (t.giderId) engel("Bu satır bir gider dağıtımından doğdu; giderin kendisini kalıcı silin.");
      ids.tahakkuk = await zincir([t.id],
        (l) => cc.tahakkuk.findMany({ where: { siteId, id: { in: l } }, select: { id: true, duzeltilenId: true } }),
        (l) => cc.tahakkuk.findMany({ where: { siteId, duzeltilenId: { in: l } }, select: { id: true, duzeltilenId: true } }));
      plan.ad = daireKodu(t.daire.blok.ad, t.daire.no);
    } else {
      const i = await cc.borclandirmaIslem.findFirst({ where: { id, siteId } });
      if (!i) return hata("Borçlandırma işlemi bulunamadı.");
      ids.islem = [i.id];
      ids.tahakkuk = (await cc.tahakkuk.findMany({ where: { siteId, islemId: i.id }, select: { id: true } })).map((x) => x.id);
      plan.ad = i.ad;
    }
    tah = await cc.tahakkuk.findMany({ where: { siteId, id: { in: ids.tahakkuk } } });
    if (await cc.mahsup.count({ where: { siteId, tahakkukId: { in: ids.tahakkuk } } })) engel("Bu borç satırına ödeme mahsup edilmiş; önce ilgili tahsilatı kalıcı silin.");
    if (await cc.cezaKarari.count({ where: { siteId, tahakkukId: { in: ids.tahakkuk } } })) engel("Bu borç satırı ceza kararına bağlı.");
    const islemler = tur === "BORCLANDIRMA" ? await cc.borclandirmaIslem.findMany({ where: { siteId, id: { in: ids.islem } } }) : [];
    // Fişler: tahakkuka özel (kaynak Tahakkuk) ya da tek-120 fişler tamamen; paylı BORCLANDIRMA fişi yalnız bu satırların çiftinden arındırılır.
    const tamFis = new Set<string>();
    const payli = new Set<string>();
    if (tur === "BORCLANDIRMA") for (const x of [...islemler.map((i) => i.fisId), ...islemler.map((i) => i.tersFisId)]) if (x) tamFis.add(x);
    for (const t of tah) {
      if (!t.fisId) continue;
      if (tur === "BORCLANDIRMA") { tamFis.add(t.fisId); continue; }
      const f = await cc.yevmiyeFis.findFirst({ where: { id: t.fisId, siteId }, include: { satirlar: true } });
      if (!f) continue;
      const borc120 = f.satirlar.filter((s) => s.hesapKod === "120");
      if ((f.kaynakTur === "Tahakkuk" && ids.tahakkuk.includes(f.kaynakId ?? "")) || borc120.length <= 1) tamFis.add(f.id);
      else {
        if (!t.cariId) { engel("Borç satırının carisi yok; paylı fişten çıkarılamaz."); continue; }
        payli.add(f.id);
        plan.fisPayCikar.push({ fisId: f.id, cariId: t.cariId, tutarKurus: t.tutarKurus });
      }
    }
    ids.fis = await fisToplama(cc, siteId, [...tamFis], [{ tur: "Tahakkuk", idler: ids.tahakkuk }, ...(tur === "BORCLANDIRMA" ? [{ tur: "BorclandirmaIslem", idler: ids.islem }] : [])], payli);
    ids.mahsup = [];
    plan.daireIds = tekil(tah.map((t) => t.daireId));
  } else if (tur === "BANKA_HAREKETI") {
    const h = await cc.bankaHareket.findFirst({ where: { id, siteId } });
    if (!h) return hata("Banka hareketi bulunamadı.");
    if ((await cc.odeme.count({ where: { siteId, bankaHareketId: h.id } })) || (await cc.giderOdeme.count({ where: { siteId, bankaHareketId: h.id } })) || (await cc.odemeBildirimi.count({ where: { siteId, bankaHareketId: h.id } })))
      engel("Bu hareket bir tahsilata/ödemeye/bildirime bağlı; önce onu kalıcı silin.");
    ids.banka = [h.id];
    plan.ad = iso(h.tarih);
  } else if (tur === "DUYURU") {
    const d = await cc.duyuru.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
    if (!d) return hata("Duyuru bulunamadı.");
    ids.duyuru = [d.id];
    plan.ad = d.baslik;
  } else if (tur === "KISI" || tur === "DAIRE_KISI") {
    let kisiId: string;
    if (tur === "KISI") {
      const k = await cc.kisi.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
      if (!k) return hata("Kişi bulunamadı.");
      kisiId = k.id; ids.kisi = [k.id]; plan.ad = k.ad;
      ids.daireKisi = (await cc.daireKisi.findMany({ where: { siteId, kisiId, silinmeZamani: undefined }, select: { id: true } })).map((x) => x.id);
    } else {
      const b = await cc.daireKisi.findFirst({ where: { id, siteId, silinmeZamani: undefined }, include: { kisi: true } });
      if (!b) return hata("Daire-kişi bağı bulunamadı.");
      kisiId = b.kisiId; ids.daireKisi = [b.id]; plan.ad = b.kisi.ad;
    }
    const cariler = await cc.cariHesap.findMany({ where: { siteId, kisiId, ...(tur === "DAIRE_KISI" ? { daireId: (await cc.daireKisi.findFirstOrThrow({ where: { id, siteId, silinmeZamani: undefined } })).daireId } : {}) } });
    const cid = cariler.map((x) => x.id);
    if (cid.length && ((await cc.yevmiyeSatir.count({ where: { siteId, cariId: { in: cid } } })) || (await cc.odeme.count({ where: { siteId, cariId: { in: cid } } })) || (await cc.tahakkuk.count({ where: { siteId, cariId: { in: cid } } }))))
      engel("Kişinin cari hesabında borç/ödeme hareketi var; önce o kayıtları kalıcı silin.");
    if (tur === "KISI" && (await cc.cagriTebligi.count({ where: { siteId, kisiId } }))) engel("Kişiye genel kurul çağrı tebliği kaydedilmiş.");
    plan.cariAdSifirla = cariler.filter((x) => x.tur === "UYE_MALIK").map((x) => x.id);
    ids.cari = cariler.filter((x) => x.tur === "UYE_KIRACI").map((x) => x.id);
  }

  // Sayımlar (kullanıcıya gösterilir)
  const fisSatir = ids.fis.length ? await cc.yevmiyeSatir.count({ where: { siteId, fisId: { in: ids.fis } } }) : 0;
  const sayim: [string, number][] = [
    ["Tahsilat", ids.odeme.length], ["Mahsup satırı", ids.mahsup.length], ["Makbuz", ids.makbuz.length], ["Muhasebe fişi", ids.fis.length], ["Fiş satırı", fisSatir],
    ["Borç satırı", ids.tahakkuk.length], ["Borçlandırma işlemi", ids.islem.length], ["Gider", ids.gider.length], ["Gider dağıtım satırı", ids.giderDagitim.length], ["Gider ödemesi", ids.giderOdeme.length],
    ["Harici gelir", ids.hariciGelir.length], ["Banka hareketi", ids.banka.length], ["Duyuru", ids.duyuru.length], ["Kişi", ids.kisi.length], ["Daire-kişi bağı", ids.daireKisi.length],
    ["Paylı fişten çıkarılacak satır çifti", plan.fisPayCikar.length], ["Eşleşmesi çözülecek banka hareketi", plan.bankaSifirla.length], ["Çözülecek ödeme bildirimi", plan.bildirimCoz.length],
  ];
  plan.sayimlar = sayim.filter(([, n]) => n > 0).map(([etiket, sayi]) => ({ etiket, sayi }));
  const izTablo = (tablo: string, l: string[]) => l.forEach((x) => plan.izHedefleri.push({ tablo, id: x }));
  izTablo("Odeme", ids.odeme); izTablo("Makbuz", ids.makbuz); izTablo("YevmiyeFis", ids.fis); izTablo("Tahakkuk", ids.tahakkuk); izTablo("Gider", ids.gider); izTablo("GiderOdeme", ids.giderOdeme);
  izTablo("HariciGelir", ids.hariciGelir); izTablo("BorclandirmaIslem", ids.islem); izTablo("BankaHareket", [...ids.banka, ...plan.bankaSifirla]); izTablo("Duyuru", ids.duyuru); izTablo("Kisi", ids.kisi); izTablo("DaireKisi", ids.daireKisi);
  izTablo("Mahsup", ids.mahsup); izTablo("GiderDagitim", ids.giderDagitim); izTablo("OdemeBildirimi", plan.bildirimCoz);
  return plan;
}

// ---------------------------------------------------------------- kuru çalıştırma (arayüz penceresi için)
export interface KaliciOnizleme { tur: SilTuru; turAd: string; ad: string; sayimlar: KaliciPlan["sayimlar"]; engel?: string }

/** Kalıcı silme koşulları: aktif platform yöneticisi + site var + devir öncesi. Aksi halde PlatformIslemHatasi. */
async function koşullar(adminId: string, siteId: string): Promise<{ ad: string }> {
  const a = await db.kullanici.findUnique({ where: { id: adminId }, select: { aktif: true, platformYonetici: { select: { aktif: true } } } });
  if (!a?.aktif || !a.platformYonetici?.aktif) return hata("Kalıcı silme yalnız platform yöneticisine açıktır.");
  const s = await db.site.findUnique({ where: { id: siteId }, select: { ad: true, devirTarihi: true } });
  if (!s) return hata("Site bulunamadı.");
  if (s.devirTarihi) return hata("Site yöneticiye devredilmiş; kalıcı silme kapalı (yalnız izli silme kullanılır).");
  return { ad: s.ad };
}

export async function kaliciSilOnizle(adminId: string, g: { siteId: string; tur: unknown; id: string }): Promise<KaliciOnizleme> {
  await koşullar(adminId, g.siteId);
  const p = await kaliciPlan(db, g.siteId, g.tur, String(g.id ?? ""));
  return { tur: p.tur, turAd: SIL_TUR_AD[p.tur], ad: p.ad, sayimlar: p.sayimlar, engel: p.engel };
}

// ---------------------------------------------------------------- TOTP (yeniden doğrulama) + basit deneme sınırı (bellekte; DB'ye iz yazılmaz)
const denemeler = new Map<string, { sayi: number; ilk: number }>();
const SINIR = 5, PENCERE_MS = 10 * 60_000;
export async function totpYenidenDogrula(adminId: string, kod: unknown, simdi = Date.now()): Promise<void> {
  const d = denemeler.get(adminId);
  if (d && simdi - d.ilk > PENCERE_MS) denemeler.delete(adminId);
  const cur = denemeler.get(adminId);
  if (cur && cur.sayi >= SINIR) return hata("Çok fazla hatalı doğrulama kodu; 10 dakika sonra tekrar deneyin.");
  const k = await db.kullanici.findUnique({ where: { id: adminId }, select: { platformYonetici: { select: { totpSir: true, aktif: true } } } });
  let sir: string | null = null;
  try { sir = sirCoz(k?.platformYonetici?.totpSir); } catch { sir = null; }
  const ok = !!sir && !!k?.platformYonetici?.aktif && totpDogrula(sir, typeof kod === "string" ? kod : "", simdi);
  if (!ok) {
    denemeler.set(adminId, { sayi: (cur?.sayi ?? 0) + 1, ilk: cur?.ilk ?? simdi });
    return hata("Doğrulama kodu hatalı.");
  }
  denemeler.delete(adminId);
}
/** Yalnız test: sayaç sıfırlama. */
export const _denemeleriSifirla = () => denemeler.clear();

// ---------------------------------------------------------------- silme
export interface KaliciSilSonuc { tur: SilTuru; sayimlar: KaliciPlan["sayimlar"]; yedekDosya: string; yedekYenidenKullanildi: boolean }

async function paylidanCikar(tx: Istemci, siteId: string, p: { fisId: string; cariId: string; tutarKurus: number }) {
  const satirlar = await tx.yevmiyeSatir.findMany({ where: { siteId, fisId: p.fisId }, orderBy: { sira: "asc" } });
  const pay = satirlar.find((s) => s.hesapKod === "120" && s.cariId === p.cariId && s.borcKurus === p.tutarKurus);
  const gelir = satirlar.find((s) => s.hesapKod !== "120" && s.alacakKurus >= p.tutarKurus);
  if (!pay || !gelir) throw new Error("Paylı fişte bu satırın çifti bulunamadı.");
  await tx.yevmiyeSatir.delete({ where: { id: pay.id } });
  if (gelir.alacakKurus === p.tutarKurus) await tx.yevmiyeSatir.delete({ where: { id: gelir.id } });
  else await tx.yevmiyeSatir.update({ where: { id: gelir.id }, data: { alacakKurus: gelir.alacakKurus - p.tutarKurus } });
}

export async function kaliciSil(adminId: string, g: { siteId: string; tur: unknown; id: string; onayMetni: unknown; totpKodu: unknown }, simdi = new Date()): Promise<KaliciSilSonuc> {
  await koşullar(adminId, g.siteId);
  await totpYenidenDogrula(adminId, g.totpKodu, simdi.getTime());
  const siteId = g.siteId;
  const onizle = await kaliciPlan(db, siteId, g.tur, String(g.id ?? ""));
  if (onizle.engel) return hata(onizle.engel);
  if (typeof g.onayMetni !== "string" || g.onayMetni !== onizle.ad) return hata("Onay için kayıt adını birebir yazın.");

  // Yedek: son 10 dk içinde alınmışsa yeniden alınmaz; alınamazsa silme yapılmaz.
  let yedekDosya = sonYedekDosyasi(siteId, YEDEK_ONEK, 10, simdi.getTime());
  const yenidenKullanildi = !!yedekDosya;
  if (!yedekDosya) {
    try { yedekDosya = await silmeOncesiYedek(siteId, YEDEK_ONEK); }
    catch (e) { console.error("[platform] kalıcı silme öncesi yedek başarısız", e instanceof Error ? e.message : e); return hata("Silme öncesi yedek alınamadı; kayıt silinmedi."); }
  }

  const bugun = BUGUN;
  const sonuc = await db.$transaction(async (tx) => {
    // Yarış: koşullar tx içinde yeniden doğrulanır.
    const s = await tx.site.findUnique({ where: { id: siteId }, select: { devirTarihi: true } });
    if (!s || s.devirTarihi) return hata("Site yöneticiye devredilmiş; kalıcı silme kapalı.");
    const p = await kaliciPlan(tx, siteId, g.tur, String(g.id));
    if (p.engel) return hata(p.engel);
    if (p.ad !== g.onayMetni) return hata("Kayıt değişti; onay metni eşleşmiyor.");
    const once = await butunlukKontrol(tx, siteId, bugun);
    const ids = p.ids;

    // 1) Bağları çöz (silinmeyen kayıtlar)
    if (p.bildirimCoz.length) await tx.odemeBildirimi.updateMany({ where: { id: { in: p.bildirimCoz } }, data: { odemeId: null, bankaHareketId: null, makbuzNo: null, durum: "BEKLIYOR", kararZamani: null, kararVeren: null, redNedeni: null } });
    if (p.bankaSifirla.length) await tx.bankaHareket.updateMany({ where: { id: { in: p.bankaSifirla } }, data: { durum: "YENI", oneriDaireId: null, guven: null, neden: null } });
    if (ids.gider.length) await tx.yukumlulukKaydi.updateMany({ where: { siteId, giderId: { in: ids.gider } }, data: { giderId: null } });
    for (const cid of p.cariAdSifirla) await tx.cariHesap.update({ where: { id: cid }, data: { ad: "Malik bilgisi girilmedi", kisiId: null } });

    // 2) Paylı fişlerden çift çıkar, sonra silinecek fişlerin satırları ve fişler
    for (const x of p.fisPayCikar) await paylidanCikar(tx, siteId, x);
    if (ids.fis.length) {
      await tx.yevmiyeSatir.deleteMany({ where: { siteId, fisId: { in: ids.fis } } });
      await tx.yevmiyeFis.deleteMany({ where: { siteId, id: { in: ids.fis } } });
    }
    // 3) Kayıtlar (alt tablo önce)
    if (ids.mahsup.length) await tx.mahsup.deleteMany({ where: { siteId, id: { in: ids.mahsup } } });
    if (ids.makbuz.length) await tx.makbuz.deleteMany({ where: { siteId, id: { in: ids.makbuz } } });
    if (ids.odeme.length) { await tx.mahsup.deleteMany({ where: { siteId, odemeId: { in: ids.odeme } } }); await tx.odeme.deleteMany({ where: { siteId, id: { in: ids.odeme } } }); }
    if (ids.giderOdeme.length) await tx.giderOdeme.deleteMany({ where: { siteId, id: { in: ids.giderOdeme } } });
    if (ids.hariciGelir.length) await tx.hariciGelir.deleteMany({ where: { siteId, id: { in: ids.hariciGelir } } });
    if (ids.tahakkuk.length) await tx.tahakkuk.deleteMany({ where: { siteId, id: { in: ids.tahakkuk } } });
    if (ids.giderDagitim.length) await tx.giderDagitim.deleteMany({ where: { siteId, id: { in: ids.giderDagitim } } });
    if (ids.gider.length) await tx.gider.deleteMany({ where: { siteId, id: { in: ids.gider } } });
    if (ids.islem.length) await tx.borclandirmaIslem.deleteMany({ where: { siteId, id: { in: ids.islem } } });
    if (ids.banka.length) await tx.bankaHareket.deleteMany({ where: { siteId, id: { in: ids.banka } } });
    if (ids.duyuru.length) await tx.duyuru.deleteMany({ where: { siteId, id: { in: ids.duyuru } } });
    if (ids.daireKisi.length) await tx.daireKisi.deleteMany({ where: { siteId, id: { in: ids.daireKisi } } });
    if (ids.cari.length) await tx.cariHesap.deleteMany({ where: { siteId, id: { in: ids.cari } } });
    if (ids.kisi.length) await tx.kisi.deleteMany({ where: { siteId, id: { in: ids.kisi } } });

    // 4) Bu kayıtların iz satırları (kayıt kendi geçmişiyle birlikte yok olur; bu işlem için YENİ iz yazılmaz)
    for (const tablo of new Set(p.izHedefleri.map((x) => x.tablo))) {
      const kayitIds = p.izHedefleri.filter((x) => x.tablo === tablo).map((x) => x.id);
      for (let i = 0; i < kayitIds.length; i += 500) await tx.denetimIzi.deleteMany({ where: { siteId, tablo, kayitId: { in: kayitIds.slice(i, i + 500) } } });
    }

    // 5) Defter/mahsup yeniden eşitlenir (daire bazlı; kaynak etiketi kayıt kimliği taşımaz)
    if (p.daireIds.length) {
      const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
      const kilit = ayar.kilitTarihi ? iso(ayar.kilitTarihi) : null;
      await mahsupYenile(tx, siteId, p.daireIds, ayar, bugun);
      for (const d of p.daireIds) await defterEsitle(tx, siteId, [d], bugun, d, ayar, kilit, "Duzenleme");
    }

    // 6) Bütünlük: sonradan YENİ bozulan kontrol varsa geri al
    const sonra = await butunlukKontrol(tx, siteId, bugun);
    const bozuk = yeniBozulanlar(once, sonra);
    if (bozuk.length) return hata(`Silme sonrası bütünlük kontrolü bozuldu (${bozuk.map((b) => b.kod).join(", ")}); işlem geri alındı, hiçbir şey silinmedi.`);
    return { tur: p.tur, sayimlar: p.sayimlar };
  }, { timeout: 120_000, maxWait: 30_000 });
  veriSurumunuArtir();
  return { ...sonuc, yedekDosya, yedekYenidenKullanildi: yenidenKullanildi };
}

export { SIL_TABLO };

/** Arayüz: bu istek destek modunda mı ve site devir öncesi mi? (Kalıcı sil düğmesi yalnız o zaman çizilir; asıl koruma kaliciSil içinde.) */
export async function kaliciSilAcikMi(): Promise<boolean> {
  try {
    const { destekBaglami } = await import("@/lib/platform/destek");
    const d = await destekBaglami();
    if (!d) return false;
    const s = await db.site.findUnique({ where: { id: d.siteId }, select: { devirTarihi: true } });
    return !!s && !s.devirTarihi;
  } catch { return false; }
}
