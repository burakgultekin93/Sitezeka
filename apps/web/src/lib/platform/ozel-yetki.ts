// B7: platform yöneticisine özel yetkiler (site adı, faturalanan daire, fiyat satırı ekleme, siteye özel indirim).
// Hepsi: NEDEN ZORUNLU · tek transaction (değişiklik + PlatformIzi + siteye "Platform yönetimi" DenetimIzi) · eski->yeni değer izde.
// Oturum bilmez (server action'lar platformGerekli() çağırır). Kayıt silinmez: fiyat satırı eklenir, indirim pasifleştirilir.
// Sitenin gerçek daire/muhasebe kayıtlarına DOKUNMAZ.
import { kademeCoz } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { istanbulTarihi } from "@/lib/bugun";
import { daireSayilari } from "@/lib/abonelik-fiyat";
import { hata, iz, nedenDogrula } from "@/lib/platform/eylem";
import { BIRIM_ADLARI, type BolumTuruKodu } from "@/lib/birim";

const TARIH_RE = /^\d{4}-\d{2}-\d{2}$/;
function tarihDogrula(v: unknown, alan: string): string {
  if (typeof v !== "string" || !TARIH_RE.test(v)) return hata(`${alan} YYYY-AA-GG biçiminde olmalı.`);
  const d = new Date(`${v}T00:00:00+03:00`);
  if (Number.isNaN(d.getTime()) || istanbulTarihi(d) !== v) return hata(`${alan} geçerli bir tarih değil.`);
  return v;
}
const gunBasi = (t: string) => new Date(`${t}T00:00:00+03:00`);
const tamsayi = (v: unknown, ad: string, min: number, max: number): number => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < min || n > max) return hata(`${ad} ${min}-${max} arasında tam sayı olmalı.`);
  return n;
};

