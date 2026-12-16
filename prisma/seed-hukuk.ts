// P1-7b demo: sahte avukatlar + 3 sahte icra dosyası. Tahakkuk/ödeme/fiş YAZMAZ (bakiye, 120, kilit rakamlar etkilenmez);
// kalan borç tabloda tutulmaz, bakiye motorundan okunur. Avukat adları ve dosya no tamamen sahtedir.
import type { PrismaClient } from "@prisma/client";

const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);

export async function icraSeed(prisma: PrismaClient, siteId: string, daireId: Record<string, string>): Promise<number> {
  const bir = await prisma.avukat.create({ data: { siteId, ad: "Av. Demo Bir", baroSicil: "DEMO-0001" } });
  const iki = await prisma.avukat.create({ data: { siteId, ad: "Av. Demo İki", baroSicil: "DEMO-0002" } });
  const dosyalar = [
    { kod: "B-3", avukatId: bir.id, dosyaNo: "2026/101 Demo İcra", acilis: "2026-10-05", takipKurus: 1_585_073, not: "Altı ay aidat borcu; ihtar sonrası takip (sahte)." },
    { kod: "B-14", avukatId: iki.id, dosyaNo: "2026/102 Demo İcra", acilis: "2026-10-20", takipKurus: 574_525, not: "Üç ay aidat + demirbaş (sahte)." },
    { kod: "A-8", avukatId: bir.id, dosyaNo: "2026/103 Demo İcra", acilis: "2026-11-10", takipKurus: 420_000, not: null },
  ];
  for (const d of dosyalar) {
    const id = daireId[d.kod];
    if (!id) throw new Error(`İcra seed: daire yok ${d.kod}`);
    await prisma.icraDosyasi.create({ data: { siteId, daireId: id, avukatId: d.avukatId, dosyaNo: d.dosyaNo, acilis: gun(d.acilis), takipKurus: d.takipKurus, not: d.not, durum: "ACIK" } });
  }
  return dosyalar.length;
}
