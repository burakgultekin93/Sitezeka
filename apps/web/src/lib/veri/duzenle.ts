// DZ-1: kayıt DÜZENLEME (gider, tahsilat, harici gelir). Kayıt silinmez kuralı korunur:
//  - Tutarı/tarihi/hesabı etkilemeyen alanlar (açıklama, belge no, vade, ödeme yöntemi, ödeyen sıfatı) DOĞRUDAN güncellenir + DenetimIzi (önceki/sonraki).
//  - Tutar, tarih, gider hesabı (grup), tedarikçi, daire, kasa, gelir türü değişirse: eski kayıt İPTAL + TERS fiş, yeni kayıt + fiş; TEK transaction;
//    DenetimIzi'nde ikisi "DUZELT" ile bağlanır (eski.kayitId -> sonraki.yeniId; yeni.duzeltilenId = eski). Kullanıcıya tek işlem gibi görünür.
//  - Kilitli/onaylı dönem (ONAY-25/26): ters + yeni fiş açık döneme yazılır (mevcut `fisTarihleri` yardımcısı); onaylı yıl kaydı uyarıyla yapılır, iz kalır (ONAY-27).
// Yeni hesap mantığı YOK: mevcut iptal/ters fiş/kayıt çekirdekleri (giderIptalTx, giderKaydetTx, tahsilatIptalTx, tahsilatTx, hariciGelirIptalTx, hariciGelirTx) kullanılır;
// bakiye tek kaynağı packages/hesap (bakiyeHesapla) — burada bakiye hesaplanmaz. Yetki ACTION katmanında (duzenle-actions.ts: kayit.iptal).
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { paraBicim } from "@/lib/format";
import { defterEsitle } from "./borclandirma";
import { BUGUN, siteGetir } from "./daireler";
import { fisTarihleri, onayliYillar } from "./duzeltme";
import { FinansHatasi, KULLANICI, gun, iso, kilitGetir, tarihDogrulaF, tutarDogrula, yeniTx, type Istemci } from "./finans-ortak";
import { ACIKLAMA_HATA, aciklamaGecerli, faturaDagitimiFisleTx, giderKaydetTx, yeniGirisGrubuDogrula } from "./gider-yonetim";
import { TUR_AD, hariciGelirIptalTx, hariciGelirTx, type HariciGelirTuru } from "./kasa";
import { giderIptalTx } from "./silme";
import { daireBaglami, tahsilatIptalTx, tahsilatTx, type OdemeYontemi, type OdeyenSifat } from "./tahsilat";
import { onizlemeSeti } from "./fatura";

const YONTEMLER: OdemeYontemi[] = ["NAKIT", "HAVALE_EFT", "KART", "CEK"];
const SIFATLAR: OdeyenSifat[] = ["MALIK", "KIRACI", "DIGER"];
const json = (v: unknown) => JSON.stringify(v);

/** Neden: para etkisi olan düzenlemede zorunlu (≥3), doğrudan alan düzenlemesinde isteğe bağlı. */
function nedenTemizle(v: unknown): string {
  const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (n.length > 300) throw new FinansHatasi("Neden en fazla 300 karakter olabilir.");
  return n;
}
function nedenZorunlu(n: string): string {
  if (n.length < 3) throw new FinansHatasi("Tutar, tarih ya da hesap değişiyor: neden yazmak zorunlu (en az 3 karakter). Kayıt silinmez; eski kayıt iptal edilip ters fişle düzeltilir.");
  return n;
}
function metinTemiz(v: unknown, ad: string, max: number): string {
  if (typeof v !== "string") throw new FinansHatasi(`${ad} metin olmalı.`);
  const m = v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (m.length > max) throw new FinansHatasi(`${ad} en fazla ${max} karakter olabilir.`);
  return m;
}
/** Onaylı (genel kurulda kabul edilmiş) yıla düşen kayıt için uyarı (ONAY-27: engel değil, iz + uyarı). */
async function onayliYilUyarisi(tx: Istemci, siteId: string, tarihler: string[]): Promise<string[]> {
  const yillar = await onayliYillar(tx, siteId);
  const y = [...new Set(tarihler.map((t) => Number(t.slice(0, 4))))].filter((x) => yillar.includes(x));
  return y.map((x) => `${x} yılı genel kurulda onaylanmış; düzeltme açık döneme yazıldı ve her değişiklik iz olarak kaydedildi.`);
}

// ================================================================ GİDER
export interface GiderDuzenleBilgi {
  giderId: string; tedarikciId: string; tedarikci: string; giderGrubuId: string; belgeNo: string | null; aciklama: string;
  tarih: string; vade: string | null; tutarKurus: number; odenenKurus: number; dagitimli: boolean; mahsupVar: boolean;
  /** Düzenlemeyi tümden engelleyen neden (silinmiş vb.); null = düzenlenebilir. */
  engel: string | null;
}

