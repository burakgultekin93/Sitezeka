// Yönetim planı formu: alan tanımları ve form <-> PlanAlanlari dönüşümü. Hesap yok; yalnız biçim dönüştürme.
// Serbest metin yok (veri minimizasyonu): her alan seçim kutusu, sayı, yüzde veya tarih.
import type { AlanDegeri, PlanAlanlari } from "@sitezeka/yonetim-plani";

export type ParcaTur = "sec" | "sayi" | "yuzde" | "tarih" | "coklu";
export interface Parca {
  k: string;
  ad: string;
  tur: ParcaTur;
  secenekler?: { v: string; ad: string }[];
  min?: number;
  max?: number;
  /** Seçimin değeri boolean (var/yok). */
  bool?: boolean;
  /** Bu parça boşsa alan eksik sayılır. */
  zorunlu?: boolean;
  birim?: string;
}
export interface AlanTanim {
  kod: keyof PlanAlanlari & string;
  ad: string;
  /** Küçük açıklama: planın hangi bölümüne bakılır. */
  ipucu: string;
  parcalar: Parca[];
  /** Değer tek parçaysa nesne değil düz değerdir. */
  duz?: boolean;
  temel: boolean;
}

const VAR_YOK = [{ v: "var", ad: "Var" }, { v: "yok", ad: "Yok" }];
const ay = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"].map((ad, i) => ({ v: String(i + 1), ad }));

