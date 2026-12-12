// KR-2: kurulum taslağı çekirdeği (oturum/çerez bilmez; kullaniciId verilir). Server action'lar kurulum-actions.ts içindedir.
// KurulumTaslagi siteId taşımaz (site henüz yok; belgelenmiş istisna): erişim YALNIZ kullaniciId ile; başkasının taslağı okunamaz.
import { db } from "@/lib/db";
import { TASLAK_LIMIT, TASLAK_SURUM, type KurulumTaslakKaydi, type TaslakKaydetSonuc, type TaslakOkuSonuc, type TaslakSilSonuc } from "@/lib/veri/kurulum-v2-tipler";

const GUN_MS = 86_400_000;
const kimlikAnahtari = (k: string) => /^tc/i.test(k) || /kimlik|tckn/i.test(k);

/** TCKN/kimlik benzeri anahtarlar taslağa hiç yazılmaz (veri minimizasyonu). */
function satirlariTemizle(veri: Record<string, unknown>): Record<string, unknown> {
  if (!Array.isArray(veri.satirlar)) return veri;
  return {
    ...veri,
    satirlar: veri.satirlar.map((s) => (s && typeof s === "object" ? Object.fromEntries(Object.entries(s as Record<string, unknown>).filter(([k]) => !kimlikAnahtari(k))) : s)),
  };
}

/** Okuma anında temizlik: 30 günden eski ya da sürümü uyumsuz taslak fiziksel silinir (zamanlanmış iş gerekmez). */
export async function taslakOkuCekirdek(kullaniciId: string, simdi: Date = new Date()): Promise<TaslakOkuSonuc> {
  const t = await db.kurulumTaslagi.findUnique({ where: { kullaniciId } });
  if (!t) return { var: false };
  if (simdi.getTime() - t.guncellendi.getTime() > TASLAK_LIMIT.omurGun * GUN_MS) {
    await db.kurulumTaslagi.deleteMany({ where: { kullaniciId } });
    return { var: false, silindi: "SURE_DOLDU" };
  }
  if (t.surum !== TASLAK_SURUM) {
    await db.kurulumTaslagi.deleteMany({ where: { kullaniciId } });
    return { var: false, silindi: "SURUM_UYUMSUZ" };
  }
  let veri: unknown;
  try { veri = JSON.parse(t.veriJson); } catch { veri = null; }
  if (!veri || typeof veri !== "object" || Array.isArray(veri)) {
    await db.kurulumTaslagi.deleteMany({ where: { kullaniciId } });
    return { var: false, silindi: "SURUM_UYUMSUZ" };
  }
  const taslak: KurulumTaslakKaydi = { adim: t.adim, surum: t.surum, veri: veri as Record<string, unknown>, guncellendi: t.guncellendi.toISOString(), olusturma: t.olusturma.toISOString() };
  return { var: true, taslak };
}

export interface TaslakKaydetGirdi {
  adim: number;
  veri: unknown;
  /** Önceki okuma/kayıttan gelen `guncellendi`. Verilirse ve sunucudaki farklıysa {cakisma:true} döner (yazılmaz). */
  beklenenGuncellendi?: string;
  /** true: çakışmayı yok say (son yazan kazanır) */
  zorla?: boolean;
}

export async function taslakKaydetCekirdek(kullaniciId: string, g: TaslakKaydetGirdi, simdi: Date = new Date()): Promise<TaslakKaydetSonuc> {
  if (!Number.isInteger(g.adim) || g.adim < 1 || g.adim > 4) return { tamam: false, mesaj: "Adım 1 ile 4 arasında olmalı." };
  if (!g.veri || typeof g.veri !== "object" || Array.isArray(g.veri)) return { tamam: false, mesaj: "Taslak verisi geçersiz." };
  const veri = satirlariTemizle(g.veri as Record<string, unknown>);
  const satirlar = (veri as { satirlar?: unknown }).satirlar;
  if (Array.isArray(satirlar) && satirlar.length > TASLAK_LIMIT.satir) return { tamam: false, mesaj: `Taslak en fazla ${TASLAK_LIMIT.satir} satır içerebilir (şu an ${satirlar.length}).` };
  let json: string;
  try { json = JSON.stringify(veri); } catch { return { tamam: false, mesaj: "Taslak verisi geçersiz." }; }
  if (Buffer.byteLength(json, "utf8") > TASLAK_LIMIT.bayt) return { tamam: false, mesaj: "Taslak çok büyük (en fazla 1 MB). Satır sayısını azaltın." };

  const var_ = await db.kurulumTaslagi.findUnique({ where: { kullaniciId }, select: { guncellendi: true } });
  if (var_ && g.beklenenGuncellendi && !g.zorla && var_.guncellendi.toISOString() !== g.beklenenGuncellendi) {
    return { tamam: false, cakisma: true, mesaj: "Taslak başka bir sekmede ya da cihazda değiştirilmiş. Yenileyip devam edin." };
  }
  const t = await db.kurulumTaslagi.upsert({
    where: { kullaniciId },
    create: { kullaniciId, adim: g.adim, surum: TASLAK_SURUM, veriJson: json, olusturma: simdi, guncellendi: simdi },
    update: { adim: g.adim, surum: TASLAK_SURUM, veriJson: json, guncellendi: simdi },
    select: { guncellendi: true },
  });
  return { tamam: true, guncellendi: t.guncellendi.toISOString() };
}

/**
 * Taslağı fiziksel siler. DenetimIzi.siteId zorunlu olduğundan iz yalnız kullanıcının en az bir sitesi varsa (ek site senaryosu) yazılır;
 * içerik YAZILMAZ. İlk site kurulumunda (henüz site yok) iz yazılamaz: bilinen sınır.
 */
export async function taslakSilCekirdek(kullaniciId: string, neden = "Kullanıcı taslağı sildi"): Promise<TaslakSilSonuc> {
  const n = await db.kurulumTaslagi.deleteMany({ where: { kullaniciId } });
  if (n.count > 0) {
    const rol = await db.kullaniciRol.findFirst({ where: { kullaniciId, rol: "YONETICI" }, select: { siteId: true } });
    if (rol) await db.denetimIzi.create({ data: { siteId: rol.siteId, tablo: "KurulumTaslagi", kayitId: kullaniciId, islem: "SIL", kullanici: "yonetici", kullaniciId, neden } });
  }
  return { tamam: true, silindi: n.count > 0 };
}
