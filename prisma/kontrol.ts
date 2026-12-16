// Seed doğrulama: pnpm exec tsx prisma/kontrol.ts
import { PrismaClient } from "@prisma/client";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { eksikListesi, type Kayit, type Yukumluluk } from "../packages/takvim/src/index";
import { bakiyeHesapla, DEMO_BUGUN, type Borc } from "../packages/hesap/src/index";
import { fisHatalari, mizan, kasaDefteri, uzlastirma, type Fis } from "../packages/muhasebe/src/index";

const prisma = new PrismaClient();
const HESAP_TARIHI = DEMO_BUGUN;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const tl = (k: number) => `${Math.trunc(k / 100)},${String(Math.abs(k % 100)).padStart(2, "0")}`;

async function main() {
  const site = await prisma.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" }, include: { ayar: true } });
  const siteId = site.id;
  const sayim = {
    daire: await prisma.daire.count({ where: { siteId } }),
    kisiKaydi: await prisma.daireKisi.count({ where: { siteId } }),
    bankaHareketi: await prisma.bankaHareket.count({ where: { siteId } }),
  };
  console.log(sayim);
  let hata = sayim.daire !== 48 || sayim.kisiKaydi !== 62 || sayim.bankaHareketi !== 200;
  const a = site.ayar!;
  const ayar = {
    gecikmeYontemi: a.gecikmeYontemi, gecikmeOraniAylik: a.gecikmeOraniAylik, gecikmeBolen: a.gecikmeBolen,
    mahsupSirasi: a.mahsupSirasi, tazminatSirasi: a.tazminatSirasi, kalemSirasi: a.kalemSirasi,
    tazminatsizKalemler: [...(a.devirTazminat ? [] : ["DEVIR"]), ...(a.avansTazminat ? [] : ["ISLETME_AVANSI"])], // P6-B + RP-7 (ayarDonustur ile aynı)
  } as any;

  const daireler = await prisma.daire.findMany({
    where: { siteId },
    include: {
      blok: true,
      tahakkuklar: { where: { durum: "AKTIF" }, include: { kalem: true, mahsuplar: { where: { durum: "AKTIF" } } } },
      odemeler: { where: { durum: "AKTIF" } },
    },
  });
  const borclular: { no: number; ay: number; anapara: number; tazminat: number; toplam: number }[] = [];
  let fark = 0;
  const vadesiGecmisBorclu: string[] = [];
  const motorDaire = new Map<string, { borc: number; defter: number; alacak: number; vg: number; yk: number; tazKalan: number; tazTah: number }>();
  const cezaDis = new Set((await prisma.cezaKarari.findMany({ where: { durum: { in: ["AKTIF", "ITIRAZLI"] }, tahakkukId: { not: null } }, select: { tahakkukId: true } })).map((x) => x.tahakkukId!));
  for (const d of daireler) {
    const borclar: Borc[] = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade), mahsupDisi: cezaDis.has(t.id) }));
    const r = bakiyeHesapla(borclar, d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus })), HESAP_TARIHI, ayar);
    // YK-B: defter 120 beklenen = vadesi gelmiş borç + muhasebe fişi kesilmiş yaklaşan (fişsiz yaklaşan 120'ye girmez)
    const fisliSet = new Set(d.tahakkuklar.filter((t) => t.fisId).map((t) => t.id));
    const defterBeklenen = r.borclar.filter((b) => b.vade <= HESAP_TARIHI || fisliSet.has(b.id)).reduce((t, b) => t + b.toplamKurus, 0);
    motorDaire.set(d.id, { borc: r.borcBakiyesiKurus, defter: defterBeklenen, alacak: r.alacakBakiyesiKurus, vg: r.vadesiGelmisKurus, yk: r.yaklasanKurus, tazKalan: r.tazminatKalanToplamKurus, tazTah: r.toplamTazminatTahakkukKurus });
    // DB tarafı: tahakkuk - mahsup (kalem bazında)
    const db: Record<string, { anapara: number; tazminatOdenen: number }> = {};
    const mot: Record<string, { anapara: number; tazminatTah: number }> = {};
    for (const t of d.tahakkuklar) {
      const k = (db[t.kalem.kod] ??= { anapara: 0, tazminatOdenen: 0 });
      k.anapara += t.tutarKurus;
      for (const m of t.mahsuplar) { if (m.tur === "ANAPARA") k.anapara -= m.tutarKurus; else k.tazminatOdenen += m.tutarKurus; }
    }
    const tazOdenenMotor: Record<string, number> = {};
    for (const m of r.mahsuplar) if (m.tur === "TAZMINAT") {
      const kod = r.borclar.find((b) => b.id === m.borcId)!.kalem;
      tazOdenenMotor[kod] = (tazOdenenMotor[kod] ?? 0) + m.tutarKurus;
    }
    for (const b of r.borclar) (mot[b.kalem] ??= { anapara: 0, tazminatTah: 0 }), (mot[b.kalem]!.anapara += b.anaparaKurus), (mot[b.kalem]!.tazminatTah += b.toplamTazminatTahakkuku);
    for (const kod of new Set([...Object.keys(db), ...Object.keys(mot)])) {
      const x = db[kod] ?? { anapara: 0, tazminatOdenen: 0 };
      const y = mot[kod] ?? { anapara: 0, tazminatTah: 0 };
      const f1 = x.anapara - y.anapara;
      const f2 = x.tazminatOdenen - (tazOdenenMotor[kod] ?? 0);
      if (f1 !== 0 || f2 !== 0) {
        fark++;
        console.log(`FARK ${d.blok.ad} ${d.no} ${kod}: anapara ${f1} kuruş, ödenen tazminat ${f2} kuruş`);
      }
    }
    if (r.borclar.some((b) => b.anaparaKurus > 0 && b.vade <= HESAP_TARIHI)) vadesiGecmisBorclu.push(`${d.blok.ad[0]}-${d.no}`);
    if (d.blok.ad !== "B Blok") continue;
    const acikAidatAy = new Set(
      r.borclar.filter((b) => b.kalem === "AIDAT" && b.anaparaKurus > 0 && b.vade <= HESAP_TARIHI)
        .map((b) => d.tahakkuklar.find((t) => t.id === b.id)!.donem),
    ).size;
    if (acikAidatAy >= 3) borclular.push({ no: Number(d.no), ay: acikAidatAy, anapara: r.anaparaToplamKurus, tazminat: r.tazminatKalanToplamKurus, toplam: r.borcBakiyesiKurus });
  }
  console.log(`Motor-DB karşılaştırma: ${daireler.length} daire, fark sayısı ${fark}`);
  if (fark > 0) hata = true;

  // Vadesi geçmiş anapara borcu olan daire sayısı: README'deki beklenen liste ile karşılaştır.
  vadesiGecmisBorclu.sort();
  const readme = readFileSync(resolve(__dirname, "../demo-dosyalar/demo-veri/README.md"), "utf8");
  const bolum = readme.split("## Borç özeti")[1]?.split("### B blok")[0] ?? "";
  const beklenen = [...bolum.matchAll(/^\| ([ABC]-\d+) \|/gm)].map((m) => m[1]!).sort();
  const beklenenSayi = Number(/daire sayısı: \*\*(\d+)\*\*/.exec(bolum)?.[1] ?? NaN);
  console.log(`Vadesi geçmiş anapara borcu olan daire sayısı: ${vadesiGecmisBorclu.length} (README: ${beklenenSayi}) -> ${vadesiGecmisBorclu.join(", ")}`);
  if (beklenenSayi !== vadesiGecmisBorclu.length || beklenen.join() !== vadesiGecmisBorclu.join()) {
    console.log(`HATA: README beklenen liste farklı: ${beklenen.join(", ")}`);
    hata = true;
  }
  // Takvim: DB'den kurulan yükümlülüklerle Kasım 2026 eksikleri README ile aynı (4) olmalı (motor = DB = JSON).
  {
    const [yk, kk] = await Promise.all([
      prisma.yukumluluk.findMany({ where: { siteId } }), prisma.yukumlulukKaydi.findMany({ where: { siteId } }),
    ]);
    const yuk: Yukumluluk[] = yk.map((y) => ({
      id: y.id, ad: y.ad, kategori: y.tur, periyot: y.periyot, baslangic: iso(y.baslangic), ...(y.bitis ? { bitis: iso(y.bitis) } : {}),
      vadeGunu: y.vadeGunu === 0 ? "SON_GUN" : y.vadeGunu, ...(y.aylar ? { aylar: JSON.parse(y.aylar) as number[] } : {}), aktif: y.aktif,
    }));
    const kayit: Kayit[] = kk.map((k) => ({ yukumlulukId: k.yukumlulukId, donem: k.donem, durum: k.durum, tamamlanma: k.tamamlanma ? iso(k.tamamlanma) : null }));
    const ykJson = JSON.parse(readFileSync(resolve(__dirname, "../demo-dosyalar/demo-veri/yukumlulukler.json"), "utf8")) as { yukumlulukler: { id: string; ad: string }[] };
    const idOf = new Map(ykJson.yukumlulukler.map((y) => [y.ad, y.id]));
    const kasim = eksikListesi(yuk, kayit, HESAP_TARIHI, { baslangic: "2026-06-01" }).eksikler
      .filter((o) => o.donem === "2026-11").map((o) => idOf.get(o.ad) ?? o.ad).sort();
    const rb = readme.match(/\*\*Eksik yükümlülükler[^\n]*/)?.[0] ?? "";
    const beklenenEksik = [...rb.matchAll(/(YK-\d+)/g)].map((m) => m[1]!).sort();
    console.log(`Takvim Kasım 2026 eksik: ${kasim.length} -> ${kasim.join(", ")} (README: ${beklenenEksik.join(", ")})`);
    if (kasim.length !== 4 || kasim.join() !== beklenenEksik.join()) { console.log("HATA: Kasım eksikleri README ile uyuşmuyor"); hata = true; }
  }
  // Ortak giderler: ONAYLI, dağıtım toplamı = gider tutarı, aidattan karşılandı işareti var, ek tahakkuk yok.
  {
    const giderler = await prisma.gider.findMany({ where: { siteId, belgeDosya: "AIDATTAN_KARSILANDI", dagitimlar: { some: {} } }, include: { dagitimlar: true } }); // V2-S2 giderKaydet (dağıtımsız, aidatla karşılanan) kayıtları hariç
    const bozuk = giderler.filter((g) => g.durum !== "ONAYLI" || g.dagitimlar.reduce((s, x) => s + x.tutarKurus, 0) !== g.tutarKurus || g.dagitimlar.length !== 48);
    const giderTahakkuk = await prisma.tahakkuk.count({ where: { siteId, giderId: { in: giderler.map((g) => g.id) } } });
    console.log(`Ortak gider: ${giderler.length} kayıt, bozuk ${bozuk.length}, bağlı tahakkuk ${giderTahakkuk}`);
    if (giderler.length !== 6 || bozuk.length > 0 || giderTahakkuk > 0) hata = true;
  }
  // GA-2: ONAYLI her giderin açıklaması (Gider.aciklama) en az 3 karakter.
  {
    const aciklamasiz = (await prisma.gider.findMany({ where: { siteId, durum: "ONAYLI" }, select: { aciklama: true } })).filter((g) => g.aciklama.trim().length < 3).length;
    console.log(`Gider açıklaması (GA-2): açıklamasız onaylı gider ${aciklamasiz}`);
    if (aciklamasiz > 0) hata = true;
  }

  // KR-2: kurulum taslağı (siteId'siz belgelenmiş istisna) 30 günden eski olmamalı; Daire.kat yalnız metin/boş.
  {
    const eski = await prisma.kurulumTaslagi.count({ where: { guncellendi: { lt: new Date(Date.now() - 30 * 86_400_000) } } });
    console.log(`Kurulum taslağı (KR-2): 30 günü aşan taslak ${eski}`);
    if (eski > 0) hata = true;
  }

  // ===== Finans çekirdeği K-A..K-F (V2-M2) =====
  {
    const fk = await prisma.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: { orderBy: { sira: "asc" } } }, orderBy: { no: "asc" } });
    const fisler: Fis[] = fk.map((f) => ({
      id: f.id, siteId, no: f.no, tarih: iso(f.tarih), tur: f.tur, aciklama: f.aciklama, kaynakTur: f.kaynakTur ?? undefined, kaynakId: f.kaynakId ?? undefined,
      durum: f.durum, tersiOlanFisId: f.tersiOlanFisId ?? undefined,
      satirlar: f.satirlar.map((x) => ({
        hesapKod: x.hesapKod, cariId: x.cariId ?? undefined, kasaHesapId: x.kasaHesapId ?? undefined, kalemKodu: x.kalemKodu ?? undefined,
        borcKurus: x.borcKurus, alacakKurus: x.alacakKurus,
      })),
    }));
    const kontrol = (ad: string, ok: boolean, ayrinti = "") => { console.log(`${ok ? "OK  " : "HATA"} ${ad}${ayrinti ? " — " + ayrinti : ""}`); if (!ok) hata = true; };
    // K-A: her fiş geçerli ve dengeli; numara ardışık
    const kotu = fisler.filter((f) => fisHatalari(f).length > 0);
    kontrol("K-A fişler dengeli/geçerli", kotu.length === 0, `${fisler.length} fiş, hatalı ${kotu.length}${kotu[0] ? " ilk #" + kotu[0].no + ": " + fisHatalari(kotu[0]!).join("; ") : ""}`);
    kontrol("K-A fiş no ardışık, sonFisNo tutarlı", fisler.every((f, i) => f.no === i + 1) && site.ayar!.sonFisNo === fisler.length);
    // UM-1: menü konumu tercihi yalnız UST | SOL | boş
    kontrol("UM-1 Kullanici.menuKonumu geçerli", (await prisma.kullanici.count({ where: { menuKonumu: { notIn: ["UST", "SOL"] } } })) === 0);
    // K-B: mizan
    const mz = mizan(fisler);
    kontrol("K-B mizan borç = alacak", mz.dengeli, `toplam ${tl(mz.toplamBorcKurus)} TL, ${mz.satirlar.length} hesap`);
    console.log("MİZAN: " + mz.satirlar.map((x) => `${x.hesapKod}:${tl(x.borcToplamKurus)}/${tl(x.alacakToplamKurus)}`).join(" "));
    // K-C: cari kimliği (120 = motor borç, 340 = motor alacak). Motor daire düzeyindedir: daire = malik carisi + kiracı carisi toplamı
    // (fiş satırlarının cariId'si daireId'ye çevrilip toplanır; tedarikçi carileri değişmez).
    const cariler = await prisma.cariHesap.findMany({ where: { siteId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
    const cariDaire = new Map(cariler.map((c) => [c.id, c.daireId!]));
    const fisDaire: Fis[] = fisler.map((f) => ({ ...f, satirlar: f.satirlar.map((x) => (x.cariId && cariDaire.has(x.cariId) ? { ...x, cariId: cariDaire.get(x.cariId)! } : x)) }));
    const uz = uzlastirma(fisDaire, [...new Set(cariDaire.values())].map((daireId) => ({ cariId: daireId, borcBakiyesiKurus: motorDaire.get(daireId)?.defter ?? 0, alacakBakiyesiKurus: motorDaire.get(daireId)?.alacak ?? 0 })));
    kontrol("K-C daire uzlaşma (malik+kiracı 120/340 = motor)", uz.tamam, `${uz.kontrolEdilenCari} daire, fark ${uz.farklar.length}`);
    for (const x of uz.farklar.slice(0, 10)) console.log("   ", JSON.stringify(x));
    // K-D: kasa/banka bakiyeleri = bağımsız hesap (ödemeler − gider ödemeleri), ≥ 0
    const kasalar = await prisma.kasaHesap.findMany({ where: { siteId }, orderBy: { sira: "asc" } });
    const od = await prisma.odeme.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
    const go = await prisma.giderOdeme.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
    const hg = await prisma.hariciGelir.groupBy({ by: ["kasaHesapId"], where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
    const kasaOzet: string[] = [];
    for (const k of kasalar) {
      const defter = kasaDefteri(fisler, k.id).kapanisBakiyeKurus;
      // + aktif harici gelir ± aktif virman (V2-S2); iptaller ters fişle zaten kasa defterinde net sıfırdır.
      const virman = fisler.filter((f) => f.tur === "VIRMAN" && f.durum === "AKTIF").reduce((t, f) => t + f.satirlar.filter((x) => x.kasaHesapId === k.id).reduce((u, x) => u + x.borcKurus - x.alacakKurus, 0), 0);
      const bag = (od.find((x) => x.kasaHesapId === k.id)?._sum.tutarKurus ?? 0) - (go.find((x) => x.kasaHesapId === k.id)?._sum.tutarKurus ?? 0)
        + (hg.find((x) => x.kasaHesapId === k.id)?._sum.tutarKurus ?? 0) + virman
        + fisler.filter((f) => f.tur === "ACILIS" && f.durum === "AKTIF").reduce((t, f) => t + f.satirlar.filter((x) => x.kasaHesapId === k.id).reduce((u, x) => u + x.borcKurus - x.alacakKurus, 0), 0); // açılış (devir) bakiyesi
      kasaOzet.push(`${k.ad}=${tl(defter)}`);
      kontrol(`K-D ${k.ad} defter = ödeme+harici gelir±virman−gider ödemesi, ≥ 0`, defter === bag && defter >= 0, `${tl(defter)} TL`);
    }
    console.log("KASA/BANKA: " + kasaOzet.join(" | "));
    // K-E: gelir (600+601+602+603) = aktif tahakkuk toplamı + harici gelir
    const gelir = mz.satirlar.filter((x) => ["600", "601", "602", "6021", "6022", "6023", "603"].includes(x.hesapKod)).reduce((s, x) => s + x.alacakToplamKurus - x.borcToplamKurus, 0);
    const thTop = (await prisma.tahakkuk.aggregate({ where: { siteId, durum: "AKTIF", fisId: { not: null }, kalem: { kod: { not: "DEVIR" } } }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0; // RP-7: devir gelir değildir (açılış fişi 500); YK-B: gelir yalnız fişi kesilmiş (vadesi gelmiş) tahakkuktan
    const hgTop = (await prisma.hariciGelir.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
    kontrol("K-E gelir hesapları = tahakkuk + harici gelir", gelir === thTop + hgTop, `${tl(gelir)} = ${tl(thTop)} + ${tl(hgTop)}`);
    // Tazminat 642 (ONAY-65): gelir tahsil edilince yazılır
    const tz642 = mz.satirlar.find((x) => x.hesapKod === "642");
    kontrol("642 gecikme tazminatı (tahsil edilen) fişleri yazılmış", !!tz642 && tz642.alacakToplamKurus - tz642.borcToplamKurus > 0, tz642 ? tl(tz642.alacakToplamKurus - tz642.borcToplamKurus) : "yok");
    // K-J (RP-3b): tek sakin borcu tanımı + ONAY-65 mutabakatı. (K-H/K-I adları ticari sürümde kullanımda.)
    {
      // K-J1: her daire: defter 120 = vadesi gelmiş (anapara + tazminat) + yaklaşan; defter 340 = motor alacak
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
      const fisliDeg = await prisma.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null } });
      const vadesiGelmisFissiz = await prisma.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null, vade: { lte: new Date(`${HESAP_TARIHI}T00:00:00.000Z`) }, OR: [{ islemId: { not: null } }, { giderId: { not: null } }] } });
      kotuK += vadesiGelmisFissiz; // YK-B: vadesi gelmiş borçlandırma/fatura tahakkuku fişsiz kalamaz (vadesiGelenleriFisle)
      kontrol("K-J1 her daire: defter 120 = vadesi gelmiş borç + fişli yaklaşan, defter 340 = avans; vadesi gelmiş fişsiz tahakkuk yok", kotuK === 0, `uyumsuz ${kotuK}, fişsiz aktif tahakkuk ${fisliDeg}${fisliDeg ? " (vadesi gelmemiş = Yaklaşan, fişi vade gününde kesilir)" : ""}`);
      // K-J2: ONAY-65: 380 = Σ motor kalan tazminat; 642 = Σ (tahakkuk eden − kalan) tazminat
      const net = (k: string) => { const x = mz.satirlar.find((y) => y.hesapKod === k); return x ? x.alacakToplamKurus - x.borcToplamKurus : 0; };
      const kalanT = [...motorDaire.values()].reduce((t, m) => t + m.tazKalan, 0), tahT = [...motorDaire.values()].reduce((t, m) => t + m.tazTah, 0);
      kontrol("K-J2 ONAY-65: 380 = kalan tazminat, 642 = tahsil edilen tazminat", net("380") === kalanT && net("642") === tahT - kalanT, `380 ${tl(net("380"))} / kalan ${tl(kalanT)}; 642 ${tl(net("642"))} / tahsil ${tl(tahT - kalanT)}`);
    }
    // K-F: kilit rakamlar (B-3, B-7, panel 16, takvim 4 yukarıda doğrulanır)
    const b3 = borclular.find((b) => b.no === 3), b7 = borclular.find((b) => b.no === 7);
    kontrol("K-F B-3 = 18.241,33 ve B-7 = 4.589,78", b3?.toplam === 1824133 && b7?.toplam === 458978, `${tl(b3?.toplam ?? 0)} / ${tl(b7?.toplam ?? 0)}`);
    kontrol("K-F panel 16 gecikmiş daire", vadesiGecmisBorclu.length === 16);
    // K-G (V3-D2): makbuz = ödeme (tutar, tarih, cari, kasa) ve yıl içinde no ardışık 1..N (iptal makbuz da no tüketir)
    const mkbzlar = await prisma.makbuz.findMany({ where: { siteId }, });
    const odMap = new Map((await prisma.odeme.findMany({ where: { siteId } })).map((o) => [o.id, o]));
    const uyumsuz = mkbzlar.filter((m) => { const o = odMap.get(m.odemeId); return !o || o.tutarKurus !== m.tutarKurus || iso(o.tarih) !== iso(m.tarih) || o.cariId !== m.cariId || o.kasaHesapId !== m.kasaHesapId; }).length;
    const noSirasiOk = [...new Set(mkbzlar.map((m) => m.yil))].every((y) => { const l = mkbzlar.filter((m) => m.yil === y).map((m) => m.no).sort((a, b) => a - b); return l.every((n, i) => n === i + 1); });
    kontrol("K-G makbuz = ödeme (tutar/tarih/cari/kasa), no ardışık", uyumsuz === 0 && noSirasiOk, `${mkbzlar.length} makbuz, uyumsuz ${uyumsuz}`);
    // K-H2 (RP4-2/RP4-6): fişsiz Odeme/Gider yok. Aktif Odeme ve ONAYLI Gider her zaman muhasebe fişine bağlıdır (banka onayı ve fatura dağıtımı tek transaction).
    const fissizOdeme = await prisma.odeme.count({ where: { siteId, durum: "AKTIF", fisId: null } });
    const fissizGider = await prisma.gider.count({ where: { siteId, durum: "ONAYLI", fisId: null } });
    kontrol("K-H2 fişsiz Odeme/Gider = 0 (onarım: pilot.sh fis-onarim)", fissizOdeme === 0 && fissizGider === 0, `fişsiz ödeme ${fissizOdeme}, fişsiz gider ${fissizGider}`);
    // K-H3 (RP-7 / RP4-1): açılış (devir) fişindeki 120 DEVIR borcu = aktif DEVIR Tahakkuk; 340 DEVIR alacağı = aktif Odeme(kaynak DEVIR). Devir yalnız defterde kalamaz.
    {
      const acilisSat = await prisma.yevmiyeSatir.findMany({ where: { siteId, kalemKodu: "DEVIR", cariId: { not: null }, fis: { tur: "ACILIS", durum: "AKTIF" } }, select: { hesapKod: true, borcKurus: true, alacakKurus: true, cariId: true } });
      const uyeCari = new Set((await prisma.cariHesap.findMany({ where: { siteId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } }, select: { id: true } })).map((x) => x.id));
      const defB = acilisSat.filter((x) => x.hesapKod === "120" && uyeCari.has(x.cariId!)).reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
      const defA = acilisSat.filter((x) => x.hesapKod === "340" && uyeCari.has(x.cariId!)).reduce((s, x) => s + x.alacakKurus - x.borcKurus, 0);
      const motB = (await prisma.tahakkuk.aggregate({ where: { siteId, durum: "AKTIF", kalem: { kod: "DEVIR" }, fisId: { not: null } }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
      const motA = (await prisma.odeme.aggregate({ where: { siteId, durum: "AKTIF", kaynak: "DEVIR" }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
      kontrol("K-H3 devir: defter 120/340 DEVIR = motor Tahakkuk/Odeme (onarım: pilot.sh devir-onarim)", defB === motB && defA === motA, `borç ${defB}/${motB}, alacak ${defA}/${motA}`);
    }
    // Referans bütünlüğü: her cari/kasa etiketi var
    const cariIds = new Set((await prisma.cariHesap.findMany({ where: { siteId }, select: { id: true } })).map((c) => c.id));
    const yetim = fisler.flatMap((f) => f.satirlar).filter((x) => x.cariId && !cariIds.has(x.cariId)).length;
    kontrol("Satır cariId yetim değil", yetim === 0);
  }
  // K-I (YP-AI): yönetim planı bütünlüğü — sürüm 1..N ardışık, öneri ile plan aynı site, karar verilmişse kararVeren/kararTarihi dolu, tek ARSIV olmayan en güncel sürüm
  {
    const planlar = await prisma.yonetimPlani.findMany({ select: { id: true, siteId: true, surum: true, durum: true } });
    const siteIdleri = [...new Set(planlar.map((p) => p.siteId))];
    const ardisik = siteIdleri.every((sid) => planlar.filter((p) => p.siteId === sid).map((p) => p.surum).sort((x, y) => x - y).every((n, i) => n === i + 1));
    console.log(`${ardisik ? "OK  " : "HATA"} K-I plan sürümleri ardışık (${planlar.length} plan)`); if (!ardisik) hata = true;
    const oneriler = await prisma.yonetimPlaniOneri.findMany({ select: { siteId: true, planId: true, karar: true, kararVeren: true, kararTarihi: true } });
    const planSite = new Map(planlar.map((p) => [p.id, p.siteId]));
    const kotu = oneriler.filter((o) => planSite.get(o.planId) !== o.siteId || (o.karar !== "BEKLIYOR" && (!o.kararVeren || !o.kararTarihi))).length;
    console.log(`${kotu === 0 ? "OK  " : "HATA"} K-I öneri/plan aynı site, kararlı öneride karar veren+tarih (${oneriler.length} öneri)`); if (kotu) hata = true;
  }
  // K-H (ticari sürüm B1): abonelik/plan bütünlüğü + kimlik alanları
  {
    const kontrolH = (ad: string, ok: boolean, ayrinti = "") => { console.log(`${ok ? "OK  " : "HATA"} ${ad}${ayrinti ? " — " + ayrinti : ""}`); if (!ok) hata = true; };
    const siteler = await prisma.site.findMany({ select: { id: true } });
    const abonelikler = await prisma.abonelik.findMany();
    const abSiz = siteler.filter((s) => !abonelikler.some((a) => a.siteId === s.id)).length;
    kontrolH("K-H her sitenin tam 1 aboneliği var", abSiz === 0 && abonelikler.length === new Set(abonelikler.map((a) => a.siteId)).size, `aboneliksiz ${abSiz}`);
    const denemeBitissiz = abonelikler.filter((a) => a.durum === "DENEME" && !a.denemeBitis).length;
    const pilotBitisli = abonelikler.filter((a) => a.durum === "PILOT" && (a.denemeBitis || a.donemBitis)).length;
    kontrolH("K-H DENEME aboneliğinde bitiş var, PILOT'ta bitiş yok", denemeBitissiz === 0 && pilotBitisli === 0, `${denemeBitissiz}/${pilotBitisli}`);
    const planYok = (await prisma.plan.count({ where: { kod: { in: abonelikler.map((a) => a.planKodu) } } })) === new Set(abonelikler.map((a) => a.planKodu)).size;
    kontrolH("K-H aboneliklerin planı var (PILOT dahil)", planYok);
    const sifreYarim = await prisma.kullanici.count({ where: { OR: [{ sifreOzeti: { not: null }, sifreTuzu: null }, { sifreOzeti: null, sifreTuzu: { not: null } }, { sifreOzeti: { not: null }, girisEposta: null }] } });
    kontrolH("K-H şifreli kullanıcıda özet+tuz+e-posta üçlüsü tam", sifreYarim === 0, `${sifreYarim}`);
    const kotuVkn = (await prisma.site.findMany({ where: { vkn: { not: null } }, select: { vkn: true } })).filter((s) => !/^\d{10}$/.test(s.vkn ?? "")).length;
    kontrolH("K-H site VKN biçimi (10 hane)", kotuVkn === 0, `${kotuVkn}`);
  }
  {
    // K-IBAN (KVKK, CLAUDE.md §2.5): hiçbir iban alanında maskesiz tam IBAN yok (Tedarikci.ibanSahte, KasaHesap.ibanSahte, BankaTalimatSatiri.ibanMaske, Site.siteIban).
    const tamIban = (v: string | null | undefined) => !!v && /^TR\s?\d{2}(\s?\d){22}$/i.test(v.trim());
    const kotu = [
      ...(await prisma.tedarikci.findMany({ select: { ibanSahte: true } })).map((r) => r.ibanSahte),
      ...(await prisma.kasaHesap.findMany({ select: { ibanSahte: true } })).map((r) => r.ibanSahte),
      ...(await prisma.bankaTalimatSatiri.findMany({ select: { ibanMaske: true } })).map((r) => r.ibanMaske),
      ...(await prisma.site.findMany({ select: { siteIban: true } })).map((r) => r.siteIban),
    ].filter(tamIban).length;
    console.log(`${kotu === 0 ? "OK  " : "HATA"} K-IBAN hiçbir iban alanında maskesiz tam IBAN yok (${kotu})`); if (kotu) hata = true;
  }
  {
    // SIL-1 (ONAY-77): silme yetkisi şema kuralları. Demo sitesi devredilmiş; devirTarihi geleceğe işaret etmez; silinmiş kişinin bağları da silinmiş;
    // silinmiş bağ sıfır uzunlukta aralıktır (bitis = baslangic); YOK_SAYILDI banka hareketi tahsilata bağlı olamaz.
    const kontrolS = (ad: string, ok: boolean, ayrinti = "") => { console.log(`${ok ? "OK  " : "HATA"} ${ad}${ayrinti ? " — " + ayrinti : ""}`); if (!ok) hata = true; };
    kontrolS("SIL-1 demo sitesi devredilmiş (devirTarihi dolu)", !!site.devirTarihi);
    const gelecek = await prisma.site.count({ where: { devirTarihi: { gt: new Date(Date.now() + 60_000) } } });
    kontrolS("SIL-1 devirTarihi geleceğe işaret etmez", gelecek === 0, `${gelecek}`);
    const silKisi = await prisma.kisi.findMany({ where: { silinmeZamani: { not: null } }, select: { id: true } });
    const acikBag = await prisma.daireKisi.count({ where: { kisiId: { in: silKisi.map((k) => k.id) }, silinmeZamani: null } });
    kontrolS("SIL-1 silinmiş kişinin tüm daire bağları silinmiş", acikBag === 0, `${silKisi.length} silinmiş kişi, açık bağ ${acikBag}`);
    const bagKotu = (await prisma.daireKisi.findMany({ where: { silinmeZamani: { not: null } }, select: { baslangic: true, bitis: true } })).filter((b) => !b.bitis || b.bitis.getTime() !== b.baslangic.getTime()).length;
    kontrolS("SIL-1 silinmiş bağ sıfır uzunlukta (bitis = baslangic)", bagKotu === 0, `${bagKotu}`);
    const yokSay = await prisma.bankaHareket.count({ where: { durum: "YOK_SAYILDI", odeme: { isNot: null } } });
    kontrolS("SIL-1 YOK_SAYILDI banka hareketi tahsilata bağlı değil", yokSay === 0, `${yokSay}`);
  }
  borclular.sort((x, y) => x.no - y.no);
  const satirlar = borclular.map((b) => `| B-${b.no} | ${b.ay} | ${tl(b.anapara)} | ${tl(b.tazminat)} | ${tl(b.toplam)} |`);
  const md = [
    "# B Blok borç özeti (3+ ay aidat borçlu)", "",
    `Hesap tarihi: ${HESAP_TARIHI}. Kaynak: hesap motoru (bakiyeHesapla); DB mahsupları motorla birebir doğrulanmıştır (fark 0 kuruş). Sahte veri.`, "",
    "| Daire | Borçlu ay (aidat) | Anapara (TL) | Gecikme tazminatı (TL) | Toplam (TL) |",
    "|---|---|---|---|---|", ...satirlar, "",
  ].join("\n");
  console.log(md);
  if (!process.env.KONTROL_OZET_YAZMA) writeFileSync(resolve(__dirname, "../demo-dosyalar/demo-veri/borc-ozeti.md"), md); // testler (geçici DB) KONTROL_OZET_YAZMA=1 ile depo dosyasını ezmez
  if (borclular.length < 4) hata = true;
  {
    // K-J (KK-1b): Kisi.adres — demo seed'de en az 1 sahte adres var; hiçbiri 300 karakteri aşmaz.
    const adresli = (await prisma.kisi.findMany({ where: { siteId, adres: { not: null } }, select: { adres: true } })).map((k) => k.adres!);
    const ok = adresli.length >= 1 && adresli.every((x) => x.length > 0 && x.length <= 300);
    console.log(`${ok ? "OK  " : "HATA"} K-J kişi adresi (${adresli.length} adresli kişi, ≤300 karakter)`); if (!ok) hata = true;
  }
  console.log(hata ? "KONTROL BAŞARISIZ" : "KONTROL TAMAM");
  process.exitCode = hata ? 1 : 0;
}
main().finally(() => prisma.$disconnect());
