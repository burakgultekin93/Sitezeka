// HR-1: "Kullanıcı hareketleri" raporu — veri katmanı. DenetimIzi'ni insan okunur satırlara çevirir. SALT OKUR.
// İzin: rapor.hareket (YONETICI + DENETCI) -> tüm site hareketleri (kapsam "TUM").
// İzni olmayan giriş yapmış kullanıcı (KULLANICI/KURUL_UYESI) hata almaz: yalnız KENDİ hareketlerini görür (kapsam "KENDI").
// HR-1b (Burak, KARARLAR 2026-12-11): ad/telefon/e-posta/TCKN/IBAN MASKELENMEZ. Şifre/özet/tuz/token ASLA gösterilmez ("değişti").
// Tüm sorgular aktif siteId ile süzülür. En yeni önce.
import { db } from "@/lib/db";
import { aktifBaglam, YetkiHatasi } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";
import { paraBicim, tarihBicim } from "@/lib/format";
import { hareketlerXlsx } from "./rapor-excel";

export interface HareketFiltre { baslangic?: string; bitis?: string; kullaniciId?: string; tablo?: string; islem?: string; sayfa?: number; sayfaBoyu?: number }
export interface HareketDegisiklik { alan: string; onceki: string; sonraki: string }
export interface HareketSatiri {
  id: string;
  /** ISO (UTC). Ekranda GG.AA.YYYY SS:dd (İstanbul) için `zamanMetni` kullanın. */
  zaman: string;
  zamanMetni: string;
  kullaniciAd: string;
  islem: string;
  islemEtiket: string;
  kayitEtiket: string;
  /** HR-2v: kayda uygulama içi bağlantı (Gider → /giderler?id=, Ödeme/Makbuz → /makbuz/YYYY-NNNNNN, Daire → /daireler?daire=A-3, Kişi → /daireler?kisi=<id>, Tahakkuk → /bakiye/A-3). Bulunamazsa alan yok. */
  baglanti?: string;
  neden: string | null;
  degisiklikler: HareketDegisiklik[];
}
/** HR-2v: filtreye uyan TÜM kayıtların (yalnız sayfanın değil) özeti. */
export interface HareketOzet { toplam: number; kullaniciBasi: { ad: string; sayi: number }[]; islemBasi: { etiket: string; sayi: number }[] }
export interface HareketSonuc { kapsam: "TUM" | "KENDI"; satirlar: HareketSatiri[]; toplam: number; ozet: HareketOzet; kullanicilar: { id: string; ad: string }[]; tablolar: { kod: string; etiket: string }[] }

