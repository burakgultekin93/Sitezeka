import { donemleriUret } from "./donem.js";
import type { AyOzeti, BeklenenOlay, EksikListesi, Kategori, Kayit, OlayDurumu, Yukumluluk } from "./tipler.js";
import { ayinGunSayisi, donemBasligi, gunFarki, iso, tarihAyristir } from "./tarih.js";

export const YAKLASMA_GUNU = 7;

/** Kural tabanlı (AI yok) eylem önerisi. */
export function eylemOnerisi(ad: string, kategori: Kategori, durum: "GECIKTI" | "YAKLASIYOR", gun: number): string {
  const zaman = durum === "GECIKTI" ? `${gun} gün gecikti` : gun === 0 ? "vadesi bugün" : `vadesine ${gun} gün kaldı`;
  switch (kategori) {
    case "BAKIM":
      return durum === "GECIKTI"
        ? `${ad} yapılmadı (${zaman}) — firmayı arayın, bakım formunu yükleyin.`
        : `${ad} yaklaşıyor (${zaman}) — firmayla randevuyu doğrulayın.`;
    case "FATURA":
      return durum === "GECIKTI"
        ? `${ad} girilmedi/ödenmedi (${zaman}) — faturayı yükleyin ve ödeme durumunu kontrol edin.`
        : `${ad} yaklaşıyor (${zaman}) — faturanın geldiğini kontrol edin.`;
    case "MAAS":
      return durum === "GECIKTI"
        ? `${ad} ödenmedi (${zaman}) — ödemeyi yapıp kaydedin.`
        : `${ad} yaklaşıyor (${zaman}) — ödeme için kasa/bakiyeyi kontrol edin.`;
    case "YASAL":
      return durum === "GECIKTI"
        ? `${ad} süresi geçti (${zaman}) — yetkili firmayla acilen randevu alın, kontrol belgesini yükleyin.`
        : `${ad} yaklaşıyor (${zaman}) — yetkili firmadan randevu alın.`;
    default:
      return durum === "GECIKTI"
        ? `${ad} kaydı yok (${zaman}) — hizmet sağlayıcıyla görüşün, belgeyi yükleyin.`
        : `${ad} yaklaşıyor (${zaman}) — hizmet sağlayıcıyı bilgilendirin.`;
  }
}

function ayinSonu(t: string): string {
  const { y, a } = tarihAyristir(t);
  return iso(y, a, ayinGunSayisi(y, a));
}

export interface EksikSecenek {
  /** Taranacak aralığın sonu (dahil). Varsayılan: bugünün ayının son günü. */
  bitis?: string;
  /** Taranacak aralığın başı. Varsayılan: her yükümlülüğün kendi başlangıcı. */
  baslangic?: string;
}

/**
 * Her beklenen olay için durum üretir. Vade < bugün ve YAPILDI kaydı yok -> GECIKTI;
 * vade - bugün <= 7 -> YAKLASIYOR; aksi BEKLIYOR. Yalnız durumu YAPILDI olan kayıt olayı kapatır.
 */
export function eksikListesi(
  yukumlulukler: readonly Yukumluluk[], kayitlar: readonly Kayit[], bugun: string, secenek: EksikSecenek = {},
): EksikListesi {
  tarihAyristir(bugun);
  const bitis = secenek.bitis ?? ayinSonu(bugun);
  const yapilan = new Set(kayitlar.filter((k) => k.durum === "YAPILDI").map((k) => `${k.yukumlulukId}|${k.donem}`));
  const olaylar: OlayDurumu[] = [];

  for (const yuk of yukumlulukler) {
    const bas = secenek.baslangic ?? `${yuk.baslangic.slice(0, 8)}01`;
    const beklenen: BeklenenOlay[] = donemleriUret(yuk, bas, bitis);
    for (const b of beklenen) {
      const fark = gunFarki(bugun, b.vade); // >0: vade ilerde
      let durum: OlayDurumu["durum"];
      if (yapilan.has(`${b.yukumlulukId}|${b.donem}`)) durum = "YAPILDI";
      else if (fark < 0) durum = "GECIKTI";
      else if (fark <= YAKLASMA_GUNU) durum = "YAKLASIYOR";
      else durum = "BEKLIYOR";
      const gecikmeGun = durum === "GECIKTI" ? -fark : 0;
      const kalanGun = fark > 0 ? fark : 0;
      olaylar.push({
        ...b, ad: yuk.ad, kategori: yuk.kategori, durum, gecikmeGun, kalanGun,
        oneri: durum === "GECIKTI" ? eylemOnerisi(yuk.ad, yuk.kategori, "GECIKTI", gecikmeGun)
          : durum === "YAKLASIYOR" ? eylemOnerisi(yuk.ad, yuk.kategori, "YAKLASIYOR", kalanGun) : null,
      });
    }
  }
  olaylar.sort((x, y) => x.vade.localeCompare(y.vade) || x.yukumlulukId.localeCompare(y.yukumlulukId));
  const eksikler = olaylar.filter((o) => o.durum === "GECIKTI");

  const aylar = new Map<string, AyOzeti>();
  for (const o of olaylar) {
    if (!aylar.has(o.donem)) aylar.set(o.donem, { donem: o.donem, baslik: "", eksik: 0, kategoriBazli: {} });
  }
  for (const e of eksikler) {
    const oz = aylar.get(e.donem)!;
    oz.eksik += 1;
    oz.kategoriBazli[e.kategori] = (oz.kategoriBazli[e.kategori] ?? 0) + 1;
  }
  const aylikOzet = [...aylar.values()].sort((a, b) => a.donem.localeCompare(b.donem));
  for (const a of aylikOzet) a.baslik = `${donemBasligi(a.donem)}: ${a.eksik} eksik`;

  return { bugun, olaylar, eksikler, aylikOzet };
}
