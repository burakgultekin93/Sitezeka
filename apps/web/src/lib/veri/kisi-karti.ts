// KK-1: kişi kartı veri katmanı (salt okunur). Bakiyenin tek kaynağı bakiyeHesapla (daireleriGetir üzerinden); burada yeniden hesaplanmaz.
// Toplam = kişinin AKTİF olduğu dairelerin motor bakiyeleri (daire bazlı; aynı dairede birden çok kişi varsa daire bakiyesi paylaşılır).
// Eski dairelerdeki kişiye bağlı cari bakiyesi ayrı (`eskiCariler`) tutulur ve toplama KATILMAZ.
// Her sorgu siteId ile filtrelenir; başka sitenin kişisi "bulunamadı" döner.
import { kurusToplam } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { cariEkstre, cariListesi } from "./cari";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { FinansHatasi } from "./finans-ortak";
import { ISLEM_ETIKET, TABLO_ETIKET, farkHesapla, istanbulZaman, type HareketDegisiklik } from "./kullanici-hareket";
import { kisiMaskele, type VeriSecenek } from "./liste-filtre";

export interface KisiKartiKisi {
  id: string;
  /** Ad (son sözcük hariç). Kisi tablosunda tek `ad` alanı vardır: "Ad Soyad" son boşlukta bölünür. */
  ad: string;
  soyad: string;
  adSoyad: string;
  telefon: string | null;
  eposta: string | null;
  /** KK-1b: posta adresi (≤300 karakter). okuma.kisi yoksa dolu ise "***" döner. */
  adres: string | null;
  /** okuma.kisi yoksa true: ad/telefon/e-posta/adres maskeli döner. */
  maskeli: boolean;
}
export interface KisiKartiRol { daireKodu: string; daireId: string; rol: "MALIK" | "KIRACI"; baslangic: string; bitis: string | null }
export interface KisiKartiAktifDaire {
  daireId: string; daireKodu: string; roller: ("MALIK" | "KIRACI")[];
  vadesiGelmisKurus: number; yaklasanKurus: number; avansKurus: number;
}
export interface KisiKartiCari { cariId: string; tur: string; daireKodu: string | null; aktif: boolean; bakiyeKurus: number; avansKurus: number; netKurus: number }
/** Eski (bitmiş) malik/kiracı görevi: o hesabın borç, ödeme ve kalan tutarları (cari defterinden; yeni hesap yok). */
export interface KisiKartiEskiDonem {
  daireId: string; daireKodu: string; rol: "MALIK" | "KIRACI"; baslangic: string; bitis: string;
  /** Bu görevin cari hesabı yoksa null: borç/ödeme tutarı kişiye ayrılmamıştır, daire hesabında durur. */
  cariId: string | null;
  /** Aynı daire ve rolde birden çok görev kaydı varsa tutarlar yalnız en yeni kayıtta gösterilir; diğerleri buna işaret eder. */
  ayniHesap: boolean;
  borclandirilanKurus: number; odenenKurus: number;
  /** + = borçlu (kalan borç), - = alacak (fazla ödeme). */
  kalanKurus: number;
  satirlar: { tarih: string; fisTuru: string; aciklama: string; borcKurus: number; alacakKurus: number }[];
}
export interface KisiKartiIslem {
  id: string; zaman: string; zamanMetni: string; kullaniciAd: string; tablo: string; tabloEtiket: string; kayitId: string;
  islem: string; islemEtiket: string; neden: string | null;
  /** okuma.kisi yoksa boş (kişisel alan farkları gizlenir). */
  degisiklikler: HareketDegisiklik[];
}
export interface KisiKarti {
  hesapTarihi: string;
  kisi: KisiKartiKisi;
  roller: KisiKartiRol[];
  /** Tahsilatın hangi daireye işleneceği seçimi için: kişinin aktif olduğu daireler (tekrarsız). */
  aktifDaireler: KisiKartiAktifDaire[];
  toplam: { vadesiGelmisKurus: number; yaklasanKurus: number; avansKurus: number };
  /** Kişinin aktif olduğu dairelerdeki carileri. */
  cariler: KisiKartiCari[];
  /** Kişinin artık aktif olmadığı dairelerdeki (ya da dairesiz) carileri; toplama katılmaz. */
  eskiCariler: KisiKartiCari[];
  /** Eski görev dönemleri (en yeni önce). Aktif rolle aynı kişide ayrı satır olarak durur. */
  eskiDonemler: KisiKartiEskiDonem[];
  /** Eski görevlerdeki cari kalanların özeti (aktif toplama katılmaz): borç = pozitif kalanlar, avans = negatif kalanların mutlağı. */
  eskiToplam: { borcKurus: number; avansKurus: number };
  sonIslemler: KisiKartiIslem[];
}