export const ISLEM_ETIKET: Record<string, string> = {
  OLUSTUR: "Oluşturdu", DUZELT: "Düzeltti", IPTAL: "İptal etti/Sildi", GERI_ALINDI: "Geri aldı",
  TALEP_ONAY: "Düzeltme talebini onayladı", TALEP_RED: "Düzeltme talebini reddetti",
  VER: "İzin verdi", KALDIR: "İzni kaldırdı", IZIN_DEGISTI: "İzin değiştirdi", VERILDI: "Verdi (onay/rıza)",
  KULLANICI_EKLENDI: "Kullanıcı ekledi", KULLANICI_ROL_EKLENDI: "Kullanıcıya rol ekledi", ROL_DEGISTI: "Rol değiştirdi",
  AKTIFLESTIRILDI: "Aktifleştirdi", PASIFLESTIRILDI: "Pasifleştirdi",
  SIFRE_BELIRLENDI: "Şifre belirledi", SIFRE_DEGISTI: "Şifre değiştirdi", GIRIS_EPOSTASI_BELIRLENDI: "Giriş e-postası belirledi",
  ONIZLEME: "Önizledi", DISA_AKTAR: "Dışa aktardı", DESTEK_GIRIS: "Destek girişi yaptı", DESTEK_CIKIS: "Destek çıkışı yaptı",
};
export const TABLO_ETIKET: Record<string, string> = {
  Gider: "Gider", GiderOdeme: "Gider ödemesi", GiderGrubu: "Gider grubu", Tedarikci: "Tedarikçi", Odeme: "Tahsilat/Ödeme", Makbuz: "Makbuz", OdemeBildirimi: "Ödeme bildirimi",
  OdemeKaydi: "Ödeme kaydı", Tahakkuk: "Tahakkuk", BorclandirmaIslem: "Borçlandırma", BorclandirmaPlan: "Borçlandırma planı", Daire: "Daire", DaireKisi: "Daire-kişi ilişkisi",
  Kisi: "Kişi", Kullanici: "Kullanıcı", KullaniciIzin: "Kullanıcı izni", DuzeltmeTalebi: "Düzeltme talebi", Site: "Site", SiteAyar: "Site ayarı", Aktarim: "Excel aktarımı", IhlalKaydi: "İhlal kaydı", CezaKarari: "Ceza kararı",
  BankaTalimati: "Ödeme talimatı", BankaHareket: "Banka hareketi", YevmiyeFis: "Yevmiye fişi", HariciGelir: "Harici gelir", KasaHesap: "Kasa/banka hesabı",
  Yukumluluk: "Yükümlülük", YukumlulukKaydi: "Yükümlülük kaydı", SiteBelgesi: "Site belgesi", IletisimGonderim: "İletişim gönderimi", Toplanti: "Toplantı", Karar: "Karar",
  HukukDosyasi: "Hukuk dosyası", HukukBelgesi: "Hukuk belgesi", IcraDosyasi: "İcra dosyası", Avukat: "Avukat", KvkkBasvuru: "KVKK başvurusu", SakinDavet: "Sakin daveti",
  SayacOkuma: "Sayaç okuma", Sayac: "Sayaç", SayacDagitim: "Sayaç dağıtımı", Abonelik: "Abonelik", YonetimPlani: "Yönetim planı", Rapor: "Rapor", AySonuPaketi: "Ay sonu paketi",
  Duyuru: "Duyuru", Katilim: "Katılım", GundemMaddesi: "Gündem maddesi", TaslakMesaj: "Taslak mesaj", RizaKaydi: "Rıza kaydı", AydinlatmaOkundu: "Aydınlatma okundu", SakinEkstre: "Sakin ekstresi",
};
const ALAN_ETIKET: Record<string, string> = {
  tutarKurus: "Tutar", tedarikci: "Tedarikçi", tedarikciId: "Tedarikçi", grup: "Grup", altGrup: "Alt grup", anaGrup: "Ana grup", tarih: "Tarih", vade: "Vade", belgeNo: "Belge no", fisNo: "Fiş no",
  aciklama: "Açıklama", donem: "Dönem", durum: "Durum", daire: "Daire", m2: "m²", arsaPayi: "Arsa payı", arsaPayiPayda: "Arsa payı paydası", kisiSayisi: "Kişi sayısı", ad: "Ad", telefon: "Telefon",
  eposta: "E-posta", adres: "Adres", girisEposta: "Giriş e-postası", rol: "Rol", roller: "Roller", aktif: "Aktif", izin: "İzin", islem: "İşlem", kalem: "Kalem", yontem: "Yöntem", kaynak: "Kaynak",
  tersFisNo: "Ters fiş no", gerekce: "Gerekçe", tahakkukSayisi: "Tahakkuk sayısı", giderFisNo: "Gider fiş no", dagitimFisNo: "Dağıtım fiş no", daireSayisi: "Daire sayısı", anahtar: "Dağıtım anahtarı",
  baslangic: "Başlangıç", bitis: "Bitiş", sonOdeme: "Son ödeme", belgeTarihi: "Belge tarihi", kalan: "Kalan", odenenKurus: "Ödenen", kalanKurus: "Kalan", kilitTarihi: "Kilit tarihi",
  talepEden: "Talep eden", onaylayan: "Onaylayan", neden: "Neden", giderId: "Gider", kasaHesapId: "Kasa hesabı", tur: "Tür", belge: "Belge",
};
const GIZLI = /(sifre|şifre|ozet|özet|tuz|hash|token|parola|password|secret|^kod$|girisKodu|otp)/i;

const alanAdi = (k: string) => ALAN_ETIKET[k] ?? k.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toLocaleUpperCase("tr"));
const kisaId = (id: string) => `#${id.slice(-6)}`;