export async function giderDuzenleBilgi(giderId: string): Promise<GiderDuzenleBilgi> {
  const site = await siteGetir();
  const siteId = site.id;
  const g = await db.gider.findFirst({ where: { id: String(giderId ?? ""), siteId } });
  if (!g) throw new FinansHatasi("Gider bulunamadı.");
  const od = await db.giderOdeme.aggregate({ where: { siteId, giderId: g.id, durum: "AKTIF" }, _sum: { tutarKurus: true } });
  const tah = await db.tahakkuk.findMany({ where: { siteId, giderId: g.id, durum: "AKTIF" }, select: { id: true } });
  const dagitimSayi = await db.giderDagitim.count({ where: { siteId, giderId: g.id } });
  const mahsupVar = tah.length > 0 && (await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkukId: { in: tah.map((t) => t.id) } } })) > 0;
  let engel: string | null = null;
  if (g.durum === "IPTAL") engel = "Bu gider silinmiş; düzenlenemez (Silinenler panelinden geri alınabilir).";
  else if (g.durum !== "ONAYLI") engel = "Yalnız onaylı gider düzenlenir.";
  else if (!g.fisId || !g.tedarikciId || !g.giderGrubuId) engel = "Giderin muhasebe bağlantısı (fiş/tedarikçi/grup) eksik; düzenlenemez.";
  return {
    giderId: g.id, tedarikciId: g.tedarikciId ?? "", tedarikci: g.tedarikci, giderGrubuId: g.giderGrubuId ?? "", belgeNo: g.belgeNo, aciklama: g.aciklama,
    tarih: g.belgeTarihi ? iso(g.belgeTarihi) : `${g.donem}-01`, vade: g.sonOdeme ? iso(g.sonOdeme) : null, tutarKurus: g.tutarKurus, odenenKurus: od._sum.tutarKurus ?? 0,
    dagitimli: tah.length > 0 || dagitimSayi > 0, mahsupVar, engel,
  };
}

export interface GiderDuzenleGirdi {
  giderId: string;
  tutarKurus?: number; tarih?: string; vade?: string; belgeNo?: string | null; aciklama?: string; tedarikciId?: string; giderGrubuId?: string;
  neden?: string;
}
export interface GiderDuzenleSonuc { yontem: "DOGRUDAN" | "DUZELT"; giderId: string; yeniGiderId?: string; tersFisNo?: number; yeniFisNo?: number; mesaj: string; uyarilar: string[] }

