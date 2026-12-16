// KI-1: kural ihlali ve cezai şart — SAF kurallar (veritabanı yok). Spec: docs/spec/kural-ihlali.md (R-01..R-18). TASLAK — AVUKAT ONAYI BEKLİYOR.
// Karar kaynağı: KARARLAR 2026-12-10 (ONAY-59 değişmiş hali, ONAY-62): dayanak olmasa da modül açılır; muhatap malik ya da kiracı (varsayılan malik);
// ek onay kutusu yok; uyarı varsayılan zorunlu (gerekçeyle atlanır); üst sınır varsayılan boş; itiraz 15 gün.
// Mahsup sırası ve tazminatsızlık bakiyeHesapla içindedir (bakiye.ts: CEZAI_SART_KALEMI); bakiyenin tek kaynağı odur.
import { HesapHatasi } from "./hata";

export const IHLAL_TURLERI = [
  "GURULTU", "OTOPARK", "COP_CEVRE", "EVCIL_HAYVAN", "ORTAK_ALAN_HASAR", "TADILAT", "CEPHE_BALKON",
  "YANGIN_RISK", "GUVENLIK", "ORTAK_ALAN_KULLANIM", "KULLANIM_AMACI", "DIGER_PLAN_IHLALI",
] as const;
export type IhlalTuru = (typeof IHLAL_TURLERI)[number];

export const IHLAL_TUR_AD: Record<IhlalTuru, string> = {
  GURULTU: "Gürültü / huzur ve sükûnu bozma",
  OTOPARK: "Otopark / yangın yolu / engelli yeri",
  COP_CEVRE: "Çevre kirliliği / çöpün uygunsuz bırakılması",
  EVCIL_HAYVAN: "Evcil hayvan kuralları",
  ORTAK_ALAN_HASAR: "Ortak alan hasarı",
  TADILAT: "Yetkisiz tadilat / ortak yere müdahale",
  CEPHE_BALKON: "Balkon / cephe kullanımı",
  YANGIN_RISK: "Yangın riski / yanıcı madde",
  GUVENLIK: "Güvenlik ihlali",
  ORTAK_ALAN_KULLANIM: "Ortak alanın izinsiz kullanımı",
  KULLANIM_AMACI: "Konutun izinsiz ticari kullanımı",
  DIGER_PLAN_IHLALI: "Diğer plan ihlali",
};

/** R-05: aidat/avans gecikmesi için ihlal/ceza kaydı açılamaz (çifte yaptırım; yaptırımı gecikme tazminatıdır). */
export function ihlalTuruDogrula(t: unknown): IhlalTuru {
  const s = String(t ?? "");
  if ((IHLAL_TURLERI as readonly string[]).includes(s)) return s as IhlalTuru;
  if (/AIDAT|AVANS|GECIKME/i.test(s)) throw new HesapHatasi("Aidat/avans gecikmesi için ihlal veya ceza kaydı açılamaz; bunun yaptırımı gecikme tazminatıdır.");
  throw new HesapHatasi(`Geçersiz ihlal türü: ${s || "(boş)"}.`);
}

export const DAYANAK_TURLERI = ["YP_MADDESI", "KURUL_KARARI", "YONETIM_KARARI", "YOK"] as const;
export type DayanakTuru = (typeof DAYANAK_TURLERI)[number];
export type CezaMuhatap = "MALIK" | "KIRACI";

/** R-01: yalnız yönetim planı maddesi "dayanaklı" sayılır. */
export const dayanakliMi = (t: DayanakTuru) => t === "YP_MADDESI";

export interface CezaAyar {
  uyariZorunlu: boolean;
  /** Boş (null) = üst sınır yok. Doluysa aşan tutar reddedilir. */
  cezaUstSinirKurus: number | null;
}
export const VARSAYILAN_CEZA_AYAR: CezaAyar = { uyariZorunlu: true, cezaUstSinirKurus: null };
export const VARSAYILAN_ITIRAZ_GUN = 15;

