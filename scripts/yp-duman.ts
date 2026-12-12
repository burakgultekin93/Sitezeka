// YP-AI Aşama 1 (B3) duman testi: pilot kurulumlu temiz DB. dev.db'ye DOKUNMAZ. AI yok.
// yükle -> alan kaydet -> öneriler -> uygula/yoksay; DenetimIzi; yazma kilidinde red; yetki; siteId çapraz erişim reddi; sürüm/ARSIV.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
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
const adim = (s: string) => console.log(`\n== ${s}`);
const B = <T,>(deger: T) => ({ deger, durum: "BULUNDU" as const });

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "yp-duman-"));
  const dbDosya = join(dizin, "sitezeka.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "yp-duman-gizli-anahtar-0123456789", ERISIM_SIFRE: "erisim-sifresi-1", YONETIM_PLANI_KOK: join(dizin, "dosyalar") });
  delete process.env.DEMO_BUGUN;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { PrismaClient } = await import("@prisma/client");
    const { pilotKur } = await import("./pilot-kur");
    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
    const kur = (ad: string, tel: string, ek = false) => pilotKur(ham, { siteAdi: ad, il: "Ankara", ilce: "Çankaya", bloklar: [4], aidatTL: "1000,00", yoneticiAd: "Test Yönetici", yoneticiTel: tel, ekSite: ek } as never);
    const s1 = await kur("YP Duman Sitesi 1", "05550001101");
    const s2 = await kur("YP Duman Sitesi 2", "05550001102", true);
    const O = await import("../apps/web/src/lib/oturum");
    const A = await import("../apps/web/src/lib/veri/yonetim-plani-actions");

    adim("0. Boş durum");
    assert.ok(await O.oturumAc(s1.yoneticiId));
    const d0 = await A.planDurumu();
    assert.ok(d0.ok && d0.durum.guncel === null && d0.durum.oneriler.length === 0);

    adim("1. Yükle: biçim/boyut doğrulaması + saklama + SiteBelgesi + DenetimIzi");
    const fd = (ad: string, icerik: Buffer | string, tur = "application/pdf") => { const f = new FormData(); f.set("dosya", new File([typeof icerik === "string" ? Buffer.from(icerik, "latin1") : icerik], ad, { type: tur })); return f; };
    assert.equal((await A.planYukle(new FormData())).ok, false, "dosya yok");
    assert.equal((await A.planYukle(fd("plan.exe", "%PDF-1.4 x"))).ok, false, "uzantı");
    assert.equal((await A.planYukle(fd("plan.pdf", "bu pdf degil"))).ok, false, "imza uyuşmaz");
    assert.equal((await A.planYukle(fd("plan.pdf", ""))).ok, false, "boş");
    const buyuk = Buffer.alloc(8 * 1024 * 1024 + 1); buyuk.write("%PDF-1.4");
    assert.equal((await A.planYukle(fd("plan.pdf", buyuk))).ok, false, "8 MB üstü");
    assert.equal(await ham.siteBelgesi.count({ where: { siteId: s1.siteId } }), 0, "reddedilenler kayıt oluşturmadı");
    const y = await A.planYukle(fd("sahte-plan.pdf", "%PDF-1.4 sahte yonetim plani"));
    assert.ok(y.ok, JSON.stringify(y));
    const belge = await ham.siteBelgesi.findUniqueOrThrow({ where: { id: y.belge.id } });
    assert.equal(belge.tur, "YONETIM_PLANI"); assert.equal(belge.sakineAcik, false); assert.equal(belge.siteId, s1.siteId);
    assert.ok(belge.dosyaYolu.startsWith(`yonetim-planlari/${s1.siteId}/`) && belge.dosyaYolu.endsWith(".pdf"));
    assert.ok(existsSync(join(process.env.YONETIM_PLANI_KOK!, belge.dosyaYolu)), "dosya sunucuda");
    assert.ok(await ham.denetimIzi.findFirst({ where: { siteId: s1.siteId, tablo: "SiteBelgesi", kayitId: belge.id, islem: "OLUSTUR" } }));
    const SB = await import("../apps/web/src/lib/veri/sakin-belge");
    await assert.rejects(() => SB.belgeSakineAcik(s1.siteId, belge.id, true), /sakine açılamaz/, "plan sakine açılamaz");

    adim("2. Alan doğrulama (serbest metin/yanlış değer reddi)");
    const kotu = (alanlar: unknown) => A.alanlariKaydet({ alanlar: alanlar as never });
    assert.equal((await kotu({ bilinmeyen: B(1) })).ok, false);
    assert.equal((await kotu({ gecikmeOrani: B("5") })).ok, false, "oran >1");
    assert.equal((await kotu({ gecikmeOrani: B("abc") })).ok, false);
    assert.equal((await kotu({ dagitimEsasi: B("SERBEST_METIN") })).ok, false);
    assert.equal((await kotu({ cagriSuresiGun: { durum: "BULUNDU" } })).ok, false, "BULUNDU değersiz");
    assert.equal((await kotu({ aidatVadeGunu: B(32) })).ok, false);
    assert.equal((await kotu({ muafBolumler: B([{ bolum: "x".repeat(41), kalem: "k" }]) })).ok, false);
    assert.equal((await kotu({ gecikmeOrani: { durum: "GIZLI" } })).ok, false);
    assert.equal(await ham.yonetimPlani.count(), 0, "geçersiz girdi sürüm yaratmadı");
    assert.equal((await A.alanlariKaydet({ alanlar: {}, belgeId: "yok" })).ok, false, "olmayan belge");

    adim("3. Alanları kaydet -> sürüm 1 + öneriler");
    await ham.siteAyar.update({ where: { siteId: s1.siteId }, data: { gecikmeOraniAylik: "0.10" } }); // site ayarı planla aynı hizada değil: Uygula'nın etkisini göstermek için
    const alanlar = {
      dagitimEsasi: B("M2"), gecikmeOrani: B("0.10"), gecikmeYontemi: B("TAM_AY"), cagriSuresiGun: B(7), tebligatUsulu: B(["EPOSTA", "DIGER"]),
      mahsupHukmu: B("ANAPARA_ONCE"), aidatVadeGunu: { durum: "BULUNAMADI" as const },
    };
    const k1 = await A.alanlariKaydet({ alanlar, belgeId: belge.id });
    assert.ok(k1.ok, JSON.stringify(k1));
    assert.equal(k1.plan.surum, 1); assert.equal(k1.plan.belgeId, belge.id); assert.equal(k1.plan.kaynak, "MANUEL"); assert.equal(k1.plan.durum, "KONTROL_EDILDI");
    const kodlar = k1.oneriler.map((o) => o.kuralKodu).sort();
    assert.deepEqual(kodlar, ["YP-R01", "YP-R04", "YP-R07", "YP-R10", "YP-R12", "YP-R21", "YP-R24"]);
    const sira = { YUKSEK: 0, ORTA: 1, DUSUK: 2 } as const;
    assert.ok(k1.oneriler.every((o, i, l) => i === 0 || sira[l[i - 1]!.risk] <= sira[o.risk]) && k1.oneriler[0]!.risk === "YUKSEK", "YÜKSEK önce");
    assert.equal(k1.ozet.yuksek, 3); assert.equal(k1.ozet.bekleyen, 7);
    assert.ok(k1.oneriler.every((o) => o.karar === "BEKLIYOR" && o.altNot === "Taslaktır, avukatınıza danışın." && o.dogrulandi === false));
    const kart = (k: string) => k1.oneriler.find((o) => o.kuralKodu === k)!;
    assert.equal(kart("YP-R01").uygulanabilir, true); assert.equal(kart("YP-R01").oneri!.mevcutDeger, "0.10");
    assert.equal(kart("YP-R07").uygulanabilir, false, "M2 desteklenmiyor, elle"); assert.equal(kart("YP-R07").oneri!.desteklenir, false);
    assert.equal(kart("YP-R12").yalnizBilgi, true); assert.equal(kart("YP-R12").uygulanabilir, false);
    assert.equal(kart("YP-R10").uygulanabilir, false, "çağrı ayarı şemada yok");
    assert.ok(!kart("YP-R01").tavsiye.includes("Atıf:") && kart("YP-R01").atif);
    assert.ok(await ham.denetimIzi.findFirst({ where: { siteId: s1.siteId, tablo: "YonetimPlani", kayitId: k1.plan.id, islem: "OLUSTUR" } }), "form kaydı izi");
    const dd = await A.planDurumu(); assert.ok(dd.ok && dd.durum.guncel!.surum === 1 && dd.durum.oneriler.length === 7 && dd.durum.belge!.id === belge.id);

    adim("4. Uygula: yalnız desteklenen ayar, eski/yeni değer + kural kodu izde");
    const r01 = kart("YP-R01"), r04 = kart("YP-R04"), r07 = kart("YP-R07"), r10 = kart("YP-R10"), r12 = kart("YP-R12"), r21 = kart("YP-R21");
    for (const k of [r07, r12, r10]) { const r = await A.oneriUygula(k.id); assert.equal(r.ok, false, k.kuralKodu); }
    assert.equal(await ham.yonetimPlaniOneri.count({ where: { karar: { not: "BEKLIYOR" } } }), 0, "reddedilen Uygula karar vermez");
    const yanlis = await A.oneriUygula(r01.id, { beklenenMevcut: "0.07" });
    assert.ok(!yanlis.ok && /değişmiş/.test(yanlis.hata), "mevcut değer farklı");
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } })).gecikmeOraniAylik, "0.10");
    const u1 = await A.oneriUygula(r01.id, { beklenenMevcut: "0.10" });
    assert.ok(u1.ok, JSON.stringify(u1));
    assert.equal(u1.sonuc.mevcutOnce, "0.10"); assert.equal(u1.sonuc.yeni, "0.05"); assert.equal(u1.sonuc.degisti, true); assert.equal(u1.sonuc.oneri.karar, "UYGULANDI");
    const ay1 = await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } });
    assert.equal(ay1.gecikmeOraniAylik, "0.05");
    const iz = await ham.denetimIzi.findFirstOrThrow({ where: { siteId: s1.siteId, tablo: "SiteAyar", kayitId: ay1.id } });
    assert.deepEqual(JSON.parse(iz.onceki!), { gecikmeOraniAylik: "0.10" });
    const izS = JSON.parse(iz.sonraki!); assert.equal(izS.gecikmeOraniAylik, "0.05"); assert.equal(izS.kuralKodu, "YP-R01"); assert.equal(izS.planSurum, 1);
    assert.ok(iz.neden!.includes("YP-R01")); assert.ok(iz.kullaniciId, "oturumdaki kullanıcı izde");
    const tekrar = await A.oneriUygula(r01.id); assert.ok(!tekrar.ok && /geri alınamaz/.test(tekrar.hata), "tek yönlü");
    const yo0 = await A.oneriYoksay(r01.id); assert.equal(yo0.ok, false, "uygulanan yoksayılamaz");
    // TAM_AY: dayanak zorunlu (kart DB'de elle değiştirilerek simüle edilir; kural motoru GUN_BAZLI önerir)
    const satir = await ham.yonetimPlaniOneri.findUniqueOrThrow({ where: { id: r04.id } });
    const uj = JSON.parse(satir.uyariJson); uj.oneri.deger = "TAM_AY"; await ham.yonetimPlaniOneri.update({ where: { id: r04.id }, data: { uyariJson: JSON.stringify(uj) } });
    const tamAy = await A.oneriUygula(r04.id); assert.ok(!tamAy.ok && /dayanağı/.test(tamAy.hata));
    assert.equal((await A.oneriUygula(r04.id, { dayanak: "abc" })).ok, false, "dayanak çok kısa");
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } })).gecikmeYontemi, "GUN_BAZLI");
    const tamAy2 = await A.oneriUygula(r04.id, { dayanak: "Genel kurul kararı 2026/3" });
    assert.ok(tamAy2.ok, JSON.stringify(tamAy2));
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } })).gecikmeYontemi, "TAM_AY");
    assert.ok(JSON.parse((await ham.denetimIzi.findFirstOrThrow({ where: { siteId: s1.siteId, tablo: "SiteAyar", neden: { contains: "YP-R04" } } })).sonraki!).dayanak);

    adim("5. Yoksay: ayar değişmez, tek yönlü, iz var");
    const oncekiAyar = await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } });
    const yo = await A.oneriYoksay(r10.id, "Plan sonradan düzeltilecek");
    assert.ok(yo.ok && yo.oneri.karar === "YOKSAYILDI" && yo.oneri.gerekce === "Plan sonradan düzeltilecek" && yo.oneri.kararVeren);
    assert.deepEqual(await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } }), oncekiAyar, "yoksay ayarı değiştirmez");
    assert.ok(await ham.denetimIzi.findFirst({ where: { siteId: s1.siteId, tablo: "YonetimPlaniOneri", kayitId: r10.id } }));
    assert.equal((await A.oneriYoksay(r10.id)).ok, false); assert.equal((await A.oneriUygula(r10.id)).ok, false);

    adim("6. Yeni sürüm: eski ARSIV (silinmez), eski sürümün önerisi uygulanamaz");
    const k2 = await A.alanlariKaydet({ alanlar: { gecikmeOrani: B("0.10"), mahsupHukmu: B("ANAPARA_ONCE") } });
    assert.ok(k2.ok); assert.equal(k2.plan.surum, 2); assert.equal(k2.plan.belgeId, belge.id, "belge önceki sürümden taşınır");
    const planlar = await ham.yonetimPlani.findMany({ where: { siteId: s1.siteId }, orderBy: { surum: "asc" } });
    assert.deepEqual(planlar.map((p) => [p.surum, p.durum]), [[1, "ARSIV"], [2, "KONTROL_EDILDI"]]);
    assert.equal(await ham.yonetimPlaniOneri.count({ where: { planId: planlar[0]!.id } }), 7, "eski sürüm önerileri silinmedi");
    const eski = await A.oneriUygula(r21.id); assert.ok(!eski.ok && /eski plan sürümü/.test(eski.hata));
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } })).tazminatSirasi, "TAZMINAT_ONCE");
    const sv = await A.planSurumu(1); assert.ok(sv.ok && sv.surum!.oneriler.length === 7 && sv.surum!.plan.durum === "ARSIV");
    assert.ok(sv.surum!.oneriler.every((o) => !o.uygulanabilir), "eski sürümde Uygula yok");
    const g2 = await A.planDurumu(); assert.ok(g2.ok && g2.durum.surumler.length === 2 && g2.durum.guncel!.surum === 2);
    const n21 = k2.oneriler.find((o) => o.kuralKodu === "YP-R21")!;
    const nr01 = k2.oneriler.find((o) => o.kuralKodu === "YP-R01")!;
    const u21 = await A.oneriUygula(n21.id); assert.ok(u21.ok && u21.sonuc.mevcutOnce === "TAZMINAT_ONCE" && u21.sonuc.yeni === "ANAPARA_ONCE");
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s1.siteId } })).tazminatSirasi, "ANAPARA_ONCE");
    const ayniDeger = await A.oneriUygula(nr01.id); // ayar zaten 0.05
    assert.ok(ayniDeger.ok && !ayniDeger.sonuc.degisti && ayniDeger.sonuc.uyarilar.some((x) => /zaten/.test(x)));
    const kc = await A.kontrolEt(); assert.ok(kc.ok && kc.oneriler.length === k2.oneriler.length, "kontrol tekrarı kartları çoğaltmaz, kararı ezmez");
    assert.equal(kc.oneriler.find((o) => o.id === n21.id)!.karar, "UYGULANDI");
    // dönem kilidi uyarısı
    await ham.siteAyar.update({ where: { siteId: s1.siteId }, data: { kilitTarihi: new Date("2026-06-30T00:00:00.000Z"), gecikmeOraniAylik: "0.07" } });
    const k3 = await A.alanlariKaydet({ alanlar: { gecikmeOrani: B("0.20") } });
    assert.ok(k3.ok);
    const ku = await A.oneriUygula(k3.oneriler.find((o) => o.kuralKodu === "YP-R01")!.id);
    assert.ok(ku.ok && ku.sonuc.uyarilar.some((x) => /Dönem kilidi/.test(x)));
    await ham.siteAyar.update({ where: { siteId: s1.siteId }, data: { kilitTarihi: null } });

    adim("7. YAZMA KİLİDİ (salt-okunur abonelik): tüm yazmalar reddedilir, okuma açık");
    const k4 = await A.alanlariKaydet({ alanlar: { gecikmeOrani: B("0.30"), evcilHayvan: B("YASAK") } });
    assert.ok(k4.ok);
    const bekleyen = k4.oneriler.find((o) => o.kuralKodu === "YP-R01")!;
    await ham.abonelik.update({ where: { siteId: s1.siteId }, data: { durum: "ASKIDA" } });
    const planSay = await ham.yonetimPlani.count(); const belgeSay = await ham.siteBelgesi.count(); const izSay = await ham.denetimIzi.count();
    const kilit = [await A.planYukle(fd("p.pdf", "%PDF-1.4 x")), await A.alanlariKaydet({ alanlar: {} }), await A.kontrolEt(), await A.oneriUygula(bekleyen.id), await A.oneriYoksay(bekleyen.id)];
    for (const r of kilit) assert.ok(!r.ok && /salt okunur/.test(r.hata), JSON.stringify(r));
    assert.equal(await ham.yonetimPlani.count(), planSay); assert.equal(await ham.siteBelgesi.count(), belgeSay); assert.equal(await ham.denetimIzi.count(), izSay, "kilitte hiçbir kayıt yazılmadı");
    assert.equal((await ham.yonetimPlaniOneri.findUniqueOrThrow({ where: { id: bekleyen.id } })).karar, "BEKLIYOR");
    assert.ok((await A.planDurumu()).ok, "okuma açık");
    await ham.abonelik.update({ where: { siteId: s1.siteId }, data: { durum: "PILOT" } });

    adim("8. Yetki: denetçi yazamaz, okuyabilir");
    const dn = await ham.kullanici.create({ data: { ad: "Test Denetçi", telefon: "05550001103" } });
    await ham.kullaniciRol.create({ data: { kullaniciId: dn.id, siteId: s1.siteId, rol: "DENETCI" } });
    assert.ok(await O.oturumAc(dn.id));
    const dy = [await A.alanlariKaydet({ alanlar: {} }), await A.oneriUygula(bekleyen.id), await A.oneriYoksay(bekleyen.id), await A.planYukle(fd("p.pdf", "%PDF-1.4 x"))];
    for (const r of dy) assert.ok(!r.ok && /Denetçi rolü değişiklik yapamaz/.test(r.hata), JSON.stringify(r));
    assert.ok((await A.planDurumu()).ok, "denetçi okuyabilir");
    assert.equal((await ham.yonetimPlaniOneri.findUniqueOrThrow({ where: { id: bekleyen.id } })).karar, "BEKLIYOR");

    adim("9. siteId çapraz erişim reddi");
    assert.ok(await O.oturumAc(s2.yoneticiId));
    const c0 = await A.planDurumu(); assert.ok(c0.ok && c0.durum.guncel === null && c0.durum.oneriler.length === 0 && c0.durum.belge === null, "diğer sitenin planı görünmez");
    const cu = await A.oneriUygula(bekleyen.id); assert.ok(!cu.ok && /bulunamadı/.test(cu.hata));
    const cy = await A.oneriYoksay(bekleyen.id); assert.ok(!cy.ok && /bulunamadı/.test(cy.hata));
    const cb = await A.alanlariKaydet({ alanlar: {}, belgeId: belge.id }); assert.ok(!cb.ok && /Plan belgesi bulunamadı/.test(cb.hata), "başka sitenin belgesine bağlanamaz");
    assert.equal((await A.planSurumu(1)).ok && (await A.planSurumu(1) as { surum: unknown }).surum, null, "başka sitenin sürümü okunamaz");
    assert.equal((await ham.yonetimPlaniOneri.findUniqueOrThrow({ where: { id: bekleyen.id } })).karar, "BEKLIYOR");
    assert.equal((await ham.siteAyar.findUniqueOrThrow({ where: { siteId: s2.siteId } })).gecikmeOraniAylik, "0.05", "site 2 ayarı değişmedi");
    const c2 = await A.alanlariKaydet({ alanlar: { cagriSuresiGun: B(10) } });
    assert.ok(c2.ok && c2.plan.surum === 1, "sürüm numarası site bazlı");
    assert.equal(await ham.yonetimPlani.count({ where: { siteId: s2.siteId } }), 1);
    assert.equal(await ham.yonetimPlaniOneri.count({ where: { siteId: s2.siteId, plan: { siteId: { not: s2.siteId } } } }), 0);

    adim("2b. Sayısal dize girdisi (form seçim kutusu): number'a çevrilir; boş dize opsiyonel");
    const YPV = await import("../apps/web/src/lib/veri/yonetim-plani");
    const dv = (alanlar: unknown) => YPV.alanlariDogrula(alanlar) as unknown as Record<string, { deger: unknown }>;
    assert.deepEqual(dv({ olaganToplantiAyi: B({ ay: "12", aralikYil: "2" }) }).olaganToplantiAyi!.deger, { ay: 12, aralikYil: 2 });
    assert.deepEqual(dv({ olaganToplantiAyi: B({ ay: " 3 ", aralikYil: 2 }) }).olaganToplantiAyi!.deger, { ay: 3, aralikYil: 2 });
    assert.deepEqual(dv({ olaganToplantiAyi: B({ ay: "", aralikYil: 2 }) }).olaganToplantiAyi!.deger, { aralikYil: 2 });
    assert.equal(dv({ aidatVadeGunu: B("15"), cagriSuresiGun: B("15") }).aidatVadeGunu!.deger, 15);
    assert.deepEqual(dv({ yoneticiSecimi: B({ sayi: "3", sureYil: "2" }) }).yoneticiSecimi!.deger, { sayi: 3, sureYil: 2 });
    for (const kotuDeger of ["13", "0", "1.5", "-1", "abc", "1e1"]) assert.throws(() => YPV.alanlariDogrula({ olaganToplantiAyi: B({ ay: kotuDeger }) }), /1-12 arasında/, `ay ${kotuDeger}`);
    assert.throws(() => YPV.alanlariDogrula({ aidatVadeGunu: B("") }), /arasında tam sayı/, "üst düzey boş dize reddedilir");
    const k13 = await kotu({ olaganToplantiAyi: B({ ay: "13" }) });
    assert.equal(k13.ok, false, "ay 13 kaydedilmez");
    const dogruDize = await A.alanlariKaydet({ alanlar: { olaganToplantiAyi: B({ ay: "12", aralikYil: "2" }) } as never });
    assert.ok(dogruDize.ok, JSON.stringify(dogruDize));
    assert.deepEqual(JSON.parse((await ham.yonetimPlani.findUniqueOrThrow({ where: { id: dogruDize.plan.id } })).alanlarJson).olaganToplantiAyi.deger, { ay: 12, aralikYil: 2 }, "DB'de number");
    const bosAy = await A.alanlariKaydet({ alanlar: { olaganToplantiAyi: B({ ay: "", aralikYil: 2 }) } as never });
    assert.ok(bosAy.ok, JSON.stringify(bosAy));

    adim("10. Para/float: oran yalnız string; kayıt silinmedi");
    assert.equal(await ham.yonetimPlani.count({ where: { siteId: s1.siteId } }), 4);
    console.log("\nTAMAM: yp-duman");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
