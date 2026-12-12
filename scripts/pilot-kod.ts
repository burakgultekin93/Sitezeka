// pnpm pilot:kod <telefon> [--dakika 15]  — pilotta SMS yok: tek kullanımlık giriş kodunu yönetici üretir, WhatsApp ile iletir.
// Kod düz metin SAKLANMAZ (HMAC, OTURUM_GIZLI ile); yalnızca burada bir kez ekrana yazılır. Süreli (varsayılan 15 dk), tek kullanımlık,
// 5 hatalı denemede kod iptal olur. Yeni kod üretilince aynı telefonun eski kodları düşer.
// Ortam: DATABASE_URL, OTURUM_GIZLI (uygulamayla AYNI, >=16).
import { PrismaClient } from "@prisma/client";
import { randomInt } from "node:crypto";
import { hmacHex } from "../apps/web/src/lib/oturum-imza";
import { telefonNormallestir } from "../apps/web/src/lib/telefon";
import { argumanlar, dbUrl, dbYoluOku } from "./pilot-ortak";

export async function pilotKodUret(p: PrismaClient, telefon: string, dakika = 15, simdi = new Date()): Promise<{ kod: string; sonGecerlilik: Date; ad: string }> {
  const t = telefonNormallestir(telefon);
  if (!t) throw new Error("Telefon numarası geçersiz (örn. 0555 000 00 01).");
  const k = await p.kullanici.findUnique({ where: { telefon: t } });
  if (!k || !k.aktif) throw new Error("Bu telefona kayıtlı aktif bir kullanıcı yok.");
  if (!Number.isFinite(dakika) || dakika < 1 || dakika > 60) throw new Error("--dakika 1 ile 60 arasında olmalı.");
  await p.girisKodu.updateMany({ where: { telefon: t, kullanildi: false }, data: { kullanildi: true } });
  const kod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const sonGecerlilik = new Date(simdi.getTime() + dakika * 60_000);
  // Uygulamadaki kodDogrula ile AYNI özet: hmacHex(`kod:${telefon}:${kod}`)
  await p.girisKodu.create({ data: { telefon: t, kodHash: await hmacHex(`kod:${t}:${kod}`), sonGecerlilik } });
  return { kod, sonGecerlilik, ad: k.ad };
}

async function main() {
  const { konum, secenek } = argumanlar();
  if (!konum[0]) throw new Error("Kullanım: pnpm pilot:kod <telefon> [--dakika 15]");
  if (!process.env.OTURUM_GIZLI || process.env.OTURUM_GIZLI.length < 16) throw new Error("OTURUM_GIZLI tanımlı değil (uygulamadakiyle aynı olmalı).");
  process.env.DEMO_MODE = "false"; // hmacHex demo sabit anahtarına düşmesin
  const p = new PrismaClient({ datasourceUrl: dbUrl(dbYoluOku()) });
  try {
    const r = await pilotKodUret(p, konum.join(" "), typeof secenek.dakika === "string" ? Number(secenek.dakika) : 15);
    const sat = r.sonGecerlilik.toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
    console.log(`\nKullanıcı: ${r.ad}\nGiriş kodu: ${r.kod}\nGeçerlilik: ${sat}'e kadar (İstanbul saati), tek kullanımlık.\nBu kodu yalnızca ilgili kişiye (WhatsApp) iletin; kimseyle paylaşmayın.\n`);
  } finally { await p.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[pilot:kod] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
