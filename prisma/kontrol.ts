// Seed doğrulama: pnpm exec tsx prisma/kontrol.ts
import { PrismaClient } from "@prisma/client";
import { bakiyeHesapla, type Borc } from "../packages/hesap/src/index";

const prisma = new PrismaClient();
const HESAP_TARIHI = "2026-11-28";
const iso = (d: Date) => d.toISOString().slice(0, 10);
const tl = (k: number) => `${Math.trunc(k / 100)},${String(Math.abs(k % 100)).padStart(2, "0")}`;

async function main() {
  const site = await prisma.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const sayim = {
    daire: await prisma.daire.count({ where: { siteId } }),
    kisiKaydi: await prisma.daireKisi.count({ where: { siteId } }),
    bankaHareketi: await prisma.bankaHareket.count({ where: { siteId } }),
  };
  console.log(sayim);
  let hata = sayim.daire !== 48 || sayim.kisiKaydi !== 62 || sayim.bankaHareketi !== 200;

  const daireler = await prisma.daire.findMany({
    where: { siteId, blok: { ad: "B Blok" } },
    include: { blok: true, tahakkuklar: { where: { durum: "AKTIF" }, include: { kalem: true } }, odemeler: { where: { durum: "AKTIF" } } },
  });
  const borclular: { no: number; ay: number; anapara: number; toplam: number }[] = [];
  for (const d of daireler) {
    const borclar: Borc[] = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade) }));
    const r = bakiyeHesapla(borclar, d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus })), HESAP_TARIHI);
    const acikAidatAy = new Set(
      r.borclar.filter((b) => b.kalem === "AIDAT" && b.anaparaKurus > 0 && b.vade <= HESAP_TARIHI)
        .map((b) => d.tahakkuklar.find((t) => t.id === b.id)!.donem),
    ).size;
    if (acikAidatAy >= 3) borclular.push({ no: Number(d.no), ay: acikAidatAy, anapara: r.anaparaToplamKurus, toplam: r.borcBakiyesiKurus });
  }
  for (const b of borclular) console.log(`B-${b.no}: ${b.ay} ay aidat borcu, anapara ${tl(b.anapara)} TL, tazminat dahil ${tl(b.toplam)} TL`);
  if (borclular.length < 4) hata = true;
  console.log(hata ? "KONTROL BAŞARISIZ" : "KONTROL TAMAM");
  process.exitCode = hata ? 1 : 0;
}
main().finally(() => prisma.$disconnect());
