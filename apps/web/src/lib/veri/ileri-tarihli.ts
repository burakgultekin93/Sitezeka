/**
 * F-1 İleri tarihli borç veri katmanı (docs/spec/ileri-tarihli-borc.md; ONAY-20).
 * Hesap saf fonksiyonda (packages/hesap ileriTarihliBorc); burada yalnız okuma + birleştirme. DB'ye YAZMAZ.
 * Kaynak 1 (kesin): vadesi bugünden sonra olan AKTİF tahakkuklar (kalan anapara bakiyeHesapla'dan; erken ödeme mahsubu yansır).
 * Kaynak 2 ("Tahmin" etiketli): uygulanmamış TASLAK/ZAMANLANDI borçlandırmalar + henüz taslağı üretilmemiş aktif plan dönemleri.
 * Yaklaşan toplam, sakinOzeti().borcKurus / daire borç kartına DAHİL EDİLMEZ (ayrı alan).
 * Yetki: yönetici ekranı çağıranı okumaYetkisi() ile korumalıdır (ileri-tarihli-actions.ts); yaklasanOdemeler yalnız verilen daireyi döndürür (sakinOzeti ile aynı model).
 */
import { ileriTarihliBorc, odemePlani as planUret, ayEkle, kurusToplam, type IleriFiltre as HesapFiltre, type IleriKalem, type IleriTarihliSonuc, type OdemePlani } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { borclandirmaOnizle, islemOnizle, planlariListele, varsayilanAciklama, type BorclandirmaGirdi } from "./borclandirma";
import { donemAdi, kalemAdi, kodGecerliMi } from "./sakin";

/** Hesap motorunun süzgeçlerine ek olarak tek daire ("B-7") süzgeci; yalnız satır seçer, tutar hesaplamaz. */
export type IleriFiltre = HesapFiltre & { daire?: string };
export type { IleriKalem, IleriTarihliSonuc, OdemePlani };

const iso = (d: Date) => istanbulTarihi(d);

/** "Asansör yenileme 3/6" -> { ad: "Asansör yenileme", no: 3, adet: 6 }. */
export function taksitAyir(aciklama: string | null | undefined): { ad?: string; no?: number; adet?: number } {
  const a = (aciklama ?? "").trim();
  const m = /^(.*?)[\s,(-]*(\d{1,3})\/(\d{1,3})\)?$/.exec(a);
  if (!m || Number(m[2]) < 1 || Number(m[3]) < Number(m[2])) return { ad: a || undefined };
  return { ad: m[1]!.trim() || undefined, no: Number(m[2]), adet: Number(m[3]) };
}

async function kesinKalemler(): Promise<IleriKalem[]> {
  const site = await siteGetir();
  const [daireler, daireSatirlari, tahakkuklar] = await Promise.all([
    daireleriGetir(),
    db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } }),
    db.tahakkuk.findMany({ where: { siteId: site.id, durum: "AKTIF", vade: { gt: new Date(`${BUGUN}T23:59:59.999Z`) } }, include: { kalem: true }, orderBy: [{ vade: "asc" }, { id: "asc" }] }),
  ]);
  if (tahakkuklar.length === 0) return [];
  const kod = new Map(daireSatirlari.map((d) => [d.id, `${daireKodu(d.blok.ad, d.no)}`]));
  const kalan = new Map<string, number>();
  for (const d of daireler) for (const b of d.bakiye.borclar) kalan.set(b.id, b.anaparaKurus);
  const islemIds = [...new Set(tahakkuklar.map((t) => t.islemId).filter((x): x is string => !!x))];
  const cariIds = [...new Set(tahakkuklar.map((t) => t.cariId).filter((x): x is string => !!x))];
  const [islemler, cariler] = await Promise.all([
    db.borclandirmaIslem.findMany({ where: { siteId: site.id, id: { in: islemIds } } }),
    db.cariHesap.findMany({ where: { siteId: site.id, id: { in: cariIds } } }),
  ]);
  const islemMap = new Map(islemler.map((i) => [i.id, i]));
  const cariMap = new Map(cariler.map((c) => [c.id, c]));
  return tahakkuklar.map((t): IleriKalem => {
    const i = t.islemId ? islemMap.get(t.islemId) : undefined;
    const c = t.cariId ? cariMap.get(t.cariId) : undefined;
    const tk = taksitAyir(t.aciklama);
    return {
      id: t.id, daireId: kod.get(t.daireId) ?? t.daireId, sorumlu: c?.tur === "UYE_KIRACI" ? "KIRACI" : c ? "MALIK" : undefined, cariAd: c?.ad,
      kalem: t.kalem.kod, donem: t.donem, vade: iso(t.vade), tutarKurus: t.tutarKurus, kalanKurus: kalan.get(t.id) ?? t.tutarKurus,
      kaynak: "TAHAKKUK", ad: tk.ad ?? i?.ad ?? `${kalemAdi(t.kalem.kod)} ${donemAdi(t.donem)}`, taksitNo: tk.no, taksitSayisi: tk.adet, kararNo: i?.kararNo ?? undefined,
    };
  });
}

