// YK-B (ONAY-24 2-A, ONAY-25 S-2/S-7): tahakkukun muhasebe fişi VADE tarihinde kesilir.
// Vadesi gelmemiş borçlandırma/fatura dağıtımı tahakkuk olarak durur (Yaklaşan); gelire ve 120'ye girmez. Vade günü gelince bu
// işlev fişi vade tarihli keser, DB mahsuplarını motorla eşitler (vadede avans otomatik mahsup, S-7) ve defteri eşitler.
// IDEMPOTENT: fişi olan tahakkuka dokunmaz; ikinci çalıştırma hiçbir şey yazmaz. Silme yok; her işlem DenetimIzi'ne yazılır.
// Tetikleyiciler: (1) istek anı (rapor/panel/daire listesi: `vadeFisleKosullu`), (2) günlük cron (`pilot.sh vade-fisle`, scripts/pilot-vade-fisle.ts).
import { borclandirmaFisi } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { defterEsitle } from "./borclandirma";
import { FinansHatasi, fisYaz, gun, iso, kilitGetir, yeniTx, type Istemci } from "./finans-ortak";
import { giderDagitimiFisleTx } from "./gider-yonetim";
import { mahsupYenile } from "./tahsilat";

export interface VadeFisSonuc {
  /** Kesilen fiş sayısı (işlem + gider grubu başına 1). */
  fisSayisi: number;
  tahakkukSayisi: number;
  toplamKurus: number;
  /** Mahsup/tazminat eşitleme için yazılan ek fiş sayısı. */
  ekFisSayisi: number;
}
const BOS: VadeFisSonuc = { fisSayisi: 0, tahakkukSayisi: 0, toplamKurus: 0, ekFisSayisi: 0 };

const BEKLEYEN_FILTRE = (siteId: string, bugun: string) => ({
  siteId, durum: "AKTIF" as const, fisId: null, vade: { lte: gun(bugun) }, OR: [{ islemId: { not: null } }, { giderId: { not: null } }],
});

/** Fişi kesilmeyi bekleyen (vadesi gelmiş, fişsiz) tahakkuk sayısı. Ucuz tek sorgu. */
export async function vadeBekleyenSayisi(c: Istemci | typeof db, siteId: string, bugun: string): Promise<number> {
  return c.tahakkuk.count({ where: BEKLEYEN_FILTRE(siteId, bugun) });
}