export async function giderDuzenle(g: GiderDuzenleGirdi, bugun: string = BUGUN): Promise<GiderDuzenleSonuc> {
  if (!g || typeof g !== "object" || typeof g.giderId !== "string") throw new FinansHatasi("Düzenleme bilgisi eksik.");
  const site = await siteGetir();
  const siteId = site.id;
  const neden = nedenTemizle(g.neden);
  // Dağıtım seti transaction dışında okunur (SQLite tek yazar; fatura onayıyla aynı sıra). Tutar yeniyse yeni tutarla, değilse mevcutla.
  const g0 = await db.gider.findFirst({ where: { id: g.giderId, siteId } });
  if (!g0) throw new FinansHatasi("Gider bulunamadı.");
  const tutarYeni = g.tutarKurus === undefined ? g0.tutarKurus : tutarDogrula(g.tutarKurus);
  const dagitimli0 = (await db.giderDagitim.count({ where: { siteId, giderId: g0.id } })) + (await db.tahakkuk.count({ where: { siteId, giderId: g0.id, durum: "AKTIF" } })) > 0;
  const set = dagitimli0 ? await onizlemeSeti(tutarYeni) : null;

  return db.$transaction(async (tx): Promise<GiderDuzenleSonuc> => {
    const gd = await tx.gider.findFirst({ where: { id: g.giderId, siteId } });
    if (!gd) throw new FinansHatasi("Gider bulunamadı.");
    if (gd.durum === "IPTAL") throw new FinansHatasi("Bu gider silinmiş; düzenlenemez (Silinenler panelinden geri alınabilir).");
    if (gd.durum !== "ONAYLI") throw new FinansHatasi("Yalnız onaylı gider düzenlenir.");
    if (!gd.fisId || !gd.tedarikciId || !gd.giderGrubuId) throw new FinansHatasi("Giderin muhasebe bağlantısı (fiş/tedarikçi/grup) eksik; düzenlenemez.");
    const odenen = (await tx.giderOdeme.aggregate({ where: { siteId, giderId: gd.id, durum: "AKTIF" }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
    const tah = await tx.tahakkuk.findMany({ where: { siteId, giderId: gd.id, durum: "AKTIF" } });
    const dagitimli = tah.length > 0 || (await tx.giderDagitim.count({ where: { siteId, giderId: gd.id } })) > 0;

    const eski = {
      tutarKurus: gd.tutarKurus, tarih: gd.belgeTarihi ? iso(gd.belgeTarihi) : `${gd.donem}-01`, vade: gd.sonOdeme ? iso(gd.sonOdeme) : null,
      belgeNo: gd.belgeNo, aciklama: gd.aciklama.trim(), tedarikciId: gd.tedarikciId, giderGrubuId: gd.giderGrubuId,
    };
    const yeni = { ...eski };
    if (g.tutarKurus !== undefined) yeni.tutarKurus = tutarDogrula(g.tutarKurus);
    if (g.tarih !== undefined) yeni.tarih = tarihDogrulaF(g.tarih, "Belge tarihi");
    if (g.vade !== undefined) yeni.vade = tarihDogrulaF(g.vade, "Vade");
    if (g.belgeNo !== undefined) { const b = g.belgeNo === null ? "" : metinTemiz(g.belgeNo, "Belge no", 40); yeni.belgeNo = b || null; }
    if (g.aciklama !== undefined) { yeni.aciklama = metinTemiz(g.aciklama, "Açıklama", 200); if (!aciklamaGecerli(yeni.aciklama)) throw new FinansHatasi(ACIKLAMA_HATA); }
    if (g.tedarikciId !== undefined) yeni.tedarikciId = String(g.tedarikciId);
    if (g.giderGrubuId !== undefined) yeni.giderGrubuId = String(g.giderGrubuId);

    const para = yeni.tutarKurus !== eski.tutarKurus || yeni.tarih !== eski.tarih || yeni.tedarikciId !== eski.tedarikciId || yeni.giderGrubuId !== eski.giderGrubuId;
    const dogrudan = yeni.vade !== eski.vade || yeni.belgeNo !== eski.belgeNo || yeni.aciklama !== eski.aciklama;
    if (!para && !dogrudan) throw new FinansHatasi("Değişen bir alan yok.");
    if (dagitimli && yeni.tarih !== eski.tarih) throw new FinansHatasi("Daireye dağıtılmış faturada tarih (dönem) değiştirilemez; faturayı silip yeniden girin.");
    if (dagitimli && yeni.vade !== eski.vade) throw new FinansHatasi("Daireye dağıtılmış faturada vade, daire borçlarının vadesidir; değiştirilemez. Faturayı silip yeniden girin.");

    // belge no mükerrer denetimi (kendisi hariç)
    const tedId = yeni.tedarikciId!;
    if (yeni.belgeNo && (yeni.belgeNo !== eski.belgeNo || tedId !== eski.tedarikciId)) {
      if (await tx.gider.count({ where: { siteId, tedarikciId: tedId, belgeNo: yeni.belgeNo, durum: { not: "IPTAL" }, id: { not: gd.id } } }))
        throw new FinansHatasi(`${yeni.belgeNo} numaralı belge bu tedarikçi için zaten kayıtlı (mükerrer fatura engellendi).`);
    }

    // ---- DOĞRUDAN güncelleme: yalnız tutarı etkilemeyen alanlar
    if (!para) {
      await tx.gider.update({ where: { id: gd.id }, data: { belgeNo: yeni.belgeNo, aciklama: yeni.aciklama, sonOdeme: yeni.vade ? gun(yeni.vade) : gd.sonOdeme } });
      await tx.denetimIzi.create({
        data: {
          siteId, tablo: "Gider", kayitId: gd.id, islem: "DUZELT", kullanici: KULLANICI,
          onceki: json({ aciklama: eski.aciklama, belgeNo: eski.belgeNo, vade: eski.vade }), sonraki: json({ aciklama: yeni.aciklama, belgeNo: yeni.belgeNo, vade: yeni.vade, paraEtkisi: false }),
          neden: neden || "Gider bilgisi düzenlendi (tutar değişmedi)",
        },
      });
      return { yontem: "DOGRUDAN", giderId: gd.id, mesaj: `Gider güncellendi (${gd.tedarikci}). Tutar ve muhasebe fişi değişmedi.`, uyarilar: yeni.vade && yeni.tarih > yeni.vade ? ["Vade, belge tarihinden önce."] : [] };
    }

    // ---- PARA ETKİLİ: eski gider İPTAL + ters fiş, yeni gider + fiş (tek transaction)
    const n = nedenZorunlu(neden);
    if (yeni.tutarKurus < odenen) throw new FinansHatasi(`Tutar, bu gidere yapılmış ödemenin (${paraBicim(odenen)}) altına düşürülemez. Önce ilgili gider ödemesini silin, sonra tutarı düzenleyin.`);
    if (odenen > 0 && yeni.tedarikciId !== eski.tedarikciId) throw new FinansHatasi("Ödemesi yapılmış giderde tedarikçi değiştirilemez (ödeme eski tedarikçinin hesabına yazılmıştır). Önce gider ödemesini silin.");
    const grup = yeni.giderGrubuId !== eski.giderGrubuId ? await yeniGirisGrubuDogrula(tx, siteId, yeni.giderGrubuId!) : await tx.giderGrubu.findFirst({ where: { id: eski.giderGrubuId!, siteId } });
    if (!grup) throw new FinansHatasi("Gider grubu bulunamadı.");
    const kilit = await kilitGetir(tx, siteId);
    const fisTarihi = kilit && yeni.tarih < kilit ? kilit : yeni.tarih;
    const uyarilar: string[] = [];
    if (kilit && yeni.tarih < kilit) uyarilar.push(`Kilitli dönem (${kilit} öncesi): düzeltilmiş kayıt ${kilit} (açık dönemin ilk günü) tarihiyle yazıldı; kilitli dönem rakamları değişmedi.`);
    uyarilar.push(...(await onayliYilUyarisi(tx, siteId, [eski.tarih, yeni.tarih])));

    const iptal = await giderIptalTx(tx, siteId, gd.id, `Düzenleme: ${n}`, bugun, { odemeIzni: true }); // mahsup görmüş dağıtım burada engellenir (açık mesajla)

    let yeniGiderId: string;
    let yeniFisNo: number | undefined;
    if (!dagitimli) {
      const r = await giderKaydetTx(tx, siteId, {
        tedarikciId: tedId, giderGrubuId: grup.id, tutarKurus: yeni.tutarKurus, tarih: yeni.tarih, vade: yeni.vade ?? yeni.tarih, belgeNo: yeni.belgeNo ?? undefined, aciklama: yeni.aciklama,
      }, bugun, fisTarihi !== yeni.tarih ? fisTarihi : undefined);
      await tx.gider.update({ where: { id: r.giderId }, data: { duzeltilenId: gd.id, belgeDosya: gd.belgeDosya } });
      yeniGiderId = r.giderId; yeniFisNo = r.fisNo; uyarilar.push(...r.uyarilar);
    } else {
      const secim = set?.[gd.dagitimAnahtari];
      if (!secim) throw new FinansHatasi(set?.arsaPayiNeden ?? "Dağıtım hesaplanamadı; gider düzenlenemedi.");
      if (secim.satirlar.reduce((s, r) => s + r.payKurus, 0) !== yeni.tutarKurus) throw new FinansHatasi("Dağıtım toplamı gider tutarına eşit değil; işlem durduruldu.");
      // Yeniden dağıtım, faturanın ilk dağıtımıyla AYNI daire kapsamına yapılır; kapsam değişmişse (daire eklendi/çıktı) sessizce kaydırılmaz.
      const eskiKapsam = new Set((await tx.giderDagitim.findMany({ where: { siteId, giderId: gd.id }, select: { daireId: true } })).map((x) => x.daireId));
      if (eskiKapsam.size !== secim.satirlar.length || secim.satirlar.some((r) => !eskiKapsam.has(r.id)))
        throw new FinansHatasi("Faturanın dağıtıldığı daire kapsamı değişmiş (daire eklenmiş ya da çıkarılmış); dağıtım otomatik yenilenemez. Faturayı silip yeniden girin.");
      const ted = await tx.tedarikci.findFirst({ where: { id: tedId, siteId } });
      if (!ted) throw new FinansHatasi("Tedarikçi bulunamadı.");
      const kalem = grup.id === eski.giderGrubuId ? await tx.kalem.findFirstOrThrow({ where: { id: gd.kalemId, siteId } }) : (await tx.kalem.findFirst({ where: { siteId, kod: (grup.kalemKodu ?? "DIGER") as never } })) ?? (await tx.kalem.findFirstOrThrow({ where: { id: gd.kalemId, siteId } }));
      const vadeT = tah.map((t) => t.vade).sort((a, b) => a.getTime() - b.getTime())[0] ?? gd.sonOdeme ?? gun(bugun);
      const ng = await tx.gider.create({
        data: {
          siteId, kalemId: kalem.id, tedarikci: ted.ad, donem: gd.donem, tutarKurus: yeni.tutarKurus, sonOdeme: gd.sonOdeme, dagitimAnahtari: gd.dagitimAnahtari, durum: "ONAYLI",
          ocrGuven: gd.ocrGuven, belgeDosya: gd.belgeDosya, tedarikciId: ted.id, giderGrubuId: grup.id, belgeNo: yeni.belgeNo, belgeTarihi: gd.belgeTarihi, aciklama: yeni.aciklama, duzeltilenId: gd.id,
        },
      });
      for (const s of secim.satirlar) {
        await tx.giderDagitim.create({ data: { siteId, giderId: ng.id, daireId: s.id, tutarKurus: s.payKurus } });
        await tx.tahakkuk.create({
          data: { siteId, daireId: s.id, kalemId: kalem.id, donem: gd.donem, tutarKurus: s.payKurus, vade: vadeT, giderId: ng.id, aciklama: `${ted.ad} faturası (${gd.dagitimAnahtari === "ESIT" ? "eşit" : "arsa payı"} dağıtım)` },
        });
      }
      await tx.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: ng.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: json({ tedarikci: ted.ad, tutarKurus: yeni.tutarKurus, anahtar: gd.dagitimAnahtari, daireSayisi: secim.satirlar.length, duzeltilen: gd.id }), neden: `Gider düzenlendi: ${n}` } });
      const r = await faturaDagitimiFisleTx(tx, siteId, ng.id, bugun);
      yeniGiderId = ng.id; yeniFisNo = r.giderFisNo;
    }
    // Ödemeler yeni giderin altına taşınır (ödeme fişleri tedarikçi cari düzeyinde; tutardan bağımsız). Silinmiş ödemeler de taşınır ki "Geri al" yeni gideri bulsun.
    const tasinan = await tx.giderOdeme.updateMany({ where: { siteId, giderId: gd.id }, data: { giderId: yeniGiderId } });
    await tx.denetimIzi.create({
      data: {
        siteId, tablo: "Gider", kayitId: gd.id, islem: "DUZELT", kullanici: KULLANICI,
        onceki: json({ ...eski, durum: "ONAYLI" }),
        sonraki: json({ ...yeni, durum: "IPTAL", yeniGiderId, tersFisNo: iptal.tersFisNo ?? null, yeniFisNo: yeniFisNo ?? null, tasinanOdemeSayisi: tasinan.count, paraEtkisi: true }), neden: n,
      },
    });
    if (dagitimli) {
      const daireIds = [...new Set(tah.map((t) => t.daireId))];
      await defterEsitle(tx, siteId, daireIds, bugun, yeniGiderId, await tx.siteAyar.findUniqueOrThrow({ where: { siteId } }), kilit, "Gider");
    }
    return {
      yontem: "DUZELT", giderId: gd.id, yeniGiderId, tersFisNo: iptal.tersFisNo, yeniFisNo,
      mesaj: `Gider güncellendi (${gd.tedarikci} · ${paraBicim(yeni.tutarKurus)}). Eski kayıt iptal edildi (ters fiş ${iptal.tersFisNo ?? "-"}), yeni kayıt açıldı.`, uyarilar,
    };
  }, yeniTx);
}

