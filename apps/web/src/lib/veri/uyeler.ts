// UY-1: Üye listesi veri katmanı (salt okunur). YENİ HESAP YOK: bakiye daireleriGetir → bakiyeHesapla çıktısıdır;
// eski görevlerde cari defter bakiyesi (liste-filtre eskiKisileriGetir ile aynı kaynak). Kişi alanları okuma.kisi yoksa maskelenir.
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { cariListesi } from "./cari";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { telefonMaske } from "./kisi-karti";
import { kisiMaskele } from "./liste-filtre";
import type { UyeRol } from "@/lib/uyeler";

export interface UyeSatiri {
  anahtar: string;
  kisiId: string; ad: string; rol: UyeRol; aktif: boolean; hissedar: boolean;
  daireKodu: string; blok: string;
  /** okuma.kisi varsa tam, yoksa maskeli. */
  telefon: string | null;
  epostaVar: boolean;
  /** Aktif görevde: vadesi gelmiş borç (malik: motor toplamı; kiracı: yalnız anapara). Eski görevde: kişinin cari kalanı (pozitif kısım). */
  borcKurus: number;
  alacakKurus: number;
  /** Eski görevde cari hesap yoksa false: tutar kişiye ayrılmamıştır. */
  bakiyeVar: boolean;
  baslangic: string; bitis: string | null;
}

export async function uyeListesiGetir(s: { kisiGorur: boolean }): Promise<{ satirlar: UyeSatiri[]; bloklar: string[]; bugun: string }> {
  const site = await siteGetir();
  const [daireler, kayitlar, cariler] = await Promise.all([
    daireleriGetir(),
    db.daireKisi.findMany({ where: { siteId: site.id }, include: { kisi: true, daire: { include: { blok: true } } }, orderBy: [{ baslangic: "desc" }] }),
    cariListesi(),
  ]);
  const daireOf = new Map(daireler.map((d) => [d.id, d]));
  const cariBakiye = new Map(cariler.map((c) => [c.cariId, c.bakiyeKurus]));
  const cariRows = await db.cariHesap.findMany({ where: { siteId: site.id, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] }, kisiId: { not: null } }, select: { id: true, kisiId: true, daireId: true, tur: true } });
  const cariOf = new Map(cariRows.map((c) => [`${c.daireId}|${c.kisiId}|${c.tur === "UYE_MALIK" ? "MALIK" : "KIRACI"}`, c.id]));
  const aktifAnahtar = new Set(kayitlar.filter((k) => k.bitis === null).map((k) => `${k.daireId}|${k.kisiId}|${k.rol}`));
  const aktifMalikSayisi = new Map<string, number>();
  for (const k of kayitlar) if (k.bitis === null && k.rol === "MALIK") aktifMalikSayisi.set(k.daireId, (aktifMalikSayisi.get(k.daireId) ?? 0) + 1);
  const ad = (x: string) => (s.kisiGorur ? x : kisiMaskele(x));

  const satirlar: UyeSatiri[] = [];
  for (const k of kayitlar) {
    const aktif = k.bitis === null;
    const rol = k.rol as UyeRol;
    // Yeniden kayıt: aynı kişi aynı dairede aynı rolde aktifse eski kayıt listeye girmez (eskiKisileriGetir ile aynı kural).
    if (!aktif && aktifAnahtar.has(`${k.daireId}|${k.kisiId}|${rol}`)) continue;
    const kod = daireKodu(k.daire.blok.ad, k.daire.no);
    const d = daireOf.get(kod);
    let borcKurus = 0, alacakKurus = 0, bakiyeVar = true;
    if (aktif) {
      if (d) { borcKurus = rol === "KIRACI" ? d.bakiye.vadesiGelmisAnaparaKurus : d.bakiye.vadesiGelmisKurus; alacakKurus = rol === "MALIK" ? d.bakiye.alacakBakiyesiKurus : 0; }
    } else {
      const cid = cariOf.get(`${k.daireId}|${k.kisiId}|${rol}`);
      const net = cid !== undefined ? cariBakiye.get(cid) : undefined;
      if (net === undefined) bakiyeVar = false; else { borcKurus = Math.max(net, 0); alacakKurus = Math.max(-net, 0); }
    }
    satirlar.push({
      anahtar: "", kisiId: k.kisiId, ad: ad(k.kisi.ad), rol, aktif, hissedar: aktif && rol === "MALIK" && (aktifMalikSayisi.get(k.daireId) ?? 0) > 1,
      daireKodu: kod, blok: k.daire.blok.ad,
      telefon: k.kisi.telefon ? (s.kisiGorur ? k.kisi.telefon : telefonMaske(k.kisi.telefon)) : null,
      epostaVar: !!k.kisi.eposta?.trim(),
      borcKurus, alacakKurus, bakiyeVar, baslangic: istanbulTarihi(k.baslangic), bitis: k.bitis ? istanbulTarihi(k.bitis) : null,
    });
  }
  for (const r of satirlar) r.anahtar = `${r.kisiId}|${r.daireKodu}|${r.rol}|${r.baslangic}`;
  satirlar.sort((a, b) => a.ad.localeCompare(b.ad, "tr") || a.daireKodu.localeCompare(b.daireKodu, "tr", { numeric: true }));
  return { satirlar, bloklar: [...new Set(daireler.map((d) => d.blok))].sort((x, y) => x.localeCompare(y, "tr", { numeric: true })), bugun: BUGUN };
}
