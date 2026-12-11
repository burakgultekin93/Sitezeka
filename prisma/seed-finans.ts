// Finans çekirdeği backfill (V2-M2): cari/kasa/tedarikçi/gider grubu/aidat grubu + mevcut hareketlerin yevmiye fişleri.
// Saf fiş üretimi packages/muhasebe; burada yalnız DB yazımı. Açılış (devir) bakiyesi KULLANILMAZ.
import type { PrismaClient } from "@prisma/client";
import { bakiyeHesapla, DEMO_BUGUN, type Borc } from "../packages/hesap/src/index";
import {
  VARSAYILAN_HESAP_PLANI, acilisFisi, borclandirmaFisi, tahsilatFisi, tazminatFarkFisi, giderTahakkukFisi, giderOdemeFisi,
  giderAgaciSatirlari, ESKI_GRUP_KODU, type Fis, type KasaRef,
} from "../packages/muhasebe/src/index";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);

const TEDARIKCILER: { ad: string; grup: string; tur?: "PERSONEL" }[] = [
  { ad: "DEMO ELEKTRIK A.S. (ortak alan)", grup: "Elektrik" },
  { ad: "DEMO SU IDARESI", grup: "Su" },
  { ad: "DEMO ASANSOR BAKIM LTD.", grup: "Asansör" },
  { ad: "DEMO TEMIZLIK HIZMETLERI LTD.", grup: "Temizlik" },
  { ad: "DEMO GUVENLIK A.S.", grup: "Güvenlik" },
  { ad: "DEMO SIGORTA ACENTESI", grup: "Sigorta" },
  { ad: "DEMO PERSONEL — kapıcı maaşı (sahte)", grup: "Personel", tur: "PERSONEL" },
];