// ---------------------------------------------------------------- tüm giderler (ödenmişler dahil)
export interface GiderSatiri {
  giderId: string; tedarikci: string; giderGrubu: string | null; anaGrup: string | null; belgeNo: string | null; aciklama: string; tarih: string; vade: string | null;
  tutarKurus: number; odenenKurus: number; kalanKurus: number; dagitimli: boolean; durum: "ODENDI" | "KISMI" | "ODENMEDI";
  /** DZ-2: tedarikçi cari kartına bağlantı ve "N daireye dağıtıldı" bağlantısı (yalnız gösterim). */
  tedarikciId?: string | null; dagitimAdet?: number;
}
export interface GiderDagitimSatiri { daireKod: string; tutarKurus: number }
/** DZ-2: dağıtımlı giderin daire payları (yalnız okuma; daire koduna göre doğal sıra). */
export async function giderDagitimListesi(giderId: string): Promise<GiderDagitimSatiri[]> {
  const site = await siteGetir();
  const l = await db.giderDagitim.findMany({ where: { siteId: site.id, giderId: String(giderId ?? "") }, include: { daire: { include: { blok: true } } } });
  return l.map((x) => ({ daireKod: daireKodu(x.daire.blok.ad, x.daire.no), tutarKurus: x.tutarKurus })).sort((a, b) => a.daireKod.localeCompare(b.daireKod, "tr", { numeric: true }));
}
/** Onaylı tüm giderler (ödenmiş olanlar dahil), yeniden eskiye; en çok 500. Düzenle/Sil simgelerinin çizildiği liste. */
export async function giderListesi(): Promise<GiderSatiri[]> {
  const site = await siteGetir();
  const siteId = site.id;
  const l = await db.gider.findMany({ where: { siteId, durum: "ONAYLI", tedarikciId: { not: null }, fisId: { not: null } }, orderBy: [{ olusturma: "desc" }, { id: "desc" }], take: 500 });
  const ids = l.map((x) => x.id);
  const od = await db.giderOdeme.groupBy({ by: ["giderId"], where: { siteId, durum: "AKTIF", giderId: { in: ids } }, _sum: { tutarKurus: true } });
  const odenen = new Map(od.map((x) => [x.giderId, x._sum.tutarKurus ?? 0]));
  const dag = new Map((await db.giderDagitim.groupBy({ by: ["giderId"], where: { siteId, giderId: { in: ids } }, _count: { _all: true } })).map((x) => [x.giderId, x._count._all]));
  const grup = await db.giderGrubu.findMany({ where: { siteId } });
  return l.map((x): GiderSatiri => {
    const o = odenen.get(x.id) ?? 0;
    const gr = grup.find((y) => y.id === x.giderGrubuId);
    return {
      giderId: x.id, tedarikci: x.tedarikci, giderGrubu: gr?.ad ?? null, anaGrup: gr?.ustGrupId ? grup.find((y) => y.id === gr.ustGrupId)?.ad ?? null : null, belgeNo: x.belgeNo, aciklama: x.aciklama,
      tarih: x.belgeTarihi ? iso(x.belgeTarihi) : `${x.donem}-01`, vade: x.sonOdeme ? iso(x.sonOdeme) : null, tutarKurus: x.tutarKurus, odenenKurus: o, kalanKurus: x.tutarKurus - o,
      dagitimli: dag.has(x.id), dagitimAdet: dag.get(x.id) ?? 0, tedarikciId: x.tedarikciId, durum: o <= 0 ? "ODENMEDI" : o >= x.tutarKurus ? "ODENDI" : "KISMI",
    };
  });
}