/** İstanbul saati "GG.AA.YYYY SS:dd". */
export function istanbulZaman(d: Date | string): string {
  const p = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(d));
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("day")}.${g("month")}.${g("year")} ${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
}

function ayristir(s: string | null): Record<string, unknown> {
  if (!s) return {};
  try { const v = JSON.parse(s); return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : { deger: v }; } catch { return { deger: s }; }
}

/** Bir değeri (alan adına göre) maskeler/biçimler. Gizli alanlar için null döner (çağıran "değişti" yazar). */
function degerMetni(k: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (/kurus$/i.test(k) && typeof v === "number" && Number.isInteger(v)) return paraBicim(v);
  if (typeof v === "boolean") return v ? "Evet" : "Hayır";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihBicim(v);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return istanbulZaman(v);
    return v.length > 160 ? `${v.slice(0, 157)}…` : v;
  }
  const t = JSON.stringify(temizle(v));
  return t.length > 160 ? `${t.slice(0, 157)}…` : t;
}

/** İç içe nesnelerde yalnız gizli anahtarları ("gizli") kapatır; kişisel alanlar açık. */
function temizle(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => temizle(x));
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (GIZLI.test(k)) { o[k] = "gizli"; continue; }
      o[k] = x && typeof x === "object" ? temizle(x) : x;
    }
    return o;
  }
  return v;
}

/** Saf: önceki/sonraki JSON'dan yalnız DEĞİŞEN alanlar. Gizli alanlar "değişti" (değer yok). */
export function farkHesapla(oncekiJson: string | null, sonrakiJson: string | null): HareketDegisiklik[] {
  const o = ayristir(oncekiJson), s = ayristir(sonrakiJson);
  const anahtarlar = [...new Set([...Object.keys(s), ...Object.keys(o)])];
  const out: HareketDegisiklik[] = [];
  for (const k of anahtarlar) {
    if (JSON.stringify(o[k]) === JSON.stringify(s[k])) continue;
    if (GIZLI.test(k)) { out.push({ alan: alanAdi(k), onceki: "gizli", sonraki: "değişti" }); continue; }
    out.push({ alan: alanAdi(k), onceki: degerMetni(k, o[k]), sonraki: degerMetni(k, s[k]) });
  }
  return out;
}

/** İZ-1: Excel aktarımı (tablo "Aktarim", OLUSTUR) için okunur özet: "48 daire, 62 kişi eklendi". Kayıt yoksa null. */
export function aktarimOzetMetni(sonrakiJson: string | null): string | null {
  const k = ayristir(sonrakiJson) as { eklenen?: Record<string, unknown>; guncellenen?: Record<string, unknown>; sayilar?: { atlanan?: number; hatali?: number } };
  const say = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  const e = k.eklenen ?? {};
  const eklenen = ([["blok", "blok"], ["daire", "daire"], ["kisi", "kişi"], ["cari", "cari hesap"], ["fis", "fiş"], ["banka", "banka hareketi"]] as const)
    .map(([a, ad]) => [say(e[a]), ad] as const).filter(([n]) => n > 0).map(([n, ad]) => `${n} ${ad}`);
  const g = k.guncellenen ?? {};
  const guncellenen = ([["daire", "daire"], ["cari", "cari hesap"]] as const).map(([a, ad]) => [say(g[a]), ad] as const).filter(([n]) => n > 0).map(([n, ad]) => `${n} ${ad}`);
  const parcalar = [eklenen.length ? `${eklenen.join(", ")} eklendi` : "", guncellenen.length ? `${guncellenen.join(", ")} güncellendi` : ""].filter(Boolean);
  if (k.sayilar?.atlanan) parcalar.push(`${k.sayilar.atlanan} satır atlandı`);
  return parcalar.length ? parcalar.join("; ") : null;
}

const makbuzNoMetni = (yil: number, no: number) => `${yil}-${String(no).padStart(6, "0")}`;

