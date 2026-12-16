// RP-1 duman testi: gelir-gider raporu (tahakkuk | tahsil | kalan). Salt okunur. Çalıştırma (apps/web içinden):
//   pnpm exec tsx --tsconfig tsconfig.json ../../scripts/rp1-duman.ts
// Geçici DB (dev.db'ye DOKUNMAZ).
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ExcelJS from "exceljs";
import { donemEkle, sayacDonemleri } from "../apps/web/src/lib/sayac-donem";

const KOK = resolve(__dirname, "..");

const adim = (s: string) => console.log(`\n== ${s}`);
const DONEMLER = [
  { ad: "kasim", d: { baslangic: "2026-11-01", bitis: "2026-11-30" } },
  { ad: "son6", d: { baslangic: "2026-06-01", bitis: "2026-11-30" } },
  { ad: "hepsi", d: { baslangic: "2000-01-01", bitis: "2026-11-30" } },
];

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-rp1-")), "rp1.db");
  const e = { ...process.env, DATABASE_URL: `file:${dbDosya}` } as Record<string, string | undefined>;
  delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: e, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  const { raporBaglamiKur, raporGetir } = await import("../apps/web/src/lib/veri/rapor");
  const { raporuXlsx } = await import("../apps/web/src/lib/veri/rapor-excel");

  adim("sayaç dönem listesi");
  assert.equal(donemEkle("2026-01", -1), "2025-12");
  const g = sayacDonemleri("2027-03-15", false, ["2025-01", "bozuk"]);
  assert.equal(g.canli, "2027-03");
  assert.equal(g.donemler.at(-1), "2027-03");
  assert.ok(g.donemler.includes("2026-03") && !g.donemler.includes("2026-02") && g.donemler.includes("2025-01") && !g.donemler.includes("bozuk"));
  const dm = sayacDonemleri("2026-11-28", true);
  assert.equal(dm.canli, "2026-12");
  assert.ok(dm.donemler.includes("2026-11") && dm.donemler.includes("2026-10"));

  const kaynak = await raporBaglamiKur();
  for (const { ad, d } of DONEMLER) {
    adim(`gelir-gider ${ad}`);
    const r = await raporGetir("gelir-gider", d, kaynak);
    const isl = await raporGetir("isletme-defteri", d, kaynak);
    const topla = (grup: string, k: string) => r.satirlar.filter((s) => s.grup === grup).reduce((t, s) => t + (s[k] as number), 0);
    // satır toplamları = özet
    assert.equal(topla("Gelir", "donem"), r.ozet.toplamGelir, "gelir tahakkuk toplamı");
    assert.equal(topla("Gelir", "nakit"), r.ozet.tahsilEdilen, "gelir tahsil toplamı");
    assert.equal(topla("Gelir", "kalan"), r.ozet.gelirKalan);
    assert.equal(r.ozet.gelirKalan, r.ozet.toplamGelir - r.ozet.tahsilEdilen);
    assert.equal(topla("Gider", "donem"), r.ozet.toplamGider, "gider fatura toplamı");
    assert.equal(topla("Gider", "nakit"), r.ozet.odenen, "gider ödenen toplamı");
    assert.equal(r.ozet.giderOdenmemis, r.ozet.toplamGider - r.ozet.odenen);
    // RP-2: ana grup satırları (grup "Gider") toplamı korunur; alt grup satırları ana grup ara toplamını verir
    const anaS = r.satirlar.filter((s) => s.seviye === "ana"), altS = r.satirlar.filter((s) => s.seviye === "alt");
    assert.equal(anaS.length, r.satirlar.filter((s) => s.grup === "Gider").length, "gider satırları ana grup");
    for (const a of anaS) {
      const idx = r.satirlar.indexOf(a); const alt: typeof altS = [];
      for (let j = idx + 1; j < r.satirlar.length && r.satirlar[j]!.seviye === "alt"; j++) alt.push(r.satirlar[j]!);
      if (alt.length) for (const k of ["donem", "nakit", "onceki"]) assert.equal(alt.reduce((t, s) => t + (s[k] as number), 0), a[k], `ana grup ${a.ad}: alt toplam (${k})`);
    }
    console.log(`   ana grup ${anaS.length}, alt grup ${altS.length}`);
    // her satırda kalan = tahakkuk − tahsil
    for (const s of r.satirlar) assert.equal(s.kalan, (s.donem as number) - (s.nakit as number), `${s.kod}: kalan`);
    // nakit esaslı görünüm işletme defteriyle aynı kaynaktan
    assert.equal(r.ozet.nakitGelir, isl.ozet.donemGelir, "nakit gelir = işletme defteri");
    assert.equal(r.ozet.nakitGider, isl.ozet.donemGider, "nakit gider = işletme defteri");
    assert.equal(r.ozet.nakitFazla, isl.ozet.donemGelir - isl.ozet.donemGider);
    assert.equal(r.ozet.tahakkukFazla, r.ozet.toplamGelir - r.ozet.toplamGider);
    assert.equal(r.ozet.doganFazla, r.ozet.toplamGelir - r.ozet.toplamGider);
    assert.ok(r.dipnotlar.some((x) => x.includes("Nakit esaslı sonuç")) || r.satirlar.length === 0, "dipnot: iki görünüm");
    if (ad === "hepsi") {
      // Tüm geçmiş: fatura bazlı Gider Raporu ile aynı ödenen/kalan (iki rapor çelişemez)
      const g = await raporGetir("gider", d, kaynak);
      assert.equal(g.ozet.toplam, r.ozet.toplamGider, "gider raporu fatura toplamı");
      assert.equal(g.ozet.odenen, r.ozet.odenen, "gider raporu ödenen = gelir-gider ödenen");
      assert.equal(g.ozet.kalan, r.ozet.giderOdenmemis, "gider raporu kalan = ödenmemiş");
    }
    assert.equal(r.kanit.mizanDengeli, true);
    assert.equal(r.kanit.defterMotorEsit, true);
    // Excel: yeni sütunlar
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await raporuXlsx(r)) as never);
    const metin = JSON.stringify(wb.worksheets.flatMap((w) => { const l: unknown[] = []; w.eachRow((row) => l.push(row.values)); return l; }));
    assert.ok(metin.includes("Nakit (kasaya giren / çıkan)") && metin.includes("Doğan (tahakkuk / fatura)"), "xlsx sütun başlıkları");
    const tl = (k: number) => (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 });
    console.log(`   gelir ${tl(r.ozet.toplamGelir!)} tahsil ${tl(r.ozet.tahsilEdilen!)} kalan ${tl(r.ozet.gelirKalan!)} | gider ${tl(r.ozet.toplamGider!)} ödenen ${tl(r.ozet.odenen!)} ödenmemiş ${tl(r.ozet.giderOdenmemis!)} | fazla tahakkuk ${tl(r.ozet.tahakkukFazla!)} nakit ${tl(r.ozet.nakitFazla!)}`);
  }
  console.log("\nRP-1 DUMAN TAMAM");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
