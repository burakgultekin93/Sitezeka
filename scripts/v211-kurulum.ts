import assert from "node:assert";
import { blokAdi, dogrula, onizleme, tlKurus, toplamDaire, varsayilanGirdi } from "../apps/web/src/lib/veri/kurulum-tipler";

assert.equal(blokAdi(0, "harf"), "A Blok");
assert.equal(blokAdi(2, "sayi"), "3. Blok");
assert.equal(tlKurus("1.250,50"), 125050);
assert.equal(tlKurus("1250"), 125000);
assert.equal(tlKurus("1.250"), 125000);
assert.equal(tlKurus("1250,00"), 125000, "binlik ayraçsız Türk biçimi");
assert.equal(tlKurus("1.250,00"), 125000, "binlik ayraçlı Türk biçimi");
assert.equal(tlKurus("1.250.000,00"), 125000000);
assert.equal(tlKurus("1250,000"), null);
assert.equal(tlKurus("12.50,00"), null);
assert.equal(tlKurus("1250,5"), 125050);
assert.equal(tlKurus("abc"), null);
assert.equal(tlKurus(""), null);

const g = { ...varsayilanGirdi(), siteAdi: "Deneme", il: "Ankara", blokSayisi: 2, bloklar: [{ mod: "kat" as const, kat: 2, katDaire: 4, toplam: 0 }] };
assert.equal(toplamDaire(g), 16);
assert.equal(onizleme(g)[1]!.aralik, "B-1 … B-8");
assert.deepEqual(dogrula(g, 1), {});
assert.deepEqual(dogrula(g, 2), {});
assert.ok(dogrula({ ...g, siteAdi: "" }, 1).siteAdi);
assert.ok(dogrula({ ...g, blokSayisi: 0 }, 2).blokSayisi);
assert.ok(dogrula({ ...g, blokSayisi: 3, ayni: true, bloklar: [{ mod: "toplam", kat: 0, katDaire: 0, toplam: 400 }] }, 2).blokSayisi); // 1200 > 1000
assert.ok(dogrula({ ...g, aidatTL: "yüz" }, 3).aidatTL);
assert.ok(dogrula({ ...g, arsaPayi: "sonra", aidatYontem: "arsa_payi" }, 3).aidatYontem);
console.log("v211-kurulum: tamam");
