"use server";

import { nisapHesapla, vekaletKontrol } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { siteGetir } from "./daireler";
import {
  hazirunDurumu, kararMetni, kodSirala, malikListesi, motorDaireleri, motorKatilimlari, toplantiGetir, type KatilimSatiri,
} from "./genel-kurul";

export interface IslemSonucu { ok: boolean; hata?: string; mesaj?: string }

async function daireBul(siteId: string, kod: string) {
  const [blok, no] = kod.split("-");
  const d = await db.daire.findFirst({ where: { siteId, no: no ?? "", blok: { ad: `${blok} Blok` } } });
  return d;
}

/**
 * Katılım kaydı. Vekil ise vekaletKontrol çalışır; vekil sınırı aşılırsa KAYDEDİLMEZ ve hata döner (K-19, DOĞRULANMADI).
 */
export async function katilimKaydet(girdi: {
  daireKod: string; katilanAd: string; vekilMi?: boolean; vekaletVerenAd?: string; vekaletBelgeNo?: string;
}): Promise<IslemSonucu> {
  const site = await siteGetir();
  const [t, malikler] = await Promise.all([toplantiGetir(), malikListesi()]);
  const d = await daireBul(site.id, girdi.daireKod);
  const katilanAd = girdi.katilanAd?.trim();
  if (!d) return { ok: false, hata: `Daire bulunamadı: ${girdi.daireKod}` };
  if (!katilanAd) return { ok: false, hata: "Katılan kişinin adı gerekli" };
  const vekilMi = !!girdi.vekilMi;
  if (vekilMi && !girdi.vekaletBelgeNo?.trim()) return { ok: false, hata: "Vekil için vekâletname belge no gerekli" };

  const yeni: KatilimSatiri = {
    daireKod: girdi.daireKod, katilanAd, vekilMi, vekaletVerenAd: girdi.vekaletVerenAd ?? null, vekaletBelgeNo: girdi.vekaletBelgeNo?.trim() ?? null,
  };
  const liste = [...t.katilimlar.filter((k) => k.daireKod !== girdi.daireKod), yeni];
  const v = vekaletKontrol(motorKatilimlari(liste), motorDaireleri(malikler).length);
  if (vekilMi && v.dusenDaireler.includes(girdi.daireKod)) {
    return { ok: false, hata: `Vekil sınırı aşıldı: bir vekil en fazla ${v.sinir} bölümü temsil edebilir (K-19, DOĞRULANMADI). Kayıt yapılmadı.` };
  }
  const vekaletVeren = vekilMi && girdi.vekaletVerenAd
    ? (await db.kisi.findFirst({ where: { siteId: site.id, ad: girdi.vekaletVerenAd } }))?.id ?? null
    : null;
  const veri = { katilanAd, vekilMi, vekaletVerenKisiId: vekaletVeren, vekaletBelgeNo: vekilMi ? girdi.vekaletBelgeNo!.trim() : null };
  const k = await db.katilim.upsert({
    where: { toplantiId_daireId: { toplantiId: t.id, daireId: d.id } },
    create: { siteId: site.id, toplantiId: t.id, daireId: d.id, ...veri }, update: veri,
  });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "Katilim", kayitId: k.id, islem: "OLUSTUR", kullanici: "demo-yonetici", sonraki: JSON.stringify({ daire: girdi.daireKod, vekilMi }) } });
  return { ok: true };
}

export async function oyKaydet(girdi: { gundemId: string; daireKod: string; deger: "KABUL" | "RET" | "CEKIMSER" }): Promise<IslemSonucu> {
  const site = await siteGetir();
  const t = await toplantiGetir();
  if (!["KABUL", "RET", "CEKIMSER"].includes(girdi.deger)) return { ok: false, hata: "Geçersiz oy değeri" };
  if (!t.gundem.some((g) => g.id === girdi.gundemId)) return { ok: false, hata: "Gündem maddesi bulunamadı" };
  if (!t.katilimlar.some((k) => k.daireKod === girdi.daireKod)) return { ok: false, hata: "Önce katılım kaydı gerekli" };
  const d = await daireBul(site.id, girdi.daireKod);
  if (!d) return { ok: false, hata: "Daire bulunamadı" };
  await db.oy.upsert({
    where: { gundemId_daireId: { gundemId: girdi.gundemId, daireId: d.id } },
    create: { siteId: site.id, toplantiId: t.id, gundemId: girdi.gundemId, daireId: d.id, deger: girdi.deger }, update: { deger: girdi.deger },
  });
  return { ok: true };
}