// V2-06: Aralık 2025 – Kasım 2026 aylık ortak gider geçmişi (kuruş). Eylül/Ekim'de mevcut seed giderleri (elektrik, su, asansör) tekrar yazılmaz.
// Kasım elektrik = Ekim'in %35 fazlası (1.126.000 × 1,35): "neden gider arttı" açıklaması yakalasın.
const AYLAR = ["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
const MEVCUT_SEED = new Set(["2026-09", "2026-10"]); // elektrik/su/asansör zaten var
interface Seri { kod: string; tedarikci: string; grup: string; kalem: "ELEKTRIK" | "SU" | "DIGER"; ode: number; tutar: number[]; mevcutAtla: boolean; etiket: string }
const SERILER: Seri[] = [
  { kod: "ELK", tedarikci: "DEMO ELEKTRIK A.S. (ortak alan)", grup: "Elektrik", kalem: "ELEKTRIK", ode: 18, mevcutAtla: true, etiket: "Elektrik",
    tutar: [1350000, 1420000, 1380000, 1210000, 1060000, 985000, 1015000, 1090000, 1068000, 0, 0, 1520100] },
  { kod: "SU", tedarikci: "DEMO SU IDARESI", grup: "Su", kalem: "SU", ode: 18, mevcutAtla: true, etiket: "Su",
    tutar: [372000, 366000, 358000, 380000, 391000, 405000, 418000, 436000, 429000, 0, 0, 405000] },
  { kod: "ASN", tedarikci: "DEMO ASANSOR BAKIM LTD.", grup: "Asansör", kalem: "DIGER", ode: 15, mevcutAtla: true, etiket: "Asansör bakım",
    tutar: [480000, 480000, 480000, 480000, 480000, 480000, 480000, 480000, 480000, 0, 0, 480000] },
  { kod: "PER", tedarikci: "DEMO PERSONEL — kapıcı maaşı (sahte)", grup: "Personel", kalem: "DIGER", ode: 27, mevcutAtla: false, etiket: "Personel maaşı",
    tutar: [2450000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000, 2650000] },
  { kod: "TEM", tedarikci: "DEMO TEMIZLIK HIZMETLERI LTD.", grup: "Temizlik", kalem: "DIGER", ode: 12, mevcutAtla: false, etiket: "Temizlik malzemesi",
    tutar: [175000, 182000, 168000, 190000, 176000, 184000, 179000, 188000, 181000, 186000, 188000, 192000] },
];

interface Olay { tarih: string; oncelik: number; seq: number; fis: Fis; sonra?: (fisId: string) => Promise<void> }

export interface FinansOzet { fis: number; cari: number }

export async function finansBackfill(prisma: PrismaClient, siteId: string, ayar: any): Promise<FinansOzet> {
  // 1) Hesap planı
  await prisma.hesap.createMany({ data: VARSAYILAN_HESAP_PLANI.map((h) => ({ siteId, kod: h.kod, ad: h.ad, tur: h.tur })) });

  // 2) Kasa/banka (IBAN yok)
  const kasaDb = {
    nakit: await prisma.kasaHesap.create({ data: { siteId, ad: "Nakit Kasa", tur: "KASA", hesapKod: "100", sira: 1 } }),
    banka1: await prisma.kasaHesap.create({ data: { siteId, ad: "Banka-1 (aidat)", tur: "BANKA", hesapKod: "102", sira: 2 } }),
    banka2: await prisma.kasaHesap.create({ data: { siteId, ad: "Banka-2 (yakıt)", tur: "BANKA", hesapKod: "102", sira: 3 } }),
  };
  const ref = (k: { id: string; hesapKod: string }): KasaRef => ({ kasaHesapId: k.id, hesapKod: k.hesapKod as "100" | "102" });
  const nakit = ref(kasaDb.nakit), banka1 = ref(kasaDb.banka1);
  await prisma.bankaHareket.updateMany({ where: { siteId }, data: { kasaHesapId: kasaDb.banka1.id } });

  // 3) Aidat grupları (mevcut tahakkuk tutarlarını DEĞİŞTİRMEZ; yalnız borçlandırma önizlemesi için)
  const standart = await prisma.aidatGrubu.create({ data: { siteId, ad: "Standart", tutarKurus: 105000 } });
  const dubleks = await prisma.aidatGrubu.create({ data: { siteId, ad: "Dubleks", tutarKurus: 150000 } });
  const daireler = await prisma.daire.findMany({ where: { siteId }, include: { blok: true, kisiler: { include: { kisi: true } } } });
  for (const d of daireler) await prisma.daire.update({ where: { id: d.id }, data: { aidatGrubuId: d.m2 >= 130 ? dubleks.id : standart.id } });

  // 4) Gider grupları + tedarikçiler (+ cari)
  const grupId: Record<string, string> = {};
  const grupHesap: Record<string, string> = {};
  // GD-1: iki seviyeli varsayılan ağaç; eski düz grup adları (Personel, Elektrik…) ilgili alt grubun id'sine eşlenir (seed akışı değişmez).
  {
    const satirlar = giderAgaciSatirlari();
    const anaId = new Map<string, string>();
    for (const a of satirlar.filter((x) => !x.ustKod)) anaId.set(a.kod, (await prisma.giderGrubu.create({ data: { siteId, ad: a.ad, hesapKod: a.hesapKod, kod: a.kod, sira: a.sira } })).id);
    const kodId = new Map<string, string>();
    const kodHesap = new Map<string, string>();
    for (const x of satirlar.filter((y) => y.ustKod)) {
      kodId.set(x.kod, (await prisma.giderGrubu.create({ data: { siteId, ad: x.ad, hesapKod: x.hesapKod, kalemKodu: x.kalemKodu, kod: x.kod, ustGrupId: anaId.get(x.ustKod!)!, sira: x.sira } })).id);
      kodHesap.set(x.kod, x.hesapKod);
    }
    for (const [eski, kod] of Object.entries(ESKI_GRUP_KODU)) { grupId[eski] = kodId.get(kod)!; grupHesap[eski] = kodHesap.get(kod)!; }
  }
  const tedId: Record<string, { id: string; cariId: string; grup: string }> = {};
  let n = 0;
  for (const t of TEDARIKCILER) {
    n++;
    const ted = await prisma.tedarikci.create({
      data: { siteId, ad: t.ad, tur: t.tur ?? "FIRMA", vergiNoSahte: `SAHTE-${String(n).padStart(4, "0")}`, giderGrubuId: grupId[t.grup]! },
    });
    const cari = await prisma.cariHesap.create({ data: { siteId, tur: t.tur === "PERSONEL" ? "PERSONEL" : "TEDARIKCI", tedarikciId: ted.id, ad: t.ad } });
    tedId[t.ad] = { id: ted.id, cariId: cari.id, grup: t.grup };
  }

  // 5) Üye carileri: malik (her daire) + kiracı (aktif kiracı kaydı olan daire)
  const malikCari: Record<string, string> = {}; // daireId -> cariId
  let cariSayisi = Object.keys(tedId).length;
  const sirali = [...daireler].sort((a, b) => (a.blok.ad === b.blok.ad ? Number(a.no) - Number(b.no) : a.blok.ad < b.blok.ad ? -1 : 1));
  for (const d of sirali) {
    const etiket = `${d.blok.ad[0]}-${d.no}`;
    const malik = d.kisiler.find((k) => k.rol === "MALIK");
    malikCari[d.id] = (await prisma.cariHesap.create({
      data: { siteId, tur: "UYE_MALIK", daireId: d.id, kisiId: malik?.kisiId, ad: `${etiket} — ${malik?.kisi.ad ?? "Malik"} (Malik)`, acilis: gun("2026-01-01") },
    })).id;
    cariSayisi++;
    for (const k of d.kisiler.filter((x) => x.rol === "KIRACI" && !x.bitis)) {
      await prisma.cariHesap.create({
        data: { siteId, tur: "UYE_KIRACI", daireId: d.id, kisiId: k.kisiId, ad: `${etiket} — ${k.kisi.ad} (Kiracı)`, acilis: k.baslangic },
      });
      cariSayisi++;
    }
  }

  // 6) Backfill: tahakkuk/ödeme -> malik carisi (ONAY-14 varsayılanı MALIK)
  const tahakkuklar = await prisma.tahakkuk.findMany({ where: { siteId, durum: "AKTIF" }, include: { kalem: true } });
  const odemeler = await prisma.odeme.findMany({
    where: { siteId, durum: "AKTIF" },
    include: { mahsuplar: { where: { durum: "AKTIF" }, include: { tahakkuk: { include: { kalem: true } } } } },
  });
  let seq = 0;
  const olaylar: Olay[] = [];
  const yazilmisTaz: Record<string, number> = {}; // cariId -> yazılmış tazminat

  // 6a) Borçlandırma fişleri: (kalem, dönem) başına toplu, tarih = dönemin 1'i
  const gruplar = new Map<string, typeof tahakkuklar>();
  for (const t of tahakkuklar) {
    const k = `${t.donem}|${t.kalem.kod}`;
    (gruplar.get(k) ?? gruplar.set(k, []).get(k)!).push(t);
  }
  for (const [k, liste] of [...gruplar.entries()].sort()) {
    const [donem, kalem] = k.split("|") as [string, string];
    const fis = borclandirmaFisi({
      tarih: `${donem}-01`, kalem, aciklama: `${kalem} ${donem} borçlandırma`, kaynakTur: "Tahakkuk", kaynakId: `${kalem}-${donem}`,
      paylar: liste.map((t) => ({ cariId: malikCari[t.daireId]!, tutarKurus: t.tutarKurus })),
    });
    olaylar.push({
      tarih: `${donem}-01`, oncelik: 0, seq: seq++, fis,
      sonra: async (fisId) => { await prisma.tahakkuk.updateMany({ where: { id: { in: liste.map((t) => t.id) } }, data: { fisId } }); },
    });
  }
  for (const d of daireler) await prisma.tahakkuk.updateMany({ where: { siteId, daireId: d.id }, data: { cariId: malikCari[d.id]! } });

  // 6b) Ödemeler: tazminat farkı (ödeme tarihi) + tahsilat fişi
  const hesapAyar = ayar;
  for (const d of sirali) {
    const cariId = malikCari[d.id]!;
    const borclar: Borc[] = tahakkuklar.filter((t) => t.daireId === d.id)
      .map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade) }));
    const od = odemeler.filter((o) => o.daireId === d.id)
      .map((o, i) => ({ o, i })).sort((x, y) => (iso(x.o.tarih) < iso(y.o.tarih) ? -1 : iso(x.o.tarih) > iso(y.o.tarih) ? 1 : x.i - y.i)).map((x) => x.o);
    yazilmisTaz[cariId] = 0;
    for (let k = 0; k < od.length; k++) {
      const o = od[k]!;
      const tarih = iso(o.tarih);
      const r = bakiyeHesapla(borclar, od.slice(0, k + 1).map((x) => ({ tarih: iso(x.tarih), tutarKurus: x.tutarKurus })), tarih, hesapAyar);
      const tz = tazminatFarkFisi({
        tarih, cariId, motorToplamTazminatKurus: r.toplamTazminatTahakkukKurus, yazilmisTazminatKurus: yazilmisTaz[cariId]!,
        kaynakTur: "Odeme", kaynakId: o.id,
      });
      if (tz.satirlar.length) {
        yazilmisTaz[cariId]! += tz.satirlar[0]!.borcKurus - tz.satirlar[0]!.alacakKurus;
        olaylar.push({ tarih, oncelik: 1, seq: seq++, fis: tz });
      }
      const kir = new Map<string, { kalemKodu: string; tutarKurus: number; tazminat: boolean }>();
      for (const m of o.mahsuplar) {
        const kod = m.tahakkuk.kalem.kod;
        const key = `${kod}|${m.tur}`;
        const x = kir.get(key) ?? { kalemKodu: kod, tutarKurus: 0, tazminat: m.tur === "TAZMINAT" };
        x.tutarKurus += m.tutarKurus;
        kir.set(key, x);
      }
      const mahsupToplam = [...kir.values()].reduce((s, x) => s + x.tutarKurus, 0);
      const kasa = o.kaynak === "BANKA" ? banka1 : nakit;
      const fis = tahsilatFisi({
        tarih, kasa, cariId, tutarKurus: o.tutarKurus, kirilim: [...kir.values()], avansKurus: o.tutarKurus - mahsupToplam,
        aciklama: `Tahsilat — ${d.blok.ad[0]}-${d.no}`, kaynakTur: "Odeme", kaynakId: o.id,
      });
      olaylar.push({
        tarih, oncelik: 2, seq: seq++, fis,
        sonra: async (fisId) => {
          await prisma.odeme.update({
            where: { id: o.id },
            data: { cariId, kasaHesapId: kasa.kasaHesapId, yontem: o.kaynak === "BANKA" ? "HAVALE_EFT" : "NAKIT", fisId, odeyenSifat: "MALIK", adinaOdenen: "MALIK" },
          });
        },
      });
    }
    // 6c) Hesap tarihi (DEMO_BUGUN) tazminat farkı
    const r = bakiyeHesapla(borclar, od.map((x) => ({ tarih: iso(x.tarih), tutarKurus: x.tutarKurus })), DEMO_BUGUN, hesapAyar);
    const tz = tazminatFarkFisi({
      tarih: DEMO_BUGUN, cariId, motorToplamTazminatKurus: r.toplamTazminatTahakkukKurus, yazilmisTazminatKurus: yazilmisTaz[cariId]!,
      kaynakTur: "TazminatCalistir", kaynakId: DEMO_BUGUN,
    });
    if (tz.satirlar.length) {
      yazilmisTaz[cariId]! += tz.satirlar[0]!.borcKurus - tz.satirlar[0]!.alacakKurus;
      olaylar.push({ tarih: DEMO_BUGUN, oncelik: 3, seq: seq++, fis: tz });
    }
  }

  // 7) Giderler: ONAYLI -> tahakkuk fişi (aidattan karşılanan: dağıtılmaz, yalnız 7xx/320). Eylül giderleri ödenmiş (Banka-1);
  //    Ekim giderleri "Ödenecekler" demosu için ödenmemiş bırakılır.
  const giderler = await prisma.gider.findMany({ where: { siteId, durum: "ONAYLI" }, include: { kalem: true }, orderBy: [{ donem: "asc" }, { olusturma: "asc" }] });
  let belgeSira = 0;
  for (const g of giderler) {
    const ted = tedId[g.tedarikci];
    if (!ted) continue;
    belgeSira++;
    const belgeNo = `FTR-2026-${String(belgeSira).padStart(4, "0")}`;
    const belgeTarihi = `${g.donem}-02`;
    const grupAd = g.tedarikci.includes("ELEKTRIK") ? "Elektrik" : g.tedarikci.includes("SU ") ? "Su" : ted.grup;
    await prisma.gider.update({ where: { id: g.id }, data: { tedarikciId: ted.id, giderGrubuId: grupId[grupAd]!, belgeNo, belgeTarihi: gun(belgeTarihi) } });
    olaylar.push({
      tarih: belgeTarihi, oncelik: 0, seq: seq++,
      fis: giderTahakkukFisi({
        tarih: belgeTarihi, giderHesapKod: grupHesap[grupAd]!, tedarikciCariId: ted.cariId, tutarKurus: g.tutarKurus,
        aciklama: `${g.tedarikci} ${g.donem} faturası`, kaynakTur: "Gider", kaynakId: g.id, belgeNo, karsiTaraf: g.tedarikci,
      }),
      sonra: async (fisId) => { await prisma.gider.update({ where: { id: g.id }, data: { fisId } }); },
    });
    if (g.donem <= "2026-09") {
      const odTarih = iso(g.sonOdeme ?? gun(belgeTarihi));
      const fis = giderOdemeFisi({
        tarih: odTarih, kasa: banka1, tutarKurus: g.tutarKurus, tedarikciCariId: ted.cariId, giderTutarKurus: g.tutarKurus, oncekiOdenenKurus: 0,
        aciklama: `${g.tedarikci} ${g.donem} ödemesi`, kaynakTur: "Gider", kaynakId: g.id, belgeNo, karsiTaraf: g.tedarikci,
      });
      olaylar.push({
        tarih: odTarih, oncelik: 2, seq: seq++, fis,
        sonra: async (fisId) => {
          await prisma.giderOdeme.create({ data: { siteId, giderId: g.id, tutarKurus: g.tutarKurus, tarih: gun(odTarih), kasaHesapId: banka1.kasaHesapId, yontem: "HAVALE_EFT", fisId } });
        },
      });
    }
  }


  // 7b) V2-06: aylık gider geçmişi (Aralık 2025 – Kasım 2026). Hepsi ONAYLI + Banka-1'den ödenmiş; aidattan karşılanır (dağıtım/Tahakkuk YOK → borçlar değişmez).
  //     Ödenmemiş (Ödenecekler demosu) yalnız yukarıdaki Ekim giderleridir.
  const kalemDb = await prisma.kalem.findMany({ where: { siteId } });
  const kalemId = (kod: string) => kalemDb.find((k) => k.kod === kod)!.id;
  for (const sr of SERILER) {
    const ted = tedId[sr.tedarikci]!;
    for (let i = 0; i < AYLAR.length; i++) {
      const donem = AYLAR[i]!;
      if (sr.mevcutAtla && MEVCUT_SEED.has(donem)) continue;
      const tutar = sr.tutar[i]!;
      const belgeNo = `FTR-${donem}-${sr.kod}`;
      const belgeTarihi = `${donem}-02`;
      const odTarih = `${donem}-${String(sr.ode).padStart(2, "0")}`;
      const g = await prisma.gider.create({
        data: {
          siteId, kalemId: kalemId(sr.kalem), tedarikci: sr.tedarikci, donem, tutarKurus: tutar, sonOdeme: gun(odTarih), dagitimAnahtari: "ESIT",
          durum: "ONAYLI", belgeDosya: "AIDATTAN_KARSILANDI", tedarikciId: ted.id, giderGrubuId: grupId[sr.grup]!, belgeNo, belgeTarihi: gun(belgeTarihi), aciklama: `${sr.etiket} ${donem}`,
        },
      });
      const personel = sr.kod === "PER";
      olaylar.push({
        tarih: belgeTarihi, oncelik: 0, seq: seq++,
        fis: giderTahakkukFisi({
          tarih: belgeTarihi, giderHesapKod: grupHesap[sr.grup]!, tedarikciCariId: ted.cariId, tutarKurus: tutar, personel,
          aciklama: `${sr.etiket} ${donem}`, kaynakTur: "Gider", kaynakId: g.id, belgeNo, karsiTaraf: sr.tedarikci,
        }),
        sonra: async (fisId) => { await prisma.gider.update({ where: { id: g.id }, data: { fisId } }); },
      });
      olaylar.push({
        tarih: odTarih, oncelik: 2, seq: seq++,
        fis: giderOdemeFisi({
          tarih: odTarih, kasa: banka1, tutarKurus: tutar, tedarikciCariId: ted.cariId, personel, giderTutarKurus: tutar, oncekiOdenenKurus: 0,
          aciklama: `${sr.etiket} ${donem} ödemesi`, kaynakTur: "Gider", kaynakId: g.id, belgeNo, karsiTaraf: sr.tedarikci,
        }),
        sonra: async (fisId) => {
          await prisma.giderOdeme.create({ data: { siteId, giderId: g.id, tutarKurus: tutar, tarih: gun(odTarih), kasaHesapId: banka1.kasaHesapId, yontem: "HAVALE_EFT", fisId } });
        },
      });
    }
  }

  // 7c) Banka-1 hiçbir anda negatife düşmesin: gerekirse 01.12.2025 açılış (devir) fişi ile Banka-1'e devir bakiyesi (500 Sermaye/fon karşılığı).
  //     Tahakkuk/cari etkisi yoktur; borç rakamları değişmez. Marj: 50.000 ₺; 10.000 ₺'ye yukarı yuvarlanır.
  {
    const sirala = (a: Olay, b: Olay) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : a.oncelik - b.oncelik || a.seq - b.seq);
    let kum = 0, enDusuk = 0;
    for (const o of [...olaylar].sort(sirala)) for (const x of o.fis.satirlar) if (x.kasaHesapId === banka1.kasaHesapId) { kum += x.borcKurus - x.alacakKurus; enDusuk = Math.min(enDusuk, kum); }
    const MARJ = 5_000_000, YUVARLA = 1_000_000;
    if (enDusuk < 0) {
      const tutar = Math.ceil((MARJ - enDusuk) / YUVARLA) * YUVARLA;
      olaylar.push({
        tarih: "2025-12-01", oncelik: -1, seq: seq++,
        fis: acilisFisi({ tarih: "2025-12-01", aciklama: "Açılış / devir bakiyesi — Banka-1 (demo)", kaynakTur: "Acilis", kaynakId: "demo-acilis-2025-12", kasalar: [{ ...banka1, tutarKurus: tutar }] }),
      });
    }
  }

  // 8) Fişleri kronolojik yaz (no ardışık, boşluksuz)
  olaylar.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : a.oncelik - b.oncelik || a.seq - b.seq));
  let no = 0;
  for (const o of olaylar) {
    no++;
    const f = o.fis;
    const kayit = await prisma.yevmiyeFis.create({
      data: {
        siteId, no, tarih: gun(f.tarih), tur: f.tur as any, aciklama: f.aciklama, kaynakTur: f.kaynakTur, kaynakId: f.kaynakId,
        belgeNo: f.belgeNo, karsiTaraf: f.karsiTaraf, durum: "AKTIF", olusturan: "seed",
        satirlar: {
          create: f.satirlar.map((s, i) => ({
            siteId, sira: i + 1, hesapKod: s.hesapKod, cariId: s.cariId, kasaHesapId: s.kasaHesapId, kalemKodu: s.kalemKodu as any,
            borcKurus: s.borcKurus, alacakKurus: s.alacakKurus, aciklama: s.aciklama,
          })),
        },
      },
    });
    if (o.sonra) await o.sonra(kayit.id);
  }
  await prisma.siteAyar.update({ where: { siteId }, data: { sonFisNo: no } });

  // 9) Demo: uygulanmamış taslak "Aralık aidatı" borçlandırması (demo anında uygulanır)
  await prisma.borclandirmaIslem.create({
    data: {
      siteId, ad: "Aralık 2026 aidatı", kalem: "AIDAT", yontem: "GRUP", donem: "2026-12", vade: gun("2026-12-05"), sorumluKural: "MALIK",
      kapsam: JSON.stringify({ tur: "TUM_SITE" }), durum: "TASLAK", uygulamaTarihi: gun("2026-12-01"),
    },
  });

  // 10) F-1 demo: "Asansör yenileme" 6 taksitli borçlandırma PLANI (TASLAK = tahakkuk/yevmiye YOK; ileri tarihli listede "Tahmin").
  // Toplam 360.000,00 TL, taksit başı 60.000,00 TL, arsa payına göre; ilk taksit Ocak 2027 (vade ayın 1'i). Bakiye/120 etkilenmez.
  for (let i = 1; i <= 6; i++) {
    const donem = `2027-${String(i).padStart(2, "0")}`;
    const ad = `Asansör yenileme ${i}/6`;
    const girdi = { tur: "DEMIRBAS", donem, vade: `${donem}-01`, yontem: "ARSA_PAYI", tutarKurus: 6_000_000, hedef: "TUMU", aciklama: ad, sorumlu: "MALIK" };
    await prisma.borclandirmaIslem.create({
      data: {
        siteId, ad, kalem: "DEMIRBAS", yontem: "ARSA_PAYI", donem, toplamKurus: 6_000_000, vade: gun(`${donem}-01`), sorumluKural: "MALIK",
        kapsam: JSON.stringify({ surum: 1, girdi }), durum: "TASLAK", uygulamaTarihi: gun(`${donem}-01`),
      },
    });
  }
  return { fis: no, cari: cariSayisi };
}

