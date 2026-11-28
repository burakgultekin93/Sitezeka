// V2-S1 duman testi: borçlandırma (önizle/uygula/geri al/plan/taslak) + cari ekstre + defter uzlaşması.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/v2s1-duman.ts
// Sonunda demo:sifirla eşdeğeri temizlik yapar (dev.db demo verisi yeniden yazılır).
import assert from "node:assert";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { db } from "../apps/web/src/lib/db";
import {
  borclandirmaGeriAl, borclandirmaOnizle, borclandirmaUygula, islemGecmisi, planCalistir, planKaydet, planlariListele, taslakOnayla,
} from "../apps/web/src/lib/veri/borclandirma-actions";
import { cariEkstre, cariListesi } from "../apps/web/src/lib/veri/cari-actions";

const KOK = resolve(__dirname, "..");
// Alt süreçler (kontrol.ts, demo:sifirla) tsx'in kendi ortam değişkenlerini devralmamalı.
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const tl = (k: number) => `${Math.trunc(k / 100)},${String(Math.abs(k % 100)).padStart(2, "0")}`;
function adim(s: string) { console.log(`\n== ${s}`); }
/** kontrol.ts çalıştırır. gecmisVade: geçmiş vadeli tahakkuk motorun mahsup atamasını değiştirir (DB Mahsup satırları ödeme anında yazıldığı için FARK/README/panel rakamı beklenen) ama K-C zorunlu OK. kfBeklenen: borçlandırma aktifken sabit demo rakamları (K-F B-3/B-7) doğal olarak değişir; yalnız o satır hata olabilir. */
function kontrol(etiket: string, kfBeklenen = false, gecmisVade = false) {
  let cikti = "";
  try {
    cikti = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    cikti = String((e as { stdout?: string }).stdout ?? "");
  }
  const satir = cikti.split("\n").filter((l) => /^(OK|HATA) +K-[ACE]|^(HATA|FARK)|KONTROL/.test(l));
  console.log(satir.map((l) => "   " + l).join("\n"));
  const hatalar = cikti.split("\n").filter((l) => /^(HATA|FARK)/.test(l) && !(kfBeklenen && l.includes("K-F B-3")) && !(gecmisVade && /K-F|FARK|README/.test(l)));
  assert.ok(cikti.includes("OK   K-C daire uzlaşma"), `kontrol (${etiket}): K-C uzlaşma OK değil`);
  assert.equal(hatalar.length, 0, `kontrol (${etiket}) hatalı: ${hatalar.join(" | ")}`);
  assert.ok(cikti.includes("KONTROL TAMAM") || kfBeklenen || gecmisVade, `kontrol (${etiket}) TAMAM değil`);
}
const ok = <T extends { ok: boolean }>(r: T, mesaj: string): Extract<T, { ok: true }> => {
  assert.equal(r.ok, true, `${mesaj}: ${(r as unknown as { hata?: string }).hata ?? ""}`);
  return r as Extract<T, { ok: true }>;
};
const hata = <T extends { ok: boolean }>(r: T, mesaj: string, parca: string) => {
  assert.equal(r.ok, false, `${mesaj}: hata bekleniyordu`);
  const h = (r as unknown as { hata: string }).hata;
  assert.ok(h.includes(parca), `${mesaj}: mesaj "${parca}" içermeli -> ${h}`);
  console.log(`   beklenen hata OK: ${h.slice(0, 140)}`);
};

