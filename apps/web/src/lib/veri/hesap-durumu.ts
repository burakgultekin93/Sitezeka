// PDF-1: toplu hesap durumu PDF'leri için VERİ katmanı. YENİ HESAP YOK:
//  - kutular ve toplamlar doğrudan packages/hesap bakiyeHesapla çıktısından (daireleriGetir → DaireOzet.bakiye),
//  - hareket satırları sakin-ekstre.ts (ekstreOlustur; aynı bakiye çıktısından) satırlarıdır.
// Kiracı belgesi: yalnız anapara (gecikme tazminatı satırı/kutusu/kolonu YOK; kiracı yalnız anaparadan sorumlu varsayımı). TCKN, telefon, başka kişi verisi yok.
import { BUGUN, daireleriGetir, siteGetir, type DaireOzet } from "./daireler";
import { kodNorm } from "@/lib/daire-kod";
import { FinansHatasi, gecerliTarih } from "./finans-ortak";
import { kisiMaskele } from "./liste-filtre";
import { ekstreOlustur } from "./sakin-ekstre";
import { donemAdi, kalemAdi } from "./sakin";
import { ibanMaske, tonSec, yontemNotu, type Rol, type Ton } from "@/lib/hesap-durumu";


export interface HesapDurumuSatiri {
  daireKodu: string; blok: string; rol: Rol; kisiAd: string;
  /** Vadesi gelmiş borç (malik: anapara + gecikme tazminatı; kiracı: yalnız anapara). */
  borcKurus: number; yaklasanKurus: number; avansKurus: number;
  gecikmisAy: number; ton: Ton;
}
export interface HareketSatiri { tarih: string; aciklama: string; borcKurus: number; odemeKurus: number; bakiyeKurus: number; yaklasan: boolean }
export interface AcikKalem { donem: string; kalem: string; vade: string; anaparaKurus: number; tazminatKurus: number }
export interface HesapDurumuVeri {
  siteAd: string; tarih: string; baslangic: string; bitis: string;
  daireKodu: string; rol: Rol; kisiAd: string;
  kutu: { vadesiGelmisKurus: number; yaklasanKurus: number; avansKurus: number };
  devirKurus: number; hareketler: HareketSatiri[];
  /** Hareket tablosunun altındaki "kalan" = bakiyeHesapla toplam açık borç (malik) ya da anapara toplamı (kiracı). */
  kalanKurus: number;
  acikKalemler: AcikKalem[]; tazminatGoster: boolean; tazminatKalanKurus: number;
  odeme: { hesapAdi: string; ibanMaske: string };
  yontemNotu: string; ton: Ton;
}
export interface DonemSecenek { baslangic?: string; bitis?: string }

const SON = "2099-12-31", ILK = "1900-01-01";
const ayGeri = (iso: string, n: number) => { const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };

export function varsayilanDonem(): { baslangic: string; bitis: string } { return { baslangic: ayGeri(BUGUN, 11), bitis: SON }; }

function donemKontrol(s: DonemSecenek) {
  const v = varsayilanDonem();
  const baslangic = s.baslangic || v.baslangic, bitis = s.bitis || v.bitis;
  for (const t of [baslangic, bitis]) if (!gecerliTarih(t)) throw new FinansHatasi(`Geçersiz tarih: ${t}`);
  if (baslangic > bitis) throw new FinansHatasi("Başlangıç tarihi bitişten sonra olamaz.");
  return { baslangic, bitis };
}

/** Vadesi geçmiş (vade < bugün) açık aidat sayısı; ton buna göre. */
export const gecikmisAidatAySayisi = (d: DaireOzet): number => d.bakiye.borclar.filter((b) => b.kalem === "AIDAT" && b.vade < BUGUN && b.anaparaKurus > 0).length;

function kutular(d: DaireOzet, rol: Rol) {
  return { vadesiGelmisKurus: rol === "KIRACI" ? d.bakiye.vadesiGelmisAnaparaKurus : d.bakiye.vadesiGelmisKurus, yaklasanKurus: d.bakiye.yaklasanKurus, avansKurus: d.bakiye.alacakBakiyesiKurus };
}

/** Ekran listesi: her daire için malik satırı; aktif kiracısı varsa kiracı satırı. İsimler okuma.kisi yoksa maskelenir. */
export async function hesapDurumuListesi(s: { kisiGorur: boolean }): Promise<{ satirlar: HesapDurumuSatiri[]; bugun: string; siteAd: string; bloklar: string[] }> {
  const daireler = await daireleriGetir();
  const ad = (x: string) => (s.kisiGorur ? x : kisiMaskele(x));
  const satirlar: HesapDurumuSatiri[] = [];
  for (const d of daireler) {
    const n = gecikmisAidatAySayisi(d);
    const taban = { daireKodu: d.id, blok: d.blok, gecikmisAy: n, ton: tonSec(n) };
    const k = kutular(d, "MALIK");
    satirlar.push({ ...taban, rol: "MALIK", kisiAd: d.malikler.length ? d.malikler.map(ad).join(", ") : "Malik kaydı yok", borcKurus: k.vadesiGelmisKurus, yaklasanKurus: k.yaklasanKurus, avansKurus: k.avansKurus });
    if (d.kiraci !== null) {
      const kk = kutular(d, "KIRACI");
      satirlar.push({ ...taban, rol: "KIRACI", kisiAd: ad(d.kiraci), borcKurus: kk.vadesiGelmisKurus, yaklasanKurus: kk.yaklasanKurus, avansKurus: kk.avansKurus });
    }
  }
  const site = await siteGetir();
  return { satirlar, bugun: BUGUN, siteAd: site.ad, bloklar: [...new Set(daireler.map((d) => d.blok))] };
}

