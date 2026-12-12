// pnpm platform:yonetici --eposta <e-posta> --ad <ad soyad>
// İlk (ve tek) platform yöneticisini oluşturur: şifreyi terminalde GİZLİ sorar, TOTP sırrını üretir ve BİR KEZ ekrana basar
// (sırrı kimseye göndermeyin; kimlik doğrulama uygulamasına "elle anahtar girişi" ile ekleyin). Sır DB'de AES-256-GCM şifreli saklanır.
// Ortam: DATABASE_URL, OTURUM_GIZLI (uygulamayla AYNI, >=16). Kişisel veri koda yazılmaz; parametre ile verilir.
// Güvenlik: --ek verilmedikçe ikinci platform yöneticisi oluşturulmaz; mevcut bir müşteri hesabı (aynı e-posta) kullanılmaz.
import { PrismaClient } from "@prisma/client";
import { createInterface } from "node:readline";
import { epostaNormallestir } from "../apps/web/src/lib/dogrulama";
import { sifreKuraliHatasi, sifreOzetle } from "../apps/web/src/lib/sifre";
import { sirSifrele } from "../apps/web/src/lib/platform/sir";
import { otpauthUrl, totpSirUret } from "../apps/web/src/lib/platform/totp";
import { argumanlar, dbUrl, dbYoluOku } from "./pilot-ortak";

export interface PlatformYoneticiSonuc { kullaniciId: string; totpSir: string; otpauth: string }

/** Çekirdek (test edilebilir): terminalsiz. Hata durumunda fırlatır; hiçbir kayıt yarım kalmaz (tek transaction). */
export async function platformYoneticiOlustur(p: PrismaClient, g: { eposta: string; ad: string; sifre: string; ek?: boolean }, simdi = new Date()): Promise<PlatformYoneticiSonuc> {
  const eposta = epostaNormallestir(g.eposta);
  if (!eposta) throw new Error("Geçerli bir e-posta adresi verin (--eposta).");
  const ad = g.ad.replace(/\s+/g, " ").trim();
  if (ad.length < 2 || ad.length > 80) throw new Error("Ad 2-80 karakter olmalı (--ad).");
  const sifreHata = sifreKuraliHatasi(g.sifre);
  if (sifreHata) throw new Error(sifreHata);
  if (!g.ek && (await p.platformYonetici.count()) > 0) throw new Error("Platform yöneticisi zaten var. İkincisi için --ek verin (bilinçli karar).");
  if (await p.kullanici.findUnique({ where: { girisEposta: eposta }, select: { id: true } })) throw new Error("Bu e-postayla bir hesap zaten var. Platform yöneticisi için ayrı bir e-posta kullanın.");
  const { ozet, tuz } = await sifreOzetle(g.sifre);
  const sir = totpSirUret();
  const k = await p.$transaction(async (tx) => {
    const kul = await tx.kullanici.create({ data: { ad, girisEposta: eposta, epostaDogrulandi: true, sifreOzeti: ozet, sifreTuzu: tuz, sonGiris: null } });
    await tx.platformYonetici.create({ data: { kullaniciId: kul.id, totpSir: sirSifrele(sir) } });
    await tx.platformIzi.create({ data: { platformKullaniciId: kul.id, eylem: "PLATFORM_YONETICI_OLUSTUR", neden: "CLI ile oluşturuldu", zaman: simdi } });
    return kul;
  });
  return { kullaniciId: k.id, totpSir: sir, otpauth: otpauthUrl(sir, eposta) };
}

/** Terminalde yankısız satır okur (TTY yoksa — boru/test — düz satır okur). */
function gizliSor(soru: string): Promise<string> {
  return new Promise((coz) => {
    const girdi = process.stdin;
    if (!girdi.isTTY) {
      const rl = createInterface({ input: girdi });
      rl.once("line", (l) => { rl.close(); coz(l); });
      rl.once("close", () => coz(""));
      return;
    }
    process.stdout.write(soru);
    let tampon = "";
    girdi.setRawMode(true); girdi.resume(); girdi.setEncoding("utf8");
    const veri = (c: string) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") { girdi.setRawMode(false); girdi.pause(); girdi.off("data", veri); process.stdout.write("\n"); return coz(tampon); }
        if (ch === "\u0003") { girdi.setRawMode(false); process.stdout.write("\n"); process.exit(130); }
        if (ch === "\u007f" || ch === "\b") tampon = tampon.slice(0, -1); else tampon += ch;
      }
    };
    girdi.on("data", veri);
  });
}

async function main() {
  const { secenek } = argumanlar();
  const eposta = typeof secenek.eposta === "string" ? secenek.eposta : "";
  const ad = typeof secenek.ad === "string" ? secenek.ad : "";
  if (!eposta || !ad) throw new Error("Kullanım: pnpm platform:yonetici --eposta <e-posta> --ad <ad soyad> [--ek]");
  if (!process.env.OTURUM_GIZLI || process.env.OTURUM_GIZLI.length < 16) throw new Error("OTURUM_GIZLI tanımlı değil (uygulamadakiyle aynı olmalı).");
  const sifre = await gizliSor("Şifre (en az 10 karakter, harf+rakam): ");
  const tekrar = await gizliSor("Şifre (tekrar): ");
  if (sifre !== tekrar) throw new Error("Şifreler aynı değil.");
  const p = new PrismaClient({ datasourceUrl: dbUrl(dbYoluOku()) });
  try {
    const r = await platformYoneticiOlustur(p, { eposta, ad, sifre, ek: secenek.ek === true });
    console.log(`\nPlatform yöneticisi oluşturuldu.\n\nTOTP gizli anahtarı (base32, BİR KEZ gösterilir):\n\n    ${r.totpSir.match(/.{1,4}/g)!.join(" ")}\n\nKimlik doğrulama uygulamasında "Anahtar gir / elle ekle" seçin; tür: zamana dayalı, 6 hane, 30 sn, SHA1.\nİsterseniz otpauth adresi: ${r.otpauth}\nBu anahtarı not defterine/sohbete yazmayın; uygulamaya girer girmez terminal geçmişini temizleyin.\nGiriş: /platform/giris\n`);
  } finally { await p.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[platform:yonetici] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
