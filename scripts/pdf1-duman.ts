// PDF-1 duman testi: toplu hesap durumu PDF'leri. Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/pdf1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-pdf1-")), "pdf1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const S = await import("../apps/web/src/lib/hesap-durumu");
  const { db } = await import("../apps/web/src/lib/db");
  const V = await import("../apps/web/src/lib/veri/hesap-durumu");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { hesapDurumuPdf } = await import("../apps/web/src/lib/hesap-durumu-pdf");
  const RP = await import("../apps/web/src/app/api/hesap-durumu/pdf/route");
  const RT = await import("../apps/web/src/app/api/hesap-durumu/toplu/route");

  adim("1) saf yardımcılar: ton, dosya adı, mesaj, IBAN maskesi");
  assert.equal(S.tonSec(0), "BILGI"); assert.equal(S.tonSec(1), "NAZIK"); assert.equal(S.tonSec(2), "NAZIK"); assert.equal(S.tonSec(3), "CIDDI"); assert.equal(S.tonSec(9), "CIDDI");
  assert.equal(S.dosyaAdi("A-2", "MALIK", "2026-12-13"), "A-2_malik_hesap-durumu_2026-12.pdf");
  assert.equal(S.dosyaAdi("B 3/1", "KIRACI", "2026-11-28"), "B-3-1_kiraci_hesap-durumu_2026-11.pdf");
  assert.equal(S.dosyaAdi("Şişli-İ4", "MALIK", "2026-12-01"), "Sisli-I4_malik_hesap-durumu_2026-12.pdf");
  assert.equal(S.mesajDoldur("Merhaba {ad}, {site} {daire}", { ad: "Ayşe Yılmaz", daire: "A-2", site: "Kalevar" }), "Merhaba Ayşe, Kalevar A-2");
  assert.equal(S.mesajDoldur("Merhaba {ad}, {site}", { ad: null, daire: "A-2", site: "Kalevar" }), "Merhaba, Kalevar");
  assert.equal(S.mesajDoldur("Merhaba {ad}, x", { ad: "A*** Y***", daire: "A-2", site: "K" }), "Merhaba, x", "maskeli ad kullanılmaz");
  for (const t of S.TONLAR) { const m = S.VARSAYILAN_MESAJLAR[t]; assert.ok(!/\d/.test(m) && !/borç|icra|hukuk/i.test(m), `ton ${t}: tutar/borç/icra sözcüğü yok`); }
  assert.equal(S.ibanMaske(null), "________"); assert.ok(!S.ibanMaske("TR330006100519786457841326").includes("78645784"));

  adim("2) veri = bakiye listesi (kuruşu kuruşuna); kiracıda tazminat yok");
  const daireler = await daireleriGetir();
  const liste = await V.hesapDurumuListesi({ kisiGorur: true });
  assert.ok(liste.satirlar.length >= daireler.length, "her daire için malik satırı");
  let kiracili = 0, borclu = 0, tazminatli = 0;
  for (const d of daireler) {
    const m = await V.hesapDurumuVeri(d.id, "MALIK", { kisiGorur: true });
    assert.equal(m.kutu.vadesiGelmisKurus, d.bakiye.vadesiGelmisKurus, `${d.id} vadesi gelmiş`);
    assert.equal(m.kutu.yaklasanKurus, d.bakiye.yaklasanKurus);
    assert.equal(m.kutu.avansKurus, d.bakiye.alacakBakiyesiKurus);
    assert.equal(m.kalanKurus, d.borcKurus, `${d.id}: PDF kalan = bakiye ekranı borcu`);
    const ls = liste.satirlar.find((x) => x.daireKodu === d.id && x.rol === "MALIK")!;
    assert.equal(ls.borcKurus, m.kutu.vadesiGelmisKurus, "liste = PDF kutusu");
    assert.equal(m.acikKalemler.reduce((t, x) => t + x.anaparaKurus, 0), d.bakiye.vadesiGelmisAnaparaKurus, "açık kalem anapara toplamı");
    assert.equal(m.acikKalemler.reduce((t, x) => t + x.tazminatKurus, 0), d.bakiye.tazminatKalanToplamKurus);
    if (d.bakiye.vadesiGelmisKurus > 0) borclu++;
    if (d.bakiye.tazminatKalanToplamKurus > 0) tazminatli++;
    if (d.kiraci !== null) {
      kiracili++;
      const k = await V.hesapDurumuVeri(d.id, "KIRACI", { kisiGorur: true });
      assert.equal(k.tazminatGoster, false);
      assert.equal(k.kutu.vadesiGelmisKurus, d.bakiye.vadesiGelmisAnaparaKurus, "kiracı yalnız anapara");
      assert.equal(k.kalanKurus, d.bakiye.anaparaToplamKurus, `${d.id}: kiracı kalan = anapara toplamı`);
      assert.ok(k.hareketler.every((x) => !/tazminat/i.test(x.aciklama)), "kiracıda tazminat satırı yok");
      assert.ok(k.acikKalemler.every((x) => x.tazminatKurus === 0));
      assert.equal(k.tazminatKalanKurus, 0);
      assert.ok(!k.kisiAd.includes(d.malikler[0] ?? "\u0000"), "kiracı belgesinde malik adı yok");
      assert.ok(!m.kisiAd.includes(d.kiraci), "malik belgesinde kiracı adı yok");
    } else await assert.rejects(() => V.hesapDurumuVeri(d.id, "KIRACI", { kisiGorur: true }), /kiracı yok/);
  }
  console.log(`   ${daireler.length} daire, ${kiracili} kiracılı, ${borclu} borçlu, ${tazminatli} tazminatlı`);
  assert.ok(borclu > 0 && kiracili > 0);
  const maskeli = await V.hesapDurumuVeri(daireler[0]!.id, "MALIK", { kisiGorur: false });
  assert.ok(/\*\*\*/.test(maskeli.kisiAd), "okuma.kisi yoksa ad maskelenir");

  adim("3) PDF üretimi");
  const ornek = daireler.find((d) => d.kiraci !== null && d.bakiye.tazminatKalanToplamKurus > 0) ?? daireler.find((d) => d.kiraci !== null)!;
  const pm = await hesapDurumuPdf(await V.hesapDurumuVeri(ornek.id, "MALIK", { kisiGorur: true }));
  const pk = await hesapDurumuPdf(await V.hesapDurumuVeri(ornek.id, "KIRACI", { kisiGorur: true }));
  for (const p of [pm, pk]) { assert.equal(p.subarray(0, 5).toString(), "%PDF-"); assert.ok(p.length > 8_000); }

  const sayfaSayisi = (b: Buffer) => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  const { tlPdf, bakiyePdf } = await import("../apps/web/src/lib/hesap-durumu-pdf");
  assert.equal(bakiyePdf(-149400), "1.494,00 ₺ alacak"); assert.equal(bakiyePdf(0), "0,00 ₺"); assert.equal(bakiyePdf(123456), tlPdf(123456));
  for (const d of daireler) {
    const v = await V.hesapDurumuVeri(d.id, "MALIK", { kisiGorur: true });
    if (v.acikKalemler.length === 0 && v.hareketler.length <= 12) assert.equal(sayfaSayisi(await hesapDurumuPdf(v)), 1, `${d.id}: açık kalemsiz kısa belge tek sayfa`);
  }

  adim("4) API: tek PDF, toplu, DenetimIzi");
  const once = await db.denetimIzi.count({ where: { tablo: "HesapDurumuPdf" } });
  const r1 = await RP.GET(new Request(`http://x/api/hesap-durumu/pdf?daire=${ornek.id}&rol=MALIK`));
  assert.equal(r1.status, 200, await r1.clone().text());
  assert.match(r1.headers.get("content-disposition")!, new RegExp(`filename="${ornek.id}_malik_hesap-durumu_2026-11.pdf"`));
  assert.equal(r1.headers.get("content-type"), "application/pdf");
  const r0 = await RP.GET(new Request("http://x/api/hesap-durumu/pdf?daire=ZZ-99&rol=MALIK"));
  assert.equal(r0.status, 400);
  const secili = daireler.slice(0, 5).map((d) => ({ daire: d.id, rol: "MALIK" }));
  const rt = await RT.POST(new Request("http://x/api/hesap-durumu/toplu", { method: "POST", body: JSON.stringify({ ogeler: secili }) }));
  assert.equal(rt.status, 200, await rt.clone().text());
  const j = (await rt.json()) as { dosyalar: { ad: string; base64: string }[] };
  assert.equal(j.dosyalar.length, 5);
  assert.equal(new Set(j.dosyalar.map((x) => x.ad)).size, 5, "dosya adları benzersiz");
  assert.ok(j.dosyalar.every((x) => Buffer.from(x.base64, "base64").subarray(0, 5).toString() === "%PDF-"));
  const rBos = await RT.POST(new Request("http://x/api/hesap-durumu/toplu", { method: "POST", body: JSON.stringify({ ogeler: [] }) }));
  assert.equal(rBos.status, 400);
  const izler = await db.denetimIzi.findMany({ where: { tablo: "HesapDurumuPdf" } });
  assert.equal(izler.length - once, 2, "tek + toplu = 2 iz");
  const son = izler.map((x) => JSON.parse(x.sonraki ?? "{}") as { adet?: number }).map((x) => x.adet).sort();
  assert.deepEqual(son.slice(-2), [1, 5]);
  assert.ok(izler.every((x) => !/MALIK|KIRACI|%PDF/.test(x.sonraki ?? "")), "iz içerik taşımaz");

  console.log("\nPDF-1 duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