// ================================================================ TAHSİLAT
export interface TahsilatDuzenleGirdi { odemeId: string; tutarKurus?: number; tarih?: string; daireKod?: string; yontem?: OdemeYontemi; odeyenSifat?: OdeyenSifat; neden?: string }
export interface TahsilatDuzenleSonuc { yontem: "DOGRUDAN" | "DUZELT"; odemeId: string; yeniOdemeId?: string; yeniMakbuzNo?: string; tersFisNo?: number; mesaj: string; uyarilar: string[]; kalanBorcKurus?: number }

export async function tahsilatDuzenle(g: TahsilatDuzenleGirdi, bugun: string = BUGUN): Promise<TahsilatDuzenleSonuc> {
  if (!g || typeof g !== "object" || typeof g.odemeId !== "string") throw new FinansHatasi("Düzenleme bilgisi eksik.");
  const site = await siteGetir();
  const siteId = site.id;
  const neden = nedenTemizle(g.neden);
  return db.$transaction(async (tx): Promise<TahsilatDuzenleSonuc> => {
    const o = await tx.odeme.findFirst({ where: { id: g.odemeId, siteId }, include: { daire: { include: { blok: true } } } });
    if (!o) throw new FinansHatasi("Tahsilat bulunamadı.");
    if (o.durum !== "AKTIF") throw new FinansHatasi("İptal edilmiş (silinmiş) tahsilat düzenlenemez.");
    if (o.bankaHareketId) throw new FinansHatasi("Banka hareketinden gelen tahsilat buradan düzenlenemez; banka eşleştirme ekranından düzeltin.");
    if (!o.fisId || !o.cariId || !o.kasaHesapId) throw new FinansHatasi("Tahsilatın muhasebe bağlantısı (fiş/cari/kasa) eksik; düzenlenemez.");
    const kasa = await tx.kasaHesap.findFirst({ where: { id: o.kasaHesapId, siteId } });
    if (!kasa) throw new FinansHatasi("Kasa/banka hesabı bulunamadı.");
    const eskiKod = daireKodu(o.daire.blok.ad, o.daire.no);
    const eski = { tutarKurus: o.tutarKurus, tarih: iso(o.tarih), daireKod: eskiKod, yontem: o.yontem as OdemeYontemi, odeyenSifat: ((o.odeyenSifat as OdeyenSifat | null) ?? "MALIK") as OdeyenSifat };
    const yeni = { ...eski };
    if (g.tutarKurus !== undefined) yeni.tutarKurus = tutarDogrula(g.tutarKurus);
    if (g.tarih !== undefined) { yeni.tarih = tarihDogrulaF(g.tarih); if (yeni.tarih > bugun) throw new FinansHatasi(`İleri tarihli tahsilat girilemez (en geç ${bugun}).`); }
    if (g.yontem !== undefined) { if (!YONTEMLER.includes(g.yontem)) throw new FinansHatasi("Geçersiz ödeme yöntemi."); yeni.yontem = g.yontem; }
    if (g.odeyenSifat !== undefined) { if (!SIFATLAR.includes(g.odeyenSifat)) throw new FinansHatasi("Ödeyen sıfatı MALIK, KIRACI ya da DIGER olmalı."); yeni.odeyenSifat = g.odeyenSifat; }
    let hedefDaire: Awaited<ReturnType<typeof daireBaglami>> | null = null;
    if (g.daireKod !== undefined && String(g.daireKod).trim() && String(g.daireKod).trim() !== eskiKod) {
      hedefDaire = await daireBaglami(tx, siteId, { daireKod: String(g.daireKod) });
      if (hedefDaire.daireId !== o.daireId) yeni.daireKod = hedefDaire.daireKod; else hedefDaire = null;
    }
    if (kasa.tur === "KASA" && yeni.yontem !== "NAKIT") throw new FinansHatasi("Nakit kasaya yalnız nakit tahsilat girilir; havale/kart/çek için banka hesabında kayıtlı tahsilatı düzenleyin.");

    const para = yeni.tutarKurus !== eski.tutarKurus || yeni.tarih !== eski.tarih || yeni.daireKod !== eski.daireKod;
    const dogrudan = yeni.yontem !== eski.yontem || yeni.odeyenSifat !== eski.odeyenSifat;
    if (!para && !dogrudan) throw new FinansHatasi("Değişen bir alan yok.");

    if (!para) {
      await tx.odeme.update({ where: { id: o.id }, data: { yontem: yeni.yontem, odeyenSifat: yeni.odeyenSifat } });
      await tx.makbuz.updateMany({ where: { siteId, odemeId: o.id }, data: { yontem: yeni.yontem, odeyenSifat: yeni.odeyenSifat } });
      await tx.denetimIzi.create({
        data: {
          siteId, tablo: "Odeme", kayitId: o.id, islem: "DUZELT", kullanici: KULLANICI,
          onceki: json({ yontem: eski.yontem, odeyenSifat: eski.odeyenSifat }), sonraki: json({ yontem: yeni.yontem, odeyenSifat: yeni.odeyenSifat, paraEtkisi: false }),
          neden: neden || "Tahsilat bilgisi düzenlendi (tutar değişmedi)",
        },
      });
      return { yontem: "DOGRUDAN", odemeId: o.id, mesaj: `Tahsilat güncellendi (${eskiKod}). Tutar, makbuz no ve muhasebe fişi değişmedi.`, uyarilar: [] };
    }

    const n = nedenZorunlu(neden);
    const kilit = await kilitGetir(tx, siteId);
    const fis = await tx.yevmiyeFis.findFirst({ where: { id: o.fisId, siteId }, select: { tarih: true } });
    const ft = fisTarihleri(kilit, bugun, fis ? iso(fis.tarih) : eski.tarih, yeni.tarih);
    const uyarilar = [...ft.uyarilar, ...(await onayliYilUyarisi(tx, siteId, [eski.tarih, yeni.tarih]))];
    const gerekce = `Düzenleme: ${n}`;
    const iptal = await tahsilatIptalTx(tx, siteId, o.id, gerekce, bugun, ft.ters);
    const adina = (o.adinaOdenen as "MALIK" | "KIRACI" | null) ?? undefined;
    const r = await tahsilatTx(tx, siteId, {
      ...(hedefDaire ? { daireKod: hedefDaire.daireKod } : { cariId: o.cariId }), tutarKurus: yeni.tutarKurus, tarih: ft.yeni, kasaId: o.kasaHesapId, odeyenSifat: yeni.odeyenSifat, adinaOdenen: adina,
      yontem: yeni.yontem, aciklama: `Düzenleme (${iptal.makbuzNo ?? "makbuz"} yerine)`,
    }, bugun, { neden: gerekce });
    await tx.odeme.update({ where: { id: r.odemeId }, data: { duzeltilenId: o.id } });
    await tx.denetimIzi.create({
      data: {
        siteId, tablo: "Odeme", kayitId: o.id, islem: "DUZELT", kullanici: KULLANICI,
        onceki: json({ ...eski, durum: "AKTIF", makbuzNo: iptal.makbuzNo ?? null }),
        sonraki: json({ ...yeni, durum: "IPTAL", yeniOdemeId: r.odemeId, yeniMakbuzNo: r.makbuzNo, tersFisNo: iptal.tersFisNo, yeniFisNo: r.fisNo, paraEtkisi: true }), neden: n,
      },
    });
    return {
      yontem: "DUZELT", odemeId: o.id, yeniOdemeId: r.odemeId, yeniMakbuzNo: r.makbuzNo, tersFisNo: iptal.tersFisNo, uyarilar, kalanBorcKurus: r.kalanBorcKurus,
      mesaj: `Tahsilat güncellendi (${yeni.daireKod} · ${paraBicim(yeni.tutarKurus)}). Eski makbuz ${iptal.makbuzNo ?? ""} iptal edildi (ters fiş ${iptal.tersFisNo}); yeni makbuz ${r.makbuzNo}. Kalan borç ${paraBicim(r.kalanBorcKurus)}.`,
    };
  }, yeniTx);
}