export const ALANLAR: AlanTanim[] = [
  { kod: "dagitimEsasi", ad: "Giderler nasıl paylaşılıyor?", ipucu: "Aidat ve ortak giderin dairelere bölünme esası.", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Paylaşım esası", tur: "sec", secenekler: [{ v: "ARSA_PAYI", ad: "Arsa payına göre" }, { v: "ESIT", ad: "Daireler eşit" }, { v: "M2", ad: "Metrekareye göre" }, { v: "KISI", ad: "Kişi sayısına göre" }, { v: "OZEL", ad: "Başka bir yöntem" }] }] },
  { kod: "gecikmeOrani", ad: "Gecikme bedeli (aylık oran)", ipucu: "Geç ödemede aylık yüzde kaç ekleniyor? Örn. 5 yazın.", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Aylık oran", tur: "yuzde", birim: "%" }] },
  { kod: "gecikmeYontemi", ad: "Gecikme bedeli nasıl hesaplanıyor?", ipucu: "Gün hesabıyla mı, ay başlayınca tam ay mı?", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Hesap yöntemi", tur: "sec", secenekler: [{ v: "GUN", ad: "Geciken gün kadar" }, { v: "TAM_AY", ad: "Başlayan her ay tam ay" }] }] },
  { kod: "aidatVadeGunu", ad: "Aidat son ödeme günü", ipucu: "Ayın kaçıncı gününe kadar ödenir?", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Ayın günü", tur: "sayi", min: 1, max: 31 }] },
  { kod: "olaganToplantiAyi", ad: "Olağan genel kurul ne zaman?", ipucu: "Yılda bir hangi ay ya da kaç yılda bir yapılıyor?", temel: true,
    parcalar: [{ k: "ay", ad: "Hangi ay", tur: "sec", secenekler: ay }, { k: "aralikYil", ad: "Kaç yılda bir", tur: "sayi", min: 1, max: 10, birim: "yıl" }] },
  { kod: "cagriSuresiGun", ad: "Toplantı çağrı süresi", ipucu: "Toplantıdan en az kaç gün önce duyuru yapılır?", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Gün", tur: "sayi", min: 0, max: 365, birim: "gün" }] },
  { kod: "tebligatUsulu", ad: "Duyuru ve çağrı yolu", ipucu: "Planda yazan yolları işaretleyin.", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Yöntemler", tur: "coklu", secenekler: [{ v: "IMZA", ad: "İmza karşılığı elden" }, { v: "TAAHHUTLU", ad: "Taahhütlü mektup" }, { v: "NOTER", ad: "Noter" }, { v: "ILAN", ad: "İlan panosu" }, { v: "EPOSTA", ad: "E-posta" }, { v: "DIGER", ad: "Diğer" }] }] },
  { kod: "toplantiNisabi", ad: "Toplantı için gereken katılım", ipucu: "Toplantının açılması için en az kaçta kaç katılım isteniyor?", temel: true,
    parcalar: [{ k: "oran", ad: "Katılım oranı", tur: "yuzde", birim: "%" }, { k: "olcut", ad: "Neye göre sayılıyor", tur: "sec", secenekler: [{ v: "SAYI", ad: "Kişi sayısı" }, { v: "PAY", ad: "Arsa payı" }, { v: "IKISI", ad: "İkisi birden" }, { v: "YOK", ad: "Planda ölçüt yazmıyor" }] }] },
  { kod: "kiraciSorumlulugu", ad: "Kiracı neyden sorumlu?", ipucu: "Kiracıya düşen giderler planda nasıl yazılmış?", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Sorumluluk", tur: "sec", secenekler: [{ v: "MALIK", ad: "Hepsi malike ait" }, { v: "KIRACI_KALEM", ad: "Bazı kalemler kiracıya ait" }, { v: "KARISIK", ad: "Karışık / ayrıntılı" }, { v: "YOK", ad: "Planda düzenleme yok" }] }] },
  { kod: "mahsupHukmu", ad: "Ödeme borca nasıl düşülür?", ipucu: "Kısmi ödemede önce hangi borç kapanır?", temel: true, duz: true,
    parcalar: [{ k: "x", ad: "Düşüm sırası", tur: "sec", secenekler: [{ v: "TAZMINAT_ONCE", ad: "Önce gecikme bedeli" }, { v: "ANAPARA_ONCE", ad: "Önce aidat (anapara)" }, { v: "ESKI_BORC", ad: "Önce en eski borç" }] }] },
  // ---- Diğer alanlar
  { kod: "odemePeriyodu", ad: "Aidat ödeme sıklığı", ipucu: "Aylık mı, üç aylık mı, yıllık mı?", temel: false, duz: true,
    parcalar: [{ k: "x", ad: "Sıklık", tur: "sec", secenekler: [{ v: "AYLIK", ad: "Aylık" }, { v: "UCAYLIK", ad: "Üç aylık" }, { v: "YILLIK", ad: "Yıllık" }, { v: "DIGER", ad: "Başka" }] }] },
  { kod: "yoneticiSecimi", ad: "Yönetici kim, ne kadar süre?", ipucu: "Tek yönetici, kurul veya profesyonel yönetici.", temel: false,
    parcalar: [{ k: "tur", ad: "Tür", tur: "sec", secenekler: [{ v: "TEK", ad: "Tek yönetici" }, { v: "KURUL", ad: "Yönetim kurulu" }, { v: "PROFESYONEL", ad: "Profesyonel yönetici" }] }, { k: "sayi", ad: "Kişi sayısı", tur: "sayi", min: 1, max: 50 }, { k: "sureYil", ad: "Görev süresi", tur: "sayi", min: 1, max: 20, birim: "yıl" }] },
  { kod: "denetci", ad: "Denetçi (denetim kurulu)", ipucu: "Planda denetçi öngörülüyor mu?", temel: false,
    parcalar: [{ k: "var", ad: "Denetçi", tur: "sec", secenekler: VAR_YOK, bool: true, zorunlu: true }, { k: "sayi", ad: "Kişi sayısı", tur: "sayi", min: 1, max: 50 }, { k: "sureYil", ad: "Görev süresi", tur: "sayi", min: 1, max: 20, birim: "yıl" }] },
  { kod: "isletmeProjesi", ad: "İşletme projesi", ipucu: "Yıllık bütçe için işletme projesi hazırlanıyor mu?", temel: false,
    parcalar: [{ k: "var", ad: "İşletme projesi", tur: "sec", secenekler: VAR_YOK, bool: true, zorunlu: true }, { k: "donem", ad: "Dönem", tur: "sec", secenekler: [{ v: "TAKVIM", ad: "Takvim yılı" }, { v: "MALI", ad: "Mali yıl" }] }, { k: "itirazSuresiGun", ad: "İtiraz süresi", tur: "sayi", min: 0, max: 365, birim: "gün" }] },
  { kod: "yakitIsinmaDagitimi", ad: "Isınma gideri paylaşımı", ipucu: "Merkezi ısınma varsa nasıl bölünüyor?", temel: false,
    parcalar: [{ k: "esas", ad: "Esas", tur: "sec", zorunlu: true, secenekler: [{ v: "ARSA", ad: "Arsa payı" }, { v: "M2", ad: "Metrekare" }, { v: "SAYAC", ad: "Sayaç" }, { v: "KARMA", ad: "Sabit + sayaç karışık" }] }, { k: "sabitYuzde", ad: "Sabit pay", tur: "sayi", min: 0, max: 100, birim: "%" }] },
  { kod: "kapiciPersonel", ad: "Kapıcı / personel", ipucu: "Planda kapıcı veya personel öngörülüyor mu?", temel: false,
    parcalar: [{ k: "var", ad: "Personel", tur: "sec", secenekler: VAR_YOK, bool: true, zorunlu: true }, { k: "lojman", ad: "Lojman", tur: "sec", secenekler: VAR_YOK, bool: true }] },
  { kod: "evcilHayvan", ad: "Evcil hayvan", ipucu: "Planda evcil hayvanla ilgili hüküm var mı?", temel: false, duz: true,
    parcalar: [{ k: "x", ad: "Hüküm", tur: "sec", secenekler: [{ v: "SERBEST", ad: "Serbest" }, { v: "KISITLI", ad: "Kısıtlı" }, { v: "YASAK", ad: "Yasak" }, { v: "YOK", ad: "Hüküm yok" }] }] },
  { kod: "degisiklikHukmu", ad: "Planı değiştirmek için gereken oy", ipucu: "Plan değişikliği için kaçta kaç oy isteniyor?", temel: false,
    parcalar: [{ k: "oran", ad: "Oy oranı", tur: "yuzde", birim: "%", zorunlu: true }] },
  { kod: "planTarihi", ad: "Planın tarihi", ipucu: "Planın kabul edildiği ya da tescil edildiği tarih.", temel: false, duz: true,
    parcalar: [{ k: "x", ad: "Tarih", tur: "tarih" }] },
  { kod: "bolumSayisi", ad: "Bağımsız bölüm sayısı", ipucu: "Planda yazan toplam daire / dükkân sayısı.", temel: false, duz: true,
    parcalar: [{ k: "x", ad: "Adet", tur: "sayi", min: 1, max: 5000 }] },
];

export const TEMEL_ALANLAR = ALANLAR.filter((a) => a.temel);
export const DIGER_ALANLAR = ALANLAR.filter((a) => !a.temel);
export const ALAN_ADI: Record<string, string> = Object.fromEntries(ALANLAR.map((a) => [a.kod, a.ad]));

// ---------------------------------------------------------------- form durumu
export type Mod = "bos" | "deger" | "yok" | "emin";
export interface AlanDurumu { mod: Mod; v: Record<string, string | string[]>; sayfa: string }
export type FormDurumu = Record<string, AlanDurumu>;
export interface FormTam { alanlar: FormDurumu; ekTadilVar: boolean; okunamiyor: boolean }

export const bosAlan = (): AlanDurumu => ({ mod: "bos", v: {}, sayfa: "" });

/** "7,5" -> "0.075" (ondalık metin kaydırma; kayan nokta yok). Geçersizse null. */
export function yuzdeyiOrana(s: string): string | null {
  const t = s.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(t)) return null;
  const [ib, fb = ""] = t.split(".");
  const dolgulu = ib!.padStart(3, "0");
  const tam = dolgulu.slice(0, -2).replace(/^0+(?=\d)/, "");
  const kesir = (dolgulu.slice(-2) + fb).replace(/0+$/, "");
  const sonuc = kesir ? `${tam}.${kesir}` : tam;
  return tam === "0" || tam === "1" ? (tam === "1" && kesir ? null : sonuc) : null;
}
/** "0.075" -> "7,5" */
export function orandanYuzdeye(o: string): string {
  const [ib = "0", fb = ""] = o.split(".");
  const kesir = fb.padEnd(2, "0");
  const tam = (ib + kesir.slice(0, 2)).replace(/^0+(?=\d)/, "") || "0";
  const alt = kesir.slice(2);
  return alt ? `${tam},${alt}` : tam;
}

type Hata = { hata: string };
const ayrik = (v: string | string[] | undefined): string => (Array.isArray(v) ? v.join(",") : (v ?? "")).toString().trim();

function parcaDegeri(p: Parca, ham: string | string[] | undefined): { ok: true; deger: unknown } | { ok: true; deger: undefined } | Hata {
  if (p.tur === "coklu") { const l = Array.isArray(ham) ? ham : []; return l.length ? { ok: true, deger: l } : { ok: true, deger: undefined }; }
  const s = ayrik(ham);
  if (!s) return { ok: true, deger: undefined };
  if (p.tur === "sayi") {
    const n = Number(s);
    if (!Number.isInteger(n) || n < (p.min ?? 0) || n > (p.max ?? 9999)) return { hata: `${p.ad}: ${p.min ?? 0} ile ${p.max ?? 9999} arasında tam sayı yazın.` };
    return { ok: true, deger: n };
  }
  if (p.tur === "yuzde") { const o = yuzdeyiOrana(s); return o === null ? { hata: `${p.ad}: 0 ile 100 arasında bir yüzde yazın (örn. 5 ya da 7,5).` } : { ok: true, deger: o }; }
  if (p.bool) return { ok: true, deger: s === "var" };
  return { ok: true, deger: s };
}

/** Form durumunu API alanına çevirir. `bos` alan hiç gönderilmez (kural değerlendirmez). */
export function formdanAlanlara(f: FormTam): { alanlar: PlanAlanlari } | Hata {
  const cikti: Record<string, unknown> = {};
  for (const t of ALANLAR) {
    const d = f.alanlar[t.kod] ?? bosAlan();
    if (d.mod === "bos") continue;
    if (d.mod === "yok" || d.mod === "emin") { cikti[t.kod] = { durum: d.mod === "yok" ? "BULUNAMADI" : "BELIRSIZ" }; continue; }
    const nesne: Record<string, unknown> = {};
    for (const p of t.parcalar) {
      const r = parcaDegeri(p, d.v[p.k]);
      if ("hata" in r) return { hata: `${t.ad} — ${r.hata}` };
      if (r.deger !== undefined) nesne[p.k] = r.deger;
    }
    const doldu = Object.keys(nesne).length > 0;
    const zorunluEksik = t.parcalar.some((p) => p.zorunlu && nesne[p.k] === undefined);
    if (!doldu) continue; // değer seçilmemiş = boş
    if (zorunluEksik) return { hata: `${t.ad}: "${t.parcalar.find((p) => p.zorunlu && nesne[p.k] === undefined)!.ad}" seçilmeli ya da "Planda yok / Emin değilim" işaretleyin.` };
    const a: Record<string, unknown> = { durum: "BULUNDU", deger: t.duz ? nesne.x : nesne };
    if (d.sayfa.trim()) {
      const n = Number(d.sayfa);
      if (!Number.isInteger(n) || n < 1 || n > 9999) return { hata: `${t.ad}: sayfa numarası 1 ile 9999 arasında olmalı.` };
      a.kaynakSayfa = n;
    }
    cikti[t.kod] = a;
  }
  if (f.ekTadilVar) cikti.ekTadilVar = true;
  if (f.okunamiyor) cikti.okunamiyor = true;
  return { alanlar: cikti as PlanAlanlari };
}

/** Kayıtlı alanları form durumuna çevirir (yeni sürüm düzenlenirken doldurulur). */
export function alanlardanForma(a: PlanAlanlari | null): FormTam {
  const alanlar: FormDurumu = {};
  for (const t of ALANLAR) {
    const k = (a as Record<string, AlanDegeri<unknown> | undefined> | null)?.[t.kod];
    if (!k) { alanlar[t.kod] = bosAlan(); continue; }
    if (k.durum === "BULUNAMADI") { alanlar[t.kod] = { mod: "yok", v: {}, sayfa: "" }; continue; }
    if (k.durum === "BELIRSIZ") { alanlar[t.kod] = { mod: "emin", v: {}, sayfa: "" }; continue; }
    const v: Record<string, string | string[]> = {};
    const kaynak = (t.duz ? { x: k.deger } : (k.deger as Record<string, unknown> | undefined)) ?? {};
    for (const p of t.parcalar) {
      const h = (kaynak as Record<string, unknown>)[p.k];
      if (h === undefined || h === null) continue;
      if (p.tur === "coklu") v[p.k] = (h as string[]).slice();
      else if (p.tur === "yuzde") v[p.k] = orandanYuzdeye(String(h));
      else if (p.bool) v[p.k] = h ? "var" : "yok";
      else v[p.k] = String(h);
    }
    alanlar[t.kod] = { mod: "deger", v, sayfa: k.kaynakSayfa ? String(k.kaynakSayfa) : "" };
  }
  return { alanlar, ekTadilVar: a?.ekTadilVar === true, okunamiyor: a?.okunamiyor === true };
}

/** Salt okunur özet: alan -> okunur metin. */
export function alanMetni(t: AlanTanim, k: AlanDegeri<unknown> | undefined): string {
  if (!k) return "Girilmedi";
  if (k.durum === "BULUNAMADI") return "Planda yok";
  if (k.durum === "BELIRSIZ") return "Emin değilim";
  const kaynak = (t.duz ? { x: k.deger } : (k.deger as Record<string, unknown> | undefined)) ?? {};
  const parcalar: string[] = [];
  for (const p of t.parcalar) {
    const h = (kaynak as Record<string, unknown>)[p.k];
    if (h === undefined || h === null) continue;
    let m: string;
    if (p.tur === "coklu") m = (h as string[]).map((x) => p.secenekler?.find((s) => s.v === x)?.ad ?? x).join(", ");
    else if (p.tur === "yuzde") m = `%${orandanYuzdeye(String(h))}`;
    else if (p.bool) m = h ? "Var" : "Yok";
    else if (p.tur === "sec") m = p.secenekler?.find((s) => s.v === String(h))?.ad ?? String(h);
    else if (p.tur === "tarih") { const [y, a, g] = String(h).split("-"); m = `${g}.${a}.${y}`; }
    else m = `${h}${p.birim ? ` ${p.birim}` : ""}`;
    parcalar.push(t.duz || t.parcalar.length === 1 ? m : `${p.ad}: ${m}`);
  }
  return parcalar.join(" · ") || "Girilmedi";
}
