"use server";
// UY-1: Üye listesinden toplu e-posta hazırlığı. SİSTEM E-POSTA GÖNDERMEZ: yalnız alıcı adresi + ton önerisi döner; metni yönetici kopyalar.
// Yetki: okuma.mali + iletisim.gonder (hesapDurumuYetki) + okuma.kisi (adres görmek). DenetimIzi'ne yalnız tür ve sayı yazılır (içerik/adres yok).
import { db } from "@/lib/db";
import { YetkiHatasi } from "@/lib/oturum";
import { izinGerekli } from "@/lib/yetki";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { tonSec, type Rol, type Ton } from "@/lib/hesap-durumu";
import { epostaGecerli } from "@sitezeka/iletisim";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { gecikmisAidatAySayisi } from "./hesap-durumu";
import { hesapDurumuYetki } from "./hesap-durumu-uretim";
import { KULLANICI } from "./finans-ortak";

export interface EpostaIstegi { kisiId: string; daire: string; rol: Rol }
export interface EpostaOgesi { kisiId: string; daire: string; rol: Rol; ad: string; eposta: string | null; ton: Ton; atlama?: string }
export type EpostaPaketi = { ok: true; siteAd: string; bugun: string; ogeler: EpostaOgesi[] } | { ok: false; hata: string };

const ENCOK = 200;

export async function epostaPaketiGetir(istek: EpostaIstegi[]): Promise<EpostaPaketi> {
  try {
    await hesapDurumuYetki();
    await izinGerekli("okuma.kisi");
    if (!Array.isArray(istek) || istek.length === 0) return { ok: false, hata: "Kişi seçilmedi." };
    if (istek.length > ENCOK) return { ok: false, hata: `Tek seferde en çok ${ENCOK} kişi için e-posta hazırlanır.` };
    const site = await siteGetir();
    const kisiIdler = [...new Set(istek.map((i) => String(i.kisiId)))];
    const [kayit, daireler] = await Promise.all([
      db.daireKisi.findMany({ where: { siteId: site.id, kisiId: { in: kisiIdler }, bitis: null }, include: { kisi: true, daire: { include: { blok: true } } } }),
      daireleriGetir(),
    ]);
    const dairelerMap = new Map(daireler.map((d) => [d.id, d]));
    const ogeler: EpostaOgesi[] = istek.map((i): EpostaOgesi => {
      const rol: Rol = i.rol === "KIRACI" ? "KIRACI" : "MALIK";
      const kod = kodNorm(String(i.daire));
      const k = kayit.find((x) => x.kisiId === i.kisiId && x.rol === rol && daireKodu(x.daire.blok.ad, x.daire.no) === kod);
      const d = dairelerMap.get(kod);
      if (!k || !d) return { kisiId: i.kisiId, daire: kod, rol, ad: "", eposta: null, ton: "BILGI", atlama: "Bu kişi artık bu bağımsız bölümde bu görevde değil." };
      const eposta = k.kisi.eposta?.trim() || null;
      const ton = tonSec(gecikmisAidatAySayisi(d));
      if (!eposta || !epostaGecerli(eposta)) return { kisiId: k.kisiId, daire: d.id, rol, ad: k.kisi.ad, eposta: null, ton, atlama: eposta ? "E-posta adresi geçersiz görünüyor." : "E-posta adresi kayıtlı değil." };
      return { kisiId: k.kisiId, daire: d.id, rol, ad: k.kisi.ad, eposta, ton };
    });
    return { ok: true, siteAd: site.ad, bugun: BUGUN, ogeler };
  } catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error("[uyeler-actions] epostaPaketiGetir", e);
    return { ok: false, hata: "E-posta listesi hazırlanamadı. Tekrar deneyin." };
  }
}

export type EpostaEylemi = "KOPYALA_KONU" | "KOPYALA_GOVDE" | "KOPYALA_ADRES" | "MAILTO";

/** Kopyalama / e-posta programında açma eylemini kaydeder. İçerik ve adres YAZILMAZ: yalnız tür ve sayı. PDF indirmeleri PDF uçlarında zaten kaydedilir. */
export async function epostaEylemIzi(tur: EpostaEylemi, adet: number): Promise<{ ok: boolean }> {
  try {
    if (!["KOPYALA_KONU", "KOPYALA_GOVDE", "KOPYALA_ADRES", "MAILTO"].includes(tur)) return { ok: false };
    const b = await izinGerekli("iletisim.gonder");
    const site = await siteGetir();
    await db.denetimIzi.create({
      data: { siteId: site.id, tablo: "UyeEposta", kayitId: "toplu", islem: "OLUSTUR", kullanici: b.oturum?.ad ?? KULLANICI, sonraki: JSON.stringify({ tur, adet: Math.max(1, Math.min(adet | 0, ENCOK)), tarih: BUGUN }), neden: "Üye e-posta hazırlığı (içerik ve adres kaydedilmez; sistem e-posta göndermez)" },
    });
    return { ok: true };
  } catch (e) {
    if (!(e instanceof YetkiHatasi)) console.error("[uyeler-actions] epostaEylemIzi", e);
    return { ok: false };
  }
}
