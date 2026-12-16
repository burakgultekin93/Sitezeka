// ./scripts/pilot.sh kullanici-ekle --site <siteId> --ad "<Ad Soyad>" --rol YONETICI [--gecici] [--kuru]
// Telefon ve şifre ARGÜMANLA VERİLMEZ: stdin satır 1 = telefon, satır 2 = şifre (terminalde gizli sorulur).
// Telefon kayıtlıysa yeni kullanıcı açılmaz, o siteye rol eklenir (rol zaten varsa bilgi; değiştirilmez, şifreye dokunulmaz).
// Çıktıda telefon/şifre/ad YOKTUR. DenetimIzi kaynağı "pilot:kullanici-ekle". Ortam: DATABASE_URL.
// Not: ekrandaki kullaniciEkle oturum bağlamı (aktifBaglam) ister, CLI'da yok; aynı doğrulama/yazma kuralları burada uygulanır.
import { PrismaClient } from "@prisma/client";
import { adDogrula, kullaniciKaydiYaz, rolDogrula, telefonDogrula } from "../apps/web/src/lib/kullanici-kurallari";
import { sifreKuraliHatasi } from "../apps/web/src/lib/sifre";
import { argumanlar, dbUrl, dbYoluOku } from "./pilot-ortak";

// PL-K1: doğrulama ve kayıt kuralları apps/web/src/lib/kullanici-kurallari.ts (ekran + platform paneli ile ORTAK).
export type EkleSonuc = { kullaniciId: string; siteId: string; rol: string; durum: "yeni" | "mevcut"; bilgi?: string; kuru: boolean };

/** Çekirdek (testte doğrudan çağrılır). Tek transaction; kuru=true hiçbir şey yazmaz. */
export async function pilotKullaniciEkle(p: PrismaClient, g: { siteId: string; ad: string; rol: string; gecici: boolean; kuru: boolean; telefon: string; sifre: string }): Promise<EkleSonuc> {
  const ad = adDogrula(g.ad);
  const rol = rolDogrula(g.rol);
  const tel = telefonDogrula(g.telefon);
  if (!(await p.site.findUnique({ where: { id: g.siteId }, select: { id: true } }))) throw new Error("Site bulunamadı.");
  const mevcut = await p.kullanici.findUnique({ where: { telefon: tel }, include: { roller: { where: { siteId: g.siteId } } } });
  if (mevcut) {
    if (mevcut.roller.length > 0) return { kullaniciId: mevcut.id, siteId: g.siteId, rol: g.rol, durum: "mevcut", bilgi: `Bu sitede zaten rolü var (${mevcut.roller.map((r) => r.rol).join(",")}); değiştirilmedi.`, kuru: g.kuru };
    if (!g.kuru) await p.$transaction(async (tx) => {
      await tx.kullaniciRol.create({ data: { kullaniciId: mevcut.id, siteId: g.siteId, rol: g.rol } });
      await tx.denetimIzi.create({ data: { siteId: g.siteId, tablo: "Kullanici", kayitId: mevcut.id, islem: "ROL_DEGISTI", kullanici: "pilot:kullanici-ekle", onceki: JSON.stringify({ roller: [] }), sonraki: JSON.stringify({ roller: [g.rol] }), neden: "Mevcut kullanıcıya bu site için rol eklendi (sunucu komutu)" } });
    });
    return { kullaniciId: mevcut.id, siteId: g.siteId, rol: g.rol, durum: "mevcut", kuru: g.kuru };
  }
  const h = sifreKuraliHatasi(g.sifre, 8);
  if (h) throw new Error(h);
  if (g.kuru) return { kullaniciId: "(kuru-calisma)", siteId: g.siteId, rol: g.rol, durum: "yeni", kuru: true };
  const id = await p.$transaction(async (tx) => {
    const k = await kullaniciKaydiYaz(tx, { siteId: g.siteId, ad, telefon: tel, rol, sifre: g.sifre, gecici: g.gecici });
    await tx.denetimIzi.create({ data: { siteId: g.siteId, tablo: "Kullanici", kayitId: k.id, islem: "KULLANICI_EKLENDI", kullanici: "pilot:kullanici-ekle", sonraki: JSON.stringify({ rol: g.rol, gecici: g.gecici }), neden: "Kullanıcı sunucu komutuyla eklendi" } });
    await tx.denetimIzi.create({ data: { siteId: g.siteId, tablo: "Kullanici", kayitId: k.id, islem: "SIFRE_BELIRLENDI", kullanici: "pilot:kullanici-ekle", sonraki: JSON.stringify({ gecici: g.gecici }), neden: "Şifre sunucudan belirlendi" } });
    return k.id;
  });
  return { kullaniciId: id, siteId: g.siteId, rol: g.rol, durum: "yeni", kuru: false };
}

