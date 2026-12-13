"use server";
// KY-F: kaydın altındaki "değişiklik izi" + daire kişi listesi (düzeltme talebi düğmesi için). SALT OKUR.
// Not (backend'e): bu dosya frontend'in geçici okuyucusudur; backend isterse duzeltme.ts'e taşıyıp action'ı oradan sarabilir. Yazma yok.
// KVKK: iz satırlarında kişi değerleri (önceki/sonraki) ASLA dönmez; yalnız hangi alanların değiştiği, kim, ne zaman, neden.
import { db } from "@/lib/db";
import { aktifBaglam, YetkiHatasi } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { siteGetir } from "./daireler";

export type IzTablo = "Odeme" | "Gider" | "Tahakkuk" | "Kisi";
export interface IzSatiri { id: string; zaman: string; islem: string; kullanici: string | null; neden: string | null; talepEden: string | null; onaylayan: string | null; alanlar: string[] }
export type IzSonuc = { ok: true; izler: IzSatiri[] } | { ok: false; hata: string };

const TABLOLAR: IzTablo[] = ["Odeme", "Gider", "Tahakkuk", "Kisi"];
const ANLAMLI = new Set(["DUZELT", "IPTAL", "GERI_ALINDI"]);

function json(s: string | null): Record<string, unknown> {
  if (!s) return {};
  try { const v = JSON.parse(s); return v && typeof v === "object" ? (v as Record<string, unknown>) : {}; } catch { return {}; }
}

/** Kaydın düzeltme/iptal geçmişi (en yeni üstte). okuma.mali gerekir. */
export async function degisiklikIzi(tablo: IzTablo, kayitId: string): Promise<IzSonuc> {
  try {
    await izinGerekli("okuma.mali");
    if (!TABLOLAR.includes(tablo)) return { ok: false, hata: "Kayıt türü geçersiz." };
    const site = await siteGetir();
    const satirlar = await db.denetimIzi.findMany({ where: { siteId: site.id, tablo, kayitId, islem: { in: [...ANLAMLI] } }, orderBy: { zaman: "desc" }, take: 20 });
    return {
      ok: true,
      izler: satirlar.map((s) => {
        const once = json(s.onceki), sonra = json(s.sonraki);
        const alanlar = Object.keys(sonra).filter((k) => !["talepEden", "onaylayan", "talepId", "durum"].includes(k) && JSON.stringify(once[k]) !== JSON.stringify(sonra[k]));
        return {
          id: s.id, zaman: s.zaman.toISOString(), islem: s.islem, kullanici: s.kullanici, neden: s.neden,
          talepEden: typeof sonra.talepEden === "string" ? sonra.talepEden : null, onaylayan: typeof sonra.onaylayan === "string" ? sonra.onaylayan : null, alanlar,
        };
      }),
    };
  } catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    return { ok: false, hata: "Değişiklik geçmişi okunamadı." };
  }
}

export interface DaireKisisi { baglId: string; kisiId: string; ad: string; rol: string }
/** Daire kodundaki ("A-3") güncel kişiler. okuma.kisi yoksa adlar maskeli (K*** Y***). */
export async function daireKisileri(daireKod: string): Promise<{ ok: true; kisiler: DaireKisisi[] } | { ok: false; hata: string }> {
  try {
    await izinGerekli("okuma.mali");
    const b = await aktifBaglam();
    const gorur = await izinKontrol(b, "okuma.kisi");
    const [blok, no] = daireKod.split("-");
    if (!blok || !no) return { ok: true, kisiler: [] };
    const d = await db.daire.findFirst({ where: { siteId: b.siteId, no, blok: { ad: `${blok} Blok` } }, include: { kisiler: { where: { bitis: null }, include: { kisi: true } } } });
    const maske = (ad: string) => ad.split(" ").map((p) => (p ? `${p[0]}***` : p)).join(" ");
    return { ok: true, kisiler: (d?.kisiler ?? []).map((k) => ({ baglId: k.id, kisiId: k.kisiId, ad: gorur ? k.kisi.ad : maske(k.kisi.ad), rol: k.rol })) };
  } catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    return { ok: false, hata: "Kişiler okunamadı." };
  }
}