/* 1. Site adı */
export async function siteAdiDegistir(adminId: string, g: { siteId: string; yeniAd: unknown; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  const ad = typeof g.yeniAd === "string" ? g.yeniAd.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (ad.length < 2) hata("Site adı boş olamaz (en az 2 karakter).");
  if (ad.length > 120) hata("Site adı en fazla 120 karakter olabilir.");
  return db.$transaction(async (tx) => {
    const s = await tx.site.findUnique({ where: { id: g.siteId }, select: { ad: true } });
    if (!s) return hata("Site bulunamadı.");
    if (s.ad === ad) return hata("Yeni ad mevcut adla aynı.");
    await tx.site.update({ where: { id: g.siteId }, data: { ad } });
    await iz(tx, adminId, "SITE_AD_DEGISTIR", g.siteId, neden, { once: { ad: s.ad }, sonra: { ad } }, { tablo: "Site", kayitId: g.siteId });
    return { ad };
  });
}

/* 1b. BT-1: site birim adı (arayüz etiketi: Daire | İşyeri | Bölüm). Veri değişmez; yalnız Site.birimAdi. */
export async function birimAdiDegistir(adminId: string, g: { siteId: string; birimAdi: unknown; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  const birimAdi = typeof g.birimAdi === "string" ? g.birimAdi.trim() : "";
  if (!(BIRIM_ADLARI as readonly string[]).includes(birimAdi)) hata("Birim adı Daire, İşyeri ya da Bölüm olmalı.");
  return db.$transaction(async (tx) => {
    const s = await tx.site.findUnique({ where: { id: g.siteId }, select: { birimAdi: true } });
    if (!s) return hata("Site bulunamadı.");
    if (s.birimAdi === birimAdi) return hata("Birim adı zaten bu değerde.");
    await tx.site.update({ where: { id: g.siteId }, data: { birimAdi } });
    await iz(tx, adminId, "BIRIM_ADI_DEGISTIR", g.siteId, neden, { once: { birimAdi: s.birimAdi }, sonra: { birimAdi } }, { tablo: "Site", kayitId: g.siteId });
    return { birimAdi };
  });
}

/* 1c. BT-1: sitedeki TÜM bölümlerin türünü toplu ayarla (Daire.tur). Para/bakiye/kayıtlara dokunmaz; eski dağılım izde. */
export const BOLUM_TURLERI: readonly BolumTuruKodu[] = ["KONUT", "ISYERI", "DEPO", "OTOPARK", "DIGER"];
export async function bolumTurleriTopluAyarla(adminId: string, g: { siteId: string; tur: unknown; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  if (typeof g.tur !== "string" || !(BOLUM_TURLERI as readonly string[]).includes(g.tur)) hata("Bölüm türü KONUT, ISYERI, DEPO, OTOPARK ya da DIGER olmalı.");
  const tur = g.tur as BolumTuruKodu;
  return db.$transaction(async (tx) => {
    if (!(await tx.site.findUnique({ where: { id: g.siteId }, select: { id: true } }))) return hata("Site bulunamadı.");
    const dagilim = async () => Object.fromEntries((await tx.daire.groupBy({ by: ["tur"], where: { siteId: g.siteId }, _count: { _all: true } })).map((x) => [x.tur, x._count._all]));
    const once = await dagilim();
    const toplam = Object.values(once).reduce((t, n) => t + n, 0);
    if (toplam === 0) return hata("Sitede bölüm kaydı yok.");
    const degisecek = toplam - (once[tur] ?? 0);
    if (degisecek === 0) return hata("Tüm bölümler zaten bu türde.");
    await tx.daire.updateMany({ where: { siteId: g.siteId, tur: { not: tur } }, data: { tur } });
    await iz(tx, adminId, "BOLUM_TURU_TOPLU", g.siteId, neden, { once, sonra: { [tur]: toplam } }, { tablo: "Site", kayitId: g.siteId });
    return { degisen: degisecek, toplam };
  });
}

/* 2. Faturalanan daire sayısı (abonelik düzeyinde geçersiz kılma; null = gerçek sayı) */
export async function faturaDaireSayisiAyarla(adminId: string, g: { siteId: string; sayi: unknown; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  const sayi = g.sayi === null || g.sayi === undefined || g.sayi === "" ? null : tamsayi(g.sayi, "Faturalanan daire sayısı", 1, 100000);
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    if (a.faturaDaireSayisi === sayi) return hata("Faturalanan daire sayısı zaten bu değerde.");
    await tx.abonelik.update({ where: { siteId: g.siteId }, data: { faturaDaireSayisi: sayi } });
    const d = await daireSayilari(g.siteId, tx);
    await iz(tx, adminId, "FATURA_DAIRE_AYARLA", g.siteId, neden, { once: { faturaDaireSayisi: a.faturaDaireSayisi }, sonra: { faturaDaireSayisi: sayi, gercekDaire: d.gercek } });
    return { faturalanan: d.faturalanan, gercek: d.gercek };
  });
}

/* 3. Fiyat satırı ekle (PlanFiyat'a yeni satır; eskiler silinmez/değişmez; mevcut aboneliklere dokunulmaz) */
export const BILINEN_PLANLAR: Record<string, string> = { TEMEL: "Temel", PROFESYONEL: "Profesyonel" };
export interface FiyatGirdisi { planKodu: unknown; donem: unknown; daireBasiKurus: unknown; tabanKurus: unknown; kademe?: unknown; gecerlilikTarihi: unknown; neden: unknown }
export async function fiyatSatiriEkle(adminId: string, g: FiyatGirdisi, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  if (g.donem !== "AYLIK" && g.donem !== "YILLIK") hata("Dönem AYLIK ya da YILLIK olmalı.");
  const donem = g.donem as "AYLIK" | "YILLIK";
  const planKodu = typeof g.planKodu === "string" ? g.planKodu : "";
  const daireBasi = tamsayi(g.daireBasiKurus, "Daire başı fiyat (kuruş)", 1, 100_000_000);
  const taban = tamsayi(g.tabanKurus, "Taban (kuruş)", 0, 1_000_000_000);
  const tarih = tarihDogrula(g.gecerlilikTarihi, "Geçerlilik tarihi");
  const bugun = istanbulTarihi(simdi);
  if (tarih < bugun) hata("Geçerlilik tarihi geçmişte olamaz.");
  const gecerlilik = tarih === bugun ? simdi : gunBasi(tarih); // bugünse hemen geçerli (tohum satırı da bugün yazılmış olabilir)
  // Kademe: [{ustDaire, indirimYuzde}] — ustDaire artan; yalnız sonuncu null olabilir; indirim 0-100.
  const hamKademe = g.kademe === undefined || g.kademe === null || g.kademe === "" ? [] : typeof g.kademe === "string" ? (() => { try { return JSON.parse(g.kademe as string); } catch { return hata("Kademe listesi geçersiz."); } })() : g.kademe;
  if (!Array.isArray(hamKademe) || hamKademe.length > 10) hata("Kademe listesi geçersiz (en çok 10 kademe).");
  let onceki = 0;
  const kademe = (hamKademe as Array<{ ustDaire?: unknown; indirimYuzde?: unknown }>).map((k, i, arr) => {
    const son = i === arr.length - 1;
    const ust = k?.ustDaire === null || k?.ustDaire === undefined || k?.ustDaire === "" ? null : Number(k.ustDaire);
    if (ust === null && !son) return hata("Üst sınırı olmayan kademe yalnız sonuncu olabilir.");
    if (ust !== null && (!Number.isInteger(ust) || ust <= onceki)) return hata("Kademe üst sınırları artan tam sayı olmalı.");
    const y = Number(k?.indirimYuzde ?? 0);
    if (!Number.isFinite(y) || y < 0 || y > 100 || Math.abs(Math.round(y * 100) - y * 100) > 1e-6) return hata("Kademe indirimi 0-100 arası (en çok 2 ondalık) olmalı.");
    if (ust !== null) onceki = ust;
    return { ustDaire: ust, indirimYuzde: y };
  });
  const kademeJson = JSON.stringify(kademe);
  return db.$transaction(async (tx) => {
    if (planKodu === "PILOT") return hata("Geçersiz plan.");
    let p = await tx.plan.findUnique({ where: { kod: planKodu } });
    // Boş-durum dayanıklılığı: bilinen planlar (migration normalde ekler) hiç yoksa ilk fiyat satırıyla birlikte oluşturulur.
    if (!p && BILINEN_PLANLAR[planKodu]) p = await tx.plan.create({ data: { kod: planKodu, ad: BILINEN_PLANLAR[planKodu], aktif: true } });
    if (!p) return hata("Geçersiz plan.");
    if (await tx.planFiyat.findFirst({ where: { planKodu, donem, gecerlilikBaslangic: gecerlilik } })) return hata("Bu plan/dönem için aynı anda geçerli bir satır zaten var.");
    const gecerli = await tx.planFiyat.findFirst({ where: { planKodu, donem, gecerlilikBaslangic: { lte: gecerlilik } }, orderBy: { gecerlilikBaslangic: "desc" } });
    const ozet = (r: { daireBasiKurus: number; tabanKurus: number; kademeJson: string; gecerlilikBaslangic: Date } | null) => r && { daireBasiKurus: r.daireBasiKurus, tabanKurus: r.tabanKurus, kademe: kademeCoz(r.kademeJson), gecerlilikBaslangic: r.gecerlilikBaslangic.toISOString() };
    const yeni = await tx.planFiyat.create({ data: { planKodu, donem, daireBasiKurus: daireBasi, tabanKurus: taban, kademeJson, gecerlilikBaslangic: gecerlilik } });
    // Fiyat siteye özel değil: PlatformIzi (hedefSiteId yok). Mevcut Abonelik satırlarına YAZILMAZ (kilitli fiyat korunur).
    await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem: "FIYAT_EKLE", hedefSiteId: null, neden: `${planKodu} ${donem} · ${neden}`, onceki: JSON.stringify(ozet(gecerli)), sonraki: JSON.stringify(ozet(yeni)) } });
    return { id: yeni.id, gecerlilikBaslangic: yeni.gecerlilikBaslangic };
  });
}

