// GK-5: genel kurul için 5 kritik kural (ONAY-58 A, ONAY-60). Saf fonksiyonlar; veritabanı yok.
// Hukuki dayanak docs/hukuk/genel-kurul-guclendirme.md (GK-04/05/08/13/16); hepsi TASLAK — AVUKAT ONAYI BEKLİYOR, madde atıfları DOĞRULANMADI.
import { ayEkle, tarihAyristir } from "@sitezeka/hesap";

// ------------------------------------------------------------ 1. Çağrı tebliğ kanıtı
export const CAGRI_YONTEMLERI = ["ELDEN_IMZALI", "IADELI_TAAHHUTLU", "EPOSTA", "DIGER"] as const;
export type CagriYontemi = (typeof CAGRI_YONTEMLERI)[number];
export const CAGRI_YONTEMI_ETIKET: Record<CagriYontemi, string> = {
  ELDEN_IMZALI: "Elden (imza karşılığı)", IADELI_TAAHHUTLU: "İadeli taahhütlü posta", EPOSTA: "E-posta (elektronik)", DIGER: "Diğer",
};
export const ELEKTRONIK_CAGRI_UYARISI = "Elektronik çağrı yalnızca yönetim planında elektronik çağrı hükmü varsa seçilebilir (Ayarlar > Genel kurul). TASLAK — AVUKAT ONAYI BEKLİYOR.";

export interface TebligKaydi {
  /** Malik (kişi) kimliği ya da bölüm kodu: eşleşme anahtarı çağıran tarafça tutarlı verilir. */
  malikId: string;
  yontem: CagriYontemi;
  /** YYYY-MM-DD */
  tarih: string;
  /** İsteğe bağlı belge ekleri (dosya adı/referans). */
  ekler?: string[];
}

export type TebligDogrulama = { ok: true; uyarilar: string[] } | { ok: false; hata: string };

/** Elektronik yöntem yalnız plan hükmü işaretliyse seçilebilir (ONAY-60 GK-E). Diğer yöntemler serbest. */
export function cagriYontemiSecilebilir(yontem: string, planElektronikHukmu: boolean): { ok: true } | { ok: false; hata: string } {
  if (!(CAGRI_YONTEMLERI as readonly string[]).includes(yontem)) return { ok: false, hata: "Çağrı yöntemi geçersiz." };
  if (yontem === "EPOSTA" && !planElektronikHukmu) return { ok: false, hata: ELEKTRONIK_CAGRI_UYARISI };
  return { ok: true };
}

/** Tebliğ kaydını doğrular (yöntem + tarih). Toplantı tarihinden sonraki tebliğ uyarı üretir, engel değildir. */
export function tebligKaydiDogrula(k: TebligKaydi, planElektronikHukmu: boolean, toplantiTarihi?: string): TebligDogrulama {
  const y = cagriYontemiSecilebilir(k.yontem, planElektronikHukmu);
  if (!y.ok) return y;
  try { tarihAyristir(k.tarih); } catch { return { ok: false, hata: "Tebliğ tarihi geçerli değil (YYYY-AA-GG)." }; }
  const uyarilar: string[] = [];
  if (toplantiTarihi && k.tarih >= toplantiTarihi) uyarilar.push("Tebliğ tarihi toplantı tarihinden önce olmalıdır.");
  return { ok: true, uyarilar };
}

export interface TebligEksikSonucu { eksik: string[]; tamam: number; toplam: number; uyarilar: string[]; engel: false }

/** Toplantı açılırken: tebliği eksik malik listesi. UYARIDIR, ENGEL DEĞİLDİR (engel: false). */
export function tebligEksikleri(malikIdleri: string[], kayitlar: TebligKaydi[]): TebligEksikSonucu {
  const var_ = new Set(kayitlar.map((k) => k.malikId));
  const eksik = malikIdleri.filter((id) => !var_.has(id));
  const uyarilar = eksik.length ? [`Çağrı tebliğ kanıtı eksik: ${eksik.length} malik (${eksik.join(", ")}). Bu bir uyarıdır, toplantı açılmasını engellemez.`] : [];
  return { eksik, tamam: malikIdleri.length - eksik.length, toplam: malikIdleri.length, uyarilar, engel: false };
}

// ------------------------------------------------------------ 2. Gündem dışı karar engeli
export const GUNDEM_DISI_HATA = "Gündem dışı karar alınamaz; öneri 'dilek ve temenni' olarak kaydedilir.";

/** Oy/karar yalnız toplantının gündem maddesine bağlı alınabilir (GK-08). */
export function gundemeBagliMi(gundemId: string | null | undefined, gundemIdleri: string[]): { ok: true } | { ok: false; hata: string } {
  return gundemId && gundemIdleri.includes(gundemId) ? { ok: true } : { ok: false, hata: GUNDEM_DISI_HATA };
}

