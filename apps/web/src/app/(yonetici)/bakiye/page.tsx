import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Sayfalama } from "@/components/liste/liste-cubugu";
import { BakiyeListe } from "@/components/bakiye/bakiye-liste";
import { BUGUN, daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";
import { bakiyeFiltreCoz, daireListesiGetir, type BakiyeFiltre } from "@/lib/veri/liste-filtre";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { kurusToplam } from "@sitezeka/hesap";
import { listeDurumu, sayfala } from "@/lib/liste";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol, izinMesaji } from "@/lib/yetki";
import { kodNorm } from "@/lib/daire-kod";
import { paraBicim } from "@/lib/format";
import type { SeritOzeti } from "@/components/ortak/ust-serit";

export const dynamic = "force-dynamic";

type SP = { bakiye?: string; q?: string; sayfa?: string; adet?: string; daire?: string; kisi?: string };

/** Bakiyeler: tüm bölümlerin Borç (vadesi gelmiş) / Yaklaşan / Avans tutarları; en borçlu üstte. Hesap yok: veri katmanı (bakiyeHesapla) tutarları verir. */
export default async function BakiyelerSayfasi({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const site = await siteGetir();
  const b = birimEtiketi(site);
  const ld = listeDurumu(sp);
  let bakiye: BakiyeFiltre | undefined;
  try { bakiye = bakiyeFiltreCoz(sp.bakiye); } catch { bakiye = undefined; }
  const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
  const tumDaireler = await daireleriGetir();
  const tum = await daireListesiGetir({ bakiye, arama: ld.q || undefined }, { kisiGorur });
  // En borçlu üstte; eşitlikte yaklaşan, sonra daire kodu (doğal sıra).
  const sirali = tum.satirlar.slice().sort((x, y) => y.borcKurus - x.borcKurus || y.yaklasanKurus - x.yaklasanKurus || x.id.localeCompare(y.id, "tr", { numeric: true }));
  const sayfa = sayfala(sirali, ld);

  const kartKod = sp.daire && tumDaireler.some((d) => d.id === kodNorm(sp.daire!)) ? kodNorm(sp.daire) : null;
  const kartSatir = kartKod ? ((await daireListesiGetir({ ids: [kartKod] }, { kisiGorur })).satirlar[0] ?? null) : null;
  const kd = kartKod ? tumDaireler.find((d) => d.id === kartKod) : undefined;
  const duzenleyebilir = (await izinMesaji("daire.duzenle")) === null;
  const kartDuzenle = duzenleyebilir && kd ? { daireId: kd.dbId, kod: kd.id, m2: kd.m2, arsaPayi: kd.arsaPayi > 0 ? kd.arsaPayi : null, arsaPayiPayda: kd.arsaPayi > 0 ? kd.arsaPayiPayda : null, malikler: kd.malikler, kiraci: kd.kiraci, kiraciBaslangic: kd.kiraciBaslangic, malikBaslangic: kd.malikBaslangic, malikListesi: kd.malikListesi, bugun: BUGUN } : undefined;
  const kisiId = sp.kisi && /^[\w-]{1,64}$/.test(sp.kisi) ? sp.kisi : null;
  const onizleme = (await izinMesaji("okuma.mali")) === null;
  const kasalar = (await kasaHesaplari()).hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }));

  const borcT = kurusToplam(sirali.map((x) => x.borcKurus)), yakT = kurusToplam(sirali.map((x) => x.yaklasanKurus)), avT = kurusToplam(sirali.map((x) => x.alacakKurus));
  const borclu = sirali.filter((x) => x.borcKurus > 0).length;
  const ozetler: SeritOzeti[] = [
    { etiket: "Borçlu", deger: `${borclu} ${b.kucukTekil}`, ton: borclu > 0 ? "uyari" : "notr", ipucu: `Vadesi gelmiş borcu olan ${b.kucukTekil} sayısı (listelenenler içinde)` },
    { etiket: "Toplam borç", deger: paraBicim(borcT), ton: borcT > 0 ? "uyari" : "notr", ipucu: "Vadesi gelmiş borç (gecikme bedeli dahil), listelenenlerin toplamı" },
    { etiket: "Yaklaşan", deger: paraBicim(yakT), ipucu: "Vadesi henüz gelmemiş tutar; borç sayılmaz" },
    { etiket: "Toplam avans", deger: paraBicim(avT), ton: avT > 0 ? "basari" : "notr", ipucu: "Fazla ödeme (alacak) bakiyeleri toplamı" },
  ];
  const korunan = { bakiye: sp.bakiye || undefined, q: ld.q || undefined, adet: sp.adet };

  return (
    <>
      <SayfaBasligi baslik="Bakiyeler" kompakt aciklama={`${sirali.length} ${b.kucukTekil}, en borçlu üstte. Borç: vadesi gelmiş tutar. Yaklaşan: vadesi henüz gelmemiş. Avans: fazla ödeme. Bir satıra tıklayınca kart açılır.`} />
      <BakiyeListe
        satirlar={sayfa.satirlar} ozetler={ozetler} filtredeAdet={sirali.length} arama={ld.q} bakiye={sp.bakiye ?? ""} kasalar={kasalar} bugun={BUGUN}
        kartKod={kartKod} kartSatir={kartSatir} kartDuzenle={kartDuzenle} kisiId={kisiId} onizleme={onizleme} bos={tumDaireler.length === 0} birim={{ tekil: b.tekil, kucukTekil: b.kucukTekil }}
      />
      <Sayfalama yol="/bakiye" korunan={korunan} s={sayfa} />
    </>
  );
}
