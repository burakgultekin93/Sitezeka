import { dogrulanmamisSablonlar, eksikListesi, VARSAYILAN_YUKUMLULUKLER, type Kayit, type Yukumluluk } from "@sitezeka/takvim";
import { istanbulTarihi } from "@/lib/bugun";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "./daireler";
import { demoModuAcik } from "./banka";
import { gunEkle } from "./bildirim-sablon";
import type { SablonSatiri, TakvimVeri, YukumlulukSatiri } from "./takvim-tipler";

const iso = (d: Date) => istanbulTarihi(d);
/** Ay görünümünde gezilebilen son ay. */
export const SON_AY = "2027-12";
/** Demo takip başlangıcı: bundan önceki dönemler taranmaz. */
export const TAKIP_BASI = "2026-06-01";

/** Veritabanı satırlarını takvim paketinin tipine çevirir (hesap paketi yapar; burada yalnız eşleme). */
export async function yukumlulukleriYukle(): Promise<{ siteId: string; yuk: Yukumluluk[]; kayit: Kayit[]; takipBasi: string }> {
  const site = await siteGetir();
  const [yk, kk] = await Promise.all([
    db.yukumluluk.findMany({ where: { siteId: site.id }, orderBy: { ad: "asc" } }),
    db.yukumlulukKaydi.findMany({ where: { siteId: site.id } }),
  ]);
  const yuk: Yukumluluk[] = yk.map((y) => ({
    id: y.id, ad: y.ad, kategori: y.tur, periyot: y.periyot, baslangic: iso(y.baslangic),
    ...(y.bitis ? { bitis: iso(y.bitis) } : {}),
    vadeGunu: y.vadeGunu === 0 ? "SON_GUN" : y.vadeGunu,
    ...(y.aylar ? { aylar: JSON.parse(y.aylar) as number[] } : {}),
    aktif: y.aktif,
  }));
  const kayit: Kayit[] = kk.map((k) => ({
    yukumlulukId: k.yukumlulukId, donem: k.donem, durum: k.durum, tamamlanma: k.tamamlanma ? iso(k.tamamlanma) : null,
  }));
  // PIL-A: demoda sabit TAKIP_BASI; pilotta site kuruluş ayının 1'i (öncesi "eksik" sayılmaz).
  const takipBasi = demoModuAcik() ? TAKIP_BASI : `${iso(site.olusturma).slice(0, 7)}-01`;
  return { siteId: site.id, yuk, kayit, takipBasi };
}

export async function eksikSayisi(): Promise<number> {
  const { yuk, kayit, takipBasi } = await yukumlulukleriYukle();
  return eksikListesi(yuk, kayit, BUGUN, { baslangic: takipBasi }).aylikOzet.find((a) => a.donem === BUGUN.slice(0, 7))?.eksik ?? 0;
}

/** MN-1v: bugünden itibaren 7 gün içinde (bugün dahil) vadesi gelen ve YAPILDI kaydı olmayan yükümlülük olayı sayısı. */
export async function buHaftaYukumlulukSayisi(): Promise<number> {
  const { yuk, kayit, takipBasi } = await yukumlulukleriYukle();
  const son = gunEkle(BUGUN, 7);
  return eksikListesi(yuk, kayit, BUGUN, { baslangic: takipBasi, bitis: son }).olaylar.filter((o) => o.durum !== "YAPILDI" && o.vade >= BUGUN && o.vade <= son).length;
}

export async function takvimVeri(): Promise<TakvimVeri> {
  const { yuk, kayit, takipBasi } = await yukumlulukleriYukle();
  const liste = eksikListesi(yuk, kayit, BUGUN, { baslangic: takipBasi, bitis: `${SON_AY}-31` });
  const buAy = liste.aylikOzet.find((a) => a.donem === BUGUN.slice(0, 7));
  const buDonem = BUGUN.slice(0, 7);
  const eksikler = liste.eksikler.filter((o) => o.donem === buDonem);
  const gecmisEksikler = liste.eksikler.filter((o) => o.donem < buDonem);
  const dogrulanmamisKategori = new Set(dogrulanmamisSablonlar().map((s) => s.kategori));
  const yukumlulukler: YukumlulukSatiri[] = yuk.map((y) => ({
    id: y.id, ad: y.ad, kategori: y.kategori, periyot: y.periyot, aylar: y.aylar ?? [], vadeGunu: y.vadeGunu,
    dogrulanmadi: dogrulanmamisKategori.has(y.kategori),
  }));
  const adlar = new Set(yuk.map((y) => y.ad));
  const sablonlar: SablonSatiri[] = VARSAYILAN_YUKUMLULUKLER.map((s) => ({
    anahtar: s.anahtar, ad: s.ad, kategori: s.kategori, periyot: s.periyot, aylar: s.aylar ?? [],
    vadeGunu: s.vadeGunu, dogrulandi: s.dogrulandi, not: s.not, ekli: adlar.has(s.ad),
  }));
  return {
    bugun: BUGUN,
    ilkAy: yuk.reduce((m, y) => (y.baslangic.slice(0, 7) < m ? y.baslangic.slice(0, 7) : m), BUGUN.slice(0, 7)),
    sonAy: SON_AY,
    olaylar: liste.olaylar,
    eksikler, gecmisEksikler,
    ozet: { baslik: buAy?.baslik ?? "Bu ay eksik yok", eksik: buAy?.eksik ?? 0, kategoriBazli: buAy?.kategoriBazli ?? {} },
    yukumlulukler, sablonlar,
    demoMode: demoModuAcik(),
  };
}