/** Kayıt etiketi + uygulama içi bağlantı (bulunamayan/silinmiş kayıt için bağlantı yok). */
async function kayitEtiketleri(siteId: string, satirlar: { tablo: string; kayitId: string }[]): Promise<{ etiket: Map<string, string>; baglanti: Map<string, string> }> {
  const out = new Map<string, string>(), bag = new Map<string, string>();
  const ids = (t: string) => [...new Set(satirlar.filter((s) => s.tablo === t).map((s) => s.kayitId))];
  const anahtar = (t: string, id: string) => `${t}:${id}`;
  const daireKod = (d: { no: string; blok: { ad: string } }) => `${d.blok.ad.replace(/ Blok$/i, "")}-${d.no}`;
  const giderId = ids("Gider");
  if (giderId.length) for (const g of await db.gider.findMany({ where: { siteId, id: { in: giderId } } })) { out.set(anahtar("Gider", g.id), `Gider ${g.tedarikci}${g.belgeNo ? ` ${g.belgeNo}` : ""} ${paraBicim(g.tutarKurus)}`); bag.set(anahtar("Gider", g.id), `/giderler?id=${g.id}`); }
  const gOdemeId = ids("GiderOdeme");
  if (gOdemeId.length) for (const o of await db.giderOdeme.findMany({ where: { siteId, id: { in: gOdemeId } }, select: { id: true, giderId: true } })) bag.set(anahtar("GiderOdeme", o.id), `/giderler?id=${o.giderId}`);
  const odemeId = ids("Odeme");
  const makbuzId = ids("Makbuz");
  if (odemeId.length || makbuzId.length) {
    const mk = await db.makbuz.findMany({ where: { siteId, OR: [{ odemeId: { in: odemeId } }, { id: { in: makbuzId } }] }, select: { id: true, odemeId: true, yil: true, no: true } });
    for (const m of mk) { const l = `/makbuz/${makbuzNoMetni(m.yil, m.no)}`; bag.set(anahtar("Odeme", m.odemeId), l); bag.set(anahtar("Makbuz", m.id), l); }
  }
  if (odemeId.length) for (const o of await db.odeme.findMany({ where: { siteId, id: { in: odemeId } }, include: { daire: { include: { blok: true } } } })) out.set(anahtar("Odeme", o.id), `Ödeme ${daireKod(o.daire)} ${paraBicim(o.tutarKurus)}`);
  const tahId = ids("Tahakkuk");
  if (tahId.length) for (const t of await db.tahakkuk.findMany({ where: { siteId, id: { in: tahId } }, include: { daire: { include: { blok: true } }, kalem: true } })) { out.set(anahtar("Tahakkuk", t.id), `Tahakkuk ${daireKod(t.daire)} ${t.kalem.kod} ${t.donem} ${paraBicim(t.tutarKurus)}`); bag.set(anahtar("Tahakkuk", t.id), `/bakiye/${daireKod(t.daire)}`); }
  const daireId = ids("Daire");
  if (daireId.length) for (const d of await db.daire.findMany({ where: { siteId, id: { in: daireId } }, include: { blok: true } })) { out.set(anahtar("Daire", d.id), `Daire ${daireKod(d)}`); bag.set(anahtar("Daire", d.id), `/daireler?daire=${daireKod(d)}`); }
  const dkId = ids("DaireKisi");
  if (dkId.length) for (const x of await db.daireKisi.findMany({ where: { siteId, id: { in: dkId } }, include: { daire: { include: { blok: true } } } })) bag.set(anahtar("DaireKisi", x.id), `/daireler?daire=${daireKod(x.daire)}`);
  const kisiId = ids("Kisi");
  if (kisiId.length) for (const k of await db.kisi.findMany({ where: { siteId, id: { in: kisiId } } })) { out.set(anahtar("Kisi", k.id), `Kişi ${k.ad}`); bag.set(anahtar("Kisi", k.id), `/daireler?kisi=${k.id}`); }
  const kulId = ids("Kullanici");
  if (kulId.length) for (const k of await db.kullanici.findMany({ where: { id: { in: kulId }, roller: { some: { siteId } } } })) out.set(anahtar("Kullanici", k.id), `Kullanıcı ${k.ad}`);
  return { etiket: out, baglanti: bag };
}

