// Ticari sürüm B2: kayıt/giriş hız sınırı + hesap kilidi. DB'de (KayitDenemesi) tutulur: süreç yeniden başlayınca SIFIRLANMAZ.
// Ham e-posta/IP saklanmaz: OTURUM_GIZLI anahtarlı HMAC özeti. Yalnız sunucu.
import { createHmac } from "node:crypto";
import { db } from "@/lib/db";

export const SINIR = {
  girisHataEposta: 5, // aynı e-postaya art arda 5 hatalı girişte
  kilitMs: 15 * 60_000, //   -> 15 dk kilit
  girisHataIpSaat: 20, // aynı IP'den saatte en çok 20 hatalı giriş
  kayitIpSaat: 3, // aynı IP'den saatte en çok 3 kayıt (başarılı/bot/çakışma denemesi)
  saatMs: 3_600_000,
  gunMs: 86_400_000,
  saklamaGun: 30,
} as const;

const DEMO_ANAHTAR = "sitezeka-demo-gizli-anahtar-GERCEK-DEGIL";
/** HMAC özeti (e-posta küçük harf normalize edilmiş, IP olduğu gibi). Anahtar OTURUM_GIZLI; yoksa yalnız DEMO sabiti. */
export function ozetle(tur: "e" | "ip", deger: string): string {
  const anahtar = process.env.OTURUM_GIZLI && process.env.OTURUM_GIZLI.length >= 16 ? process.env.OTURUM_GIZLI : DEMO_ANAHTAR;
  return createHmac("sha256", anahtar).update(`${tur}:${deger}`).digest("hex").slice(0, 40);
}

export type Tur = "KAYIT" | "GIRIS";
export type Sonuc = "BASARILI" | "BASARISIZ" | "ENGELLENDI" | "HONEYPOT";

export async function denemeYaz(tur: Tur, eposta: string, ip: string, sonuc: Sonuc, simdi = new Date()): Promise<void> {
  await db.kayitDenemesi.create({ data: { tur, epostaOzeti: ozetle("e", eposta), ipOzeti: ozetle("ip", ip), sonuc, zaman: simdi } });
}

/** Eski kayıtları temizler (operasyonel sayaç; 30 gün). */
export async function eskiDenemeleriSil(simdi = new Date()): Promise<number> {
  return (await db.kayitDenemesi.deleteMany({ where: { zaman: { lt: new Date(simdi.getTime() - SINIR.saklamaGun * SINIR.gunMs) } } })).count;
}

/** E-posta kilidi: son başarılı girişten sonraki hatalı denemeler (son 15 dk) >= 5 ise kilit; bitiş = son hata + 15 dk. Engellenen denemeler kilidi UZATMAZ. */
export async function girisKilidi(eposta: string, simdi = new Date()): Promise<{ kilitli: boolean; bitis?: Date }> {
  const e = ozetle("e", eposta);
  const pencere = new Date(simdi.getTime() - SINIR.kilitMs);
  const sonBasari = await db.kayitDenemesi.findFirst({ where: { tur: "GIRIS", epostaOzeti: e, sonuc: "BASARILI", zaman: { gt: pencere } }, orderBy: { zaman: "desc" }, select: { zaman: true } });
  const hatalar = await db.kayitDenemesi.findMany({
    where: { tur: "GIRIS", epostaOzeti: e, sonuc: "BASARISIZ", zaman: { gt: sonBasari ? new Date(Math.max(pencere.getTime(), sonBasari.zaman.getTime())) : pencere } },
    orderBy: { zaman: "desc" }, select: { zaman: true }, take: SINIR.girisHataEposta,
  });
  if (hatalar.length < SINIR.girisHataEposta) return { kilitli: false };
  const bitis = new Date(hatalar[0]!.zaman.getTime() + SINIR.kilitMs);
  return bitis.getTime() > simdi.getTime() ? { kilitli: true, bitis } : { kilitli: false };
}

/** IP sınırı: giriş = saatte 20 hatalı; kayıt = saatte 3 (başarılı + honeypot + çakışma). true = ENGEL. */
export async function ipSiniriAsildi(tur: Tur, ip: string, simdi = new Date()): Promise<boolean> {
  const since = new Date(simdi.getTime() - SINIR.saatMs);
  const i = ozetle("ip", ip);
  if (tur === "GIRIS") return (await db.kayitDenemesi.count({ where: { tur, ipOzeti: i, sonuc: "BASARISIZ", zaman: { gt: since } } })) >= SINIR.girisHataIpSaat;
  return (await db.kayitDenemesi.count({ where: { tur, ipOzeti: i, sonuc: { in: ["BASARILI", "HONEYPOT", "BASARISIZ"] }, zaman: { gt: since } } })) >= SINIR.kayitIpSaat;
}

/** Günlük toplam kayıt tavanı (bot/spam freni). true = ENGEL. */
export async function gunlukTavanAsildi(tavan: number, simdi = new Date()): Promise<boolean> {
  return (await db.kayitDenemesi.count({ where: { tur: "KAYIT", sonuc: "BASARILI", zaman: { gt: new Date(simdi.getTime() - SINIR.gunMs) } } })) >= tavan;
}