/** Tahmin: planlı (henüz tahakkuk etmemiş) aidat/borçlandırmalar; her biri vade tarihinde "Tahmin" etiketiyle. */
async function tahminKalemleri(bitis: string): Promise<IleriKalem[]> {
  const site = await siteGetir();
  const out: IleriKalem[] = [];
  const ekle = (kaynakId: string, ad: string, tur: string, donem: string, vade: string, kararNo: string | undefined, satirlar: { daireKod: string; sorumlu: "MALIK" | "KIRACI"; cariAd: string; tutarKurus: number }[]) => {
    if (vade <= BUGUN || vade > bitis) return;
    for (const s of satirlar) {
      if (s.tutarKurus <= 0) continue;
      out.push({ id: `tahmin:${kaynakId}:${donem}:${s.daireKod}`, daireId: s.daireKod, sorumlu: s.sorumlu, cariAd: s.cariAd, kalem: tur, donem, vade, tutarKurus: s.tutarKurus, kalanKurus: s.tutarKurus, kaynak: "TAHMIN", ad, kararNo });
    }
  };
  const islemler = await db.borclandirmaIslem.findMany({ where: { siteId: site.id }, orderBy: { id: "asc" } });
  const var_ = new Set(islemler.filter((i) => i.durum !== "GERI_ALINDI").map((i) => `${i.kalem}:${i.donem}`));
  for (const i of islemler.filter((x) => x.durum === "TASLAK" || x.durum === "ZAMANLANDI")) {
    try {
      const o = await islemOnizle(i.id, BUGUN);
      ekle(i.id, i.ad, o.girdi.tur, i.donem, iso(i.vade), i.kararNo ?? undefined, o.satirlar);
    } catch { /* önizleme üretilemeyen taslak tahminden çıkar */ }
  }
  const sonAy = bitis.slice(0, 7);
  for (const p of (await planlariListele()).filter((x) => x.aktif)) {
    for (let t = `${BUGUN.slice(0, 7)}-01`; t.slice(0, 7) <= sonAy; t = ayEkle(t, 1)) {
      const donem = t.slice(0, 7);
      if (p.sonCalisanDonem === donem || var_.has(`${p.tur}:${donem}`)) continue;
      const vadeAy = p.vadeGunu < p.gun ? ayEkle(t, 1).slice(0, 7) : donem;
      const vade = `${vadeAy}-${String(p.vadeGunu).padStart(2, "0")}`;
      if (vade <= BUGUN || vade > bitis) continue;
      const girdi: BorclandirmaGirdi = {
        tur: p.tur, donem, vade, yontem: p.yontem, tutarKurus: p.tutarKurus, hedef: p.hedef, blokIds: p.blokIds, dairelerIds: p.dairelerIds,
        aciklama: p.aciklama?.trim() || varsayilanAciklama(p.tur, donem), sorumlu: p.sorumlu, kararNo: p.kararNo,
      };
      try { ekle(p.id, p.ad, p.tur, donem, vade, p.kararNo, (await borclandirmaOnizle(girdi, BUGUN)).satirlar); } catch { /* plan önizlenemezse tahmin yok */ }
    }
  }
  return out;
}

/** Yönetici matrisi: daire x ay, toplamlar, kartlar (saf fonksiyon çıktısı). Filtre: bitiş (varsayılan +6 ay), blok, kalem, sorumlu, tahminDahil. */
export async function ileriTarihliMatris(filtre: IleriFiltre = {}): Promise<IleriTarihliSonuc> {
  const bitis = filtre.bitis ?? ayEkle(BUGUN, 6);
  const kesin = await kesinKalemler();
  const tahmin = filtre.tahminDahil === false ? [] : await tahminKalemleri(bitis);
  const { daire, ...motorFiltre } = filtre;
  const kod = daire?.trim() ? kodNorm(daire) : undefined;
  const kalemler = [...kesin, ...tahmin].filter((k) => !kod || kodNorm(k.daireId) === kod);
  return ileriTarihliBorc(kalemler, BUGUN, { ...motorFiltre, bitis });
}

/** Daire bazlı ödeme planı (yazdırma + ekran). daireKod "B-7". Geçersiz kod: boş plan. */
export async function odemePlaniDaire(daireKod: string, filtre: IleriFiltre = {}): Promise<OdemePlani & { siteAdi: string; uretimTarihi: string }> {
  const site = await siteGetir();
  const { daire: _yok, ...digerleri } = filtre; // plan zaten tek daire içindir
  const sonuc = await ileriTarihliMatris(digerleri);
  return { ...planUret(sonuc, daireKod.toUpperCase()), siteAdi: site.ad, uretimTarihi: BUGUN };
}