/** Demo: ilk `adet` bölüm bizzat katılır (varsayılan 32), sonrası katılmaz. Tek tık. */
export async function hizliDemoKatilim(adet = 32): Promise<IslemSonucu> {
  const site = await siteGetir();
  const [t, malikler] = await Promise.all([toplantiGetir(), malikListesi()]);
  const secili = malikler.slice(0, Math.max(0, adet));
  for (const m of secili) {
    const d = await db.daire.findUniqueOrThrow({ where: { id: m.daireId } });
    const veri = { katilanAd: m.malikler[0] ?? "Demo Malik", vekilMi: false, vekaletVerenKisiId: null, vekaletBelgeNo: null };
    await db.katilim.upsert({
      where: { toplantiId_daireId: { toplantiId: t.id, daireId: d.id } },
      create: { siteId: site.id, toplantiId: t.id, daireId: d.id, ...veri }, update: veri,
    });
  }
  return { ok: true, mesaj: `${secili.length} bölüm katıldı (demo)` };
}

/**
 * Hızlı demo oylaması (deterministik): her gündem maddesinde hazır bulunan bölümlerin %yuzde'si KABUL
 * (kod sırasına göre ilkler), kalanı sırayla RET / ÇEKİMSER. Katılım yoksa önce hizliDemoKatilim çalışır.
 */
export async function hizliDemoOylama(yuzde = 85): Promise<IslemSonucu> {
  const site = await siteGetir();
  let t = await toplantiGetir();
  if (t.katilimlar.length === 0) t = (await hizliDemoKatilim(), await toplantiGetir());
  const hazir = t.katilimlar.map((k) => k.daireKod).sort(kodSirala);
  const p = Math.min(100, Math.max(0, Math.round(yuzde)));
  const kabul = Math.round((hazir.length * p) / 100);
  for (const g of t.gundem) {
    for (let i = 0; i < hazir.length; i++) {
      const deger = i < kabul ? "KABUL" : (i - kabul) % 2 === 0 ? "RET" : "CEKIMSER";
      const d = await daireBul(site.id, hazir[i]!);
      if (!d) continue;
      await db.oy.upsert({
        where: { gundemId_daireId: { gundemId: g.id, daireId: d.id } },
        create: { siteId: site.id, toplantiId: t.id, gundemId: g.id, daireId: d.id, deger }, update: { deger },
      });
    }
  }
  return { ok: true, mesaj: `${hazir.length} hazır bölümün %${p}'i KABUL (demo oylaması)` };
}

/** Oylardan karar kayıtlarını (yeniden) üretir; sonuçlar nisap motorundan gelir. */
export async function kararlariOlustur(): Promise<IslemSonucu> {
  const site = await siteGetir();
  const t = await toplantiGetir();
  if (t.oylar.length === 0) return { ok: false, hata: "Oy kaydı yok" };
  const r = await hazirunDurumu(t.katilimlar, t.oylar);
  for (const g of r.gundem) {
    const gd = t.gundem.find((x) => x.id === g.gundemId)!;
    const veri = {
      metin: kararMetni(gd.sira, g.sonuc), sonuc: g.sonuc, kabulOy: g.kabulOy, retOy: g.retOy, cekimserOy: g.cekimserOy,
      kabulPay: g.kabulPay, retPay: g.retPay, cekimserPay: g.cekimserPay,
    };
    const k = await db.karar.upsert({
      where: { gundemId: g.gundemId }, create: { siteId: site.id, toplantiId: t.id, gundemId: g.gundemId, ...veri }, update: veri,
    });
    await db.denetimIzi.create({ data: { siteId: site.id, tablo: "Karar", kayitId: k.id, islem: "OLUSTUR", kullanici: "demo-yonetici", sonraki: JSON.stringify({ sira: gd.sira, sonuc: g.sonuc }) } });
  }
  return { ok: true, mesaj: `${r.gundem.length} karar üretildi` };
}

/** Yalnızca DEMO: genel kurul katılım/oy/karar kayıtlarını siler (demo sıfırlama; denetim izine yazılır). */
export async function demoSifirla(): Promise<IslemSonucu> {
  const site = await siteGetir();
  const t = await toplantiGetir();
  await db.$transaction([
    db.karar.deleteMany({ where: { siteId: site.id, toplantiId: t.id } }),
    db.oy.deleteMany({ where: { siteId: site.id, toplantiId: t.id } }),
    db.katilim.deleteMany({ where: { siteId: site.id, toplantiId: t.id } }),
    db.denetimIzi.create({ data: { siteId: site.id, tablo: "Toplanti", kayitId: t.id, islem: "DUZELT", kullanici: "demo-yonetici", neden: "Demo sıfırlama: katılım/oy/karar temizlendi" } }),
  ]);
  return { ok: true, mesaj: "Genel kurul demo kayıtları sıfırlandı" };
}
