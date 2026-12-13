import { createHash } from "node:crypto";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { eslestir, ekstreOku, type AcikTahakkuk, type Baglam, type DaireBilgi, type EkstreSatiri, type SatirSonucu } from "@sitezeka/eslestirme";
import { db } from "@/lib/db";
import { siteGetir } from "./daireler";
import type { BankaSatir, BankaVeri } from "./banka-tipler";

export const demoModuAcik = () => process.env.DEMO_MODE !== "false";
const iso = (d: Date) => istanbulTarihi(d);

/** Eşleştirme bağlamı DB'den kurulur (packages/eslestirme/tests/fixture.ts ile aynı mantık). */
async function baglamlariKur(siteId: string, tarihler: string[]) {
  const [daireler, tahakkuklar, odemeler] = await Promise.all([
    db.daire.findMany({ where: { siteId }, include: { blok: true, kisiler: { where: { bitis: null }, include: { kisi: true } } } }),
    db.tahakkuk.findMany({ where: { siteId, durum: "AKTIF" }, include: { kalem: true, daire: { include: { blok: true } } } }),
    db.odeme.findMany({ where: { siteId, durum: "AKTIF", kaynak: { not: "DEVIR" } }, include: { mahsuplar: { where: { tur: "ANAPARA" } } } }),
  ]);
  const kodlar = new Map(daireler.map((d) => [d.id, `${daireKodu(d.blok.ad, d.no)}`]));
  const bilgi: DaireBilgi[] = daireler.map((d) => {
    const kod = kodlar.get(d.id)!;
    const [blok, no] = kod.split("-") as [string, string];
    return {
      kod, blok, no,
      kisiler: d.kisiler.map((k) => {
        const parca = k.kisi.ad.trim().split(/\s+/);
        const soyad = parca.length > 1 ? parca.pop()! : "";
        return { ad: parca.join(" "), soyad, rol: k.rol === "MALIK" ? ("malik" as const) : ("kiraci" as const) };
      }),
    };
  });
  const sonuc = new Map<string, Baglam>();
  for (const tarih of tarihler) {
    const odenen = new Map<string, number>();
    for (const o of odemeler) {
      if (iso(o.tarih) >= tarih) continue;
      for (const m of o.mahsuplar) odenen.set(m.tahakkukId, (odenen.get(m.tahakkukId) ?? 0) + m.tutarKurus);
    }
    const acik: AcikTahakkuk[] = [];
    for (const t of tahakkuklar) {
      if (t.donem > tarih.slice(0, 7)) continue;
      const kalan = t.tutarKurus - (odenen.get(t.id) ?? 0);
      if (kalan > 0) acik.push({ daire: kodlar.get(t.daireId)!, kalem: t.kalem.kod, donem: t.donem, tutarKurus: kalan });
    }
    sonuc.set(tarih, { daireler: bilgi, acikTahakkuklar: acik });
  }
  return { sonuc, bilgi, kodlar };
}

