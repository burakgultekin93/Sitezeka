// Ticari sürüm B3: abonelik durumu motoru — SAF fonksiyonlar (veritabanı yok, saat dışarıdan verilir).
// Kural (ONAY-41..46): DENEME süresi dolunca SURESI_DOLDU = salt-okunur (veri silinmez; görüntüleme + dışa aktarım açık, yazma reddedilir).
// PILOT ve AKTIF tam yetkili; ASKIDA / IPTAL / SURESI_DOLDU salt-okunur. AKTIF dönemi bitince 7 gün "ödeme bekleniyor" ek süresi (spec D), sonra salt-okunur.
// Gün sayımı İSTANBUL takvim günüyle yapılır (UTC değil): deneme bitiş anı İstanbul tarihine çevrilir; bitiş günü DAHİL (kalan 0 = son gün, yazma açık).
import { istanbulTarihi } from "@/lib/bugun";

export type AbonelikDurum = "DENEME" | "AKTIF" | "SURESI_DOLDU" | "ASKIDA" | "IPTAL" | "PILOT";
export type KilitNedeni = "DENEME_BITTI" | "DONEM_BITTI" | "ASKIDA" | "IPTAL" | "EK_SITE_ODEME";

export const ODEME_BEKLEME_EK_SURESI_GUN = 7;
/** Ek site (ONAY-44): denemesiz açılır; durum SURESI_DOLDU + bu işaret `notPlatform` alanında. (Ayrı enum değeri gerekirse B4.) */
export const EK_SITE_ISARETI = "EK_SITE_ODEME_BEKLIYOR";
/** Ödeme/abonelik ekranı yolu (B4/F2 bu yolu sağlar). */
export const ODEME_YOLU = "/abonelik";

export interface AbonelikGirdi { durum: AbonelikDurum; denemeBitis: Date | null; donemBitis: Date | null; notPlatform?: string | null }
export interface AbonelikDegerlendirme {
  kayitliDurum: AbonelikDurum;
  etkinDurum: AbonelikDurum;
  /** Süreli abonelikte kalan takvim günü (bitiş günü dahil; son gün = 0, süre geçmişse 0). Süresizde null. */
  kalanGun: number | null;
  yazmaIzni: boolean;
  /** 7, 3 ya da 1 (kalan ≤ bu değer; en dar olan). Uyarı yoksa null. */
  uyariSeviyesi: 7 | 3 | 1 | null;
  neden: KilitNedeni | null;
  /** AKTIF dönemi bitti, 7 günlük ek süredeyiz (yazma açık, ödeme bekleniyor). */
  odemeBekleniyor: boolean;
  /** Kayıtlı durum ile etkin durum farklı: veritabanı güncellenmeli (DENEME/AKTIF -> SURESI_DOLDU). */
  durumDegisti: boolean;
  /** Kullanıcıya gösterilecek Türkçe mesaj (kilit ya da uyarı varsa). */
  mesaj: string | null;
}

const GUN_MS = 86_400_000;
/** İki YYYY-MM-DD arasındaki takvim günü (b - a). */
export function gunFarki(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / GUN_MS);
}
const uyari = (kalan: number): 7 | 3 | 1 | null => (kalan <= 1 ? 1 : kalan <= 3 ? 3 : kalan <= 7 ? 7 : null);

const KILIT_MESAJI: Record<KilitNedeni, string> = {
  DENEME_BITTI: "Deneme süreniz doldu; hesap salt-okunur. Verileriniz korunuyor: görüntüleyebilir ve dışa aktarabilirsiniz. Yeni kayıt girmek için ücretli plana geçin (Abonelik sayfası).",
  DONEM_BITTI: "Abonelik döneminiz sona erdi ve ödeme alınamadı; hesap salt-okunur. Verileriniz korunuyor. Devam etmek için aboneliğinizi yenileyin (Abonelik sayfası).",
  ASKIDA: "Aboneliğiniz askıya alındı; hesap salt-okunur. Verileriniz korunuyor. Ayrıntı için destek ile iletişime geçin.",
  IPTAL: "Aboneliğiniz iptal edildi; hesap salt-okunur. Verileriniz korunuyor ve dışa aktarabilirsiniz.",
  EK_SITE_ODEME: "Bu ek site için ödeme bekleniyor; ödeme onaylanana kadar salt-okunur. Plan seçip ödemeyi bildirin (Abonelik sayfası).",
};