const NOT_SATIRLARI = ["Bilgi amaçlıdır.", "Vadesi gelince gecikme, vade ertesi günden başlar; vadeden önce gecikme tazminatı işlemez."];

/** /api/liste/excel isteği (POST gövdesi): tüm satırlar, vadeye göre. Tutarlar kuruş; toplam satırı Excel rotasında decimal ile alınır. */
export async function ileriTarihliExcelVerisi(filtre: IleriFiltre = {}): Promise<ListeExcelIstegi> {
  const s = await ileriTarihliMatris(filtre);
  return {
    baslik: "İleri tarihli borç (bilgi amaçlı)", dosya: `ileri-tarihli-borc-${BUGUN}`, notlar: NOT_SATIRLARI,
    sutunlar: [{ ad: "Daire", tur: "METIN" }, { ad: "Sorumlu", tur: "METIN" }, { ad: "Vade", tur: "TARIH" }, { ad: "Kalem", tur: "METIN" }, { ad: "Kaynak", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }, { ad: "Durum", tur: "METIN" }],
    satirlar: s.satirlar.map((x) => [x.daireId, x.cariAd ?? "", x.vade, kalemAdi(x.kalem), x.kaynakMetni, x.kalanKurus, x.etiket]),
  };
}

export async function odemePlaniExcelVerisi(daireKod: string, filtre: IleriFiltre = {}): Promise<ListeExcelIstegi> {
  const p = await odemePlaniDaire(daireKod, filtre);
  return {
    baslik: `Ödeme planı ${p.daireId} (bilgi amaçlı)`, dosya: `odeme-plani-${p.daireId}-${BUGUN}`, notlar: NOT_SATIRLARI,
    sutunlar: [{ ad: "Sıra", tur: "SAYI" }, { ad: "Vade", tur: "TARIH" }, { ad: "Kalem", tur: "METIN" }, { ad: "Kaynak", tur: "METIN" }, { ad: "Taksit", tur: "METIN" }, { ad: "Karar no", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }],
    satirlar: p.satirlar.map((x) => [x.sira, x.vade, kalemAdi(x.kalem), x.kaynakMetni, x.taksitNo ? `${x.taksitNo}/${x.taksitSayisi}` : "", x.kararNo ?? "", x.tutarKurus]),
  };
}

export interface YaklasanOdeme { vade: string; kalem: string; kalemAd: string; ad: string; taksit: string | null; tutarKurus: number; kalanGun: number; etiket: "Vadesi gelmedi" }
export interface YaklasanOdemeler {
  daire: string;
  /** En çok 5 satır (vadeye göre). */
  satirlar: YaklasanOdeme[];
  toplamSatir: number;
  /** "Yaklaşan toplam"; borç kartına DAHİL DEĞİL. */
  yaklasanToplamKurus: number;
  bos: boolean;
  bosMesaj: string | null;
  not: string;
}

/**
 * Sakin portalı: yalnız verilen dairenin KESİN (tahakkuk etmiş) vadesi gelmemiş kalemleri; tahmin satırları sakine gösterilmez.
 * Yetki sayfada sakinErisimi(daireKod) ile sağlanır (sakinOzeti ile aynı). Bilinmeyen/biçimsiz kod: boş sonuç.
 */
export async function yaklasanOdemeler(daireKod: string, azami = 5): Promise<YaklasanOdemeler> {
  const kod = kodNorm(daireKod);
  const bos: YaklasanOdemeler = { daire: kod, satirlar: [], toplamSatir: 0, yaklasanToplamKurus: 0, bos: true, bosMesaj: "Önümüzdeki dönemde vadesi gelmemiş borç yok", not: "Vadesi gelince gecikme, vade ertesi günden başlar. Bu liste bilgi amaçlıdır." };
  if (!kodGecerliMi(daireKod)) return bos;
  const s = ileriTarihliBorc((await kesinKalemler()).filter((k) => k.daireId === kod), BUGUN, { bitis: "2999-12-31" });
  if (s.bos) return bos;
  return {
    ...bos, bos: false, bosMesaj: null, toplamSatir: s.satirlar.length, yaklasanToplamKurus: kurusToplam(s.satirlar.map((x) => x.kalanKurus)),
    satirlar: s.satirlar.slice(0, azami).map((x) => ({ vade: x.vade, kalem: x.kalem, kalemAd: kalemAdi(x.kalem), ad: x.ad ?? kalemAdi(x.kalem), taksit: x.taksitNo ? `${x.taksitNo}/${x.taksitSayisi}` : null, tutarKurus: x.kalanKurus, kalanGun: x.kalanGun, etiket: "Vadesi gelmedi" as const })),
  };
}
