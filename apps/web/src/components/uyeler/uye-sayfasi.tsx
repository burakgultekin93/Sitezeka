// UY-1: Üye listesi sayfa gövdesi (sunucu). /uyeler, /uyeler/toplu-sms ve /uyeler/toplu-eposta aynı gövdeyi kullanır.
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { HataDurumu } from "@/components/ortak/hata-durumu";
import { Sayfalama } from "@/components/liste/liste-cubugu";
import type { SeritOzeti } from "@/components/ortak/ust-serit";
import { UyeListe, type UyeOzet } from "@/components/uyeler/uye-liste";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { listeDurumu, sayfala } from "@/lib/liste";
import { aramaEslesir } from "@/lib/arama-normal";
import { kodNorm } from "@/lib/daire-kod";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol, izinMesaji } from "@/lib/yetki";
import { UYE_SEKMELERI, UYE_SEKME_ADI, rolEtiketi, sekmeUyar, uyeSekmeMi, yeniGunCoz, type UyeSekme } from "@/lib/uyeler";
import { BUGUN, daireleriGetir } from "@/lib/veri/daireler";
import { daireListesiGetir } from "@/lib/veri/liste-filtre";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { uyeListesiGetir } from "@/lib/veri/uyeler";

export type UyeSP = { sekme?: string; gun?: string; blok?: string; q?: string; sayfa?: string; adet?: string; daire?: string; kisi?: string };

export async function UyeSayfasi({ sp, yol, eylem }: { sp: UyeSP; yol: string; eylem: "sms" | "eposta" | null }) {
  const baslik = <SayfaBasligi baslik="Üye listesi" kompakt aciklama="Malik, kiracı ve eski üyeler tek listede. Bir adı tıklayınca kişi kartı, bir daireyi tıklayınca daire kartı açılır." />;
  const b = await aktifBaglam();
  if (!(await izinKontrol(b, "okuma.kisi"))) {
    return <>{baslik}<HataDurumu ne="Bu sayfayı açma yetkiniz yok" neden="Üye listesi kişi bilgilerini içerir; görmek için kişi bilgilerini görme yetkisi gerekir." yapilacak="Site yöneticinizden yetki isteyin." /></>;
  }
  const iletisim = await izinKontrol(b, "iletisim.gonder");
  const ld = listeDurumu(sp);
  const sekme: UyeSekme = uyeSekmeMi(sp.sekme) ? sp.sekme : "TUMU";
  const gun = yeniGunCoz(sp.gun);
  const { satirlar, bloklar } = await uyeListesiGetir({ kisiGorur: true });
  const blok = bloklar.find((x) => x === sp.blok) ?? "";

  const temel = satirlar.filter((s) => (!blok || s.blok === blok) && (!ld.q || aramaEslesir([s.ad, s.daireKodu, s.telefon], ld.q)));
  const sekmeler = UYE_SEKMELERI.map((kod) => ({ kod, ad: UYE_SEKME_ADI[kod], sayi: temel.filter((s) => sekmeUyar(s, kod, BUGUN, gun)).length }));
  const filtreli = temel.filter((s) => sekmeUyar(s, sekme, BUGUN, gun));
  const sayfa = sayfala(filtreli, ld);
  const tumu: UyeOzet[] = filtreli.map((s) => ({ a: s.anahtar, k: s.kisiId, d: s.daireKodu, r: s.rol, ak: s.aktif }));

  const ozetler: SeritOzeti[] = [
    { etiket: "Gösterilen", deger: String(filtreli.length), ipucu: "Süzgece uyan satır sayısı (aynı kişi birden çok dairede ise her rol ayrı satırdır)" },
    { etiket: "Borçlu", deger: String(filtreli.filter((s) => s.borcKurus > 0).length), ton: filtreli.some((s) => s.borcKurus > 0) ? "uyari" : "notr", ipucu: "Vadesi gelmiş borcu olan satır sayısı" },
  ];
  const excel: ListeExcelIstegi = {
    baslik: `Üye listesi — ${UYE_SEKME_ADI[sekme]}`, dosya: `uyeler-${sekme.toLowerCase()}`,
    notlar: [`Hesap tarihi: ${BUGUN.split("-").reverse().join(".")}`, "Bakiye = vadesi gelmiş borç. Eski üyelerde kişinin cari hesabındaki kalan tutardır."],
    sutunlar: [{ ad: "Ad", tur: "METIN" }, { ad: "Rol", tur: "METIN" }, { ad: "Taşınmaz", tur: "METIN" }, { ad: "Telefon", tur: "METIN" }, { ad: "E-posta kayıtlı", tur: "METIN" }, { ad: "Bakiye (borç)", tur: "TUTAR" }, { ad: "Giriş", tur: "TARIH" }, { ad: "Çıkış", tur: "TARIH" }],
    satirlar: filtreli.map((s) => [s.ad, rolEtiketi(s), s.daireKodu, s.telefon, s.epostaVar ? "Evet" : "Hayır", s.bakiyeVar ? s.borcKurus : null, s.baslangic, s.bitis]),
  };

  // Kartlar (Taşınmaz listesindeki ile aynı bileşen)
  const tumDaireler = await daireleriGetir();
  const kartKod = sp.daire && tumDaireler.some((d) => d.id === kodNorm(sp.daire!)) ? kodNorm(sp.daire) : null;
  const kartSatir = kartKod ? ((await daireListesiGetir({ ids: [kartKod] }, { kisiGorur: true })).satirlar[0] ?? null) : null;
  const kd = kartKod ? tumDaireler.find((d) => d.id === kartKod) : undefined;
  const duzenleyebilir = (await izinMesaji("daire.duzenle")) === null;
  const duzenle = duzenleyebilir && kd ? { daireId: kd.dbId, kod: kd.id, m2: kd.m2, arsaPayi: kd.arsaPayi > 0 ? kd.arsaPayi : null, arsaPayiPayda: kd.arsaPayi > 0 ? kd.arsaPayiPayda : null, malikler: kd.malikler, kiraci: kd.kiraci, kiraciBaslangic: kd.kiraciBaslangic, malikBaslangic: kd.malikBaslangic, malikListesi: kd.malikListesi, bugun: BUGUN } : undefined;
  const kisiId = sp.kisi && /^[\w-]{1,64}$/.test(sp.kisi) ? sp.kisi : null;
  const kasalar = (await kasaHesaplari()).hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }));
  const onizleme = (await izinMesaji("okuma.mali")) === null;

  const korunan = { sekme: sekme === "TUMU" ? undefined : sekme, gun: sp.gun, blok: blok || undefined, q: ld.q || undefined, adet: sp.adet };
  return (
    <>
      {baslik}
      <UyeListe
        satirlar={sayfa.satirlar} tumu={tumu} sekmeler={sekmeler} aktifSekme={sekme} gun={gun} arama={ld.q} blok={blok} bloklar={bloklar} ozetler={ozetler}
        eylem={eylem} izin={{ iletisim, kisiGorur: true }} excel={excel} bos={satirlar.length === 0} bugun={BUGUN}
        kart={{ kisiId, kod: kartKod, satir: kartSatir, duzenle, kasalar, onizleme }}
      />
      <Sayfalama yol={yol} korunan={korunan} s={sayfa} />
    </>
  );
}
