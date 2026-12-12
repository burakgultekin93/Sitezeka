// GK-5 okuma katmanı: tebliğ kanıtı durumu, dilek-temenni, iptal süresi hatırlatmaları, bilgi amaçlı şerit. Her sorgu siteId ile.
// TASLAK — AVUKAT ONAYI BEKLİYOR. Süreler yalnız bilgidir (hukuki süre hesabı değildir).
import { bilgiAmacliSerit, iptalHatirlatma, iptalYukumlulukAdi, katMulkiyetiDurumuCoz, tebligEksikleri, type KatMulkiyetiDurumu, type TebligKaydi, type CagriYontemi } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { istanbulTarihi } from "@/lib/bugun";
import { siteGetir } from "./daireler";

export interface Gk5Durum {
  katMulkiyetiDurumu: KatMulkiyetiDurumu;
  /** KAT_MULKIYETI ise null. */
  bilgiAmacliSerit: string | null;
  planElektronikCagri: boolean;
  teblig: { toplam: number; tamam: number; eksik: { kisiId: string; kod: string; ad: string }[]; uyarilar: string[]; kayitlar: { kisiId: string; yontem: CagriYontemi; tarih: string; ekler: string[] }[] };
  dilekler: { id: string; metin: string }[];
  iptalHatirlatmalari: { sira: number; tarih: string; bilgiSatiri: string }[];
}

const ekDizisi = (j: string): string[] => { try { const a = JSON.parse(j) as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };

export async function gk5Durumu(toplantiId: string, kararlar: { sira: number }[], birinciTarih: string): Promise<Gk5Durum> {
  const site = await siteGetir();
  const [ayar, malikler, kayitlar, dilekler] = await Promise.all([
    db.siteAyar.findUnique({ where: { siteId: site.id }, select: { planElektronikCagri: true, katMulkiyetiDurumu: true } }),
    db.daireKisi.findMany({ where: { siteId: site.id, rol: "MALIK", bitis: null }, include: { kisi: true, daire: { include: { blok: true } } } }),
    db.cagriTebligi.findMany({ where: { siteId: site.id, toplantiId } }),
    db.dilekTemenni.findMany({ where: { siteId: site.id, toplantiId }, orderBy: { olusturma: "asc" } }),
  ]);
  const kmd = katMulkiyetiDurumuCoz(ayar?.katMulkiyetiDurumu);
  const kayit: TebligKaydi[] = kayitlar.map((k) => ({ malikId: k.kisiId, yontem: k.yontem as CagriYontemi, tarih: istanbulTarihi(k.tarih), ekler: ekDizisi(k.ekler) }));
  const eslesme = new Map(malikler.map((m) => [m.kisiId, { kod: `${m.daire.blok.ad.replace(" Blok", "")}-${m.daire.no}`, ad: m.kisi.ad }]));
  const r = tebligEksikleri([...eslesme.keys()], kayit);
  return {
    katMulkiyetiDurumu: kmd, bilgiAmacliSerit: bilgiAmacliSerit(kmd), planElektronikCagri: ayar?.planElektronikCagri === true,
    teblig: {
      toplam: r.toplam, tamam: r.tamam, uyarilar: r.uyarilar,
      eksik: r.eksik.map((id) => ({ kisiId: id, ...eslesme.get(id)! })).sort((a, b) => a.kod.localeCompare(b.kod, "tr", { numeric: true })),
      kayitlar: kayit.map((k) => ({ kisiId: k.malikId, yontem: k.yontem, tarih: k.tarih, ekler: k.ekler ?? [] })),
    },
    dilekler: dilekler.map((d) => ({ id: d.id, metin: d.metin })),
    iptalHatirlatmalari: kararlar.map((k) => { const h = iptalHatirlatma(birinciTarih); return { sira: k.sira, tarih: h.tarih, bilgiSatiri: h.bilgiSatiri }; }),
  };
}

/**
 * Karar için iptal süresi hatırlatmasını takvime tek seferlik yükümlülük olarak ekler (idempotent: aynı ad varsa dokunmaz).
 * Yükümlülük YASAL türdedir; tarih = min(karar+1 ay, karar+6 ay). Bilgi amaçlı.
 */
export async function iptalYukumluluguEkle(siteId: string, kararNo: string, kararTarihi: string, aktor: string): Promise<boolean> {
  const ad = iptalYukumlulukAdi(kararNo);
  if (await db.yukumluluk.findFirst({ where: { siteId, ad } })) return false;
  const h = iptalHatirlatma(kararTarihi);
  const gun = new Date(`${h.tarih}T00:00:00.000Z`);
  const y = await db.yukumluluk.create({
    data: { siteId, ad, tur: "YASAL", periyot: "YILLIK", baslangic: gun, bitis: gun, vadeGunu: Number(h.tarih.slice(8, 10)), sorumlu: "Yönetici" },
  });
  await db.denetimIzi.create({ data: { siteId, tablo: "Yukumluluk", kayitId: y.id, islem: "OLUSTUR", kullanici: aktor, sonraki: JSON.stringify({ ad, tarih: h.tarih }), neden: "Karar iptal süresi hatırlatması (yalnız bilgi)" } });
  return true;
}