export const SON_ISLEM_ADET = 50;

export const telefonMaske = (t: string | null) => { const d = (t ?? "").replace(/\D/g, ""); return d.length >= 10 ? `${d.slice(0, 4)} *** ** ${d.slice(-2)}` : t ? "***" : null; };
const epostaMaske = (e: string | null) => (e ? e.replace(/^(.).*(@.*)$/, "$1***$2") : null);

export function adAyir(adSoyad: string): { ad: string; soyad: string } {
  const p = adSoyad.trim().split(/\s+/);
  if (p.length < 2) return { ad: p[0] ?? "", soyad: "" };
  return { ad: p.slice(0, -1).join(" "), soyad: p[p.length - 1]! };
}

export async function kisiSiteyeAitGetir(siteId: string, kisiId: unknown) {
  if (typeof kisiId !== "string" || !kisiId) throw new FinansHatasi("Kişi seçilmedi.");
  const k = await db.kisi.findFirst({ where: { id: kisiId, siteId } });
  if (!k) throw new FinansHatasi("Kişi bu sitede bulunamadı.");
  return k;
}

/** Kişiye ilişkin kayıtların (Kisi, DaireKisi, kişinin carileri ve tahsilatları) denetim izi; en yeni önce. */
async function sonIslemleriOku(siteId: string, kisiId: string, daireKisiIdler: string[], cariIdler: string[], kisiGorur: boolean, yalnizKullaniciId: string | null | undefined): Promise<KisiKartiIslem[]> {
  const odemeIdler = cariIdler.length ? (await db.odeme.findMany({ where: { siteId, cariId: { in: cariIdler }, kaynak: { not: "DEVIR" } }, select: { id: true }, orderBy: { tarih: "desc" }, take: 200 })).map((o) => o.id) : [];
  const or: { tablo: string; kayitId: string | { in: string[] } }[] = [{ tablo: "Kisi", kayitId: kisiId }];
  if (daireKisiIdler.length) or.push({ tablo: "DaireKisi", kayitId: { in: daireKisiIdler } });
  if (cariIdler.length) or.push({ tablo: "CariHesap", kayitId: { in: cariIdler } });
  if (odemeIdler.length) or.push({ tablo: "Odeme", kayitId: { in: odemeIdler } });
  // KK-1b: yalnizKullaniciId undefined = süzme yok (rapor.hareket var); null = kimlik yok -> hiçbir işlem; dolu = yalnız o kullanıcının işlemleri.
  if (yalnizKullaniciId === null) return [];
  const ham = await db.denetimIzi.findMany({ where: { siteId, OR: or, ...(yalnizKullaniciId ? { kullaniciId: yalnizKullaniciId } : {}) }, orderBy: [{ zaman: "desc" }, { id: "desc" }], take: SON_ISLEM_ADET });
  const kulIds = [...new Set(ham.map((h) => h.kullaniciId).filter((x): x is string => !!x))];
  const kulAd = new Map((kulIds.length ? await db.kullanici.findMany({ where: { id: { in: kulIds } }, select: { id: true, ad: true } }) : []).map((k) => [k.id, k.ad]));
  return ham.map((h): KisiKartiIslem => ({
    id: h.id, zaman: h.zaman.toISOString(), zamanMetni: istanbulZaman(h.zaman),
    kullaniciAd: (h.kullaniciId ? kulAd.get(h.kullaniciId) : null) ?? h.kullanici ?? "Sistem",
    tablo: h.tablo, tabloEtiket: TABLO_ETIKET[h.tablo] ?? h.tablo, kayitId: h.kayitId,
    islem: h.islem, islemEtiket: ISLEM_ETIKET[h.islem] ?? h.islem, neden: h.neden,
    degisiklikler: kisiGorur ? farkHesapla(h.onceki, h.sonraki) : [],
  }));
}

