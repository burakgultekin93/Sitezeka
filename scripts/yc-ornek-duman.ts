// YC-0 duman testi: sahte xlsx + csv -> yc-ornek çıktısında orijinal değer kalmaz; başlık/biçim korunur. Sahte veri.
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
async function main() {
  const ExcelJS = createRequire(join(KOK, "apps/web/package.json"))("exceljs") as typeof import("exceljs");
  const g = mkdtempSync(join(tmpdir(), "sz-yc-"));
  const giris = join(g, "giris"), cikti = join(g, "cikti");
  require("node:fs").mkdirSync(giris);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Cari Ekstre");
  ws.addRow(["ZZQ ORNEK SITESI Hesap Ozeti"]);
  ws.addRow(["Daire", "Ad Soyad", "Tarih", "Açıklama", "Tutar", "Bakiye"]);
  ws.addRow(["A-12", "Zeynep Qwerty", new Date(Date.UTC(2025, 2, 12)), "Aidat Mart 2025", 1250.5, "1.234,56 B"]);
  ws.addRow(["B-7", "Kemal Plmokn", "03.04.2025", "Yakıt avansı", 80, "12,50 A"]);
  for (let i = 0; i < 8; i++) ws.addRow([`C-${i}`, `Uydu Kisi${i}`, "01.05.2025", "Test", 10, "5,00 B"]);
  await wb.xlsx.writeFile(join(giris, "ekstre.xlsx"));
  writeFileSync(join(giris, "liste.csv"), "Daire;Telefon;TC\nA-1;05329998877;12345678901\nA-2;05321112233;10987654321\n");
  writeFileSync(join(giris, "eski.xls"), "x");

  const cikis = execFileSync("pnpm", ["exec", "tsx", join(KOK, "scripts/yc-ornek.ts"), giris, cikti], { cwd: KOK, encoding: "utf8", env: temizEnv(process.env) });
  assert.match(cikis, /eski\.xls.*xlsx olarak kaydedin/);
  assert.deepStrictEqual(readdirSync(cikti).sort(), ["ekstre.xlsx.md", "liste.csv.md"]);
  const x = readFileSync(join(cikti, "ekstre.xlsx.md"), "utf8");
  const c = readFileSync(join(cikti, "liste.csv.md"), "utf8");
  for (const yasak of ["Zeynep", "Qwerty", "Kemal", "Plmokn", "ZZQ", "ORNEK", "1250", "1.234", "12,50", "Uydu", "Yakıt", "Aidat", "Mart", "05329998877", "12345678901", "2025", "A-12", "B-7"]) {
    assert.ok(!x.includes(yasak) && !c.includes(yasak), `orijinal değer sızdı: ${yasak}`);
  }
  assert.ok(x.includes("| Daire | Ad Soyad | Tarih | Açıklama | Tutar | Bakiye |"), "başlık aynen");
  assert.ok(x.includes("GG.AA.YYYY"), "tarih biçimi");
  assert.ok(x.includes("9.999,99 B") && x.includes("99,99 A"), "para biçimi + B/A eki");
  assert.ok(x.includes("Cari Ekstre"), "sayfa adı");
  assert.ok(x.includes("Satır sayısı"), "satır sayısı");
  assert.ok(c.includes("| Daire | Telefon | TC |") && c.includes("99999999999"), "csv");
  console.log("yc-ornek-duman: OK");
}
main().catch((e) => { console.error(e); process.exit(1); });
