import { PrismaClient, type KalemKodu, type Periyot, type YukumlulukTuru } from "@prisma/client";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { bakiyeHesapla, giderDagit, type Borc } from "../packages/hesap/src/index";
import { icraSeed } from "./seed-hukuk";
import { talimatSeed } from "./seed-talimat";
import { kvkkSeed } from "./seed-kvkk";
import { sakinSeed } from "./seed-sakin";
import { yetkiSeed } from "./seed-yetki";
import { bildirimSeed, finansBackfill, makbuzSeed } from "./seed-finans";
import { iletisimSayacSeed } from "./seed-v2";
import { planlariTohumla } from "../apps/web/src/lib/veri/ticari-tohum";

// PIL-A: pilot/gerçek kurulumda (DEMO_MODE=false) seed KESİN çalışmaz.
if (process.env.DEMO_MODE === "false") { console.error("seed: DEMO_MODE=false iken çalışmaz (gerçek veri korunur)."); process.exit(1); }

const prisma = new PrismaClient();
const DIR = resolve(__dirname, "../demo-dosyalar/demo-veri");
const oku = <T>(f: string): T => JSON.parse(readFileSync(resolve(DIR, f), "utf8")) as T;
const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const DEMO_AD = "Kalevar Demo Sitesi";
const ESKI_DEMO_AD = "Demo Sitesi"; // legacy (V1) demo siteleri; demo:sifirla bunları da siler

const KALEM_AD: Record<string, string> = {
  AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer",
};
const PERIYOT: Record<string, Periyot> = { aylik: "AYLIK", "6ay": "ALTI_AYLIK", yillik: "YILLIK", "yaz-kis": "MEVSIMLIK" };

/** "1500,00" -> 150000 (kuruş, Float yok). Negatif desteklenir. */
function kurus(s: string): number {
  const m = /^(-?)(\d+)(?:,(\d{1,2}))?$/.exec(s.trim());
  if (!m) throw new Error(`Geçersiz tutar: ${s}`);
  const v = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0") || "0");
  return m[1] ? -v : v;
}
const trTarih = (s: string) => { const [g, a, y] = s.split("."); return gun(`${y}-${a!.padStart(2, "0")}-${g!.padStart(2, "0")}`); };

