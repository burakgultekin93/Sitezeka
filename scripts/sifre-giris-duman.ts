// SG-1 duman testi: telefon/e-posta + şifre girişi, hız sınırı/genel hata, yönetici geçici şifresi, zorunlu değiştirme bayrağı,
// değiştirme sonrası giriş, CLI çekirdeği, DenetimIzi'nde şifre/özet YOK. Geçici DB; dev.db'ye DOKUNMAZ. Tüm veriler sahte.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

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
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const hataYaz = console.error;
console.error = (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith('{"zaman"')) return; hataYaz(...a); };
const adim = (s: string) => console.log(`\n== ${s}`);
const IP = "203.0.113.9";
const GECICI = "Gecici-Sifre-8x"; // sahte
const YENI = "Yeni-Sifrem-2026"; // sahte

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "sg1-duman-"));
  Object.assign(process.env, { DATABASE_URL: `file:${join(dizin, "t.db")}`, DEMO_MODE: "false", OTURUM_GIZLI: "sg1-duman-gizli-anahtar-0123456789" });
  delete process.env.ERISIM_SIFRE;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { db } = await import("../apps/web/src/lib/db");
    const K = await import("../apps/web/src/lib/kimlik");
    const O = await import("../apps/web/src/lib/oturum");
    const A = await import("../apps/web/src/lib/veri/kullanici-actions");
    const H = await import("../apps/web/src/lib/hesap-sifre");
    const S = await import("../apps/web/src/lib/sifre");
    const { pilotSifreBelirle } = await import("./pilot-sifre");

    adim("1. Hazırlık: site + yönetici + personel (şifresiz, yalnız telefon)");
    const site = await db.site.create({ data: { ad: "Deneme Sitesi (sahte)" } });
    const yon = await db.kullanici.create({ data: { ad: "Yönetici Deneme", telefon: "05550000001", roller: { create: { siteId: site.id, rol: "YONETICI" } } } });
    const ozY = await S.sifreOzetle("Yonetici-Sifre-77x");
    await db.kullanici.update({ where: { id: yon.id }, data: { girisEposta: "yonetici@ornek.test", sifreOzeti: ozY.ozet, sifreTuzu: ozY.tuz } });
    const yo = await K.kimlikGiris("Yonetici@Ornek.Test", "Yonetici-Sifre-77x", IP);
    assert.equal(yo.ok, true, "yönetici e-posta ile girer");
    assert.ok(await O.oturumAc(yon.id), "oturum açıldı");

    adim("2. Yönetici personeli geçici şifreyle ekler (giriş e-postası + telefon)");
    const ek = await A.kullaniciEkle({ ad: "Personel Deneme", telefon: "0555 000 00 91", rol: "KULLANICI", girisEposta: "Personel@Ornek.Test", geciciSifre: GECICI });
    assert.equal(ek.ok, true, ek.ok ? "" : ek.hata);
    const pId = ek.ok ? ek.kullanici.id : "";
    const p1 = await db.kullanici.findUniqueOrThrow({ where: { id: pId } });
    assert.equal(p1.sifreDegistirmeli, true, "geçici şifre => değiştirmeli");
    assert.equal(p1.girisEposta, "personel@ornek.test");
    assert.notEqual(p1.sifreOzeti, GECICI);
    const kisa = await A.kullaniciSifreBelirle(pId, { geciciSifre: "kisa1" });
    assert.equal(kisa.ok, false, "8 karakterden kısa reddedilir");
    assert.equal((await A.kullaniciEkle({ ad: "Aynı Eposta", telefon: "0555 000 00 92", rol: "DENETCI", girisEposta: "personel@ornek.test", geciciSifre: GECICI })).ok, false, "giriş e-postası benzersiz");

    adim("3. Telefonla ve e-postayla şifre girişi; yanlış şifre/olmayan kullanıcı AYNI genel mesaj");
    kavanoz.clear();
    for (const kimlik of ["0555 000 00 91", "05550000091", "personel@ornek.test"]) {
      const r = await K.kimlikGiris(kimlik, GECICI, IP);
      assert.equal(r.ok, true, `${kimlik} ile giriş`);
    }
    const yanlis = await K.kimlikGiris("05550000091", "yanlis-sifre-1", IP);
    const yok = await K.kimlikGiris("05559999999", "yanlis-sifre-1", IP);
    const yokEposta = await K.kimlikGiris("hic@ornek.test", "yanlis-sifre-1", IP);
    for (const r of [yanlis, yok, yokEposta]) { assert.equal(r.ok, false); assert.equal((r as { hata: string }).hata, "E-posta veya şifre hatalı."); assert.equal((r as { durum: number }).durum, 401); }
    const sifresizTel = await K.kimlikGiris("05550000001", "Yonetici-Sifre-77x", IP);
    assert.equal(sifresizTel.ok, true, "yönetici de telefon + şifreyle girebilir");
    const bos = await K.kimlikGiris("", "x", IP); assert.equal(bos.ok, false);

    adim("4. Hız sınırı/kilit: telefonla 5 hata -> 429; doğru şifre de kilitliyken reddedilir");
    const t0 = new Date();
    for (let i = 0; i < 5; i++) assert.equal((await K.kimlikGiris("05550000093", "yanlis-sifre-1", `198.51.100.${i}`, t0)).ok, false);
    const kilitli = await K.kimlikGiris("05550000093", "yanlis-sifre-1", "198.51.100.77", t0);
    assert.equal(kilitli.ok, false); assert.equal((kilitli as { durum: number }).durum, 429);

    adim("5. Zorunlu değiştirme: oturum bayrağı true; yanlış mevcut şifre/uyuşmayan/kısa yeni şifre reddedilir");
    kavanoz.clear();
    const g = await K.kimlikGiris("05550000091", GECICI, IP);
    assert.equal(g.ok, true);
    await O.oturumAc(pId);
    const og = await O.oturumGetir();
    assert.equal(og?.kullaniciId, pId); assert.equal(og?.sifreDegistirmeli, true, "layout bu bayrakla /hesap/sifre'ye yönlendirir");
    assert.equal((await H.sifreDegistir({ mevcut: "yanlis-sifre-1", yeni: YENI, yeniTekrar: YENI })).ok, false, "mevcut yanlış");
    assert.equal((await H.sifreDegistir({ mevcut: GECICI, yeni: YENI, yeniTekrar: YENI + "x" })).ok, false, "uyuşmuyor");
    assert.equal((await H.sifreDegistir({ mevcut: GECICI, yeni: "kisa1", yeniTekrar: "kisa1" })).ok, false, "kısa");
    assert.equal((await H.sifreDegistir({ mevcut: GECICI, yeni: GECICI, yeniTekrar: GECICI })).ok, false, "aynı şifre");
    assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: pId } })).sifreDegistirmeli, true, "başarısızlar bayrağı değiştirmez");
    const d = await H.sifreDegistir({ mevcut: GECICI, yeni: YENI, yeniTekrar: YENI });
    assert.equal(d.ok, true, d.ok ? "" : d.hata);
    assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: pId } })).sifreDegistirmeli, false);
    assert.equal((await O.oturumGetir())?.sifreDegistirmeli, false);

    adim("6. Değiştirme sonrası: eski şifre geçmez, yeni şifre telefon ve e-postayla girer");
    assert.equal((await K.kimlikGiris("05550000091", GECICI, IP)).ok, false);
    assert.equal((await K.kimlikGiris("05550000091", YENI, IP)).ok, true);
    assert.equal((await K.kimlikGiris("personel@ornek.test", YENI, IP)).ok, true);

    adim("7. Yönetici ekranından şifre belirleme: kendine reddedilir (/hesap/sifre kullanılır); başka siteden kişi bulunamaz");
    kavanoz.clear(); await O.oturumAc(yon.id);
    const kendine = await A.kullaniciSifreBelirle(yon.id, { geciciSifre: GECICI });
    assert.equal(kendine.ok, false);
    const bsite = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
    const yabanci = await db.kullanici.create({ data: { ad: "Yabancı", telefon: "05550000099", roller: { create: { siteId: bsite.id, rol: "KULLANICI" } } } });
    assert.equal((await A.kullaniciSifreBelirle(yabanci.id, { geciciSifre: GECICI })).ok, false, "başka sitenin kullanıcısı değiştirilemez");
    const yenid = await A.kullaniciSifreBelirle(pId, { geciciSifre: GECICI });
    assert.equal(yenid.ok, true); assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: pId } })).sifreDegistirmeli, true, "tekrar geçici => yeniden zorunlu");
    // yetkisiz: personel (KULLANICI) başkasına şifre belirleyemez
    kavanoz.clear(); await O.oturumAc(pId);
    assert.equal((await A.kullaniciSifreBelirle(yon.id, { geciciSifre: GECICI })).ok, false, "kullanici.yonet izni yok");

    adim("8. CLI çekirdeği (pilotSifreBelirle): --gecici bayrağı, kişi yok = hata");
    const { PrismaClient } = await import("@prisma/client");
    const p = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    try {
      const r = await pilotSifreBelirle(p, { telefon: "0555 000 00 01" }, "Cli-Sifre-2026", true);
      assert.equal(r.ad, "Yönetici Deneme");
      assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: yon.id } })).sifreDegistirmeli, true);
      assert.equal((await K.kimlikGiris("05550000001", "Cli-Sifre-2026", IP)).ok, true);
      await pilotSifreBelirle(p, { eposta: "yonetici@ornek.test" }, "Cli-Sifre-2027", false);
      assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: yon.id } })).sifreDegistirmeli, false);
      await assert.rejects(() => pilotSifreBelirle(p, { telefon: "05558888888" }, "Cli-Sifre-2026", false), /kullanıcı yok/);
      await assert.rejects(() => pilotSifreBelirle(p, { eposta: "yok@ornek.test" }, "Cli-Sifre-2026", false), /kullanıcı yok/);
      await assert.rejects(() => pilotSifreBelirle(p, { telefon: "0555 000 00 01" }, "kisa", false), /en az 8/);
    } finally { await p.$disconnect(); }

    adim("9. DenetimIzi: 'şifre belirlendi' var; şifre/özet/tuz HİÇBİR izde yok");
    const izler = await db.denetimIzi.findMany();
    assert.ok(izler.some((i) => i.islem === "SIFRE_BELIRLENDI"), "SIFRE_BELIRLENDI yazıldı");
    assert.ok(izler.some((i) => i.islem === "SIFRE_DEGISTI"), "SIFRE_DEGISTI yazıldı");
    const hepsi = JSON.stringify(izler);
    const kullanicilar = await db.kullanici.findMany({ select: { sifreOzeti: true, sifreTuzu: true } });
    for (const yasak of [GECICI, YENI, "Cli-Sifre-2026", "Cli-Sifre-2027", "Yonetici-Sifre-77x", ...kullanicilar.flatMap((k) => [k.sifreOzeti, k.sifreTuzu]).filter((x): x is string => !!x)]) assert.ok(!hepsi.includes(yasak), "izde şifre/özet yok");
    const girisler = await db.kayitDenemesi.findMany();
    assert.ok(!JSON.stringify(girisler).includes("05550000091"), "deneme kaydında ham telefon yok (HMAC özeti)");
    console.log("\nSG-1 duman testi: TAMAM");
  } finally { rmSync(dizin, { recursive: true, force: true }); }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
