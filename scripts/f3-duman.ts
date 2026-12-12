// F-3 AI ay sonu paketi duman testi. Geçici DB (os.tmpdir; dev.db'ye DOKUNMAZ), bitişte silinir. AI çağrısı sahte istemciyle (ağ yok).
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/f3-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-f3-"));
const dbDosya = join(gecici, "f3.db");
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  adim("Yer tutucu doğrulayıcı (saf)");
  const Y = await import("../apps/web/src/lib/veri/ay-sonu-yer-tutucu");
  const izinli = ["R4.toplamGelir", "R4.toplamGider", "R9.toplamBorc", "KONTROL.bankaBekleyen"];
  const zorunlu = ["R4.toplamGelir", "R4.toplamGider"];
  // rakam uydurma reddi
  let r = Y.yerTutucuDogrula(["Gelir {{R4.toplamGelir}} oldu. Gider ise 12.345 TL olmuştur. Bu gider {{R4.toplamGider}} ile uyumludur."], izinli, zorunlu);
  assert.equal(r.reddedilenCumleler.length, 1); assert.equal(r.reddedilenCumleler[0]!.neden, "RAKAM");
  assert.ok(!r.paragraflar[0]!.metin.includes("12.345")); assert.ok(r.gecerli);
  r = Y.yerTutucuDogrula(["Gelir {{R4.toplamGelir}}. Yüzde 5 arttı. Gider {{R4.toplamGider}}."], izinli, zorunlu);
  assert.equal(r.reddedilenCumleler.length, 1);
  r = Y.yerTutucuDogrula(["Gider on iki bin lira oldu. Gelir {{R4.toplamGelir}} ve {{R4.toplamGider}}."], izinli, zorunlu);
  assert.equal(r.reddedilenCumleler[0]!.neden, "SAYI_SOZCUGU");
  // yer tutucu içindeki nokta/harf rakam sayılmaz; yer tutucu adındaki rakam (GIDER1) da sorun değil
  r = Y.yerTutucuDogrula(["Gelir {{R4.toplamGelir}} gider {{R4.toplamGider}} 1. kalem {{GIDER1.ad}}."], [...izinli, "GIDER1.ad"], zorunlu);
  assert.equal(r.reddedilenCumleler.length, 1); // "1." rakam
  // bilinmeyen yer tutucu
  r = Y.yerTutucuDogrula(["Toplam {{R4.uydurma}} olmuştur. Gelir {{R4.toplamGelir}} gider {{R4.toplamGider}}."], izinli, zorunlu);
  assert.deepEqual(r.bilinmeyenYerTutucular, ["R4.uydurma"]); assert.equal(r.reddedilenCumleler[0]!.neden, "BILINMEYEN_YER_TUTUCU"); assert.ok(r.gecerli);
  // eksik zorunlu yer tutucu
  r = Y.yerTutucuDogrula(["Gelir {{R4.toplamGelir}} oldu."], izinli, zorunlu);
  assert.deepEqual(r.eksikZorunlu, ["R4.toplamGider"]); assert.equal(r.gecerli, false);
  r = Y.yerTutucuDogrula(["Her şey yolunda."], izinli, zorunlu);
  assert.equal(r.gecerli, false);
  // tamamen rakamlı model: hiçbir paragraf kalmaz
  r = Y.yerTutucuDogrula(["Gelir 100 TL."], izinli, []);
  assert.equal(r.paragraflar.length, 0); assert.equal(r.gecerli, false);
  // yasaklı ifade (ibra) + bozuk yer tutucu
  r = Y.yerTutucuDogrula(["Yönetim ibra edilmelidir. Gelir {{R4.toplamGelir}} gider {{R4.toplamGider}}. Bozuk {{R4.toplamGelir ."], izinli, zorunlu);
  assert.equal(r.reddedilenCumleler.length, 2);
  assert.throws(() => Y.yerTutucuDoldur("{{yok.deger}}", {}), /Yer tutucu değeri yok/);
  assert.equal(Y.yerTutucuDoldur("A {{x.y}} B {{x.y}}", { "x.y": "1,00 TL" }), "A 1,00 TL B 1,00 TL");
  assert.ok(Y.kisiselVeriBul("A-3 borçlu, 12345678901, TR330006100519786457841326").length >= 3);
  console.log("   rakam uydurma, sayı sözcüğü, bilinmeyen/eksik yer tutucu, ibra ifadesi reddi tamam");

  adim("Hazırlık: geçici DB (migrate deploy + seed)");
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH; delete env.ANTHROPIC_API_KEY;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.ANTHROPIC_API_KEY;
  const { db } = await import("../apps/web/src/lib/db");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
  const { menuRozetleri } = await import("../apps/web/src/lib/veri/menu-rozet");
  const { raporGetir, raporBaglamiKur } = await import("../apps/web/src/lib/veri/rapor");
  const S = await import("../apps/web/src/lib/veri/ay-sonu");
  const A = await import("../apps/web/src/lib/veri/ay-sonu-aciklama");
  const B = await import("../apps/web/src/lib/veri/ay-sonu-belge");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const sayim = async () => ({
    odeme: await db.odeme.count({ where: { siteId: site.id } }), fis: await db.yevmiyeFis.count({ where: { siteId: site.id } }),
    tahakkuk: await db.tahakkuk.count({ where: { siteId: site.id } }), gider: await db.gider.count({ where: { siteId: site.id } }),
    talimat: await db.bankaTalimati.count({ where: { siteId: site.id } }), hareket: await db.bankaHareket.count({ where: { siteId: site.id } }),
  });
  const once = await sayim();

  adim("Kilit rakamlar");
  const daireler = await daireleriGetir();
  assert.equal(daireler.filter((d) => d.gecikmis).length, 16);
  assert.equal(daireler.find((d) => d.id === "B-7")!.borcKurus, 458978);

  adim("kapanisKontrolu(2026-11): panel ve menü rozetleriyle aynı");
  const k = await S.kapanisKontrolu("2026-11");
  const sy = Object.fromEntries(k.satirlar.map((s) => [s.anahtar, s.sayi]));
  const panel = await panelVeri();
  const rozet = await menuRozetleri();
  assert.equal(sy.bankaBekleyen, 200);
  assert.equal(sy.bankaBekleyen, panel.bankaBekleyen); assert.equal(sy.bankaBekleyen, rozet.bankaBekleyen);
  assert.equal(sy.eksikFatura, 1);
  assert.equal(sy.eksikFatura, panel.eksikFatura); assert.equal(sy.eksikFatura, rozet.eksikFatura);
  assert.equal(sy.bildirimBekleyen, panel.bekleyenOdemeBildirimi); assert.equal(sy.bildirimBekleyen, rozet.bildirimBekleyen);
  assert.equal(sy.taslakTalimat, 1);
  assert.equal(sy.borclandirilmamis, 0);
  assert.equal(k.uyariSayisi, k.satirlar.filter((s) => s.sayi > 0).length);
  assert.ok(k.satirlar.every((s) => s.href.startsWith("/")));
  assert.equal(k.donemKilidi.kilitli, false);
  console.log("  ", JSON.stringify(sy), "uyarı:", k.uyariSayisi);
  await assert.rejects(() => S.kapanisKontrolu("2026-13"), /YYYY-AA/);

  adim("kapanisKontrolu: borçlandırılmamış dönem (yeni ay: tüm daireler)");
  const bos = await S.kapanisKontrolu("2027-03");
  assert.equal(bos.satirlar.find((s) => s.anahtar === "borclandirilmamis")!.sayi, daireler.length);

  adim("ayPaketiVerisi: R5/R4/R9 ile kuruşu kuruşuna aynı");
  const v = await S.ayPaketiVerisi("2026-11");
  const kaynak = await raporBaglamiKur();
  const sec = { baslangic: "2026-11-01", bitis: "2026-11-30" };
  const m = await raporGetir("mizan", sec, kaynak), gg = await raporGetir("gelir-gider", sec, kaynak), bl = await raporGetir("borclu", sec, kaynak);
  assert.deepEqual(v.mizan.ozet, m.ozet); assert.deepEqual(v.mizan.satirlar, m.satirlar);
  assert.deepEqual(v.gelirGider.ozet, gg.ozet); assert.deepEqual(v.gelirGider.satirlar, gg.satirlar);
  assert.equal(v.mizanDengeli, true);
  assert.equal(v.borclular.length, bl.satirlar.length);
  assert.equal(v.borcluToplam.toplamKurus, bl.ozet.toplam);
  assert.equal(v.borclular.reduce((s, b) => s + b.toplamKurus, 0), bl.ozet.toplam);
  assert.equal(v.borclular.reduce((s, b) => s + b.tazminatKurus, 0), bl.ozet.tazminat);
  assert.equal(v.borcluToplam.daireSayisi, 16);
  assert.ok(v.borclular.every((b) => /^[A-Z]-\d+$/.test(b.daire) && b.gun > 0 && b.anaparaKurus + b.tazminatKurus === b.toplamKurus));
  assert.equal(Object.keys(v.borclular[0]!).sort().join(), "anaparaKurus,daire,gun,tazminatKurus,toplamKurus");
  assert.equal(v.tahsilatOrani, panel.tahsilatOrani);
  assert.equal(v.borclular.find((b) => b.daire === "B-7")!.toplamKurus, 458978);
  console.log(`   borçlu ${v.borcluToplam.daireSayisi} daire, toplam ${v.borcluToplam.toplamKurus}, tahsilat %${v.tahsilatOrani}, hash ${v.veriHash}`);

  adim("Model girdisi maskeli: isim/daire kodu/TCKN/IBAN/telefon yok");
  const dg = A.yerTutucuDegerleri(v);
  const girdi = A.modelGirdisi(v, dg);
  assert.deepEqual(Y.kisiselVeriBul(girdi.kullanici), []);
  assert.deepEqual(Y.kisiselVeriBul(girdi.sistem), []);
  const kisiler = await db.kisi.findMany({ where: { siteId: site.id }, select: { ad: true } });
  for (const x of kisiler.slice(0, 200)) for (const p of x.ad.split(/\s+/).filter((t) => t.length >= 4)) assert.ok(!girdi.kullanici.includes(p), `isim sızdı: ${p}`);
  for (const b of v.borclular) assert.ok(!girdi.kullanici.includes(`"${b.daire}"`) && !new RegExp(`(?<![A-Za-z0-9])${b.daire}(?![A-Za-z0-9])`).test(girdi.kullanici), "daire kodu sızdı");

  adim("ayPaketiAciklama: DEMO / anahtarsız => hazır şablon, eksiksiz");
  const demo = await A.ayPaketiAciklama("2026-11", { veri: v });
  assert.equal(demo.kaynak, "DEMO"); assert.equal(demo.demoModu, true);
  assert.ok(demo.paragraflar.length >= 5);
  const tum = demo.paragraflar.map((p) => p.metin).join("\n");
  assert.ok(!tum.includes("{{")); assert.ok(tum.includes("Kasım 2026"));
  assert.ok(tum.includes(dg["R4.toplamGelir"]!) && tum.includes(dg["R9.toplamBorc"]!));
  assert.ok(demo.paragraflar.every((p) => p.dayanak.length > 0));
  assert.equal(demo.reddedilenCumleler ?? undefined, undefined);
  assert.ok(demo.uyarilar.every((u) => !u.startsWith("Cümle çıkarıldı")), "hazır şablon doğrulamadan eksiksiz geçmeli");
  assert.ok(demo.kontrolUyarilari.length === k.uyariSayisi);
  // DEMO_MODE=true + anahtar var + istemci enjekte edilmemiş: ağa çıkmaz
  process.env.ANTHROPIC_API_KEY = "sahte-anahtar"; process.env.DEMO_MODE = "true";
  assert.equal((await A.ayPaketiAciklama("2026-11", { veri: v })).kaynak, "DEMO");
  delete process.env.ANTHROPIC_API_KEY; delete process.env.DEMO_MODE;

  adim("ayPaketiAciklama: sahte model çıktıları");
  const cevap = (metin: string) => ({ content: [{ type: "text", text: metin }] });
  let cagri = 0, govdeler: unknown[] = [];
  const iyi = async (g: unknown) => { cagri++; govdeler.push(g); return cevap(JSON.stringify({ paragraflar: [
    { metin: "{{DONEM.ad}} döneminde gelir {{R4.toplamGelir}}, gider {{R4.toplamGider}} oldu.", dayanak: ["R4.toplamGelir"] },
    { metin: "Açık borç {{R9.toplamBorc}} düzeyindedir. Ayrıca 12.345 TL tahsil edilmiştir.", dayanak: [] },
  ] })); };
  let a = await A.ayPaketiAciklama("2026-11", { veri: v, istemci: iyi as never, demoMode: false });
  assert.equal(a.kaynak, "AI"); assert.equal(cagri, 1);
  const at = a.paragraflar.map((p) => p.metin).join(" ");
  assert.ok(!at.includes("12.345")); assert.ok(at.includes(dg["R4.toplamGelir"]!));
  assert.ok(a.uyarilar.some((u) => u.includes("RAKAM")));
  assert.ok(!JSON.stringify(govdeler).includes("tools"));
  // tamamen rakam uyduran model: 2 deneme, sonra hazır şablon
  cagri = 0;
  const kotu = async () => { cagri++; return cevap(JSON.stringify({ paragraflar: [{ metin: "Gelir 1.000.000 TL, gider 900.000 TL." }] })); };
  a = await A.ayPaketiAciklama("2026-11", { veri: v, istemci: kotu as never, demoMode: false });
  assert.equal(a.kaynak, "SABLON_YEDEK"); assert.equal(cagri, 2); assert.ok(a.paragraflar.length >= 5);
  assert.ok(!a.paragraflar.some((p) => p.metin.includes("1.000.000")));
  // eksik zorunlu yer tutucu
  cagri = 0;
  const eksik = async () => { cagri++; return cevap("Dönem sakin geçti.\n\nGelir {{R4.toplamGelir}} oldu."); };
  a = await A.ayPaketiAciklama("2026-11", { veri: v, istemci: eksik as never, demoMode: false });
  assert.equal(a.kaynak, "SABLON_YEDEK"); assert.equal(cagri, 2);
  // API hatası => demo asla bozulmaz
  const hatali = async () => { throw new Error("Claude API hatası: 500"); };
  a = await A.ayPaketiAciklama("2026-11", { veri: v, istemci: hatali as never, demoMode: false });
  assert.equal(a.kaynak, "SABLON_YEDEK"); assert.ok(a.paragraflar.length >= 5);
  // düz metin cevap da kabul
  const duz = async () => cevap("Dönem özeti: gelir {{R4.toplamGelir}}, gider {{R4.toplamGider}}.\n\nBorç {{R9.toplamBorc}}.");
  a = await A.ayPaketiAciklama("2026-11", { veri: v, istemci: duz as never, demoMode: false });
  assert.equal(a.kaynak, "AI"); assert.equal(a.paragraflar.length, 2);
  // yönetici düzenlemesi: rakam yazarsa temizlenir, zorunlu eksikse hata
  a = await A.ayPaketiAciklama("2026-11", { veri: v, duzenlenmisSablon: ["Gelir {{R4.toplamGelir}} gider {{R4.toplamGider}}. Borç {{R9.toplamBorc}}. 99 TL fazladan."] });
  assert.ok(!a.paragraflar[0]!.metin.includes("99"));
  await assert.rejects(() => A.ayPaketiAciklama("2026-11", { veri: v, duzenlenmisSablon: ["Gelir {{R4.toplamGelir}}."] }), /eksik yer tutucu/);

  adim("ayPaketiBelge: onay şart, HTML içeriği, DenetimIzi");
  await assert.rejects(() => B.ayPaketiBelge("2026-11", { onay: false }), /Onay verilmeden/);
  const izOnce = await db.denetimIzi.count({ where: { siteId: site.id, tablo: "AySonuPaketi" } });
  assert.equal(izOnce, 0);
  const belge = await B.ayPaketiBelge("2026-11", { onay: true });
  assert.ok(belge.html.startsWith("<!doctype html>"));
  for (const parca of ["Ay Sonu Paketi: Kasım 2026", "1. Kapanış kontrol listesi", "2. Mizan", "3. Gelir-gider", "4. Borçlu listesi", "5. Yönetim kurulu açıklaması", "Σ Borç = Σ Alacak ✓", B.AI_NOTU, "TASLAK", "Hazır metin", "Eşleşmeyen banka hareketi", "B-7"]) assert.ok(belge.html.includes(parca), parca);
  assert.ok(!belge.html.includes("{{"));
  assert.equal(B.esc(`<script>"x"&'y'</script>`), "&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");
  assert.equal(belge.dosyaAdi, "kalevar-ay-sonu-paketi-2026-11.html");
  const iz = await db.denetimIzi.findMany({ where: { siteId: site.id, tablo: "AySonuPaketi" } });
  assert.equal(iz.length, 1); assert.equal(iz[0]!.kayitId, "2026-11"); assert.equal(JSON.parse(iz[0]!.sonraki!).demoModu, true);

  adim("Paket para kaydı oluşturmaz (öncesi/sonrası sayım eşit)");
  const sonra = await sayim();
  assert.deepEqual(sonra, once);
  const d2 = await daireleriGetir();
  assert.equal(d2.filter((d) => d.gecikmis).length, 16); assert.equal(d2.find((d) => d.id === "B-7")!.borcKurus, 458978);
  const kn = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: env as NodeJS.ProcessEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(kn.includes("KONTROL TAMAM") && kn.includes("120:500879,94/441182,91"), kn);
  console.log("   sayımlar eşit; 16 gecikmiş, B-7 458978, KONTROL TAMAM");
  console.log("\nF-3 DUMAN TAMAM");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { rmSync(gecici, { recursive: true, force: true }); process.exit(process.exitCode ?? 0); });
