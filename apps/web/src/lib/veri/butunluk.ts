// SIL-1: site bazlı bütünlük kontrolü = prisma/kontrol.ts K-A…K-G (+K-J1/J2, motor-DB mahsup uyumu) kurallarının DEMO'ya bağlı olmayan sürümü.
// Kullanım: kalıcı silme servisi silmeden önce ve sonra çalıştırır; sonradan YENİ bozulan kontrol varsa transaction geri alınır.
// Hesap yok: bakiye tek kaynağı packages/hesap bakiyeHesapla (burada yalnız DB ↔ motor ↔ defter karşılaştırması).
import { bakiyeHesapla, type Borc } from "@sitezeka/hesap";
import { fisHatalari, kasaDefteri, mizan, uzlastirma, type Fis } from "@sitezeka/muhasebe";
import { cezaMahsupDisiSeti } from "./ceza-mahsup";
import { borcSorumlusu, kiraciCariSeti, odemeKapsami } from "./motor-esle";
import { ayarDonustur } from "./daireler";
import { iso, type Istemci } from "./finans-ortak";

export interface KontrolSonucu { kod: string; ok: boolean; ayrinti: string }

export async function butunlukKontrol(c: Istemci, siteId: string, bugun: string): Promise<KontrolSonucu[]> {
  const out: KontrolSonucu[] = [];
  const k = (kod: string, ok: boolean, ayrinti = "") => { out.push({ kod, ok, ayrinti }); };
  const ayarSatiri = await c.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const ayar = ayarDonustur(ayarSatiri);

  // ---- motor ↔ DB (mahsup) ve daire bazlı motor değerleri
  const daireler = await c.daire.findMany({
    where: { siteId },
    include: { tahakkuklar: { where: { durum: "AKTIF" }, include: { kalem: true, mahsuplar: { where: { durum: "AKTIF" } } } }, odemeler: { where: { durum: "AKTIF" } } },
  });
  const dis = await cezaMahsupDisiSeti(c, siteId);
  const kiraciSeti = await kiraciCariSeti(c, siteId); // RP-8
  const motorDaire = new Map<string, { borc: number; defter: number; alacak: number; vg: number; yk: number; tazKalan: number; tazTah: number }>();
  let fark = 0;
  for (const d of daireler) {
    const borclar: Borc[] = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade), mahsupDisi: dis.has(t.id), sorumlu: borcSorumlusu(t.cariId, kiraciSeti) }));
    const r = bakiyeHesapla(borclar, d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus, kapsam: odemeKapsami(o, kiraciSeti) })), bugun, ayar);
    const fisli = new Set(d.tahakkuklar.filter((t) => t.fisId).map((t) => t.id));
    const defterBeklenen = r.borclar.filter((b) => b.vade <= bugun || fisli.has(b.id)).reduce((t, b) => t + b.toplamKurus, 0);
    motorDaire.set(d.id, { borc: r.borcBakiyesiKurus, defter: defterBeklenen, alacak: r.alacakBakiyesiKurus, vg: r.vadesiGelmisKurus, yk: r.yaklasanKurus, tazKalan: r.tazminatKalanToplamKurus, tazTah: r.toplamTazminatTahakkukKurus });
    const db: Record<string, { anapara: number; tazminatOdenen: number }> = {};
    const mot: Record<string, { anapara: number; tazminatTah: number }> = {};
    for (const t of d.tahakkuklar) {
      const x = (db[t.kalem.kod] ??= { anapara: 0, tazminatOdenen: 0 });
      x.anapara += t.tutarKurus;
      for (const m of t.mahsuplar) { if (m.tur === "ANAPARA") x.anapara -= m.tutarKurus; else x.tazminatOdenen += m.tutarKurus; }
    }
    const tazOdenenMotor: Record<string, number> = {};
    for (const m of r.mahsuplar) if (m.tur === "TAZMINAT") { const kod = r.borclar.find((b) => b.id === m.borcId)!.kalem; tazOdenenMotor[kod] = (tazOdenenMotor[kod] ?? 0) + m.tutarKurus; }
    for (const b of r.borclar) { (mot[b.kalem] ??= { anapara: 0, tazminatTah: 0 }).anapara += b.anaparaKurus; mot[b.kalem]!.tazminatTah += b.toplamTazminatTahakkuku; }
    for (const kod of new Set([...Object.keys(db), ...Object.keys(mot)])) {
      const x = db[kod] ?? { anapara: 0, tazminatOdenen: 0 };
      const y = mot[kod] ?? { anapara: 0, tazminatTah: 0 };
      if (x.anapara - y.anapara !== 0 || x.tazminatOdenen - (tazOdenenMotor[kod] ?? 0) !== 0) fark++;
    }
  }
  k("MOTOR-DB mahsup = motor", fark === 0, `${daireler.length} daire, fark ${fark}`);

  // ---- fişler
  const fk = await c.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: { orderBy: { sira: "asc" } } }, orderBy: { no: "asc" } });
  const fisler: Fis[] = fk.map((f) => ({
    id: f.id, siteId, no: f.no, tarih: iso(f.tarih), tur: f.tur, aciklama: f.aciklama, kaynakTur: f.kaynakTur ?? undefined, kaynakId: f.kaynakId ?? undefined,
    durum: f.durum, tersiOlanFisId: f.tersiOlanFisId ?? undefined,
    satirlar: f.satirlar.map((x) => ({ hesapKod: x.hesapKod, cariId: x.cariId ?? undefined, kasaHesapId: x.kasaHesapId ?? undefined, kalemKodu: x.kalemKodu ?? undefined, borcKurus: x.borcKurus, alacakKurus: x.alacakKurus })),
  }));
  const kotu = fisler.filter((f) => fisHatalari(f).length > 0);
  k("K-A fişler dengeli/geçerli", kotu.length === 0, `${fisler.length} fiş, hatalı ${kotu.length}${kotu[0] ? ` (#${kotu[0].no}: ${fisHatalari(kotu[0]).join("; ")})` : ""}`);
  // Kalıcı silme fiş no boşluğu bırakabilir (Müdür kararı): aranan şey çakışma yokluğu ve sonFisNo ≥ en büyük no.
  k("K-A fiş no benzersiz, sonFisNo ≥ en büyük no", new Set(fisler.map((f) => f.no)).size === fisler.length && ayarSatiri.sonFisNo >= (fisler.at(-1)?.no ?? 0));
  const mz = mizan(fisler);
  k("K-B mizan borç = alacak", mz.dengeli, `toplam ${mz.toplamBorcKurus} / ${mz.toplamAlacakKurus} kuruş`);

  // K-C: daire uzlaşma (malik+kiracı 120/340 = motor)
  const cariler = await c.cariHesap.findMany({ where: { siteId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
  const cariDaire = new Map(cariler.map((x) => [x.id, x.daireId!]));
  const fisDaire: Fis[] = fisler.map((f) => ({ ...f, satirlar: f.satirlar.map((x) => (x.cariId && cariDaire.has(x.cariId) ? { ...x, cariId: cariDaire.get(x.cariId)! } : x)) }));
  const uz = uzlastirma(fisDaire, [...new Set(cariDaire.values())].map((daireId) => ({ cariId: daireId, borcBakiyesiKurus: motorDaire.get(daireId)?.defter ?? 0, alacakBakiyesiKurus: motorDaire.get(daireId)?.alacak ?? 0 })));
  k("K-C daire uzlaşma (120/340 = motor)", uz.tamam, `${uz.kontrolEdilenCari} daire, fark ${uz.farklar.length}`);

  // K-D: kasa/banka defter = bağımsız hesap (ödeme + harici gelir ± virman − gider ödemesi + açılış)
  const kasalar = await c.kasaHesap.findMany({ where: { siteId } });
  const od = await c.odeme.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
  const go = await c.giderOdeme.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
  const hg = await c.hariciGelir.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
  let kasaKotu = 0;
  const net = (tur: string, id: string) => fisler.filter((f) => f.tur === tur && f.durum === "AKTIF").reduce((t, f) => t + f.satirlar.filter((x) => x.kasaHesapId === id).reduce((u, x) => u + x.borcKurus - x.alacakKurus, 0), 0);
  for (const ks of kasalar) {
    const defter = kasaDefteri(fisler, ks.id).kapanisBakiyeKurus;
    const bag = (od.find((x) => x.kasaHesapId === ks.id)?._sum.tutarKurus ?? 0) - (go.find((x) => x.kasaHesapId === ks.id)?._sum.tutarKurus ?? 0) + (hg.find((x) => x.kasaHesapId === ks.id)?._sum.tutarKurus ?? 0) + net("VIRMAN", ks.id) + net("ACILIS", ks.id);
    if (defter !== bag) kasaKotu++;
  }
  k("K-D kasa/banka defteri = ödeme+harici gelir±virman−gider ödemesi", kasaKotu === 0, `${kasalar.length} hesap, uyumsuz ${kasaKotu}`);

  // K-E: gelir (600+601+602*+603) = fişli aktif tahakkuk + aktif harici gelir
  const gelir = mz.satirlar.filter((x) => ["600", "601", "602", "6021", "6022", "6023", "603"].includes(x.hesapKod)).reduce((s, x) => s + x.alacakToplamKurus - x.borcToplamKurus, 0);
  const thTop = (await c.tahakkuk.aggregate({ where: { siteId, durum: "AKTIF", fisId: { not: null }, kalem: { kod: { not: "DEVIR" } } }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
  const hgTop = (await c.hariciGelir.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
  k("K-E gelir = tahakkuk + harici gelir", gelir === thTop + hgTop, `${gelir} = ${thTop} + ${hgTop}`);

  // K-G: makbuz = ödeme; makbuz no yıl içinde benzersiz
  const mk = await c.makbuz.findMany({ where: { siteId } });
  const odMap = new Map((await c.odeme.findMany({ where: { siteId } })).map((o) => [o.id, o]));
  const uyumsuz = mk.filter((m) => { const o = odMap.get(m.odemeId); return !o || o.tutarKurus !== m.tutarKurus || iso(o.tarih) !== iso(m.tarih) || o.cariId !== m.cariId || o.kasaHesapId !== m.kasaHesapId; }).length;
  const yetimOdeme = [...odMap.values()].filter((o) => o.kaynak !== "DEVIR").filter((o) => !mk.some((m) => m.odemeId === o.id)).length;
  k("K-G makbuz = ödeme (tutar/tarih/cari/kasa)", uyumsuz === 0 && yetimOdeme === 0, `${mk.length} makbuz, uyumsuz ${uyumsuz}, makbuzsuz ödeme ${yetimOdeme}`);

  // K-J1: 120 = vadesi gelmiş + fişli yaklaşan; 340 = motor alacak; vadesi gelmiş fişsiz borçlandırma/fatura tahakkuku yok
  const d120 = new Map<string, number>(), d340 = new Map<string, number>();
  for (const f of fisDaire) for (const x of f.satirlar) {
    if (!x.cariId) continue;
    if (x.hesapKod === "120") d120.set(x.cariId, (d120.get(x.cariId) ?? 0) + x.borcKurus - x.alacakKurus);
    if (x.hesapKod === "340") d340.set(x.cariId, (d340.get(x.cariId) ?? 0) + x.alacakKurus - x.borcKurus);
  }
  let kotuK = 0;
  for (const [daireId, m] of motorDaire) {
    if (m.vg + m.yk !== m.borc) kotuK++;
    if ((d120.get(daireId) ?? 0) !== m.defter || (d340.get(daireId) ?? 0) !== m.alacak) kotuK++;
  }
  kotuK += await c.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null, vade: { lte: new Date(`${bugun}T00:00:00.000Z`) }, OR: [{ islemId: { not: null } }, { giderId: { not: null } }] } });
  k("K-J1 defter 120/340 = motor; vadesi gelmiş fişsiz tahakkuk yok", kotuK === 0, `uyumsuz ${kotuK}`);
  const netH = (kod: string) => { const x = mz.satirlar.find((y) => y.hesapKod === kod); return x ? x.alacakToplamKurus - x.borcToplamKurus : 0; };
  const kalanT = [...motorDaire.values()].reduce((t, m) => t + m.tazKalan, 0), tahT = [...motorDaire.values()].reduce((t, m) => t + m.tazTah, 0);
  k("K-J2 380 = kalan tazminat, 642 = tahsil edilen tazminat", netH("380") === kalanT && netH("642") === tahT - kalanT, `380 ${netH("380")} / ${kalanT}; 642 ${netH("642")} / ${tahT - kalanT}`);

  // Referans bütünlüğü
  const cariIds = new Set((await c.cariHesap.findMany({ where: { siteId }, select: { id: true } })).map((x) => x.id));
  const yetim = fisler.flatMap((f) => f.satirlar).filter((x) => x.cariId && !cariIds.has(x.cariId)).length;
  k("Satır cariId yetim değil", yetim === 0, `${yetim}`);
  return out;
}

/** `sonra` kümesinde `once`da geçen bir kontrol bozulduysa (yeni bozulma) listeyi döner. Başlangıçta zaten bozuk olanlar yeni sayılmaz. */
export function yeniBozulanlar(once: KontrolSonucu[], sonra: KontrolSonucu[]): KontrolSonucu[] {
  const eskiOk = new Map(once.map((x) => [x.kod, x.ok]));
  return sonra.filter((x) => !x.ok && eskiOk.get(x.kod) !== false);
}