/** Abonelik durumunu verilen "bugün" (YYYY-MM-DD, İstanbul) için değerlendirir. Saf; yan etki yok. */
export function abonelikDegerlendir(a: AbonelikGirdi, bugunTarih: string): AbonelikDegerlendirme {
  const sonuc = (p: Partial<AbonelikDegerlendirme> & Pick<AbonelikDegerlendirme, "etkinDurum" | "yazmaIzni">): AbonelikDegerlendirme => {
    const r: AbonelikDegerlendirme = { kayitliDurum: a.durum, kalanGun: null, uyariSeviyesi: null, neden: null, odemeBekleniyor: false, durumDegisti: false, mesaj: null, ...p };
    r.durumDegisti = r.etkinDurum !== a.durum;
    return r;
  };
  switch (a.durum) {
    case "PILOT": return sonuc({ etkinDurum: "PILOT", yazmaIzni: true });
    case "ASKIDA": return sonuc({ etkinDurum: "ASKIDA", yazmaIzni: false, neden: "ASKIDA", mesaj: KILIT_MESAJI.ASKIDA });
    case "IPTAL": return sonuc({ etkinDurum: "IPTAL", yazmaIzni: false, neden: "IPTAL", mesaj: KILIT_MESAJI.IPTAL });
    case "SURESI_DOLDU": {
      const ek = a.notPlatform === EK_SITE_ISARETI;
      const neden: KilitNedeni = ek ? "EK_SITE_ODEME" : a.donemBitis ? "DONEM_BITTI" : "DENEME_BITTI";
      return sonuc({ etkinDurum: "SURESI_DOLDU", yazmaIzni: false, kalanGun: ek ? null : 0, neden, mesaj: KILIT_MESAJI[neden] });
    }
    case "DENEME": {
      if (!a.denemeBitis) return sonuc({ etkinDurum: "DENEME", yazmaIzni: true }); // beklenmez (kontrol.ts K-H); kullanıcıyı kilitlemeyiz
      const kalan = gunFarki(bugunTarih, istanbulTarihi(a.denemeBitis));
      if (kalan < 0) return sonuc({ etkinDurum: "SURESI_DOLDU", yazmaIzni: false, kalanGun: 0, neden: "DENEME_BITTI", mesaj: KILIT_MESAJI.DENEME_BITTI });
      const u = uyari(kalan);
      return sonuc({ etkinDurum: "DENEME", yazmaIzni: true, kalanGun: kalan, uyariSeviyesi: u, mesaj: u ? `Deneme süreniz ${kalan === 0 ? "bugün bitiyor" : `${kalan} gün sonra bitiyor`}. Kesintisiz devam için ücretli plana geçin.` : null });
    }
    case "AKTIF": {
      if (!a.donemBitis) return sonuc({ etkinDurum: "AKTIF", yazmaIzni: true }); // süresiz (elle aktive)
      const kalan = gunFarki(bugunTarih, istanbulTarihi(a.donemBitis));
      if (kalan >= 0) {
        const u = uyari(kalan);
        return sonuc({ etkinDurum: "AKTIF", yazmaIzni: true, kalanGun: kalan, uyariSeviyesi: u, mesaj: u ? `Abonelik döneminiz ${kalan === 0 ? "bugün bitiyor" : `${kalan} gün sonra bitiyor`}. Yenileme ödemesini bildirin.` : null });
      }
      if (-kalan <= ODEME_BEKLEME_EK_SURESI_GUN) {
        const kalanEk = ODEME_BEKLEME_EK_SURESI_GUN + kalan;
        return sonuc({ etkinDurum: "AKTIF", yazmaIzni: true, kalanGun: 0, uyariSeviyesi: 1, odemeBekleniyor: true, mesaj: `Abonelik döneminiz bitti; ödeme bekleniyor. ${kalanEk} gün sonra hesap salt-okunur olur.` });
      }
      return sonuc({ etkinDurum: "SURESI_DOLDU", yazmaIzni: false, kalanGun: 0, neden: "DONEM_BITTI", mesaj: KILIT_MESAJI.DONEM_BITTI });
    }
  }
}

/** Platform yöneticisi elle uzatma: yeni bitiş = max(mevcut bitiş, şimdi) + gün. Durum DENEME'ye döner (SURESI_DOLDU ise geri açılır). */
export function denemeUzat(mevcutBitis: Date | null, simdi: Date, gun: number): { denemeBitis: Date; durum: "DENEME" } {
  if (!Number.isInteger(gun) || gun < 1 || gun > 365) throw new Error("Uzatma 1-365 gün olmalı.");
  const taban = mevcutBitis && mevcutBitis.getTime() > simdi.getTime() ? mevcutBitis : simdi;
  return { denemeBitis: new Date(taban.getTime() + gun * GUN_MS), durum: "DENEME" };
}

/** Takvim ayı ekler (31 Ocak + 1 ay = 28/29 Şubat; ay sonu taşmaz). */
export function ayEkle(d: Date, ay: number): Date {
  const r = new Date(d.getTime());
  const gun = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + ay);
  const sonGun = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(gun, sonGun));
  return r;
}

/** Aktivasyon (ödeme onayı): dönem başı = şimdi (dönem hâlâ sürüyorsa mevcut bitişten devam), bitiş = +1 ay / +12 ay. */
export function aktivasyonDonemi(simdi: Date, donem: "AYLIK" | "YILLIK", mevcutDonemBitis: Date | null = null): { durum: "AKTIF"; donemBaslangic: Date; donemBitis: Date } {
  const baslangic = mevcutDonemBitis && mevcutDonemBitis.getTime() > simdi.getTime() ? mevcutDonemBitis : simdi;
  return { durum: "AKTIF", donemBaslangic: baslangic, donemBitis: ayEkle(baslangic, donem === "YILLIK" ? 12 : 1) };
}
