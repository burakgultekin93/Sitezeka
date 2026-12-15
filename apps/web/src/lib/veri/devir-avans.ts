// RP-8 (ONAY-80 A, Burak 2026-12-15): MALİK DEVİR (AÇILIŞ) ALACAĞI — kiracı borcuna yalnız yönetici onayıyla uygulanır.
// Kural: malik devir alacağı (Odeme kaynak DEVIR, malik carisi) yalnız malikin sorumlu olduğu borçlara OTOMATİK mahsup edilir
// (motor: Odeme.kapsam = MALIK_BORCU); kiracı carisine yazılmış tahakkuğa düşmez, malik carisinde AVANS olarak bekler.
// Yönetici "Malik avansını kiracı borcuna uygula" derse (tutar seçimiyle):
//   - kaynak DEVIR ödemesi İPTAL edilir (silinmez) ve ikiye bölünür: kalan (DEVIR, MALIK_BORCU) + uygulanan (DEVIR, adinaOdenen=KIRACI -> KIRACI_BORCU, tarih = bugün);
//     iki parça da AÇILIŞ FİŞİNE bağlı kalır (devirEksikleriBul toplamı değişmez);
//   - muhasebe: 340 B (malik carisi) / 120 A (kiracı carisi, kalem bazlı) cariler arası mahsup fişi, kasa hareketi yok (AVANS_MAHSUP);
//   - DB Mahsup kayıtları motorla eşitlenir, defter eşitlenir, DenetimIzi yazılır.
// Geri al: ters fiş + uygulanan parça İPTAL + malik DEVIR alacağı eski tarihiyle yeniden yazılır (iz zinciri DenetimIzi).
// Bakiye bu dosyada hesaplanmaz; tek kaynak packages/hesap bakiyeHesapla.
import { bakiyeHesapla, type Borc } from "@sitezeka/hesap";
import { malikAvansiUygulamaFisi, tazminatFarkFisi, tersFis, type TahsilatKirilim } from "@sitezeka/muhasebe";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { defterEsitle } from "./borclandirma";
import { fisDonustur } from "./cari";
import { BUGUN, ayarDonustur, siteGetir } from "./daireler";
import { FinansHatasi, KULLANICI, fisYaz, gun, iso, kilitGetir, tutarDogrula, yeniTx, type Istemci } from "./finans-ortak";
import { daireBaglami, mahsupYenile, motorGirdileri, yazilmisTazminat } from "./tahsilat";

export interface MalikAvansiDurum {
  daireKod: string;
  /** Malik carisinde, kiracı borcuna uygulanmadan bekleyen devir avansı. */
  bekleyenKurus: number;
  /** Yöneticinin şimdi kiracının vadesi gelmiş borcuna uygulayabileceği en çok tutar (anapara + tazminat). */
  uygulanabilirKurus: number;
  /** Daha önce uygulanmış (aktif) parçalar; geri alınabilir. */
  uygulamalar: { odemeId: string; tarih: string; tutarKurus: number }[];
}

export interface MalikAvansiUygulaSonuc {
  daireKod: string;
  uygulananKurus: number;
  odemeIdleri: string[];
  fisNolari: number[];
  kalanBekleyenKurus: number;
  kalanKiraciBorcuKurus: number;
}

const json = (v: unknown) => JSON.stringify(v);
const IZ_UYGULA = "AVANS_UYGULA";

function nedenDogrula(v: unknown): string {
  const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (n.length < 3) throw new FinansHatasi("Neden yazmak zorunlu (en az 3 karakter).");
  if (n.length > 300) throw new FinansHatasi("Neden en fazla 300 karakter olabilir.");
  return n;
}

/** Motoru, mahsupPlanla ile aynı sıralama/tarih kuralıyla çalıştırır (ödemeler tarih+sıra). */
async function motorCalistir(c: Istemci, siteId: string, b: Awaited<ReturnType<typeof daireBaglami>>, ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string) {
  const { tah, od } = await motorGirdileri(c, b);
  const sirali = od.map((o, i) => ({ o, i })).sort((x, y) => (x.o.tarih < y.o.tarih ? -1 : x.o.tarih > y.o.tarih ? 1 : x.i - y.i)).map((x) => x.o);
  const borclar: Borc[] = tah.map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, mahsupDisi: t.mahsupDisi, sorumlu: t.sorumlu }));
  const hesapT = sirali.length && sirali[sirali.length - 1]!.tarih > bugun ? sirali[sirali.length - 1]!.tarih : bugun;
  const r = bakiyeHesapla(borclar, sirali.map((x) => ({ tarih: x.tarih, tutarKurus: x.tutarKurus, kapsam: x.kapsam })), hesapT, ayarDonustur(ayarSatiri));
  return { r, sirali, tah };
}