/**
 * V3-D2: seed ödemelerinin hepsine makbuz. Ödeme + fiş + mahsup DEĞİŞMEZ (yevmiye/bakiye aynı kalır); yalnız Makbuz satırı eklenir.
 * No: yıl içinde ödeme tarihine (sonra giriş sırasına) göre 1..N; tutar/tarih/yöntem/kasa/cari ödemeyle birebir.
 * finansBackfill'den SONRA çağrılır (ödemelerde cariId/kasaHesapId/yontem/fisId dolu olmalı).
 */
export async function makbuzSeed(prisma: PrismaClient, siteId: string): Promise<number> {
  const odemeler = await prisma.odeme.findMany({ where: { siteId, durum: "AKTIF" }, orderBy: [{ tarih: "asc" }, { olusturma: "asc" }, { id: "asc" }] });
  const sayac = new Map<number, number>();
  for (const o of odemeler) {
    if (!o.cariId || !o.kasaHesapId) throw new Error(`Makbuz seed: ödeme ${o.id} cari/kasa eksik (finansBackfill önce çalışmalı).`);
    const yil = o.tarih.getUTCFullYear();
    const no = (sayac.get(yil) ?? 0) + 1;
    sayac.set(yil, no);
    const m = await prisma.makbuz.create({
      data: { siteId, no, yil, odemeId: o.id, cariId: o.cariId, tarih: o.tarih, tutarKurus: o.tutarKurus, yontem: o.yontem, kasaHesapId: o.kasaHesapId, odeyenSifat: o.odeyenSifat ?? "MALIK", adinaOdenen: o.adinaOdenen ?? "MALIK" },
    });
    await prisma.denetimIzi.create({
      data: { siteId, tablo: "Makbuz", kayitId: m.id, islem: "OLUSTUR", kullanici: "seed", sonraki: JSON.stringify({ no: `${yil}-${String(no).padStart(6, "0")}`, odemeId: o.id, tutarKurus: o.tutarKurus }), neden: "Demo seed: tahsilat makbuzu" },
    });
  }
  await prisma.siteAyar.update({ where: { siteId }, data: { sonMakbuzNo: odemeler.length } });
  return odemeler.length;
}

