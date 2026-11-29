// V2-07 duman testi: iletişim merkezi (SİMÜLASYON). Borçlulara bildirim → kredi düşer → giden kutusu → kiracı borcu yalnız malike.
// ÖNEMLİ: dev.db'ye dokunmaz. Ayrı DB ile çalıştırın (apps/web/src/lib/db.ts <cwd>/../../prisma/dev.db okur):
//   SCR=<geçici klasör>; mkdir -p $SCR/prisma $SCR/a/b
//   DATABASE_URL=file:$SCR/prisma/dev.db pnpm exec tsx scripts/test-db.ts $SCR/prisma/dev.db
//   cd $SCR/a/b && DATABASE_URL=file:$SCR/prisma/dev.db <kök>/node_modules/.bin/tsx --tsconfig <kök>/apps/web/tsconfig.json <kök>/scripts/v207-duman.ts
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
const OZET = resolve(KOK, "demo-dosyalar/demo-veri/borc-ozeti.md"); // kontrol.ts bunu yeniden yazar; sonda eski haline getirilir
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const kontrol = (etiket: string) => {
  const c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil:\n${c.slice(-600)}`);
  console.log(`   KONTROL TAMAM (${etiket})`);
  return c;
};

async function main() {
  assert.ok(process.env.DATABASE_URL?.startsWith("file:"), "DATABASE_URL ayrı bir test DB'sine işaret etmeli");
  assert.ok(!/prisma\/dev\.db$/.test(process.env.DATABASE_URL!.replace("file:", "")) || process.env.DATABASE_URL!.includes("scratchpad") || process.env.IZINLI_DEV === "1", "dev.db üzerinde çalışmaz");
  const oncekiOzet = readFileSync(OZET, "utf8");
  // Ağ çağrısı yok: fetch çağrılırsa test düşer.
  let ag = 0;
  (globalThis as { fetch: unknown }).fetch = () => { ag++; throw new Error("AĞ ÇAĞRISI YASAK (simülasyon)"); };

  const { db } = await import("../apps/web/src/lib/db");
  const I = await import("../apps/web/src/lib/veri/iletisim");
  const A = await import("../apps/web/src/lib/veri/iletisim-actions");
  const B = await import("../apps/web/src/lib/veri/borclandirma");
  const { daireleriGetir, siteGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");

  try {
    adim("kontrol.ts (başlangıç)");
    const c0 = kontrol("başlangıç");
    assert.ok(c0.includes("18241,33") && c0.includes("4589,78"), "B-3 / B-7 kilit rakamları");
    const site = await siteGetir();
    const siteId = site.id;
    const krediBas = (await I.krediGetir());
    assert.equal(krediBas, 500, "demo SMS kredisi 500");

    adim("Şablonlar + seed giden kutusu");
    const sablonlar = await I.sablonlariGetir();
    assert.ok(sablonlar.length >= 6 && sablonlar.some((s) => s.kod === "BORC_NAZIK"));
    const kutu0 = await I.gidenKutusu();
    assert.equal(kutu0.gonderimler.length, 1);
    assert.equal(kutu0.gonderimler[0]!.durum, "SIMULE_EDILDI");
    assert.equal(kutu0.krediKalan, 500);

    adim("Önizleme: borçlular, SMS, birleştir (DB'ye yazmaz)");
    const aliciOnce = await db.iletisimAlici.count({ where: { siteId } });
    const kitle = { kitle: { tur: "BORCLULAR" as const }, birlestir: true };
    const on = await I.onizle(kitle, { kod: "BORC_NAZIK" }, "SMS");
    assert.ok(on.toplamAlici > 0, "borçlu alıcı var");
    assert.ok(on.ornekler.length > 0 && on.ornekler.length <= 3);
    assert.equal(await db.iletisimAlici.count({ where: { siteId } }), aliciOnce, "önizleme DB'ye yazmaz");
    const daireler = await daireleriGetir();
    const tlMetin = (k: number) => `${Math.trunc(k / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(k % 100).padStart(2, "0")} TL`;
    for (const o of on.ornekler) {
      const d = daireler.find((x) => x.id === o.daire);
      if (d) assert.ok(o.metin.includes(tlMetin(d.borcKurus)), `${o.daire} metni kendi borcunu içermeli`);
      for (const b of daireler.filter((x) => x.id !== o.daire && !o.daire.includes(x.id))) assert.ok(!o.metin.includes(`${b.id} `) || o.daire.includes(b.id), "başka daire kodu metinde yok");
      assert.ok(/^05xx xxx \d\d \d\d$/.test(o.hedef), `hedef maskeli: ${o.hedef}`);
      assert.ok(!/gönderildi|iletildi/i.test(o.metin));
    }
    assert.equal(on.krediMevcut, 500);
    assert.equal(on.krediSonra, 500 - on.smsAdedi);
    assert.ok(on.neden.includes("Borçlu"));
    console.log(`   ${on.toplamAlici} alıcı, ${on.smsAdedi} SMS, örnek: "${on.ornekler[0]!.metin.slice(0, 70)}…"`);

    adim("Gönder (simülasyon): kredi düşer, giden kutusu, denetim izi");
    const g = await I.gonderSimule(kitle, { kod: "BORC_NAZIK" }, "SMS", { ad: "Duman: borç hatırlatma" });
    assert.equal(g.durum, "SIMULE_EDILDI");
    assert.equal(g.krediKalan, 500 - g.krediDusen);
    assert.equal(g.krediDusen, on.smsAdedi - 0, "başarısız (mobil olmayan) yoksa tam düşüm");
    assert.equal(await I.krediGetir(), g.krediKalan);
    const kutu = await I.gidenKutusu();
    const kayit = kutu.gonderimler.find((x) => x.id === g.gonderimId)!;
    assert.equal(kayit.alicilar.length, on.toplamAlici);
    for (const a of kayit.alicilar) {
      assert.ok(["SIMULE_EDILDI", "BASARISIZ_SIM"].includes(a.durum), `durum ${a.durum}`);
      assert.ok(/^05xx xxx \d\d \d\d$/.test(a.hedef));
    }
    assert.ok(!JSON.stringify(kutu).match(/GONDERILDI|"gönderildi"|iletildi/i), "'gönderildi' yazılmaz");
    assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "IletisimGonderim", kayitId: g.gonderimId } })) >= 1, "denetim izi");
    const kre = kayit.alicilar.reduce((t, a) => t + a.kredi, 0);
    assert.equal(kre, g.krediDusen, "satır kredileri toplamı = düşen kredi");
    console.log(`   kredi 500 → ${g.krediKalan} (${g.krediDusen} SMS), ${g.basarisizSayisi} başarısız_sim`);

    adim("E-posta: kredi harcamaz");
    const ep = await I.gonderSimule({ kitle: { tur: "BORCLULAR" } }, { kod: "BORC_RESMI" }, "EPOSTA");
    assert.equal(ep.krediDusen, 0);
    assert.equal(await I.krediGetir(), g.krediKalan);

    adim("Kiracı borcu yalnız malike (T2)");
    const vd = await I.kitleVerisiGetir();
    const kiracili = vd.find((d) => d.kiraci && d.malik && d.kiraci.kisiId !== d.malik.kisiId)!;
    assert.ok(kiracili, "kiracılı daire var");
    const bos = await I.onizle({ kitle: { tur: "KIRACI_BORCLU_MALIKLER" } }, { kod: "KIRACI_BORCU_MALIKE" }, "SMS");
    assert.equal(bos.toplamAlici, 0, "kiracı borcu yokken T2 alıcısı yok");
    // Kiracıya 500,00 TL doğrudan borç (sorumlu KIRACI)
    const bo = await B.borclandirmaOnizle({ tur: "DIGER", donem: "2026-11", vade: "2026-12-10", yontem: "SABIT", tutarKurus: 50_000, hedef: "DAIRELER", dairelerIds: [kiracili.daireKod], aciklama: "Duman kiracı borcu", sorumlu: "KIRACI" });
    assert.ok(bo.uygulanabilir, bo.engeller.join(" "));
    const bu = await B.borclandirmaUygula(bo);
    const t2 = await I.onizle({ kitle: { tur: "KIRACI_BORCLU_MALIKLER" } }, { kod: "KIRACI_BORCU_MALIKE" }, "SMS");
    assert.equal(t2.toplamAlici, 1);
    assert.equal(t2.ornekler[0]!.rol, "MALIK");
    assert.equal(t2.ornekler[0]!.ad, kiracili.malik!.ad, "alıcı malik");
    assert.ok(t2.ornekler[0]!.metin.includes(kiracili.kiraci!.ad), "kiracı adı malike bildirilir");
    assert.ok(t2.ornekler[0]!.metin.includes("500,00 TL"));
    const t2g = await I.gonderSimule({ kitle: { tur: "KIRACI_BORCLU_MALIKLER" } }, { kod: "KIRACI_BORCU_MALIKE" }, "SMS");
    const satirT2 = (await db.iletisimAlici.findMany({ where: { gonderimId: t2g.gonderimId } }));
    assert.deepEqual(satirT2.map((s) => s.rol), ["MALIK"]);
    // Borçlular kitlesine kiracı girmez; kiracı kendi borcunu KIRACILAR kitlesinde görür
    const bkit = await I.onizle({ kitle: { tur: "BORCLULAR" } }, { kod: "BORC_NAZIK" }, "SMS");
    assert.ok(bkit.ornekler.every((o) => o.rol === "MALIK"));
    const kk = await I.onizle({ kitle: { tur: "KIRACILAR" } }, { govde: "Sn. {ad}, {daire} için {borc} bakiye görünmektedir." }, "SMS");
    assert.equal(kk.toplamAlici, 1, "yalnız borcu olan kiracı (diğerleri borç yok → atlandı)");
    assert.ok(kk.atlananlar.some((a) => a.neden === "borç yok"));
    await B.borclandirmaGeriAl(bu.islemId, "duman temizlik");

    adim("Kredi yetersiz → engellenir, bakiye değişmez");
    const kBefore = await I.krediGetir();
    await db.siteAyar.update({ where: { siteId }, data: { smsKredi: 1 } });
    const hata = await A.iletisimGonderSimule(kitle, { kod: "BORC_NAZIK" }, "SMS");
    assert.equal(hata.ok, false);
    assert.equal(await I.krediGetir(), 1);
    const onE = await I.onizle(kitle, { kod: "BORC_NAZIK" }, "SMS");
    assert.equal(onE.krediYeterli, false);
    assert.ok(onE.eksikKredi > 0);
    await db.siteAyar.update({ where: { siteId }, data: { smsKredi: kBefore } });

    adim("Zamanla / iptal (iade) / zamanlanmış çalıştır");
    const k1 = await I.krediGetir();
    const z = await I.zamanla({ kitle: { tur: "BLOK", bloklar: ["B"] } }, { govde: "Sn. {ad}, {site} bilgilendirmesi." }, "SMS", "2026-12-20");
    assert.equal(z.durum, "ZAMANLANDI");
    assert.equal(await I.krediGetir(), k1 - z.krediDusen);
    const ip = await I.iptal(z.gonderimId);
    assert.equal(ip.iadeKredi, z.krediDusen);
    assert.equal(await I.krediGetir(), k1, "iptal krediyi iade eder");
    assert.equal((await db.iletisimGonderim.findUniqueOrThrow({ where: { id: z.gonderimId } })).durum, "IPTAL");
    await assert.rejects(() => I.iptal(g.gonderimId), /zamanlanmış/);
    const z2 = await I.zamanla({ kitle: { tur: "BLOK", bloklar: ["B"] } }, { govde: "Sn. {ad}, {site} bilgilendirmesi." }, "SMS", "2026-12-20");
    assert.equal((await I.zamanlanmisCalistir("2026-12-19")).length, 0);
    assert.equal((await I.zamanlanmisCalistir("2026-12-20")).length, 1);
    assert.equal((await db.iletisimGonderim.findUniqueOrThrow({ where: { id: z2.gonderimId } })).durum, "SIMULE_EDILDI");
    assert.equal(await I.krediGetir(), k1 - z2.krediDusen);

    adim("Yasaklı ifade: gerekçesiz engel, gerekçeyle kayıt");
    const yk = await A.iletisimGonderSimule({ kitle: { tur: "MALIKLER" } }, { govde: "Sn. {ad}, ödemezseniz icra takibi başlatılacaktır.", konu: "Uyarı" }, "EPOSTA");
    assert.equal(yk.ok, false);
    const yo = await I.onizle({ kitle: { tur: "MALIKLER" } }, { govde: "Sn. {ad}, icra", konu: "x" }, "EPOSTA");
    assert.ok(yo.yasakliIfadeler.length > 0);
    const ykOk = await I.gonderSimule({ kitle: { tur: "BLOK", bloklar: ["A"] } }, { govde: "Sn. {ad}, icra konusu toplantıda görüşülecektir.", konu: "Gündem" }, "EPOSTA", { yasakliOverrideGerekce: "Toplantı gündemi bilgisi (duman testi)" });
    assert.equal(ykOk.durum, "SIMULE_EDILDI");
    const di = await db.denetimIzi.findFirst({ where: { siteId, kayitId: ykOk.gonderimId } });
    assert.ok(di?.neden?.includes("override"));

    adim("Asistan taslakları → TASLAK kuyruk → onay");
    const t = await db.taslakMesaj.createMany({ data: [
      { siteId, daire: "B-3", tur: "HATIRLATMA", ton: "NAZIK", metin: "Sayın B-3 maliki, kayıtlarımıza göre ödenmemiş bakiye görünmektedir. Bilgilendirme amaçlıdır.", kaynak: "ASISTAN" },
      { siteId, daire: "B-7", tur: "HATIRLATMA", ton: "RESMI", metin: "Sayın B-7 maliki, kayıtlarımıza göre ödenmemiş bakiye görünmektedir.", kaynak: "ASISTAN" },
    ] });
    assert.equal(t.count, 2);
    const ids = (await db.taslakMesaj.findMany({ where: { siteId, daire: { in: ["B-3", "B-7"] }, durum: "TASLAK" }, select: { id: true } })).map((x) => x.id);
    const kBe = await I.krediGetir();
    const q = await I.asistanTaslaklariniKuyruga(ids, "SMS");
    assert.equal(q.durum, "TASLAK");
    assert.equal(await I.krediGetir(), kBe, "kuyruğa almak kredi düşürmez (onaysız gönderilmez)");
    assert.ok(q.neden.includes("Onaylanana kadar"));
    await assert.rejects(() => I.asistanTaslaklariniKuyruga(ids, "SMS"), /Kuyruğa alınabilecek taslak yok/);
    const qo = await I.kuyrukOnayla(q.gonderimId);
    assert.equal(qo.durum, "SIMULE_EDILDI");
    assert.ok(qo.krediDusen >= 2);
    assert.equal(await I.krediGetir(), kBe - qo.krediDusen);
    await assert.rejects(() => I.kuyrukOnayla(q.gonderimId), /TASLAK/);

    assert.equal(ag, 0, "ağ çağrısı yapılmadı");
    adim("kontrol.ts (son) + kilit rakamlar");
    const cs = kontrol("son");
    assert.ok(cs.includes("18241,33") && cs.includes("4589,78"), "kilit rakamlar değişmedi");
    console.log("\nV2-07 DUMAN TAMAM");
  } finally {
    writeFileSync(OZET, oncekiOzet);
    await db.$disconnect();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