async function daireBaglamiId(c: Istemci, siteId: string, daireId: string) {
  const d = await c.daire.findFirstOrThrow({ where: { id: daireId, siteId }, include: { blok: true } });
  return daireBaglami(c, siteId, { daireKod: `${daireKodu(d.blok.ad, d.no)}` });
}

// ---------------------------------------------------------------- durum (okuma)
export async function malikAvansiDurumu(daireKod: string, bugun: string = BUGUN): Promise<MalikAvansiDurum> {
  const site = await siteGetir();
  const b = await daireBaglami(db as unknown as Istemci, site.id, { daireKod });
  const ayarSatiri = await db.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } });
  const { r } = await motorCalistir(db as unknown as Istemci, site.id, b, ayarSatiri, bugun);
  const uyg = await uygulamalariBul(db as unknown as Istemci, site.id, b.daireId);
  return { daireKod: b.daireKod, bekleyenKurus: r.malikAvansiBekleyenKurus, uygulanabilirKurus: r.malikAvansiUygulanabilirKurus, uygulamalar: uyg };
}

async function uygulamalariBul(c: Istemci, siteId: string, daireId: string): Promise<{ odemeId: string; tarih: string; tutarKurus: number }[]> {
  const l = await c.odeme.findMany({ where: { siteId, daireId, durum: "AKTIF", kaynak: "DEVIR", adinaOdenen: "KIRACI" }, orderBy: [{ tarih: "asc" }, { id: "asc" }] });
  const kiraci = new Set((await c.cariHesap.findMany({ where: { siteId, daireId, tur: "UYE_KIRACI" }, select: { id: true } })).map((x) => x.id));
  return l.filter((o) => o.cariId && !kiraci.has(o.cariId)).map((o) => ({ odemeId: o.id, tarih: iso(o.tarih), tutarKurus: o.tutarKurus }));
}

// ---------------------------------------------------------------- uygula
export async function malikAvansiKiraciyaUygula(g: { daireKod: string; tutarKurus: number; neden: string }, bugun: string = BUGUN): Promise<MalikAvansiUygulaSonuc> {
  const tutar = tutarDogrula(g.tutarKurus);
  const neden = nedenDogrula(g.neden);
  const site = await siteGetir();
  return db.$transaction((tx) => malikAvansiUygulaTx(tx, site.id, g.daireKod, tutar, neden, bugun), yeniTx);
}

