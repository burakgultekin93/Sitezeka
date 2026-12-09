/**
 * P1-7b İcra dosyası listesi (spec docs/spec/hukuk-bilgi-bankasi.md §3.2, ONAY-19) + Avukat tanımı.
 * Kalan borç TABLODA YOK: her okumada bakiye motorundan (daireleriGetir -> bakiyeHesapla, anapara + gecikme tazminatı) gelir; elle girilmez.
 * Silme yok: dosya IPTAL/KAPANDI durumuna alınır, her değişiklik DenetimIzi'ne yazılır. Yetki kontrolü icra-actions.ts'tedir.
 * Kural: bir dairenin en fazla 1 ACIK dosyası olur (toplamlar daire borcunu iki kez saymaz). Tüm tutarlar kuruş (Int) + decimal toplam.
 * TASLAK — AVUKAT ONAYI BEKLİYOR; ürün icra başlatmaz, yalnız takip listesidir.
 */
import { HesapHatasi, kurusToplam, tamsayiKurus, tarihAyristir } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";

export class IcraHatasi extends Error {
  constructor(m: string) { super(m); this.name = "IcraHatasi"; }
}

export type IcraDurumu = "ACIK" | "KAPANDI" | "IPTAL";
const DURUMLAR: IcraDurumu[] = ["ACIK", "KAPANDI", "IPTAL"];
const KULLANICI = "yonetici";
const iso = (d: Date) => istanbulTarihi(d);
const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const kodDaire = (d: { blok: { ad: string }; no: string }) => `${daireKodu(d.blok.ad, d.no)}`;

// ---------------------------------------------------------------- avukat
export interface AvukatKaydi { id: string; ad: string; baroSicil: string | null; aktif: boolean; acikDosya: number }

export async function avukatListele(): Promise<AvukatKaydi[]> {
  const siteId = (await siteGetir()).id;
  const l = await db.avukat.findMany({ where: { siteId }, include: { icraDosyalari: { where: { siteId, durum: "ACIK" }, select: { id: true } } }, orderBy: [{ aktif: "desc" }, { ad: "asc" }] });
  return l.map((a) => ({ id: a.id, ad: a.ad, baroSicil: a.baroSicil, aktif: a.aktif, acikDosya: a.icraDosyalari.length }));
}