export interface KisiKartiSecenek extends VeriSecenek {
  /** KK-1b: undefined = tüm işlemler (rapor.hareket izni var); string = yalnız bu kullanıcının işlemleri; null = oturum kimliği yok -> işlem listesi boş. */
  sonIslemKullaniciId?: string | null;
}
export async function kisiKartiOku(kisiId: string, s: KisiKartiSecenek = {}): Promise<KisiKarti> {
  const gorur = s.kisiGorur ?? false;
  const site = await siteGetir();
  const siteId = site.id;
  const k = await kisiSiteyeAitGetir(siteId, kisiId);

  const [dk, daireler, cariHam, cariSatir] = await Promise.all([
    db.daireKisi.findMany({ where: { siteId, kisiId: k.id }, include: { daire: { include: { blok: true } } }, orderBy: [{ baslangic: "desc" }, { id: "asc" }] }),
    daireleriGetir(),
    db.cariHesap.findMany({ where: { siteId, kisiId: k.id }, orderBy: { id: "asc" } }),
    cariListesi(),
  ]);
  const motor = new Map(daireler.map((d) => [d.dbId, d]));
  const kodOf = (d: { no: string; blok: { ad: string } }) => daireKodu(d.blok.ad, d.no);

  const roller: KisiKartiRol[] = dk.map((x) => ({
    daireKodu: kodOf(x.daire), daireId: x.daireId, rol: x.rol as "MALIK" | "KIRACI",
    baslangic: istanbulTarihi(x.baslangic), bitis: x.bitis ? istanbulTarihi(x.bitis) : null,
  }));

  // Aktif daireler (tekrarsız; aynı kişi hem malik hem kiracıysa roller birleşir)
  const aktifHarita = new Map<string, KisiKartiAktifDaire>();
  for (const x of dk.filter((y) => y.bitis === null)) {
    const m = motor.get(x.daireId);
    if (!m) continue;
    const mevcut = aktifHarita.get(x.daireId);
    if (mevcut) { if (!mevcut.roller.includes(x.rol as "MALIK")) mevcut.roller.push(x.rol as "MALIK" | "KIRACI"); continue; }
    aktifHarita.set(x.daireId, {
      daireId: x.daireId, daireKodu: m.id, roller: [x.rol as "MALIK" | "KIRACI"],
      vadesiGelmisKurus: m.bakiye.vadesiGelmisKurus, yaklasanKurus: m.bakiye.yaklasanKurus, avansKurus: m.bakiye.alacakBakiyesiKurus,
    });
  }
  const aktifDaireler = [...aktifHarita.values()].sort((a, b) => a.daireKodu.localeCompare(b.daireKodu, "tr", { numeric: true }));
  const toplam = {
    vadesiGelmisKurus: kurusToplam(aktifDaireler.map((d) => d.vadesiGelmisKurus)),
    yaklasanKurus: kurusToplam(aktifDaireler.map((d) => d.yaklasanKurus)),
    avansKurus: kurusToplam(aktifDaireler.map((d) => d.avansKurus)),
  };

  // Cariler: kişinin aktif olduğu daireye bağlı olanlar / olmayanlar
  const satirOf = new Map(cariSatir.map((c) => [c.cariId, c]));
  const kodDairesi = new Map(dk.map((x) => [x.daireId, kodOf(x.daire)]));
  const cariler: KisiKartiCari[] = [], eskiCariler: KisiKartiCari[] = [];
  for (const c of cariHam) {
    const sat = satirOf.get(c.id);
    const kart: KisiKartiCari = {
      cariId: c.id, tur: c.tur, daireKodu: sat?.daireKod ?? (c.daireId ? kodDairesi.get(c.daireId) ?? null : null),
      aktif: c.aktif && !c.kapanis, bakiyeKurus: sat?.bakiyeKurus ?? 0, avansKurus: sat?.avansKurus ?? 0, netKurus: sat?.netKurus ?? 0,
    };
    (c.daireId && aktifHarita.has(c.daireId) ? cariler : eskiCariler).push(kart);
  }

  // Eski görev dönemleri: bitmiş DaireKisi kayıtları; kalan = cari net (cariListesi), toplamlar/satırlar cari ekstresinden.
  const turOf = (r: string) => (r === "MALIK" ? "UYE_MALIK" : "UYE_KIRACI");
  const kullanilanCari = new Set<string>();
  const eskiDonemler: KisiKartiEskiDonem[] = [];
  for (const x of dk.filter((y) => y.bitis !== null)) {
    const cari = cariHam.find((c) => c.daireId === x.daireId && c.tur === turOf(x.rol));
    const ayni = !!cari && kullanilanCari.has(cari.id);
    if (cari) kullanilanCari.add(cari.id);
    let borc = 0, odenen = 0, kalan = 0, satirlar: KisiKartiEskiDonem["satirlar"] = [];
    if (cari && !ayni) {
      const e = await cariEkstre(cari.id);
      borc = e.toplamBorcKurus; odenen = e.toplamAlacakKurus; kalan = satirOf.get(cari.id)?.netKurus ?? e.kapanisBakiyeKurus;
      satirlar = e.satirlar.slice(-100).reverse().map((l) => ({ tarih: l.tarih, fisTuru: l.fisTuru, aciklama: l.aciklama, borcKurus: l.borcKurus, alacakKurus: l.alacakKurus }));
    }
    eskiDonemler.push({
      daireId: x.daireId, daireKodu: kodOf(x.daire), rol: x.rol as "MALIK" | "KIRACI", baslangic: istanbulTarihi(x.baslangic), bitis: istanbulTarihi(x.bitis!),
      cariId: cari?.id ?? null, ayniHesap: ayni, borclandirilanKurus: borc, odenenKurus: odenen, kalanKurus: kalan, satirlar,
    });
  }
  const eskiToplam = {
    borcKurus: kurusToplam(eskiDonemler.filter((d) => d.kalanKurus > 0).map((d) => d.kalanKurus)),
    avansKurus: kurusToplam(eskiDonemler.filter((d) => d.kalanKurus < 0).map((d) => -d.kalanKurus)),
  };

  const { ad, soyad } = adAyir(k.ad);
  const kisi: KisiKartiKisi = gorur
    ? { id: k.id, ad, soyad, adSoyad: k.ad, telefon: k.telefon, eposta: k.eposta, adres: k.adres, maskeli: false }
    : { id: k.id, ad: kisiMaskele(ad), soyad: kisiMaskele(soyad), adSoyad: kisiMaskele(k.ad), telefon: telefonMaske(k.telefon), eposta: epostaMaske(k.eposta), adres: k.adres ? "***" : null, maskeli: true };

  const sonIslemler = await sonIslemleriOku(siteId, k.id, dk.map((x) => x.id), cariHam.map((c) => c.id), gorur, s.sonIslemKullaniciId);
  return { hesapTarihi: BUGUN, kisi, roller, aktifDaireler, toplam, cariler, eskiCariler, eskiDonemler, eskiToplam, sonIslemler };
}