async function temizle() {
  const siteler = await prisma.site.findMany({ where: { ad: { in: [DEMO_AD, ESKI_DEMO_AD] } }, select: { id: true } });
  for (const { id: siteId } of siteler) {
    const w = { siteId };
    await prisma.sakinDavet.deleteMany({ where: w }); // P1-1-B (daireden önce)
    await prisma.yonetimPlaniOneri.deleteMany({ where: w }); // YP-AI (plan ve belgeden önce)
    await prisma.yonetimPlani.deleteMany({ where: w });
    await prisma.siteBelgesi.deleteMany({ where: w });
    await prisma.duyuru.deleteMany({ where: w });
    await prisma.rizaKaydi.deleteMany({ where: w }); // V3-H2b
    await prisma.aydinlatmaOkundu.deleteMany({ where: w });
    await prisma.kvkkBasvuru.deleteMany({ where: w });
    await prisma.bankaTalimatSatiri.deleteMany({ where: w }); // F-2 (talimattan önce)
    await prisma.bankaTalimati.deleteMany({ where: w });
    await prisma.hukukBelgesi.deleteMany({ where: w }); // V2-10 (daireden önce)
    await prisma.hukukDosyasi.deleteMany({ where: w });
    await prisma.icraDosyasi.deleteMany({ where: w }); // P1-7b (daireden önce)
    await prisma.avukat.deleteMany({ where: w });
    await prisma.iletisimAlici.deleteMany({ where: w });
    await prisma.iletisimGonderim.deleteMany({ where: w });
    await prisma.iletisimSablon.deleteMany({ where: w });
    await prisma.sayacOkuma.deleteMany({ where: w });
    await prisma.sayacDagitim.deleteMany({ where: w });
    await prisma.sayac.deleteMany({ where: w });
    await prisma.yevmiyeSatir.deleteMany({ where: w });
    await prisma.yevmiyeFis.deleteMany({ where: w });
    await prisma.odemeBildirimi.deleteMany({ where: w }); // P0-5 (daireden önce)
    await prisma.makbuz.deleteMany({ where: w });
    await prisma.giderOdeme.deleteMany({ where: w });
    await prisma.hariciGelir.deleteMany({ where: w });
    await prisma.borclandirmaIslem.deleteMany({ where: w });
    await prisma.borclandirmaPlan.deleteMany({ where: w });
    await prisma.mahsup.deleteMany({ where: w });
    await prisma.odeme.deleteMany({ where: w });
    await prisma.bankaHareket.deleteMany({ where: w });
    await prisma.giderDagitim.deleteMany({ where: w });
    await prisma.tahakkuk.deleteMany({ where: w });
    await prisma.gider.deleteMany({ where: w });
    await prisma.karar.deleteMany({ where: w });
    await prisma.oy.deleteMany({ where: w });
    await prisma.katilim.deleteMany({ where: w });
    await prisma.gundemMaddesi.deleteMany({ where: w });
    await prisma.toplanti.deleteMany({ where: w });
    await prisma.yukumlulukKaydi.deleteMany({ where: w });
    await prisma.yukumluluk.deleteMany({ where: w });
    await prisma.daireKisi.deleteMany({ where: w });
    await prisma.kisi.deleteMany({ where: w });
    await prisma.daire.deleteMany({ where: w });
    await prisma.aidatGrubu.deleteMany({ where: w });
    await prisma.cariHesap.deleteMany({ where: w });
    await prisma.kasaHesap.deleteMany({ where: w });
    await prisma.tedarikci.deleteMany({ where: w });
    await prisma.giderGrubu.deleteMany({ where: w });
    await prisma.hesap.deleteMany({ where: w });
    await prisma.blok.deleteMany({ where: w });
    await prisma.kalem.deleteMany({ where: w });
    await prisma.taslakMesaj.deleteMany({ where: w });
    await prisma.duzeltmeTalebi.deleteMany({ where: w }); // KY-B
    await prisma.kullaniciIzin.deleteMany({ where: w });
    await prisma.kullaniciRol.deleteMany({ where: w }); // V2-09 (Kullanici kayıtları kalır; roller yeniden yazılır)
    await prisma.denetimIzi.deleteMany({ where: w });
    await prisma.odemeKaydi.deleteMany({ where: w }); // ticari sürüm B1
    await prisma.faturaBilgisi.deleteMany({ where: w });
    await prisma.abonelik.deleteMany({ where: w });
    await prisma.siteAyar.deleteMany({ where: w });
    await prisma.site.delete({ where: { id: siteId } });
  }
}

