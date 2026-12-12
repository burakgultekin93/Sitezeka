// P0-5 + V3-D2 duman testi: ödeme bildirimi kuyruğu/eşleşme/onay/red + seed makbuzları.
// Kendi geçici veritabanını kurar (os.tmpdir; dev.db'ye DOKUNMAZ) ve bitişte siler.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/p05-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-p05-"));
const dbDosya = join(gecici, "p05.db");
const temizEnv = () => { const e = { ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const tl = (k: number) => `${k < 0 ? "-" : ""}${Math.trunc(Math.abs(k) / 100)},${String(Math.abs(k) % 100).padStart(2, "0")}`;

function kontrol(etiket: string, beklenen: boolean) {
  let cikti = "";
  try { cikti = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { cikti = String((e as { stdout?: string }).stdout ?? ""); }
  assert.ok(cikti.includes("OK   K-C daire uzlaşma"), `kontrol (${etiket}): K-C uzlaşma OK değil`);
  assert.ok(cikti.includes("OK   K-G makbuz"), `kontrol (${etiket}): K-G makbuz tutarlılığı OK değil`);
  const hatalar = cikti.split("\n").filter((l) => /^(HATA|FARK)/.test(l) && !(beklenen && /K-F|FARK|README/.test(l)));
  assert.equal(hatalar.length, 0, `kontrol (${etiket}) hatalı: ${hatalar.join(" | ")}`);
  if (!beklenen) assert.ok(cikti.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil`);
  console.log(`   kontrol (${etiket}): ${beklenen ? "uzlaşma/makbuz OK (kilit rakamlar değişmiş olabilir)" : "TAMAM"}`);
}

async function main() {
  adim("Hazırlık: geçici DB (migrate deploy + seed)");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv(), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  const { db } = await import("../apps/web/src/lib/db");
  const A = await import("../apps/web/src/lib/veri/bildirim-actions");
  const SA = await import("../apps/web/src/lib/veri/sakin-actions");
  const TA = await import("../apps/web/src/lib/veri/tahsilat-actions");
  const CA = await import("../apps/web/src/lib/veri/cari-actions");
  const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
  const { menuRozetleri } = await import("../apps/web/src/lib/veri/menu-rozet");

  const ok = <T extends { ok: boolean }>(r: T, m: string): Extract<T, { ok: true }> => { assert.equal(r.ok, true, `${m}: ${(r as unknown as { hata?: string }).hata ?? ""}`); return r as Extract<T, { ok: true }>; };
  const hata = <T extends { ok: boolean }>(r: T, m: string, parca: string) => {
    assert.equal(r.ok, false, `${m}: hata bekleniyordu`);
    const h = (r as unknown as { hata: string }).hata;
    assert.ok(h.includes(parca), `${m}: mesaj "${parca}" içermeli -> ${h}`);
    console.log(`   beklenen hata OK: ${h.slice(0, 100)}`);
  };

  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const daireler = async () => ok(await CA.cariListesi({ tur: "MALIK" }), "cari").cariler;
  const daire = async (kod: string) => (await daireler()).find((c) => c.daireKod === kod)!;
  const bak = async () => {
    const hepsi = await daireler();
    return { borc: hepsi.reduce((s, c) => s + c.bakiyeKurus, 0), gecikmis: hepsi.filter((c) => c.daireMotorBorcKurus > 0).length };
  };
  const dengeli = async () => {
    const g = await db.yevmiyeSatir.groupBy({ by: ["fisId"], where: { siteId }, _sum: { borcKurus: true, alacakKurus: true } });
    return g.every((x) => x._sum.borcKurus === x._sum.alacakKurus);
  };

  adim("V3-D2: seed makbuzları");
  const mk = ok(await TA.makbuzListesi(5), "makbuz listesi").makbuzlar;
  assert.equal(mk.length, 5);
  assert.equal(await db.makbuz.count({ where: { siteId } }), 259);
  assert.equal(mk[0]!.makbuzNo, "2026-000259", "son makbuz en yüksek no");
  kontrol("seed", false);

  adim("P0-5: kuyruk + rozet + panel (3 bekleyen)");
  const kuyruk = ok(await A.bildirimKuyrugu(), "kuyruk").bildirimler;
  assert.deepEqual(kuyruk.map((b) => b.daireKod).sort(), ["A-2", "B-11", "B-15"]);
  assert.equal((await panelVeri()).bekleyenOdemeBildirimi, 3);
  assert.equal((await menuRozetleri()).bildirimBekleyen, 3);
  assert.equal(ok(await A.bekleyenBildirimSayisi(), "sayı").sayi, 3);
  const bnet = kuyruk.find((b) => b.daireKod === "A-2")!;
  const b11 = kuyruk.find((b) => b.daireKod === "B-11")!;
  const b15 = kuyruk.find((b) => b.daireKod === "B-15")!;
  assert.equal(bnet.tutarKurus, 243902);

  adim("Eşleşme önerisi (tutar + ±3 gün + açıklamada daire kodu)");
  const onet = ok(await A.eslesmeOnerisi(bnet.id), "öneri A-2").oneri;
  assert.ok(onet.net, "A-2 net eşleşmeli");
  assert.equal(onet.net!.aciklama, "ODMEE A-2");
  assert.equal(onet.net!.puan, 90);
  const o11 = ok(await A.eslesmeOnerisi(b11.id), "öneri B-11").oneri;
  assert.equal(o11.adaylar.length, 0);
  const o15 = ok(await A.eslesmeOnerisi(b15.id), "öneri B-15").oneri;
  assert.equal(o15.adaylar.length, 1);
  assert.equal(o15.net, null, "daire kodu yoksa net değil");
  assert.equal(o15.adaylar[0]!.puan, 60);
  console.log(`   A-2 net (${onet.net!.puan}), B-11 aday yok, B-15 aday ${o15.adaylar[0]!.puan} (net değil)`);

  adim("Bildirim bakiyeyi değiştirmez; onay öncesi hiç tahsilat yok");
  const odemeOnce = await db.odeme.count({ where: { siteId } });
  const makbuzOnce = await db.makbuz.count({ where: { siteId } });
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
  const bakOnce = await bak();
  const dnet = await daire("A-2");
  const yeniBild = ok(await SA.odemeBildir("B-3", "123,45", "2026-11-20", "duman"), "sakin bildirimi");
  assert.ok(yeniBild.bildirimId);
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce, "bildirim ödeme yazmaz");
  assert.deepEqual(await bak(), bakOnce, "bildirim bakiyeyi değiştirmez");
  assert.equal((await A.bildirimKuyrugu() as { bildirimler: unknown[] }).bildirimler.length, 4);

  adim("Onay (banka hareketiyle): bakiye düşer, makbuz, yevmiye dengeli, hareket eşleşir");
  const bankaOnce = await db.kasaHesap.findFirstOrThrow({ where: { siteId, ad: "Banka-1 (aidat)" } });
  const s = ok(await A.bildirimOnayla(bnet.id, { bankaHareketId: onet.net!.bankaHareketId }), "onay").sonuc;
  console.log(`   makbuz ${s.makbuzNo}, fiş #${s.fisNo}, kalan ${tl(s.kalanBorcKurus)}, avans ${tl(s.avansKurus)}`);
  assert.equal(s.makbuzNo, "2026-000260");
  assert.equal(s.mahsupToplamKurus + s.avansKurus, 243902, "tutar = mahsup + avans");
  // YK-B (ONAY-24/25): ödeme tarihinde vadesi gelmemiş borca mahsup edilmez; fazlası avans olarak durur, borcun vade günü mahsup edilir
  // (kalan borç hesap tarihine göredir). Avans ödeme tutarını aşamaz.
  assert.ok(s.avansKurus >= 0 && s.avansKurus <= 243902, "avans 0..tutar");
  const sonra = await daire("A-2");
  assert.equal(sonra.bakiyeKurus, s.kalanBorcKurus, "defter bakiyesi = tahsilat sonucu kalan borç");
  assert.equal(sonra.daireMotorBorcKurus, sonra.bakiyeKurus, "motor = defter");
  assert.ok(sonra.bakiyeKurus <= dnet.bakiyeKurus - 243902, "A-2 borcu en az tutar kadar düştü (erken ödeme tazminatı da azalır)");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce + 1);
  assert.equal(await db.makbuz.count({ where: { siteId } }), makbuzOnce + 1);
  const mkb = await db.makbuz.findFirstOrThrow({ where: { siteId, odemeId: s.odemeId } });
  assert.equal(mkb.tutarKurus, 243902);
  assert.equal(await db.yevmiyeFis.count({ where: { siteId } }) >= fisOnce + 1, true);
  assert.ok(await dengeli(), "her fiş dengeli");
  const od = await db.odeme.findUniqueOrThrow({ where: { id: s.odemeId } });
  assert.equal(od.bankaHareketId, onet.net!.bankaHareketId);
  assert.equal(od.kaynak, "BANKA");
  assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: od.bankaHareketId! } })).durum, "ONAYLI");
  assert.equal((await db.odemeBildirimi.findUniqueOrThrow({ where: { id: bnet.id } })).durum, "ONAYLANDI");
  assert.equal(await db.mahsup.count({ where: { siteId, odemeId: s.odemeId, durum: "AKTIF" } }) > 0 || s.avansKurus > 0, true);
  void bankaOnce;
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "OdemeBildirimi", kayitId: bnet.id, islem: "DUZELT" } }) >= 1, "onay denetim izi");
  assert.equal((await panelVeri()).bekleyenOdemeBildirimi, 3, "kuyruk: 4 - 1 = 3 (B-3 duman bildirimi dahil)");
  assert.equal((await menuRozetleri()).bildirimBekleyen, 3);

  adim("İkinci onay reddedilir; aynı banka hareketi iki kez tahsilat olmaz");
  hata(await A.bildirimOnayla(bnet.id, { bankaHareketId: onet.net!.bankaHareketId }), "ikinci onay", "zaten işlenmiş");
  hata(await A.bildirimOnayla(bnet.id), "hareketsiz ikinci onay", "zaten işlenmiş");
  hata(await A.bildirimReddet(bnet.id, "geç kaldı"), "onaylanmışı reddet", "zaten işlenmiş");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce + 1, "ikinci onay ödeme yazmadı");
  const ikinci = await db.odemeBildirimi.create({ data: { siteId, daireId: (await db.daire.findFirstOrThrow({ where: { siteId, no: "2", blok: { ad: "A Blok" } } })).id, tutarKurus: 243902, tarih: new Date("2026-11-09T00:00:00Z"), bildiren: "sakin:A-2" } });
  hata(await A.bildirimOnayla(ikinci.id, { bankaHareketId: onet.net!.bankaHareketId }), "aynı hareket", "zaten bir tahsilata bağlı");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce + 1);
  assert.equal((await db.odemeBildirimi.findUniqueOrThrow({ where: { id: ikinci.id } })).durum, "BEKLIYOR", "hata -> bildirim açık kalır (transaction geri alındı)");
  const baskaHareket = await db.bankaHareket.findFirstOrThrow({ where: { siteId, durum: "YENI", tutarKurus: { gt: 0, not: 111159 } } });
  hata(await A.bildirimOnayla(b15.id, { bankaHareketId: baskaHareket.id }), "farklı tutar", "tutarı bildirimle aynı değil");
  assert.equal((await db.odemeBildirimi.findUniqueOrThrow({ where: { id: b15.id } })).durum, "BEKLIYOR");
  hata(await A.bildirimOnayla("yok-boyle-id"), "olmayan bildirim", "bulunamadı");

  adim("Onay (hareketsiz, havale/EFT): B-11 borcu düşer");
  const d11 = await daire("B-11");
  const s11 = ok(await A.bildirimOnayla(b11.id), "hareketsiz onay").sonuc;
  const son11 = await daire("B-11");
  assert.equal(son11.bakiyeKurus, s11.kalanBorcKurus);
  assert.ok(son11.bakiyeKurus <= d11.bakiyeKurus - 105000 && son11.daireMotorBorcKurus === son11.bakiyeKurus);
  assert.equal(s11.bankaHareketId, null);
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: s11.odemeId } })).kaynak, "MANUEL");
  assert.ok(await dengeli());

  adim("Red: bakiye değişmez, kayıt silinmez; nedensiz red yok");
  const bakRed = await bak();
  const odemeRed = await db.odeme.count({ where: { siteId } });
  hata(await A.bildirimReddet(b15.id, " "), "nedensiz red", "Red nedeni");
  ok(await A.bildirimReddet(b15.id, "Dekont ile tutar uyuşmuyor"), "red");
  assert.deepEqual(await bak(), bakRed, "red bakiyeyi değiştirmez");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeRed);
  const r15 = await db.odemeBildirimi.findUniqueOrThrow({ where: { id: b15.id } });
  assert.equal(r15.durum, "REDDEDILDI");
  assert.equal(r15.redNedeni, "Dekont ile tutar uyuşmuyor");
  hata(await A.bildirimOnayla(b15.id), "reddedileni onayla", "zaten işlenmiş");
  hata(await A.bildirimReddet(b15.id, "yine"), "çift red", "zaten işlenmiş");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "OdemeBildirimi", kayitId: b15.id, islem: "DUZELT" } }) >= 1, "red denetim izi");

  adim("Sonuç: yevmiye dengeli, uzlaşma ve makbuz tutarlılığı");
  assert.ok(await dengeli());
  assert.equal((await db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } })), 2, "kalan: B-3 duman + ikinci A-2");
  kontrol("onay/red sonrası", true);
  console.log("\np05-duman: tamam");
  await db.$disconnect();
}

main().then(() => rmSync(gecici, { recursive: true, force: true }), (e) => { console.error(e); rmSync(gecici, { recursive: true, force: true }); process.exit(1); });