/**
 * P0-5: 3 bekleyen sakin ödeme bildirimi (panel rozeti = 3). Bakiye/yevmiye DEĞİŞMEZ (onaylanana dek).
 *  A-2: 2.439,02 TL, 02.11 — banka hareketi "ODMEE A-2" (01.11, aynı tutar) ile NET eşleşir (açıklamada daire kodu; borç tutardan büyük, avans oluşmaz).
 *  B-11: 1.050,00 TL, 26.11 — eşleşen hareket yok (yönetici bankada görüp elle onaylar ya da reddeder).
 *  B-15: 1.111,59 TL, 26.11 — "OZLEM AKGUL AIDAT" hareketi tutar+tarihle uyar ama açıklamada daire kodu yok (net değil, doğrulama ister).
 */
export async function bildirimSeed(prisma: PrismaClient, siteId: string, daireId: Record<string, string>): Promise<number> {
  const liste = [
    { d: "A-2", kurus: 243902, tarih: "2026-11-02", not: "Havale yaptım, açıklamaya daire numarasını yazdım." },
    { d: "B-11", kurus: 105000, tarih: "2026-11-26", not: "Kasım aidatı için EFT yaptım." },
    { d: "B-15", kurus: 111159, tarih: "2026-11-26", not: null },
  ];
  for (const x of liste) {
    const b = await prisma.odemeBildirimi.create({ data: { siteId, daireId: daireId[x.d]!, tutarKurus: x.kurus, tarih: gun(x.tarih), not: x.not, bildiren: `sakin:${x.d}` } });
    await prisma.denetimIzi.create({
      data: { siteId, tablo: "OdemeBildirimi", kayitId: b.id, islem: "OLUSTUR", kullanici: `sakin:${x.d}`, sonraki: JSON.stringify({ durum: "BEKLIYOR", tutarKurus: x.kurus, tarih: x.tarih }), neden: "Demo seed: sakin ödeme bildirimi; yönetici onayı bekliyor" },
    });
  }
  return liste.length;
}
