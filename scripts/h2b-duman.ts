// V3-H2b duman testi: KVKK kayıtları (okundu sürümü, rıza append-only, başvuru 30 gün). Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/h2b-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-h2b-"));
const dbDosya = join(gecici, "h2b.db");
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}` } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  const { db } = await import("../apps/web/src/lib/db");
  const S = await import("../apps/web/src/lib/veri/kvkk");
  const A = await import("../apps/web/src/lib/veri/kvkk-actions");
  const { sonTarihHesapla, kalanGun } = await import("../apps/web/src/lib/kvkk-sabit");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const hataBekle = async (p: Promise<unknown>, parca: string) => { await assert.rejects(p, (e: Error) => { assert.ok(e.message.includes(parca), e.message); return true; }); };

  adim("Seed: 2 başvuru (biri sayaç yaklaşan), rıza kayıtları");
  const liste = await S.basvuruListele(siteId);
  assert.equal(liste.length, 2);
  assert.equal(liste[0]!.kalanGun, 6, "yaklaşan başvuru 6 gün kaldı");
  assert.equal(liste[1]!.kalanGun, 25);
  const ist0 = (await S.rizaIstatistigi(siteId)).find((i) => i.rizaKodu === "R-1")!;
  assert.deepEqual([ist0.aktif, ist0.geriAlinan, ist0.toplamKayit], [3, 1, 5], "seed: B-9,B-3,A-2 aktif; B-11 geri almış");
  assert.ok(!("daireId" in ist0), "istatistik kişi/daire dökmez");

  adim("Aydınlatma okundu: sürüm değişince yeniden gösterilir");
  assert.equal((await S.okunduSorgula(siteId, "B-30", "aydinlatma", "1.0")).okundu, false);
  assert.equal((await S.okunduKaydet(siteId, "B-30", "aydinlatma", "1.0")).okundu, true);
  await S.okunduKaydet(siteId, "B-30", "aydinlatma", "1.0"); // idempotent
  assert.equal(await db.aydinlatmaOkundu.count({ where: { siteId, daireId: "B-30" } }), 1);
  const yeni = await S.okunduSorgula(siteId, "B-30", "aydinlatma", "1.1");
  assert.equal(yeni.okundu, false, "yeni sürüm: yeniden okundu gerekir");
  assert.equal(yeni.kayitliSurum, "1.0");
  assert.equal((await S.okunduKaydet(siteId, "B-30", "aydinlatma", "1.1")).okundu, true);
  assert.equal(await db.aydinlatmaOkundu.count({ where: { siteId, daireId: "B-30" } }), 2, "eski kayıt silinmez");
  assert.equal((await S.okunduSorgula(siteId, "B-30", "aydinlatma", "1.0")).okundu, true, "eski sürüm kaydı durur");

  adim("Rıza: varsayılan işaretsiz; ver/geri al append-only");
  assert.equal((await S.rizaDurumu(siteId, "B-20", "R-1")).verildi, false);
  assert.equal((await S.rizaVer(siteId, "B-20", "R-1")).verildi, true);
  await hataBekle(S.rizaVer(siteId, "B-20", "R-1"), "zaten verilmiş");
  assert.equal((await S.rizaGeriAl(siteId, "B-20", "R-1")).verildi, false);
  await hataBekle(S.rizaGeriAl(siteId, "B-20", "R-1"), "aktif bir rıza yok");
  assert.equal((await S.rizaVer(siteId, "B-20", "R-1")).verildi, true, "yeniden verilebilir");
  const kayitlar = await db.rizaKaydi.findMany({ where: { siteId, daireId: "B-20" }, orderBy: { tarih: "asc" } });
  assert.deepEqual(kayitlar.map((k) => k.islem), ["VERILDI", "GERI_ALINDI", "VERILDI"], "3 ayrı satır");
  await hataBekle(db.rizaKaydi.update({ where: { id: kayitlar[0]!.id }, data: { islem: "GERI_ALINDI" } }), "append-only");
  await hataBekle(db.rizaKaydi.delete({ where: { id: kayitlar[0]!.id } }), "append-only");
  await hataBekle(db.rizaKaydi.deleteMany({ where: { siteId } }), "append-only");
  assert.equal(await db.rizaKaydi.count({ where: { siteId, daireId: "B-20" } }), 3);
  await hataBekle(S.rizaVer(siteId, "B-20", "R-9" as never), "Rıza kodu geçersiz");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "RizaKaydi", kayitId: kayitlar[1]!.id } }) === 1, "denetim izi");
  const ist = (await S.rizaIstatistigi(siteId)).find((i) => i.rizaKodu === "R-1")!;
  assert.deepEqual([ist.aktif, ist.geriAlinan, ist.toplamKayit], [4, 1, 8]);

  adim("30 gün hesabı (ay sonu / şubat / artık yıl)");
  const t = (s: string) => sonTarihHesapla(new Date(`${s}T00:00:00Z`)).toISOString().slice(0, 10);
  assert.equal(t("2026-11-30"), "2026-12-30");
  assert.equal(t("2026-12-15"), "2027-01-14");
  assert.equal(t("2027-01-30"), "2027-03-01", "şubat 28 gün");
  assert.equal(t("2028-01-30"), "2028-02-29", "artık yıl: 30 gün sonra 29 Şubat");
  assert.equal(kalanGun(new Date("2026-12-30T00:00:00Z"), new Date("2026-12-04T00:00:00Z")), 26);
  assert.equal(kalanGun(new Date("2026-12-01T00:00:00Z"), new Date("2026-12-04T00:00:00Z")), -3);

  adim("Başvuru: oluştur / yanıtla / çift yanıt / doğrulama");
  const b = await S.basvuruOlustur(siteId, { basvuran: "Demo Test Kişi", talepTuru: "DUZELTME", aciklama: "Adım yanlış yazılmış." }, "2026-11-30");
  assert.equal(b.sonTarih, "2026-12-30");
  assert.equal(b.kalanGun, 30);
  assert.equal(b.durum, "ACIK");
  await hataBekle(S.basvuruOlustur(siteId, { basvuran: "X", talepTuru: "DUZELTME", aciklama: "yeterince uzun" }), "Ad soyad");
  await hataBekle(S.basvuruOlustur(siteId, { basvuran: "Demo Kişi", talepTuru: "YOK", aciklama: "yeterince uzun" }), "Talep türü");
  const gecikmis = (await S.basvuruListele(siteId, "2027-01-05")).find((x) => x.id === b.id)!;
  assert.equal(gecikmis.gecikti, true);
  const y = await S.basvuruYanitla(siteId, b.id, "Y-2", "Düzeltme talebiniz kabul edildi.", "2026-12-10");
  assert.equal(y.durum, "YANITLANDI"); assert.equal(y.yanitTarihi, "2026-12-10");
  await hataBekle(S.basvuruYanitla(siteId, b.id, "Y-1", "ikinci yanıt denemesi"), "zaten yanıtlanmış");
  await hataBekle(S.basvuruYanitla(siteId, "yok", "Y-1", "yanıt metni var"), "bulunamadı");
  await hataBekle(S.basvuruYanitla(siteId, b.id, "Y-9", "yanıt metni var"), "şablonu geçersiz");
  const sirali = await S.basvuruListele(siteId);
  assert.equal(sirali.at(-1)!.id, b.id, "yanıtlananlar sonda");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "KvkkBasvuru", kayitId: b.id } }) === 2, "oluştur+yanıt denetim izi");
  assert.equal(await db.kvkkBasvuru.count({ where: { siteId: "baska-site" } }), 0);
  assert.equal((await S.basvuruListele("baska-site")).length, 0, "siteId izolasyonu");

  adim("Action katmanı (oturumsuz DEMO = yönetici)");
  const r = await A.rizaVer("B-21", "R-1"); assert.equal(r.ok && r.durum.verildi, true);
  const g = await A.rizaGeriAl("B-21", "R-1"); assert.equal(g.ok && g.durum.verildi, false);
  const bad = await A.rizaVer("B-21; DROP", "R-1"); assert.equal(bad.ok, false);
  const o = await A.aydinlatmaOkunduKaydet("B-21"); assert.equal(o.ok && o.durum.okundu, true);
  const ba = await A.kvkkBasvuruOlustur({ basvuran: "Demo Action", talepTuru: "BILGI", aciklama: "bilgi istiyorum" }); assert.equal(ba.ok, true);
  const hs = await A.kvkkBasvuruOlustur({ basvuran: "", talepTuru: "BILGI", aciklama: "bilgi istiyorum" }); assert.equal(hs.ok, false);
  const ba3 = await A.kvkkBasvuruOlustur({ basvuran: "Demo Action3", talepTuru: "BILGI", aciklama: "bilgi istiyorum" }); assert.equal(ba3.ok, true);
  const ba4 = await A.kvkkBasvuruOlustur({ basvuran: "Demo Action4", talepTuru: "BILGI", aciklama: "bilgi istiyorum" });
  assert.equal(ba4.ok, false); assert.ok(!ba4.ok && ba4.hata.includes("Çok fazla"), "hız sınırı: 4. başvuru engellenir");
  const { hizSiniriKontrol } = await import("../apps/web/src/lib/hiz-siniri");
  hizSiniriKontrol("t", 3, 600000, 0); hizSiniriKontrol("t", 3, 600000, 1); hizSiniriKontrol("t", 3, 600000, 2);
  assert.throws(() => hizSiniriKontrol("t", 3, 600000, 3), /Çok fazla/);
  hizSiniriKontrol("t", 3, 600000, 600001); // pencere kaydı: ilk kayıt düştü
  { // KVKK yer tutucuları (server-only modülü tsx'te yüklenmez: kaynaktan doğrula)
    const kaynak = readFileSync(join(KOK, "apps/web/src/lib/kvkk.ts"), "utf8");
    for (const k of ["site_adres", "basvuru_eposta", "site_adi"]) assert.ok(new RegExp(`\\b${k}:`).test(kaynak), `yer tutucu dolu: ${k}`);
    assert.ok(!readFileSync(join(KOK, "apps/web/src/components/kvkk/md.tsx"), "utf8").includes(">____<"), "ekranda ____ yok");
  }
  assert.equal((await A.kvkkBasvuruListele()).ok, true);
  assert.equal((await A.rizaIstatistigi()).ok, true);

  console.log("\nh2b-duman: tamam");
  await db.$disconnect();
}
main().then(() => rmSync(gecici, { recursive: true, force: true }), (e) => { console.error(e); rmSync(gecici, { recursive: true, force: true }); process.exit(1); });
