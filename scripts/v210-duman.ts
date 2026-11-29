// V2-10 duman testi: hukuk işlemleri. Adaylar -> toplu ihtar (4 ayrı docx, KVKK) -> B-3 icra ön bilgi -> ICRADA -> kontrol TAMAM -> kapat.
// ÖNEMLİ: dev.db'ye dokunmaz. Ayrı DB (bkz. v207-duman.ts başlığı):
//   SCR=<geçici klasör>; mkdir -p $SCR/prisma $SCR/a/b
//   DATABASE_URL=file:$SCR/prisma/dev.db pnpm exec tsx scripts/test-db.ts $SCR/prisma/dev.db
//   cd $SCR/a/b && DATABASE_URL=file:$SCR/prisma/dev.db <kök>/node_modules/.bin/tsx --tsconfig <kök>/apps/web/tsconfig.json <kök>/scripts/v210-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ set() {}, delete() {}, get() { return undefined; } }) };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
process.env.SITEZEKA_SABLON_DIZINI = resolve(KOK, "docs/hukuk/sablonlar");
const OZET = resolve(KOK, "demo-dosyalar/demo-veri/borc-ozeti.md"); // kontrol.ts yeniden yazar; sonda eski haline getirilir
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const kontrol = (etiket: string) => {
  const c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil:\n${c.slice(-800)}`);
  console.log(`   KONTROL TAMAM (${etiket})`);
  return c;
};
/** docx (zip) içindeki document.xml düz metni. */
function docxMetni(buf: Buffer): { xml: string; metin: string } {
  const f = resolve(process.env.TMPDIR ?? "/tmp", `v210-${Math.random().toString(36).slice(2)}.docx`);
  writeFileSync(f, buf);
  const xml = execSync(`unzip -p "${f}" word/document.xml`, { encoding: "utf8", maxBuffer: 50_000_000 });
  return { xml, metin: [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" ") };
}
const kodVar = (metin: string, kod: string) => new RegExp(`(?<![\\w-])${kod}(?![\\w])`).test(metin);
const tlYazi = (k: number) => `${String(Math.floor(k / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(k % 100).padStart(2, "0")}`;

async function main() {
  assert.ok(process.env.DATABASE_URL?.startsWith("file:"), "DATABASE_URL ayrı bir test DB'sine işaret etmeli");
  const oncekiOzet = readFileSync(OZET, "utf8");
  const { db } = await import("../apps/web/src/lib/db");
  const H = await import("../apps/web/src/lib/veri/hukuk");
  const HA = await import("../apps/web/src/lib/veri/hukuk-actions");
  const { daireleriGetir, siteGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");

  try {
    adim("kontrol.ts (başlangıç)");
    const c0 = kontrol("başlangıç");
    assert.ok(c0.includes("18241,33") && c0.includes("4589,78"));
    const site = await siteGetir();
    const siteId = site.id;
    const borc0 = new Map((await daireleriGetir()).map((d) => [d.id, d.borcKurus]));
    assert.equal(borc0.get("B-3"), 1824133);

    adim("İhtar adayları (en az 3 ay)");
    const adaylar = await H.ihtarAdaylari({ minAy: 3 });
    const kodlar = adaylar.map((a) => a.daireKod);
    for (const k of ["B-3", "B-7", "B-11", "B-14"]) assert.ok(kodlar.includes(k), `${k} aday olmalı (adaylar: ${kodlar.join(",")})`);
    for (const a of adaylar) {
      assert.ok(a.gecikmeAy >= 3);
      assert.equal(a.toplamKurus, borc0.get(a.daireKod), `${a.daireKod} aday toplamı motor borcu ile eşit`);
      assert.equal(a.borc.kalemler.reduce((s, k) => s + k.toplamKurus, 0), a.toplamKurus);
      assert.equal(a.icrada, false);
    }
    assert.ok((await H.ihtarAdaylari({ minAy: 3, minTutarKurus: 1_000_000 })).every((a) => a.toplamKurus >= 1_000_000));
    console.log(`   ${adaylar.length} aday: ${adaylar.map((a) => `${a.daireKod}(${a.gecikmeAy}ay)`).join(", ")}`);
    assert.equal((await HA.ihtarAdaylariGetir({ minAy: -1 })).ok, false);

    adim("Toplu ihtar: 4 daire -> 4 ayrı belge, KVKK");
    const SEC = ["B-3", "B-7", "B-11", "B-14"];
    const sonuc = await H.topluIhtarOlustur(SEC, { tarih: BUGUN, sonOdemeGunu: 15 });
    assert.equal(sonuc.belgeler.length, 4);
    assert.deepEqual(sonuc.atlanan, []);
    assert.ok(sonuc.birlesikUrl);
    const tumKisiler = await db.daireKisi.findMany({ where: { siteId }, include: { kisi: true, daire: { include: { blok: true } } } });
    for (const b of sonuc.belgeler) {
      const kayit = await db.hukukBelgesi.findUniqueOrThrow({ where: { id: b.belgeId } });
      const cikti = await H.kayitliBelgeDocx(b.belgeId, "IHTAR");
      const { metin } = docxMetni(cikti.buffer);
      assert.ok(metin.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"), "docx ilk paragraf TASLAK");
      assert.ok(kayit.metin.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"));
      assert.ok(metin.includes("KMK m.20"), "KMK m.20 atfı");
      assert.ok(kodVar(metin, b.daireKod), `${b.daireKod} kendi kodu var`);
      for (const diger of SEC.filter((k) => k !== b.daireKod)) assert.ok(!kodVar(metin, diger), `${b.daireKod} ihtarında başka daire kodu: ${diger}`);
      const kendi = tumKisiler.filter((x) => `${x.daire.blok.ad.replace(" Blok", "")}-${x.daire.no}` === b.daireKod);
      const malikAd = kendi.find((x) => x.rol === "MALIK" && !x.bitis)!.kisi.ad;
      assert.ok(metin.includes(malikAd), "muhatap malik adı var");
      for (const x of tumKisiler) {
        if (x.kisi.ad === malikAd) continue;
        assert.ok(!metin.includes(x.kisi.ad), `${b.daireKod} ihtarında başka kişi/kiracı adı (KVKK, ONAY-14): ${x.kisi.ad}`);
      }
      assert.ok(!/<!--|\{\{|\}\}/.test(metin), "yer tutucu/yorum kalmadı");
      const dosya = await db.hukukDosyasi.findUniqueOrThrow({ where: { id: b.dosyaId } });
      assert.equal(dosya.tur, "IHTAR");
      const snap = JSON.parse(dosya.borcAnlik) as { genelToplamKurus: number };
      assert.equal(snap.genelToplamKurus, borc0.get(b.daireKod));
      assert.ok(metin.includes(tlYazi(snap.genelToplamKurus)), `${b.daireKod} genel toplam ihtarda`);
      assert.equal(kayit.icerikHash, b.hash);
    }
    console.log(`   ${sonuc.belgeler.map((b) => b.ihtarNo).join(", ")}; boş alan uyarıları: ${sonuc.belgeler.map((b) => b.uyarilar.length).join("/")}`);
    // Aynı daireye ikinci üretim mevcut IHTAR dosyasını yeniden kullanır (yeni dosya açmaz)
    const yeniden = await H.topluIhtarOlustur(["B-3"], { tarih: BUGUN });
    assert.equal(yeniden.belgeler[0]!.dosyaId, sonuc.belgeler[0]!.dosyaId);
    assert.equal(await db.hukukDosyasi.count({ where: { siteId } }), 4);
    await assert.rejects(() => H.topluIhtarOlustur(["B-3"], { tarih: "28.11.2026" }), /biçiminde/);
    await assert.rejects(() => H.topluIhtarOlustur([], { tarih: BUGUN }), /daire/);
    const yok = await H.topluIhtarOlustur(["Z-99"], { tarih: BUGUN });
    assert.equal(yok.belgeler.length, 0);
    assert.equal(yok.atlanan[0]!.daireKod, "Z-99");

    adim("Birleşik tek docx (her ihtar ayrı sayfa)");
    const bir = await H.birlesikIhtarDocx(sonuc.belgeler.map((b) => b.belgeId));
    const { xml, metin: bm } = docxMetni(bir.buffer);
    assert.ok((xml.match(/w:pageBreakBefore/g) ?? []).length >= 3, "sayfa sonları");
    for (const k of SEC) assert.ok(kodVar(bm, k));
    await assert.rejects(() => H.birlesikIhtarDocx(["yok"]), /bulunamadı/);

    adim("B-3 icra ön bilgi");
    const b3 = sonuc.belgeler.find((b) => b.daireKod === "B-3")!;
    const icra = await H.icraOnBilgi(b3.dosyaId);
    assert.equal(icra.asama, "ICRA_HAZIRLIK");
    const ic = docxMetni((await H.kayitliBelgeDocx(icra.belgeId, "ICRA_ON_BILGI")).buffer).metin;
    assert.ok(ic.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"));
    assert.ok(ic.includes("18.241,33"), "genel toplam 18.241,33");
    assert.ok(ic.includes("Avukat bölümü") && ic.includes("Takip türü: ____"), "avukat alanları boş");
    for (const diger of ["B-7", "B-11", "B-14"]) assert.ok(!kodVar(ic, diger));

    adim("ICRADA + daire listesi işareti");
    await assert.rejects(() => H.durumGuncelle("yok", "ICRADA", "x"), /bulunamadı/);
    const g = await H.durumGuncelle(b3.dosyaId, "ICRADA", "Avukata teslim edildi (demo)", "Av. Demo Avukat (sahte)");
    assert.equal(g.asama, "ICRADA");
    assert.ok((await H.icradaDaireKodlari()).has("B-3"));
    assert.equal((await H.ihtarAdaylari({ minAy: 3 })).find((a) => a.daireKod === "B-3")!.icrada, true);
    const dl = await HA.hukukDosyalariGetir();
    assert.ok(dl.ok);
    if (dl.ok) {
      const d3 = dl.dosyalar.find((d) => d.daireKod === "B-3")!;
      assert.equal(d3.asama, "ICRADA");
      assert.ok(d3.belgeler.length >= 3);
    }
    assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "HukukDosyasi", kayitId: b3.dosyaId } })) >= 2, "denetim izi (ICRA_HAZIRLIK + ICRADA)");

    adim("Borç rakamları değişmedi + kontrol TAMAM");
    const borc1 = new Map((await daireleriGetir()).map((d) => [d.id, d.borcKurus]));
    for (const [k, v] of borc0) assert.equal(borc1.get(k), v, `${k} borcu değişmemeli`);
    const c1 = kontrol("icrada");
    assert.ok(c1.includes("18241,33") && c1.includes("4589,78"));

    adim("Kapat");
    await assert.rejects(() => H.durumGuncelle(b3.dosyaId, "KAPANDI", "  "), /neden|not/i);
    await H.durumGuncelle(b3.dosyaId, "KAPANDI", "Borç tahsil edildi (demo)");
    assert.ok(!(await H.icradaDaireKodlari()).has("B-3"));
    await assert.rejects(() => H.durumGuncelle(b3.dosyaId, "ICRADA", "geri"), /geçilemez/);
    await assert.rejects(() => H.icraOnBilgi(b3.dosyaId), /Kapanmış/);
    assert.equal(await db.hukukDosyasi.count({ where: { siteId, tur: "KAPANDI" } }), 1, "silme yok; dosya durur");

    adim("Vekâletname + antetli");
    const top = await db.toplanti.findFirstOrThrow({ where: { siteId }, orderBy: { birinciTarih: "desc" } });
    const vm = docxMetni((await H.vekaletname("B-7", top.id, { vekilAd: "Demo Vekil (sahte)" })).buffer).metin;
    assert.ok(vm.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR") && vm.includes("VEKÂLETNAMESİ") && vm.includes("B / B-7") && vm.includes("Demo Vekil (sahte)"));
    assert.ok(!kodVar(vm, "B-3"));
    await assert.rejects(() => H.vekaletname("Z-99", top.id), /bulunamadı/);
    const am = docxMetni((await H.antetliEvrak({ konu: "Genel kurul duyurusu", metin: "Sayın Kat Malikleri,\nToplantı bilgisi ekte." })).buffer).metin;
    assert.ok(am.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR") && am.includes(site.ad) && am.includes("Konu: Genel kurul duyurusu"));
    assert.ok((await H.antetliEvrak({ konu: "Boş" })).buffer.length > 1000);
    await assert.rejects(() => H.antetliEvrak({ konu: " " }), /Konu/);

    adim("kontrol.ts (son)");
    const cs = kontrol("son");
    assert.ok(cs.includes("18241,33") && cs.includes("4589,78"));
    console.log("\nV2-10 DUMAN TAMAM");
  } finally {
    writeFileSync(OZET, oncekiOzet);
    await db.$disconnect();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
