// HR-1 duman testi: kullaniciHareketleri (fark, MASKE YOK/şifre gizli, kapsam TUM/KENDI, filtre, site izolasyonu, Excel, kayit.iptal). Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/hr1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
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
    }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-hr1-")), "hr1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const P = await import("../apps/web/src/lib/yetki-paket");
  const H = await import("../apps/web/src/lib/veri/kullanici-hareket");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;

  const kullaniciKur = async (ad: string, telefon: string, rol: "KULLANICI" | "DENETCI") => {
    const u = await db.kullanici.create({ data: { ad, telefon, roller: { create: { siteId, rol } } } });
    return u;
  };
  const girisYap = async (kid: string) => {
    const u = await db.kullanici.findUniqueOrThrow({ where: { id: kid }, include: { roller: true } });
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: u.ad, e: Date.now() + 3_600_000, r: u.roller.map((r) => ({ s: r.siteId, r: r.rol as never })) }));
    kavanoz.set(IM.SITE_COOKIE, siteId);
  };

  adim("0) izin anahtarı paketleri");
  assert.ok(P.IZINLER.includes("rapor.hareket"));
  assert.ok(P.etkinIzinler(["YONETICI"]).has("rapor.hareket") && P.etkinIzinler(["DENETCI"]).has("rapor.hareket"));
  for (const r of ["KULLANICI", "KURUL_UYESI", "SAKIN"] as const) assert.ok(!P.etkinIzinler([r]).has("rapor.hareket"), r);

  adim("1) saf fark hesabı (maske yok, şifre gizli)");
  const f = H.farkHesapla(
    JSON.stringify({ tutarKurus: 125000, vade: "2026-12-20", ayni: 1, telefon: "05551234512", sifreOzeti: "abc123HASH", eposta: "ali@ornek.com", aktif: true }),
    JSON.stringify({ tutarKurus: 130050, vade: "2026-12-20", ayni: 1, telefon: "05559876599", sifreOzeti: "zzz999HASH", eposta: "veli@ornek.com", aktif: false }),
  );
  assert.deepEqual(f.map((x) => x.alan).sort(), ["Aktif", "E-posta", "Sifre ozeti".replace("Sifre ozeti", f.find((x) => /ifre|zet/i.test(x.alan))!.alan), "Telefon", "Tutar"].sort());
  const tutar = f.find((x) => x.alan === "Tutar")!;
  assert.equal(tutar.onceki, "1.250,00 ₺"); assert.equal(tutar.sonraki, "1.300,50 ₺");
  assert.equal(f.find((x) => x.alan === "Telefon")!.sonraki, "05559876599", "telefon maskesiz");
  assert.equal(f.find((x) => x.alan === "E-posta")!.sonraki, "veli@ornek.com", "e-posta maskesiz");
  const tum = JSON.stringify(f);
  assert.ok(!/HASH|abc123|zzz999/.test(tum), `şifre/özet sızmamalı: ${tum}`);
  assert.equal(f.find((x) => /ifre|zet/i.test(x.alan))!.sonraki, "değişti");
  assert.deepEqual(H.farkHesapla(JSON.stringify({ a: 1 }), JSON.stringify({ a: 1 })), []);
  const ol = H.farkHesapla(null, JSON.stringify({ tedarikci: "Test Ltd", vade: "2026-12-20" }));
  assert.deepEqual(ol.map((x) => [x.alan, x.onceki, x.sonraki]), [["Tedarikçi", "—", "Test Ltd"], ["Vade", "—", "20.12.2026"]]);
  assert.equal(H.istanbulZaman(new Date("2026-12-10T21:30:00Z")), "11.12.2026 00:30", "UTC+3, gece yarısı sonrası");

  adim("2) veri hazırla");
  const yon = await db.kullanici.create({ data: { ad: "Hasan Yönetici", telefon: "05550000901", roller: { create: { siteId, rol: "YONETICI" } } } });
  const den = await kullaniciKur("Deniz Denetçi", "05550000902", "DENETCI");
  const kul = await kullaniciKur("Kemal Kullanıcı", "05550000903", "KULLANICI");
  const gider = await db.gider.create({ data: { siteId, kalemId: (await db.kalem.findFirstOrThrow({ where: { siteId } })).id, tedarikci: "HR1 Su İdaresi", donem: "2026-12", tutarKurus: 99900, belgeNo: "HR1-1", durum: "ONAYLI" } });
  const t0 = new Date("2026-12-01T09:00:00Z");
  const iz = (o: Record<string, unknown>) => db.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: gider.id, islem: "OLUSTUR", ...o } as never });
  await iz({ kullanici: "Hasan Yönetici", kullaniciId: yon.id, zaman: t0, sonraki: JSON.stringify({ tutarKurus: 99900 }), neden: "ilk kayıt" });
  await iz({ kullanici: "Hasan Yönetici", kullaniciId: yon.id, islem: "DUZELT", zaman: new Date("2026-12-05T10:00:00Z"), onceki: JSON.stringify({ tutarKurus: 99900 }), sonraki: JSON.stringify({ tutarKurus: 109900 }), neden: "tutar düzeltildi" });
  await db.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: kul.id, kullanici: "Hasan Yönetici", kullaniciId: yon.id, islem: "SIFRE_BELIRLENDI", zaman: new Date("2026-12-06T10:00:00Z"), sonraki: JSON.stringify({ sifreOzeti: "GIZLIHASH", sifreTuzu: "GIZLITUZ", telefon: "05550000903" }), neden: "şifre" } });
  await db.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: gider.id, kullanici: "Kemal Kullanıcı", kullaniciId: kul.id, islem: "IPTAL", zaman: new Date("2026-12-08T10:00:00Z"), onceki: JSON.stringify({ durum: "ONAYLI" }), sonraki: JSON.stringify({ durum: "IPTAL" }), neden: "yanlış kayıt" } });
  const diger = await db.site.create({ data: { ad: "Başka Site HR1" } });
  await db.denetimIzi.create({ data: { siteId: diger.id, tablo: "Gider", kayitId: "baska", kullanici: "Yabancı", islem: "OLUSTUR", sonraki: JSON.stringify({ tutarKurus: 1 }), neden: "BASKA-SITE-IZI" } });

  adim("3) kapsam: KULLANICI yalnız kendi hareketi (hata yok), DENETCI/YONETICI tümü");
  await girisYap(kul.id);
  const rk = await H.kullaniciHareketleri({ sayfaBoyu: 100 });
  assert.equal(rk.kapsam, "KENDI");
  assert.ok(rk.satirlar.length >= 1 && rk.satirlar.every((s) => s.kullaniciAd === "Kemal Kullanıcı"), "yalnız kendi satırları");
  const rkZorla = await H.kullaniciHareketleri({ sayfaBoyu: 100, kullaniciId: yon.id }); // başkasını istese de kendisi
  assert.ok(rkZorla.satirlar.every((s) => s.kullaniciAd === "Kemal Kullanıcı"), "kullanıcı filtresi zorla kendisi");
  assert.ok(rk.kullanicilar.every((k) => k.id === kul.id));
  assert.ok((await H.kullaniciHareketleriExcel({})).icerik.length > 500, "KENDI kapsamında Excel de çalışır");
  await girisYap(den.id);
  const r0 = await H.kullaniciHareketleri({ sayfaBoyu: 100 });
  assert.equal(r0.kapsam, "TUM");
  assert.ok(r0.toplam >= 4);
  await girisYap(yon.id);
  const PEN = { baslangic: "2026-12-01", bitis: "2026-12-08" }; // seed izleri bugünün tarihli; test satırları bu pencerede
  const r = await H.kullaniciHareketleri({ ...PEN, sayfaBoyu: 100 });
  assert.equal(r.satirlar.length, 4);

  adim("4) sıralama, etiket, fark, site izolasyonu");
  const zamanlar = r.satirlar.map((s) => s.zaman);
  assert.deepEqual(zamanlar, [...zamanlar].sort().reverse(), "en yeni önce");
  assert.ok(!r.satirlar.some((s) => s.neden === "BASKA-SITE-IZI"), "başka site izi görünmez");
  const duz = r.satirlar.find((s) => s.islem === "DUZELT" && s.neden === "tutar düzeltildi")!;
  assert.equal(duz.islemEtiket, "Düzeltti"); assert.equal(duz.kullaniciAd, "Hasan Yönetici");
  assert.equal(duz.kayitEtiket, "Gider HR1 Su İdaresi HR1-1 999,00 ₺");
  assert.deepEqual(duz.degisiklikler, [{ alan: "Tutar", onceki: "999,00 ₺", sonraki: "1.099,00 ₺" }]);
  assert.equal(duz.zamanMetni, "05.12.2026 13:00");
  assert.equal(r.satirlar.find((s) => s.islem === "IPTAL")!.islemEtiket, "İptal etti/Sildi");
  const sf = r.satirlar.find((s) => s.islem === "SIFRE_BELIRLENDI")!;
  assert.ok(!/GIZLI/.test(JSON.stringify(sf)), `şifre/özet/tuz sızmamalı: ${JSON.stringify(sf)}`);
  assert.ok(sf.degisiklikler.some((d) => d.alan === "Telefon" && d.sonraki === "05550000903"), "telefon maskesiz");
  assert.equal(r.kapsam, "TUM");
  assert.ok(sf.degisiklikler.some((d) => d.sonraki === "değişti"));
  assert.ok(r.kullanicilar.some((k) => k.id === yon.id) && r.tablolar.some((t) => t.kod === "Gider" && t.etiket === "Gider"));

  // HR-2v: kayıt bağlantısı + özet sayıları
  assert.equal(duz.baglanti, `/giderler?id=${gider.id}`, "Gider bağlantısı");
  assert.equal(sf.baglanti, undefined, "bağlantısı olmayan tabloda alan yok");
  assert.equal(r.ozet.toplam, 4);
  assert.deepEqual(r.ozet.kullaniciBasi.reduce((t, x) => t + x.sayi, 0), r.toplam, "kullanıcı başı toplamı = toplam");
  assert.ok(r.ozet.kullaniciBasi.some((k) => k.ad === "Hasan Yönetici") && r.ozet.islemBasi.some((x) => x.etiket === "Düzeltti" && x.sayi === 1));
  assert.equal(r.ozet.islemBasi.reduce((t, x) => t + x.sayi, 0), r.toplam);
  const oz2 = await H.kullaniciHareketleri({ ...PEN, tablo: "Kullanici", sayfaBoyu: 1 });
  assert.equal(oz2.ozet.toplam, 1, "özet filtreye göre"); assert.equal(oz2.ozet.islemBasi[0]!.etiket, "Şifre belirledi");

  adim("5) filtreler + sayfalama");
  assert.ok((await H.kullaniciHareketleri({ ...PEN, kullaniciId: kul.id })).satirlar.every((s) => s.kullaniciAd === "Kemal Kullanıcı"));
  const gd = await H.kullaniciHareketleri({ ...PEN, tablo: "Kullanici" }); assert.equal(gd.toplam, 1);
  assert.equal((await H.kullaniciHareketleri({ ...PEN, islem: "IPTAL" })).toplam, 1);
  const aralik = await H.kullaniciHareketleri({ baslangic: "2026-12-05", bitis: "2026-12-06" }); assert.equal(aralik.toplam, 2);
  assert.equal((await H.kullaniciHareketleri({ baslangic: "2026-12-06", bitis: "2026-12-06" })).toplam, 1, "gün sınırı İstanbul");
  const s1 = await H.kullaniciHareketleri({ ...PEN, sayfa: 1, sayfaBoyu: 2 }), s2 = await H.kullaniciHareketleri({ ...PEN, sayfa: 2, sayfaBoyu: 2 });
  assert.equal(s1.satirlar.length, 2); assert.notEqual(s1.satirlar[0]!.id, s2.satirlar[0]!.id);
  assert.equal(s1.toplam, r.toplam);

  adim("6) Excel");
  const x = await H.kullaniciHareketleriExcel({ ...PEN, tablo: "Gider" });
  assert.ok(x.icerik.length > 1000 && x.dosyaAdi.endsWith(".xlsx") && !x.kesildi);
  adim("7) kayit.iptal: YONETICI açık; KULLANICI/DENETCI kapalı; VER ile çalışır");
  assert.ok(P.IZINLER.includes("kayit.iptal") && !P.YALNIZ_YONETICI.includes("kayit.iptal"));
  assert.ok(P.etkinIzinler(["YONETICI"]).has("kayit.iptal"));
  for (const rl of ["KULLANICI", "DENETCI", "KURUL_UYESI", "SAKIN"] as const) assert.ok(!P.etkinIzinler([rl]).has("kayit.iptal"), rl);
  assert.ok(P.etkinIzinler(["KULLANICI"], [{ izin: "kayit.iptal", islem: "VER", tarih: new Date() }]).has("kayit.iptal"), "VER ile verilir");
  const KY = await import("../apps/web/src/lib/veri/kullanici-yonetim");
  const GA = await import("../apps/web/src/lib/veri/gider-actions");
  await girisYap(kul.id);
  const red1 = await GA.giderOdemeIptal("yok", "deneme");
  assert.ok(!red1.ok && /izniniz yok/.test(red1.hata), "izinsiz KULLANICI iptal edemez");
  await girisYap(yon.id);
  await KY.kullaniciIzinDegistir(kul.id, "kayit.iptal", "VER");
  await girisYap(kul.id);
  const red2 = await GA.giderOdemeIptal("yok", "deneme");
  assert.ok(!red2.ok && !/izniniz yok|yetkiniz yok/.test(red2.hata), `izin verildi; yetki duvarı geçilmeli: ${!red2.ok ? red2.hata : ""}`);
  await girisYap(yon.id);
  await assert.rejects(() => KY.kullaniciIzinDegistir(kul.id, "duzeltme.karar", "VER"), /yalnız yöneticide/);

  adim("8) İZ-1: ekstre içe aktarma, askıya alma, kişi oluşturma, Excel aktarımı hareket raporunda okunur");
  await girisYap(yon.id);
  const BA = await import("../apps/web/src/lib/veri/banka");
  const csv = "tarih;aciklama;tutar;bakiye\n01.12.2026;IZ1 TEST A-1 AIDAT;1000,00;5000,00\n02.12.2026;IZ1 TEST A-2 AIDAT;2000,00;7000,00\n";
  const e1 = await BA.ekstreIceAktar(csv);
  assert.equal(e1.eklenen, 2);
  const ekstreIz = await db.denetimIzi.findMany({ where: { siteId, tablo: "BankaHareket", islem: "OLUSTUR", neden: { contains: "2 hareket içe aktarıldı" } } });
  assert.equal(ekstreIz.length, 1, "tek özet iz (satır başına değil)");
  assert.equal(ekstreIz[0]!.kullaniciId, yon.id, "iz oturumdaki kullanıcıya bağlanır");
  const e2 = await BA.ekstreIceAktar(csv); // aynı dosya: iz yok
  assert.equal(e2.eklenen, 0);
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "BankaHareket", neden: { contains: "içe aktarıldı" } } }), 1, "tekrar yüklemede yeni iz yok");
  const DA = await import("../apps/web/src/lib/veri/daire-actions");
  const daire = await db.daire.findFirstOrThrow({ where: { siteId } });
  const kr = await DA.daireMalikEkle({ daireId: daire.id, yeniKisi: { ad: "İzTest", soyad: "Kişi", telefon: "05550000999" }, baslangic: "2026-12-01" });
  assert.ok(kr.ok, JSON.stringify(kr));
  const kisiIz = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Kisi", islem: "OLUSTUR" } });
  assert.equal(kisiIz.kullaniciId, yon.id);
  assert.match(kisiIz.sonraki ?? "", /İzTest Kişi/);
  // Excel aktarımı özeti (AktarimKaydi biçiminde iz)
  const bos = { blok: [], daire: [], kisi: [], daireKisi: [], cari: [], fis: [], banka: [] };
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `x${i}`);
  await db.denetimIzi.create({ data: { siteId, tablo: "Aktarim", kayitId: "aktarim-1", islem: "OLUSTUR", kullanici: "Hasan Yönetici", kullaniciId: yon.id, neden: "Excel aktarımı: Daire/malik (liste.xlsx)", sonraki: JSON.stringify({ tur: "DAIRE_MALIK", dosyaAdi: "liste.xlsx", eklenen: { ...bos, daire: ids(48), kisi: ids(62) }, guncellenen: { daire: [], cari: [] }, sayilar: { eklenen: 110, guncellenen: 0, atlanan: 0, hatali: 0 } }) } });
  assert.equal(H.aktarimOzetMetni(JSON.stringify({ eklenen: { ...bos, daire: ids(48), kisi: ids(62) } })), "48 daire, 62 kişi eklendi");
  const rr = await H.kullaniciHareketleri({ tablo: "Aktarim", sayfaBoyu: 50 });
  const ak = rr.satirlar.find((x) => x.kayitEtiket.startsWith("Excel aktarımı"))!;
  assert.ok(ak && ak.kayitEtiket.includes("48 daire, 62 kişi eklendi"), JSON.stringify(ak));
  assert.ok(ak.degisiklikler.some((d) => d.sonraki === "48 daire, 62 kişi eklendi"));
  const rb = await H.kullaniciHareketleri({ tablo: "BankaHareket", sayfaBoyu: 50 });
  assert.ok(rb.satirlar.some((x) => /2 hareket içe aktarıldı/.test(x.neden ?? "")));
  const rKisi = await H.kullaniciHareketleri({ tablo: "Kisi", sayfaBoyu: 50 });
  assert.ok(rKisi.satirlar.some((x) => x.kayitEtiket.includes("İzTest Kişi")), "kişi izi okunur (maskesiz)");
  assert.ok(rKisi.satirlar.some((x) => x.baglanti === `/daireler?kisi=${kisiIz.kayitId}`), "Kişi bağlantısı");
  const dk = (await H.kullaniciHareketleri({ tablo: "DaireKisi", sayfaBoyu: 50 })).satirlar;
  assert.ok(dk.length >= 1 && dk.every((x) => /^\/daireler\?daire=[A-Z]+-\d+$/.test(x.baglanti ?? "")), `DaireKisi → daire bağlantısı: ${JSON.stringify(dk.map((x) => x.baglanti))}`);
  // Ödeme/Makbuz/Tahakkuk/Daire bağlantıları: ödeme + makbuz + tahakkuk kaydı oluştur
  const dRec = await db.daire.findFirstOrThrow({ where: { siteId }, include: { blok: true } });
  const kod = `${dRec.blok.ad.replace(/ Blok$/i, "")}-${dRec.no}`;
  await db.denetimIzi.create({ data: { siteId, tablo: "Daire", kayitId: dRec.id, islem: "DUZELT", kullanici: "Hasan Yönetici", kullaniciId: yon.id, sonraki: JSON.stringify({ m2: 90 }), neden: "bağlantı testi" } });
  const rd = await H.kullaniciHareketleri({ tablo: "Daire", sayfaBoyu: 50 });
  assert.ok(rd.satirlar.some((x) => x.baglanti === `/daireler?daire=${kod}`), "Daire bağlantısı");
  const tah = await db.tahakkuk.findFirst({ where: { siteId } });
  if (tah) {
    await db.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: tah.id, islem: "IPTAL", kullanici: "Hasan Yönetici", kullaniciId: yon.id, neden: "bağlantı testi" } });
    const th = await db.tahakkuk.findUniqueOrThrow({ where: { id: tah.id }, include: { daire: { include: { blok: true } } } });
    assert.ok((await H.kullaniciHareketleri({ tablo: "Tahakkuk", sayfaBoyu: 50 })).satirlar.some((x) => x.baglanti === `/bakiye/${th.daire.blok.ad.replace(/ Blok$/i, "")}-${th.daire.no}`), "Tahakkuk bağlantısı");
  }
  const mk = await db.makbuz.findFirst({ where: { siteId } });
  if (mk) {
    await db.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: mk.odemeId, islem: "OLUSTUR", kullanici: "Hasan Yönetici", kullaniciId: yon.id, neden: "bağlantı testi" } });
    assert.ok((await H.kullaniciHareketleri({ tablo: "Odeme", sayfaBoyu: 50 })).satirlar.some((x) => x.baglanti === `/makbuz/${mk.yil}-${String(mk.no).padStart(6, "0")}`), "Ödeme → makbuz bağlantısı");
  }

  console.log("\nTAMAM: hr1-duman");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