export async function avukatKaydet(g: { id?: string; ad: string; baroSicil?: string | null; aktif?: boolean }): Promise<{ id: string }> {
  const siteId = (await siteGetir()).id;
  const ad = g.ad?.trim();
  if (!ad) throw new IcraHatasi("Avukat adı zorunlu.");
  const veri = { ad, baroSicil: g.baroSicil?.trim() || null, ...(g.aktif === undefined ? {} : { aktif: g.aktif }) };
  if (g.id) {
    const onceki = await db.avukat.findFirst({ where: { id: g.id, siteId } });
    if (!onceki) throw new IcraHatasi("Avukat bulunamadı.");
    await db.$transaction(async (tx) => {
      await tx.avukat.update({ where: { id: g.id! }, data: veri });
      await tx.denetimIzi.create({ data: { siteId, tablo: "Avukat", kayitId: g.id!, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ ad: onceki.ad, baroSicil: onceki.baroSicil, aktif: onceki.aktif }), sonraki: JSON.stringify(veri), neden: "Avukat güncellendi" } });
    });
    return { id: g.id };
  }
  if (await db.avukat.findFirst({ where: { siteId, ad } })) throw new IcraHatasi("Bu adla bir avukat zaten kayıtlı.");
  const a = await db.$transaction(async (tx) => {
    const k = await tx.avukat.create({ data: { siteId, ...veri } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Avukat", kayitId: k.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify(veri), neden: "Avukat eklendi" } });
    return k;
  });
  return { id: a.id };
}

// ---------------------------------------------------------------- icra dosyası
export interface IcraDosyaSatiri {
  id: string; dosyaNo: string; daireKod: string; malikAd: string;
  avukatId: string | null; avukatAd: string; acilis: string; durum: IcraDurumu;
  takipKurus: number;
  /** Bakiye motorundan (anapara + gecikme tazminatı), hesap tarihine göre; tabloda saklanmaz. */
  kalanKurus: number; kalanAnaparaKurus: number; kalanTazminatKurus: number;
  not: string | null;
}
export interface IcraFiltre { avukatId?: string | "ATANMADI"; durum?: IcraDurumu; arama?: string }
export interface IcraListe {
  hesapTarihi: string;
  satirlar: IcraDosyaSatiri[];
  toplamlar: {
    dosyaSayisi: number;
    /** Yalnız ACIK dosyalar: takip ve kalan toplamı (her dairenin tek ACIK dosyası vardır). */
    acikDosyaSayisi: number; takipKurus: number; kalanKurus: number;
    avukatBazli: { avukatId: string | null; avukatAd: string; acikDosyaSayisi: number; takipKurus: number; kalanKurus: number }[];
    durumBazli: Record<IcraDurumu, number>;
  };
  notu: string;
}
const ATANMADI = "Atanmadı";

export async function icraDosyalariListele(filtre: IcraFiltre = {}): Promise<IcraListe> {
  const site = await siteGetir();
  const siteId = site.id;
  const [dosyalar, daireler] = await Promise.all([
    db.icraDosyasi.findMany({ where: { siteId }, include: { avukat: true, daire: { include: { blok: true, kisiler: { where: { bitis: null, rol: "MALIK" }, include: { kisi: true } } } } }, orderBy: [{ acilis: "desc" }, { dosyaNo: "asc" }] }),
    daireleriGetir(),
  ]);
  const bakiye = new Map(daireler.map((d) => [d.id, d]));
  const q = filtre.arama?.trim().toLocaleLowerCase("tr");
  const tum: IcraDosyaSatiri[] = dosyalar.map((x) => {
    const kod = kodDaire(x.daire);
    const b = bakiye.get(kod)?.bakiye;
    const anapara = b ? kurusToplam(b.borclar.map((y) => y.anaparaKurus)) : 0;
    const tazminat = b ? kurusToplam(b.borclar.map((y) => y.tazminatKurus)) : 0;
    return {
      id: x.id, dosyaNo: x.dosyaNo, daireKod: kod, malikAd: x.daire.kisiler.map((k) => k.kisi.ad).join("; ") || "—",
      avukatId: x.avukatId, avukatAd: x.avukat?.ad ?? ATANMADI, acilis: iso(x.acilis), durum: x.durum as IcraDurumu, takipKurus: x.takipKurus,
      kalanKurus: bakiye.get(kod)?.borcKurus ?? kurusToplam([anapara, tazminat]), kalanAnaparaKurus: anapara, kalanTazminatKurus: tazminat, not: x.not,
    };
  });
  const satirlar = tum.filter((s) =>
    (!filtre.avukatId || (filtre.avukatId === "ATANMADI" ? s.avukatId === null : s.avukatId === filtre.avukatId)) &&
    (!filtre.durum || s.durum === filtre.durum) &&
    (!q || s.daireKod.toLocaleLowerCase("tr").includes(q) || s.dosyaNo.toLocaleLowerCase("tr").includes(q)));
  const acik = satirlar.filter((s) => s.durum === "ACIK");
  const grup = new Map<string, IcraDosyaSatiri[]>();
  for (const s of acik) grup.set(s.avukatId ?? "", [...(grup.get(s.avukatId ?? "") ?? []), s]);
  const durumBazli: Record<IcraDurumu, number> = { ACIK: 0, KAPANDI: 0, IPTAL: 0 };
  for (const s of satirlar) durumBazli[s.durum]++;
  return {
    hesapTarihi: BUGUN, satirlar,
    toplamlar: {
      dosyaSayisi: satirlar.length, acikDosyaSayisi: acik.length,
      takipKurus: kurusToplam(acik.map((s) => s.takipKurus)), kalanKurus: kurusToplam(acik.map((s) => s.kalanKurus)),
      avukatBazli: [...grup].map(([id, l]) => ({ avukatId: id || null, avukatAd: l[0]!.avukatAd, acikDosyaSayisi: l.length, takipKurus: kurusToplam(l.map((s) => s.takipKurus)), kalanKurus: kurusToplam(l.map((s) => s.kalanKurus)) }))
        .sort((a, b) => a.avukatAd.localeCompare(b.avukatAd, "tr")),
      durumBazli,
    },
    notu: "Kalan borç, hesap tarihine göredir (bakiye motoru; ödeme tarihine göre değişir).",
  };
}

async function avukatDogrula(siteId: string, avukatId?: string | null): Promise<string | null> {
  if (!avukatId) return null;
  const a = await db.avukat.findFirst({ where: { id: avukatId, siteId, aktif: true } });
  if (!a) throw new IcraHatasi("Avukat bulunamadı ya da pasif.");
  return a.id;
}
function tutarDogrula(k: number) {
  tamsayiKurus(k, "Takip tutarı");
  if (k <= 0) throw new HesapHatasi("Takip tutarı sıfırdan büyük olmalı.");
}
function tarihDogrula(t: string) { tarihAyristir(t); }

export interface IcraGirdi { daireKod: string; avukatId?: string | null; dosyaNo: string; acilis: string; takipKurus: number; not?: string | null }

export async function icraDosyasiOlustur(g: IcraGirdi): Promise<{ id: string }> {
  const siteId = (await siteGetir()).id;
  const dosyaNo = g.dosyaNo?.trim();
  if (!dosyaNo) throw new IcraHatasi("Dosya no zorunlu.");
  tutarDogrula(g.takipKurus); tarihDogrula(g.acilis);
  const daire = (await db.daire.findMany({ where: { siteId }, include: { blok: true } })).find((d) => kodDaire(d) === g.daireKod.trim().toUpperCase());
  if (!daire) throw new IcraHatasi(`Daire bulunamadı: ${g.daireKod}`);
  const avukatId = await avukatDogrula(siteId, g.avukatId);
  if (await db.icraDosyasi.findFirst({ where: { siteId, dosyaNo } })) throw new IcraHatasi("Bu dosya no zaten kayıtlı.");
  if (await db.icraDosyasi.findFirst({ where: { siteId, daireId: daire.id, durum: "ACIK" } })) throw new IcraHatasi("Bu dairenin açık icra dosyası var; önce kapatın.");
  const veri = { daireKod: kodDaire(daire), avukatId, dosyaNo, acilis: g.acilis, takipKurus: g.takipKurus, not: g.not?.trim() || null };
  const k = await db.$transaction(async (tx) => {
    const x = await tx.icraDosyasi.create({ data: { siteId, daireId: daire.id, avukatId, dosyaNo, acilis: gun(g.acilis), takipKurus: g.takipKurus, not: veri.not, durum: "ACIK" } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "IcraDosyasi", kayitId: x.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify(veri), neden: "İcra dosyası eklendi" } });
    return x;
  });
  return { id: k.id };
}

