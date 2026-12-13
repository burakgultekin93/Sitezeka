// SIL-1 (ONAY-77): site yöneticisi için İZLİ ve GERİ ALINABİLİR silme. Kayıt silinmez kuralı bozulmaz:
//  - para kayıtları: İPTAL damgası + ters fiş (ONAY-25: ters fiş açık döneme), DenetimIzi (kim, ne zaman, neden, önceki/sonraki);
//  - para olmayan kayıtlar (banka hareketi, duyuru, kişi, daire-kişi bağı): durum/silinmeZamani alanı + DenetimIzi.
// "Geri al" = orijinal bilgileriyle YENİ kayıt (ters fişin tersi yerine yeni fiş); orijinal İPTAL kalır, iz zinciri DenetimIzi
// `GERI_ALINDI` (kayitId = silinen kayıt, sonraki = yeni kayıt) ile bağlanır. Bakiye hesabı yok: bakiye tek kaynağı packages/hesap bakiyeHesapla.
// Yetki ACTION katmanında (silme-actions.ts: kayit.iptal); burada iş kuralı. Neden ZORUNLU (en az 3 karakter).
import { borclandirmaFisi, tersFis, type Fis } from "@sitezeka/muhasebe";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { BorclandirmaHatasi, borclandirmaGeriAl, borclandirmaTekrarUygula, defterEsitle } from "./borclandirma";
import { fisDonustur } from "./cari";
import { BUGUN, siteGetir } from "./daireler";
import { FinansHatasi, KULLANICI, fisYaz, gun, iso, kilitGetir, yeniTx, type Istemci } from "./finans-ortak";
import { faturaDagitimiFisleTx, giderKaydetTx, giderOdeTx, giderOdemeIptal } from "./gider-yonetim";
import { TUR_AD, hariciGelirIptal, hariciGelirTx, type HariciGelirTuru } from "./kasa";
import { mahsupYenile, tahsilatIptal, tahsilatTx, type OdemeYontemi, type OdeyenSifat } from "./tahsilat";
import { paraBicim } from "@/lib/format";

export const SIL_TURLERI = ["TAHSILAT", "HARICI_GELIR", "GIDER_ODEME", "GIDER", "TAHAKKUK", "BORCLANDIRMA", "BANKA_HAREKETI", "DUYURU", "KISI", "DAIRE_KISI"] as const;
export type SilTuru = (typeof SIL_TURLERI)[number];
export const SIL_TUR_AD: Record<SilTuru, string> = {
  TAHSILAT: "Tahsilat", HARICI_GELIR: "Harici gelir", GIDER_ODEME: "Gider ödemesi", GIDER: "Gider", TAHAKKUK: "Borç satırı", BORCLANDIRMA: "Borçlandırma",
  BANKA_HAREKETI: "Banka hareketi", DUYURU: "Duyuru", KISI: "Kişi", DAIRE_KISI: "Daire-kişi bağı",
};
/** DenetimIzi.tablo karşılığı. */
export const SIL_TABLO: Record<SilTuru, string> = {
  TAHSILAT: "Odeme", HARICI_GELIR: "HariciGelir", GIDER_ODEME: "GiderOdeme", GIDER: "Gider", TAHAKKUK: "Tahakkuk", BORCLANDIRMA: "BorclandirmaIslem",
  BANKA_HAREKETI: "BankaHareket", DUYURU: "Duyuru", KISI: "Kisi", DAIRE_KISI: "DaireKisi",
};

export interface SilSonuc { tur: SilTuru; id: string; mesaj: string; yeniId?: string; tersFisNo?: number }

export function silTuruDogrula(t: unknown): SilTuru {
  if (typeof t !== "string" || !(SIL_TURLERI as readonly string[]).includes(t)) throw new FinansHatasi("Kayıt türü geçersiz.");
  return t as SilTuru;
}
export function nedenDogrula(v: unknown): string {
  const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (n.length < 3) throw new FinansHatasi("Neden yazmak zorunlu (en az 3 karakter).");
  if (n.length > 300) throw new FinansHatasi("Neden en fazla 300 karakter olabilir.");
  return n;
}
const json = (v: unknown) => JSON.stringify(v);

/** Ters fişin tarihi: bugün; dönem kilidi bugünden ilerideyse kilit tarihi (ONAY-25: kilitli döneme yazılmaz). */
const tersTarihi = (kilit: string | null, bugun: string) => (kilit && kilit > bugun ? kilit : bugun);
/** Geri alınan kaydın tarihi: kilitli döneme düşüyorsa açık dönemin ilk günü (kilit tarihi). */
const acikTarih = (tarih: string, kilit: string | null) => (kilit && tarih < kilit ? kilit : tarih);

async function geriAlinmisMi(tx: Istemci, siteId: string, tablo: string, kayitId: string): Promise<boolean> {
  return (await tx.denetimIzi.count({ where: { siteId, tablo, kayitId, islem: "GERI_ALINDI" } })) > 0;
}
async function geriAlIzi(tx: Istemci, siteId: string, tablo: string, kayitId: string, onceki: unknown, sonraki: unknown, neden: string) {
  await tx.denetimIzi.create({ data: { siteId, tablo, kayitId, islem: "GERI_ALINDI", kullanici: KULLANICI, onceki: json(onceki), sonraki: json(sonraki), neden } });
}
async function siteIdGetir(): Promise<string> { return (await siteGetir()).id; }

/** Daire-cari hareket kontrolü: carilerde fiş satırı, ödeme ya da tahakkuk var mı. */
async function cariHareketiVar(tx: Istemci, siteId: string, cariIds: string[]): Promise<boolean> {
  if (!cariIds.length) return false;
  if (await tx.yevmiyeSatir.count({ where: { siteId, cariId: { in: cariIds } } })) return true;
  if (await tx.odeme.count({ where: { siteId, cariId: { in: cariIds } } })) return true;
  if (await tx.tahakkuk.count({ where: { siteId, cariId: { in: cariIds } } })) return true;
  return false;
}

