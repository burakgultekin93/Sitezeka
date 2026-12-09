// P1-1-B: site belgeleri (sakine açık karar/bilanço) + duyurular. Varsayılan KAPALI (ONAY-21/U6); açma/kapama ve her sakin açışı DenetimIzi'ne yazılır.
// Kapalı belge sakine 404 (varlık sızdırma yok). Sunucu tarafında kişisel veri maskelenir (U7). Kayıt silinmez.
import { readFile } from "node:fs/promises";
import { istanbulTarihi } from "@/lib/bugun";
import path from "node:path";
import { soruMaskele, tarihTR } from "@sitezeka/asistan";
import { db } from "@/lib/db";
import { BELGE_NOTU, HUKUK_TASLAK_ETIKETI, yerTutucuDoldur } from "@/lib/sakin-metin-sabit";
import { esc } from "./ay-sonu-belge";
import { BUGUN } from "./daireler";
import { FinansHatasi, KULLANICI } from "./finans-ortak";
import { BulunamadiHatasi } from "./sakin-erisim";
import { davetTaban } from "./sakin-davet";

const iso = (d: Date) => istanbulTarihi(d);
export const BELGE_TURLERI = ["KARAR", "BILANCO", "DIGER"] as const;
const TUR_AD: Record<string, string> = { KARAR: "Genel kurul kararı", BILANCO: "Bilanço / gelir-gider", DIGER: "Diğer belge" };
/** Belge dosyaları yalnız bu klasörden okunur (yol kaçışı engellenir). */
const kok = () => path.resolve(process.cwd(), "../../demo-dosyalar/belgeler");

export interface BelgeOzet { id: string; tur: string; turAd: string; baslik: string; tarih: string; sakineAcik: boolean }
const ozetle = (b: { id: string; tur: string; baslik: string; tarih: Date; sakineAcik: boolean }): BelgeOzet => ({ id: b.id, tur: b.tur, turAd: TUR_AD[b.tur] ?? b.tur, baslik: b.baslik, tarih: iso(b.tarih), sakineAcik: b.sakineAcik });

/** Sakin listesi: YALNIZ sakineAcik=true. */
export async function sakinBelgeListesi(siteId: string): Promise<BelgeOzet[]> {
  return (await db.siteBelgesi.findMany({ where: { siteId, sakineAcik: true }, orderBy: [{ tarih: "desc" }, { id: "asc" }] })).map(ozetle);
}
/** Yönetici listesi: hepsi (açık/kapalı). */
export async function yoneticiBelgeListesi(siteId: string): Promise<BelgeOzet[]> {
  return (await db.siteBelgesi.findMany({ where: { siteId }, orderBy: [{ tarih: "desc" }, { id: "asc" }] })).map(ozetle);
}

/** Yönetici eylemi: sakine aç/kapat (U6; kim/ne zaman/hangi belge DenetimIzi'nde). */
export async function belgeSakineAcik(siteId: string, belgeId: string, acik: boolean, kullanici = KULLANICI): Promise<BelgeOzet> {
  const b = await db.siteBelgesi.findFirst({ where: { id: belgeId, siteId } });
  if (!b) throw new FinansHatasi("Belge bulunamadı.");
  if (b.tur === "YONETIM_PLANI") throw new FinansHatasi("Yönetim planı sakine açılamaz."); // YP-AI: kişisel veri içerebilir
  if (b.sakineAcik === acik) return ozetle(b);
  const g = await db.siteBelgesi.updateMany({ where: { id: belgeId, siteId, sakineAcik: b.sakineAcik }, data: { sakineAcik: acik, acilmaTarihi: acik ? new Date() : b.acilmaTarihi, acan: acik ? kullanici : b.acan } });
  if (g.count !== 1) throw new FinansHatasi("Belge durumu değişti; yeniden deneyin.");
  await db.denetimIzi.create({ data: { siteId, tablo: "SiteBelgesi", kayitId: belgeId, islem: "DUZELT", kullanici, onceki: JSON.stringify({ sakineAcik: b.sakineAcik }), sonraki: JSON.stringify({ sakineAcik: acik }), neden: acik ? "Belge sakine AÇILDI" : "Belge sakine KAPATILDI" } });
  return ozetle(await db.siteBelgesi.findFirstOrThrow({ where: { id: belgeId, siteId } }));
}

export interface BelgeIcerik { belge: BelgeOzet; html: string; dosyaAdi: string }
/** Sakin belge açar: yalnız sakineAcik=true; aksi 404. Açma DenetimIzi'ne (sakin:<daire>). İçerik maskelenir, hukuk §3 notu eklenir. */
export async function sakinBelgeAc(siteId: string, daireKod: string, belgeId: string): Promise<BelgeIcerik> {
  const b = await db.siteBelgesi.findFirst({ where: { id: String(belgeId), siteId, sakineAcik: true } });
  if (!b) throw new BulunamadiHatasi();
  const dosya = path.resolve(kok(), b.dosyaYolu);
  if (!dosya.startsWith(kok() + path.sep)) throw new BulunamadiHatasi();
  let ham: string;
  try { ham = await readFile(dosya, "utf8"); } catch { throw new BulunamadiHatasi(); }
  const govde = soruMaskele(ham, { daireler: [] });
  const not = BELGE_NOTU.map((m) => `<li>${esc(yerTutucuDoldur(m, { tarih: tarihTR(b.acilmaTarihi ? iso(b.acilmaTarihi) : BUGUN), aydinlatma_baglanti: `${davetTaban()}/kvkk` }))}</li>`).join("");
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(b.baslik)}</title><style>body{font-family:system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;font-size:14px;line-height:1.5}.not{color:#555;font-size:12px;border-top:1px solid #ccc;margin-top:24px;padding-top:8px}</style></head><body><h1>${esc(b.baslik)}</h1>${govde}<div class="not"><ol>${not}</ol><p>${esc(HUKUK_TASLAK_ETIKETI)}</p></div></body></html>`;
  await db.denetimIzi.create({ data: { siteId, tablo: "SiteBelgesiAcma", kayitId: b.id, islem: "OLUSTUR", kullanici: `sakin:${daireKod.toUpperCase()}`, sonraki: JSON.stringify({ belge: b.baslik, daire: daireKod.toUpperCase() }), neden: "Sakin belgeyi açtı" } });
  return { belge: ozetle(b), html, dosyaAdi: `belge-${b.id}.html` };
}

// ---- Duyuru (P1-3 uyumlu sade alanlar; demo seed, salt okunur)
export interface DuyuruOzet { id: string; baslik: string; metin: string; yayinTarihi: string }
/** Yayın tarihi hesap gününü (BUGUN) aşmayan en yeni N duyuru. Boşsa [] (frontend kartı gizler). */
export async function sakinDuyurulari(siteId: string, adet = 2): Promise<DuyuruOzet[]> {
  const l = await db.duyuru.findMany({ where: { siteId, yayinTarihi: { lte: new Date(`${BUGUN}T23:59:59.999Z`) } }, orderBy: [{ yayinTarihi: "desc" }, { id: "asc" }], take: Math.max(1, Math.min(adet, 20)) });
  return l.map((d) => ({ id: d.id, baslik: d.baslik, metin: d.metin, yayinTarihi: iso(d.yayinTarihi) }));
}
