import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const site = await prisma.site.create({
    data: { ad: "Demo Sitesi", ayar: { create: {} } },
  });
  const blok = await prisma.blok.create({ data: { siteId: site.id, ad: "A" } });
  for (const [no, pay] of [["1", 50], ["2", 50]] as const) {
    await prisma.daire.create({
      data: { siteId: site.id, blokId: blok.id, no, m2: 100, kisiSayisi: 2, arsaPayi: pay, arsaPayiPayda: 100 },
    });
  }
}

main().finally(() => prisma.$disconnect());
