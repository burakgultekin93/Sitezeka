/**
 * Sakin portalı veri katmanı (G-33). DEMO: gerçek kimlik doğrulama YOK; daire kodu URL'den gelir.
 * PİLOT NOTU: giriş (SMS OTP / e-posta bağlantısı), oturum ve "kullanıcı yalnız kendi dairesi" yetkisi zorunludur.
 * KVKK: siteSeffafligi() başka dairenin kodu/adı/borcu döndürmez; sakinOzeti() yalnız verilen dairenin verisini döndürür.
 */
import { bakiyeHesapla } from "@sitezeka/hesap";
import { eksikListesi } from "@sitezeka/takvim";
import { db } from "@/lib/db";
import { ayarDonustur, BUGUN, daireBul, siteGetir } from "./daireler";
import { TAKIP_BASI, yukumlulukleriYukle } from "./takvim";

const KALEM_AD: Record<string, string> = {
  AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer",
};
const AY_AD = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** Demo sabiti; gerçek IBAN yok. */
export const ODEME_YOLU_METNI =
  "Ödemenizi site yönetiminin banka hesabına havale/EFT ile yapabilirsiniz. Açıklama alanına daire kodunuzu yazın. (Demo: IBAN bu ekranda gösterilmez.) Ödeme yaptıktan sonra \"Ödedim\" bildirimi gönderebilirsiniz; bakiyeniz yönetici onayından sonra güncellenir.";

export const kalemAdi = (k: string) => KALEM_AD[k] ?? k;
export const donemAdi = (d: string) => `${AY_AD[Number(d.slice(5, 7)) - 1] ?? d.slice(5, 7)} ${d.slice(0, 4)}`;

export const kodGecerliMi = (k: string) => /^[A-Za-z]-\d{1,3}$/.test(k);

export interface SakinOdeme { tarih: string; tutarKurus: number; mahsup: { kalem: string; donem: string; tur: "ANAPARA" | "TAZMINAT"; tutarKurus: number }[]; avansKurus: number }
export interface SakinGiderPayi { gider: string; donem: string; tutarKurus: number; anahtar: string; metin: string }
export interface SakinOzeti {
  daire: string;
  sakin: string;
  borcKurus: number;
  alacakKurus: number;
  kalemBorclari: { kalem: string; ad: string; anaparaKurus: number; tazminatKurus: number; toplamKurus: number }[];
  enEskiVade: string | null;
  sonOdemeler: SakinOdeme[];
  buAyTahakkuklari: { kalem: string; ad: string; donem: string; tutarKurus: number; vade: string }[];
  giderPaylari: SakinGiderPayi[];
  odemeYolu: string;
  bekleyenBildirimler: { tarih: string; tutarKurus: number; not: string | null }[];
}

/** Sakinin kendi dairesi. Bilinmeyen/biçimsiz kod: null. */
export async function sakinOzeti(daireKod: string): Promise<SakinOzeti | null> {
  if (!kodGecerliMi(daireKod)) return null;
  const kod = daireKod.toUpperCase();
  const d = await daireBul(kod);
  if (!d) return null;
  const site = await siteGetir();
  const ayar = ayarDonustur(site.ayar!);

  const kalemBorclari = Object.entries(d.bakiye.kalemBakiyeleri)
    .map(([kalem, v]) => ({ kalem, ad: kalemAdi(kalem), anaparaKurus: v!.anaparaKurus, tazminatKurus: v!.tazminatKurus, toplamKurus: v!.toplamKurus }))
    .filter((k) => k.toplamKurus > 0);
  const acik = d.bakiye.borclar.filter((b) => b.toplamKurus > 0).map((b) => b.vade).sort();
  const borcBilgi = new Map(d.borclar.map((b) => [String(b.id), b]));

  // Son 6 ödeme ve her birinin mahsubu: artımlı hesap (her ödeme kendi mahsup dilimini ekler).
  const sirali = [...d.odemeler].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  const sonOdemeler: SakinOdeme[] = [];
  let oncekiMahsup = 0;
  let oncekiAlacak = 0;
  for (let k = 0; k < sirali.length; k++) {
    const r = bakiyeHesapla(d.borclar, sirali.slice(0, k + 1), BUGUN, ayar);
    const dilim = r.mahsuplar.slice(oncekiMahsup);
    oncekiMahsup = r.mahsuplar.length;
    const avans = r.alacakBakiyesiKurus - oncekiAlacak;
    oncekiAlacak = r.alacakBakiyesiKurus;
    sonOdemeler.push({
      tarih: sirali[k]!.tarih, tutarKurus: sirali[k]!.tutarKurus, avansKurus: avans,
      mahsup: dilim.map((m) => ({ kalem: kalemAdi(borcBilgi.get(m.borcId)?.kalem ?? "DIGER"), donem: borcBilgi.get(m.borcId)?.donem ?? "", tur: m.tur, tutarKurus: m.tutarKurus })),
    });
  }

  const buDonem = BUGUN.slice(0, 7);
  const buAyTahakkuklari = d.borclar.filter((b) => b.donem === buDonem)
    .map((b) => ({ kalem: b.kalem, ad: kalemAdi(b.kalem), donem: b.donem, tutarKurus: b.tutarKurus, vade: b.vade }));

  const dagitimlar = await db.giderDagitim.findMany({
    where: { siteId: site.id, daire: { id: (await db.daire.findFirst({ where: { siteId: site.id, no: d.no, blok: { ad: `${d.blok} Blok` } } }))!.id }, gider: { durum: "ONAYLI" } },
    include: { gider: { include: { kalem: true } }, daire: true },
    orderBy: { gider: { donem: "desc" } },
    take: 6,
  });
  const giderPaylari: SakinGiderPayi[] = dagitimlar.map((g) => {
    const arsa = g.gider.dagitimAnahtari === "ARSA_PAYI";
    const anahtar = arsa ? `arsa payı ${g.daire.arsaPayi}/${g.daire.arsaPayiPayda}` : "eşit pay";
    const ad = `${donemAdi(g.gider.donem).split(" ")[0]} ${kalemAdi(g.gider.kalem.kod).toLocaleLowerCase("tr-TR")}`;
    return { gider: ad, donem: g.gider.donem, tutarKurus: g.tutarKurus, anahtar, metin: `${ad}: ${tl(g.tutarKurus)}, ${anahtar}` };
  });

  const bildirimler = await db.denetimIzi.findMany({ where: { siteId: site.id, tablo: "OdemeBildirimi", kayitId: dairedenId(d.id, site.id) ? undefined : undefined }, orderBy: { zaman: "desc" } });
  const bekleyenBildirimler = bildirimler
    .map((b) => JSON.parse(b.sonraki ?? "{}") as { tur?: string; durum?: string; daire?: string; tarih?: string; tutarKurus?: number; not?: string | null })
    .filter((b) => b.tur === "ODEME_BILDIRIMI" && b.durum === "BEKLIYOR" && b.daire === kod)
    .map((b) => ({ tarih: b.tarih ?? "", tutarKurus: b.tutarKurus ?? 0, not: b.not ?? null }));

  return {
    daire: kod, sakin: d.sakin, borcKurus: d.borcKurus, alacakKurus: d.bakiye.alacakBakiyesiKurus,
    kalemBorclari, enEskiVade: acik[0] ?? null,
    sonOdemeler: sonOdemeler.slice(-6).reverse(),
    buAyTahakkuklari, giderPaylari, odemeYolu: ODEME_YOLU_METNI, bekleyenBildirimler,
  };
}

