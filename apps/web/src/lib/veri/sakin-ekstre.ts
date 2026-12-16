// P1-1-B: sakin ekstresi. YENİ HESAP YOK: kalem bazlı bakiye/mahsup/tazminat doğrudan packages/hesap bakiyeHesapla çıktısından (daireleriGetir) okunur.
// Satırlar: tahakkuk (borç, vade tarihi), gecikme bedeli (borç, hesap tarihi; toplamTazminatTahakkuku), ödeme mahsubu (alacak, kalem + tür bazlı).
// Değişmezlik: kalem kapanışı = Σ borç - Σ alacak = bakiyeHesapla kalem toplamı (güncel; dönem bitişi hesap tarihine eşit/sonrası ise). Fazla ödeme (avans) kalem dışıdır, ayrı gösterilir.
// "PDF": mevcut ay-sonu-belge yöntemiyle yazdırılabilir HTML (tarayıcıdan PDF olarak kaydedilir); yeni paket yok.
import { tarihTR, tl } from "@sitezeka/asistan";
import { db } from "@/lib/db";
import { EKSTRE_ALT_NOTU, HUKUK_TASLAK_ETIKETI, yerTutucuDoldur } from "@/lib/sakin-metin-sabit";
import { esc } from "./ay-sonu-belge";
import { BUGUN, daireBul, siteGetir, type DaireOzet } from "./daireler";
import { FinansHatasi, gecerliTarih } from "./finans-ortak";
import { BulunamadiHatasi } from "./sakin-erisim";
import { donemAdi, kalemAdi } from "./sakin";

const KALEM_KODLARI = ["AIDAT", "YAKIT", "DEMIRBAS", "ELEKTRIK", "SU", "DOGALGAZ", "DIGER"];
const ay = (iso: string, fark: number) => { const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + fark); return d.toISOString().slice(0, 10); };

export interface EkstreSatiri {
  tarih: string; kalem: string; kalemAd: string; tur: "TAHAKKUK" | "GECIKME" | "ODEME"; aciklama: string;
  borcKurus: number; alacakKurus: number; /** Süzülmüş kalemler içinde yürüyen bakiye (+ borçlu). */ bakiyeKurus: number;
  /** PDF-1: satır gecikme tazminatıyla ilgili mi (tazminat satırı ya da tazminata mahsup). Kiracı belgesinde elenir. */ tazminatMi: boolean;
  /** PDF-1: tahakkuk satırının dönemi (yyyy-aa); diğer satırlarda yok. */ donem?: string;
}
export interface EkstreKalemOzeti { kalem: string; ad: string; acilisKurus: number; borcKurus: number; alacakKurus: number; kapanisKurus: number; guncelBakiyeKurus: number }
export interface Ekstre {
  daireKod: string; baslangic: string; bitis: string; hesapTarihi: string; kalemFiltresi: string[] | null;
  acilisKurus: number; satirlar: EkstreSatiri[]; kalemOzeti: EkstreKalemOzeti[];
  toplamBorcKurus: number; toplamAlacakKurus: number; kapanisKurus: number;
  /** Güncel (hesap tarihi) kalem bakiyeleri toplamı = bakiyeHesapla.borcBakiyesiKurus (süzgeç yoksa) = borç kartı = yönetici bakiye ekranı. */
  guncelBorcKurus: number; avansKurus: number; bosDonem: boolean; altNot: string; tasdik: string;
}
export interface EkstreSecenek { baslangic?: string; bitis?: string; kalemler?: string[] }

export async function ekstreHazirla(daireKod: string, sec: EkstreSecenek = {}): Promise<Ekstre> {
  const kod = daireKod.toUpperCase();
  const d = await daireBul(kod);
  if (!d) throw new BulunamadiHatasi();
  return ekstreOlustur(d, kod, sec);
}

