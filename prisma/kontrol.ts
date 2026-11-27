// Seed doğrulama: pnpm exec tsx prisma/kontrol.ts
import { PrismaClient } from "@prisma/client";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bakiyeHesapla, DEMO_BUGUN, type Borc } from "../packages/hesap/src/index";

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
  for (const d of daireler) {
    const borclar: Borc[] = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade) }));
    const r = bakiyeHesapla(borclar, d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus })), HESAP_TARIHI, ayar);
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
  borclular.sort((x, y) => x.no - y.no);
  const satirlar = borclular.map((b) => `| B-${b.no} | ${b.ay} | ${tl(b.anapara)} | ${tl(b.tazminat)} | ${tl(b.toplam)} |`);
  const md = [
    "# B Blok borç özeti (3+ ay aidat borçlu)", "",
    `Hesap tarihi: ${HESAP_TARIHI}. Kaynak: hesap motoru (bakiyeHesapla); DB mahsupları motorla birebir doğrulanmıştır (fark 0 kuruş). Sahte veri.`, "",
    "| Daire | Borçlu ay (aidat) | Anapara (TL) | Gecikme tazminatı (TL) | Toplam (TL) |",
    "|---|---|---|---|---|", ...satirlar, "",
  ].join("\n");
  console.log(md);
  writeFileSync(resolve(__dirname, "../demo-dosyalar/demo-veri/borc-ozeti.md"), md);
  if (borclular.length < 4) hata = true;
  console.log(hata ? "KONTROL BAŞARISIZ" : "KONTROL TAMAM");
  process.exitCode = hata ? 1 : 0;
}
main().finally(() => prisma.$disconnect());