/** TTY: her soru gizli (yankısız). TTY değilse stdin'in tamamı okunur: satır 1 telefon, satır 2 şifre. */
async function girdiOku(): Promise<{ telefon: string; sifre: string }> {
  const girdi = process.stdin;
  if (!girdi.isTTY) {
    const parcalar: Buffer[] = [];
    for await (const c of girdi) parcalar.push(Buffer.from(c));
    const s = Buffer.concat(parcalar).toString("utf8").split("\n").map((x) => x.replace(/\r$/, ""));
    return { telefon: s[0] ?? "", sifre: s[1] ?? "" };
  }
  const sor = (soru: string) => new Promise<string>((coz) => {
    let t = "";
    process.stderr.write(soru);
    girdi.setRawMode(true); girdi.resume(); girdi.setEncoding("utf8");
    const bitir = (v: string | null) => { girdi.setRawMode(false); girdi.pause(); girdi.off("data", veri); process.stderr.write("\n"); if (v === null) process.exit(130); coz(v); };
    const veri = (c: string) => { for (const ch of c) { if (ch === "\r" || ch === "\n" || ch === "\u0004") return bitir(t); if (ch === "\u0003") return bitir(null); if (ch === "\u007f" || ch === "\b") t = t.slice(0, -1); else t += ch; } };
    girdi.on("data", veri);
  });
  const telefon = await sor("Telefon (gizli): ");
  const sifre = await sor("Şifre (en az 8 karakter, gizli): ");
  const s2 = await sor("Şifre (tekrar): ");
  if (sifre !== s2) throw new Error("Şifreler aynı değil.");
  return { telefon, sifre };
}

async function main() {
  const { secenek: s } = argumanlar();
  const yaz = (k: string) => (typeof s[k] === "string" ? (s[k] as string) : "");
  if (s.telefon !== undefined || s.sifre !== undefined) throw new Error("Telefon/şifre argümanla verilmez (komut geçmişine düşer); stdin'den okunur.");
  const siteId = yaz("site"), ad = yaz("ad"), rol = yaz("rol");
  if (!siteId || !ad || !rol) throw new Error('Kullanım: ./scripts/pilot.sh kullanici-ekle --site <siteId> --ad "<Ad Soyad>" --rol YONETICI [--gecici] [--kuru]   (stdin: satır 1 telefon, satır 2 şifre)');
  const gecici = s.gecici === true || s.gecici === "true";
  const kuru = s.kuru === true || s.kuru === "true";
  const { telefon, sifre } = await girdiOku();
  const p = new PrismaClient({ datasourceUrl: dbUrl(dbYoluOku()) });
  try {
    const r = await pilotKullaniciEkle(p, { siteId, ad, rol, gecici, kuru, telefon, sifre });
    if (r.bilgi) console.log(`bilgi: ${r.bilgi}`);
    console.log(`${r.kuru ? "kuru çalışma (yazılmadı) — " : ""}tamam: kullanıcı ${r.kullaniciId} · site ${r.siteId} · rol ${r.rol} · ${r.durum}`);
  } finally { await p.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[pilot:kullanici-ekle] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