function dairedenId(_a: string, _b: string): boolean { return false; }

function tl(kurus: number): string {
  const s = Math.abs(kurus);
  const tam = String(Math.floor(s / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${kurus < 0 ? "-" : ""}${tam},${String(s % 100).padStart(2, "0")} ₺`;
}

export interface SiteSeffafligi {
  donem: string;
  giderToplamKurus: number;
  giderKategorileri: { kategori: string; tutarKurus: number }[];
  /** Vadesi gelmiş tahakkukun tahsil edilen yüzdesi (0-100, 1 ondalık). */
  tahsilatOrani: number;
  yapilanlar: string[];
  eksikler: string[];
}

/** Anonim site özeti. Dönen nesnede daire kodu, isim, daire bazlı borç YOKTUR (KVKK). */
export async function siteSeffafligi(): Promise<SiteSeffafligi> {
  const site = await siteGetir();
  const { daireleriGetir } = await import("./daireler");
  const daireler = await daireleriGetir();

  const buDonem = BUGUN.slice(0, 7);
  let giderler = await db.gider.findMany({ where: { siteId: site.id, durum: "ONAYLI", donem: buDonem }, include: { kalem: true } });
  let donem = buDonem;
  if (giderler.length === 0) {
    const son = await db.gider.findFirst({ where: { siteId: site.id, durum: "ONAYLI" }, orderBy: { donem: "desc" } });
    if (son) { donem = son.donem; giderler = await db.gider.findMany({ where: { siteId: site.id, durum: "ONAYLI", donem }, include: { kalem: true } }); }
  }
  const kat = new Map<string, number>();
  for (const g of giderler) kat.set(kalemAdi(g.kalem.kod), (kat.get(kalemAdi(g.kalem.kod)) ?? 0) + g.tutarKurus);
  const giderKategorileri = [...kat].map(([kategori, tutarKurus]) => ({ kategori, tutarKurus })).sort((a, b) => b.tutarKurus - a.tutarKurus);

  let vadesiGelen = 0;
  let acik = 0;
  for (const d of daireler) {
    for (const b of d.borclar) if (b.vade <= BUGUN) vadesiGelen += b.tutarKurus;
    for (const b of d.bakiye.borclar) if (b.vade <= BUGUN) acik += b.anaparaKurus;
  }
  const tahsilatOrani = vadesiGelen === 0 ? 100 : Math.round(((vadesiGelen - acik) / vadesiGelen) * 1000) / 10;

  const { yuk, kayit } = await yukumlulukleriYukle();
  const liste = eksikListesi(yuk, kayit, BUGUN, { baslangic: TAKIP_BASI });
  const yapilanlar = liste.olaylar.filter((o) => o.donem === buDonem && o.durum === "YAPILDI").map((o) => `${o.ad} yapıldı ✓`);
  const eksikler = liste.eksikler.filter((o) => o.donem === buDonem).map((o) => `${o.ad} henüz yapılmadı`);

  return { donem, giderToplamKurus: giderler.reduce((s, g) => s + g.tutarKurus, 0), giderKategorileri, tahsilatOrani, yapilanlar, eksikler };
}