export interface DilekTemenni { tur: "DILEK_TEMENNI"; metin: string; kararUretir: false; not: string }
/** Gündem dışı öneri: karar sonucu ÜRETMEZ; yalnız dilek-temenni kaydı. */
export function gundemDisiOneri(metin: string): DilekTemenni | { hata: string } {
  const m = metin?.trim();
  if (!m) return { hata: "Önerinin metni gerekli." };
  return { tur: "DILEK_TEMENNI", metin: m, kararUretir: false, not: "Dilek ve temenni olarak kaydedildi; karar sayılmaz." };
}

// ------------------------------------------------------------ 3. İbrada oy yasağı
export const IBRA_OY_YASAGI_YAZISI = "Bu maddede oy kullanamaz";
/** Gündem başlığı ibra mı? (başlıkta "ibra"). */
export const ibraMaddesiMi = (baslik: string) => /\bibra/i.test(baslik);

export function oyKullanabilirMi(g: { ibra?: boolean; ibraEdilenDaireler?: string[] }, daireId: string): { ok: true } | { ok: false; yazi: string } {
  return g.ibra && g.ibraEdilenDaireler?.includes(daireId) ? { ok: false, yazi: IBRA_OY_YASAGI_YAZISI } : { ok: true };
}

// ------------------------------------------------------------ 4. İptal süresi hatırlatıcısı (yalnız bilgi)
export const IPTAL_BILGI_NOTU = "Bilgi amaçlıdır; hukuki süre hesabı değildir. Dava hakkı ve süre için avukata danışın. TASLAK — AVUKAT ONAYI BEKLİYOR.";
export interface IptalHatirlatma {
  /** Hatırlatma tarihi (bilgi): min(başlangıç+1 ay, karar+6 ay). */
  tarih: string; birAy: string; azami: string; neye: "KARAR_TARIHI" | "OGRENME_TARIHI"; bilgiSatiri: string;
}
/**
 * GK-16: katılıp aykırı oy kullanan/katılan için karar tarihinden +1 ay; katılmayan için öğrenme tarihinden +1 ay;
 * her durumda en geç karar +6 ay. Ay sonu kırpılır (31 Ocak + 1 ay = 28/29 Şubat). Süre hesabı packages/hesap ayEkle ile.
 */
export function iptalHatirlatma(kararTarihi: string, ogrenmeTarihi?: string | null, birAy = 1, azamiAy = 6): IptalHatirlatma {
  const bas = ogrenmeTarihi ?? kararTarihi;
  const birAyT = ayEkle(bas, birAy), azami = ayEkle(kararTarihi, azamiAy);
  const tarih = birAyT < azami ? birAyT : azami;
  const neye = ogrenmeTarihi ? "OGRENME_TARIHI" : "KARAR_TARIHI";
  return { tarih, birAy: birAyT, azami, neye, bilgiSatiri: `İptal davası süresi hatırlatması: ${tarih.split("-").reverse().join(".")} (bilgi). ${IPTAL_BILGI_NOTU}` };
}
/** Takvim yükümlülüğü için ad (yükümlülük takvimi bu adla satır ekler). */
export const iptalYukumlulukAdi = (kararNo: string) => `Karar iptal süresi hatırlatması (bilgi): ${kararNo}`;

// ------------------------------------------------------------ 5. Bilgi amaçlı mod
export const KAT_MULKIYETI_DURUMLARI = ["KAT_MULKIYETI", "KAT_IRTIFAKI", "PAYLI_BILINMIYOR"] as const;
export type KatMulkiyetiDurumu = (typeof KAT_MULKIYETI_DURUMLARI)[number];
export const KAT_MULKIYETI_ETIKET: Record<KatMulkiyetiDurumu, string> = {
  KAT_MULKIYETI: "Kat mülkiyeti kurulu", KAT_IRTIFAKI: "Kat irtifakı", PAYLI_BILINMIYOR: "Paylı mülkiyet / bilinmiyor",
};
export const VARSAYILAN_KAT_MULKIYETI: KatMulkiyetiDurumu = "KAT_MULKIYETI";
export const BILGI_AMACLI_SERIT = "Bu yapıda KMK genel kurul kuralları uygulanmayabilir; çıktılar bilgi amaçlıdır";
export const BILGI_AMACLI_CIKTI_NOTU = "Bu çıktı bilgi amaçlıdır: yapının kat mülkiyeti durumu kurulu olarak işaretli değildir.";

export function katMulkiyetiDurumuCoz(d: string | null | undefined): KatMulkiyetiDurumu {
  return (KAT_MULKIYETI_DURUMLARI as readonly string[]).includes(d ?? "") ? (d as KatMulkiyetiDurumu) : VARSAYILAN_KAT_MULKIYETI;
}
export const bilgiAmacliMi = (d: string | null | undefined) => katMulkiyetiDurumuCoz(d) !== "KAT_MULKIYETI";
export const bilgiAmacliSerit = (d: string | null | undefined): string | null => (bilgiAmacliMi(d) ? BILGI_AMACLI_SERIT : null);
/** Tutanak/karar çıktısına eklenecek not (KAT_MULKIYETI ise null). */
export const bilgiAmacliCiktiNotu = (d: string | null | undefined): string | null => (bilgiAmacliMi(d) ? BILGI_AMACLI_CIKTI_NOTU : null);
