import { SayfaBasligi } from "@/components/sayfa-basligi";
import { LinkButton } from "@/components/ui/button";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { Sayfalama } from "@/components/liste/liste-cubugu";
import { DaireListe, type DaireSatirVeri } from "@/components/daire/daire-liste";
import { BUGUN, daireleriGetir, hisseOzetiGetir, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";
import { YAS_DILIMLERI, yasKodMu, yasKodu } from "@/lib/veri/panel";
import { daireHukukDurumuGetir } from "@/lib/veri/hukuk-actions";
import { bakiyeFiltreCoz, bakiyeFiltreUygula, daireListesiGetir, DAIRE_DURUMLARI, eskiKisileriGetir, type BakiyeFiltre, type DaireDurum } from "@/lib/veri/liste-filtre";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { kurusToplam } from "@sitezeka/hesap";
import { adresYap, listeDurumu, sayfala } from "@/lib/liste";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol, izinMesaji } from "@/lib/yetki";
import { kodNorm } from "@/lib/daire-kod";
import { paraBicim } from "@/lib/format";
import type { SeritOzeti } from "@/components/ortak/ust-serit";
import { aramaEslesir } from "@/lib/arama-normal";

export const dynamic = "force-dynamic";

type SP = { blok?: string; yas?: string; durum?: string; sekme?: string; bakiye?: string; q?: string; sayfa?: string; adet?: string; daire?: string; kisi?: string };