async function main() {
  adim("Hazırlık: demo:sifirla (temiz başlangıç)");
  execSync("pnpm demo:sifirla", { cwd: KOK, env: temizEnv(), stdio: "ignore" });
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const b7cari = (await db.cariHesap.findFirstOrThrow({ where: { siteId, tur: "UYE_MALIK", ad: { startsWith: "B-7 " } } })).id;

  adim("0) Başlangıç: kontrol + B-7 ekstresi");
  kontrol("başlangıç");
  const e0 = ok(await cariEkstre(b7cari), "B-7 ekstre").ekstre;
  console.log(`   B-7 kapanış: ${tl(e0.kapanisBakiyeKurus)} TL, ${e0.satirlar.length} satır, açılış ${tl(e0.acilisBakiyeKurus)}, avans ${tl(e0.avansKurus)}`);
  assert.equal(e0.kapanisBakiyeKurus, 458978, "B-7 kapanış 4.589,78 olmalı");
  const liste = ok(await cariListesi({ tur: "MALIK" }), "cari listesi").cariler;
  assert.equal(liste.length, 48);
  for (const c of liste) assert.equal(c.bakiyeKurus, c.daireMotorBorcKurus, `${c.daireKod}: 120 bakiyesi motor borcuna eşit olmalı`);
  assert.ok(ok(await cariListesi({ sadeceBorclu: true, arama: "b-7" }), "arama").cariler.some((c) => c.cariId === b7cari));
  console.log(`   cariListesi: 48 malik carisinin 120 bakiyesi = motor borcBakiyesi`);

  adim("1) Aralık aidatı ARSA_PAYI: önizle -> uygula -> kontrol -> geri al -> kontrol");
  const TOPLAM = 4_812_345; // 48.123,45 TL: kuruş artığı olsun
  const girdi = { tur: "AIDAT", donem: "2026-12", vade: "2026-12-05", yontem: "ARSA_PAYI", tutarKurus: TOPLAM, hedef: "TUMU", aciklama: "Aralık 2026 aidatı (duman)", sorumlu: "MALIK", kararNo: "GK-2026/1" } as const;
  const onz = ok(await borclandirmaOnizle(girdi), "önizle").onizleme;
  console.log(`   önizleme: ${onz.daireSayisi} daire, toplam ${tl(onz.toplamKurus)} TL, uyarı ${onz.uyarilar.length}, engel ${onz.engeller.length}`);
  assert.equal(onz.toplamKurus, TOPLAM, "Σ pay = toplam (birebir)");
  assert.equal(onz.daireSayisi, 48);
  assert.equal(onz.satirlar.reduce((s, x) => s + x.tutarKurus, 0), TOPLAM);
  assert.ok(onz.uygulanabilir && onz.mukerrerDaireler.length === 0);
  const tahOnce = await db.tahakkuk.count({ where: { siteId } });
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
  const uy = ok(await borclandirmaUygula(onz), "uygula").sonuc;
  console.log(`   uygulandı: işlem ${uy.islemId.slice(0, 8)}, fiş #${uy.fisNo}, ${uy.tahakkukSayisi} tahakkuk, ek fiş ${uy.ekFisSayisi}`);
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahOnce + 48);
  const fis = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: uy.fisId! }, include: { satirlar: true } });
  assert.equal(fis.satirlar.filter((s) => s.hesapKod === "120").reduce((s, x) => s + x.borcKurus, 0), TOPLAM);
  assert.equal(fis.satirlar.find((s) => s.hesapKod === "600")?.alacakKurus, TOPLAM);
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "Tahakkuk", islem: "OLUSTUR", sonraki: { contains: uy.islemId } } }), 48);
  kontrol("uygula sonrası", true);
  const e1 = ok(await cariEkstre(b7cari), "B-7 ekstre 2").ekstre;
  const b7pay = onz.satirlar.find((s) => s.daireKod === "B-7")!.tutarKurus;
  console.log(`   B-7: pay ${tl(b7pay)} -> kapanış ${tl(e1.kapanisBakiyeKurus)} (beklenen ${tl(458978 + b7pay)})`);
  assert.equal(e1.kapanisBakiyeKurus, 458978 + b7pay);
  // mükerrer engeli
  const tekrar = ok(await borclandirmaOnizle(girdi), "önizle 2").onizleme;
  assert.equal(tekrar.uygulanabilir, false);
  assert.equal(tekrar.mukerrerDaireler.length, 48);
  hata(await borclandirmaUygula(tekrar), "mükerrer uygula", "Çift borçlandırma");
  // geri al
  hata(await borclandirmaGeriAl(uy.islemId, " "), "gerekçesiz geri al", "gerekçe");
  const ga = ok(await borclandirmaGeriAl(uy.islemId, "Duman testi: yanlış tutar"), "geri al").sonuc;
  console.log(`   geri alındı: ters fiş #${ga.tersFisNo}, ${ga.iptalTahakkukSayisi} tahakkuk İPTAL, ek fiş ${ga.ekFisSayisi}`);
  assert.equal(await db.tahakkuk.count({ where: { siteId, islemId: uy.islemId, durum: "IPTAL" } }), 48);
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahOnce + 48, "tahakkuk silinmez");
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: uy.fisId! } })).durum, "TERS_EDILDI");
  assert.equal((await db.borclandirmaIslem.findUniqueOrThrow({ where: { id: uy.islemId } })).durum, "GERI_ALINDI");
  hata(await borclandirmaGeriAl(uy.islemId, "ikinci kez"), "çift geri al", "zaten geri alınmış");
  kontrol("geri al sonrası");
  const e2 = ok(await cariEkstre(b7cari), "B-7 ekstre 3").ekstre;
  assert.equal(e2.kapanisBakiyeKurus, 458978, "geri al sonrası B-7 yine 4.589,78");
  console.log(`   B-7 kapanış geri al sonrası: ${tl(e2.kapanisBakiyeKurus)} TL (ekstre ${e2.satirlar.length} satır; fiş+ters görünür)`);
  assert.equal(fisOnce + 2 + uy.ekFisSayisi + ga.ekFisSayisi, await db.yevmiyeFis.count({ where: { siteId } }));

  adim("2) Geçmiş vadeli SABIT borçlandırma (tazminat uzlaşması) + kiracı sorumlu");
  const kiracili = await db.cariHesap.findFirstOrThrow({ where: { siteId, tur: "UYE_KIRACI" } });
  const kd = await db.daire.findUniqueOrThrow({ where: { id: kiracili.daireId! }, include: { blok: true } });
  const kod = `${kd.blok.ad.replace(" Blok", "")}-${kd.no}`;
  const kiraciGirdi = { tur: "DEMIRBAS", donem: "2026-10", vade: "2026-10-15", yontem: "SABIT", tutarKurus: 123_457, hedef: "DAIRELER", dairelerIds: [kod], aciklama: "Duman demirbaş (geçmiş vade)", sorumlu: "KIRACI" } as const;
  const ko = ok(await borclandirmaOnizle(kiraciGirdi), "kiracı önizle").onizleme;
  assert.equal(ko.satirlar[0]!.cariId, kiracili.id);
  const ku = ok(await borclandirmaUygula(ko), "kiracı uygula").sonuc;
  const th = await db.tahakkuk.findFirstOrThrow({ where: { siteId, islemId: ku.islemId } });
  assert.equal(th.cariId, kiracili.id, "tahakkuk kiracı carisine");
  console.log(`   ${kod} kiracı carisine ${tl(123_457)} TL; ek fiş (tazminat/avans) ${ku.ekFisSayisi}`);
  assert.ok(ku.ekFisSayisi >= 1, "geçmiş vadede tazminat farkı fişi beklenir");
  kontrol("kiracı borçlandırma sonrası (daire = malik + kiracı)", false, true);
  ok(await borclandirmaGeriAl(ku.islemId, "Duman testi geri al"), "kiracı geri al");
  kontrol("kiracı geri al sonrası");
  // kiracısız daire: KIRACI engel, KIRACI_YOKSA_MALIK serbest
  const kiracisiz = (await cariListesi({ tur: "MALIK" }) as { ok: true; cariler: { daireKod?: string }[] }).cariler.map((c) => c.daireKod!)
    .find((k) => k !== kod && !false);
  const kiracilar = new Set((await db.cariHesap.findMany({ where: { siteId, tur: "UYE_KIRACI" } })).map((c) => c.daireId));
  const dairelerDb = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
  const yok = dairelerDb.find((d) => !kiracilar.has(d.id))!;
  const yokKod = `${yok.blok.ad.replace(" Blok", "")}-${yok.no}`;
  void kiracisiz;
  const k2 = ok(await borclandirmaOnizle({ ...kiraciGirdi, dairelerIds: [yokKod] }), "kiracısız önizle").onizleme;
  assert.equal(k2.uygulanabilir, false);
  console.log(`   ${yokKod} (kiracısız) sorumlu=KIRACI -> engel: ${k2.engeller[0]!.slice(0, 80)}`);
  assert.equal(ok(await borclandirmaOnizle({ ...kiraciGirdi, dairelerIds: [yokKod], sorumlu: "KIRACI_YOKSA_MALIK" }), "yoksa-malik").onizleme.uygulanabilir, true);

  adim("3) Plan: taslak üretir, uygulamaz; taslakOnayla uygular");
  const plan = ok(await planKaydet({ ad: "Yakıt aylık (duman)", tur: "YAKIT", yontem: "ESIT", tutarKurus: 960_000, gun: 1, vadeGunu: 10, hedef: "TUMU", sorumlu: "MALIK", aciklama: "Aralık 2026 yakıt (duman)" }), "plan kaydet").plan;
  assert.ok(ok(await planlariListele(), "planlar").planlar.some((p) => p.id === plan.id));
  const tahPlanOnce = await db.tahakkuk.count({ where: { siteId } });
  const pc = ok(await planCalistir("2026-12-01"), "plan çalıştır").sonuclar.find((s) => s.planId === plan.id)!;
  assert.equal(pc.sonuc, "TASLAK_URETILDI", JSON.stringify(pc));
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahPlanOnce, "taslak tahakkuk üretmez");
  assert.equal((await db.borclandirmaIslem.findUniqueOrThrow({ where: { id: pc.islemId! } })).durum, "TASLAK");
  const pc2 = ok(await planCalistir("2026-12-01"), "plan 2. çalıştır").sonuclar.find((s) => s.planId === plan.id)!;
  assert.equal(pc2.sonuc, "ATLANDI");
  console.log(`   plan taslağı: ${pc.islemId!.slice(0, 8)} TASLAK, tahakkuk yok; ikinci çalıştırma atlandı (${pc2.neden})`);
  const to = ok(await taslakOnayla(pc.islemId!), "taslak onayla").sonuc;
  assert.equal(to.tahakkukSayisi, 48);
  assert.equal(to.toplamKurus, 960_000);
  // seed taslağı (Aralık aidatı, aidat grubu) da onaylanabilir
  const seedTaslak = (ok(await islemGecmisi(), "geçmiş").islemler).find((i) => i.durum === "TASLAK" && i.yontem === "AIDAT_GRUBU");
  assert.ok(seedTaslak, "seed taslağı görünmeli");
  const st = ok(await taslakOnayla(seedTaslak!.id), "seed taslak onayla").sonuc;
  console.log(`   seed Aralık aidat taslağı onaylandı: toplam ${tl(st.toplamKurus)} TL, ${st.tahakkukSayisi} daire`);
  kontrol("taslak onayları sonrası", true, true);
  ok(await borclandirmaGeriAl(st.islemId, "Duman testi"), "seed taslak geri al");
  ok(await borclandirmaGeriAl(to.islemId, "Duman testi"), "plan işlemi geri al");
  kontrol("taslak geri alımları sonrası");
  const gecmis = ok(await islemGecmisi(), "geçmiş").islemler;
  console.log(`   işlem geçmişi: ${gecmis.length} kayıt (${gecmis.map((g) => g.durum).join(",")})`);

  adim("4) Ödemeye mahsup edilmiş tahakkuk geri alınamaz");
  const dg = { tur: "DIGER", donem: "2026-11", vade: "2026-12-20", yontem: "ESIT", tutarKurus: 480_000, hedef: "DAIRELER", dairelerIds: ["B-7"], aciklama: "Duman diğer", sorumlu: "MALIK" } as const;
  const du = ok(await borclandirmaUygula(ok(await borclandirmaOnizle(dg), "dg önizle").onizleme), "dg uygula").sonuc;
  const th2 = await db.tahakkuk.findFirstOrThrow({ where: { siteId, islemId: du.islemId } });
  const odeme = await db.odeme.findFirstOrThrow({ where: { siteId, durum: "AKTIF" } });
  await db.mahsup.create({ data: { siteId, odemeId: odeme.id, tahakkukId: th2.id, tur: "ANAPARA", tutarKurus: 100, sira: 1 } });
  hata(await borclandirmaGeriAl(du.islemId, "Duman: reddedilmeli"), "mahsuplu geri al", "ödeme mahsup edilmiş");
  assert.equal((await db.borclandirmaIslem.findUniqueOrThrow({ where: { id: du.islemId } })).durum, "UYGULANDI", "red sonrası durum değişmez");

  await db.$disconnect();
  adim("5) Temizlik: demo:sifirla");
  execSync("pnpm demo:sifirla", { cwd: KOK, env: temizEnv(), stdio: "inherit" });
  console.log("\nv2s1-duman: TAMAM");
}
main().catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
