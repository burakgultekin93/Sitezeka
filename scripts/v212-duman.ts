import assert from "node:assert";
import { yasKodu, yaslandir } from "../apps/web/src/lib/veri/panel";

const B = "2026-11-28";
assert.equal(yasKodu("2026-12-01", B), "gelmemis");
assert.equal(yasKodu(B, B), "0-30");
assert.equal(yasKodu("2026-11-27", B), "0-30");
assert.equal(yasKodu("2026-10-29", B), "0-30");
assert.equal(yasKodu("2026-10-28", B), "31-60");
assert.equal(yasKodu("2026-09-29", B), "31-60");
assert.equal(yasKodu("2026-09-28", B), "61-90");
assert.equal(yasKodu("2026-08-30", B), "61-90");
assert.equal(yasKodu("2026-08-29", B), "90+");
const d = [
  { id: "A-1", borclar: [{ anaparaKurus: 100, vade: "2026-12-01" }, { anaparaKurus: 250, vade: "2026-01-01" }, { anaparaKurus: 0, vade: "2026-01-01" }] },
  { id: "A-2", borclar: [{ anaparaKurus: 333, vade: "2026-11-10" }] },
];
const y = yaslandir(d, B);
assert.equal(y.reduce((s, x) => s + x.tutarKurus, 0), 683);
assert.equal(y.find((x) => x.kod === "90+")!.daireSayisi, 1);
console.log("v212-duman: tamam");
