// V2-06 duman testi: Excel aktarım. SiteZeka şablonu üret → oku → yeni test sitesine (E2E-AKTARIM, kurulum-actions ile) DAIRE_MALIK aktar
// → DEVIR aktar → mizan dengeli → geri al → test sitesini sil. Kalevar'a dokunulmaz (yalnız başta/sonda kontrol.ts okur).
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/v206-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import Module from "node:module";
import ExcelJS from "exceljs";

// Server action'lar next/headers kullanır; Next dışında çerez yazımı sessizce atlanır.
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ set() {}, delete() {}, get() { return undefined; } }) };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const SITE_AD = "E2E-AKTARIM";
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const kontrol = (etiket: string) => {
  const c = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil`);
  console.log(`   KONTROL TAMAM (${etiket})`);
};

async function xlsxUret(basliklar: string[], satirlar: unknown[][], ek?: (ws: ExcelJS.Worksheet) => void): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Veri");
  ws.addRow(basliklar);
  for (const s of satirlar) ws.addRow(s);
  ek?.(ws);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function main() {
  const { db } = await import("../apps/web/src/lib/db");
  const A = await import("../apps/web/src/lib/veri/aktarim");
  const { siteKur } = await import("../apps/web/src/lib/veri/kurulum-actions");
  const { varsayilanGirdi } = await import("../apps/web/src/lib/veri/kurulum-tipler");
  const { sutunTahmin, eslemeSozlugu, BICIMLER } = await import("../packages/aktarim/src/index");

  adim("kontrol.ts (başlangıç)");
  kontrol("başlangıç");

  async function siteSil(siteId: string) {
    for (const t of ["yevmiyeSatir", "yevmiyeFis", "bankaHareket", "denetimIzi", "daireKisi", "kisi", "cariHesap", "daire", "aidatGrubu", "blok", "kasaHesap", "kalem", "siteAyar", "abonelik"] as const)
      await (db[t] as unknown as { deleteMany(a: unknown): Promise<unknown> }).deleteMany({ where: { siteId } });
    await db.site.delete({ where: { id: siteId } });
  }
  for (const s of await db.site.findMany({ where: { ad: SITE_AD } })) await siteSil(s.id);

  adim("Şablonlar: üret → oku → başlıklar %100 eşleşir");
  for (const tur of ["DAIRE_MALIK", "DEVIR", "BANKA"] as const) {
    const buf = await A.sablonUret(tur);
    assert.equal(buf.subarray(0, 2).toString(), "PK");
    const d = await A.dosyaOku(buf, "sablon.xlsx");
    assert.deepEqual(d.sayfalar.map((s) => s.ad).slice(-1), ["Açıklama"]);
    const t = sutunTahmin(d.sayfalar[0]!.satirlar[0]!, tur, "SITEZEKA_SABLONU");
    assert.equal(t.eksikZorunlu.length, 0, `${tur}: zorunlu eksik`);
    assert.equal(t.eslemeler.length, BICIMLER.SITEZEKA_SABLONU.basliklar[tur]!.length, `${tur}: tüm başlıklar eşleşmeli`);
    assert.ok(t.eslemeler.every((e) => e.guven === 1), `${tur}: güven 1`);
    assert.equal(d.sayfalar[0]!.satirlar.filter((s) => s.some((h) => h !== null && h !== "")).length, 3, `${tur}: başlık + 2 örnek`);
    console.log(`   ${tur}: ${buf.length}B, ${t.eslemeler.length} sütun %100, örnek 2 satır, Açıklama sayfası`);
  }
  // şablon rotası
  const { GET } = await import("../apps/web/src/app/api/aktarim/sablon/route");
  const r = await GET(new Request("http://localhost/api/aktarim/sablon?tur=DAIRE_MALIK"));
  assert.equal(r.status, 200);
  assert.ok((r.headers.get("content-disposition") ?? "").includes("sitezeka-sablon-daire-malik.xlsx"));
  assert.equal((await GET(new Request("http://localhost/api/aktarim/sablon?tur=YOK"))).status, 400);
  console.log("   /api/aktarim/sablon 200 (dosya adı) / 400 OK");

  adim(`Test sitesi: ${SITE_AD} (siteKur)`);
  const kur = await siteKur({ ...varsayilanGirdi(), siteAdi: SITE_AD, il: "Test", ilce: "Test", bloklar: [{ mod: "toplam", kat: 0, katDaire: 0, toplam: 12 }], arsaPayi: "sonra", aidatYontem: "sabit", aidatTL: "" });
  assert.ok(kur.tamam, `siteKur: ${JSON.stringify(kur)}`);
  const siteId = (kur as { siteId: string }).siteId;
  assert.notEqual(siteId, (await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } })).id);
  const sayim = async () => ({
    daire: await db.daire.count({ where: { siteId } }), blok: await db.blok.count({ where: { siteId } }), kisi: await db.kisi.count({ where: { siteId } }),
    cari: await db.cariHesap.count({ where: { siteId } }), fis: await db.yevmiyeFis.count({ where: { siteId } }), banka: await db.bankaHareket.count({ where: { siteId } }),
  });
  const bos = await sayim();
  assert.deepEqual(bos, { daire: 12, blok: 1, kisi: 0, cari: 12, fis: 0, banka: 0 });
  console.log("   12 daire, 1 blok, 12 boş cari kuruldu");

  // ---- DAIRE_MALIK dosyası: SiteZeka şablon başlıkları + TCKN sütunu (yok sayılmalı)
  const B = BICIMLER.SITEZEKA_SABLONU.basliklar.DAIRE_MALIK!;
  const pay = (n: number) => (n <= 10 ? 83 : 85); // 10*83 + 2*85 = 1000
  const daireSatir = (n: number): unknown[] => ["A Blok", String(n), `Test Malik ${n}`, n % 5 === 0 ? `Test Kiracı ${n}` : "", pay(n), 85 + n, 2, `555000${String(1000 + n)}`, "11111111111"];
  const daireDosya = await xlsxUret([...B, "TC Kimlik No"], Array.from({ length: 12 }, (_, i) => daireSatir(i + 1)));
  const hatali = await xlsxUret([...B, "TC Kimlik No"], [daireSatir(1), (() => { const s = daireSatir(2); s[4] = "1/48"; return s; })(), daireSatir(3)]);
  const g = (dosya: Buffer, tur: "DAIRE_MALIK" | "DEVIR" | "BANKA", secenek = {}) => ({ siteId, dosya, dosyaAdi: "test.xlsx", tur, bicim: "SITEZEKA_SABLONU" as const, secenek });

  adim("DAIRE_MALIK: hatalı dosya → önizleme hata, uygulama reddedilir, DB değişmez");
  const oh = await A.onizle(g(hatali, "DAIRE_MALIK"));
  assert.equal(oh.onizleme.hatali, 1);
  assert.equal(oh.onizleme.hatalar[0]!.mesaj, "Satır 3: arsa payı sayı değil: '1/48'");
  assert.equal(oh.onizleme.uygulanabilir, false);
  assert.ok(oh.uyarilar.some((u) => u.includes("TC Kimlik No")), "TCKN uyarısı");
  assert.ok(!JSON.stringify(oh).includes("11111111111"), "TCKN değeri önizlemede yok");
  await assert.rejects(A.uygula(g(hatali, "DAIRE_MALIK")), /hata var/);
  assert.deepEqual(await sayim(), bos);
  console.log(`   ${oh.onizleme.hatalar[0]!.mesaj} · uygula reddedildi · DB değişmedi`);

  adim("DAIRE_MALIK: önizleme yazmaz; uygula; geri al; yeniden uygula");
  const ob = await A.onizle(g(daireDosya, "DAIRE_MALIK", { arsaPayiPayda: 1000 }));
  assert.deepEqual(await sayim(), bos, "önizleme DB'ye yazmamalı");
  assert.equal(ob.onizleme.uygulanabilir, true, JSON.stringify(ob.onizleme.engel));
  assert.equal(ob.onizleme.guncellenecek, 12);
  assert.equal(ob.onizleme.genelUyarilar.filter((x) => x.startsWith("Arsa")).length, 0);
  console.log(`   önizleme: ${ob.onizleme.ozet}`);
  const u1 = await A.uygula(g(daireDosya, "DAIRE_MALIK", { arsaPayiPayda: 1000 }));
  const dairelerSonra = await db.daire.findMany({ where: { siteId }, include: { kisiler: true } });
  assert.equal(dairelerSonra.reduce((t, d) => t + d.arsaPayi, 0), 1000, "Σ arsa payı");
  assert.ok(dairelerSonra.every((d) => d.arsaPayiPayda === 1000 && d.m2 > 85));
  assert.equal(dairelerSonra.reduce((t, d) => t + d.m2, 0), 12 * 85 + 78, "Σ m²");
  assert.equal(await db.kisi.count({ where: { siteId } }), 14, "12 malik + 2 kiracı");
  assert.equal(await db.cariHesap.count({ where: { siteId, tur: "UYE_KIRACI" } }), 2);
  assert.equal(await db.cariHesap.count({ where: { siteId, tur: "UYE_MALIK", ad: { contains: "Test Malik" } } }), 12, "malik carileri bağlandı");
  assert.equal(await db.kisi.count({ where: { siteId, OR: [{ ad: { contains: "11111111111" } }, { telefon: { contains: "11111111111" } }] } }), 0, "TCKN saklanmadı");
  console.log(`   uygulandı: ${u1.ozet}; Σ arsa payı 1000, Σ m² doğru, TCKN saklanmadı`);
  // yinelenen aktarım: uyarı + mod ATLA ile mükerrer yok
  const tekrar = await A.onizle(g(daireDosya, "DAIRE_MALIK", { mod: "ATLA" }));
  assert.ok(tekrar.uyarilar.some((x) => x.includes("daha önce")), "aynı dosya uyarısı");
  assert.equal(tekrar.onizleme.atlanan, 12); assert.equal(tekrar.onizleme.uygulanabilir, false);
  // geri al
  const gr = await A.geriAl(siteId, u1.islemId, "test geri alma");
  assert.equal(gr.geriAlinan, 0);
  assert.deepEqual(await sayim(), bos, "geri alma sonrası başlangıç sayıları");
  assert.ok((await db.daire.findMany({ where: { siteId } })).every((d) => d.m2 === 0 && d.arsaPayi === 0 && d.arsaPayiPayda === 1), "daire alanları eski değerlere döndü");
  assert.equal(await db.cariHesap.count({ where: { siteId, ad: "Malik bilgisi girilmedi" } }), 12, "cari adları geri geldi");
  await assert.rejects(A.geriAl(siteId, u1.islemId, "ikinci"), /zaten geri alınmış/);
  console.log("   geri alındı (daire alanları/cari adları eski haline), ikinci geri al engellendi");
  // yeni blok + yeni daire (EKLE) ve geri al
  const ekle = await xlsxUret(B, [["B Blok", "1", "Ek Malik", "", 10, 70, 1, ""]]);
  const ue = await A.uygula(g(ekle, "DAIRE_MALIK", { arsaPayiPayda: 1000 }));
  assert.equal((await sayim()).daire, 13); assert.equal((await sayim()).blok, 2);
  assert.equal((await A.geriAl(siteId, ue.islemId, "ek geri alma")).geriAlinan, 1);
  assert.deepEqual(await sayim(), bos);
  console.log("   yeni blok + yeni daire eklendi ve geri alındı");
  const u2 = await A.uygula(g(daireDosya, "DAIRE_MALIK", { arsaPayiPayda: 1000 }));

  adim("DEVIR: önizleme, uygula, mizan dengeli");
  const DB = BICIMLER.SITEZEKA_SABLONU.basliklar.DEVIR!;
  const devirSatir = (n: number): unknown[] => ["A Blok", String(n), n <= 10 ? `${n * 100},50` : n === 11 ? "250,00 ₺ (A)" : "-75", "", new Date(Date.UTC(2026, 0, 1))];
  const devirDosya = await xlsxUret(DB, Array.from({ length: 12 }, (_, i) => devirSatir(i + 1)));
  const od = await A.onizle(g(devirDosya, "DEVIR"));
  assert.equal(od.onizleme.uygulanabilir, true, od.onizleme.engel);
  const borcBeklenen = 550500 /* Σ n*100,50 = 5.505,00 TL */;
  assert.deepEqual(od.onizleme.devirFisi, { borcSatir: 10, alacakSatir: 2, borcToplamKurus: borcBeklenen, alacakToplamKurus: 25000 + 7500, tarih: "2026-01-01" });
  assert.equal((await sayim()).fis, 0, "önizleme fiş yazmaz");
  console.log(`   önizleme: ${od.onizleme.ozet}`);
  const ud = await A.uygula(g(devirDosya, "DEVIR"));
  assert.equal((await sayim()).fis, 1);
  const toplam = async () => {
    const a = await db.yevmiyeSatir.aggregate({ where: { siteId }, _sum: { borcKurus: true, alacakKurus: true } });
    return { borc: a._sum.borcKurus ?? 0, alacak: a._sum.alacakKurus ?? 0 };
  };
  const t1 = await toplam();
  assert.equal(t1.borc, t1.alacak, "mizan dengeli");
  assert.equal(t1.borc, borcBeklenen + 32500 /* 500 B (alacaklar) */ , "toplam borç = 120 B + 500 B");
  const sat = async (kod: string) => { const a = await db.yevmiyeSatir.aggregate({ where: { siteId, hesapKod: kod }, _sum: { borcKurus: true, alacakKurus: true } }); return (a._sum.borcKurus ?? 0) - (a._sum.alacakKurus ?? 0); };
  assert.equal(await sat("120"), borcBeklenen); assert.equal(await sat("340"), -32500); assert.equal(await sat("500"), 32500 - borcBeklenen);
  console.log(`   fiş #${ud.fisNo}: 120 B ${borcBeklenen}, 340 A 32500, 500 dengeler; mizan dengeli (borç = alacak = ${t1.borc})`);
  const tekrarDevir = await A.onizle(g(devirDosya, "DEVIR"));
  assert.equal(tekrarDevir.onizleme.uygulanabilir, false);
  assert.ok(tekrarDevir.onizleme.hatalar[0]!.mesaj.includes("daha önce aktarılmış"));
  await assert.rejects(A.uygula(g(devirDosya, "DEVIR")), /hata var/);
  console.log("   ikinci devir aktarımı engellendi (mükerrer)");

  adim("BANKA: aktar, mükerrer atla, geri al");
  const bankaDosya = await xlsxUret(["Tarih", "Açıklama", "Tutar"], [[new Date(Date.UTC(2026, 10, 3)), "AIDAT A-1 KASIM", "1.500,00"], ["04.11.2026", "ELEKTRIK FATURASI", "-2.300,75"]]);
  const ub = await A.uygula(g(bankaDosya, "BANKA"));
  assert.equal((await sayim()).banka, 2);
  const ob2 = await A.onizle(g(bankaDosya, "BANKA"));
  assert.equal(ob2.onizleme.atlanan, 2); assert.equal(ob2.onizleme.uygulanabilir, false);
  assert.equal((await A.geriAl(siteId, ub.islemId, "banka geri alma")).geriAlinan, 2);
  assert.equal((await sayim()).banka, 0);
  console.log("   2 hareket eklendi, aynı dosya mükerrer (atlanır), geri alındı");

  adim("CSV okuma (noktalı virgül, tırnak)");
  const csv = await A.dosyaOku(Buffer.from('﻿Tarih;Açıklama;Tutar\n03.11.2026;"AIDAT; B-3";1.500,00\n', "utf8"), "e.csv");
  assert.deepEqual(csv.sayfalar[0]!.satirlar[1], ["03.11.2026", "AIDAT; B-3", "1.500,00"]);
  await assert.rejects(A.dosyaOku(Buffer.from("x"), "eski.xls"), /xlsx/);
  await assert.rejects(A.dosyaOku(Buffer.alloc(5 * 1024 * 1024 + 1), "buyuk.xlsx"), /MB/);
  console.log("   csv, .xls yönlendirmesi, 5 MB limiti OK");

  adim("DEVIR geri al: ters fiş; sonra DAIRE_MALIK geri al engellenir (devir carilerine bağlı)");
  const gd = await A.geriAl(siteId, ud.islemId, "devir geri alma");
  assert.ok(gd.tersFisNo);
  assert.equal(await sat("120"), 0, "120 net sıfır"); assert.equal(await sat("340"), 0); assert.equal(await sat("500"), 0);
  const t2 = await toplam(); assert.equal(t2.borc, t2.alacak, "geri alma sonrası mizan dengeli");
  assert.equal((await sayim()).fis, 2, "orijinal + ters fiş (silinmez)");
  assert.equal((await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, no: 1 } })).durum, "TERS_EDILDI");
  await assert.rejects(A.geriAl(siteId, ud.islemId, "ikinci"), /zaten geri alınmış/);
  await assert.rejects(A.geriAl(siteId, u2.islemId, "daire geri alma"), /Geri alınamaz.*muhasebe satırı/);
  const gecmis = await A.aktarimGecmisi(siteId);
  console.log(`   ters fiş #${gd.tersFisNo}; 120/340/500 net 0; mizan dengeli; geçmiş: ${gecmis.map((x) => `${x.tur}:${x.durum}`).join(", ")}`);

  adim("Test sitesini sil");
  await siteSil(siteId);
  assert.equal(await db.site.count({ where: { ad: SITE_AD } }), 0);
  assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), 0);
  console.log("   silindi");

  adim("kontrol.ts (son)");
  kontrol("son");
  console.log("\nV2-06 DUMAN OK");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