// ================================================================ HARİCİ GELİR
export interface HariciGelirDuzenleGirdi { id: string; tutarKurus?: number; tarih?: string; kasaId?: string; tur?: HariciGelirTuru; aciklama?: string | null; neden?: string }
export interface HariciGelirDuzenleSonuc { yontem: "DOGRUDAN" | "DUZELT"; id: string; yeniId?: string; tersFisNo?: number; mesaj: string; uyarilar: string[] }

export async function hariciGelirDuzenle(g: HariciGelirDuzenleGirdi, bugun: string = BUGUN): Promise<HariciGelirDuzenleSonuc> {
  if (!g || typeof g !== "object" || typeof g.id !== "string") throw new FinansHatasi("Düzenleme bilgisi eksik.");
  const site = await siteGetir();
  const siteId = site.id;
  const neden = nedenTemizle(g.neden);
  return db.$transaction(async (tx): Promise<HariciGelirDuzenleSonuc> => {
    const h = await tx.hariciGelir.findFirst({ where: { id: g.id, siteId } });
    if (!h) throw new FinansHatasi("Harici gelir kaydı bulunamadı.");
    if (h.durum !== "AKTIF") throw new FinansHatasi("İptal edilmiş (silinmiş) kayıt düzenlenemez.");
    if (!h.fisId) throw new FinansHatasi("Kaydın muhasebe fişi yok; düzenlenemez.");
    const turKod = (Object.entries(TUR_AD).find(([, ad]) => ad === h.grup)?.[0] ?? "DIGER") as HariciGelirTuru;
    const eski = { tutarKurus: h.tutarKurus, tarih: iso(h.tarih), kasaId: h.kasaHesapId, tur: turKod, aciklama: h.aciklama ?? "" };
    const yeni = { ...eski };
    if (g.tutarKurus !== undefined) yeni.tutarKurus = tutarDogrula(g.tutarKurus);
    if (g.tarih !== undefined) { yeni.tarih = tarihDogrulaF(g.tarih); if (yeni.tarih > bugun) throw new FinansHatasi(`İleri tarihli gelir girilemez (en geç ${bugun}).`); }
    if (g.kasaId !== undefined) yeni.kasaId = String(g.kasaId);
    if (g.tur !== undefined) { if (!(g.tur in TUR_AD)) throw new FinansHatasi("Gelir türü KIRA, REKLAM, FAIZ ya da DIGER olmalı."); yeni.tur = g.tur; }
    if (g.aciklama !== undefined) yeni.aciklama = g.aciklama === null ? "" : metinTemiz(g.aciklama, "Açıklama", 200);
    const para = yeni.tutarKurus !== eski.tutarKurus || yeni.tarih !== eski.tarih || yeni.kasaId !== eski.kasaId || yeni.tur !== eski.tur;
    const dogrudan = yeni.aciklama !== eski.aciklama;
    if (!para && !dogrudan) throw new FinansHatasi("Değişen bir alan yok.");
    if (!para) {
      await tx.hariciGelir.update({ where: { id: h.id }, data: { aciklama: yeni.aciklama || null } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "HariciGelir", kayitId: h.id, islem: "DUZELT", kullanici: KULLANICI, onceki: json({ aciklama: eski.aciklama }), sonraki: json({ aciklama: yeni.aciklama, paraEtkisi: false }), neden: neden || "Gelir açıklaması düzenlendi (tutar değişmedi)" } });
      return { yontem: "DOGRUDAN", id: h.id, mesaj: "Gelir kaydı güncellendi. Tutar ve muhasebe fişi değişmedi.", uyarilar: [] };
    }
    const n = nedenZorunlu(neden);
    const kilit = await kilitGetir(tx, siteId);
    const fis = await tx.yevmiyeFis.findFirst({ where: { id: h.fisId, siteId }, select: { tarih: true } });
    const ft = fisTarihleri(kilit, bugun, fis ? iso(fis.tarih) : eski.tarih, yeni.tarih);
    const uyarilar = [...ft.uyarilar, ...(await onayliYilUyarisi(tx, siteId, [eski.tarih, yeni.tarih]))];
    const iptal = await hariciGelirIptalTx(tx, siteId, h.id, `Düzenleme: ${n}`, bugun, ft.ters);
    const r = await hariciGelirTx(tx, siteId, { tur: yeni.tur, tutarKurus: yeni.tutarKurus, kasaId: yeni.kasaId, tarih: ft.yeni, aciklama: yeni.aciklama || undefined });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "HariciGelir", kayitId: h.id, islem: "DUZELT", kullanici: KULLANICI, onceki: json({ ...eski, durum: "AKTIF" }), sonraki: json({ ...yeni, durum: "IPTAL", yeniHariciGelirId: r.hariciGelirId, tersFisNo: iptal.tersFisNo, yeniFisNo: r.fisNo, paraEtkisi: true }), neden: n },
    });
    return { yontem: "DUZELT", id: h.id, yeniId: r.hariciGelirId, tersFisNo: iptal.tersFisNo, uyarilar, mesaj: `Gelir kaydı güncellendi (${paraBicim(yeni.tutarKurus)}). Eski kayıt iptal edildi (ters fiş ${iptal.tersFisNo}), yeni kayıt açıldı.` };
  }, yeniTx);
}
