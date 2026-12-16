// BR-3 duman testi: geçen ayın aynısı + aylık otomatik taslak. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/br3-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { existsSync, mkdtempSync } from "node:fs";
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
  return orijinal.apply(this, a);
} as typeof M._load;

const yasak = () => { throw new Error("DIŞ İSTEK YASAK (demo)"); };
(globalThis as { fetch: unknown }).fetch = yasak;
(http as unknown as { request: unknown }).request = yasak; (https as unknown as { request: unknown }).request = yasak;
(http as unknown as { get: unknown }).get = yasak; (https as unknown as { get: unknown }).get = yasak;
net.Socket.prototype.connect = yasak as never;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
type R = { ok: boolean; hata?: string };
function ok<T extends R>(r: T, ad = ""): Extract<T, { ok: true }> { assert.ok(r.ok, `${ad}: beklenen başarı, hata: ${(r as { hata?: string }).hata}`); return r as Extract<T, { ok: true }>; }
function red<T extends R>(r: T, parca: RegExp | string, ad = "") {
  assert.ok(!r.ok, `${ad}: reddedilmeliydi`);
  const h = (r as { hata?: string }).hata ?? "";
  assert.ok(typeof parca === "string" ? h.includes(parca) : parca.test(h), `${ad}: hata mesajı beklenenle uyuşmuyor: "${h}"`);
}

