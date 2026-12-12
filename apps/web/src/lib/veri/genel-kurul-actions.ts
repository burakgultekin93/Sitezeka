"use server";
import { izinMesaji } from "@/lib/yetki";
import { demoModuAcik } from "@/lib/oturum-imza";

import { gundemeBagliMi, oyKullanabilirMi, vekaletKontrol } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { siteGetir } from "./daireler";
import { iptalYukumluluguEkle } from "./genel-kurul-gk5";
import {
  hazirunDurumu, kararAlinmazMi, kararMetni, kodSirala, malikListesi, motorDaireleri, motorKatilimlari, toplantiGetir, type KatilimSatiri,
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
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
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
    return { ok: false, hata: `Vekil sınırı aşıldı: bir vekil en fazla ${v.sinir} bölümü temsil edebilir (K-19, kaynağı kontrol edin). Kayıt yapılmadı.` };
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
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const site = await siteGetir();
  const t = await toplantiGetir();
  if (!["KABUL", "RET", "CEKIMSER"].includes(girdi.deger)) return { ok: false, hata: "Geçersiz oy değeri" };
  // GK-5 (GK-08): karar yalnız gündem maddesine bağlı alınır; gündem dışı öneri "dilek ve temenni" olarak kaydedilir.
  const gb = gundemeBagliMi(girdi.gundemId, t.gundem.map((g) => g.id));
  if (!gb.ok) return { ok: false, hata: gb.hata };
  // GK-5 (ONAY-60): ibra edilen yönetici/denetçi malik ibra maddesinde oy kullanamaz.
  const gd = t.gundem.find((g) => g.id === girdi.gundemId)!;
  const oyHak = oyKullanabilirMi({ ibra: gd.ibra, ibraEdilenDaireler: gd.ibraEdilenDaireKodlari }, girdi.daireKod);
  if (!oyHak.ok) return { ok: false, hata: `${girdi.daireKod}: ${oyHak.yazi}.` };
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
  if (!demoModuAcik()) return { ok: false, hata: "Bu işlem yalnızca demo modunda kullanılabilir." };
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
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
 * Hızlı demo oylaması (deterministik, madde bazında farklı senaryo; hazır bölüm sayısı n'e göre oranlanır):
 *  1 divan: oybirliğine yakın · 2 ibra: tartışmalı kabul · 3 denetçi raporu: kabul ·
 *  4 işletme projesi/aidat: SAYI çoğunluğu var, ARSA PAYI çoğunluğu yok (en küçük paylı bölümler kabul, büyükler ret) ·
 *  5 yönetici seçimi: kabul · dilek-temenni: oylama yok (karar alınmaz).
 * Sonuçları hesaplayan nisap motorudur; burada yalnızca oy dağılımı kurulur. Katılım yoksa önce hizliDemoKatilim çalışır.
 */
export async function hizliDemoOylama(): Promise<IslemSonucu> {
  if (!demoModuAcik()) return { ok: false, hata: "Bu işlem yalnızca demo modunda kullanılabilir." };
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const site = await siteGetir();
  let t = await toplantiGetir();
  if (t.katilimlar.length === 0) t = (await hizliDemoKatilim(), await toplantiGetir());
  const malikler = await malikListesi();
  const pay = new Map(malikler.map((m) => [m.kod, m.arsaPayi]));
  const hazir = t.katilimlar.map((k) => k.daireKod).sort(kodSirala);
  const n = hazir.length;
  const kucukPayIlk = [...hazir].sort((a, b) => (pay.get(a) ?? 0) - (pay.get(b) ?? 0) || kodSirala(a, b));
  const buyukPayIlk = [...kucukPayIlk].reverse();
  // sira -> [kabul oranı, kabul edenlerin seçimi]
  const SENARYO: Record<number, { oran: number; sira: string[] }> = {
    1: { oran: 0.97, sira: hazir },
    2: { oran: 0.81, sira: buyukPayIlk },
    3: { oran: 0.91, sira: hazir },
    4: { oran: 0.765, sira: kucukPayIlk },
    5: { oran: 0.85, sira: hazir },
  };
  let yazilan = 0;
  for (const g of t.gundem) {
    if (kararAlinmazMi(g.baslik)) continue;
    const s = SENARYO[g.sira] ?? { oran: 0.85, sira: hazir };
    // Madde 4: kabul sayısı tam 25 (sayı çoğunluğu: 48 bölümün yarısından fazla), en küçük paylılar kabul => pay < 6001 (deterministik)
    const kabulSayi = g.sira === 4 ? Math.min(n, 25) : Math.round(n * s.oran);
    const kabulSet = new Set(s.sira.slice(0, kabulSayi));
    const digerleri = hazir.filter((k) => !kabulSet.has(k));
    for (const kod of hazir) {
      const j = digerleri.indexOf(kod);
      // diğerleri: 2 RET, 1 ÇEKİMSER döngüsü (madde 4'te hepsi RET)
      const deger = kabulSet.has(kod) ? "KABUL" : g.sira === 4 || j % 3 !== 2 ? "RET" : "CEKIMSER";
      const d = await daireBul(site.id, kod);
      if (!d) continue;
      await db.oy.upsert({
        where: { gundemId_daireId: { gundemId: g.id, daireId: d.id } },
        create: { siteId: site.id, toplantiId: t.id, gundemId: g.id, daireId: d.id, deger }, update: { deger },
      });
      yazilan++;
    }
  }
  return { ok: true, mesaj: `${n} hazır bölüm oy kullandı (demo oylaması, ${yazilan} oy)` };
}

/** Oylardan karar kayıtlarını (yeniden) üretir; sonuçlar nisap motorundan gelir. */
export async function kararlariOlustur(): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const site = await siteGetir();
  const t = await toplantiGetir();
  if (t.oylar.length === 0) return { ok: false, hata: "Oy kaydı yok" };
  const r = await hazirunDurumu(t.katilimlar, t.oylar);
  let adet = 0;
  for (const g of r.gundem) {
    const gd = t.gundem.find((x) => x.id === g.gundemId)!;
    if (kararAlinmazMi(gd.baslik)) continue; // dilek-temenni: karar defterine yazılmaz
    adet++;
    const veri = {
      metin: kararMetni(gd.sira, g.sonuc), sonuc: g.sonuc, kabulOy: g.kabulOy, retOy: g.retOy, cekimserOy: g.cekimserOy,
      kabulPay: g.kabulPay, retPay: g.retPay, cekimserPay: g.cekimserPay,
    };
    const k = await db.karar.upsert({
      where: { gundemId: g.gundemId }, create: { siteId: site.id, toplantiId: t.id, gundemId: g.gundemId, ...veri }, update: veri,
    });
    await db.denetimIzi.create({ data: { siteId: site.id, tablo: "Karar", kayitId: k.id, islem: "OLUSTUR", kullanici: "demo-yonetici", sonraki: JSON.stringify({ sira: gd.sira, sonuc: g.sonuc }) } });
    // GK-5: iptal süresi hatırlatması takvime (yalnız bilgi).
    await iptalYukumluluguEkle(site.id, `${t.birinciTarih.slice(0, 4)}/${gd.sira}`, t.birinciTarih, "demo-yonetici");
  }
  return { ok: true, mesaj: `${adet} karar üretildi` };
}

/** Yalnızca DEMO: genel kurul katılım/oy/karar kayıtlarını siler (demo sıfırlama; denetim izine yazılır). */
export async function demoSifirla(): Promise<IslemSonucu> {
  if (!demoModuAcik()) return { ok: false, hata: "Sıfırlama yalnızca demo modunda kullanılabilir." };
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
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