/** Tek (daire, rol) için PDF verisi. `daireler` verilirse (toplu üretim) yeniden okunmaz. */
export async function hesapDurumuVeri(daireKodu: string, rol: Rol, s: DonemSecenek & { kisiGorur: boolean }, onbellek?: { daireler: DaireOzet[]; site: Awaited<ReturnType<typeof siteGetir>> }): Promise<HesapDurumuVeri> {
  const daireler = onbellek?.daireler ?? (await daireleriGetir());
  const site = onbellek?.site ?? (await siteGetir());
  const d = daireler.find((x) => x.id === kodNorm(daireKodu));
  if (!d) throw new FinansHatasi(`Daire bulunamadı: ${daireKodu}`);
  if (rol === "KIRACI" && d.kiraci === null) throw new FinansHatasi(`${d.id} dairesinde aktif kiracı yok.`);
  const { baslangic, bitis } = donemKontrol(s);
  const tazGoster = rol === "MALIK";
  const ad = (x: string) => (s.kisiGorur ? x : kisiMaskele(x));

  // Tüm geçmiş + gelecek satırlar; devir ve yürüyen bakiye BURADA yeniden yürütülür (kiracıda tazminat satırları elenir).
  const e = await ekstreOlustur(d, d.id, { baslangic: ILK, bitis: SON });
  const secili = e.satirlar.filter((x) => tazGoster || !x.tazminatMi);
  let yuruyen = 0, devir = 0;
  const hareketler: HareketSatiri[] = [];
  for (const x of secili) {
    yuruyen += x.borcKurus - x.alacakKurus;
    if (x.tarih < baslangic) { devir = yuruyen; continue; }
    if (x.tarih > bitis) continue;
    hareketler.push({
      tarih: x.tarih, aciklama: hareketAdi(x), borcKurus: x.borcKurus, odemeKurus: x.alacakKurus, bakiyeKurus: yuruyen, yaklasan: x.tur === "TAHAKKUK" && x.tarih > BUGUN,
    });
  }
  const kalan = yuruyen;

  const borcDonem = new Map(d.borclar.map((b) => [String(b.id), b.donem]));
  const acik: AcikKalem[] = d.bakiye.borclar
    .filter((b) => b.vade <= BUGUN && (b.anaparaKurus > 0 || (tazGoster && b.tazminatKurus > 0)))
    .sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : a.kalem.localeCompare(b.kalem)))
    .map((b) => ({ donem: borcDonem.get(String(b.id)) ?? "", kalem: kalemAdi(b.kalem), vade: b.vade, anaparaKurus: b.anaparaKurus, tazminatKurus: tazGoster ? b.tazminatKurus : 0 }));

  const n = gecikmisAidatAySayisi(d);
  return {
    siteAd: site.ad, tarih: BUGUN, baslangic, bitis, daireKodu: d.id, rol,
    kisiAd: rol === "MALIK" ? (d.malikler.length ? d.malikler.map(ad).join(", ") : "Malik kaydı yok") : ad(d.kiraci!),
    kutu: kutular(d, rol), devirKurus: devir, hareketler, kalanKurus: kalan,
    acikKalemler: acik, tazminatGoster: tazGoster, tazminatKalanKurus: tazGoster ? d.bakiye.tazminatKalanToplamKurus : 0,
    odeme: { hesapAdi: site.siteIbanSahibi || site.unvan || site.ad, ibanMaske: ibanMaske(site.siteIban) },
    yontemNotu: yontemNotu(site.ayar?.gecikmeYontemi ?? "GUN_BAZLI", site.ayar?.gecikmeOraniAylik ?? "0.05"),
    ton: tonSec(n),
  };
}

function hareketAdi(x: { tur: "TAHAKKUK" | "GECIKME" | "ODEME"; kalemAd: string; donem?: string; tazminatMi: boolean }): string {
  if (x.tur === "TAHAKKUK") return x.donem ? `${x.kalemAd}, ${donemAdi(x.donem)}` : x.kalemAd;
  if (x.tur === "GECIKME") return `Gecikme tazminatı, ${x.kalemAd} (hesaplama tarihi itibarıyla)`;
  return x.tazminatMi ? `Ödeme: ${x.kalemAd}, gecikme tazminatına` : `Ödeme: ${x.kalemAd}`;
}