// ---------------------------------------------------------------- daire kişi geçmişi
export interface DaireKisiGecmisiOlay { id: string; zaman: string; zamanMetni: string; kullaniciAd: string; islem: string; islemEtiket: string; neden: string | null }
export interface DaireKisiGecmisiSatir {
  daireKisiId: string; kisiId: string; ad: string; rol: "MALIK" | "KIRACI"; baslangic: string; bitis: string | null; aktif: boolean;
  /** Bu kaydı açan/değiştiren/kapatan işlemler (kim, ne zaman). En yeni önce. */
  degisiklikler: DaireKisiGecmisiOlay[];
}
export interface DaireKisiGecmisi { daireId: string; daireKodu: string; kayitlar: DaireKisiGecmisiSatir[] }

async function daireBulSite(siteId: string, daireId: unknown) {
  if (typeof daireId !== "string" || !daireId.trim()) throw new FinansHatasi("Bağımsız bölüm seçilmedi.");
  let d = await db.daire.findFirst({ where: { id: daireId, siteId }, include: { blok: true } });
  if (!d) {
    const kod = kodNorm(daireId);
    d = (await db.daire.findMany({ where: { siteId }, include: { blok: true } })).find((x) => daireKodu(x.blok.ad, x.no) === kod) ?? null;
  }
  if (!d) throw new FinansHatasi("Bağımsız bölüm bu sitede bulunamadı.");
  return d;
}
export { daireBulSite };