// ---------------------------------------------------------------- tahakkuk fişi (tek satır payı) ters
/** Tahakkukun BORCLANDIRMA fişindeki payını ters çevirir (fiş tek satırlıysa tam ters; paylıysa kısmi ters, diğer daireler AKTIF kalır). */
async function tahakkukFisiTers(tx: Istemci, siteId: string, t: { id: string; fisId: string | null; cariId: string | null; tutarKurus: number }, neden: string, tarih: string, kilit: string | null): Promise<{ no: number } | null> {
  if (!t.fisId) return null;
  const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: t.fisId, siteId }, include: { satirlar: true } });
  if (!fisRow) throw new FinansHatasi("Borç fişi bulunamadı.");
  if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Borç fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
  const orijinal = fisDonustur(fisRow);
  const borcSatiri = orijinal.satirlar.filter((s) => s.hesapKod === "120");
  let ters: Fis;
  if (borcSatiri.length === 1) {
    ters = tersFis(orijinal, neden, tarih, { kilitTarihi: kilit }).ters;
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
  } else {
    const pay = borcSatiri.find((s) => s.cariId === t.cariId && s.borcKurus === t.tutarKurus);
    const gelir = orijinal.satirlar.find((s) => s.hesapKod !== "120" && s.alacakKurus >= t.tutarKurus);
    if (!pay || !gelir) throw new FinansHatasi("Borçlandırma fişinde bu satırın payı bulunamadı; silinemez.");
    ters = {
      siteId, tarih, tur: "TERS", durum: "TERS", tersiOlanFisId: orijinal.id, kaynakTur: "Tahakkuk", kaynakId: t.id,
      aciklama: `Fiş #${orijinal.no} kısmi ters kaydı (borç satırı silme) — ${neden}`,
      satirlar: [{ ...pay, borcKurus: 0, alacakKurus: pay.borcKurus }, { ...gelir, borcKurus: t.tutarKurus, alacakKurus: 0 }],
    };
  }
  ters.kaynakTur = "Tahakkuk"; ters.kaynakId = t.id; ters.siteId = siteId;
  const y = await fisYaz(tx, siteId, ters, kilit);
  return { no: y.no };
}

// ---------------------------------------------------------------- TAHAKKUK
export async function tahakkukSil(id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const t = await tx.tahakkuk.findFirst({ where: { id, siteId }, include: { kalem: true, ceza: true, daire: { include: { blok: true } } } });
    if (!t) throw new FinansHatasi("Borç satırı bulunamadı.");
    if (t.durum === "IPTAL") throw new FinansHatasi("Bu borç satırı zaten silinmiş.");
    if (t.giderId) throw new FinansHatasi("Bu satır bir gider (fatura) dağıtımından doğdu; giderin kendisini silin.");
    if (t.kalem.kod === "DEVIR") throw new FinansHatasi("Bu satır açılış (devir) borcudur; tek tek silinmez. Düzeltme için açılış aktarımı geri alınır (ters fişle).");
    if (t.ceza) throw new FinansHatasi("Bu satır bir ceza kararına bağlı; ihlal ekranından işlem yapın.");
    if (await tx.mahsup.count({ where: { siteId, tahakkukId: t.id, durum: "AKTIF" } })) throw new FinansHatasi("Bu borç satırına ödeme mahsup edilmiş; önce ilgili tahsilatı silin, sonra bu satırı silin.");
    const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = await kilitGetir(tx, siteId);
    const ters = await tahakkukFisiTers(tx, siteId, t, n, tersTarihi(kilit, bugun), kilit);
    await tx.tahakkuk.update({ where: { id: t.id }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: "AKTIF", tutarKurus: t.tutarKurus, kalem: t.kalem.kod, donem: t.donem }), sonraki: json({ durum: "IPTAL", tersFisNo: ters?.no ?? null }), neden: n } });
    await mahsupYenile(tx, siteId, [t.daireId], ayar, bugun);
    await defterEsitle(tx, siteId, [t.daireId], bugun, t.id, ayar, kilit, "Tahakkuk");
    return { tur: "TAHAKKUK" as const, id, tersFisNo: ters?.no, mesaj: `${daireKodu(t.daire.blok.ad, t.daire.no)} ${t.kalem.kod} ${t.donem} borcu (${paraBicim(t.tutarKurus)}) silindi.` };
  }, yeniTx);
}

export async function tahakkukGeriAl(id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const t = await tx.tahakkuk.findFirst({ where: { id, siteId }, include: { kalem: true, duzeltme: true, daire: { include: { blok: true } } } });
    if (!t) throw new FinansHatasi("Borç satırı bulunamadı.");
    if (t.durum !== "IPTAL") throw new FinansHatasi("Bu borç satırı silinmiş değil.");
    if (t.giderId) throw new FinansHatasi("Gider dağıtımından doğan satır giderle birlikte geri alınır.");
    if (t.duzeltme || (await geriAlinmisMi(tx, siteId, "Tahakkuk", id))) throw new FinansHatasi("Bu borç satırı zaten geri alınmış ya da düzeltilmiş.");
    if (t.islemId) {
      const islem = await tx.borclandirmaIslem.findFirst({ where: { id: t.islemId, siteId } });
      if (!islem || islem.durum !== "UYGULANDI") throw new FinansHatasi("Bağlı borçlandırma işlemi geri alınmış; önce borçlandırmayı geri getirin.");
    }
    const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = await kilitGetir(tx, siteId);
    const eskiFis = t.fisId ? await tx.yevmiyeFis.findFirst({ where: { id: t.fisId, siteId }, select: { tarih: true } }) : null;
    let fisId: string | null = null;
    let fisNo: number | null = null;
    if (t.fisId) {
      if (!t.cariId) throw new FinansHatasi("Borç satırının carisi yok; geri alınamaz.");
      const fis = borclandirmaFisi({
        siteId, tarih: acikTarih(eskiFis ? iso(eskiFis.tarih) : bugun, kilit), kalem: t.kalem.kod, aciklama: `${t.aciklama ?? t.kalem.kod} (${t.donem}) — silme geri alındı`,
        kaynakTur: "Tahakkuk", kaynakId: t.id, paylar: [{ cariId: t.cariId, tutarKurus: t.tutarKurus }],
      });
      const y = await fisYaz(tx, siteId, fis, kilit);
      fisId = y.id; fisNo = y.no;
    }
    const yeni = await tx.tahakkuk.create({
      data: { siteId, daireId: t.daireId, kalemId: t.kalemId, donem: t.donem, tutarKurus: t.tutarKurus, vade: t.vade, cariId: t.cariId, islemId: t.islemId, fisId, aciklama: t.aciklama, duzeltilenId: t.id },
    });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: yeni.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: json({ tutarKurus: t.tutarKurus, kalem: t.kalem.kod, donem: t.donem, fisNo }), neden: `Silinen borç satırı geri alındı: ${n}` } });
    await geriAlIzi(tx, siteId, "Tahakkuk", id, { durum: "IPTAL" }, { yeniTahakkukId: yeni.id, fisNo }, n);
    if (!fisId) await (await import("./vade-fis")).vadeFisleTx(tx, siteId, bugun, "sistem (geri al)");
    await mahsupYenile(tx, siteId, [t.daireId], ayar, bugun);
    await defterEsitle(tx, siteId, [t.daireId], bugun, yeni.id, ayar, kilit, "Tahakkuk");
    return { tur: "TAHAKKUK" as const, id, yeniId: yeni.id, mesaj: `${daireKodu(t.daire.blok.ad, t.daire.no)} ${t.kalem.kod} ${t.donem} borcu geri alındı.` };
  }, yeniTx);
}