export interface CezaGirdisi {
  tutarKurus: number;
  dayanakTuru: DayanakTuru;
  ypMadde?: string | null;
  /** R-04 */
  tutanakNo?: string | null;
  /** R-03: bu ihlalde iptal edilmemiş (AKTIF/ITIRAZLI/KESINLESTI) ceza var mı. */
  aktifCezaVar: boolean;
  /** R-09: bu ihlalde verilmiş uyarı adımı sayısı. */
  uyariSayisi: number;
  /** R-09: uyarı atlanıyorsa gerekçe. */
  uyariAtlaGerekce?: string | null;
  /** R-06: dayanak planında sabit tutar varsa üst sınır o olur. */
  planTutarKurus?: number | null;
  ayar: CezaAyar;
}
export interface CezaKontrol {
  hatalar: string[];
  /** Uyarı adımı olmadan gerekçeyle geçildi: DenetimIzi'ne yazılmalı. */
  uyariAtlandi: boolean;
}

export function dayanakHatasi(tur: DayanakTuru, ypMadde?: string | null): string | null {
  if (!(DAYANAK_TURLERI as readonly string[]).includes(tur)) return `Geçersiz dayanak türü: ${tur}.`;
  if (tur === "YP_MADDESI" && !String(ypMadde ?? "").trim()) return "Yönetim planı maddesi seçildiyse madde numarası zorunlu (R-02).";
  return null;
}

/** R-06 üst sınır: ayar ile plan tutarından küçük olan geçerlidir (ikisi de boşsa sınır yok). */
export function ustSinirKurus(ayar: CezaAyar, planTutarKurus?: number | null): number | null {
  const l = [ayar.cezaUstSinirKurus, planTutarKurus ?? null].filter((x): x is number => typeof x === "number");
  return l.length ? Math.min(...l) : null;
}

/** Ceza kararı kuralları R-02/03/04/06/09 (+ tutar geçerliliği). Hata listesi döner; boşsa kabul. */
export function cezaKarariKontrol(g: CezaGirdisi): CezaKontrol {
  const h: string[] = [];
  if (!Number.isInteger(g.tutarKurus) || g.tutarKurus <= 0) h.push("Ceza tutarı kuruş cinsinden 0'dan büyük tam sayı olmalı.");
  const d = dayanakHatasi(g.dayanakTuru, g.ypMadde);
  if (d) h.push(d);
  if (!String(g.tutanakNo ?? "").trim()) h.push("Tutanak olmadan ceza kararı verilemez (R-04).");
  if (g.aktifCezaVar) h.push("Bu ihlal için zaten geçerli bir ceza var; aynı ihlale ikinci ceza kesilemez (R-03). Önce mevcut cezayı iptal edin.");
  const sinir = ustSinirKurus(g.ayar, g.planTutarKurus);
  if (sinir !== null && Number.isInteger(g.tutarKurus) && g.tutarKurus > sinir) h.push(`Ceza tutarı üst sınırı aşıyor (en çok ${kurusMetni(sinir)} TL; R-06).`);
  let atlandi = false;
  if (g.ayar.uyariZorunlu && g.uyariSayisi < 1) {
    if (String(g.uyariAtlaGerekce ?? "").trim().length >= 3) atlandi = true;
    else h.push("Ceza öncesi en az bir yazılı uyarı gerekli; atlamak için gerekçe girin (R-09).");
  }
  return { hatalar: h, uyariAtlandi: atlandi };
}