/** DA-2: hazır DaireOzet ile ekstre (toplu özetlerde daireleriGetir'i tekrar çağırmamak için). Mantık ekstreHazirla ile aynıdır. */
export async function ekstreOlustur(d: DaireOzet, kod: string, sec: EkstreSecenek = {}): Promise<Ekstre> {
  const bitis = sec.bitis ?? BUGUN, baslangic = sec.baslangic ?? ay(bitis, -11);
  for (const t of [baslangic, bitis]) if (!gecerliTarih(t)) throw new FinansHatasi(`Geçersiz tarih: ${t}`);
  if (baslangic > bitis) throw new FinansHatasi("Başlangıç tarihi bitişten sonra olamaz.");
  const filtre = sec.kalemler?.length ? sec.kalemler.map((k) => String(k).toUpperCase()) : null;
  if (filtre?.some((k) => !KALEM_KODLARI.includes(k))) throw new FinansHatasi("Kalem kodu geçersiz.");
  const kalemDahil = (k: string) => !filtre || filtre.includes(k);

  type Ham = Omit<EkstreSatiri, "bakiyeKurus"> & { sira: number };
  const ham: Ham[] = [];
  const borcBilgi = new Map(d.borclar.map((b) => [String(b.id), b]));
  for (const b of d.borclar) {
    if (!kalemDahil(b.kalem)) continue;
    ham.push({ tarih: b.vade, kalem: b.kalem, kalemAd: kalemAdi(b.kalem), tur: "TAHAKKUK", aciklama: `${donemAdi(b.donem)} ${kalemAdi(b.kalem).toLocaleLowerCase("tr-TR")} tahakkuku`, borcKurus: b.anaparaKurus, alacakKurus: 0, sira: 0, tazminatMi: false, donem: b.donem });
  }
  const tazKalem = new Map<string, number>();
  for (const b of d.bakiye.borclar) tazKalem.set(b.kalem, (tazKalem.get(b.kalem) ?? 0) + b.toplamTazminatTahakkuku);
  for (const [kalem, tutar] of tazKalem) {
    if (tutar > 0 && kalemDahil(kalem)) ham.push({ tarih: BUGUN, kalem, kalemAd: kalemAdi(kalem), tur: "GECIKME", aciklama: `${kalemAdi(kalem)} gecikme bedeli (hesaplanan; ödenen kısmı ödeme satırlarında)`, borcKurus: tutar, alacakKurus: 0, sira: 1, tazminatMi: true });
  }
  const odeme = new Map<string, Ham>();
  for (const m of d.bakiye.mahsuplar) {
    const kalem = borcBilgi.get(String(m.borcId))?.kalem ?? "DIGER";
    if (!kalemDahil(kalem)) continue;
    const anahtar = `${m.odemeTarihi}|${kalem}|${m.tur}`;
    const o = odeme.get(anahtar) ?? { tarih: m.odemeTarihi, kalem, kalemAd: kalemAdi(kalem), tur: "ODEME" as const, aciklama: `Ödeme: ${kalemAdi(kalem).toLocaleLowerCase("tr-TR")} ${m.tur === "TAZMINAT" ? "gecikme bedeline" : "anaparaya"} mahsup`, borcKurus: 0, alacakKurus: 0, sira: 2, tazminatMi: m.tur === "TAZMINAT" };
    o.alacakKurus += m.tutarKurus;
    odeme.set(anahtar, o);
  }
  ham.push(...odeme.values());
  ham.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : a.sira - b.sira || a.kalem.localeCompare(b.kalem)));

  const ozet = new Map<string, EkstreKalemOzeti>();
  const oz = (k: string) => ozet.get(k) ?? (ozet.set(k, { kalem: k, ad: kalemAdi(k), acilisKurus: 0, borcKurus: 0, alacakKurus: 0, kapanisKurus: 0, guncelBakiyeKurus: 0 }), ozet.get(k)!);
  let acilis = 0, yuruyen = 0, tb = 0, ta = 0;
  const satirlar: EkstreSatiri[] = [];
  for (const h of ham) {
    const net = h.borcKurus - h.alacakKurus;
    const o = oz(h.kalem);
    if (h.tarih < baslangic) { o.acilisKurus += net; acilis += net; continue; }
    if (h.tarih > bitis) continue;
    o.borcKurus += h.borcKurus; o.alacakKurus += h.alacakKurus; tb += h.borcKurus; ta += h.alacakKurus;
  }
  yuruyen = acilis;
  for (const h of ham) {
    if (h.tarih < baslangic || h.tarih > bitis) continue;
    yuruyen += h.borcKurus - h.alacakKurus;
    satirlar.push({ tarih: h.tarih, kalem: h.kalem, kalemAd: h.kalemAd, tur: h.tur, aciklama: h.aciklama, borcKurus: h.borcKurus, alacakKurus: h.alacakKurus, bakiyeKurus: yuruyen, tazminatMi: h.tazminatMi, donem: h.donem });
  }
  for (const [kalem, v] of Object.entries(d.bakiye.kalemBakiyeleri)) if (kalemDahil(kalem) && v) oz(kalem).guncelBakiyeKurus = v.toplamKurus;
  for (const o of ozet.values()) o.kapanisKurus = o.acilisKurus + o.borcKurus - o.alacakKurus;
  const kalemOzeti = [...ozet.values()].filter((o) => o.acilisKurus || o.borcKurus || o.alacakKurus || o.guncelBakiyeKurus).sort((a, b) => KALEM_KODLARI.indexOf(a.kalem) - KALEM_KODLARI.indexOf(b.kalem));

  const site = await siteGetir();
  return {
    daireKod: kod, baslangic, bitis, hesapTarihi: BUGUN, kalemFiltresi: filtre, acilisKurus: acilis, satirlar, kalemOzeti,
    toplamBorcKurus: tb, toplamAlacakKurus: ta, kapanisKurus: acilis + tb - ta,
    guncelBorcKurus: kalemOzeti.reduce((s, o) => s + o.guncelBakiyeKurus, 0), avansKurus: d.bakiye.alacakBakiyesiKurus,
    bosDonem: satirlar.length === 0,
    altNot: yerTutucuDoldur(EKSTRE_ALT_NOTU, { yonetim_iletisim: `${site.ad} yönetimi`, tarih: tarihTR(BUGUN), saat: new Date().toTimeString().slice(0, 5) }),
    tasdik: HUKUK_TASLAK_ETIKETI,
  };
}

