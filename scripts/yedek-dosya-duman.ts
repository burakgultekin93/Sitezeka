// Yedek + yüklenen dosya klasörleri duman testi (geçici klasör; dev.db'ye dokunmaz).
// dosya oluştur -> yedek (DB + .dosyalar.enc) -> sil -> geri yükle -> içerik aynı; yanlış parola açmaz; saklama ikisini siler; klasör yoksa sorunsuz.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const PAROLA = "yedek-parola-deneme-0123456789";
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "yedek-dosya-"));
  const dbDosya = join(dizin, "sitezeka.db");
  delete process.env.YONETIM_PLANI_KOK;
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}` });
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { yedekAl, eskileriSil } = await import("./pilot-yedek");
    const { geriYukle } = await import("./pilot-geri-yukle");
    const { yedekDogrula } = await import("./pilot-yedek-dogrula");
    const yedekDizin = join(dizin, "yedek");

    adim("1. Dosya klasörü yok -> yedek sorunsuz, dosya arşivi yok");
    const y0 = await yedekAl({ dbYolu: dbDosya, dizin: yedekDizin, parola: PAROLA, saklaGun: 30, simdi: new Date("2026-01-01T03:00:00Z") });
    assert.equal(y0.dosyaArsivi, null);
    mkdirSync(join(dizin, "yonetim-planlari"), { recursive: true });
    const y0b = await yedekAl({ dbYolu: dbDosya, dizin: yedekDizin, parola: PAROLA, saklaGun: 30, simdi: new Date("2026-01-01T04:00:00Z") });
    assert.equal(y0b.dosyaArsivi, null, "boş klasör atlanır");
    rmSync(join(dizin, "yonetim-planlari"), { recursive: true });

    adim("2. Dosyalı yedek");
    const d1 = join(dizin, "yonetim-planlari", "site1"); mkdirSync(d1, { recursive: true });
    const icerik = Buffer.concat([Buffer.from("%PDF-1.4 GIZLI-ICERIK-123 "), Buffer.from([0, 1, 2, 250, 255])]);
    writeFileSync(join(d1, "a.pdf"), icerik); writeFileSync(join(d1, "b.txt"), "ikinci dosya");
    const y1 = await yedekAl({ dbYolu: dbDosya, dizin: yedekDizin, parola: PAROLA, saklaGun: 30, simdi: new Date("2026-01-02T03:00:00Z") });
    assert.ok(y1.dosyaArsivi && existsSync(y1.dosyaArsivi) && y1.dosyaArsivi.endsWith(".dosyalar.enc"));
    assert.ok(!readFileSync(y1.dosyaArsivi).includes(Buffer.from("GIZLI-ICERIK")), "arşiv şifreli");
    const dg = await yedekDogrula({ dizin: yedekDizin, parola: PAROLA, canliDb: dbDosya });
    assert.equal(dg.tamam, true, dg.sorunlar.join()); assert.equal(dg.dosyaSayisi, 2);
    await assert.rejects(() => yedekDogrula({ dizin: yedekDizin, parola: "baska-parola-0123456789" }), /parola yanlış/);

    adim("3. Sil -> geri yükle -> içerik aynı; yanlış parola açmaz");
    const gy = join(dizin, "geri", "sitezeka.db");
    await assert.rejects(() => geriYukle({ dosya: y1.dosya, hedef: gy, parola: "baska-parola-0123456789", onayla: false }), /parola yanlış/);
    rmSync(join(dizin, "yonetim-planlari"), { recursive: true });
    const r = await geriYukle({ dosya: y1.dosya, hedef: gy, parola: PAROLA, onayla: false, dosyaKok: dizin });
    assert.equal(r.dosyaGeri, 2);
    assert.ok(readFileSync(join(d1, "a.pdf")).equals(icerik), "ikili içerik aynı");
    assert.equal(readFileSync(join(d1, "b.txt"), "utf8"), "ikinci dosya");
    // üzerine geri yükleme: mevcut klasör silinmez, kenara alınır
    writeFileSync(join(d1, "yeni.txt"), "x");
    const r2 = await geriYukle({ dosya: y1.dosya, hedef: gy, parola: PAROLA, onayla: true, dosyaKok: dizin });
    assert.equal(r2.dosyaOnceki.length, 1); assert.ok(existsSync(join(r2.dosyaOnceki[0]!, "site1", "yeni.txt")));
    assert.ok(!existsSync(join(d1, "yeni.txt")));
    // DB-only yedek (eşlik arşivi yok) -> dosyaGeri null
    const r3 = await geriYukle({ dosya: y0.dosya, hedef: join(dizin, "geri2", "sitezeka.db"), parola: PAROLA, onayla: false, dosyaKok: join(dizin, "geri2") });
    assert.equal(r3.dosyaGeri, null);

    adim("4. YONETIM_PLANI_KOK ayrı kök");
    const kok2 = join(dizin, "baska-kok"); mkdirSync(join(kok2, "yonetim-planlari", "s"), { recursive: true });
    writeFileSync(join(kok2, "yonetim-planlari", "s", "x.txt"), "kok2");
    process.env.YONETIM_PLANI_KOK = kok2;
    const y2 = await yedekAl({ dbYolu: dbDosya, dizin: yedekDizin, parola: PAROLA, saklaGun: 30, simdi: new Date("2026-01-03T03:00:00Z") });
    delete process.env.YONETIM_PLANI_KOK;
    assert.ok(y2.dosyaArsivi);

    adim("5. Saklama: eski DB yedeği ile eşlik arşivi birlikte silinir");
    for (let i = 0; i < 8; i++) { // 8 daha yeni yedek -> en yeni 7 korunur, ilk üçü (2026-01-01..03) 30 günden eski ve dışarıda
      const t = new Date(Date.UTC(2026, 5, 1 + i, 3)); const ad = `sitezeka-${t.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}`;
      writeFileSync(join(yedekDizin, ad + ".db.gz.enc"), "x");
    }
    const sil = eskileriSil(yedekDizin, 30, new Date("2026-07-01T00:00:00Z"));
    assert.ok(sil.some((a) => a.endsWith(".dosyalar.enc")) && !existsSync(y1.dosyaArsivi!) && !existsSync(y1.dosya), "çift silindi");
    assert.ok(!readdirSync(yedekDizin).some((a) => a.includes(".dosyalar.enc")), "yetim arşiv kalmadı");
    console.log("\nYEDEK-DOSYA DUMAN: TAMAM");
  } finally { rmSync(dizin, { recursive: true, force: true }); }
}
main().catch((e) => { console.error(e); process.exit(1); });