export interface IcraGuncelleme { avukatId?: string | null; dosyaNo?: string; takipKurus?: number; durum?: IcraDurumu; not?: string | null }

/** Güncelleme; durum IPTAL/KAPANDI için neden zorunlu (denetim izi). Kapanan/iptal dosya yeniden ACIK yapılamaz (yeni dosya açılır). */
export async function icraDosyasiGuncelle(id: string, g: IcraGuncelleme, neden?: string): Promise<{ id: string; durum: IcraDurumu }> {
  const siteId = (await siteGetir()).id;
  const x = await db.icraDosyasi.findFirst({ where: { id, siteId } });
  if (!x) throw new IcraHatasi("İcra dosyası bulunamadı.");
  if (x.durum !== "ACIK") throw new IcraHatasi("Kapanmış/iptal edilmiş dosya değiştirilemez; yeni dosya açın.");
  const data: { avukatId?: string | null; dosyaNo?: string; takipKurus?: number; durum?: IcraDurumu; not?: string | null } = {};
  if (g.avukatId !== undefined) data.avukatId = await avukatDogrula(siteId, g.avukatId);
  if (g.dosyaNo !== undefined) {
    const no = g.dosyaNo.trim();
    if (!no) throw new IcraHatasi("Dosya no zorunlu.");
    if (no !== x.dosyaNo && (await db.icraDosyasi.findFirst({ where: { siteId, dosyaNo: no } }))) throw new IcraHatasi("Bu dosya no zaten kayıtlı.");
    data.dosyaNo = no;
  }
  if (g.takipKurus !== undefined) { tutarDogrula(g.takipKurus); data.takipKurus = g.takipKurus; }
  if (g.not !== undefined) data.not = g.not?.trim() || null;
  if (g.durum !== undefined) {
    if (!DURUMLAR.includes(g.durum) || g.durum === "ACIK") throw new IcraHatasi("Durum KAPANDI ya da IPTAL olmalı.");
    if (!neden?.trim()) throw new IcraHatasi("Dosyayı kapatmak/iptal etmek için neden yazın (denetim izi).");
    data.durum = g.durum;
  }
  await db.$transaction(async (tx) => {
    await tx.icraDosyasi.update({ where: { id }, data });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "IcraDosyasi", kayitId: id, islem: g.durum === "IPTAL" ? "IPTAL" : "DUZELT", kullanici: KULLANICI,
        onceki: JSON.stringify({ avukatId: x.avukatId, dosyaNo: x.dosyaNo, takipKurus: x.takipKurus, durum: x.durum, not: x.not }), sonraki: JSON.stringify(data), neden: neden?.trim() || "İcra dosyası güncellendi" },
    });
  });
  return { id, durum: data.durum ?? (x.durum as IcraDurumu) };
}
