// ./scripts/pilot.sh sifre --telefon <tel> | --eposta <e> [--gecici]
// SG-1: pilotta SMS yok; yönetici bir kullanıcıya terminalden şifre belirler. Şifre ARGÜMANLA VERİLMEZ, ekrana BASILMAZ:
// terminal varsa gizli (yankısız) sorulur (iki kez); terminalsizse stdin'in ilk satırı okunur. --gecici: ilk girişte değiştirmeli.
// Kişi yoksa hata. DenetimIzi'ne "SIFRE_BELIRLENDI" yazılır (şifre/özet ASLA). Ortam: DATABASE_URL.
import { PrismaClient } from "@prisma/client";
import { sifreKuraliHatasi, sifreOzetle } from "../apps/web/src/lib/sifre";
import { epostaNormallestir } from "../apps/web/src/lib/dogrulama";
import { telefonNormallestir } from "../apps/web/src/lib/telefon";
import { argumanlar, dbUrl, dbYoluOku } from "./pilot-ortak";

/** Kişiyi bulur, şifreyi belirler (testte doğrudan çağrılır). */
export async function pilotSifreBelirle(p: PrismaClient, kimlik: { telefon?: string; eposta?: string }, sifre: string, gecici: boolean): Promise<{ ad: string }> {
  let where: { telefon: string } | { girisEposta: string };
  if (kimlik.eposta) {
    const e = epostaNormallestir(kimlik.eposta);
    if (!e) throw new Error("E-posta geçersiz.");
    where = { girisEposta: e };
  } else {
    const t = telefonNormallestir(kimlik.telefon ?? "");
    if (!t) throw new Error("Telefon numarası geçersiz (örn. 0555 000 00 01).");
    where = { telefon: t };
  }
  const k = await p.kullanici.findUnique({ where, include: { roller: { select: { siteId: true } } } });
  if (!k) throw new Error("Bu kimliğe kayıtlı kullanıcı yok.");
  const h = sifreKuraliHatasi(sifre, 8);
  if (h) throw new Error(h);
  const o = await sifreOzetle(sifre);
  const siteler = [...new Set(k.roller.map((r) => r.siteId))];
  await p.$transaction(async (tx) => {
    await tx.kullanici.update({ where: { id: k.id }, data: { sifreOzeti: o.ozet, sifreTuzu: o.tuz, sifreDegistirmeli: gecici } });
    for (const siteId of siteler) await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: "SIFRE_BELIRLENDI", kullanici: "CLI (sunucu yöneticisi)", sonraki: JSON.stringify({ gecici }), neden: "Şifre sunucudan belirlendi" } });
  });
  return { ad: k.ad };
}

/** Terminalde yankısız okuma (raw mod); terminalsizse stdin'in ilk satırı. */
async function gizliOku(soru: string): Promise<string> {
  const girdi = process.stdin;
  if (!girdi.isTTY) {
    const parcalar: Buffer[] = [];
    for await (const p of girdi) parcalar.push(Buffer.from(p));
    return (Buffer.concat(parcalar).toString("utf8").split("\n")[0] ?? "").replace(/\r$/, "");
  }
  process.stderr.write(soru);
  return await new Promise((coz) => {
    let tampon = "";
    girdi.setRawMode(true); girdi.resume(); girdi.setEncoding("utf8");
    const bitir = (v: string | null) => { girdi.setRawMode(false); girdi.pause(); girdi.off("data", veri); process.stderr.write("\n"); if (v === null) process.exit(130); coz(v); };
    const veri = (c: string) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") return bitir(tampon);
        if (ch === "\u0003") return bitir(null);
        if (ch === "\u007f" || ch === "\b") tampon = tampon.slice(0, -1); else tampon += ch;
      }
    };
    girdi.on("data", veri);
  });
}

async function main() {
  const { secenek } = argumanlar();
  const tel = typeof secenek.telefon === "string" ? secenek.telefon : undefined;
  const ep = typeof secenek.eposta === "string" ? secenek.eposta : undefined;
  if ((!tel && !ep) || (tel && ep)) throw new Error("Kullanım: ./scripts/pilot.sh sifre --telefon <tel> | --eposta <e> [--gecici]   (şifre terminalde gizli sorulur)");
  if (secenek.sifre !== undefined) throw new Error("Şifre argümanla verilmez (komut geçmişine düşer). Terminalde sorulacak.");
  const gecici = secenek.gecici === true || secenek.gecici === "true";
  const p = new PrismaClient({ datasourceUrl: dbUrl(dbYoluOku()) });
  try {
    // Kişi önce kontrol edilir: yoksa şifre sorulmadan hata.
    const t = tel ? telefonNormallestir(tel) : null; const e = ep ? epostaNormallestir(ep) : null;
    if (!t && !e) throw new Error(tel ? "Telefon numarası geçersiz (örn. 0555 000 00 01)." : "E-posta geçersiz.");
    if (!(await p.kullanici.findUnique({ where: t ? { telefon: t } : { girisEposta: e! }, select: { id: true } }))) throw new Error("Bu kimliğe kayıtlı kullanıcı yok.");
    const s1 = await gizliOku("Yeni şifre (en az 8 karakter): ");
    if (process.stdin.isTTY) { const s2 = await gizliOku("Şifre (tekrar): "); if (s1 !== s2) throw new Error("Şifreler aynı değil."); }
    const r = await pilotSifreBelirle(p, { telefon: tel, eposta: ep }, s1, gecici);
    console.log(`\nTamam: ${r.ad} için şifre belirlendi${gecici ? " (geçici: ilk girişte değiştirmesi istenecek)" : ""}.\nGiriş: /giris → “Şifre ile giriş” sekmesi.\n`);
  } finally { await p.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[pilot:sifre] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
