/**
 * P1-7b Hukuk bilgi bankası (spec docs/spec/hukuk-bilgi-bankasi.md; ONAY-19).
 * Kaynak: docs/hukuk/bilgi-bankasi/*.md (front-matter: baslik, kategori, etiketler, avukataDanisinEsigi, danismaSeviyesi, durum, guncelleme).
 * İçerik TÜM siteler için ortaktır; tablo YOKTUR (siteId'siz tablo açılmadı). Salt okunur. Hepsi TASLAK — AVUKAT ONAYI BEKLİYOR.
 * Hukuki görüş değildir; "avukataDanisinEsigi" ve "danismaSeviyesi" ekranda gösterilmelidir.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export type DanismaSeviyesi = "BILGI" | "DANIS" | "AVUKAT_ZORUNLU";
export type BilgiDurumu = "DOGRULANMADI" | "AVUKAT_ONAYLI";

export const BILGI_TASLAK_BASLIK = "";
export const BILGI_UYARI = "Bu metin genel bilgilendirme amaçlıdır; somut durumunuz için hukuki destek alın.";

export interface BilgiOzeti {
  slug: string;
  baslik: string;
  kategori: string;
  etiketler: string[];
  /** "Avukata danışın" eşiği: hangi durumda avukata gidileceği (düz metin). */
  avukataDanisinEsigi: string;
  danismaSeviyesi: DanismaSeviyesi;
  durum: BilgiDurumu;
  guncelleme: string | null;
  ozet: string;
}
export interface BilgiMaddesi extends BilgiOzeti {
  /** Markdown gövde (TASLAK başlığı dahil). */
  metin: string;
}
export interface BilgiFiltre { kategori?: string; etiket?: string; arama?: string }

const SEVIYELER: DanismaSeviyesi[] = ["BILGI", "DANIS", "AVUKAT_ZORUNLU"];
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const tr = (s: string) => s.toLocaleLowerCase("tr");

/** Repo kökündeki docs/hukuk/bilgi-bankasi klasörünü cwd'den yukarı doğru bulur (apps/web, kök ya da script cwd'si). */
export function bilgiBankasiDizini(): string {
  if (process.env.BILGI_BANKASI_DIZIN) return process.env.BILGI_BANKASI_DIZIN;
  let d = process.cwd();
  for (let i = 0; i < 6; i++) {
    const a = path.join(d, "docs", "hukuk", "bilgi-bankasi");
    if (existsSync(a)) return a;
    d = path.dirname(d);
  }
  throw new Error("docs/hukuk/bilgi-bankasi bulunamadı.");
}

function deger(s: string): string {
  const t = s.trim();
  return /^".*"$/.test(t) || /^'.*'$/.test(t) ? t.slice(1, -1) : t;
}

/** Basit front-matter ayrıştırıcı (yalnız bu belgelerin biçimi: anahtar: değer | anahtar: [a, b]). */
export function frontMatterAyir(ham: string): { meta: Record<string, string | string[]>; govde: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(ham);
  if (!m) return null;
  const meta: Record<string, string | string[]> = {};
  for (const satir of m[1]!.split(/\r?\n/)) {
    const k = /^([A-Za-z][A-Za-z0-9_]*):\s*(.*)$/.exec(satir);
    if (!k) continue;
    const v = k[2]!.trim();
    meta[k[1]!] = v.startsWith("[") && v.endsWith("]") ? v.slice(1, -1).split(",").map(deger).filter(Boolean) : deger(v);
  }
  return { meta, govde: m[2]! };
}