function nerede(siteId: string, f: HareketFiltre) {
  const zaman: { gte?: Date; lte?: Date } = {};
  if (f.baslangic && /^\d{4}-\d{2}-\d{2}$/.test(f.baslangic)) zaman.gte = new Date(`${f.baslangic}T00:00:00+03:00`);
  if (f.bitis && /^\d{4}-\d{2}-\d{2}$/.test(f.bitis)) zaman.lte = new Date(`${f.bitis}T23:59:59.999+03:00`);
  return {
    siteId,
    ...(zaman.gte || zaman.lte ? { zaman } : {}),
    ...(f.kullaniciId ? { kullaniciId: f.kullaniciId } : {}),
    ...(f.tablo ? { tablo: f.tablo } : {}),
    ...(f.islem ? { islem: f.islem } : {}),
  };
}

interface Yetki { siteId: string; kapsam: "TUM" | "KENDI"; kendiId: string | null }
/** rapor.hareket varsa TUM; yoksa giriş yapmış (SAKIN dışı) kullanıcı için KENDI; oturumsuz/yalnız-sakin reddedilir. */
async function izinli(): Promise<Yetki> {
  const b = await aktifBaglam();
  if (await izinKontrol(b, "rapor.hareket")) return { siteId: b.siteId, kapsam: "TUM", kendiId: null };
  const kid = b.oturum?.kullaniciId ?? null;
  if (!kid || !b.roller.some((r) => r !== "SAKIN")) throw new YetkiHatasi("Kullanıcı hareketlerini görme yetkiniz yok.");
  return { siteId: b.siteId, kapsam: "KENDI", kendiId: kid };
}

async function oku(y: Yetki, f: HareketFiltre, atla: number, al: number): Promise<{ satirlar: HareketSatiri[]; toplam: number }> {
  const siteId = y.siteId;
  const where = nerede(siteId, y.kapsam === "KENDI" ? { ...f, kullaniciId: y.kendiId! } : f); // KENDI: kullanıcı filtresi zorla kendisi
  const [toplam, ham] = await Promise.all([
    db.denetimIzi.count({ where }),
    db.denetimIzi.findMany({ where, orderBy: [{ zaman: "desc" }, { id: "desc" }], skip: atla, take: al }),
  ]);
  const kulIds = [...new Set(ham.map((h) => h.kullaniciId).filter((x): x is string => !!x))];
  const kulAd = new Map((kulIds.length ? await db.kullanici.findMany({ where: { id: { in: kulIds } }, select: { id: true, ad: true } }) : []).map((k) => [k.id, k.ad]));
  const { etiket, baglanti } = await kayitEtiketleri(siteId, ham);
  const satirlar = ham.map((h): HareketSatiri => {
    const ad = h.kullaniciId ? kulAd.get(h.kullaniciId) : null;
    const ham1 = ad ?? h.kullanici ?? "Sistem";
    const tabloAd = TABLO_ETIKET[h.tablo] ?? h.tablo;
    const aktarim = h.tablo === "Aktarim" && h.islem === "OLUSTUR" ? aktarimOzetMetni(h.sonraki) : null;
    const aktarimDosya = aktarim ? (ayristir(h.sonraki).dosyaAdi as string | undefined) : undefined;
    return {
      id: h.id, zaman: h.zaman.toISOString(), zamanMetni: istanbulZaman(h.zaman),
      kullaniciAd: ham1,
      islem: h.islem, islemEtiket: ISLEM_ETIKET[h.islem] ?? h.islem.toLocaleLowerCase("tr").replace(/_/g, " ").replace(/^./, (c) => c.toLocaleUpperCase("tr")),
      kayitEtiket: aktarim ? `Excel aktarımı${aktarimDosya ? ` (${aktarimDosya})` : ""}: ${aktarim}` : etiket.get(`${h.tablo}:${h.kayitId}`) ?? `${tabloAd} ${kisaId(h.kayitId)}`,
      ...(baglanti.get(`${h.tablo}:${h.kayitId}`) ? { baglanti: baglanti.get(`${h.tablo}:${h.kayitId}`)! } : {}),
      neden: h.neden,
      degisiklikler: aktarim ? [{ alan: "Sonuç", onceki: "—", sonraki: aktarim }, ...(aktarimDosya ? [{ alan: "Dosya", onceki: "—", sonraki: aktarimDosya }] : [])] : farkHesapla(h.onceki, h.sonraki),
    };
  });
  return { satirlar, toplam };
}