export function kurusMetni(k: number): string {
  const neg = k < 0 ? "-" : "";
  const a = Math.abs(k);
  const tl = String(Math.trunc(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg}${tl},${String(a % 100).padStart(2, "0")}`;
}

// ---------------------------------------------------------------- muhatap (R-07, güncel karar: malik ya da kiracı; varsayılan malik)
export interface MuhatapGirdisi { muhatap?: CezaMuhatap; malikCariVar: boolean; kiraciCariVar: boolean }
export interface MuhatapSonuc { muhatap: CezaMuhatap; /** Yazılı bildirim alacak taraflar (kiracı muhatapsa malike de bildirilir). */ bildirimAlicilari: CezaMuhatap[] }

export function muhatapSec(g: MuhatapGirdisi): MuhatapSonuc {
  const m = g.muhatap ?? "MALIK";
  if (m !== "MALIK" && m !== "KIRACI") throw new HesapHatasi(`Geçersiz muhatap: ${m}.`);
  if (m === "MALIK" && !g.malikCariVar) throw new HesapHatasi("Bu bölümde malik carisi yok; ceza malike işlenemez.");
  if (m === "KIRACI" && !g.kiraciCariVar) throw new HesapHatasi("Bu bölümde aktif kiracı carisi yok; ceza kiracıya işlenemez.");
  return { muhatap: m, bildirimAlicilari: m === "KIRACI" ? ["KIRACI", "MALIK"] : ["MALIK"] };
}

// ---------------------------------------------------------------- tarih / itiraz süresi
const TARIH_RE = /^\d{4}-\d{2}-\d{2}$/;
function utc(t: string): Date {
  if (!TARIH_RE.test(t)) throw new HesapHatasi(`Geçersiz tarih: ${t}`);
  const d = new Date(`${t}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) throw new HesapHatasi(`Geçersiz tarih: ${t}`);
  return d;
}
/** Takvim günü ekler (ay sonu / şubat / artık yıl güvenli: UTC gün aritmetiği). */
export function gunEkle(t: string, n: number): string {
  const d = utc(t);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Bildirim (tebliğ) tarihinden itiraz süresinin SON günü (dahil). */
export function cezaItirazSonTarihi(bildirimTarihi: string, gun: number = VARSAYILAN_ITIRAZ_GUN): string {
  if (!Number.isInteger(gun) || gun < 1 || gun > 365) throw new HesapHatasi("İtiraz süresi 1-365 gün arasında tam sayı olmalı.");
  return gunEkle(bildirimTarihi, gun);
}
/** İtiraz tarihi bildirim tarihinden önce olamaz; son gün dahil süre içindedir. */
export function cezaItirazSuredeMi(bildirimTarihi: string, itirazTarihi: string, gun: number = VARSAYILAN_ITIRAZ_GUN): boolean {
  return itirazTarihi >= bildirimTarihi && itirazTarihi <= cezaItirazSonTarihi(bildirimTarihi, gun);
}
/** Kalan gün (son gün dahil; geçtiyse 0). */
export function cezaItirazKalanGun(bildirimTarihi: string, bugun: string, gun: number = VARSAYILAN_ITIRAZ_GUN): number {
  const son = utc(cezaItirazSonTarihi(bildirimTarihi, gun)).getTime();
  const b = utc(bugun).getTime();
  return Math.max(0, Math.round((son - b) / 86_400_000));
}

export interface KesinlesmeGirdisi { bildirimTarihi: string; bugun: string; itirazGun: number; itirazVar: boolean; sonucGerekce?: string | null }
/** Kesinleştirme: itiraz yoksa süre dolmuş olmalı; itiraz varsa (reddedilerek) gerekçe zorunlu. */
export function kesinlesmeHatasi(g: KesinlesmeGirdisi): string | null {
  if (g.itirazVar) return String(g.sonucGerekce ?? "").trim().length >= 3 ? null : "İtiraz reddedilerek kesinleştirilirken gerekçe zorunlu.";
  return g.bugun > cezaItirazSonTarihi(g.bildirimTarihi, g.itirazGun) ? null : `İtiraz süresi dolmadı (son gün ${cezaItirazSonTarihi(g.bildirimTarihi, g.itirazGun)}); kesinleştirilemez.`;
}

/** R-11: hukuk/icra aktarımı yalnız KESINLESTI ve açık itiraz yokken. */
export function aktarimHatasi(durum: "AKTIF" | "ITIRAZLI" | "KESINLESTI" | "IPTAL"): string | null {
  if (durum === "ITIRAZLI") return "İtiraz açıkken hukuk/icra aktarımı yapılamaz (R-11).";
  if (durum !== "KESINLESTI") return "Yalnız kesinleşmiş ceza hukuk dosyasına aktarılabilir (R-11).";
  return null;
}