export default async function DairelerSayfasi({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const site = await siteGetir();
  const b = birimEtiketi(site);
  const ld = listeDurumu(sp);
  const gecikmisSecili = sp.durum === "gecikmis"; // eski bağlantı (menü rozeti): vadesi geçmiş borcu olanlar
  const yasSecili = yasKodMu(sp.yas) ? YAS_DILIMLERI.find((d) => d.kod === sp.yas)! : undefined;
  const sekme = DAIRE_DURUMLARI.find((d) => d === sp.sekme) as DaireDurum | undefined;
  let bakiye: BakiyeFiltre | undefined;
  try { bakiye = bakiyeFiltreCoz(sp.bakiye); } catch { bakiye = undefined; }
  const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");

  const tumDaireler = await daireleriGetir();
  const bloklar = [...new Set(tumDaireler.map((d) => d.blok as string))].sort((x, y) => x.localeCompare(y, "tr", { numeric: true }));
  const blok = bloklar.find((x) => x === sp.blok);
  // Eski bağlantı süzgeçleri (blok, yaş dilimi, gecikmiş) daire kimliği listesine çevrilir; yeni süzgeçler (durum, bakiye, arama) veri katmanında.
  const eskiSuzgecVar = !!blok || !!yasSecili || gecikmisSecili;
  const onIds = eskiSuzgecVar
    ? tumDaireler.filter((d) => !blok || d.blok === blok)
      .filter((d) => !yasSecili || d.bakiye.borclar.some((x) => x.anaparaKurus > 0 && yasKodu(x.vade, BUGUN) === yasSecili.kod))
      .filter((d) => !gecikmisSecili || d.gecikmis).map((d) => d.id)
    : undefined;
  const eskiSekme = sekme === "ESKI_MALIK" || sekme === "ESKI_KIRACI";
  const tum = await daireListesiGetir({ ids: onIds, bakiye, arama: ld.q || undefined, durum: eskiSekme ? undefined : sekme }, { kisiGorur });
  const eskiKisiler = eskiSekme
    ? bakiyeFiltreUygula(
        (await eskiKisileriGetir(sekme === "ESKI_MALIK" ? "MALIK" : "KIRACI", { kisiGorur })).filter((k) => !ld.q || aramaEslesir(`${k.ad} ${k.daireKodu}`, ld.q)),
        bakiye, (k) => ({ borcKurus: Math.max(k.kalanBakiyeKurus ?? 0, 0), alacakKurus: Math.max(-(k.kalanBakiyeKurus ?? 0), 0) }),
      )
    : null;

  const filtreli = tum.satirlar;
  const sayfaD = sayfala(filtreli, ld);
  const sayfaE = eskiKisiler ? sayfala(eskiKisiler, ld) : null;
  const sayfa = sayfaE ?? sayfaD;
  const sayfaSatirlari = eskiKisiler ? [] : sayfaD.satirlar;
  const eskiSayfa = sayfaE ? sayfaE.satirlar : null;

  const onizleme = (await izinMesaji("okuma.mali")) === null;
  const hukuk = await daireHukukDurumuGetir();
  const icrada = new Set(hukuk.ok ? Object.entries(hukuk.durumlar).filter(([, v]) => v.asama === "ICRADA").map(([k]) => k) : []);
  const duzenleyebilir = (await izinMesaji("daire.duzenle")) === null;
  const ozet = new Map(tumDaireler.map((d) => [d.dbId, d]));
  const satirlar: DaireSatirVeri[] = sayfaSatirlari.map((s) => {
    const d = ozet.get(s.dbId);
    const hisseVar = s.arsaPayi > 0;
    return {
      satir: s, icrada: icrada.has(s.id), malikKimlikleri: d?.malikListesi.map((m) => m.kisiId),
      duzenle: duzenleyebilir && d ? { daireId: d.dbId, kod: d.id, m2: d.m2, arsaPayi: hisseVar ? d.arsaPayi : null, arsaPayiPayda: hisseVar ? d.arsaPayiPayda : null, malikler: d.malikler, kiraci: d.kiraci, kiraciBaslangic: d.kiraciBaslangic, malikBaslangic: d.malikBaslangic, malikListesi: d.malikListesi, bugun: BUGUN } : undefined,
    };
  });

  const kartKod = sp.daire && tumDaireler.some((d) => d.id === kodNorm(sp.daire!)) ? kodNorm(sp.daire) : null;
  const kartSatir = kartKod ? ((await daireListesiGetir({ ids: [kartKod] }, { kisiGorur })).satirlar[0] ?? null) : null;
  const kd = kartKod ? tumDaireler.find((d) => d.id === kartKod) : undefined;
  const kartDuzenle = duzenleyebilir && kd ? { daireId: kd.dbId, kod: kd.id, m2: kd.m2, arsaPayi: kd.arsaPayi > 0 ? kd.arsaPayi : null, arsaPayiPayda: kd.arsaPayi > 0 ? kd.arsaPayiPayda : null, malikler: kd.malikler, kiraci: kd.kiraci, kiraciBaslangic: kd.kiraciBaslangic, malikBaslangic: kd.malikBaslangic, malikListesi: kd.malikListesi, bugun: BUGUN } : undefined;
  const kisiId = sp.kisi && /^[\w-]{1,64}$/.test(sp.kisi) ? sp.kisi : null;
  const kasalar = (await kasaHesaplari()).hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }));

  const toplamM2 = tumDaireler.reduce((t, d) => t + d.m2, 0);
  const hz = await hisseOzetiGetir();
  const sekmeAdlari: [string, string][] = [["TUMU", "Tümü"], ["AKTIF_OTURAN", "Aktif oturan"], ["AKTIF_MALIK", "Aktif malik"], ["AKTIF_KIRACI", "Aktif kiracı"], ["ESKI_MALIK", "Eski malik"], ["ESKI_KIRACI", "Eski kiracı"]];
  const sekmeler = sekmeAdlari.map(([kod, ad]) => ({ kod, ad, sayi: tum.sekmeSayilari[kod as keyof typeof tum.sekmeSayilari] }));
  const borcT = kurusToplam(filtreli.map((x) => x.borcKurus)), yakT = kurusToplam(filtreli.map((x) => x.yaklasanKurus)), alT = kurusToplam(filtreli.map((x) => x.alacakKurus));
  const ozetler: SeritOzeti[] = [
    { etiket: "Gösterilen", deger: String(eskiKisiler ? eskiKisiler.length : filtreli.length), ipucu: `Süzgece uyan ${b.kucukTekil} sayısı` },
    { etiket: "Borç", deger: paraBicim(borcT), ton: borcT > 0 ? "uyari" : "notr", ipucu: "Vadesi gelmiş borç (gecikme bedeli dahil), listelenenlerin toplamı" },
    { etiket: "Yaklaşan", deger: paraBicim(yakT), ipucu: "Vadesi henüz gelmemiş tutar; borç sayılmaz" },
    { etiket: "Alacak", deger: paraBicim(alT), ton: alT > 0 ? "basari" : "notr", ipucu: "Fazla ödeme / avans" },
  ];
  const korunan = { blok, yas: yasSecili?.kod, durum: gecikmisSecili ? "gecikmis" : undefined, sekme, bakiye: sp.bakiye || undefined, q: ld.q || undefined, adet: sp.adet };
  const blokLink = (k?: string) => adresYap("/daireler", korunan, { blok: k, sayfa: undefined });

  const legacy = (
    <>
      {yasSecili && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-sm" data-testid="yas-filtre">
          Filtre: <strong>{yasSecili.ad}</strong> vadeli açık borcu olan {b.kucukCogul}.
          <LinkButton href="/daireler" variant="ghost" size="sm">Filtreyi kaldır</LinkButton>
        </p>
      )}
      {gecikmisSecili && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-sm" data-testid="gecikmis-filtre">
          Filtre: <strong>gecikmiş {b.kucukCogul}</strong>.
          <LinkButton href="/daireler" variant="ghost" size="sm">Filtreyi kaldır</LinkButton>
        </p>
      )}
      {bloklar.length > 1 && <nav aria-label="Blok filtresi" className="mb-3 flex flex-wrap gap-2">
        {[{ k: undefined as string | undefined, ad: "Tümü" }, ...bloklar.map((x) => ({ k: x as string | undefined, ad: `${x} Blok` }))].map(({ k, ad }) => (
          <LinkButton key={ad} href={blokLink(k)} variant={k === blok ? "default" : "outline"} size="sm" aria-current={k === blok ? "true" : undefined} className="h-11 min-w-16">{ad}</LinkButton>
        ))}
      </nav>}
    </>
  );

  return (
    <>
      <SayfaBasligi baslik={`Taşınmaz listesi (${b.kucukCogul})`} kompakt aciklama={`${eskiKisiler ? eskiKisiler.length : filtreli.length} ${eskiKisiler ? "kişi" : b.kucukTekil}. Bir ${b.yonelme} tıklayarak kartını açın: borç, cari hesap ve tahsilat tek yerde.`} />
      <DaireListe
        satirlar={satirlar} eski={eskiSayfa} sekmeler={sekmeler} aktifSekme={sekme ?? "TUMU"} bakiye={sp.bakiye ?? ""} arama={ld.q}
        ozetler={ozetler} filtredeAdet={eskiKisiler ? eskiKisiler.length : filtreli.length} kasalar={kasalar} bugun={BUGUN}
        kartKod={kartKod} kartSatir={kartSatir} kartDuzenle={kartDuzenle} kisiId={kisiId} onizleme={onizleme} bos={tumDaireler.length === 0} birim={{ tekil: b.tekil, kucukTekil: b.kucukTekil }}
        legacyBanner={legacy}
      />
      {tumDaireler.length > 0 && (
        <section aria-label="Alan ve hisse özeti" data-testid="daire-ozet" className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-border bg-card px-4 py-2.5 text-sm">
          <p>Toplam alan: <strong className="tabular-nums" data-testid="ozet-m2">{toplamM2.toLocaleString("tr-TR")} m²</strong></p>
          <p>Hisse toplamı: <strong className="tabular-nums" data-testid="ozet-hisse">{hz.payda === 0 ? "girilmedi" : `${hz.toplamPay.toLocaleString("tr-TR")} / ${hz.payda.toLocaleString("tr-TR")}`}</strong></p>
          {(hz.fark !== 0 || !hz.paydaTutarli || hz.hisseGirilmeyen > 0) && (
            <p role="status" data-testid="hisse-uyari" className="w-full rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
              {!hz.paydaTutarli ? "Bölümlerin hisse paydaları farklı; toplam kontrol edilemiyor." : hz.fark > 0 ? `Hisseler toplamı tutmuyor: eksik ${hz.fark.toLocaleString("tr-TR")} hisse.` : hz.fark < 0 ? `Hisseler toplamı tutmuyor: fazla ${(-hz.fark).toLocaleString("tr-TR")} hisse.` : ""}
              {hz.hisseGirilmeyen > 0 && ` ${hz.hisseGirilmeyen} ${b.kucukTekil} için hisse girilmedi.`} Hisse payına göre dağıtılan giderler doğru çıkmaz; satırdaki Düzenle ile tamamlayın.
            </p>
          )}
        </section>
      )}
      {!eskiKisiler && <ToplamCubugu adet={filtreli.length} toplamlar={[{ etiket: "Borç", kurus: borcT }, { etiket: "Yaklaşan", kurus: yakT }, { etiket: "Alacak", kurus: alT }]} />}
      <Sayfalama yol="/daireler" korunan={korunan} s={sayfa} />
    </>
  );
}
