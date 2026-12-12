// V2-09 duman testi: giriş (telefon+kod), roller, çoklu site. dev.db'ye DOKUNMAZ. Ayrı DB:
//   SCR=<geçici klasör>; mkdir -p $SCR/prisma $SCR/a/b
//   DATABASE_URL=file:$SCR/prisma/dev.db pnpm exec tsx scripts/test-db.ts $SCR/prisma/dev.db
//   cd $SCR/a/b && DATABASE_URL=file:$SCR/prisma/dev.db <kök>/node_modules/.bin/tsx --tsconfig <kök>/apps/web/tsconfig.json <kök>/scripts/v209-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import Module from "node:module";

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

const KOK = resolve(__dirname, "..");
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const kontrol = (etiket: string) => {
  const c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil:\n${c.slice(-800)}`);
  console.log(`   KONTROL TAMAM (${etiket})`);
};

async function main() {
  assert.ok(process.env.DATABASE_URL?.startsWith("file:"), "DATABASE_URL ayrı bir test DB'sine işaret etmeli");
  delete process.env.DEMO_MODE; // varsayılan = demo açık
  const { db } = await import("../apps/web/src/lib/db");
  const O = await import("../apps/web/src/lib/oturum");
  const I = await import("../apps/web/src/lib/oturum-imza");
  const { siteGetir, daireleriGetir, SITE_ADI } = await import("../apps/web/src/lib/veri/daireler");
  const TA = await import("../apps/web/src/lib/veri/tahsilat-actions");
  const SA = await import("../apps/web/src/lib/veri/sakin-actions");
  const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
  const SS = await import("../apps/web/src/lib/veri/site-secim");
  const { varsayilanGirdi } = await import("../apps/web/src/lib/veri/kurulum-tipler");

  const giris = async (tel: string) => {
    const k = await O.kodGonder(tel);
    assert.ok(k.ok && k.demoKod, "kod gelmeli (DEMO)");
    const d = await O.kodDogrula(tel, k.demoKod!);
    assert.ok(d.ok, "doğrulama başarılı olmalı: " + JSON.stringify(d));
    return d;
  };
  const cikisYap = async () => { await O.cikis(); kavanoz.delete(I.SITE_COOKIE); };

  adim("0. Oturumsuz DEMO: Kalevar + demo yönetici (mevcut e2e davranışı)");
  const kalevar = await siteGetir();
  assert.equal(kalevar.ad, SITE_ADI);
  assert.equal(await O.oturumGetir(), null);
  assert.equal((await O.aktifBaglam()).demoYonetici, true);
  const ilkDaireler = await daireleriGetir();
  const kilit = (l: typeof ilkDaireler) => ({ n: l.length, b3: l.find((d) => d.id === "B-3")!.borcKurus, b7: l.find((d) => d.id === "B-7")!.borcKurus, toplam: l.reduce((a, d) => a + d.borcKurus, 0) });
  const kilit0 = kilit(ilkDaireler);
  assert.equal(kilit0.n, 48);
  console.log("   kilit rakamlar:", kilit0);
  kontrol("başlangıç");

  adim("1. kodGonder -> kodDogrula -> oturum -> aktif site");
  assert.equal((await O.kodGonder("123")).ok, false, "geçersiz telefon");
  assert.equal((await O.kodGonder("0555 999 99 99")).ok, false, "kayıtsız telefon");
  const k1 = await O.kodGonder("0555 000 00 01");
  assert.ok(k1.ok && /^\d{6}$/.test(k1.demoKod!));
  const yanlis = k1.demoKod === "000000" ? "111111" : "000000";
  assert.equal((await O.kodDogrula("0555 000 00 01", yanlis)).ok, false, "yanlış kod");
  assert.equal((await O.oturumGetir()), null, "yanlış kodla oturum açılmaz");
  const d1 = await O.kodDogrula("+90 555 000 00 01", k1.demoKod!);
  assert.ok(d1.ok && d1.yonlendir === "/panel", JSON.stringify(d1));
  assert.equal((await O.kodDogrula("0555 000 00 01", k1.demoKod!)).ok, false, "kod tek kullanımlık");
  const o1 = await O.oturumGetir();
  assert.equal(o1?.ad, "Demo Yönetici");
  assert.equal(await O.aktifSiteId(), kalevar.id);
  const g1 = await O.kullaniciGostergesi();
  assert.deepEqual([g1.giris, g1.rol, g1.siteAd], [true, "YONETICI", SITE_ADI]);
  console.log("   oturum:", o1?.ad, "| aktif site:", g1.siteAd);

  adim("2. Çerez imzası: kurcalanan/süresi dolan jeton reddedilir");
  const gecerli = kavanoz.get(I.OTURUM_COOKIE)!;
  assert.ok(await I.jetonDogrula(gecerli));
  const [yuk, imza] = gecerli.split(".");
  const sahte = Buffer.from(JSON.stringify({ ...(JSON.parse(Buffer.from(yuk!, "base64url").toString())), r: [{ s: kalevar.id, r: "YONETICI" }], k: "baska" })).toString("base64url");
  assert.equal(await I.jetonDogrula(`${sahte}.${imza}`), null, "yük değişince imza tutmaz");
  const eski = await I.jetonImzala({ k: o1!.kullaniciId, a: "x", e: Date.now() - 1000, r: [] });
  assert.equal(await I.jetonDogrula(eski), null, "süresi dolmuş");
  kavanoz.set(I.OTURUM_COOKIE, `${sahte}.${imza}`);
  assert.equal(await O.oturumGetir(), null);
  kavanoz.set(I.OTURUM_COOKIE, gecerli);
  assert.ok(await O.oturumGetir());

  adim("3. Kaba kuvvet: 5 hatalı denemeden sonra kod kilitlenir");
  await cikisYap();
  const kk = await O.kodGonder("0555 000 00 02");
  assert.ok(kk.ok);
  const yk = kk.demoKod === "123456" ? "654321" : "123456";
  for (let i = 0; i < 5; i++) assert.equal((await O.kodDogrula("0555 000 00 02", yk)).ok, false);
  const kilitli = await O.kodDogrula("0555 000 00 02", kk.demoKod!);
  assert.equal(kilitli.ok, false, "doğru kod bile kilitliyken reddedilir");

  adim("4. DENETCI salt okunur");
  await giris("0555 000 00 02");
  assert.equal((await O.oturumGetir())?.ad, "Demo Denetçi");
  const t = await TA.tahsilatKaydet({} as never);
  assert.ok(!t.ok && t.hata === "Denetçi rolü değişiklik yapamaz", JSON.stringify(t));
  const t2 = await TA.tahsilatIptal("x", "y");
  assert.ok(!t2.ok && t2.hata.includes("Denetçi rolü değişiklik yapamaz"));
  const okuma = await TA.makbuzListesi(3);
  assert.ok(okuma.ok, "denetçi okuyabilir");
  const bil = await SA.odemeBildir("B-3", "100", "2026-11-01");
  assert.ok(!bil.ok && bil.hata?.includes("Denetçi"), JSON.stringify(bil));
  assert.deepEqual(I.yolIzni(["DENETCI"], null, "/kurulum"), { izin: false, yonlendir: "/panel" });
  assert.equal(I.yolIzni(["DENETCI"], null, "/raporlar").izin, true);
  console.log("   denetçi tahsilat ->", t.ok ? "" : t.hata);

  adim("5. KURUL_UYESI: rapor + genel kurul okur, yazamaz");
  await cikisYap();
  await giris("0555 000 00 03");
  const tk = await TA.tahsilatKaydet({} as never);
  assert.ok(!tk.ok && tk.hata.includes("yetkiniz yok"), JSON.stringify(tk));
  assert.ok(!(await TA.makbuzListesi(1)).ok, "kurul üyesi tahsilat/makbuz okuyamaz");
  await O.yetkiKontrol(["YONETICI", "DENETCI", "KURUL_UYESI"]); // rapor yetkisi
  for (const y of ["/raporlar", "/raporlar/denetim", "/genel-kurul", "/api/rapor/denetim"]) assert.equal(I.yolIzni(["KURUL_UYESI"], null, y).izin, true, y);
  for (const y of ["/panel", "/tahsilat", "/sakin/B-7", "/aktarim"]) assert.equal(I.yolIzni(["KURUL_UYESI"], null, y).izin, false, y);

  adim("6. SAKIN B-7 başka daireyi göremez");
  await cikisYap();
  const ds = await giris("0555 000 00 07");
  assert.ok(ds.ok && ds.yonlendir === "/sakin/B-7", JSON.stringify(ds));
  const bs = await O.aktifBaglam();
  assert.equal(bs.daireKod, "B-7");
  await O.sakinErisimi("B-7");
  await assert.rejects(() => O.sakinErisimi("B-3"), /kendi dairenizin/);
  const b3 = await SA.odemeBildir("B-3", "100", "2026-11-01");
  assert.ok(!b3.ok && b3.hata?.includes("kendi dairenizin"), JSON.stringify(b3));
  assert.ok(!(await TA.tahsilatKaydet({} as never)).ok);
  assert.ok(!(await TA.makbuzListesi(1)).ok, "sakin yönetici verisini okuyamaz");
  assert.deepEqual(I.yolIzni(["SAKIN"], "B-7", "/panel"), { izin: false, yonlendir: "/sakin/B-7" });
  assert.deepEqual(I.yolIzni(["SAKIN"], "B-7", "/sakin/B-3"), { izin: false, yonlendir: "/sakin/B-7" });
  assert.equal(I.yolIzni(["SAKIN"], "B-7", "/sakin/B-7").izin, true);
  const bild = await SA.odemeBildir("B-7", "1,00", "2026-11-01", "duman");
  assert.ok(bild.ok, "kendi dairesi için bildirim: " + JSON.stringify(bild));
  const iz = await db.denetimIzi.findFirst({ where: { tablo: "OdemeBildirimi", kayitId: { not: "" } }, orderBy: { zaman: "desc" } });
  assert.ok(iz?.kullaniciId, "denetim izi kullanıcıyla yazılır");
  assert.equal(iz?.kullanici, "Demo Sakin (B-7)");
  console.log("   sakin B-3 ->", b3.ok ? "" : b3.hata);

  adim("7. Yeni site kur: yalnız o sitenin daireleri; YONETICI rolüyle bağlanır; Kalevar değişmez");
  await cikisYap();
  await giris("0555 000 00 01");
  const yeniAd = "Duman Sitesi " + Date.now();
  const sonuc = await KA.siteKur({ ...varsayilanGirdi(), siteAdi: yeniAd, il: "Ankara", ilce: "Çankaya", blokSayisi: 2, bloklar: [{ mod: "kat", kat: 2, katDaire: 3, toplam: 0 }, { mod: "kat", kat: 2, katDaire: 3, toplam: 0 }], ayni: true } as never);
  assert.ok(sonuc.tamam, JSON.stringify(sonuc));
  const yeniId = (sonuc as { siteId: string }).siteId;
  assert.equal(await O.aktifSiteId(), yeniId, "kurulum sonrası aktif site yeni site");
  const rol = await db.kullaniciRol.findFirst({ where: { siteId: yeniId } });
  assert.equal(rol?.rol, "YONETICI");
  assert.equal(rol?.kullaniciId, (await O.oturumGetir())!.kullaniciId);
  const yeniDaire = await daireleriGetir();
  assert.equal(yeniDaire.length, 12, "yalnız yeni sitenin 12 dairesi");
  assert.ok(yeniDaire.every((d) => d.borcKurus === 0));
  assert.equal((await siteGetir()).id, yeniId);
  const izKur = await db.denetimIzi.findFirst({ where: { siteId: yeniId, tablo: "Site" } });
  assert.equal(izKur?.kullaniciId, rol?.kullaniciId, "denetim izi kullanıcıyla");
  const lis = await SS.siteSecimiGetir();
  assert.equal(lis.aktif.id, yeniId);
  assert.ok(lis.siteler.some((s) => s.demo) && lis.siteler.some((s) => s.id === yeniId));
  // Kalevar'a dön
  await KA.siteSec(kalevar.id);
  assert.equal(await O.aktifSiteId(), kalevar.id);
  assert.deepEqual(kilit(await daireleriGetir()), kilit0, "Kalevar kilit rakamları değişmedi");
  // başka kullanıcı (denetçi) yeni siteye geçemez
  await cikisYap();
  await giris("0555 000 00 02");
  await KA.siteSec(yeniId);
  assert.equal(await O.aktifSiteId(), kalevar.id, "yetkisiz site seçilemez");
  assert.equal((await SS.siteSecimiGetir()).siteler.length, 1);
  const kurDen = await KA.siteKur({ ...varsayilanGirdi(), siteAdi: "Olmaz" } as never);
  assert.equal(kurDen.tamam, false);
  await cikisYap();

  adim("8. DEMO_MODE=false: oturumsuz reddedilir, SMS yok, kod ekranda dönmez");
  process.env.DEMO_MODE = "false";
  const kg = await O.kodGonder("0555 000 00 01");
  assert.ok(kg.ok && !kg.demoKod, "PIL-A: pilotta kod ekranda dönmez (yönetici pilot:kod ile üretir): " + JSON.stringify(kg));
  await assert.rejects(() => O.aktifSiteId(), /Giriş yapmanız gerekiyor/);
  const tz = await TA.tahsilatKaydet({} as never);
  assert.ok(!tz.ok && tz.hata.includes("Giriş"), JSON.stringify(tz));
  delete process.env.OTURUM_GIZLI;
  await assert.rejects(() => I.jetonImzala({ k: "a", a: "b", e: 1, r: [] }), /OTURUM_GIZLI/, "DEMO kapalıyken gizli anahtar zorunlu");
  process.env.DEMO_MODE = "true";

  adim("9. Kontrol (Kalevar rakamları)");
  kontrol("son");
  console.log("\nV2-09 DUMAN TAMAM");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
