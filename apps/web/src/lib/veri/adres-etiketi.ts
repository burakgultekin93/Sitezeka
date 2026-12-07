/**
 * P1-7b Adres etiketi verisi (spec §3.3). Seçilen daireler için muhatap adı + blok/daire + site adı/adresi döner.
 * KVKK: yalnız ad ve adres; TCKN, telefon, e-posta, borç tutarı YOK (Kisi'den yalnız `ad` okunur). Muhatap varsayılan MALIK; KIRACI yalnız yönetici seçerse.
 * Adresi/muhatabı olmayan daire etikete basılmaz, `eksik` listesinde döner. Yazdırma olayı adresEtiketiCiktiKaydet ile DenetimIzi'ne yazılır (adres kopyası saklanmaz).
 * Not: Site modelinde adres alanı yok; demo adresi hukuk belgeleriyle aynı sahte sabittir (SITE_ADRES).
 */
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { daireleriGetir, siteGetir } from "./daireler";
import { SITE_ADRES } from "./hukuk";

export type EtiketMuhatap = "MALIK" | "KIRACI";
export interface EtiketSecimi {
  /** "B-7" kodları; boşsa (ve blok/borclu yoksa) tüm daireler. */
  daireler?: string[];
  /** Blok harfi ("B"). */
  blok?: string;
  /** true: yalnız vadesi geçmiş borcu olan daireler. */
  borclu?: boolean;
  muhatap?: EtiketMuhatap;
}
export interface AdresEtiketi { daireKod: string; ad: string; daireSatiri: string; siteAdi: string; adres: string }
export interface AdresEtiketiVerisi {
  muhatap: EtiketMuhatap; siteAdi: string; adres: string;
  etiketler: AdresEtiketi[];
  eksik: { daireKod: string; neden: string }[];
  /** A4 yerleşimi (varsayılan 3x8 = 24, 70x37 mm). */
  yerlesim: { sutun: number; satir: number; sayfaBasinaEtiket: number; sayfaSayisi: number };
}
export class EtiketHatasi extends Error { constructor(m: string) { super(m); this.name = "EtiketHatasi"; } }

const kodKars = (a: string, b: string) => {
  const p = (s: string) => { const m = /^(.*?)-(\d+)$/.exec(s); return m ? { b: m[1]!, n: Number(m[2]) } : { b: s, n: 0 }; };
  const x = p(a), y = p(b);
  return x.b.localeCompare(y.b, "tr") || x.n - y.n;
};

export async function adresEtiketiVerisi(secim: EtiketSecimi = {}, yerlesim: { sutun?: number; satir?: number } = {}): Promise<AdresEtiketiVerisi> {
  const site = await siteGetir();
  const muhatap: EtiketMuhatap = secim.muhatap === "KIRACI" ? "KIRACI" : "MALIK";
  const sutun = yerlesim.sutun ?? 3, satir = yerlesim.satir ?? 8;
  if (!Number.isInteger(sutun) || !Number.isInteger(satir) || sutun < 1 || satir < 1) throw new EtiketHatasi("Sütun/satır pozitif tamsayı olmalı.");
  const [ozetler, satirlar] = await Promise.all([
    daireleriGetir(),
    db.daire.findMany({ where: { siteId: site.id }, include: { blok: true, kisiler: { where: { bitis: null, rol: muhatap }, include: { kisi: { select: { ad: true } } } } } }),
  ]);
  const kod = (d: { blok: { ad: string }; no: string }) => `${daireKodu(d.blok.ad, d.no)}`;
  const tum = new Map(satirlar.map((d) => [kod(d), d]));
  const gecikmis = new Set(ozetler.filter((d) => d.gecikmis).map((d) => d.id));
  let kodlar = [...tum.keys()];
  if (secim.daireler?.length) {
    const istenen = [...new Set(secim.daireler.map((k) => k.trim().toUpperCase()))];
    const yok = istenen.filter((k) => !tum.has(k));
    if (yok.length) throw new EtiketHatasi(`Daire bulunamadı: ${yok.join(", ")}`);
    kodlar = istenen;
  }
  if (secim.blok) kodlar = kodlar.filter((k) => k.startsWith(`${secim.blok!.trim().toUpperCase()}-`));
  if (secim.borclu) kodlar = kodlar.filter((k) => gecikmis.has(k));
  kodlar.sort(kodKars);

  const etiketler: AdresEtiketi[] = [];
  const eksik: AdresEtiketiVerisi["eksik"] = [];
  const adres = SITE_ADRES.trim();
  for (const k of kodlar) {
    const d = tum.get(k)!;
    const ad = [...new Set(d.kisiler.map((x) => x.kisi.ad.trim()).filter(Boolean))].join(" / ");
    if (!ad) { eksik.push({ daireKod: k, neden: `Aktif ${muhatap === "MALIK" ? "malik" : "kiracı"} kaydı yok` }); continue; }
    if (!adres) { eksik.push({ daireKod: k, neden: "Adres eksik" }); continue; }
    etiketler.push({ daireKod: k, ad, daireSatiri: `${d.blok.ad}, Daire ${d.no}`, siteAdi: site.ad, adres });
  }
  const sayfaBasina = sutun * satir;
  return { muhatap, siteAdi: site.ad, adres, etiketler, eksik, yerlesim: { sutun, satir, sayfaBasinaEtiket: sayfaBasina, sayfaSayisi: Math.ceil(etiketler.length / sayfaBasina) } };
}

/** "Yazdır" olayı: kim, kaç etiket, hangi seçim. Adres/ad kopyası saklanmaz. */
export async function adresEtiketiCiktiKaydet(secim: EtiketSecimi, adet: number): Promise<{ id: string }> {
  const siteId = (await siteGetir()).id;
  if (!Number.isInteger(adet) || adet < 0) throw new EtiketHatasi("Etiket adedi geçersiz.");
  const k = await db.denetimIzi.create({ data: { siteId, tablo: "AdresEtiketi", kayitId: `cikti-${Date.now()}`, islem: "OLUSTUR", kullanici: "yonetici", sonraki: JSON.stringify({ adet, secim }), neden: "Adres etiketi yazdırıldı" } });
  return { id: k.id };
}