function ozetCikar(govde: string): string {
  for (const blok of govde.split(/\r?\n\s*\r?\n/)) {
    const t = blok.trim();
    if (!t || t.startsWith("#") || t.startsWith("TASLAK") || t.startsWith("|") || t.startsWith("---")) continue;
    const düz = t.replace(/\*\*|__|`/g, "").replace(/\s+/g, " ");
    return düz.length > 280 ? düz.slice(0, 277).trimEnd() + "…" : düz;
  }
  return "";
}

/** Kullanıcıya görünen metinde "DOĞRULANMADI" yerine "kaynağı kontrol edin" gösterilir (kaynak markdown değişmez). */
function yumusat(t: string): string {
  return t.replace(/^\s*TASLAK — AVUKAT ONAYI BEKLİYOR\s*$/gm, "").replace(/SiteZeka/g, "Doku Yönetim").replace(/DOĞRULANMADI/g, "kaynağı kontrol edin").replace(/avukat onayından geçmeden kullanılmaz/g, "hukuki destek almadan kullanılmamalıdır").replace(/, avukat onayı bekliyor\)/g, ")");
}

function maddeOku(dosya: string, slug: string): BilgiMaddesi | null {
  const f = frontMatterAyir(readFileSync(dosya, "utf8"));
  if (!f) return null;
  const { meta } = f;
  const baslik = typeof meta.baslik === "string" ? meta.baslik : "";
  const kategori = typeof meta.kategori === "string" ? meta.kategori : "";
  if (!baslik || !kategori) return null;
  const sev = meta.danismaSeviyesi as DanismaSeviyesi;
  const durum: BilgiDurumu = meta.durum === "AVUKAT_ONAYLI" ? "AVUKAT_ONAYLI" : "DOGRULANMADI";
  // Spec 3.1.1: kaynağı DOĞRULANMADI olan madde en az DANIS; geçersiz/eksik seviye güvenli tarafta AVUKAT_ZORUNLU.
  let seviye: DanismaSeviyesi = SEVIYELER.includes(sev) ? sev : "AVUKAT_ZORUNLU";
  if (durum === "DOGRULANMADI" && seviye === "BILGI") seviye = "DANIS";
  return {
    slug, baslik, kategori, etiketler: Array.isArray(meta.etiketler) ? meta.etiketler : [],
    avukataDanisinEsigi: typeof meta.avukataDanisinEsigi === "string" && meta.avukataDanisinEsigi ? meta.avukataDanisinEsigi : "Bu konuda işlem yapmadan önce avukata danışın.",
    danismaSeviyesi: seviye, durum, guncelleme: typeof meta.guncelleme === "string" ? meta.guncelleme : null,
    ozet: ozetCikar(yumusat(f.govde)), metin: yumusat(f.govde).trim(),
  };
}

function tumMaddeler(): BilgiMaddesi[] {
  const dizin = bilgiBankasiDizini();
  const out: BilgiMaddesi[] = [];
  for (const ad of readdirSync(dizin).sort()) {
    if (!ad.endsWith(".md") || ad === "index.md") continue;
    const slug = ad.slice(0, -3);
    if (!SLUG.test(slug)) continue;
    const m = maddeOku(path.join(dizin, ad), slug);
    if (m) out.push(m);
  }
  return out.sort((a, b) => a.kategori.localeCompare(b.kategori, "tr") || a.baslik.localeCompare(b.baslik, "tr"));
}

/** Liste (kategori tam eşleşme, etiket tam eşleşme, arama: başlık > etiket > özet/metin sırasıyla puanlanır). */
export function bilgiBankasiListele(filtre: BilgiFiltre = {}): BilgiOzeti[] {
  const kat = filtre.kategori ? tr(filtre.kategori.trim()) : "";
  const et = filtre.etiket ? tr(filtre.etiket.trim()) : "";
  const q = filtre.arama ? tr(filtre.arama.trim()) : "";
  const sonuc: { m: BilgiMaddesi; puan: number }[] = [];
  for (const m of tumMaddeler()) {
    if (kat && tr(m.kategori) !== kat) continue;
    if (et && !m.etiketler.some((e) => tr(e) === et)) continue;
    let puan = 0;
    if (q) {
      for (const sozcuk of q.split(/\s+/).filter(Boolean)) {
        const p = tr(m.baslik).includes(sozcuk) ? 10 : m.etiketler.some((e) => tr(e).includes(sozcuk)) ? 6 : tr(m.ozet).includes(sozcuk) ? 3 : tr(m.metin).includes(sozcuk) ? 1 : 0;
        if (p === 0) { puan = 0; break; } // tüm sözcükler bulunmalı
        puan += p;
      }
      if (puan === 0) continue;
    }
    sonuc.push({ m, puan });
  }
  if (q) sonuc.sort((a, b) => b.puan - a.puan);
  return sonuc.map(({ m }) => { const { metin: _m, ...o } = m; return o; });
}

export function bilgiKategorileri(): { kategori: string; adet: number }[] {
  const n = new Map<string, number>();
  for (const m of tumMaddeler()) n.set(m.kategori, (n.get(m.kategori) ?? 0) + 1);
  return [...n].map(([kategori, adet]) => ({ kategori, adet }));
}

export function bilgiEtiketleri(): { etiket: string; adet: number }[] {
  const n = new Map<string, number>();
  for (const m of tumMaddeler()) for (const e of m.etiketler) n.set(e, (n.get(e) ?? 0) + 1);
  return [...n].map(([etiket, adet]) => ({ etiket, adet })).sort((a, b) => b.adet - a.adet || a.etiket.localeCompare(b.etiket, "tr"));
}

/** Tek madde; bulunamazsa ya da slug geçersizse null (yol gezme engellenir). */
export function bilgiMaddesiGetir(slug: string): BilgiMaddesi | null {
  if (!SLUG.test(slug) || slug === "index") return null;
  const dosya = path.join(bilgiBankasiDizini(), `${slug}.md`);
  return existsSync(dosya) ? maddeOku(dosya, slug) : null;
}