export function ekstreHtml(e: Ekstre, siteAd: string): string {
  const sag = ' class="sag"';
  const satir = e.satirlar.map((s) => `<tr><td>${tarihTR(s.tarih)}</td><td>${esc(s.aciklama)}</td><td${sag}>${s.borcKurus ? tl(s.borcKurus) : ""}</td><td${sag}>${s.alacakKurus ? tl(s.alacakKurus) : ""}</td><td${sag}>${tl(s.bakiyeKurus)}</td></tr>`).join("");
  const ozet = e.kalemOzeti.map((o) => `<tr><td>${esc(o.ad)}</td><td${sag}>${tl(o.acilisKurus)}</td><td${sag}>${tl(o.borcKurus)}</td><td${sag}>${tl(o.alacakKurus)}</td><td${sag}>${tl(o.kapanisKurus)}</td><td${sag}>${tl(o.guncelBakiyeKurus)}</td></tr>`).join("");
  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Ekstre ${esc(e.daireKod)}</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;max-width:820px;margin:24px auto;padding:0 16px;font-size:13px;line-height:1.5}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px;border-bottom:1px solid #ccc;padding-bottom:3px}
table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #ccc;padding:3px 6px;text-align:left}th{background:#f3f4f6}
.sag{text-align:right;font-variant-numeric:tabular-nums}.not{color:#555;font-size:11px;margin-top:18px;border-top:1px solid #ccc;padding-top:6px}
@media print{body{margin:0;max-width:none}tr{break-inside:avoid}}
</style></head><body>
<h1>Hesap ekstresi: ${esc(e.daireKod)}</h1>
<div>${esc(siteAd)} · Dönem ${tarihTR(e.baslangic)} – ${tarihTR(e.bitis)}${e.kalemFiltresi ? ` · Kalem: ${esc(e.kalemFiltresi.map(kalemAdi).join(", "))}` : ""}</div>
<h2>Kalem özeti</h2>
<table><thead><tr><th>Kalem</th><th class="sag">Açılış</th><th class="sag">Borç</th><th class="sag">Alacak</th><th class="sag">Dönem sonu</th><th class="sag">Güncel bakiye</th></tr></thead><tbody>${ozet}</tbody></table>
<h2>Hareketler</h2>
${e.bosDonem ? "<p>Bu dönemde hareket yok.</p>" : `<table><thead><tr><th>Tarih</th><th>Açıklama</th><th class="sag">Borç</th><th class="sag">Alacak</th><th class="sag">Bakiye</th></tr></thead><tbody>${satir}</tbody></table>`}
<p>Güncel borç bakiyesi: <strong>${tl(e.guncelBorcKurus)}</strong>${e.avansKurus ? ` · Fazla ödeme (alacak): ${tl(e.avansKurus)}` : ""}</p>
<p class="not">${esc(e.altNot)}<br>${esc(e.tasdik)}</p>
</body></html>`;
}

export interface EkstreBelgesi { html: string; dosyaAdi: string; ekstre: Ekstre }
/** Ekstre dosyasını üretir ve indirmeyi DenetimIzi'ne yazar (kim/ne/ne zaman). Yalnız o dairenin verisi. */
export async function ekstreBelgesi(daireKod: string, sec: EkstreSecenek, kullanici: string): Promise<EkstreBelgesi> {
  const site = await siteGetir();
  const e = await ekstreHazirla(daireKod, sec);
  const html = ekstreHtml(e, site.ad);
  await db.denetimIzi.create({
    data: { siteId: site.id, tablo: "SakinEkstre", kayitId: e.daireKod, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ daire: e.daireKod, baslangic: e.baslangic, bitis: e.bitis, kalemler: e.kalemFiltresi, kapanisKurus: e.kapanisKurus }), neden: "Sakin ekstresi indirildi" },
  });
  return { html, dosyaAdi: `ekstre-${e.daireKod}-${e.baslangic.slice(0, 7)}_${e.bitis.slice(0, 7)}.html`, ekstre: e };
}
