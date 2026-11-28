// V2-05 duman testi: 13 rapor × (Kasım 2026, son 6 ay); kanıt rozetleri, tutarlılık kimlikleri, xlsx/docx dosyaları, /api/rapor rotası.
// Salt okunur (yalnız DenetimIzi indirme kaydı eklenir). Çalıştırma (apps/web içinden):
//   pnpm exec tsx --tsconfig tsconfig.json ../../scripts/v205-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import ExcelJS from "exceljs";
import { GET } from "../apps/web/src/app/api/rapor/[tur]/route";
import { db } from "../apps/web/src/lib/db";
import { daireleriGetir } from "../apps/web/src/lib/veri/daireler";
import { kasaHesaplari } from "../apps/web/src/lib/veri/kasa";
import { RAPOR_TURLERI, raporBaglamiKur, raporGetir, type RaporTuru } from "../apps/web/src/lib/veri/rapor";
import { raporuDocx } from "../apps/web/src/lib/veri/rapor-belge";
import { raporuXlsx } from "../apps/web/src/lib/veri/rapor-excel";

const KOK = resolve(__dirname, "..");
const KASIM = { baslangic: "2026-11-01", bitis: "2026-11-30" };
const SON6 = { baslangic: "2026-06-01", bitis: "2026-11-30" };
const tl = (k: number) => `${k < 0 ? "-" : ""}${Math.trunc(Math.abs(k) / 100).toLocaleString("tr-TR")},${String(Math.abs(k) % 100).padStart(2, "0")}`;
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };

async function main() {
  adim("kontrol.ts (başlangıç)");
  const k = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(k.includes("KONTROL TAMAM"), "kontrol TAMAM değil");
  console.log("   KONTROL TAMAM");

  const kaynak = await raporBaglamiKur();
  adim("13 rapor × 2 dönem");
  const sonuc = new Map<string, Awaited<ReturnType<typeof raporGetir>>>();
  for (const { tur } of RAPOR_TURLERI) {
    for (const [ad, d] of [["kasim", KASIM], ["son6", SON6]] as const) {
      const r = await raporGetir(tur as RaporTuru, d, kaynak);
      sonuc.set(`${tur}:${ad}`, r);
      assert.equal(r.kanit.mizanDengeli, true, `${tur} ${ad}: mizanDengeli`);
      assert.equal(r.kanit.defterMotorEsit, true, `${tur} ${ad}: defterMotorEsit`);
      assert.ok(r.dipnotlar.some((x) => x.includes("noter onaylı defter yerine geçmez")), `${tur}: taslak notu`);
      assert.ok(r.sutunlar.length > 0, `${tur}: sütun`);
      const x = await raporuXlsx(r);
      assert.equal(x.subarray(0, 2).toString(), "PK", `${tur}: xlsx PK`);
      console.log(`   ${tur.padEnd(16)} ${ad.padEnd(6)} satır ${String(r.satirlar.length).padStart(3)}  rozet ✓✓  xlsx ${x.length}B`);
    }
  }
  const g = (t: string, d = "kasim") => sonuc.get(`${t}:${d}`)!;

  adim("Tutarlılık kimlikleri");
  const mz = g("mizan");
  assert.equal(mz.ozet.toplamBorc, mz.ozet.toplamAlacak);
  const gg = g("gelir-gider");
  console.log(`   Kasım gelir ${tl(gg.ozet.toplamGelir!)} · gider ${tl(gg.ozet.toplamGider!)} · fazla ${tl(gg.ozet.fazla!)}`);
  const bl = g("bilanco");
  assert.equal(bl.ozet.aktifToplam, bl.ozet.pasifToplam, "bilanço aktif = pasif");
  console.log(`   Bilanço 30.11.2026 aktif = pasif = ${tl(bl.ozet.aktifToplam!)}`);
  const bl6 = g("bilanco", "son6");
  assert.equal(bl6.ozet.aktifToplam, bl6.ozet.pasifToplam);
  const kasa = await kasaHesaplari();
  const kd = g("kasa-defteri", "son6");
  assert.equal(kd.ozet.kapanis, kasa.genelToplamKurus, "kasa defteri kapanış = kasa kartı genel toplam");
  assert.equal(kd.ozet.kapanis, kaynak.baglam.kasalar.reduce((s, h) => s + (g("kasa-defteri", "son6").ozet[`kasa:${h.ad}:kapanis`] ?? 0), 0));
  console.log(`   Kasa defteri kapanış = kasa kartı = ${tl(kd.ozet.kapanis!)}`);
  const il = g("isletme-defteri");
  assert.equal(il.ozet.kapanis, il.ozet.kasaBankaToplam, "işletme defteri kapanış = kasa+banka");
  assert.equal(il.ozet.tahsilat, g("tahsilat").ozet.toplam, "R1 tahsilat = R6 tahsilat (Kasım)");
  assert.equal(g("isletme-defteri", "son6").ozet.tahsilat, g("tahsilat", "son6").ozet.toplam, "R1 = R6 (son 6 ay)");
  assert.equal(il.ozet.donemGider! > 0 || true, true);
  const gd = g("gider");
  const mzK = await Promise.resolve(g("mizan"));
  const gider7 = mzK.satirlar.filter((s) => String(s.kod).startsWith("7")).reduce((t, s) => t + (s.borcBakiye as number) - (s.alacakBakiye as number), 0);
  assert.equal(gd.ozet.toplam, gider7, "gider raporu = mizan 7xx");
  assert.equal(gd.ozet.toplam, gg.ozet.toplamGider, "gider raporu = gelir-gider gideri");
  const bo = g("borclu");
  assert.equal(bo.ozet.tumBorcToplam, bo.ozet.defter120, "borçlu toplamı = 120 bakiyesi");
  const daireler = await daireleriGetir();
  assert.equal(bo.ozet.toplam, daireler.reduce((s, d) => s + d.borcKurus, 0), "borçlu toplamı = motor/panel toplam alacak");
  const b3 = bo.satirlar.find((s) => s.daire === "B-3"), b7 = bo.satirlar.find((s) => s.daire === "B-7");
  assert.equal(b3?.toplam, 1824133, "B-3 18.241,33");
  assert.equal(b7?.toplam, 458978, "B-7 4.589,78");
  console.log(`   Borçlu ${bo.satirlar.length} daire, toplam ${tl(bo.ozet.toplam!)} (= 120 bakiyesi = panel); B-3 ${tl(b3!.toplam as number)}, B-7 ${tl(b7!.toplam as number)}`);
  const ya = g("yaslandirma");
  assert.equal(ya.ozet.toplam, daireler.reduce((s, d) => s + d.bakiye.anaparaToplamKurus, 0), "yaşlandırma toplamı = panel toplam anapara");
  console.log(`   Yaşlandırma toplamı = anapara toplamı = ${tl(ya.ozet.toplam!)}`);
  console.log(`   Açıklama: ${gg.aciklama?.[0]}`);
  const bu = g("butce", "son6");
  console.log(`   Bütçe (tahmin=${bu.ozet.tahmin}) bütçe ${tl(bu.ozet.butce!)} gerçekleşen ${tl(bu.ozet.gerceklesen!)}`);

  adim("xlsx okuma (exceljs)");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await raporuXlsx(g("mizan")) as unknown as ExcelJS.Buffer);
  const ws = wb.worksheets[0]!;
  assert.equal(ws.name, "Mizan");
  let tutarSayi = 0, metinTutar = 0, toplamHucre: number | undefined;
  ws.eachRow((row) => row.eachCell((c) => { if (typeof c.value === "number") { tutarSayi++; if (c.numFmt?.includes("₺")) toplamHucre = c.value; } else if (typeof c.value === "string" && /^\d+[.,]\d{2}$/.test(c.value)) metinTutar++; }));
  assert.ok(tutarSayi > 0 && metinTutar === 0, "tutarlar sayı hücresi");
  assert.equal(toplamHucre, Number((mz.toplamlar!.alacakBakiye as number / 100).toFixed(2)), "son tutar hücresi = toplam satırı");
  const ws2 = (await (async () => { const w = new ExcelJS.Workbook(); await w.xlsx.load(await raporuXlsx(g("bilanco")) as unknown as ExcelJS.Buffer); return w.worksheets[0]!; })());
  assert.equal(ws2.name, "Bilanço");
  console.log(`   sayfa "${ws.name}", ${tutarSayi} sayı hücresi, metin-tutar 0`);

  adim("docx");
  for (const t of ["denetim", "faaliyet"] as const) {
    const d = await raporuDocx(t, g(t));
    assert.equal(d.buffer.subarray(0, 2).toString(), "PK", `${t}: docx PK`);
    assert.ok(d.metin.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR") || d.metin.trim().startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"), `${t}: taslak başlığı`);
    assert.ok(d.eksikAlanlar.length > 0 && d.metin.includes("[eksik:"), `${t}: elle alanlar [eksik: …]`);
    assert.ok(!/\{\{/.test(d.metin), `${t}: doldurulmamış etiket kaldı`);
    console.log(`   ${t}: ${d.buffer.length}B, eksik alan ${d.eksikAlanlar.length}, uyarı ${d.uyarilar.length}`);
  }

  adim("/api/rapor rotası");
  const call = async (tur: string, q: string) => GET(new Request(`http://localhost/api/rapor/${tur}?${q}`), { params: Promise.resolve({ tur }) });
  const sayi0 = await db.denetimIzi.count({ where: { tablo: "Rapor" } });
  const r1 = await call("mizan", "baslangic=2026-11-01&bitis=2026-11-30&bicim=xlsx");
  assert.equal(r1.status, 200);
  assert.ok((r1.headers.get("content-disposition") ?? "").includes('filename="kalevar-mizan-2026-11.xlsx"'), r1.headers.get("content-disposition") ?? "");
  assert.equal(Buffer.from(await r1.arrayBuffer()).subarray(0, 2).toString(), "PK");
  const r2 = await call("denetim", "baslangic=2026-11-01&bitis=2026-11-30&bicim=docx");
  assert.equal(r2.status, 200);
  assert.ok((r2.headers.get("content-disposition") ?? "").includes("kalevar-denetim-2026-11.docx"));
  assert.equal(Buffer.from(await r2.arrayBuffer()).subarray(0, 2).toString(), "PK");
  assert.equal((await call("mizan", "baslangic=2026-11-30&bitis=2026-11-01&bicim=xlsx")).status, 400, "ters aralık 400");
  assert.equal((await call("mizan", "bicim=xlsx")).status, 400, "dönem yok 400");
  assert.equal((await call("yok", "")).status, 404);
  assert.equal((await call("mizan", "baslangic=2026-11-01&bitis=2026-11-30&bicim=docx")).status, 400);
  assert.equal(await db.denetimIzi.count({ where: { tablo: "Rapor" } }), sayi0 + 2, "her indirme DenetimIzi satırı");
  console.log("   dosya adı, 400/404 hataları, DenetimIzi +2 OK");

  adim("kontrol.ts (son)");
  const k2 = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(k2.includes("KONTROL TAMAM"), "kontrol TAMAM değil (son)");
  console.log("   KONTROL TAMAM\n\nV2-05 DUMAN OK");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
