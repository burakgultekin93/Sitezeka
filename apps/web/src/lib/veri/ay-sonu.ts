// F-3 AI ay sonu paketi: kapanış kontrolü + paket verisi. SALT OKUR: para/fiş/yevmiye kaydı oluşturmaz, yeni hesap yazmaz.
// Sayılar menü rozeti / panel ile aynı kaynaklardan; mizan/gelir-gider/borçlu mevcut rapor fonksiyonlarından (R5, R4, R9).
import { createHash } from "node:crypto";
import { istanbulTarihi } from "@/lib/bugun";
import type { Rapor } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { eksikFaturaSayisi } from "./fatura";
import { raporBaglamiKur, raporGetir } from "./rapor";

export class AySonuHatasi extends Error {}

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function donemDogrula(donem: string): { donem: string; ad: string; baslangic: string; bitis: string } {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(donem)) throw new AySonuHatasi("Dönem YYYY-AA biçiminde olmalı (ör. 2026-11).");
  const y = Number(donem.slice(0, 4)), m = Number(donem.slice(5, 7));
  const son = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { donem, ad: `${AYLAR[m - 1]} ${y}`, baslangic: `${donem}-01`, bitis: `${donem}-${String(son).padStart(2, "0")}` };
}

export type KontrolAnahtar = "bankaBekleyen" | "eksikFatura" | "borclandirilmamis" | "bildirimBekleyen" | "taslakTalimat";
export interface KontrolSatiri {
  anahtar: KontrolAnahtar;
  ad: string;
  sayi: number;
  durum: "TAMAM" | "UYARI";
  /** "Çöz" bağlantısı: mevcut ekran (orada her işlem kendi onayıyla yapılır). */
  href: string;
  aciklama: string;
}
export interface KapanisKontrolu {
  donem: string;
  satirlar: KontrolSatiri[];
  uyariSayisi: number;
  /** Uyarı yoksa true. Uyarı engel değildir: "yine de hazırla" seçilebilir. */
  tamam: boolean;
  /** Mevcut dönem kilidi (SiteAyar.kilitTarihi): yalnız okunur, bu servis kilit koymaz/açmaz. */
  donemKilidi: { kilitli: boolean; kilitTarihi: string | null };
}

const satir = (anahtar: KontrolAnahtar, ad: string, sayi: number, href: string, aciklama: string): KontrolSatiri =>
  ({ anahtar, ad, sayi, durum: sayi > 0 ? "UYARI" : "TAMAM", href, aciklama });

/**
 * Kural motoru (AI yok). Kaynaklar menu-rozet.ts / panel.ts ile aynı:
 * bankaBekleyen = BankaHareket durum YENI; eksikFatura = eksikFaturaSayisi (elektrik/su/doğalgaz); bildirimBekleyen = OdemeBildirimi BEKLIYOR.
 */
export async function kapanisKontrolu(donem: string): Promise<KapanisKontrolu> {
  const d = donemDogrula(donem);
  const site = await siteGetir();
  const siteId = site.id;
  const [bankaBekleyen, eksikFatura, daireSayisi, aidatli, bildirimBekleyen, taslakTalimat, ayar] = await Promise.all([
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    eksikFaturaSayisi(d.donem),
    db.daire.count({ where: { siteId } }),
    db.tahakkuk.findMany({ where: { siteId, donem: d.donem, durum: "AKTIF", kalem: { kod: "AIDAT" } }, select: { daireId: true }, distinct: ["daireId"] }),
    db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } }),
    db.bankaTalimati.count({ where: { siteId, durum: "TASLAK" } }),
    db.siteAyar.findUnique({ where: { siteId }, select: { kilitTarihi: true } }),
  ]);
  const borclandirilmamis = Math.max(0, daireSayisi - aidatli.length);
  const satirlar: KontrolSatiri[] = [
    satir("bankaBekleyen", "Eşleşmeyen banka hareketi", bankaBekleyen, "/banka", "Banka ekstresinde daireyle eşleşmeyi bekleyen hareket."),
    satir("eksikFatura", "Girilmemiş fatura", eksikFatura, "/faturalar", "Beklenen elektrik/su/doğalgaz faturası kaydı görünmüyor."),
    satir("borclandirilmamis", "Borçlandırılmamış dönem", borclandirilmamis, "/borclandir", `${d.ad} için aidat borçlandırması yapılmamış daire.`),
    satir("bildirimBekleyen", "Onay bekleyen ödeme bildirimi", bildirimBekleyen, "/tahsilat/bildirimler", "Sakinlerden gelen, yönetici onayını bekleyen ödeme bildirimi."),
    satir("taslakTalimat", "Açık taslak ödeme talimatı", taslakTalimat, "/talimat", "Ödenmemiş ya da iptal edilmemiş TASLAK banka talimatı."),
  ];
  const uyariSayisi = satirlar.filter((s) => s.durum === "UYARI").length;
  const kilit = ayar?.kilitTarihi ?? null;
  return {
    donem: d.donem, satirlar, uyariSayisi, tamam: uyariSayisi === 0,
    donemKilidi: { kilitli: !!kilit && istanbulTarihi(kilit) >= d.bitis, kilitTarihi: kilit ? istanbulTarihi(kilit) : null },
  };
}