export async function malikAvansiUygulaTx(tx: Istemci, siteId: string, daireKod: string, tutar: number, neden: string, bugun: string): Promise<MalikAvansiUygulaSonuc> {
  const b = await daireBaglami(tx, siteId, { daireKod });
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const kilit = await kilitGetir(tx, siteId);
  if (kilit && bugun < kilit) throw new FinansHatasi(`Dönem ${kilit} tarihine kadar kilitli; uygulama bugün tarihiyle yazılamaz.`);

  const { r, sirali } = await motorCalistir(tx, siteId, b, ayarSatiri, bugun);
  if (r.malikAvansiBekleyenKurus <= 0) throw new FinansHatasi("Bu dairede kiracı borcuna uygulanmayı bekleyen malik avansı yok.");
  if (r.malikAvansiUygulanabilirKurus <= 0) throw new FinansHatasi("Kiracının vadesi gelmiş açık borcu yok; malik avansı uygulanacak borç bulunamadı.");
  if (tutar > r.malikAvansiUygulanabilirKurus) throw new FinansHatasi(`En çok ${r.malikAvansiUygulanabilirKurus} kuruş uygulanabilir (bekleyen malik avansı ve kiracının vadesi gelmiş borcunun küçüğü).`);

  // Kaynak ödemelerden (eskiden yeniye) bölünecek parçalar.
  let kalanIstek = tutar;
  const parcalar: { odemeId: string; al: number }[] = [];
  for (const k of [...r.malikAvansiKalanlari].sort((x, y) => x.odemeSira - y.odemeSira)) {
    if (kalanIstek <= 0) break;
    const al = Math.min(k.kalanKurus, kalanIstek);
    parcalar.push({ odemeId: sirali[k.odemeSira]!.id, al });
    kalanIstek -= al;
  }
  if (kalanIstek !== 0) throw new FinansHatasi("Malik avansı kaynak ödemelerine dağıtılamadı.");

  const yeniOdemeler: { odemeId: string; tarih: string; tutarKurus: number; kaynakOdemeId: string; kaynakTarih: string }[] = [];
  for (const p of parcalar) {
    const d = await tx.odeme.findFirstOrThrow({ where: { id: p.odemeId, siteId, durum: "AKTIF", kaynak: "DEVIR" } });
    if (!d.cariId || !d.fisId) throw new FinansHatasi("Devir alacağının cari/açılış fişi bilgisi eksik.");
    await tx.odeme.update({ where: { id: d.id }, data: { durum: "IPTAL" } });
    await tx.mahsup.updateMany({ where: { siteId, odemeId: d.id, durum: "AKTIF" }, data: { durum: "IPTAL" } });
    let yeniKalanId: string | null = null;
    if (d.tutarKurus - p.al > 0) {
      const d1 = await tx.odeme.create({ data: { siteId, daireId: d.daireId, tutarKurus: d.tutarKurus - p.al, tarih: d.tarih, kaynak: "DEVIR", cariId: d.cariId, kasaHesapId: null, yontem: d.yontem, fisId: d.fisId, odeyenSifat: d.odeyenSifat, adinaOdenen: d.adinaOdenen } });
      yeniKalanId = d1.id;
      await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: d1.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: json({ kaynak: "DEVIR", tutarKurus: d1.tutarKurus, tarih: iso(d.tarih), bolunenOdemeId: d.id }), neden: `Malik devir avansı bölündü (RP-8): kalan parça. ${neden}` } });
    }
    const d2 = await tx.odeme.create({ data: { siteId, daireId: d.daireId, tutarKurus: p.al, tarih: gun(bugun), kaynak: "DEVIR", cariId: d.cariId, kasaHesapId: null, yontem: d.yontem, fisId: d.fisId, odeyenSifat: null, adinaOdenen: "KIRACI" } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: d.id, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: "AKTIF", tutarKurus: d.tutarKurus }), sonraki: json({ durum: "IPTAL", bolunme: { kalanOdemeId: yeniKalanId, uygulananOdemeId: d2.id, uygulananKurus: p.al } }), neden: `Malik devir avansı bölündü (RP-8): ${neden}` } });
    yeniOdemeler.push({ odemeId: d2.id, tarih: bugun, tutarKurus: p.al, kaynakOdemeId: d.id, kaynakTarih: iso(d.tarih) });
  }

  // DB mahsup dağılımı motorla eşitlenir (D1/D2 yeni; D'nin satırları yukarıda İPTAL).
  await mahsupYenile(tx, siteId, [b.daireId], ayarSatiri, bugun);

  // Tazminat artışı önce defterde yazılır (uygulanan tazminat 120'de alacaklanmadan borçlanmış olmalı) — tahsilat çekirdeğiyle aynı sıra.
  const { r: r2, tah } = await motorCalistir(tx, siteId, b, ayarSatiri, bugun);
  const cariDe = new Map(tah.map((t) => [t.id, t.cariId]));
  const motorTaz = new Map<string, number>();
  for (const x of r2.borclar) motorTaz.set(cariDe.get(x.id)!, (motorTaz.get(cariDe.get(x.id)!) ?? 0) + x.toplamTazminatTahakkuku);
  const idler = [...new Set([...motorTaz.keys(), ...b.cariler.map((c) => c.id)])];
  const yaz = await yazilmisTazminat(tx, siteId, idler);
  for (const cid of idler) {
    const f = tazminatFarkFisi({ tarih: bugun, cariId: cid, motorToplamTazminatKurus: motorTaz.get(cid) ?? 0, yazilmisTazminatKurus: yaz.get(cid) ?? 0, kaynakTur: "Odeme", kaynakId: yeniOdemeler[0]!.odemeId, siteId });
    if (f.satirlar.length && f.satirlar[0]!.borcKurus > 0) await fisYaz(tx, siteId, f, kilit);
  }

  // Her uygulanan parça için malik carisinden kiracı carisine mahsup fişi.
  const fisNolari: number[] = [];
  for (const y of yeniOdemeler) {
    const d2 = await tx.odeme.findFirstOrThrow({ where: { id: y.odemeId, siteId } });
    const mahsuplar = await tx.mahsup.findMany({ where: { siteId, odemeId: y.odemeId, durum: "AKTIF" }, include: { tahakkuk: { include: { kalem: true } } }, orderBy: { sira: "asc" } });
    const toplam = mahsuplar.reduce((t, m) => t + m.tutarKurus, 0);
    if (toplam !== d2.tutarKurus) throw new FinansHatasi(`Uygulanan tutar kiracı borcuna tam düşmedi (${toplam} / ${d2.tutarKurus} kuruş); işlem geri alındı.`);
    const gruplar = new Map<string, TahsilatKirilim[]>();
    for (const m of mahsuplar) {
      const cid = m.tahakkuk.cariId ?? b.malikCariId;
      if (cid === d2.cariId) throw new FinansHatasi("Uygulanan avans malik carisine ait borca düştü; işlem geri alındı."); // kapsam bozulmuş
      const l = gruplar.get(cid) ?? gruplar.set(cid, []).get(cid)!;
      const taz = m.tur === "TAZMINAT";
      const var_ = l.find((x) => x.kalemKodu === m.tahakkuk.kalem.kod && !!x.tazminat === taz);
      if (var_) var_.tutarKurus += m.tutarKurus; else l.push({ kalemKodu: m.tahakkuk.kalem.kod, tutarKurus: m.tutarKurus, tazminat: taz });
    }
    const fis = malikAvansiUygulamaFisi({ tarih: bugun, malikCariId: d2.cariId!, gruplar: [...gruplar].map(([cariId, kirilim]) => ({ cariId, kirilim })), aciklama: `Malik avansı kiracı borcuna uygulandı — ${neden}`, kaynakTur: "Odeme", kaynakId: d2.id, siteId });
    const yz = await fisYaz(tx, siteId, fis, kilit);
    fisNolari.push(yz.no);
    await tx.denetimIzi.create({
      data: { siteId, tablo: "Odeme", kayitId: d2.id, islem: IZ_UYGULA, kullanici: KULLANICI, sonraki: json({ daire: b.daireKod, tutarKurus: d2.tutarKurus, fisNo: yz.no, kaynaklar: [{ odemeId: y.kaynakOdemeId, tarih: y.kaynakTarih, tutarKurus: y.tutarKurus }], kirilim: [...gruplar].map(([cariId, kirilim]) => ({ cariId, kirilim })) }), neden },
    });
  }

  // Defteri motorla eşitle (tazminat gelir farkı, avans). Virman sonrası avans farkı 0 olmalı.
  await defterEsitle(tx, siteId, [b.daireId], bugun, yeniOdemeler[0]!.odemeId, ayarSatiri, kilit, "Odeme");

  const son = await motorCalistir(tx, siteId, b, ayarSatiri, bugun);
  return { daireKod: b.daireKod, uygulananKurus: tutar, odemeIdleri: yeniOdemeler.map((x) => x.odemeId), fisNolari, kalanBekleyenKurus: son.r.malikAvansiBekleyenKurus, kalanKiraciBorcuKurus: kiraciKalan(son.r, son.tah, b) };
}