export async function daireKisiGecmisiOku(daireId: string, s: VeriSecenek = {}): Promise<DaireKisiGecmisi> {
  const gorur = s.kisiGorur ?? false;
  const site = await siteGetir();
  const d = await daireBulSite(site.id, daireId);
  const dk = await db.daireKisi.findMany({ where: { siteId: site.id, daireId: d.id }, include: { kisi: true }, orderBy: [{ baslangic: "desc" }, { id: "asc" }] });
  const ids = dk.map((x) => x.id);
  // İz: kayıt kendi kimliğiyle (açma/çıkarma) ya da "kapatilan" listesinde önceki olarak (değişim işlemi yeni kaydın kimliğiyle yazılır).
  const izler = ids.length
    ? await db.denetimIzi.findMany({
        where: { siteId: site.id, tablo: "DaireKisi", OR: [{ kayitId: { in: ids } }, ...ids.map((i) => ({ onceki: { contains: `"id":"${i}"` } }))] },
        orderBy: [{ zaman: "desc" }, { id: "desc" }],
      })
    : [];
  const kulIds = [...new Set(izler.map((h) => h.kullaniciId).filter((x): x is string => !!x))];
  const kulAd = new Map((kulIds.length ? await db.kullanici.findMany({ where: { id: { in: kulIds } }, select: { id: true, ad: true } }) : []).map((k) => [k.id, k.ad]));
  const kayitlar = dk.map((x): DaireKisiGecmisiSatir => ({
    daireKisiId: x.id, kisiId: x.kisiId, ad: gorur ? x.kisi.ad : kisiMaskele(x.kisi.ad), rol: x.rol as "MALIK" | "KIRACI",
    baslangic: istanbulTarihi(x.baslangic), bitis: x.bitis ? istanbulTarihi(x.bitis) : null, aktif: x.bitis === null,
    degisiklikler: izler.filter((h) => h.kayitId === x.id || (h.onceki ?? "").includes(`"id":"${x.id}"`)).map((h) => ({
      id: h.id, zaman: h.zaman.toISOString(), zamanMetni: istanbulZaman(h.zaman), kullaniciAd: (h.kullaniciId ? kulAd.get(h.kullaniciId) : null) ?? h.kullanici ?? "Sistem",
      islem: h.islem, islemEtiket: ISLEM_ETIKET[h.islem] ?? h.islem, neden: h.neden,
    })),
  }));
  return { daireId: d.id, daireKodu: daireKodu(d.blok.ad, d.no), kayitlar };
}