/* 4. Siteye özel indirim (tek aktif; kaldırma = pasifleştirme) */
export interface IndirimGirdisi { siteId: string; tur: unknown; deger: unknown; bitis?: unknown; aciklama: unknown; neden: unknown }
const virgulOndalik = (v: unknown) => (typeof v === "string" ? v.trim().replace(",", ".") : v);
export async function indirimTanimla(adminId: string, g: IndirimGirdisi, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  const aciklama = typeof g.aciklama === "string" ? g.aciklama.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (aciklama.length < 3 || aciklama.length > 200) hata("İndirim açıklaması 3-200 karakter olmalı.");
  if (g.tur !== "YUZDE" && g.tur !== "SABIT") hata("İndirim türü YUZDE ya da SABIT olmalı.");
  let yuzdeBp: number | null = null, sabitKurus: number | null = null;
  if (g.tur === "YUZDE") {
    const y = Number(virgulOndalik(g.deger));
    const bp = Math.round(y * 100);
    if (!Number.isFinite(y) || Math.abs(bp - y * 100) > 1e-6 || bp < 1 || bp > 10000) hata("Yüzde 0,01 ile 100 arasında (en çok 2 ondalık) olmalı.");
    yuzdeBp = bp;
  } else sabitKurus = tamsayi(typeof g.deger === "string" ? g.deger.trim() : g.deger, "Sabit indirim (kuruş)", 1, 1_000_000_000);
  let bitis: Date | null = null;
  if (g.bitis !== undefined && g.bitis !== null && g.bitis !== "") {
    const t = tarihDogrula(g.bitis, "Bitiş tarihi");
    if (t < istanbulTarihi(simdi)) hata("Bitiş tarihi geçmişte olamaz.");
    bitis = gunBasi(t);
  }
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId }, select: { id: true } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    const mevcut = await tx.siteIndirim.findFirst({ where: { aktifSiteId: g.siteId } });
    if (mevcut) {
      const doldu = mevcut.bitis && istanbulTarihi(mevcut.bitis) < istanbulTarihi(simdi);
      if (!doldu) return hata("Sitenin zaten aktif bir indirimi var; önce kaldırın.");
      await tx.siteIndirim.update({ where: { id: mevcut.id }, data: { aktifSiteId: null, pasifTarihi: simdi, pasifNedeni: "Süresi doldu (yeni indirim tanımlanırken kapatıldı)" } });
    }
    let yeni;
    try {
      yeni = await tx.siteIndirim.create({ data: { siteId: g.siteId, aktifSiteId: g.siteId, tur: g.tur as "YUZDE" | "SABIT", yuzdeBp, sabitKurus, bitis, aciklama, olusturanId: adminId } });
    } catch { return hata("Sitenin zaten aktif bir indirimi var."); }
    const ozet = (x: { tur: string; yuzdeBp: number | null; sabitKurus: number | null; bitis: Date | null; aciklama: string } | null) => x && { tur: x.tur, yuzdeBp: x.yuzdeBp, sabitKurus: x.sabitKurus, bitis: x.bitis ? istanbulTarihi(x.bitis) : null, aciklama: x.aciklama };
    await iz(tx, adminId, "INDIRIM_TANIMLA", g.siteId, neden, { once: ozet(mevcut && !(mevcut.bitis && istanbulTarihi(mevcut.bitis) < istanbulTarihi(simdi)) ? mevcut : null), sonra: ozet(yeni) }, { tablo: "SiteIndirim", kayitId: yeni.id });
    return { id: yeni.id };
  });
}