// ---------------------------------------------------------------- GIDER
export async function giderSil(id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction((tx) => giderIptalTx(tx, siteId, id, n, bugun), yeniTx);
}

/**
 * giderSil gövdesi (açık transaction). DZ-1: gider düzenleme (ters + yeni) aynı yolu kullanır; `odemeIzni` yalnız düzenlemede true
 * (ödemeler yeni giderin altına taşınır). Silmede ödemeli gider yine reddedilir.
 */
export async function giderIptalTx(tx: Istemci, siteId: string, id: string, n: string, bugun: string, sec: { odemeIzni?: boolean } = {}): Promise<SilSonuc> {
  {
    const g = await tx.gider.findFirst({ where: { id, siteId } });
    if (!g) throw new FinansHatasi("Gider bulunamadı.");
    if (g.durum === "IPTAL") throw new FinansHatasi("Bu gider zaten silinmiş.");
    if (g.durum !== "ONAYLI") throw new FinansHatasi("Yalnız onaylı gider silinir (taslak fatura onaylanmadan muhasebeye girmez).");
    if (!sec.odemeIzni && (await tx.giderOdeme.count({ where: { siteId, giderId: g.id, durum: "AKTIF" } }))) throw new FinansHatasi("Bu gidere ödeme yapılmış; önce gider ödemesini silin, sonra gideri silin.");
    const tah = await tx.tahakkuk.findMany({ where: { siteId, giderId: g.id, durum: "AKTIF" } });
    if (tah.length && (await tx.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkukId: { in: tah.map((t) => t.id) } } })))
      throw new FinansHatasi("Bu giderin daire dağıtımına ödeme mahsup edilmiş; önce ilgili tahsilatları silin, sonra gideri silin.");
    const ayar = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = await kilitGetir(tx, siteId);
    const tarih = tersTarihi(kilit, bugun);
    const tersNolari: number[] = [];
    const ters = async (fisId: string | null, kaynakId: string, beklenenKaynak: string) => {
      if (!fisId) return;
      const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: fisId, siteId }, include: { satirlar: true } });
      if (!fisRow) throw new FinansHatasi("Gider fişi bulunamadı.");
      if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Fiş zaten ters edilmiş (durum: ${fisRow.durum}).`);
      if (fisRow.kaynakTur !== beklenenKaynak || fisRow.kaynakId !== kaynakId) throw new FinansHatasi("Gider dağıtım fişi başka kayıtlarla paylaşılıyor; otomatik silinemez.");
      const tf = tersFis(fisDonustur(fisRow), n, tarih, { kilitTarihi: kilit }).ters;
      tf.kaynakTur = fisRow.kaynakTur ?? beklenenKaynak; tf.kaynakId = kaynakId; tf.siteId = siteId;
      const y = await fisYaz(tx, siteId, tf, kilit);
      await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
      tersNolari.push(y.no);
    };
    for (const fisId of new Set(tah.map((t) => t.fisId).filter((x): x is string => !!x))) await ters(fisId, g.id, "Gider"); // dağıtım (BORCLANDIRMA) fişleri
    await ters(g.fisId, g.id, "Gider"); // gider (GIDER_TAHAKKUK) fişi
    if (tah.length) await tx.tahakkuk.updateMany({ where: { id: { in: tah.map((t) => t.id) } }, data: { durum: "IPTAL" } });
    await tx.gider.update({ where: { id: g.id }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.createMany({
      data: [
        { siteId, tablo: "Gider", kayitId: g.id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: "ONAYLI", tutarKurus: g.tutarKurus, tedarikci: g.tedarikci }), sonraki: json({ durum: "IPTAL", tersFisNolari: tersNolari, tahakkukSayisi: tah.length }), neden: n },
        ...tah.map((t) => ({ siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: "AKTIF", tutarKurus: t.tutarKurus }), sonraki: json({ durum: "IPTAL", giderId: g.id }), neden: `Gider silindi: ${n}` })),
      ],
    });
    const daireIds = [...new Set(tah.map((t) => t.daireId))];
    if (daireIds.length) {
      await mahsupYenile(tx, siteId, daireIds, ayar, bugun);
      await defterEsitle(tx, siteId, daireIds, bugun, g.id, ayar, kilit, "Gider");
    }
    return { tur: "GIDER" as const, id, tersFisNo: tersNolari[tersNolari.length - 1], mesaj: `${g.tedarikci} gideri (${paraBicim(g.tutarKurus)}) silindi.` };
  }
}

export async function giderGeriAl(id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const g = await tx.gider.findFirst({ where: { id, siteId }, include: { dagitimlar: true, duzeltme: true } });
    if (!g) throw new FinansHatasi("Gider bulunamadı.");
    if (g.durum !== "IPTAL") throw new FinansHatasi("Bu gider silinmiş değil.");
    if (g.duzeltme || (await geriAlinmisMi(tx, siteId, "Gider", id))) throw new FinansHatasi("Bu gider zaten geri alınmış ya da düzeltilmiş.");
    if (g.belgeNo && g.tedarikciId && (await tx.gider.count({ where: { siteId, tedarikciId: g.tedarikciId, belgeNo: g.belgeNo, durum: { not: "IPTAL" } } })))
      throw new FinansHatasi(`${g.tedarikci} için ${g.belgeNo} numaralı başka bir gider kayıtlı; geri alınamaz (mükerrer fatura).`);
    const kilit = await kilitGetir(tx, siteId);
    const eskiTah = await tx.tahakkuk.findMany({ where: { siteId, giderId: g.id } });
    let yeniId: string;
    if (g.dagitimlar.length || eskiTah.length) {
      // Dağıtımlı fatura: gider + dağıtım + tahakkuk kopyalanır, fişler faturaDagitimiFisleTx ile yeniden kesilir (vadesi gelmemiş paylar vade gününde).
      const yeni = await tx.gider.create({
        data: {
          siteId, kalemId: g.kalemId, tedarikci: g.tedarikci, donem: g.donem, tutarKurus: g.tutarKurus, sonOdeme: g.sonOdeme, dagitimAnahtari: g.dagitimAnahtari, durum: "ONAYLI",
          ocrGuven: g.ocrGuven, belgeDosya: g.belgeDosya, tedarikciId: g.tedarikciId, giderGrubuId: g.giderGrubuId, belgeNo: g.belgeNo, aciklama: g.aciklama, duzeltilenId: g.id,
        },
      });
      for (const d of g.dagitimlar) await tx.giderDagitim.create({ data: { siteId, giderId: yeni.id, daireId: d.daireId, tutarKurus: d.tutarKurus } });
      for (const t of eskiTah) await tx.tahakkuk.create({ data: { siteId, daireId: t.daireId, kalemId: t.kalemId, donem: t.donem, tutarKurus: t.tutarKurus, vade: t.vade, giderId: yeni.id, aciklama: t.aciklama } });
      await faturaDagitimiFisleTx(tx, siteId, yeni.id, bugun);
      yeniId = yeni.id;
    } else {
      if (!g.tedarikciId || !g.giderGrubuId) throw new FinansHatasi("Giderin tedarikçi/grup bilgisi eksik; geri alınamaz.");
      const tarih = acikTarih(g.belgeTarihi ? iso(g.belgeTarihi) : `${g.donem}-01`, kilit);
      const r = await giderKaydetTx(tx, siteId, {
        tedarikciId: g.tedarikciId, giderGrubuId: g.giderGrubuId, tutarKurus: g.tutarKurus, tarih: g.belgeTarihi ? iso(g.belgeTarihi) : `${g.donem}-01`,
        vade: g.sonOdeme ? iso(g.sonOdeme) : tarih, belgeNo: g.belgeNo ?? undefined, aciklama: g.aciklama,
      }, bugun, tarih);
      await tx.gider.update({ where: { id: r.giderId }, data: { duzeltilenId: g.id, belgeDosya: g.belgeDosya } });
      yeniId = r.giderId;
    }
    await geriAlIzi(tx, siteId, "Gider", id, { durum: "IPTAL" }, { yeniGiderId: yeniId }, n);
    return { tur: "GIDER" as const, id, yeniId, mesaj: `${g.tedarikci} gideri (${paraBicim(g.tutarKurus)}) geri alındı.` };
  }, yeniTx);
}

// ---------------------------------------------------------------- TAHSILAT / HARICI GELIR / GIDER ODEMESI geri al
export async function tahsilatGeriAl(id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const o = await tx.odeme.findFirst({ where: { id, siteId }, include: { duzeltme: true, daire: { include: { blok: true } } } });
    if (!o) throw new FinansHatasi("Tahsilat bulunamadı.");
    if (o.durum !== "IPTAL") throw new FinansHatasi("Bu tahsilat silinmiş değil.");
    if (o.bankaHareketId) throw new FinansHatasi("Banka hareketinden gelen tahsilat buradan geri alınamaz; banka eşleştirme ekranından işlem yapın.");
    if (o.duzeltme || (await geriAlinmisMi(tx, siteId, "Odeme", id))) throw new FinansHatasi("Bu tahsilat zaten geri alınmış ya da düzeltilmiş.");
    if (!o.cariId || !o.kasaHesapId) throw new FinansHatasi("Tahsilatın cari/kasa bilgisi eksik; geri alınamaz.");
    const kilit = await kilitGetir(tx, siteId);
    const tarih = acikTarih(iso(o.tarih), kilit);
    const yeni = await tahsilatTx(tx, siteId, {
      cariId: o.cariId, tutarKurus: o.tutarKurus, tarih, kasaId: o.kasaHesapId, odeyenSifat: (o.odeyenSifat as OdeyenSifat | null) ?? "MALIK",
      adinaOdenen: (o.adinaOdenen as "MALIK" | "KIRACI" | null) ?? undefined, yontem: o.yontem as OdemeYontemi, aciklama: "Silinen tahsilat geri alındı",
    }, bugun, { neden: `Silinen tahsilat geri alındı: ${n}` });
    await tx.odeme.update({ where: { id: yeni.odemeId }, data: { duzeltilenId: o.id } });
    await geriAlIzi(tx, siteId, "Odeme", id, { durum: "IPTAL" }, { yeniOdemeId: yeni.odemeId, makbuzNo: yeni.makbuzNo, fisNo: yeni.fisNo }, n);
    return { tur: "TAHSILAT" as const, id, yeniId: yeni.odemeId, mesaj: `${daireKodu(o.daire.blok.ad, o.daire.no)} tahsilatı (${paraBicim(o.tutarKurus)}) geri alındı; yeni makbuz ${yeni.makbuzNo}.` };
  }, yeniTx);
}

export async function hariciGelirGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const h = await tx.hariciGelir.findFirst({ where: { id, siteId } });
    if (!h) throw new FinansHatasi("Harici gelir kaydı bulunamadı.");
    if (h.durum !== "IPTAL") throw new FinansHatasi("Bu kayıt silinmiş değil.");
    if (await geriAlinmisMi(tx, siteId, "HariciGelir", id)) throw new FinansHatasi("Bu kayıt zaten geri alınmış.");
    if (await tx.denetimIzi.count({ where: { siteId, tablo: "HariciGelir", kayitId: id, islem: "DUZELT" } })) throw new FinansHatasi("Bu kayıt düzenleme ile yeni kayda dönüştürülmüş; geri alınamaz."); // DZ-1
    const kilit = await kilitGetir(tx, siteId);
    const tur = (Object.entries(TUR_AD).find(([, ad]) => ad === h.grup)?.[0] ?? "DIGER") as HariciGelirTuru;
    const r = await hariciGelirTx(tx, siteId, { tur, tutarKurus: h.tutarKurus, kasaId: h.kasaHesapId, tarih: acikTarih(iso(h.tarih), kilit), aciklama: h.aciklama ?? undefined });
    await geriAlIzi(tx, siteId, "HariciGelir", id, { durum: "IPTAL" }, { yeniHariciGelirId: r.hariciGelirId, fisNo: r.fisNo }, n);
    return { tur: "HARICI_GELIR" as const, id, yeniId: r.hariciGelirId, mesaj: `Harici gelir (${paraBicim(h.tutarKurus)}) geri alındı.` };
  }, yeniTx);
}

export async function giderOdemeGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const o = await tx.giderOdeme.findFirst({ where: { id, siteId } });
    if (!o) throw new FinansHatasi("Gider ödemesi bulunamadı.");
    if (o.durum !== "IPTAL") throw new FinansHatasi("Bu ödeme silinmiş değil.");
    if (o.bankaHareketId) throw new FinansHatasi("Banka hareketinden gelen ödeme buradan geri alınamaz.");
    if (await geriAlinmisMi(tx, siteId, "GiderOdeme", id)) throw new FinansHatasi("Bu ödeme zaten geri alınmış.");
    const kilit = await kilitGetir(tx, siteId);
    const r = await giderOdeTx(tx, siteId, { giderId: o.giderId, tutarKurus: o.tutarKurus, kasaId: o.kasaHesapId, tarih: acikTarih(iso(o.tarih), kilit), yontem: o.yontem as OdemeYontemi & ("NAKIT" | "HAVALE_EFT" | "KART" | "CEK") }, { referans: "silme geri alındı" });
    await geriAlIzi(tx, siteId, "GiderOdeme", id, { durum: "IPTAL" }, { yeniGiderOdemeId: r.giderOdemeId, fisNo: r.fisNo }, n);
    return { tur: "GIDER_ODEME" as const, id, yeniId: r.giderOdemeId, mesaj: `Gider ödemesi (${paraBicim(o.tutarKurus)}) geri alındı.` };
  }, yeniTx);
}

// ---------------------------------------------------------------- BANKA HAREKETI
export async function bankaHareketiYokSay(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const h = await tx.bankaHareket.findFirst({ where: { id, siteId }, include: { odeme: { select: { id: true } } } });
    if (!h) throw new FinansHatasi("Banka hareketi bulunamadı.");
    if (h.durum === "YOK_SAYILDI") throw new FinansHatasi("Bu hareket zaten silinmiş (yok sayılmış).");
    if (h.durum === "ONAYLI" || h.odeme) throw new FinansHatasi("Bu hareket onaylanıp tahsilata dönüşmüş; önce banka eşleştirme ekranından eşleşmesini düzeltin.");
    await tx.bankaHareket.update({ where: { id }, data: { durum: "YOK_SAYILDI", oneriDaireId: null } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "BankaHareket", kayitId: id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: h.durum, oneriDaireId: h.oneriDaireId, tutarKurus: h.tutarKurus }), sonraki: json({ durum: "YOK_SAYILDI" }), neden: n } });
    return { tur: "BANKA_HAREKETI" as const, id, mesaj: `Banka hareketi (${paraBicim(Math.abs(h.tutarKurus))}) silindi; yeniden yüklemede geri gelmez.` };
  }, yeniTx);
}

export async function bankaHareketiGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const h = await tx.bankaHareket.findFirst({ where: { id, siteId } });
    if (!h) throw new FinansHatasi("Banka hareketi bulunamadı.");
    if (h.durum !== "YOK_SAYILDI") throw new FinansHatasi("Bu hareket silinmiş değil.");
    const son = await tx.denetimIzi.findFirst({ where: { siteId, tablo: "BankaHareket", kayitId: id, islem: "IPTAL" }, orderBy: [{ zaman: "desc" }, { id: "desc" }] });
    let onceki: { durum?: string; oneriDaireId?: string | null } = {};
    try { onceki = son?.onceki ? JSON.parse(son.onceki) : {}; } catch { /* eski kayıt */ }
    const durum = onceki.durum === "ONERI" || onceki.durum === "ASKIDA" ? onceki.durum : "YENI";
    await tx.bankaHareket.update({ where: { id }, data: { durum, oneriDaireId: durum === "ONERI" ? onceki.oneriDaireId ?? null : null } });
    await geriAlIzi(tx, siteId, "BankaHareket", id, { durum: "YOK_SAYILDI" }, { durum }, n);
    return { tur: "BANKA_HAREKETI" as const, id, mesaj: "Banka hareketi geri alındı; eşleştirme listesine döndü." };
  }, yeniTx);
}

// ---------------------------------------------------------------- DUYURU
export async function duyuruSil(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const d = await tx.duyuru.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
    if (!d) throw new FinansHatasi("Duyuru bulunamadı.");
    if (d.silinmeZamani) throw new FinansHatasi("Bu duyuru zaten silinmiş.");
    await tx.duyuru.update({ where: { id }, data: { silinmeZamani: new Date() } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Duyuru", kayitId: id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ baslik: d.baslik }), sonraki: json({ silindi: true }), neden: n } });
    return { tur: "DUYURU" as const, id, mesaj: `“${d.baslik}” duyurusu silindi; sakin portalından kalktı.` };
  }, yeniTx);
}
export async function duyuruGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const d = await tx.duyuru.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
    if (!d) throw new FinansHatasi("Duyuru bulunamadı.");
    if (!d.silinmeZamani) throw new FinansHatasi("Bu duyuru silinmiş değil.");
    await tx.duyuru.update({ where: { id }, data: { silinmeZamani: null } });
    await geriAlIzi(tx, siteId, "Duyuru", id, { silindi: true }, { silindi: false }, n);
    return { tur: "DUYURU" as const, id, mesaj: `“${d.baslik}” duyurusu geri alındı.` };
  }, yeniTx);
}

// ---------------------------------------------------------------- KISI / DAIRE_KISI
export async function daireKisiSil(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const b = await tx.daireKisi.findFirst({ where: { id, siteId, silinmeZamani: undefined }, include: { kisi: true, daire: { include: { blok: true } } } });
    if (!b) throw new FinansHatasi("Daire-kişi bağı bulunamadı.");
    if (b.silinmeZamani) throw new FinansHatasi("Bu bağ zaten silinmiş.");
    const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId: b.daireId, kisiId: b.kisiId }, select: { id: true } });
    if (await cariHareketiVar(tx, siteId, cariler.map((c) => c.id))) throw new FinansHatasi("Bu kişinin bu bölümde cari hareketi (borç/ödeme) var; bağ silinemez. Ayrılışı kaydetmek için malik/kiracıyı çıkarın.");
    await tx.daireKisi.update({ where: { id }, data: { silinmeZamani: new Date(), bitis: b.baslangic } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "DaireKisi", kayitId: id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ rol: b.rol, bitis: b.bitis ? iso(b.bitis) : null }), sonraki: json({ silindi: true }), neden: n } });
    return { tur: "DAIRE_KISI" as const, id, mesaj: `${daireKodu(b.daire.blok.ad, b.daire.no)} için ${b.rol === "MALIK" ? "malik" : "kiracı"} bağı silindi.` };
  }, yeniTx);
}
export async function daireKisiGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const b = await tx.daireKisi.findFirst({ where: { id, siteId, silinmeZamani: undefined }, include: { kisi: true, daire: { include: { blok: true } } } });
    if (!b) throw new FinansHatasi("Daire-kişi bağı bulunamadı.");
    if (!b.silinmeZamani) throw new FinansHatasi("Bu bağ silinmiş değil.");
    if (b.kisi.silinmeZamani) throw new FinansHatasi("Bağlı kişi silinmiş; önce kişiyi geri alın.");
    if (await tx.daireKisi.count({ where: { siteId, daireId: b.daireId, kisiId: b.kisiId, rol: b.rol, bitis: null } })) throw new FinansHatasi("Bu kişi aynı rolde bu bölümde zaten aktif; geri alınamaz.");
    const son = await tx.denetimIzi.findFirst({ where: { siteId, tablo: "DaireKisi", kayitId: id, islem: "IPTAL" }, orderBy: [{ zaman: "desc" }, { id: "desc" }] });
    let onceki: { bitis?: string | null } = {};
    try { onceki = son?.onceki ? JSON.parse(son.onceki) : {}; } catch { /* eski kayıt */ }
    await tx.daireKisi.update({ where: { id }, data: { silinmeZamani: null, bitis: onceki.bitis ? gun(onceki.bitis) : null } });
    await geriAlIzi(tx, siteId, "DaireKisi", id, { silindi: true }, { silindi: false, bitis: onceki.bitis ?? null }, n);
    return { tur: "DAIRE_KISI" as const, id, mesaj: `${daireKodu(b.daire.blok.ad, b.daire.no)} bağı geri alındı.` };
  }, yeniTx);
}

export async function kisiSil(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const k = await tx.kisi.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
    if (!k) throw new FinansHatasi("Kişi bulunamadı.");
    if (k.silinmeZamani) throw new FinansHatasi("Bu kişi zaten silinmiş.");
    const cariler = await tx.cariHesap.findMany({ where: { siteId, kisiId: id }, select: { id: true } });
    if (await cariHareketiVar(tx, siteId, cariler.map((c) => c.id))) throw new FinansHatasi("Bu kişinin cari hesabında borç/ödeme hareketi var; kişi silinemez. Yalnız malik/kiracı bağı bitirilebilir.");
    if (await tx.cagriTebligi.count({ where: { siteId, kisiId: id } })) throw new FinansHatasi("Bu kişiye genel kurul çağrı tebliği kaydedilmiş; kişi silinemez.");
    const baglar = await tx.daireKisi.findMany({ where: { siteId, kisiId: id, silinmeZamani: null } });
    for (const b of baglar) await tx.daireKisi.update({ where: { id: b.id }, data: { silinmeZamani: new Date(), bitis: b.baslangic } });
    await tx.kisi.update({ where: { id }, data: { silinmeZamani: new Date() } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Kisi", kayitId: id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ baglar: baglar.map((b) => ({ id: b.id, bitis: b.bitis ? iso(b.bitis) : null })) }), sonraki: json({ silindi: true, silinenBagSayisi: baglar.length }), neden: n } });
    return { tur: "KISI" as const, id, mesaj: `Kişi silindi (${baglar.length} daire bağıyla birlikte).` };
  }, yeniTx);
}
export async function kisiGeriAl(id: string, neden: string): Promise<SilSonuc> {
  const n = nedenDogrula(neden);
  const siteId = await siteIdGetir();
  return db.$transaction(async (tx) => {
    const k = await tx.kisi.findFirst({ where: { id, siteId, silinmeZamani: undefined } });
    if (!k) throw new FinansHatasi("Kişi bulunamadı.");
    if (!k.silinmeZamani) throw new FinansHatasi("Bu kişi silinmiş değil.");
    const son = await tx.denetimIzi.findFirst({ where: { siteId, tablo: "Kisi", kayitId: id, islem: "IPTAL" }, orderBy: [{ zaman: "desc" }, { id: "desc" }] });
    let onceki: { baglar?: { id: string; bitis: string | null }[] } = {};
    try { onceki = son?.onceki ? JSON.parse(son.onceki) : {}; } catch { /* eski kayıt */ }
    await tx.kisi.update({ where: { id }, data: { silinmeZamani: null } });
    let geri = 0;
    for (const b of onceki.baglar ?? []) {
      const var_ = await tx.daireKisi.findFirst({ where: { id: b.id, siteId, silinmeZamani: undefined } });
      if (!var_ || !var_.silinmeZamani) continue;
      if (await tx.daireKisi.count({ where: { siteId, daireId: var_.daireId, kisiId: id, rol: var_.rol, bitis: null } })) continue;
      await tx.daireKisi.update({ where: { id: b.id }, data: { silinmeZamani: null, bitis: b.bitis ? gun(b.bitis) : null } });
      geri++;
    }
    await geriAlIzi(tx, siteId, "Kisi", id, { silindi: true }, { silindi: false, geriGelenBag: geri }, n);
    return { tur: "KISI" as const, id, mesaj: `Kişi geri alındı (${geri} daire bağı yeniden etkin).` };
  }, yeniTx);
}

// ---------------------------------------------------------------- SİL / GERİ AL dağıtıcı
export async function izliSil(turHam: unknown, id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const tur = silTuruDogrula(turHam);
  const n = nedenDogrula(neden);
  const sarmal = <T extends { mesaj: string; tersFisNo?: number }>(r: T, t: SilTuru): SilSonuc => ({ tur: t, id, mesaj: r.mesaj, tersFisNo: r.tersFisNo });
  switch (tur) {
    case "TAHSILAT": { const r = await tahsilatIptal(id, n, bugun); return { tur, id, tersFisNo: r.tersFisNo, mesaj: `Tahsilat silindi${r.makbuzNo ? ` (makbuz ${r.makbuzNo} İPTAL)` : ""}; ters fiş ${r.tersFisNo}. Kalan borç ${paraBicim(r.kalanBorcKurus)}.` }; }
    case "HARICI_GELIR": { const r = await hariciGelirIptal(id, n, bugun); return { tur, id, tersFisNo: r.tersFisNo, mesaj: `Harici gelir silindi; ters fiş ${r.tersFisNo}.` }; }
    case "GIDER_ODEME": { const r = await giderOdemeIptal(id, n, bugun); return { tur, id, tersFisNo: r.tersFisNo, mesaj: `Gider ödemesi silindi; ters fiş ${r.tersFisNo}. Gider kalanı ${paraBicim(r.kalanKurus)}.` }; }
    case "GIDER": return sarmal(await giderSil(id, n, bugun), tur);
    case "TAHAKKUK": return sarmal(await tahakkukSil(id, n, bugun), tur);
    case "BORCLANDIRMA": {
      try { const r = await borclandirmaGeriAl(id, n, bugun); return { tur, id, tersFisNo: r.tersFisNo || undefined, mesaj: `Borçlandırma silindi (${r.iptalTahakkukSayisi} borç satırı iptal${r.tersFisNo ? `, ters fiş ${r.tersFisNo}` : ""}).` }; }
      catch (e) { if (e instanceof BorclandirmaHatasi) throw new FinansHatasi(e.message); throw e; }
    }
    case "BANKA_HAREKETI": return sarmal(await bankaHareketiYokSay(id, n), tur);
    case "DUYURU": return sarmal(await duyuruSil(id, n), tur);
    case "KISI": return sarmal(await kisiSil(id, n), tur);
    case "DAIRE_KISI": return sarmal(await daireKisiSil(id, n), tur);
  }
}

export async function izliGeriAl(turHam: unknown, id: string, neden: string, bugun: string = BUGUN): Promise<SilSonuc> {
  const tur = silTuruDogrula(turHam);
  const n = nedenDogrula(neden);
  switch (tur) {
    case "TAHSILAT": return tahsilatGeriAl(id, n, bugun);
    case "HARICI_GELIR": return hariciGelirGeriAl(id, n);
    case "GIDER_ODEME": return giderOdemeGeriAl(id, n);
    case "GIDER": return giderGeriAl(id, n, bugun);
    case "TAHAKKUK": return tahakkukGeriAl(id, n, bugun);
    case "BORCLANDIRMA": {
      try { const r = await borclandirmaTekrarUygula(id, n, bugun); return { tur, id, yeniId: r.islemId, mesaj: `Borçlandırma geri getirildi (${r.tahakkukSayisi} borç satırı).` }; }
      catch (e) { if (e instanceof BorclandirmaHatasi) throw new FinansHatasi(e.message); throw e; }
    }
    case "BANKA_HAREKETI": return bankaHareketiGeriAl(id, n);
    case "DUYURU": return duyuruGeriAl(id, n);
    case "KISI": return kisiGeriAl(id, n);
    case "DAIRE_KISI": return daireKisiGeriAl(id, n);
  }
}

// ---------------------------------------------------------------- "Silinenleri göster"
export interface SilinenSatir {
  tur: SilTuru; id: string; ozet: string; tutarKurus: number | null; tarih: string | null;
  silen: { zaman: string; kim: string | null; neden: string | null } | null;
}

/** Bir türün silinmiş (geri alınabilir) kayıtları, en yeni silme üstte. Geri alınmış/düzeltilmiş kayıtlar listelenmez. En çok 200 satır. */
export async function silinenleriListele(turHam: unknown): Promise<SilinenSatir[]> {
  const tur = silTuruDogrula(turHam);
  const siteId = await siteIdGetir();
  const tablo = SIL_TABLO[tur];
  const geriAlinan = new Set((await db.denetimIzi.findMany({ where: { siteId, tablo, islem: "GERI_ALINDI" }, select: { kayitId: true } })).map((x) => x.kayitId));
  let satirlar: { id: string; ozet: string; tutarKurus: number | null; tarih: string | null }[] = [];
  switch (tur) {
    case "TAHSILAT": {
      const l = await db.odeme.findMany({ where: { siteId, durum: "IPTAL", bankaHareketId: null, duzeltme: { is: null } }, include: { daire: { include: { blok: true } } }, orderBy: { olusturma: "desc" }, take: 200 });
      satirlar = l.map((o) => ({ id: o.id, ozet: `${daireKodu(o.daire.blok.ad, o.daire.no)} tahsilatı`, tutarKurus: o.tutarKurus, tarih: iso(o.tarih) }));
      break;
    }
    case "HARICI_GELIR": {
      const l = await db.hariciGelir.findMany({ where: { siteId, durum: "IPTAL" }, orderBy: { tarih: "desc" }, take: 200 });
      const duzeltilen = new Set((await db.denetimIzi.findMany({ where: { siteId, tablo: "HariciGelir", islem: "DUZELT" }, select: { kayitId: true } })).map((x) => x.kayitId)); // DZ-1: düzenlemeyle yeni kayda dönenler listelenmez
      satirlar = l.filter((h) => !duzeltilen.has(h.id)).map((h) => ({ id: h.id, ozet: `Harici gelir — ${h.grup}${h.aciklama ? `: ${h.aciklama}` : ""}`, tutarKurus: h.tutarKurus, tarih: iso(h.tarih) }));
      break;
    }
    case "GIDER_ODEME": {
      const l = await db.giderOdeme.findMany({ where: { siteId, durum: "IPTAL", bankaHareketId: null }, orderBy: { tarih: "desc" }, take: 200 });
      const g = await db.gider.findMany({ where: { siteId, id: { in: l.map((x) => x.giderId) } }, select: { id: true, tedarikci: true } });
      satirlar = l.map((o) => ({ id: o.id, ozet: `${g.find((x) => x.id === o.giderId)?.tedarikci ?? "Gider"} ödemesi`, tutarKurus: o.tutarKurus, tarih: iso(o.tarih) }));
      break;
    }
    case "GIDER": {
      const l = await db.gider.findMany({ where: { siteId, durum: "IPTAL", duzeltme: { is: null } }, orderBy: { olusturma: "desc" }, take: 200 });
      satirlar = l.map((x) => ({ id: x.id, ozet: `${x.tedarikci} gideri${x.belgeNo ? ` (${x.belgeNo})` : ""}`, tutarKurus: x.tutarKurus, tarih: x.belgeTarihi ? iso(x.belgeTarihi) : `${x.donem}-01` }));
      break;
    }
    case "TAHAKKUK": {
      const l = await db.tahakkuk.findMany({ where: { siteId, durum: "IPTAL", giderId: null, duzeltme: { is: null }, ceza: { is: null } }, include: { kalem: true, daire: { include: { blok: true } } }, orderBy: { olusturma: "desc" }, take: 400 });
      const islemler = new Map((await db.borclandirmaIslem.findMany({ where: { siteId, id: { in: [...new Set(l.map((t) => t.islemId).filter((x): x is string => !!x))] } }, select: { id: true, durum: true } })).map((i) => [i.id, i.durum]));
      satirlar = l.filter((t) => !t.islemId || islemler.get(t.islemId) === "UYGULANDI").slice(0, 200).map((t) => ({ id: t.id, ozet: `${daireKodu(t.daire.blok.ad, t.daire.no)} ${t.kalem.kod} ${t.donem} borcu`, tutarKurus: t.tutarKurus, tarih: iso(t.vade) }));
      break;
    }
    case "BORCLANDIRMA": {
      const l = await db.borclandirmaIslem.findMany({ where: { siteId, durum: "GERI_ALINDI" }, orderBy: { olusturma: "desc" }, take: 200 });
      satirlar = l.map((i) => ({ id: i.id, ozet: `${i.ad} (${i.donem})`, tutarKurus: i.toplamKurus, tarih: iso(i.vade) }));
      break;
    }
    case "BANKA_HAREKETI": {
      const l = await db.bankaHareket.findMany({ where: { siteId, durum: "YOK_SAYILDI" }, orderBy: { tarih: "desc" }, take: 200 });
      satirlar = l.map((h) => ({ id: h.id, ozet: h.aciklama.slice(0, 80), tutarKurus: h.tutarKurus, tarih: iso(h.tarih) }));
      break;
    }
    case "DUYURU": {
      const l = await db.duyuru.findMany({ where: { siteId, silinmeZamani: { not: null } }, orderBy: { silinmeZamani: "desc" }, take: 200 });
      satirlar = l.map((d) => ({ id: d.id, ozet: d.baslik, tutarKurus: null, tarih: iso(d.yayinTarihi) }));
      break;
    }
    case "KISI": {
      const l = await db.kisi.findMany({ where: { siteId, silinmeZamani: { not: null } }, orderBy: { silinmeZamani: "desc" }, take: 200 });
      satirlar = l.map((k) => ({ id: k.id, ozet: k.ad, tutarKurus: null, tarih: k.silinmeZamani ? iso(k.silinmeZamani) : null }));
      break;
    }
    case "DAIRE_KISI": {
      const l = await db.daireKisi.findMany({ where: { siteId, silinmeZamani: { not: null } }, include: { kisi: true, daire: { include: { blok: true } } }, orderBy: { silinmeZamani: "desc" }, take: 200 });
      satirlar = l.filter((b) => !b.kisi.silinmeZamani).map((b) => ({ id: b.id, ozet: `${daireKodu(b.daire.blok.ad, b.daire.no)} — ${b.kisi.ad} (${b.rol === "MALIK" ? "malik" : "kiracı"})`, tutarKurus: null, tarih: iso(b.baslangic) }));
      break;
    }
  }
  satirlar = satirlar.filter((s) => !geriAlinan.has(s.id));
  const izler = satirlar.length ? await db.denetimIzi.findMany({ where: { siteId, tablo, kayitId: { in: satirlar.map((s) => s.id) }, islem: "IPTAL" }, orderBy: [{ zaman: "desc" }, { id: "desc" }] }) : [];
  return satirlar.map((s) => {
    const z = izler.find((x) => x.kayitId === s.id);
    return { tur, ...s, silen: z ? { zaman: z.zaman.toISOString(), kim: z.kullanici, neden: z.neden } : null };
  });
}
