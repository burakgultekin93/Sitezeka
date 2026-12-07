// P1-1-B duman testi: sakin portalı v2a backend (davet akışı, jeton+OTP, ekstre=bakiye, belge görünürlüğü, daire yetkisi, dış istek yok).
// Geçici DB; dev.db'ye ve QA şablon DB'lerine DOKUNMAZ. Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/p11b-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// next/headers çerez kavanozu (bellekte); next/cache etkisiz.
const kavanoz = new Map<string, string>();
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") {
    return { cookies: async () => ({
      get: (ad: string) => (kavanoz.has(ad) ? { name: ad, value: kavanoz.get(ad)! } : undefined),
      set: (ad: string, v: string) => { kavanoz.set(ad, v); },
      delete: (ad: string) => { kavanoz.delete(ad); },
    }) };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

// DIŞ İSTEK YOK: ağ çağrısı olursa test patlar.
let disIstek = 0;
const yasak = () => { disIstek++; throw new Error("DIŞ İSTEK YASAK (demo)"); };
(globalThis as { fetch: unknown }).fetch = yasak;
(http as unknown as { request: unknown }).request = yasak; (https as unknown as { request: unknown }).request = yasak;
(http as unknown as { get: unknown }).get = yasak; (https as unknown as { get: unknown }).get = yasak;
net.Socket.prototype.connect = yasak as never;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-p11b-")), "p11b.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const O = await import("../apps/web/src/lib/oturum");
  const D = await import("../apps/web/src/lib/veri/sakin-davet");
  const DA = await import("../apps/web/src/lib/veri/sakin-davet-actions");
  const PA = await import("../apps/web/src/lib/veri/sakin-portal-actions");
  const E = await import("../apps/web/src/lib/veri/sakin-ekstre");
  const KA = await import("../apps/web/src/lib/veri/kvkk-actions");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { smsSay } = await import("@sitezeka/iletisim");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const yonetici = () => kavanoz.clear();

  adim("Seed: davet 6 (karışık durum), belge 3 (1 açık), duyuru 3");
  const l0 = await D.davetListele(siteId);
  assert.equal(l0.sayilar.toplam, 6);
  assert.deepEqual([l0.sayilar.taslak, l0.sayilar.onaylandi, l0.sayilar.gonderildi, l0.sayilar.girisYapti], [3, 1, 2, 1]);
  for (const d of l0.davetler) assert.match(d.telefonMaskeli, /^0555 \*\*\* \*\* \d\d$/, "telefon maskeli");
  assert.ok(!JSON.stringify(l0).includes("05550000"), "ham telefon listede yok");
  assert.equal(await db.siteBelgesi.count({ where: { siteId } }), 3);
  assert.equal(await db.siteBelgesi.count({ where: { siteId, sakineAcik: true } }), 1);
  assert.equal(await db.duyuru.count({ where: { siteId } }), 3);
  assert.equal(await db.siteBelgesi.count({ where: { siteId: "baska-site" } }), 0);

  adim("Davet akışı: onaysız gönderilmez; gönder = yalnız kayıt (dış istek yok); SMS U1/GSM-7");
  const yeni = await D.davetListesiOlustur(siteId, ["B-2", "B-4", "A-1", "Z-99"]);
  assert.ok(yeni.olusan.length >= 1, "en az bir yeni taslak");
  assert.ok(yeni.atlanan.some((a) => a.daire === "A-1" && /yönetimi kullanıcısına/.test(a.neden)), "yönetim numarası davet almaz");
  assert.ok(yeni.atlanan.some((a) => a.daire === "Z-99"));
  const tekrar = await D.davetListesiOlustur(siteId, ["B-2"]);
  assert.equal(tekrar.olusan.length, 0, "bekleyen davet tekrarlanmaz");
  const taslakId = (await D.davetListele(siteId)).davetler.find((d) => d.durum === "TASLAK")!.id;
  const onceGonder = await D.davetGonderDemo(siteId, [taslakId]);
  assert.equal(onceGonder.islenen.length, 0, "onaysız gönderim reddedilir");
  assert.equal(onceGonder.gonderimId, null);
  const krediOnce = (await db.siteAyar.findFirstOrThrow({ where: { siteId } })).smsKredi;
  const onayli = await D.davetOnayla(siteId, [taslakId]);
  assert.equal(onayli.islenen[0]!.durum, "ONAYLANDI");
  assert.equal((await D.davetOnayla(siteId, [taslakId])).islenen.length, 0, "ikinci onay reddedilir");
  const onz = await D.davetOnizle(siteId, [taslakId]);
  assert.ok(onz.karakter <= 160 && !onz.sinirAsildi, `önizleme ≤160: ${onz.karakter}`);
  const g = await D.davetGonderDemo(siteId, [taslakId]);
  assert.equal(g.gercekSmsGonderildi, false);
  assert.equal(g.islenen[0]!.durum, "GONDERILDI_DEMO");
  assert.equal(disIstek, 0, "dış istek atılmadı");
  const msg = g.mesajlar[0]!;
  assert.equal(smsSay(msg.metin).kodlama, "GSM7", "karaktersiz (GSM-7)");
  assert.ok(msg.metin.length <= 160);
  const jetonsuz = msg.metin.split(msg.demoJeton).join(" "); // TEST-FLAKY: rastgele jeton "TL"/"borc" gibi harf dizisi üretebilir; içerik kontrolü jetonsuz metinde yapılır
  assert.ok(!/\d,\d\d|₺|\bTL\b|\bborc\b|\bborç\b/i.test(jetonsuz), "SMS'te tutar/borç yok");
  assert.ok(!new RegExp(`\\b${g.islenen[0]!.daireKod}\\b`).test(jetonsuz), "SMS'te daire kodu yok");
  assert.ok(msg.metin.startsWith("Kalevar Demo Sitesi sakin portali daveti."), "yalnız site yönetimi adı");
  const alici = await db.iletisimAlici.findFirstOrThrow({ where: { siteId, gonderimId: g.gonderimId! } });
  assert.ok(!alici.metin.includes(msg.demoJeton), "kayıtlı metinde düz jeton yok");
  assert.match(alici.hedef, /^0555 \*\*\* \*\* \d\d$/);
  const gk = await db.iletisimGonderim.findFirstOrThrow({ where: { id: g.gonderimId! } });
  assert.equal(gk.durum, "SIMULE_EDILDI"); assert.equal(gk.smsAdedi, 0);
  assert.equal((await db.siteAyar.findFirstOrThrow({ where: { siteId } })).smsKredi, krediOnce, "kredi düşmedi");
  const satir = await db.sakinDavet.findFirstOrThrow({ where: { id: taslakId } });
  assert.ok(satir.jetonHash && satir.jetonHash !== msg.demoJeton, "jeton özet olarak saklanır");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "SakinDavet", kayitId: taslakId } }) >= 3, "denetim izi");

  adim("Jeton + OTP: daire kodu doğrulama, tek kullanım, süre");
  const j = msg.demoJeton, jDaire = msg.daireKod;
  const bilgi = await D.davetJetonBilgi(j);
  assert.ok(bilgi.gecerli && !JSON.stringify(bilgi).includes(jDaire.toLowerCase()) && !("daireKod" in bilgi), "daire kodu sızdırılmaz");
  assert.equal((await D.davetJetonBilgi("YANLISJETON1")).gecerli, false);
  const kod = await D.davetKodIste(j); assert.ok(kod.ok && kod.demoKod);
  assert.equal((await D.davetGirisYap(j, "A-99", kod.demoKod!)).ok, false, "yanlış daire kodu");
  assert.equal((await D.davetGirisYap(j, jDaire, "000000")).ok, false, "yanlış OTP");
  const giris = await D.davetGirisYap(j, jDaire.toLowerCase(), kod.demoKod!);
  assert.ok(giris.ok && giris.yonlendir === `/sakin/${jDaire}` && giris.aydinlatmaOkundu === false, JSON.stringify(giris));
  assert.equal((await D.davetJetonBilgi(j)).gecerli, false, "jeton tek kullanımlık");
  assert.equal((await D.davetListele(siteId)).davetler.find((d) => d.id === taslakId)!.durumEtiketi, "Giriş yaptı");
  const ok1 = await KA.aydinlatmaOkunduKaydet(jDaire); assert.ok(ok1.ok && ok1.durum.okundu, "okudum kapısı");
  yonetici();
  // süresi dolmuş jeton
  const yeni2 = await D.davetListesiOlustur(siteId, ["B-4"]);
  if (yeni2.olusan[0]) {
    await D.davetOnayla(siteId, [yeni2.olusan[0].id]);
    const g2 = await D.davetGonderDemo(siteId, [yeni2.olusan[0].id]);
    await db.sakinDavet.update({ where: { id: yeni2.olusan[0].id }, data: { sonGecerlilik: new Date(Date.now() - 1000) } });
    assert.equal((await D.davetJetonBilgi(g2.mesajlar[0]!.demoJeton)).gecerli, false, "süresi dolan jeton");
  }

  adim("Seed jetonu (B-3): giriş -> yalnız kendi dairesi");
  const kb = await D.davetKodIste("DEMOJETONBUC"); assert.ok(kb.ok);
  { // hız sınırı: jeton başına 5 dk'da 3 kod; 4. çağrı anlaşılır hata (geçersiz jeton da sayılır, ayrıntı sızmaz)
    const DA = await import("../apps/web/src/lib/veri/sakin-davet-actions");
    for (let i = 0; i < 3; i++) await DA.sakinDavetKodIste("HIZTESTJETON");
    const h = await DA.sakinDavetKodIste("HIZTESTJETON");
    assert.ok(!h.ok && h.hata.includes("Çok fazla"), "davet kodu hız sınırı");
  }
  const gb = await D.davetGirisYap("DEMOJETONBUC", "B-3", kb.ok ? kb.demoKod! : ""); assert.ok(gb.ok);
  const mevcutB3 = await PA.sakinEkstreGetir("B-3"); assert.ok(mevcutB3.ok);
  for (const diger of ["B-7", "A-1", "b-7"]) {
    const r = await PA.sakinEkstreGetir(diger);
    assert.ok(!r.ok && r.durum === 404, `${diger} 404`);
  }
  const olmayan = await PA.sakinEkstreGetir("Z-99"); assert.ok(!olmayan.ok && olmayan.durum === 404);
  const eksIndir = await PA.sakinEkstreIndir("B-7"); assert.ok(!eksIndir.ok && eksIndir.durum === 404, "başka dairenin PDF'i 404");
  const biçimsiz = await PA.sakinEkstreGetir("../etc"); assert.ok(!biçimsiz.ok && biçimsiz.durum === 404);
  assert.ok(!(await DA.sakinDavetGonderDemo([taslakId])).ok, "sakin davet gönderemez");
  assert.ok(!(await DA.sakinDavetListele()).ok, "sakin davet listesini göremez");
  assert.ok(!(await PA.belgeSakineAcKapat("x", true)).ok, "sakin belge açamaz");

  adim("Belge görünürlüğü: yalnız sakineAcik; kapalı doğrudan erişim 404; açma denetim izinde");
  const bl = await PA.sakinBelgeleri("B-3"); assert.ok(bl.ok && bl.belgeler.length === 1 && bl.belgeler[0]!.sakineAcik);
  const kapali = await db.siteBelgesi.findFirstOrThrow({ where: { siteId, sakineAcik: false } });
  const acik = await db.siteBelgesi.findFirstOrThrow({ where: { siteId, sakineAcik: true } });
  const k404 = await PA.sakinBelgeGor("B-3", kapali.id); assert.ok(!k404.ok && k404.durum === 404);
  const dg0 = await db.denetimIzi.count({ where: { siteId, tablo: "SiteBelgesiAcma" } });
  const a1 = await PA.sakinBelgeGor("B-3", acik.id);
  assert.ok(a1.ok && a1.icerik.html.includes("Genel Kurul") && a1.icerik.html.includes("bilgi amacıyla açılmıştır") && !a1.icerik.html.includes("TASLAK"));
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "SiteBelgesiAcma" } }), dg0 + 1);
  const baskaDaireBelge = await PA.sakinBelgeGor("B-7", acik.id); assert.ok(!baskaDaireBelge.ok && baskaDaireBelge.durum === 404);
  const dy = await PA.sakinDuyurular("B-3"); assert.ok(dy.ok && dy.duyurular.length === 2 && dy.duyurular[0]!.yayinTarihi >= dy.duyurular[1]!.yayinTarihi);
  yonetici();
  assert.equal((await PA.yoneticiBelgeleri()).ok && (await PA.yoneticiBelgeleri() as { belgeler: unknown[] }).belgeler.length, 3);
  const ac = await PA.belgeSakineAcKapat(kapali.id, true); assert.ok(ac.ok && ac.belge.sakineAcik);
  assert.equal(((await PA.sakinBelgeleri("B-3")) as { belgeler: unknown[] }).belgeler.length, 2, "açılan belge görünür");
  await PA.belgeSakineAcKapat(kapali.id, false);
  assert.equal(((await PA.sakinBelgeleri("B-3")) as { belgeler: unknown[] }).belgeler.length, 1, "kapatılan belge gizlenir");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "SiteBelgesi", kayitId: kapali.id, islem: "DUZELT" } }) === 2, "açma/kapama kaydı");

  adim("Ekstre: kalem toplamı = bakiye (tüm daireler), kilit rakamlar");
  const daireler = await daireleriGetir();
  let borcluSay = 0;
  for (const d of daireler) {
    const r = await E.ekstreHazirla(d.id, { baslangic: "2000-01-01" });
    assert.equal(r.guncelBorcKurus, d.borcKurus, `${d.id}: ekstre güncel borç = bakiye`);
    assert.equal(r.kapanisKurus, d.borcKurus, `${d.id}: kapanış (satır toplamı) = bakiye`);
    for (const o of r.kalemOzeti) assert.equal(o.kapanisKurus, o.guncelBakiyeKurus, `${d.id}/${o.kalem}: kalem kapanışı = kalem bakiyesi`);
    assert.equal(r.toplamBorcKurus - r.toplamAlacakKurus, d.borcKurus);
    assert.equal(r.avansKurus, d.bakiye.alacakBakiyesiKurus);
    if (r.satirlar.length) assert.equal(r.satirlar[r.satirlar.length - 1]!.bakiyeKurus, d.borcKurus, "yürüyen bakiye son satır = bakiye");
    if (d.borcKurus > 0) borcluSay++;
  }
  assert.ok(borcluSay > 0);
  const b7 = await E.ekstreHazirla("B-7"); assert.equal(b7.guncelBorcKurus, 458978, "B-7 4.589,78");
  const b3 = await E.ekstreHazirla("B-3"); assert.equal(b3.guncelBorcKurus, 1824133, "B-3 18.241,33");
  const b7Aidat = await E.ekstreHazirla("B-7", { baslangic: "2000-01-01", kalemler: ["AIDAT"] });
  assert.ok(b7Aidat.satirlar.every((s) => s.kalem === "AIDAT"));
  assert.equal(b7Aidat.guncelBorcKurus, b7.kalemOzeti.find((o) => o.kalem === "AIDAT")?.guncelBakiyeKurus ?? 0, "kalem süzgeci = o kalemin bakiyesi");
  const orta = await E.ekstreHazirla("B-3", { baslangic: "2026-06-01", bitis: "2026-11-28" });
  assert.equal(orta.acilisKurus + orta.toplamBorcKurus - orta.toplamAlacakKurus, orta.kapanisKurus);
  assert.equal(orta.kapanisKurus, 1824133, "açılış devreden + dönem = güncel bakiye");
  const bos = await E.ekstreHazirla("B-3", { baslangic: "2019-01-01", bitis: "2019-02-01" });
  assert.ok(bos.bosDonem && bos.satirlar.length === 0 && bos.acilisKurus === 0);
  await assert.rejects(E.ekstreHazirla("B-3", { baslangic: "2026-12-01", bitis: "2026-01-01" }), /bitişten sonra/);
  await assert.rejects(E.ekstreHazirla("B-3", { baslangic: "2026-02-30" }), /Geçersiz tarih/);
  await assert.rejects(E.ekstreHazirla("B-3", { kalemler: ["XYZ"] }), /Kalem kodu/);
  assert.ok(b7.altNot.includes("bilgi amaçlıdır") && b7.altNot.includes("borç ikrarı") && b7.tasdik.startsWith("Bu metin genel bilgilendirme"));
  const pdf = await PA.sakinEkstreIndir("B-7"); assert.ok(pdf.ok && pdf.belge.html.includes("Hesap ekstresi: B-7") && !pdf.belge.html.includes("B-3"), "PDF'te başka daire yok");
  assert.ok(pdf.ok && /^ekstre-B-7-/.test(pdf.belge.dosyaAdi));
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "SakinEkstre", kayitId: "B-7" } }) >= 1, "ekstre indirme denetim izinde");

  adim("Dış istek sayacı");
  assert.equal(disIstek, 0);
  console.log("\nP1-1-B DUMAN TAMAM");
  const c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol TAMAM değil:\n${c.slice(-800)}`);
  console.log("   KONTROL TAMAM (kilit rakamlar aynı)");
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