export async function indirimKaldir(adminId: string, g: { siteId: string; neden: unknown }, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const m = await tx.siteIndirim.findFirst({ where: { aktifSiteId: g.siteId } });
    if (!m) return hata("Sitenin aktif indirimi yok.");
    const k = await tx.siteIndirim.updateMany({ where: { id: m.id, aktifSiteId: g.siteId }, data: { aktifSiteId: null, pasifTarihi: simdi, pasifNedeni: neden } });
    if (k.count !== 1) return hata("İndirim zaten kaldırılmış.");
    await iz(tx, adminId, "INDIRIM_KALDIR", g.siteId, neden, { once: { tur: m.tur, yuzdeBp: m.yuzdeBp, sabitKurus: m.sabitKurus, bitis: m.bitis ? istanbulTarihi(m.bitis) : null, aciklama: m.aciklama, aktif: true }, sonra: { aktif: false } }, { tablo: "SiteIndirim", kayitId: m.id });
    return { id: m.id };
  });
}

/* 5. ONAY-48: fiyat kilidini kaldır (null; silme yok, eski değer PlatformIzi.onceki'de). Sonraki aktivasyon/yenilemede güncel fiyat yazılır. */
export async function fiyatKilidiKaldir(adminId: string, g: { siteId: string; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    if (!a.fiyatKilidiJson) return hata("Sitenin fiyat kilidi yok.");
    const k = await tx.abonelik.updateMany({ where: { siteId: g.siteId, fiyatKilidiJson: a.fiyatKilidiJson }, data: { fiyatKilidiJson: null } });
    if (k.count !== 1) return hata("Fiyat kilidi zaten kaldırılmış.");
    let eski: unknown = a.fiyatKilidiJson; try { eski = JSON.parse(a.fiyatKilidiJson); } catch { /* ham metin */ }
    await iz(tx, adminId, "FIYAT_KILIDI_KALDIR", g.siteId, neden, { once: { fiyatKilidi: eski }, sonra: { fiyatKilidi: null } });
    return { kaldirildi: true };
  });
}
