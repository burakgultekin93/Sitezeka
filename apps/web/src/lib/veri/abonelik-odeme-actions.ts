"use server";

// Ticari sürüm B4: "Ödemeyi yaptım" bildirimi. YAZMA KİLİDİ UYGULANMAZ (salt-okunur hesap ödeme yapabilmeli) ama yalnız YONETICI bildirebilir.
// Tutar sunucuda hesaplanır; istemci tutar gönderemez. Onay platform panelindedir.
import { FinansHatasi, type Sonuc } from "./finans-ortak";
import { odemeBildirimiOlustur, type OdemeBildirimGirdi } from "./abonelik-odeme";
import { YetkiHatasi, OturumHatasi, aktifBaglam, yetkiKontrol } from "@/lib/oturum";

export async function odemeBildir(girdi: OdemeBildirimGirdi): Promise<Sonuc<{ id: string; tutarKurus: number }>> {
  try {
    await yetkiKontrol(["YONETICI"]);
    const b = await aktifBaglam();
    const g = girdi && typeof girdi === "object" ? girdi : ({} as OdemeBildirimGirdi);
    const ad = b.oturum?.ad ?? "yonetici";
    const r = await odemeBildirimiOlustur(b.siteId, { donem: g.donem, havaleTarihi: String(g.havaleTarihi ?? ""), dekontNo: typeof g.dekontNo === "string" ? g.dekontNo : null }, ad);
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof FinansHatasi || e instanceof YetkiHatasi || e instanceof OturumHatasi) return { ok: false, hata: e.message };
    console.error("[odemeBildir]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; bildirim kaydedilmedi. Lütfen tekrar deneyin." };
  }
}
