import { Lock } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { KisiKartiKatmani } from "@/components/kisi/kisi-karti-katmani";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { CariListe } from "@/components/cari/cari-liste";
import { Sayfalama } from "@/components/liste/liste-cubugu";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { kurusToplam } from "@sitezeka/hesap";
import { listeDurumu, sayfala } from "@/lib/liste";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";
import { paraBicim } from "@/lib/format";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { bakiyeFiltreCoz, cariListeGetir, type BakiyeFiltre, type CariDurum } from "@/lib/veri/liste-filtre";
import { birimEtiketi } from "@/lib/birim";
import type { SeritOzeti } from "@/components/ortak/ust-serit";

export const dynamic = "force-dynamic";

const DURUMLAR: CariDurum[] = ["AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI", "TEDARIKCI", "PERSONEL"];
const ESKI_TUR: Record<string, CariDurum> = { MALIK: "AKTIF_MALIK", KIRACI: "AKTIF_KIRACI", TEDARIKCI: "TEDARIKCI" }; // eski bağlantılar (?tur=)

export default async function CariSayfasi({ searchParams }: { searchParams: Promise<{ sekme?: string; tur?: string; bakiye?: string; borclu?: string; q?: string; sayfa?: string; adet?: string; kisi?: string }> }) {
  const sp = await searchParams;
  const b = birimEtiketi(await siteGetir());
  const ld = listeDurumu(sp);
  const sekme = DURUMLAR.find((d) => d === sp.sekme) ?? (sp.sekme ? undefined : ESKI_TUR[sp.tur ?? ""]);
  const bakiyeMetni = sp.bakiye || (sp.borclu === "1" ? "BORCLU" : "");
  let bakiye: BakiyeFiltre | undefined;
  try { bakiye = bakiyeFiltreCoz(bakiyeMetni); } catch { bakiye = undefined; }
  const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
  const { satirlar, sekmeSayilari } = await cariListeGetir({ durum: sekme, bakiye, arama: ld.q || undefined }, { kisiGorur });
  const sayfa = sayfala(satirlar, ld);

  const uye = satirlar.filter((x) => x.tur === "MALIK" || x.tur === "KIRACI"), odenecek = satirlar.filter((x) => x.tur === "TEDARIKCI" || x.tur === "PERSONEL");
  const borcT = kurusToplam(uye.map((x) => x.borcKurus)), alT = kurusToplam(uye.map((x) => x.alacakKurus)), odT = kurusToplam(odenecek.map((x) => x.alacakKurus));
  const ozetler: SeritOzeti[] = [
    { etiket: "Gösterilen", deger: String(satirlar.length) },
    ...(uye.length > 0 ? [{ etiket: "Üye borcu", deger: paraBicim(borcT), ton: borcT > 0 ? "uyari" as const : "notr" as const, ipucu: "Malik ve kiracı hesaplarında net borç toplamı" }, { etiket: "Üye alacağı", deger: paraBicim(alT), ton: alT > 0 ? "basari" as const : "notr" as const, ipucu: "Fazla ödeme / avans" }] : []),
    ...(odenecek.length > 0 ? [{ etiket: "Ödenecek", deger: paraBicim(odT), ton: odT > 0 ? "uyari" as const : "notr" as const, ipucu: "Tedarikçi ve personele ödenecek toplam" }] : []),
  ];
  const sekmeAdlari: [string, string][] = [["TUMU", "Tümü"], ["AKTIF_MALIK", "Aktif malik"], ["AKTIF_KIRACI", "Aktif kiracı"], ["ESKI_MALIK", "Eski malik"], ["ESKI_KIRACI", "Eski kiracı"], ["TEDARIKCI", "Tedarikçi"], ["PERSONEL", "Personel"]];
  const sekmeler = sekmeAdlari.map(([kod, ad]) => ({ kod, ad, sayi: sekmeSayilari[kod as keyof typeof sekmeSayilari] }));
  const kasalar = (await kasaHesaplari()).hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }));
  const kisiId = sp.kisi && /^[\w-]{1,64}$/.test(sp.kisi) ? sp.kisi : null;
  const korunan = { sekme, bakiye: bakiyeMetni || undefined, q: ld.q || undefined, adet: sp.adet };
  return (
    <>
      <SayfaBasligi baslik="Cari hesaplar" kompakt aciklama="Her malik, kiracı, tedarikçi ve personelin ayrı hesabı. Bir satıra tıklayın, hesap ekstresini görün.">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" aria-hidden /> Kişi adlarını yalnızca yönetici görür</span>
      </SayfaBasligi>
      <CariListe satirlar={sayfa.satirlar} sekmeler={sekmeler} aktifSekme={sekme ?? "TUMU"} bakiye={bakiyeMetni} arama={ld.q} ozetler={ozetler} filtredeAdet={satirlar.length} bugun={BUGUN} birim={b.tekil} />
      <KisiKartiKatmani kisiId={kisiId} kasalar={kasalar} bugun={BUGUN} />
      <ToplamCubugu adet={satirlar.length} toplamlar={[...(uye.length ? [{ etiket: "Üye borcu", kurus: borcT }, { etiket: "Üye alacağı", kurus: alT }] : []), ...(odenecek.length ? [{ etiket: "Ödenecek", kurus: odT }] : [])]} />
      <Sayfalama yol="/cari" korunan={korunan} s={sayfa} />
    </>
  );
}
