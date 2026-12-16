// Hata kaydı testi: kişisel veri maskeleme, günlük dosya, 30 gün saklama, yol maskeleme, onRequestError akışı. DB gerektirmez.
import assert from "node:assert";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kimlikKisalt, maskele, yolMaskele } from "../apps/web/src/lib/log-maske";
import { eskiLoglariSil, istekHatasiKaydet, logDizini, logYaz } from "../apps/web/src/lib/log";
import { cspUret } from "../apps/web/src/lib/csp";

const adim = (s: string) => console.log(`\n== ${s}`);
const SAHTE_TEL = ["05550009901", "0555 000 99 01", "+90 555 000 99 01", "905550009901", "(0555) 000-99-01", "5550009901"];
const SAHTE_TCKN = "12345678901";
const SAHTE_IBAN = ["TR33 0006 1005 1978 6457 8413 26", "TR330006100519786457841326"];

adim("1. Maskeleme: telefon, TCKN, IBAN, e-posta, jeton");
for (const t of SAHTE_TEL) { const m = maskele(`Kayıt bulunamadı: ${t} için`); assert.ok(m.includes("[TEL]") && !/\d{3}\s?\d{2}\s?\d{2}/.test(m), `${t} -> ${m}`); }
assert.equal(maskele(`TCKN ${SAHTE_TCKN} geçersiz`), "TCKN [TCKN] geçersiz");
for (const i of SAHTE_IBAN) assert.equal(maskele(`IBAN ${i}`), "IBAN [IBAN]", i);
assert.equal(maskele("a.b+c@ornek.com yok"), "[EPOSTA] yok");
const jeton = "eyJrIjoiYWJjZGVmZ2hpamtsbW5vIn0.abcdefghijklmnopqrstuvwxyz0123456789";
assert.equal(maskele(`jeton=${jeton}`), "jeton=[JETON]");
assert.equal(maskele("Authorization: Bearer abc123def"), "Authorization: [YETKI]");
assert.equal(maskele("Tutar 1.250,00 TL, daire B-7, dönem 2026-12"), "Tutar 1.250,00 TL, daire B-7, dönem 2026-12", "kuruş/daire/tarih bozulmaz");
assert.equal(maskele(new Error("x\n  y").message), "x y", "satır sonları tek satıra iner (log enjeksiyonu yok)");
assert.ok(maskele("a".repeat(2000)).length <= 501, "uzun mesaj kısaltılır");

adim("2. Yol maskeleme");
assert.equal(yolMaskele("/sakin/B-7?tel=05550009901#x"), "/sakin/B-7", "sorgu atılır");
assert.equal(yolMaskele("/d/gizli-davet-jetonu-abc"), "/d/*", "davet jetonu gizli");
assert.equal(yolMaskele("/sakin/05550009901"), "/sakin/*", "yolda telefon");
assert.equal(yolMaskele("/panel"), "/panel");
assert.equal(kimlikKisalt("cmabcdef1234567890"), "cmabcd…");
assert.equal(kimlikKisalt(undefined), "");

