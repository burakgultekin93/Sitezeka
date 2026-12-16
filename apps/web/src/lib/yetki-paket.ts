// KY-B: izin anahtarları + rol paketleri. SAF (veritabanı yok, edge-güvenli): test edilebilir; sunucu kontrolü yetki.ts'te.
// Etkin izin = rol paketi + kişi başı VER - KALDIR (son kayıt geçerli). YONETICI her zaman tüm izinlere sahiptir (kapatılamaz).
import type { Rol } from "./oturum-imza";

export const IZINLER = [
  "okuma.mali", "okuma.kisi", "talep.olustur", "tahsilat.gir", "gider.gir", "gider.onayla", "borclandir",
  "iletisim.gonder", "ayar.degistir", "kullanici.yonet", "donem.kilitle", "duzeltme.karar", "ihlal", "daire.duzenle",
  "rapor.hareket", "kayit.iptal",
] as const;
export type Izin = (typeof IZINLER)[number];

/** Yönetici dışına VERİLEMEZ (v1; ikinci yönetici v2 — spec Q3). */
export const YALNIZ_YONETICI: readonly Izin[] = ["kullanici.yonet", "donem.kilitle", "duzeltme.karar"];

export const IZIN_ACIKLAMA: Record<Izin, string> = {
  "okuma.mali": "Mali kayıtları (bilanço, defter, ekstre, fatura, tahsilat) salt okuma",
  "okuma.kisi": "Kişi/telefon/adres alanlarını görme (KVKK: dar)",
  "talep.olustur": "Kayıtlarda “Düzeltme talep et”",
  "tahsilat.gir": "Tahsilat girişi, banka eşleştirme onayı, ödeme bildirimi onayı",
  "gider.gir": "Fatura/gider girişi",
  "gider.onayla": "Gider ödemesi / ödeme talimatı / virman",
  "borclandir": "Dönem borçlandırma, sayaç okuma-dağıtım",
  "iletisim.gonder": "SMS/e-posta/duyuru/toplu bildirim, sakin davet",
  "ayar.degistir": "Ayarlar, veri aktarımı, hukuk/icra kayıtları, takvim",
  "kullanici.yonet": "Kullanıcı ve izin yönetimi (yalnız yönetici)",
  "donem.kilitle": "Dönem kilidi (yalnız yönetici)",
  "duzeltme.karar": "Düzeltme talebi onay/red (yalnız yönetici)",
  "kayit.iptal": "Kayıt silme ve düzenleme (iz kalır; silme geri alınabilir)",
  "daire.duzenle": "Bağımsız bölüm m², arsa payı (hisse) ve malik/kiracı bilgisini düzeltme (yönetici paketi; kişiye ayrıca verilebilir)",
  "rapor.hareket": "Raporlar > Kullanıcı hareketleri (kim ne zaman neyi değiştirdi; yönetici ve denetçi paketinde)",
  ihlal: "Kural ihlali kaydı, uyarı/ihtar, cezai şart kararı ve tahakkuku, itiraz sonucu (yönetici paketi; kişiye ayrıca verilebilir)",
};

/** Rol -> hazır izin paketi (kodda sabit). */
export const ROL_PAKETI: Record<Rol, readonly Izin[]> = {
  YONETICI: IZINLER,
  KULLANICI: ["okuma.mali", "talep.olustur", "tahsilat.gir", "gider.gir"],
  KURUL_UYESI: ["okuma.mali"],
  DENETCI: ["okuma.mali", "rapor.hareket"],
  SAKIN: [],
};

export interface IzinKaydi { izin: string; islem: string; tarih: Date | string; id?: string }

/** Kişi başı kayıtlardan (izin başına SON kayıt) etkin VER/KALDIR haritası. */
export function sonIzinKayitlari(kayitlar: IzinKaydi[]): Map<string, "VER" | "KALDIR"> {
  const sirali = [...kayitlar].sort((a, b) => {
    const t = new Date(a.tarih).getTime() - new Date(b.tarih).getTime();
    return t !== 0 ? t : (a.id ?? "") < (b.id ?? "") ? -1 : 1;
  });
  const m = new Map<string, "VER" | "KALDIR">();
  for (const k of sirali) if (k.islem === "VER" || k.islem === "KALDIR") m.set(k.izin, k.islem);
  return m;
}

/** Paket + VER - KALDIR. Çoklu rolde paketler birleşir. YONETICI: hepsi. VER, yalnız-yönetici izinlerinde yok sayılır. */
export function etkinIzinler(roller: readonly Rol[], kayitlar: IzinKaydi[] = []): Set<Izin> {
  if (roller.includes("YONETICI")) return new Set(IZINLER);
  const set = new Set<Izin>();
  for (const r of roller) for (const i of ROL_PAKETI[r] ?? []) set.add(i);
  for (const [izin, islem] of sonIzinKayitlari(kayitlar)) {
    if (!(IZINLER as readonly string[]).includes(izin)) continue;
    if (islem === "VER" && !YALNIZ_YONETICI.includes(izin as Izin)) set.add(izin as Izin);
    else if (islem === "KALDIR") set.delete(izin as Izin);
  }
  return set;
}

/** Paketten sapma ("özel" rozeti): kişi başı kayıt paketin etkin sonucunu gerçekten değiştiriyorsa true. */
export function paketSapmasi(roller: readonly Rol[], kayitlar: IzinKaydi[]): { izin: Izin; islem: "VER" | "KALDIR" }[] {
  const paket = new Set<Izin>();
  for (const r of roller) for (const i of ROL_PAKETI[r] ?? []) paket.add(i);
  const out: { izin: Izin; islem: "VER" | "KALDIR" }[] = [];
  for (const [izin, islem] of sonIzinKayitlari(kayitlar)) {
    if (!(IZINLER as readonly string[]).includes(izin)) continue;
    const i = izin as Izin;
    if ((islem === "VER" && !paket.has(i) && !YALNIZ_YONETICI.includes(i)) || (islem === "KALDIR" && paket.has(i))) out.push({ izin: i, islem });
  }
  return out;
}