/** Kullanıcı hareketleri (en yeni önce). İzin: rapor.hareket -> tümü; yoksa yalnız kendi hareketleri (kapsam KENDI). */
export async function kullaniciHareketleri(filtre: HareketFiltre = {}): Promise<HareketSonuc> {
  const y = await izinli();
  const siteId = y.siteId;
  const boy = Math.min(200, Math.max(1, Math.floor(filtre.sayfaBoyu ?? 50)));
  const sayfa = Math.max(1, Math.floor(filtre.sayfa ?? 1));
  const { satirlar, toplam } = await oku(y, filtre, (sayfa - 1) * boy, boy);
  const kg = await db.denetimIzi.groupBy({ by: ["kullaniciId"], where: { siteId, kullaniciId: y.kapsam === "KENDI" ? y.kendiId : { not: null } } });
  const kulIds = kg.map((x) => x.kullaniciId).filter((x): x is string => !!x);
  const kul = kulIds.length ? await db.kullanici.findMany({ where: { id: { in: kulIds } }, select: { id: true, ad: true } }) : [];
  const tg = await db.denetimIzi.groupBy({ by: ["tablo"], where: { siteId, ...(y.kapsam === "KENDI" ? { kullaniciId: y.kendiId } : {}) } });
  const where = nerede(siteId, y.kapsam === "KENDI" ? { ...filtre, kullaniciId: y.kendiId! } : filtre);
  const [gk, gi] = await Promise.all([
    db.denetimIzi.groupBy({ by: ["kullaniciId", "kullanici"], where, _count: { _all: true } }),
    db.denetimIzi.groupBy({ by: ["islem"], where, _count: { _all: true } }),
  ]);
  const kulAdlari = new Map(kul.map((k) => [k.id, k.ad]));
  const kb = new Map<string, number>();
  for (const g of gk) { const ad = (g.kullaniciId ? kulAdlari.get(g.kullaniciId) : null) ?? g.kullanici ?? "Sistem"; kb.set(ad, (kb.get(ad) ?? 0) + g._count._all); }
  const ozet: HareketOzet = {
    toplam,
    kullaniciBasi: [...kb].map(([ad, sayi]) => ({ ad, sayi })).sort((a, b) => b.sayi - a.sayi || a.ad.localeCompare(b.ad, "tr")),
    islemBasi: gi.map((g) => ({ etiket: ISLEM_ETIKET[g.islem] ?? g.islem.toLocaleLowerCase("tr").replace(/_/g, " ").replace(/^./, (c) => c.toLocaleUpperCase("tr")), sayi: g._count._all })).sort((a, b) => b.sayi - a.sayi || a.etiket.localeCompare(b.etiket, "tr")),
  };
  return {
    kapsam: y.kapsam, satirlar, toplam, ozet,
    kullanicilar: kul.map((k) => ({ id: k.id, ad: k.ad })).sort((a, b) => a.ad.localeCompare(b.ad, "tr")),
    tablolar: tg.map((t) => ({ kod: t.tablo, etiket: TABLO_ETIKET[t.tablo] ?? t.tablo })).sort((a, b) => a.etiket.localeCompare(b.etiket, "tr")),
  };
}

const EXCEL_ust = 5000;
/** Aynı filtreyle Excel (en çok 5.000 satır; sayfalama yok sayılır). İzin: rapor.hareket. */
export async function kullaniciHareketleriExcel(filtre: HareketFiltre = {}): Promise<{ dosyaAdi: string; icerik: Buffer; kesildi: boolean }> {
  const y = await izinli();
  const siteId = y.siteId;
  const { satirlar, toplam } = await oku(y, filtre, 0, EXCEL_ust);
  const site = await db.site.findUnique({ where: { id: siteId }, select: { ad: true } });
  const icerik = await hareketlerXlsx(satirlar, { siteAdi: site?.ad ?? "", baslangic: filtre.baslangic, bitis: filtre.bitis, toplam });
  return { dosyaAdi: `kullanici-hareketleri-${filtre.baslangic ?? "bas"}_${filtre.bitis ?? "son"}.xlsx`, icerik, kesildi: toplam > EXCEL_ust };
}