export interface BorcluSatiri { daire: string; anaparaKurus: number; tazminatKurus: number; toplamKurus: number; gun: number }
export interface AyPaketiVerisi {
  donem: string;
  ad: string;
  baslangic: string;
  bitis: string;
  /** Borç/tazminat/tahsilat oranı bu tarihe göre hesaplanır (hesap motoru güncel tarihi). */
  hesapTarihi: string;
  siteAdi: string;
  kapanis: KapanisKontrolu;
  mizan: Rapor;
  mizanDengeli: boolean;
  gelirGider: Rapor;
  /** Daire kodlu, isimsiz (karar: ONAY-20). */
  borclular: BorcluSatiri[];
  borcluToplam: { daireSayisi: number; anaparaKurus: number; tazminatKurus: number; toplamKurus: number };
  /** Tek tanım: packages/hesap tahsilatOrani (son 6 ay, vadesi gelmiş anapara). */
  tahsilatOrani: number;
  /** Sayıların özeti: dönem sonrası veri değişti mi karşılaştırması için (güncel değil rozeti). */
  veriHash: string;
}

const gunNo = (t: string) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / 86_400_000;

export async function ayPaketiVerisi(donem: string): Promise<AyPaketiVerisi> {
  const d = donemDogrula(donem);
  const [kapanis, kaynak, daireler, site] = await Promise.all([kapanisKontrolu(d.donem), raporBaglamiKur(), daireleriGetir(), siteGetir()]);
  const sec = { baslangic: d.baslangic, bitis: d.bitis };
  const [mizan, gelirGider, borcluRapor] = await Promise.all([
    raporGetir("mizan", sec, kaynak), raporGetir("gelir-gider", sec, kaynak), raporGetir("borclu", sec, kaynak),
  ]);
  // Gecikme günü: en eski vadesi geçmiş açık borç (yalnız tarih farkı; para hesabı yok).
  const gunOf = new Map<string, number>();
  for (const dr of daireler) {
    let g = 0;
    for (const b of dr.bakiye.borclar) if ((b.anaparaKurus > 0 || b.tazminatKurus > 0) && b.vade < BUGUN) g = Math.max(g, gunNo(BUGUN) - gunNo(b.vade));
    gunOf.set(dr.id, g);
  }
  const borclular: BorcluSatiri[] = borcluRapor.satirlar.map((s) => {
    const toplamKurus = Number(s.toplam ?? 0), tazminatKurus = Number(s.tazminat ?? 0);
    const daire = String(s.daire);
    return { daire, anaparaKurus: toplamKurus - tazminatKurus, tazminatKurus, toplamKurus, gun: gunOf.get(daire) ?? 0 };
  });
  const ozet = borcluRapor.ozet;
  const borcluToplam = {
    daireSayisi: ozet.borcluDaireSayisi ?? borclular.length,
    anaparaKurus: (ozet.toplam ?? 0) - (ozet.tazminat ?? 0),
    tazminatKurus: ozet.tazminat ?? 0,
    toplamKurus: ozet.toplam ?? 0,
  };
  const mizanDengeli = mizan.kanit.mizanDengeli && mizan.ozet.toplamBorc === mizan.ozet.toplamAlacak;
  const veriHash = createHash("sha256").update(JSON.stringify({ k: kapanis.satirlar.map((s) => s.sayi), m: mizan.ozet, g: gelirGider.ozet, b: borcluToplam, o: kaynak.oran })).digest("hex").slice(0, 16);
  return {
    ...d, hesapTarihi: BUGUN, siteAdi: site.ad, kapanis, mizan, mizanDengeli, gelirGider, borclular, borcluToplam, tahsilatOrani: kaynak.oran, veriHash,
  };
}