export async function vadeFisleTx(tx: Istemci, siteId: string, bugun: string, kullanici = "sistem"): Promise<VadeFisSonuc> {
  const bekleyen = await tx.tahakkuk.findMany({ where: BEKLEYEN_FILTRE(siteId, bugun), include: { kalem: true }, orderBy: [{ vade: "asc" }, { id: "asc" }] });
  if (!bekleyen.length) return { ...BOS };
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const kilit = await kilitGetir(tx, siteId);
  const sonuc: VadeFisSonuc = { ...BOS };

  // Fiş tarihi = vade; kilitli döneme düşüyorsa açık döneme (bugün) yazılır (ONAY-25 S-6: kilitli döneme geri yazma yok).
  const fisTarihi = (vade: string) => (kilit && vade < kilit ? bugun : vade);

  const islemGruplari = new Map<string, typeof bekleyen>();
  const giderGruplari = new Map<string, typeof bekleyen>();
  for (const t of bekleyen) {
    if (t.islemId) (islemGruplari.get(t.islemId) ?? islemGruplari.set(t.islemId, []).get(t.islemId)!).push(t);
    else if (t.giderId) (giderGruplari.get(t.giderId) ?? giderGruplari.set(t.giderId, []).get(t.giderId)!).push(t);
  }

  for (const [islemId, tah] of islemGruplari) {
    const islem = await tx.borclandirmaIslem.findFirst({ where: { id: islemId, siteId } });
    if (!islem || islem.durum !== "UYGULANDI") continue; // geri alınmış/taslak işlem fişlenmez
    // Aynı işlemin tüm payları aynı vadededir; yine de vade günlerine göre ayrı fiş (düzeltme ile vadesi değişen satır olabilir).
    const vadeler = new Map<string, typeof tah>();
    for (const t of tah) (vadeler.get(iso(t.vade)) ?? vadeler.set(iso(t.vade), []).get(iso(t.vade))!).push(t);
    for (const [vade, grup] of vadeler) {
      const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId: { in: grup.map((t) => t.daireId) }, tur: "UYE_MALIK" } });
      const paylar = grup.map((t) => ({ cariId: t.cariId ?? cariler.find((c) => c.daireId === t.daireId && !c.kapanis)?.id ?? cariler.find((c) => c.daireId === t.daireId)?.id ?? "", tutarKurus: t.tutarKurus }));
      if (paylar.some((p) => !p.cariId)) throw new FinansHatasi("Vadesi gelen tahakkukun carisi bulunamadı; fiş kesilemedi.");
      if (paylar.reduce((s, p) => s + p.tutarKurus, 0) <= 0) continue;
      const tarih = fisTarihi(vade);
      const fis = borclandirmaFisi({
        siteId, tarih, kalem: grup[0]!.kalem.kod, aciklama: `${grup[0]!.aciklama ?? islem.ad} (${islem.donem}) — vade günü fişi`, kaynakTur: "BorclandirmaIslem", kaynakId: islemId, paylar,
      });
      const y = await fisYaz(tx, siteId, fis, kilit);
      await tx.tahakkuk.updateMany({ where: { id: { in: grup.map((t) => t.id) }, fisId: null }, data: { fisId: y.id } });
      if (!islem.fisId) await tx.borclandirmaIslem.update({ where: { id: islemId }, data: { fisId: y.id } });
      await tx.denetimIzi.create({
        data: { siteId, tablo: "BorclandirmaIslem", kayitId: islemId, islem: "DUZELT", kullanici, onceki: JSON.stringify({ fisId: null }), sonraki: JSON.stringify({ fisNo: y.no, fisTarihi: tarih, vade, tahakkukSayisi: grup.length, toplamKurus: paylar.reduce((s, p) => s + p.tutarKurus, 0) }), neden: "Vade günü geldi: muhasebe fişi kesildi (YK-B)" },
      });
      const daireIds = [...new Set(grup.map((t) => t.daireId))];
      await mahsupYenile(tx, siteId, daireIds, ayarSatiri, bugun);
      sonuc.ekFisSayisi += await defterEsitle(tx, siteId, daireIds, bugun, islemId, ayarSatiri, kilit);
      sonuc.fisSayisi++; sonuc.tahakkukSayisi += grup.length; sonuc.toplamKurus += paylar.reduce((s, p) => s + p.tutarKurus, 0);
    }
  }

  for (const [giderId, tah] of giderGruplari) {
    const gider = await tx.gider.findFirst({ where: { id: giderId, siteId }, include: { kalem: true } });
    if (!gider || !gider.fisId || gider.durum !== "ONAYLI") continue; // fatura henüz muhasebeye bağlanmadıysa faturaDagitimiFisle yapar
    const vade = iso(tah[0]!.vade);
    const r = await giderDagitimiFisleTx(tx, siteId, {
      giderId, kalemKod: gider.kalem.kod, donem: gider.donem, tedAd: gider.tedarikci, tah, tarih: fisTarihi(vade), bugun, ayarSatiri, kilit,
    });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "Gider", kayitId: giderId, islem: "DUZELT", kullanici, onceki: JSON.stringify({ dagitimFisi: null }), sonraki: JSON.stringify({ fisNo: r.fisNo, vade, tahakkukSayisi: tah.length }), neden: "Vade günü geldi: fatura dağıtım fişi kesildi (YK-B)" },
    });
    sonuc.fisSayisi++; sonuc.tahakkukSayisi += tah.length; sonuc.toplamKurus += tah.reduce((s, t) => s + t.tutarKurus, 0); sonuc.ekFisSayisi += r.ek;
  }
  return sonuc;
}

/** Bir site için vadesi gelenleri fişler (kendi transaction'ı). Bekleyen yoksa yazma yapmaz. */
export async function vadesiGelenleriFisle(siteId: string, bugun: string, kullanici = "sistem"): Promise<VadeFisSonuc> {
  if (!(await vadeBekleyenSayisi(db, siteId, bugun))) return { ...BOS };
  return db.$transaction((tx) => vadeFisleTx(tx, siteId, bugun, kullanici), yeniTx);
}

/** Tüm siteler (günlük cron). Bir site hata verirse diğerleri sürer; hata metni sonuçta döner (kişisel veri yok). */
export async function vadesiGelenleriTumSitelerdeFisle(bugun: string): Promise<{ siteId: string; sonuc?: VadeFisSonuc; hata?: string }[]> {
  const siteler = await db.site.findMany({ select: { id: true } });
  const out: { siteId: string; sonuc?: VadeFisSonuc; hata?: string }[] = [];
  for (const s of siteler) {
    try { out.push({ siteId: s.id, sonuc: await vadesiGelenleriFisle(s.id, bugun) }); }
    catch (e) { out.push({ siteId: s.id, hata: (e as Error).message }); }
  }
  return out;
}

// Aynı süreçte eşzamanlı isteklerin üst üste yazmaması için tek uçuş (SQLite tek yazar; yarışan ikinci çağrı bekleyeni bulamaz zaten).
const uctaki = new Map<string, Promise<unknown>>();
/** İstek anı tetikleyici: bekleyen varsa fişler; hata ekranı bozmaz (cron yeniden dener). */
export async function vadeFisleKosullu(siteId: string, bugun: string): Promise<void> {
  try {
    const var_ = uctaki.get(siteId);
    if (var_) { await var_; return; }
    if (!(await vadeBekleyenSayisi(db, siteId, bugun))) return;
    const is = vadesiGelenleriFisle(siteId, bugun, "sistem (istek)");
    uctaki.set(siteId, is);
    try { await is; } finally { uctaki.delete(siteId); }
  } catch (e) {
    console.error(JSON.stringify({ seviye: "uyari", olay: "vade-fis-hata", mesaj: (e as Error).message }));
  }
}