async function main() {
  const siteJ = oku<any>("site.json");
  const kisiJ = oku<any>("kisiler.json");
  const thJ = oku<any>("tahakkuklar.json");
  const odJ = oku<any>("odemeler.json");
  const ykJ = oku<any>("yukumlulukler.json");
  const csv = readFileSync(resolve(DIR, "banka-ekstresi.csv"), "utf8");
  const referans = gun(siteJ.referansTarih);

  await temizle();
  const site = await prisma.site.create({ data: { ad: siteJ.ad, devirTarihi: new Date(), ayar: { create: {} } } }); // SIL-1: demo sitesi devredilmiş sayılır (kalıcı silme kapalı)
  const siteId = site.id;
  // Ticari sürüm B1: platform planları + demo site aboneliği (sistem planı PILOT: ücretsiz, bitişsiz). Plan/PlanFiyat siteId'siz platform tablolarıdır; temizle() onlara dokunmaz.
  await planlariTohumla(prisma);
  await prisma.abonelik.create({ data: { siteId, planKodu: "PILOT", durum: "PILOT" } });

  const blokId: Record<string, string> = {};
  for (const b of siteJ.bloklar) blokId[b.kod] = (await prisma.blok.create({ data: { siteId, ad: b.ad } })).id;

  const kisiSayisi: Record<string, number> = {};
  for (const k of kisiJ.kisiler) kisiSayisi[k.daireId] = (kisiSayisi[k.daireId] ?? 0) + 1;

  const daireId: Record<string, string> = {};
  for (const d of siteJ.daireler) {
    daireId[d.id] = (await prisma.daire.create({
      data: {
        siteId, blokId: blokId[d.blok]!, no: String(d.no), m2: d.m2, kisiSayisi: kisiSayisi[d.id] ?? 1,
        arsaPayi: d.arsaPayi.pay, arsaPayiPayda: d.arsaPayi.payda,
      },
    })).id;
  }

  // KK-1b demo: ilk malik kişilerinin bir kısmında (SAHTE) posta adresi; kalanı boş ("adres girilmedi" örneği).
  const SAHTE_ADRESLER = [
    "Örnek Mah. Sahte Sok. No:3 D:2 Çankaya/Ankara", "Deneme Cad. No:14 D:7 Kadıköy/İstanbul", "Test Mah. 1001. Sok. No:5 Bornova/İzmir",
    "Kurgu Mah. Hayali Sok. No:22 D:4 Nilüfer/Bursa", "Ornek Sitesi Yanı, Gerçek Dışı Cad. No:9 Muratpaşa/Antalya",
  ];
  let kisiSira = 0;
  for (const k of kisiJ.kisiler) {
    const adres = k.rol === "malik" && kisiSira < SAHTE_ADRESLER.length ? SAHTE_ADRESLER[kisiSira++]! : null;
    const kisi = await prisma.kisi.create({
      // P1-1 demo: "telefonsuz daire" örneği için A-9 ve A-10 kişilerinin telefonu boş (para/bakiye etkisi yok).
      data: { siteId, ad: `${k.ad} ${k.soyad}`, telefon: ["A-9", "A-10"].includes(k.daireId) ? null : k.telefon, eposta: k.eposta, adres },
    });
    await prisma.daireKisi.create({
      data: {
        siteId, daireId: daireId[k.daireId]!, kisiId: kisi.id,
        rol: k.rol === "malik" ? "MALIK" : "KIRACI", baslangic: gun("2026-01-01"),
      },
    });
  }

  const kalemId: Record<string, string> = {};
  for (const kod of Object.keys(KALEM_AD)) {
    kalemId[kod] = (await prisma.kalem.create({ data: { siteId, kod: kod as KalemKodu, ad: KALEM_AD[kod]! } })).id;
  }

  const thId: Record<string, string> = {};
  for (const t of thJ.tahakkuklar) {
    thId[t.id] = (await prisma.tahakkuk.create({
      data: {
        siteId, daireId: daireId[t.daireId]!, kalemId: kalemId[t.kalemKod]!, donem: t.donem,
        tutarKurus: t.tutar, vade: gun(t.vade), aciklama: `${t.kalemAd} ${t.donem}`,
      },
    })).id;
  }

  // Mahsup: tek doğruluk kaynağı hesap motoru (JSON'daki eşleme kullanılmaz).
  const ayarDb = await prisma.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const ayar = {
    gecikmeYontemi: ayarDb.gecikmeYontemi, gecikmeOraniAylik: ayarDb.gecikmeOraniAylik, gecikmeBolen: ayarDb.gecikmeBolen,
    mahsupSirasi: ayarDb.mahsupSirasi, tazminatSirasi: ayarDb.tazminatSirasi, kalemSirasi: ayarDb.kalemSirasi,
  } as any;
  const HESAP_TARIHI = siteJ.referansTarih as string;
  const tahakkukKayitlari = await prisma.tahakkuk.findMany({ where: { siteId }, include: { kalem: true } });
  let mahsupSayisi = 0;
  const odemeKayitlari: { id: string; daireId: string; tarih: string; tutarKurus: number }[] = [];
  for (const o of odJ.odemeler) {
    const odeme = await prisma.odeme.create({
      data: {
        siteId, daireId: daireId[o.daireId]!, tutarKurus: o.tutar, tarih: gun(o.tarih),
        kaynak: o.yontem === "nakit" ? "MANUEL" : "BANKA",
      },
    });
    odemeKayitlari.push({ id: odeme.id, daireId: odeme.daireId, tarih: o.tarih, tutarKurus: o.tutar });
  }
  for (const dId of Object.values(daireId)) {
    const borclar: Borc[] = tahakkukKayitlari.filter((t) => t.daireId === dId)
      .map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: t.vade.toISOString().slice(0, 10) }));
    // Kronolojik sıra (motorla aynı: tarih, sonra giriş sırası)
    const od = odemeKayitlari.filter((o) => o.daireId === dId)
      .map((o, i) => ({ o, i })).sort((x, y) => (x.o.tarih < y.o.tarih ? -1 : x.o.tarih > y.o.tarih ? 1 : x.i - y.i)).map((x) => x.o);
    let onceki = 0;
    for (let k = 1; k <= od.length; k++) {
      const r = bakiyeHesapla(borclar, od.slice(0, k).map((o) => ({ tarih: o.tarih, tutarKurus: o.tutarKurus })), HESAP_TARIHI, ayar);
      let sira = 1;
      for (const m of r.mahsuplar.slice(onceki)) {
        await prisma.mahsup.create({
          data: { siteId, odemeId: od[k - 1]!.id, tahakkukId: m.borcId, tur: m.tur, tutarKurus: m.tutarKurus, sira: sira++ },
        });
        mahsupSayisi++;
      }
      onceki = r.mahsuplar.length;
    }
  }

  const satirlar = csv.split(/\r?\n/).slice(1).filter((s) => s.trim());
  const hash = createHash("sha256").update(csv).digest("hex");
  for (const s of satirlar) {
    const [tarih, aciklama, tutar] = s.split(";");
    await prisma.bankaHareket.create({
      data: { siteId, tarih: trTarih(tarih!), aciklama: aciklama!, tutarKurus: kurus(tutar!), hamSatir: s, dosyaHash: hash, durum: "YENI" },
    });
  }

  // Başlangıç: JSON'daki en erken olayın ayı (en geç 2026-06-01). Motor ile DB aynı olayları üretsin (ör. hidrofor 6 aylık: Mayıs/Kasım).
  const ykBaslangic = (id: string): string => {
    const donemler = ykJ.olaylar.filter((e: any) => e.yukumlulukId === id).map((e: any) => e.donem as string).sort();
    const ilk = donemler[0] ? `${donemler[0]}-01` : "2026-06-01";
    return ilk < "2026-06-01" ? ilk : "2026-06-01";
  };
  const ykId: Record<string, string> = {};
  for (const y of ykJ.yukumlulukler) {
    ykId[y.id] = (await prisma.yukumluluk.create({
      data: { siteId, ad: y.ad, tur: String(y.tur).toUpperCase() as YukumlulukTuru, periyot: PERIYOT[y.periyot] ?? "AYLIK", baslangic: gun(ykBaslangic(y.id)),
        vadeGunu: y.vadeGun === "SON_GUN" ? 0 : Number(y.vadeGun ?? 15),
        aylar: y.periyot === "yaz-kis" ? JSON.stringify(y.aylar ?? [6, 11]) : (y.aylar ? JSON.stringify(y.aylar) : null),
        bitis: y.bitis ? gun(y.bitis) : null, sorumlu: y.tedarikci ?? null },
    })).id;
  }
  for (const e of ykJ.olaylar) {
    const yapildi = e.durum === "yapildi";
    await prisma.yukumlulukKaydi.create({
      data: {
        siteId, yukumlulukId: ykId[e.yukumlulukId]!, donem: e.donem, sonTarih: gun(e.vade),
        durum: yapildi ? "YAPILDI" : gun(e.vade) < referans ? "GECIKTI" : "BEKLIYOR",
        tamamlanma: yapildi && e.tamamlanmaTarihi ? gun(e.tamamlanmaTarihi) : null,
      },
    });
  }
  // Ortak giderler (Eylül/Ekim 2026): ONAYLI, aidattan karşılanmış kabul edilir -> Tahakkuk OLUŞTURULMAZ (borçlar değişmez).
  // İşaret: Gider.belgeDosya = AIDATTAN_KARSILANDI (apps/web/src/lib/veri/fatura.ts → AIDATTAN_KARSILANDI ile aynı tutulmalı) (fatura kaynaklı giderlerde belgeDosya bu değerde değildir).
  const daireSatirlari = await prisma.daire.findMany({ where: { siteId }, include: { blok: true }, orderBy: [{ blok: { ad: "asc" } }, { no: "asc" }] });
  daireSatirlari.sort((x, y) => (x.blok.ad === y.blok.ad ? Number(x.no) - Number(y.no) : x.blok.ad < y.blok.ad ? -1 : 1));
  const bolumler = daireSatirlari.map((d) => ({ id: d.id, arsaPayi: d.arsaPayi })); // payda tüm dairelerde aynı (12000)
  const ORTAK_GIDERLER: { donem: string; kalem: string; tedarikci: string; tutar: number; anahtar: "ESIT" | "ARSA_PAYI"; sonOdeme: string }[] = [
    { donem: "2026-09", kalem: "ELEKTRIK", tedarikci: "DEMO ELEKTRIK A.S. (ortak alan)", tutar: 1084000, anahtar: "ARSA_PAYI", sonOdeme: "2026-09-20" },
    { donem: "2026-09", kalem: "SU", tedarikci: "DEMO SU IDARESI", tutar: 412000, anahtar: "ESIT", sonOdeme: "2026-09-20" },
    { donem: "2026-09", kalem: "DIGER", tedarikci: "DEMO ASANSOR BAKIM LTD.", tutar: 480000, anahtar: "ESIT", sonOdeme: "2026-09-15" },
    { donem: "2026-10", kalem: "ELEKTRIK", tedarikci: "DEMO ELEKTRIK A.S. (ortak alan)", tutar: 1126000, anahtar: "ARSA_PAYI", sonOdeme: "2026-10-20" },
    { donem: "2026-10", kalem: "SU", tedarikci: "DEMO SU IDARESI", tutar: 398000, anahtar: "ESIT", sonOdeme: "2026-10-20" },
    { donem: "2026-10", kalem: "DIGER", tedarikci: "DEMO ASANSOR BAKIM LTD.", tutar: 480000, anahtar: "ESIT", sonOdeme: "2026-10-15" },
  ];
  for (const g of ORTAK_GIDERLER) {
    const gider = await prisma.gider.create({
      data: { siteId, kalemId: kalemId[g.kalem]!, tedarikci: g.tedarikci, donem: g.donem, tutarKurus: g.tutar, sonOdeme: gun(g.sonOdeme),
        dagitimAnahtari: g.anahtar, durum: "ONAYLI", belgeDosya: "AIDATTAN_KARSILANDI", aciklama: `${g.tedarikci} ${g.donem} faturası` },
    });
    for (const p of giderDagit(g.tutar, bolumler, g.anahtar)) {
      await prisma.giderDagitim.create({ data: { siteId, giderId: gider.id, daireId: p.id, tutarKurus: p.payKurus } });
    }
  }
  // Genel kurul demo: 1 TASLAK olağan toplantı + hukukun önerdiği standart gündem (sablonlar/README).
  const toplanti = await prisma.toplanti.create({
    data: {
      siteId, tur: "OLAGAN", birinciTarih: gun("2027-01-15"), ikinciTarih: gun("2027-01-22"), saat: "19:00",
      yer: "Site toplantı salonu (demo)", durum: "TASLAK",
    },
  });
  const GUNDEM = [
    "Divan oluşturulması (başkan, yazman, oy toplayıcı seçimi)",
    "Yönetim kurulu/yöneticinin faaliyet ve hesap raporunun görüşülmesi, ibrası",
    "Denetçi raporunun okunması",
    "Bir sonraki dönem işletme projesi ve aidat/avans miktarının belirlenmesi",
    "Yöneticinin seçilmesi / görev süresi",
    "Dilek ve temenniler",
  ];
  for (let i = 0; i < GUNDEM.length; i++) {
    await prisma.gundemMaddesi.create({ data: { siteId, toplantiId: toplanti.id, sira: i + 1, baslik: GUNDEM[i]!, nisapTuru: "BASIT" } });
  }
  const fin = await finansBackfill(prisma, siteId, ayar);
  console.log(`Finans: ${fin.fis} fiş, ${fin.cari} cari`);
  console.log(`V3-D2: ${await makbuzSeed(prisma, siteId)} makbuz`);
  console.log(`P0-5: ${await bildirimSeed(prisma, siteId, daireId)} bekleyen ödeme bildirimi`);
  console.log(`P1-7b: ${await icraSeed(prisma, siteId, daireId)} sahte icra dosyası`);
  console.log(`F-2: ${await talimatSeed(prisma, siteId)} satırlı demo ödeme talimatı (TASLAK)`);
  const kv = await kvkkSeed(prisma, siteId);
  console.log(`V3-H2b: ${kv.riza} rıza kaydı, ${kv.okundu} okundu, ${kv.basvuru} KVKK başvurusu`);
  const v2 = await iletisimSayacSeed(prisma, siteId);
  console.log(`V2-07/08: ${v2.sablon} şablon, ${v2.sayac} sayaç, ${v2.okuma} okuma`);
  // V2-09: demo kullanıcılar (TAMAMEN SAHTE telefon; giriş kodu DEMO'da ekranda gösterilir)
  const DEMO_KULLANICI = [
    { telefon: "05550000001", ad: "Demo Yönetici", rol: "YONETICI" as const },
    { telefon: "05550000002", ad: "Demo Denetçi", rol: "DENETCI" as const },
    { telefon: "05550000003", ad: "Demo Kurul Üyesi", rol: "KURUL_UYESI" as const },
    { telefon: "05550000007", ad: "Demo Sakin (B-7)", rol: "SAKIN" as const },
  ];
  for (const k of DEMO_KULLANICI) {
    const u = await prisma.kullanici.upsert({ where: { telefon: k.telefon }, update: { ad: k.ad, aktif: true }, create: { telefon: k.telefon, ad: k.ad } });
    await prisma.kullaniciRol.create({ data: { kullaniciId: u.id, siteId, rol: k.rol, daireId: k.rol === "SAKIN" ? daireId["B-7"]! : null } });
  }
  const sk = await sakinSeed(prisma, siteId, daireId);
  console.log(`P1-1-B: ${sk.davet} sakin daveti, ${sk.belge} site belgesi, ${sk.duyuru} duyuru`);
  // YP-AI: 1 sahte örnek plan (YPT-2 benzeri; belge dosyası yok, öneri satırı yok -> ekran "Kontrol et" ile üretir). Gerçek plan metni YOK.
  await prisma.yonetimPlani.create({ data: { siteId, surum: 1, kaynak: "MANUEL", durum: "TASLAK", olusturan: "yonetici", alanlarJson: JSON.stringify({
    dagitimEsasi: { deger: "ARSA_PAYI", durum: "BULUNDU" }, gecikmeOrani: { deger: "0.10", durum: "BULUNDU", kaynakSayfa: 4 },
    gecikmeYontemi: { deger: "TAM_AY", durum: "BULUNDU", kaynakSayfa: 4 }, aidatVadeGunu: { deger: 5, durum: "BULUNDU" },
    cagriSuresiGun: { deger: 15, durum: "BULUNDU" }, tebligatUsulu: { deger: ["IMZA", "TAAHHUTLU"], durum: "BULUNDU" },
  }) } });
  const yt = await yetkiSeed(prisma, siteId);
  console.log(`KY-B: ${yt.kullanici} KULLANICI rolü, ${yt.bekleyen} bekleyen + ${yt.gecmis} geçmiş düzeltme talebi`);
  console.log(`Seed tamam: ${siteJ.daireler.length} daire, ${kisiJ.kisiler.length} kişi, ${thJ.tahakkuklar.length} tahakkuk, ${odJ.odemeler.length} ödeme, ${mahsupSayisi} mahsup, ${satirlar.length} banka hareketi, ${ykJ.olaylar.length} yükümlülük kaydı`);
}

main().finally(() => prisma.$disconnect());