function kiraciKalan(r: ReturnType<typeof bakiyeHesapla>, tah: { id: string; cariId: string }[], b: { cariler: { id: string; tur: string }[] }): number {
  const kiraci = new Set(b.cariler.filter((c) => c.tur === "UYE_KIRACI").map((c) => c.id));
  const cari = new Map(tah.map((t) => [t.id, t.cariId]));
  return r.borclar.filter((x) => kiraci.has(cari.get(x.id) ?? "")).reduce((t, x) => t + x.toplamKurus, 0);
}

// ---------------------------------------------------------------- geri al
export interface MalikAvansiGeriAlSonuc { odemeId: string; tersFisNolari: number[]; geriYazilanKurus: number }

export async function malikAvansiUygulamayiGeriAl(odemeId: string, neden: string, bugun: string = BUGUN): Promise<MalikAvansiGeriAlSonuc> {
  const n = nedenDogrula(neden);
  const site = await siteGetir();
  return db.$transaction((tx) => malikAvansiGeriAlTx(tx, site.id, odemeId, n, bugun), yeniTx);
}

export async function malikAvansiGeriAlTx(tx: Istemci, siteId: string, odemeId: string, neden: string, bugun: string): Promise<MalikAvansiGeriAlSonuc> {
  const o = await tx.odeme.findFirst({ where: { id: odemeId, siteId } });
  if (!o || o.kaynak !== "DEVIR" || o.adinaOdenen !== "KIRACI") throw new FinansHatasi("Bu kayıt malik avansının kiracı borcuna uygulaması değildir.");
  if (o.durum !== "AKTIF") throw new FinansHatasi("Bu uygulama zaten geri alınmış.");
  const iz = await tx.denetimIzi.findFirst({ where: { siteId, tablo: "Odeme", kayitId: odemeId, islem: IZ_UYGULA }, orderBy: { zaman: "desc" } });
  if (!iz?.sonraki) throw new FinansHatasi("Uygulamanın iz kaydı bulunamadı; geri alınamaz.");
  const kaynaklar = (JSON.parse(iz.sonraki) as { kaynaklar: { odemeId: string; tarih: string; tutarKurus: number }[] }).kaynaklar;
  const toplam = kaynaklar.reduce((t, k) => t + k.tutarKurus, 0);
  if (toplam !== o.tutarKurus || !kaynaklar.length) throw new FinansHatasi("Uygulamanın kaynak kaydı tutarla uyuşmuyor; geri alınamaz.");
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const kilit = await kilitGetir(tx, siteId);
  const tersTarih = kilit && kilit > bugun ? kilit : bugun;

  const fisler = await tx.yevmiyeFis.findMany({ where: { siteId, kaynakTur: "Odeme", kaynakId: odemeId, tur: "AVANS_MAHSUP", durum: "AKTIF" }, include: { satirlar: true } });
  const tersNolar: number[] = [];
  for (const f of fisler) {
    const ters = tersFis(fisDonustur(f), neden, tersTarih, { kilitTarihi: kilit }).ters;
    ters.kaynakTur = "Odeme"; ters.kaynakId = odemeId; ters.siteId = siteId;
    const y = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: f.id }, data: { durum: "TERS_EDILDI" } });
    tersNolar.push(y.no);
  }
  await tx.odeme.update({ where: { id: odemeId }, data: { durum: "IPTAL" } });
  await tx.mahsup.updateMany({ where: { siteId, odemeId, durum: "AKTIF" }, data: { durum: "IPTAL" } });
  // Malik devir alacağı eski tarihiyle yeniden yazılır (tek parça; toplam açılış fişiyle uyumlu kalır).
  for (const k of kaynaklar) {
    const yeni = await tx.odeme.create({ data: { siteId, daireId: o.daireId, tutarKurus: k.tutarKurus, tarih: gun(k.tarih), kaynak: "DEVIR", cariId: o.cariId, kasaHesapId: null, yontem: o.yontem, fisId: o.fisId, odeyenSifat: null, adinaOdenen: null } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: yeni.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: json({ kaynak: "DEVIR", tutarKurus: k.tutarKurus, tarih: k.tarih, geriAlinanUygulamaId: odemeId }), neden: `Malik avansı uygulaması geri alındı (RP-8): ${neden}` } });
  }
  await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: odemeId, islem: "IPTAL", kullanici: KULLANICI, onceki: json({ durum: "AKTIF", tutarKurus: o.tutarKurus }), sonraki: json({ durum: "IPTAL", tersFisNolari: tersNolar }), neden: `Malik avansı uygulaması geri alındı (RP-8): ${neden}` } });

  const b = await daireBaglamiId(tx, siteId, o.daireId);
  await mahsupYenile(tx, siteId, [b.daireId], ayarSatiri, bugun);
  await defterEsitle(tx, siteId, [b.daireId], bugun, odemeId, ayarSatiri, kilit, "Odeme");
  return { odemeId, tersFisNolari: tersNolar, geriYazilanKurus: toplam };
}