/** Bekleyen (YENI / ASKIDA) hareketleri motorla eşleştirir. Hiçbir şey kaydetmez. */
export async function bankaVeriGetir(): Promise<BankaVeri> {
  const site = await siteGetir();
  const [hareketler, onayliSayisi] = await Promise.all([
    db.bankaHareket.findMany({ where: { siteId: site.id, durum: { in: ["YENI", "ASKIDA"] } }, orderBy: [{ tarih: "asc" }, { olusturma: "asc" }, { id: "asc" }] }),
    db.bankaHareket.count({ where: { siteId: site.id, durum: "ONAYLI" } }),
  ]);
  const demoMode = demoModuAcik();
  if (hareketler.length === 0) return { satirlar: [], daireler: [], demoMode, onayliSayisi };

  const satirlar: EkstreSatiri[] = hareketler.map((h, i) => ({
    sira: i + 1, tarih: iso(h.tarih), aciklama: h.aciklama, tutarKurus: h.tutarKurus, bakiyeKurus: null,
  }));
  const tarihler = [...new Set(satirlar.map((s) => s.tarih))];
  const { sonuc: baglamlar, bilgi } = await baglamlariKur(site.id, tarihler);

  const bySira = new Map<number, SatirSonucu>();
  for (const tarih of tarihler) {
    const grup = satirlar.filter((s) => s.tarih === tarih);
    for (const r of await eslestir(grup, baglamlar.get(tarih)!, { demoMode })) bySira.set(r.satir.sira, r);
  }
  const sakinOf = new Map(bilgi.map((d) => [d.kod, d.kisiler.map((k) => `${k.ad} ${k.soyad}`.trim()).join(", ")]));

  return {
    demoMode,
    onayliSayisi,
    daireler: bilgi.map((d) => ({ kod: d.kod, sakin: sakinOf.get(d.kod) || "Sakin kaydı yok" }))
      .sort((a, b) => a.kod.split("-")[0]!.localeCompare(b.kod.split("-")[0]!) || Number(a.kod.split("-")[1]) - Number(b.kod.split("-")[1])),
    satirlar: hareketler.map((h, i): BankaSatir => {
      const r = bySira.get(i + 1)!;
      const o = r.oneri;
      return {
        id: h.id, sira: i + 1, tarih: r.satir.tarih, aciklama: h.aciklama, tutarKurus: h.tutarKurus,
        tur: o?.tur ?? null, durum: r.durum, daire: o?.daire, sakin: o?.daire ? sakinOf.get(o.daire) : undefined,
        kalem: o?.kalem, donem: o?.donem, kategori: o?.kategori, guven: o?.guven ?? 0, nedenler: o?.nedenler ?? [],
        kaynak: o?.kaynak ?? null, kayitDurumu: h.durum,
      };
    }),
  };
}

/** CSV'yi BankaHareket (YENI) olarak içe aktarır. Aynı dosya/satır ikinci kez eklenmez. */
export async function ekstreIceAktar(csv: string): Promise<{ toplam: number; eklenen: number; tekrar: number }> {
  const site = await siteGetir();
  const satirlar = ekstreOku(csv); // geçersizse EkstreHatasi
  const ham = csv.replace(/^﻿/, "").split(/\r?\n/).filter((s) => s.trim() !== "").slice(1);
  if (ham.length !== satirlar.length) throw new Error("Ekstre satırları okunamadı");
  const dosyaHash = createHash("sha256").update(csv).digest("hex");
  const mevcut = new Set((await db.bankaHareket.findMany({ where: { siteId: site.id, dosyaHash }, select: { hamSatir: true } })).map((h) => h.hamSatir));
  const yeni = satirlar.map((s, i) => ({ s, h: ham[i]! })).filter((x) => !mevcut.has(x.h));
  if (yeni.length > 0) {
    await db.bankaHareket.createMany({
      data: yeni.map(({ s, h }) => ({
        siteId: site.id, tarih: new Date(`${s.tarih}T00:00:00.000Z`), aciklama: s.aciklama, tutarKurus: s.tutarKurus,
        hamSatir: h, dosyaHash, durum: "YENI" as const,
      })),
    });
  }
  if (yeni.length > 0) {
    // İZ-1: tek özet iz (satır başına değil). kayitId = aktarım kimliği (dosya özeti; aynı dosya ikinci kez eklenmez).
    await db.denetimIzi.create({
      data: { siteId: site.id, tablo: "BankaHareket", kayitId: dosyaHash, islem: "OLUSTUR", kullanici: "yonetici", sonraki: JSON.stringify({ aktarimKimligi: dosyaHash.slice(0, 12), eklenen: yeni.length, tekrar: satirlar.length - yeni.length, toplam: satirlar.length }), neden: `Banka ekstresi: ${yeni.length} hareket içe aktarıldı` },
    });
  }
  return { toplam: satirlar.length, eklenen: yeni.length, tekrar: satirlar.length - yeni.length };
}
