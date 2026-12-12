"use server";
// PDF-1: yönetici eşlik mesajı metinleri (site başına). Şema değişikliği yok: IletisimSablon satırları (kod HD_MESAJ_*, aktif=false → iletişim şablon listesinde görünmez).
// Metinler tutar içermez; yer tutucular {ad} {daire} {site}. Hiçbir şey dışarı gönderilmez: yönetici kopyalayıp kendisi gönderir.
import { db } from "@/lib/db";
import { YetkiHatasi, aktifBaglam } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { ESLEME_ANAHTAR, MESAJ_ENCOK_UZUNLUK, TON_ADI, TONLAR, VARSAYILAN_MESAJLAR, type Ton } from "@/lib/hesap-durumu";
import { siteGetir } from "./daireler";
import { KULLANICI } from "./finans-ortak";

export type MesajSonuc = { ok: true; mesajlar: Record<Ton, string> } | { ok: false; hata: string };

/** Kayıtlı (düzenlenmiş) metinler; yoksa varsayılan. Okuma: okuma.mali + iletisim.gonder. */
export async function kayitliMesajlar(): Promise<Record<Ton, string>> {
  const b = await aktifBaglam();
  if (!(await izinKontrol(b, "okuma.mali")) || !(await izinKontrol(b, "iletisim.gonder"))) throw new YetkiHatasi("Bu mesaj metinlerini görmek için iletişim yetkisi gerekir.");
  const site = await siteGetir();
  const satirlar = await db.iletisimSablon.findMany({ where: { siteId: site.id, kod: { in: TONLAR.map(ESLEME_ANAHTAR) } } });
  const sonuc = { ...VARSAYILAN_MESAJLAR };
  for (const t of TONLAR) { const s = satirlar.find((x) => x.kod === ESLEME_ANAHTAR(t)); if (s?.sms) sonuc[t] = s.sms; }
  return sonuc;
}

async function sar(f: () => Promise<Record<Ton, string>>): Promise<MesajSonuc> {
  try { return { ok: true, mesajlar: await f() }; }
  catch (e) { if (e instanceof YetkiHatasi) return { ok: false, hata: e.message }; console.error("[hesap-durumu-mesaj]", e); return { ok: false, hata: "Mesaj metni kaydedilemedi; hiçbir şey değişmedi." }; }
}

export async function hesapDurumuMesajKaydet(ton: Ton, metin: string): Promise<MesajSonuc> {
  return sar(async () => {
    if (!TONLAR.includes(ton)) throw new YetkiHatasi("Geçersiz ton.");
    const m = String(metin ?? "").trim();
    if (!m) throw new YetkiHatasi("Mesaj boş olamaz. Varsayılan metne dönmek için \"Varsayılana dön\" düğmesini kullanın.");
    if (m.length > MESAJ_ENCOK_UZUNLUK) throw new YetkiHatasi(`Mesaj en çok ${MESAJ_ENCOK_UZUNLUK} karakter olabilir.`);
    const b = await izinGerekli("iletisim.gonder");
    const site = await siteGetir();
    const kod = ESLEME_ANAHTAR(ton);
    await db.iletisimSablon.upsert({
      where: { siteId_kod: { siteId: site.id, kod } },
      create: { siteId: site.id, kod, ad: `Hesap durumu eşlik mesajı (${TON_ADI[ton]})`, ton, hukuki: true, sms: m, sistem: false, aktif: false },
      update: { sms: m },
    });
    await db.denetimIzi.create({ data: { siteId: site.id, tablo: "IletisimSablon", kayitId: kod, islem: "GUNCELLE", kullanici: b.oturum?.ad ?? KULLANICI, sonraki: JSON.stringify({ ton, uzunluk: m.length }), neden: "Hesap durumu eşlik mesajı düzenlendi" } });
    return kayitliMesajlar();
  });
}

export async function hesapDurumuMesajSifirla(ton: Ton): Promise<MesajSonuc> {
  return sar(async () => {
    if (!TONLAR.includes(ton)) throw new YetkiHatasi("Geçersiz ton.");
    const b = await izinGerekli("iletisim.gonder");
    const site = await siteGetir();
    const kod = ESLEME_ANAHTAR(ton);
    // Kayıt silinmez ilkesi: sıfırlama = varsayılan metni geri yazmak.
    await db.iletisimSablon.updateMany({ where: { siteId: site.id, kod }, data: { sms: VARSAYILAN_MESAJLAR[ton] } });
    await db.denetimIzi.create({ data: { siteId: site.id, tablo: "IletisimSablon", kayitId: kod, islem: "GUNCELLE", kullanici: b.oturum?.ad ?? KULLANICI, sonraki: JSON.stringify({ ton, varsayilan: true }), neden: "Hesap durumu eşlik mesajı varsayılana döndürüldü" } });
    return kayitliMesajlar();
  });
}