async function main() {
adim("3. Kayıt: JSON satırı + günlük dosya + kişisel veri dosyaya düşmez");
const dizin = mkdtempSync(join(tmpdir(), "log-duman-"));
const orijinal = console.error; const stdout: string[] = [];
console.error = (...a: unknown[]) => { stdout.push(a.join(" ")); };
try {
  const t = new Date("2026-12-07T10:00:00Z");
  const k = logYaz({ yol: "/sakin/05550009901?x=1", kullanici: "YONETICI:cmabcd…", mesaj: `Hata: ${SAHTE_TEL[1]} / ${SAHTE_TCKN} / ${SAHTE_IBAN[0]} / a@b.com`, iz: "iz123", tur: "POST action" }, t, dizin);
  assert.deepEqual(Object.keys(k).slice(0, 6), ["zaman", "seviye", "yol", "kullanici", "mesaj", "iz"]);
  assert.equal(k.seviye, "hata"); assert.equal(k.iz, "iz123"); assert.equal(k.yol, "/sakin/*");
  const dosya = join(dizin, "sitezeka-2026-12-07.jsonl");
  const icerik = readFileSync(dosya, "utf8");
  assert.equal(icerik.trim().split("\n").length, 1);
  assert.deepEqual(JSON.parse(icerik), k, "dosyadaki satır geçerli JSON");
  assert.equal(stdout.length, 1, "stdout'a da yazıldı"); assert.equal(stdout[0], icerik.trim());
  for (const yasak of [...SAHTE_TEL.slice(0, 3), SAHTE_TCKN, "TR33", "a@b.com", "0555 000"]) assert.ok(!icerik.includes(yasak) && !stdout[0]!.includes(yasak), `log '${yasak}' içermemeli: ${icerik}`);

  adim("4. 30 gün saklama");
  writeFileSync(join(dizin, "sitezeka-2026-10-01.jsonl"), "x");
  writeFileSync(join(dizin, "sitezeka-2026-11-20.jsonl"), "x");
  writeFileSync(join(dizin, "baska.txt"), "x");
  const silinen = eskiLoglariSil(dizin, t);
  assert.deepEqual(silinen, ["sitezeka-2026-10-01.jsonl"]);
  assert.deepEqual(readdirSync(dizin).sort(), ["baska.txt", "sitezeka-2026-11-20.jsonl", "sitezeka-2026-12-07.jsonl"]);

  adim("5. onRequestError akışı: hata -> kayıt (digest iz kimliği, çerezden rol + kısa kimlik)");
  process.env.DEMO_MODE = "false"; process.env.OTURUM_GIZLI = "log-duman-gizli-anahtar-0123456789";
  const { jetonImzala } = await import("../apps/web/src/lib/oturum-imza");
  const j = await jetonImzala({ k: "cmkullanici123456", a: "Ad Soyad SAHTE", e: Date.now() + 60_000, r: [{ s: "s1", r: "YONETICI" }] });
  process.env.LOG_DIZIN = dizin;
  const e = Object.assign(new Error(`Daire bulunamadı ${SAHTE_TEL[0]}`), { digest: "D1234" });
  const kk = await istekHatasiKaydet(e, { path: "/banka?ara=05550009901", method: "POST", headers: { cookie: `x=1; sz_oturum=${encodeURIComponent(j)}` } }, { routeType: "action" });
  assert.equal(kk.iz, "D1234"); assert.equal(kk.kullanici, "YONETICI:cmkull…"); assert.equal(kk.yol, "/banka"); assert.equal(kk.tur, "POST action"); assert.equal(kk.ad, "Error");
  assert.ok(kk.mesaj === "Daire bulunamadı [TEL]", kk.mesaj);
  assert.ok(!JSON.stringify(kk).includes("Ad Soyad"), "kullanıcı adı loga girmez");
  assert.equal(logDizini({ DATABASE_URL: "file:/data/sitezeka.db" }), "/data/log");
  assert.equal(logDizini({ LOG_DIZIN: "/x/y", DATABASE_URL: "file:/data/a.db" }), "/x/y");
  const kz = await istekHatasiKaydet(new Error("oturumsuz"), { path: "/giris", method: "GET", headers: {} }, {});
  assert.equal(kz.kullanici, "");

  adim("6. CSP");
  const c = cspUret("NONCE1", false);
  assert.ok(c.includes("script-src 'self' 'nonce-NONCE1' 'strict-dynamic'") && !/script-src[^;]*unsafe/.test(c), "üretimde betikte unsafe-* yok");
  assert.ok(c.includes("frame-ancestors 'none'") && c.includes("object-src 'none'") && c.includes("base-uri 'self'"));
  assert.ok(cspUret("N", true).includes("'unsafe-eval'"), "yalnız geliştirmede unsafe-eval");
} finally { console.error = orijinal; rmSync(dizin, { recursive: true, force: true }); }
console.log("\npilot-log-duman: TAMAM");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