// KI-1 duman testi: ihlal -> uyarı -> ceza (dayanaksız) -> bakiye; mahsupta en son; tazminat 0; itiraz; iptal (ters kayıt) -> bakiye eski; kiracı muhatap; üst sınır; sakin görünümü.
// Geçici DB; dev.db'ye DOKUNMAZ. Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/ki1-duman.ts
async function main() {
  const tmp = mkdtempSync(join(tmpdir(), "sz-ki1-"));
  const dbDosya = join(tmp, "ki1.db");
  process.env.YONETIM_PLANI_KOK = join(tmp, "dosyalar");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const A = await import("../apps/web/src/lib/veri/ihlal-actions");
  const TA = await import("../apps/web/src/lib/veri/tahsilat-actions");
  const D = await import("../apps/web/src/lib/veri/daireler");
  const P = await import("../apps/web/src/lib/yetki-paket");
  const H = await import("../packages/hesap/src/index");
  const GK = await import("../packages/genel-kurul/src/index");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear(); // oturumsuz = demo yönetici
  const BUGUN = H.DEMO_BUGUN;

  function kontrol(etiket: string) {
    let cikti = "";
    try { cikti = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
    catch (e) { cikti = String((e as { stdout?: string }).stdout ?? ""); }
    console.log(cikti.split("\n").filter((l) => /^(OK|HATA) +K-[ACE]|^(HATA|FARK)|KONTROL/.test(l)).map((l) => "   " + l).join("\n"));
    assert.ok(cikti.includes("OK   K-C daire uzlaşma"), `kontrol (${etiket}): K-C uzlaşma OK değil`);
    // K-F sabit demo rakamları (panel/B-3) ceza + tahsilat ile bilerek değişir; K-A..K-E ve K-G zorunlu.
    const hatalar = cikti.split("\n").filter((l) => /^(HATA|FARK)/.test(l) && !/K-F|FARK|README/.test(l));
    assert.equal(hatalar.length, 0, `kontrol (${etiket}) hatalı: ${hatalar.join(" | ")}`);
  }
  const bakiye = async (kod: string) => { const d = await D.daireBul(kod); assert.ok(d, `daire ${kod}`); return d.bakiye; };
  const kodDb = async (daireId: string) => { const d = await db.daire.findUniqueOrThrow({ where: { id: daireId }, include: { blok: true } }); return daireKoduF(d.blok.ad, d.no); };
  const { daireKodu: daireKoduF } = await import("../apps/web/src/lib/daire-kod");

  adim("0) Adaylar: kiracılı daire (D2), kiracısız borçlu daire (D1), kiracısız ikinci daire (D3)");
  const cariler = await db.cariHesap.findMany({ where: { siteId, aktif: true, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
  const kiracili = new Set(cariler.filter((c) => c.tur === "UYE_KIRACI" && !c.kapanis).map((c) => c.daireId));
  const malikli = new Set(cariler.filter((c) => c.tur === "UYE_MALIK").map((c) => c.daireId));
  const dairelerDb = await db.daire.findMany({ where: { siteId }, include: { blok: true }, orderBy: [{ blokId: "asc" }, { no: "asc" }] });
  const kodlu = dairelerDb.map((d) => ({ id: d.id, kod: daireKoduF(d.blok.ad, d.no) })).filter((d) => malikli.has(d.id));
  const D2 = kodlu.find((d) => kiracili.has(d.id))!;
  const D3 = kodlu.filter((d) => !kiracili.has(d.id)).at(-1)!;
  let D1: { id: string; kod: string } | undefined;
  for (const d of kodlu) if (!D1 && !kiracili.has(d.id) && d.id !== D2.id && d.id !== D3.id && (await bakiye(d.kod)).borcBakiyesiKurus > 0) D1 = d;
  assert.ok(D1, "borçlu kiracısız daire bulunamadı");
  assert.ok(D2 && D3, "uygun daireler bulunamadı");
  console.log(`   D1=${D1.kod} D2=${D2.kod} D3=${D3.kod}`);
  const kasa = await db.kasaHesap.findFirstOrThrow({ where: { siteId, aktif: true } });

  adim("1) Yetki anahtarı ve modül kapalıyken eylem reddi");
  assert.ok((P.IZINLER as readonly string[]).includes("ihlal"), "IZINLER'de ihlal var");
  assert.ok(P.ROL_PAKETI.YONETICI.includes("ihlal" as never), "yönetici paketinde");
  assert.ok(!P.ROL_PAKETI.KULLANICI.includes("ihlal" as never) && !P.ROL_PAKETI.DENETCI.includes("ihlal" as never), "kullanıcı/denetçi paketinde yok");
  const a0 = ok(await A.ihlalAyariGetir()).ayar;
  assert.deepEqual(a0, { ihlalModulu: false, uyariZorunlu: true, cezaUstSinirKurus: null, itirazGun: 15 });
  red(await A.ihlalKaydet({ daireKod: D2.kod, tur: "GURULTU", tarih: BUGUN, yer: "A girişi", aciklama: "yüksek müzik" }), /modülü kapalı/, "modül kapalı");
  red(await A.ihlalAyariKaydet({ itirazGun: 0 }), /1-365/, "itiraz günü");
  red(await A.ihlalAyariKaydet({ cezaUstSinirKurus: -5 }), /0'dan büyük/, "sınır negatif");
  ok(await A.ihlalAyariKaydet({ ihlalModulu: true }));

  adim("2) T-16 aidat gecikmesi türü yok; T-06 tutanaksız ceza yok");
  red(await A.ihlalKaydet({ daireKod: D2.kod, tur: "AIDAT_GECIKMESI", tarih: BUGUN, yer: "-", aciklama: "gecikti" }), /gecikme tazminatı/, "T-16");
  const k1 = ok(await A.ihlalKaydet({ daireKod: D2.kod, tur: "GURULTU", tarih: BUGUN, saat: "02:10", yer: "A Blok girişi", aciklama: "gece yüksek sesli müzik", ihlalEden: "KIRACI", taniklar: ["Tanık Ayşe"], tutanakOlustur: false }), "ihlal1");
  assert.equal(k1.tutanakNo, null);
  const base = await bakiye(D2.kod);
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "KURUL_KARARI", kararTarihi: BUGUN, tutarKurus: 50000, uyariAtlaGerekce: "ağır ihlal" }), /Tutanak olmadan/, "T-06");
  const tn = ok(await A.tutanakNoVer(k1.ihlalId));
  assert.match(tn.tutanakNo, /^IHL-2026-\d{4}$/);
  assert.equal(ok(await A.tutanakNoVer(k1.ihlalId)).tutanakNo, tn.tutanakNo, "idempotent");

  adim("3) T-15 uyarısız ceza; T-03 madde no; T-07 üst sınır; T-02/T-01 dayanak");
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "KURUL_KARARI", kararTarihi: BUGUN, tutarKurus: 50000 }), /yazılı uyarı/, "T-15");
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "YP_MADDESI", kararTarihi: BUGUN, tutarKurus: 50000, uyariAtlaGerekce: "x gerekçe" }), /madde numarası zorunlu/, "T-03");
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "XYZ", kararTarihi: BUGUN, tutarKurus: 50000 }), /Geçersiz dayanak/, "dayanak türü");
  ok(await A.ihlalAyariKaydet({ cezaUstSinirKurus: 100000 }));
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "YONETIM_KARARI", kararTarihi: BUGUN, tutarKurus: 100001, uyariAtlaGerekce: "x gerekçe" }), /üst sınırı aşıyor/, "T-07");
  assert.equal(await db.tahakkuk.count({ where: { siteId, kalem: { kod: "CEZAI_SART" } } }), 0, "reddedilenler tahakkuk yazmadı");
  const u1 = ok(await A.uyariVer(k1.ihlalId));
  assert.ok(u1.metin.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"));
  assert.ok(!u1.metin.includes("Tanık Ayşe"), "uyarıda tanık adı yok");
  ok(await A.ihlalAyariKaydet({ cezaUstSinirKurus: null }));
  const lim = ok(await A.ihlalAyariKaydet({ cezaUstSinirKurus: 100000 })).ayar;
  assert.equal(lim.cezaUstSinirKurus, 100000);

  adim("4) T-01 ceza (dayanaksız) + bakiye: tazminat 0, tahakkuk+fiş; T-04 ikinci ceza yok");
  const c1 = ok(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "KURUL_KARARI", kararTarihi: BUGUN, kararNo: "KK-7", tutarKurus: 100000, gerekce: "tekrarlayan gürültü" }), "ceza1").sonuc;
  assert.match(c1.bilgiMetni, /İşbu ceza, idari para cezası niteliğinde değildir\./);
  assert.match(c1.bilgiMetni, /UYARI: Bilgi: Bu ceza yönetim planında açık bir dayanağa sahip değildir/);
  assert.equal(c1.kisaEtiket, "Dayanak yok; dava yolu açık, iptal edilebilir");
  assert.ok(GK.idariCezaTerimiSadeceSabitCumlede(c1.bildirimMetni) && c1.bildirimMetni.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"));
  assert.ok(c1.bildirimMetni.includes("bu tutara gecikme tazminatı uygulanmaz"));
  assert.deepEqual(c1.bildirimAlicilari, ["MALIK"], "varsayılan muhatap malik");
  assert.equal(c1.itirazSonTarih, H.gunEkle(BUGUN, 15));
  const th = await db.tahakkuk.findUniqueOrThrow({ where: { id: c1.tahakkukId }, include: { kalem: true } });
  assert.equal(th.kalem.kod, "CEZAI_SART"); assert.equal(th.kalem.ad, "Cezai şart (kural ihlali bedeli)"); assert.equal(th.tutarKurus, 100000);
  const fis = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, kaynakTur: "CezaKarari", kaynakId: c1.cezaId }, include: { satirlar: true } });
  assert.deepEqual(fis.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus]).sort(), [["120", 100000, 0], ["602", 0, 100000]]);
  const b1 = await bakiye(D2.kod);
  assert.equal(b1.kalemBakiyeleri.CEZAI_SART!.toplamKurus, 100000);
  assert.equal(b1.kalemBakiyeleri.CEZAI_SART!.tazminatKurus, 0);
  assert.equal(b1.borclar.find((b) => b.id === c1.tahakkukId)!.toplamTazminatTahakkuku, 0, "ceza tazminatsız");
  assert.equal(b1.borcBakiyesiKurus, base.borcBakiyesiKurus + 100000);
  assert.equal(b1.toplamTazminatTahakkukKurus, base.toplamTazminatTahakkukKurus, "toplam tazminat değişmedi");
  assert.equal(b1.alacakBakiyesiKurus, base.alacakBakiyesiKurus);
  red(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "YONETIM_KARARI", kararTarihi: BUGUN, tutarKurus: 5000 }), /ikinci ceza/, "T-04");
  assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "CezaKarari", kayitId: c1.cezaId, islem: "OLUSTUR" } })) === 1);
  kontrol("ceza aktif (D2)");

  adim("5) Foto: JPG kabul, uzantı/içerik uyumsuzu ret; sakin görünümünde foto/tanık yok (T-18)");
  const jpg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])], "kanit.jpg", { type: "image/jpeg" });
  const fd = new FormData(); fd.set("dosya", jpg);
  const f1 = ok(await A.ihlalFotoEkle(k1.ihlalId, fd), "foto");
  assert.equal(f1.fotoSayisi, 1);
  const fd2 = new FormData(); fd2.set("dosya", new File([new Uint8Array([1, 2, 3, 4])], "sahte.jpg"));
  red(await A.ihlalFotoEkle(k1.ihlalId, fd2), /uyuşmuyor/, "içerik");
  const fd3 = new FormData(); fd3.set("dosya", new File([new Uint8Array([0xff, 0xd8, 0xff])], "a.pdf"));
  red(await A.ihlalFotoEkle(k1.ihlalId, fd3), /JPG veya PNG/, "uzantı");
  const fo = ok(await A.ihlalFotoGetir(k1.ihlalId, f1.foto.id));
  assert.equal(Buffer.from(fo.base64, "base64")[0], 0xff);
  assert.ok(existsSync(join(tmp, "dosyalar", "ihlal-dosyalari", siteId)), "dosya sunucuda saklandı");
  const d = ok(await A.ihlalDetay(k1.ihlalId)).ihlal;
  assert.deepEqual(d.taniklar, ["Tanık Ayşe"]); assert.equal(d.fotolar.length, 1);
  const s2 = ok(await A.sakinIhlalListesi(D2.kod));
  assert.equal(s2.cezalar.length, 1);
  const json = JSON.stringify(s2);
  assert.ok(!/Tanık Ayşe|fotolar|kanit\.jpg|taniklar/.test(json), "sakine foto/tanık gitmez");
  assert.equal(s2.cezalar[0]!.tutarKurus, 100000);
  assert.equal(s2.cezalar[0]!.kisaEtiket, "Dayanak yok; dava yolu açık, iptal edilebilir");
  assert.ok(s2.cezalar[0]!.bilgiMetni.includes("yargı yolu") || s2.cezalar[0]!.bilgiMetni.includes("dava yolu açık"));
  assert.equal(s2.cezalar[0]!.itiraz.dugmeGorunur, true);
  const s3 = ok(await A.sakinIhlalListesi(D3.kod));
  assert.equal(s3.cezalar.length, 0, "T-18: başka daire kaydı görünmez");
  const s404 = await A.sakinIhlalListesi("ZZ-999");
  assert.ok(!s404.ok && s404.durum === 404);

  adim("6) İtiraz (sakin portalı) -> T-12 aktarım pasif -> iptal = ters kayıt -> bakiye eski");
  const sk = ok(await A.sakinItirazEt(D2.kod, c1.cezaId, "Ben evde değildim"));
  assert.equal((await db.cezaKarari.findUniqueOrThrow({ where: { id: c1.cezaId } })).durum, "ITIRAZLI");
  red(await A.sakinItirazEt(D2.kod, c1.cezaId, "tekrar"), /zaten açık/, "çift itiraz");
  red(await A.sakinItirazEt(D3.kod, c1.cezaId, "başkasının cezası"), /bulunamadı/, "başka daire itirazı");
  red(await A.sakinItirazEt(D2.kod, c1.cezaId, "x"), /en az 3/, "kısa gerekçe");
  assert.ok(sk.adimId);
  red(await A.hukukaAktar(c1.cezaId), /İtiraz açıkken/, "T-12");
  assert.equal(ok(await A.sakinIhlalListesi(D2.kod)).cezalar[0]!.itiraz.acik, true);
  red(await A.cezaSonuclandir(c1.cezaId, { sonuc: "IPTAL", gerekce: "" }), /zorunlu|en az/, "gerekçesiz iptal");
  const iptal = ok(await A.cezaSonuclandir(c1.cezaId, { sonuc: "IPTAL", gerekce: "Tutanak eksik; itiraz haklı" }), "iptal").sonuc;
  assert.ok(iptal.tersFisNo && iptal.tersFisNo > 0);
  assert.match(iptal.cevapMetni ?? "", /ters kayıtla iptal edilmiştir/);
  const b2 = await bakiye(D2.kod);
  assert.equal(b2.borcBakiyesiKurus, base.borcBakiyesiKurus, "bakiye eski hâlinde (borç)");
  assert.equal(b2.alacakBakiyesiKurus, base.alacakBakiyesiKurus, "bakiye eski hâlinde (alacak)");
  assert.equal(b2.toplamTazminatTahakkukKurus, base.toplamTazminatTahakkukKurus);
  assert.equal(b2.kalemBakiyeleri.CEZAI_SART, undefined);
  assert.equal((await db.tahakkuk.findUniqueOrThrow({ where: { id: c1.tahakkukId } })).durum, "IPTAL", "kayıt silinmedi, IPTAL");
  assert.equal(await db.cezaKarari.count({ where: { id: c1.cezaId } }), 1);
  assert.equal((await db.yevmiyeFis.findFirstOrThrow({ where: { id: fis.id } })).durum, "TERS_EDILDI");
  assert.equal(await db.yevmiyeFis.count({ where: { siteId, tur: "TERS", tersiOlanFisId: fis.id } }), 1, "ters fiş");
  assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "CezaKarari", kayitId: c1.cezaId, islem: "IPTAL" } })) === 1);
  assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "Tahakkuk", kayitId: c1.tahakkukId, islem: "IPTAL" } })) === 1);
  assert.equal(ok(await A.sakinIhlalListesi(D2.kod)).cezalar[0]!.durum, "IPTAL");
  red(await A.cezaSonuclandir(c1.cezaId, { sonuc: "IPTAL", gerekce: "tekrar" }), /zaten iptal/, "çift iptal");
  kontrol("ceza iptal (D2)");

  adim("7) T-05 iptal sonrası yeniden karar; kesinleştirme kuralları; hukuka aktarım");
  const c2 = ok(await A.cezaKes({ ihlalId: k1.ihlalId, dayanakTuru: "YP_MADDESI", ypMadde: "12", kararTarihi: BUGUN, tutarKurus: 30000 }), "T-05").sonuc;
  assert.match(c2.bilgiMetni, /Yönetim Planı'nın 12 maddesi uyarınca/);
  assert.equal(c2.kisaEtiket, "Yargı yolu açık");
  assert.ok(!c2.bilgiMetni.includes("açık bir dayanağa sahip değildir"));
  red(await A.hukukaAktar(c2.cezaId), /kesinleşmiş/, "aktarım kesinleşmeden");
  red(await A.cezaSonuclandir(c2.cezaId, { sonuc: "KESINLESTI", gerekce: "süre doldu" }), /süresi dolmadı/, "süre dolmadan kesinleşme");
  ok(await A.itirazKaydet(c2.cezaId, { gerekce: "Plan maddesi uygulanmaz" }), "yönetici adına itiraz");
  const kes = ok(await A.cezaSonuclandir(c2.cezaId, { sonuc: "KESINLESTI", gerekce: "Plan maddesi açıktır; itiraz reddedildi" }), "kesinleşti").sonuc;
  assert.match(kes.cevapMetni ?? "", /kesinleşmiştir/);
  assert.match(kes.cevapMetni ?? "", /Yargı yolu|yargı yolu/);
  assert.equal((await db.ihlalKaydi.findUniqueOrThrow({ where: { id: k1.ihlalId } })).durum, "KAPANDI");
  red(await A.itirazKaydet(c2.cezaId, { gerekce: "geç kaldım" }), /Kesinleşmiş karara/, "kesin karara itiraz");
  const ak = ok(await A.hukukaAktar(c2.cezaId, { not: "Avukata iletildi (demo)" }), "aktar");
  const hd = await db.hukukDosyasi.findUniqueOrThrow({ where: { id: ak.dosyaId } });
  assert.equal(hd.tur, "ICRA_HAZIRLIK"); assert.ok(hd.not?.includes("taslak"));
  assert.equal(JSON.parse(hd.borcAnlik).genelToplamKurus, 30000);
  assert.equal((hd as { konu?: string }).konu, "CEZA");
  red(await A.hukukaAktar(c2.cezaId), /açık ceza hukuk dosyası/, "ikinci aktarım");
  {
    // ceza dosyası aidat hukuk akışını etkilemez: daire listesi işareti yok, ceza haritasında var
    const hk = await import("../apps/web/src/lib/veri/hukuk");
    assert.equal([...(await hk.daireHukukDurumlari()).values()].some((v) => v.dosyaId === ak.dosyaId), false, "ceza dosyası aidat hukuk işareti vermemeli");
    assert.equal([...(await hk.daireCezaHukukDurumlari()).values()].some((v) => v.dosyaId === ak.dosyaId), true, "ceza hukuk bilgisi dönmeli");
    const bd = await db.hukukDosyasi.count({ where: { siteId: hd.siteId, daireId: hd.daireId, konu: "AIDAT", durum: "AKTIF", tur: { not: "KAPANDI" } } });
    assert.equal(bd, 0, "aynı dairede aidat dosyası açılmamış; aidat ihtarı engellenmez");
    const ih = await hk.topluIhtarOlustur([D2.kod], { tarih: BUGUN });
    assert.ok(!JSON.stringify(ih).includes("Açık hukuk dosyası var"), "ceza aktarımı sonrası aidat ihtarı engellenmemeli: " + JSON.stringify(ih).slice(0, 300));
  }
  {
    const ykIhlal = (ok(await A.ihlalKaydet({ daireKod: D2.kod, tur: "EVCIL_HAYVAN", tarih: BUGUN, yer: "Otopark", aciklama: "YOK dayanak denemesi", ihlalEden: "MALIK" }), "ihlalYOK")).ihlalId;
    const yk = ok(await A.cezaKes({ ihlalId: ykIhlal, dayanakTuru: "YOK", kararTarihi: "", tutarKurus: 1000, uyariAtlaGerekce: "dayanak YOK metin testi" }), "YOK ceza").sonuc;
    assert.match(yk.bilgiMetni, /tarihli yönetim kararıyla/);
    assert.match(yk.bilgiMetni, /UYARI: Bilgi: Bu ceza yönetim planında açık bir dayanağa sahip değildir; karara karşı dava yolu açık/);
    assert.ok(yk.bilgiMetni.includes(BUGUN.split("-").reverse().join(".") + " tarihli yönetim kararıyla"), "karar tarihi yoksa kesim tarihi");
    ok(await A.cezaSonuclandir(yk.cezaId, { sonuc: "IPTAL", gerekce: "YOK metin testi temizliği" }), "YOK ceza iptal (demo rakamlarını bozmasın)");
  }
  red(await A.ihlalIptalEt(k1.ihlalId, "yanlış kayıt"), /Geçerli bir ceza var/, "cezalı ihlal iptali");

  adim("8) T-11 kiracı muhatap (kiracı carisine tahakkuk, malike de bildirim); kiracısız dairede ret");
  const k2 = ok(await A.ihlalKaydet({ daireKod: D2.kod, tur: "EVCIL_HAYVAN", tarih: BUGUN, yer: "Çocuk parkı", aciklama: "tasmasız köpek", ihlalEden: "KIRACI" }), "ihlal2");
  ok(await A.uyariVer(k2.ihlalId));
  ok(await A.ihtarVer(k2.ihlalId, { sureGun: 7, yontem: "taahhütlü mektup" }));
  const c3 = ok(await A.cezaKes({ ihlalId: k2.ihlalId, dayanakTuru: "YONETIM_KARARI", kararTarihi: BUGUN, tutarKurus: 20000, muhatap: "KIRACI" }), "kiracı ceza").sonuc;
  assert.deepEqual(c3.bildirimAlicilari, ["KIRACI", "MALIK"]);
  const t3 = await db.tahakkuk.findUniqueOrThrow({ where: { id: c3.tahakkukId } });
  const kiraciCari = cariler.find((c) => c.daireId === D2.id && c.tur === "UYE_KIRACI")!;
  assert.equal(t3.cariId, kiraciCari.id, "tahakkuk kiracı carisinde");
  assert.equal((await db.cezaKarari.findUniqueOrThrow({ where: { id: c3.cezaId } })).muhatap, "KIRACI");
  const k3 = ok(await A.ihlalKaydet({ daireKod: D3.kod, tur: "OTOPARK", tarih: BUGUN, yer: "Yangın yolu", aciklama: "araç park" }));
  ok(await A.uyariVer(k3.ihlalId));
  red(await A.cezaKes({ ihlalId: k3.ihlalId, dayanakTuru: "YONETIM_KARARI", kararTarihi: BUGUN, tutarKurus: 10000, muhatap: "KIRACI" }), /kiracı carisi yok/, "kiracısız");
  const c3b = ok(await A.cezaKes({ ihlalId: k3.ihlalId, dayanakTuru: "YONETIM_KARARI", kararTarihi: BUGUN, tutarKurus: 10000 }), "varsayılan malik").sonuc;
  assert.deepEqual(c3b.bildirimAlicilari, ["MALIK"]);
  ok(await A.cezaSonuclandir(c3b.cezaId, { sonuc: "IPTAL", gerekce: "Yanlış daire" }));
  ok(await A.ihlalIptalEt(k3.ihlalId, "Yanlış daire kaydı"));
  assert.equal((await db.ihlalKaydi.findUniqueOrThrow({ where: { id: k3.ihlalId } })).durum, "IPTAL", "ihlal silinmedi, IPTAL");
  red(await A.uyariVer(k3.ihlalId), /açık değil/, "iptal ihlale uyarı");

  adim("9) Uyarı atlama gerekçeyle: kabul + DenetimIzi (T-15)");
  const k4 = ok(await A.ihlalKaydet({ daireKod: D3.kod, tur: "CEPHE_BALKON", tarih: BUGUN, yer: "Balkon", aciklama: "izinsiz kapatma" }));
  const c4 = ok(await A.cezaKes({ ihlalId: k4.ihlalId, dayanakTuru: "KURUL_KARARI", kararTarihi: BUGUN, tutarKurus: 15000, uyariAtlaGerekce: "Güvenlik riski; ilk ihlalde de uygulanır" }), "atlama").sonuc;
  assert.equal(c4.uyariAtlandi, true);
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "IhlalKaydi", kayitId: k4.ihlalId, islem: "UYARI_ATLA" } }), 1);
  ok(await A.cezaSonuclandir(c4.cezaId, { sonuc: "IPTAL", gerekce: "Test temizliği" }));

  adim("10) Mahsupta en son: aidat kapanır, ceza açık kalır; mahsuplu ceza iptal edilemez");
  const k5 = ok(await A.ihlalKaydet({ daireKod: D1.kod, tur: "COP_CEVRE", tarih: BUGUN, yer: "Çöp odası", aciklama: "çöp bırakma" }));
  ok(await A.uyariVer(k5.ihlalId));
  const b0 = await bakiye(D1.kod);
  assert.ok(b0.borcBakiyesiKurus > 0, "D1 borçlu olmalı");
  const c5 = ok(await A.cezaKes({ ihlalId: k5.ihlalId, dayanakTuru: "KURUL_KARARI", kararTarihi: BUGUN, tutarKurus: 50000 }), "D1 ceza").sonuc;
  const odeme = b0.borcBakiyesiKurus + 10000; // eski borç + tazminat tam, ceza için 100,00 TL fazla
  ok(await TA.tahsilatKaydet({ daireKod: D1.kod, tutarKurus: odeme, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" }), "tahsilat");
  // ONAY-63: kesinleşmemiş ceza avanstan otomatik düşmez; ceza açık, avans aynen
  const b4 = await bakiye(D1.kod);
  assert.equal(b4.kalemBakiyeleri.CEZAI_SART!.toplamKurus, 50000, "ONAY-63: ceza açık (500)");
  assert.equal(b4.alacakBakiyesiKurus, 10000, "ONAY-63: avans aynen kalır (100)");
  assert.equal(b4.borcBakiyesiKurus, 50000);
  kontrol("avans + bekleyen ceza (D1)");
  // kesinleşince avans cezaya mahsup edilir
  ok(await A.itirazKaydet(c5.cezaId, { gerekce: "Test itirazı" }), "itiraz");
  ok(await A.cezaSonuclandir(c5.cezaId, { sonuc: "KESINLESTI", gerekce: "İtiraz reddedildi; test" }), "kesinleşti");
  const b5 = await bakiye(D1.kod);
  assert.equal(b5.kalemBakiyeleri.CEZAI_SART!.toplamKurus, 40000, "kesinleşince avans düştü: 500 - 100 = 400");
  assert.equal(b5.borcBakiyesiKurus, 40000, "diğer kalemlerin hepsi kapandı");
  assert.equal(b5.borclar.find((b) => b.id === c5.tahakkukId)!.toplamTazminatTahakkuku, 0);
  assert.equal(b5.alacakBakiyesiKurus, 0);
  red(await A.cezaSonuclandir(c5.cezaId, { sonuc: "IPTAL", gerekce: "Test" }), /mahsup edilmiş/, "mahsuplu iptal");
  const k6 = ok(await A.ihlalKaydet({ daireKod: D1.kod, tur: "GURULTU", tarih: BUGUN, yer: "Çatı", aciklama: "parti" }));
  assert.ok(k6.tutanakNo);
  kontrol("mahsup (D1)");

  adim("11) Belgeler: 7 şablon TASLAK başlıklı; R-13; liste/detay");
  for (const tur of ["UYARI", "IHTAR", "CEZA_BILDIRIMI", "ITIRAZ_KABUL", "ITIRAZ_RET", "TUTANAK", "BASVURU"] as const) {
    const r = ok(await A.ihlalBelgeUret(k1.ihlalId, tur, { gerekce: "deneme gerekçe", kurum: "Zabıta Müdürlüğü", cezaId: c2.cezaId }), tur).belge;
    assert.ok(r.metin.startsWith("TASLAK — AVUKAT ONAYI BEKLİYOR"), tur);
    assert.ok(GK.idariCezaTerimiSadeceSabitCumlede(r.metin), `${tur}: idari para cezası terimi`);
    assert.ok(r.indirUrl.startsWith("/api/ihlal/belge?"));
  }
  const ceza2Belge = ok(await A.ihlalBelgeUret(k1.ihlalId, "CEZA_BILDIRIMI", { cezaId: c2.cezaId })).belge.metin;
  assert.ok(ceza2Belge.includes("Yönetim Planı'nın 12 maddesi"));
  const docx = await (await import("../apps/web/src/lib/veri/ihlal")).ihlalBelgeDocx(k1.ihlalId, "UYARI");
  assert.ok(docx.buffer.subarray(0, 2).toString() === "PK" && docx.buffer.length > 1000, "docx üretildi");
  const l = ok(await A.ihlalListele());
  assert.ok(l.ihlaller.length >= 5 && l.ayar.ihlalModulu);
  assert.equal(ok(await A.ihlalListele({ daireKod: D3.kod })).ihlaller.every((x) => x.daireKod === D3.kod), true);
  const dt = ok(await A.ihlalDetay(k2.ihlalId)).ihlal;
  assert.equal(dt.adimlar.filter((x) => x.tur === "IHTAR")[0]!.sureGun, 7);
  assert.equal(dt.izin.cezaKesilebilir, false, "aktif cezası var");
  red(await A.ihlalDetay("yok"), /bulunamadı/, "olmayan ihlal");

  adim("12) Son kontroller");
  assert.equal(await db.tahakkuk.count({ where: { siteId, kalem: { kod: "CEZAI_SART" }, durum: "AKTIF" } }), 3, "aktif ceza tahakkukları: c2, c3, c5");
  const kodBilgi = await kodDb(D2.id); assert.equal(kodBilgi, D2.kod);
  kontrol("son");

  console.log("\nKI-1 duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
