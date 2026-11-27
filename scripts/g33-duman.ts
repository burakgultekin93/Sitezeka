// G-33 duman. Çalıştır: cd apps/web && DEMO_MODE=true pnpm exec tsx ../../scripts/g33-duman.ts
import assert from "node:assert/strict";
import { db } from "@/lib/db";
import { daireleriGetir } from "@/lib/veri/daireler";
import { sakinOzeti, siteSeffafligi } from "@/lib/veri/sakin";
import { odemeBildir } from "@/lib/veri/sakin-actions";

async function main() {
  const o = await sakinOzeti("B-7");
  assert.ok(o);
  assert.equal(o.borcKurus, 458978, `B-7 borç: ${o.borcKurus}`);
  assert.ok(o.sonOdemeler.length <= 6);
  console.log("B-7 borç OK:", o.borcKurus, "| en eski vade:", o.enEskiVade, "| ödeme:", o.sonOdemeler.length, "| gider payı:", o.giderPaylari.map((g) => g.metin));
  assert.equal(await sakinOzeti("Z-99"), null);
  assert.equal(await sakinOzeti("../etc"), null);

  const s = await siteSeffafligi();
  const json = JSON.stringify(s);
  const daireler = await daireleriGetir();
  for (const d of daireler) {
    assert.ok(!new RegExp(`\\b${d.id}\\b`).test(json), `daire kodu sızdı: ${d.id}`);
    if (d.sakin && d.sakin !== "Sakin kaydı yok") assert.ok(!json.includes(d.sakin), `isim sızdı: ${d.sakin}`);
  }
  assert.ok(!/\b[A-Z]-\d{1,3}\b/.test(json), "daire kodu biçimi sızdı");
  console.log("KVKK OK; şeffaflık:", json);

  const once = (await sakinOzeti("B-7"))!.borcKurus;
  const r = await odemeBildir("B-7", "1.000,50", "2026-11-27", "demo");
  assert.ok(r.ok, r.hata);
  assert.equal((await sakinOzeti("B-7"))!.borcKurus, once, "bakiye değişmemeli");
  assert.equal((await sakinOzeti("B-7"))!.bekleyenBildirimler.at(0)?.tutarKurus, 100050);
  assert.equal((await odemeBildir("B-7", "-5", "2026-11-27")).ok, false);
  assert.equal((await odemeBildir("B-7", "5", "2027-01-01")).ok, false);
  await db.denetimIzi.delete({ where: { id: r.bildirimId! } }); // demo temizliği (yalnız duman kaydı)
  console.log("odemeBildir OK, bakiye değişmedi");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
