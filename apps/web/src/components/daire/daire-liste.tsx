"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { DaireDuzenle, type DaireDuzenleVeri } from "@/components/daire/daire-duzenle";
import { DaireEylemPaneli, DaireKarti, type DaireBaglam, type DaireEylem, type DaireSekmeIstegi, type KartKisiBaglantisi } from "@/components/daire/daire-islemleri";
import { ListeFiltreCubugu, type Sekme } from "@/components/liste-ekran/liste-filtre-cubugu";
import type { SeritOzeti } from "@/components/ortak/ust-serit";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { bolumTuruAdi } from "@/lib/birim";
import { tarihBicim } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import type { DaireListeSatiri, EskiKisi } from "@/lib/veri/liste-filtre";
import { Building2 } from "lucide-react";
import { daireKisiGecmisi } from "@/lib/veri/kisi-karti-actions";
import { KisiAdiDugmesi } from "@/components/kisi/kisi-ortak";
import { KisayolCubugu } from "@/components/ortak/kisayol-cubugu";
import { kisayollariUret } from "@/components/daire/daire-kisayollari";
import { useYetki } from "@/components/duzeltme/yetki-baglami";

export interface DaireSatirVeri { satir: DaireListeSatiri; icrada: boolean; duzenle?: DaireDuzenleVeri; /** Aktif maliklerin kişi kimlikleri (ad tıklayınca kişi kartı); sıra satir.malikler ile aynı. */ malikKimlikleri?: string[] }

/**
 * Daireler listesi (istemci): durum sekmeleri, bakiye süzgeci, seçim, satır eylemleri, daire kartı.
 * Süzgeç URL'dedir; veri sunucu sayfasından gelir (sayfa yenilenince güncel). Hesap yok: tutarlar veri katmanından hazır gelir.
 */
const SEKME_BOS: Record<string, { baslik: string; aciklama: string } | undefined> = {
  AKTIF_MALIK: { baslik: "Henüz malik girilmedi", aciklama: "Malik eklemek için listeden bir bölümün kartını açın ve “Düzenle” ile malik ekleyin; ya da Excel'den toplu aktarın." },
  AKTIF_KIRACI: { baslik: "Henüz kiracı girilmedi", aciklama: "Kiracı olan bölümlerde kartı açıp kiracıyı ekleyin. Kiracı yoksa bu sekmenin boş olması normaldir." },
  AKTIF_OTURAN: { baslik: "Henüz oturan girilmedi", aciklama: "Önce bölüm kartından malik (ya da kiracı) ekleyin; oturan kişiler burada listelenir." },
  ESKI_MALIK: { baslik: "Eski malik kaydı yok", aciklama: "Bir bölümün maliki değişince önceki malik burada görünür." },
  ESKI_KIRACI: { baslik: "Eski kiracı kaydı yok", aciklama: "Kiracı ayrılınca önceki kiracı burada görünür." },
};

export function DaireListe({ satirlar, eski, sekmeler, aktifSekme, bakiye, arama, ozetler, filtredeAdet, kasalar, bugun, kartKod, kartSatir, kartDuzenle, kisiId, onizleme, bos, birim, legacyBanner }: {
  satirlar: DaireSatirVeri[]; eski: EskiKisi[] | null; sekmeler: Sekme[]; aktifSekme: string; bakiye: string; arama: string;
  ozetler: SeritOzeti[]; filtredeAdet: number; kasalar: KasaSecenek[]; bugun: string; kartKod: string | null; kartSatir: DaireListeSatiri | null; kartDuzenle?: DaireDuzenleVeri; kisiId: string | null; onizleme: boolean;
  bos: boolean; birim: { tekil: string; kucukTekil: string };
  legacyBanner?: React.ReactNode;
}) {
  const router = useRouter();
  const { izinVar } = useYetki();
  const yol = usePathname();
  const sp = useSearchParams();
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const [eylem, setEylem] = React.useState<{ kod: string; tur: DaireEylem } | null>(null);
  const eskiMi = eski !== null;
  const anahtar = `${aktifSekme}|${bakiye}|${arama}|${sp.get("blok") ?? ""}|${sp.get("yas") ?? ""}|${sp.get("durum") ?? ""}`;
  React.useEffect(() => { setSecili(new Set()); }, [anahtar]);

  const idler = eskiMi ? eski.map((k) => k.kisiId) : satirlar.map((s) => s.satir.id);
  const hepsiSecili = idler.length > 0 && idler.every((i) => secili.has(i));
  const degistir = (id: string) => setSecili((o) => { const y = new Set(o); if (y.has(id)) y.delete(id); else y.add(id); return y; });
  const tumunuDegistir = () => setSecili(hepsiSecili ? new Set() : new Set(idler));

  const baglam: DaireBaglam = { kasalar, bugun, yenile: () => sonraYenile(router) };
  const kartAc = (kod: string, sekme?: DaireSekmeIstegi) => { const p = new URLSearchParams(sp.toString()); p.set("daire", kod); if (sekme) p.set("ds", sekme); else p.delete("ds"); router.push(`${yol}?${p}`, { scroll: false }); };
  const adresGit = (p: URLSearchParams, yaz: "push" | "replace" = "push") => { const q = p.toString(); router[yaz](q ? `${yol}?${q}` : yol, { scroll: false }); };
  const kartKapat = () => { const p = new URLSearchParams(sp.toString()); p.delete("daire"); p.delete("kisi"); p.delete("ds"); adresGit(p, "replace"); };
  const baglanti: KartKisiBaglantisi = {
    kisiAc: (id, karttan) => { const p = new URLSearchParams(sp.toString()); p.set("kisi", id); if (!karttan) p.delete("daire"); adresGit(p); },
    daireAc: (kod, sekme) => { const p = new URLSearchParams(sp.toString()); p.set("daire", kod); p.delete("kisi"); if (sekme) p.set("ds", sekme); else p.delete("ds"); adresGit(p); },
    geriDaire: () => { const p = new URLSearchParams(sp.toString()); p.delete("kisi"); adresGit(p); },
  };
  /** Kiracı kimliği listede yok: tıklanınca bölümün aktif kiracısı çözülür. */
  const kiraciKartiAc = async (kod: string) => {
    const r = await daireKisiGecmisi(kod);
    const k = r.ok ? r.gecmis.kayitlar.find((x) => x.aktif && x.rol === "KIRACI") : undefined;
    if (k) baglanti.kisiAc(k.kisiId, false);
  };
  const eylemSatiri = eylem ? (satirlar.find((s) => s.satir.id === eylem.kod)?.satir ?? null) : null;

  return (
    <>
      <ListeFiltreCubugu
        ozetler={ozetler} aramaYer={`${birim.tekil} no veya kişi ara…`} arama={arama} sekmeler={sekmeler} aktifSekme={aktifSekme} bakiye={bakiye}
        secili={secili.size} seciliTemizle={() => setSecili(new Set())}
        eskiBilgi={eskiMi ? "Bu listede artık bu görevde olmayan kişiler yer alır. Kalan bakiye, kişinin kendi cari hesabındaki tutardır." : undefined}
        islemler={{ ekran: "daireler", secili: [...secili], filtredeAdet, hesapOzetiVar: !eskiMi, adresEtiketi: !eskiMi, bugun }}
      />
      {legacyBanner}
      {bos ? (
        <BosDurum ikon={Building2} baslik={`Henüz ${birim.kucukTekil} eklenmedi`} aciklama="İlk adım bölümleri tanımlamak: Excel listenizi yükleyin ya da kurulum sihirbazını izleyin." eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/kurulum", etiket: "Kurulum sihirbazı" }} />
      ) : (eskiMi ? eski.length === 0 : satirlar.length === 0) && !arama && !bakiye && SEKME_BOS[aktifSekme] ? (
        <BosDurum ikon={Building2} baslik={SEKME_BOS[aktifSekme]!.baslik} aciklama={SEKME_BOS[aktifSekme]!.aciklama} eylem={{ href: yol, etiket: "Tüm kayıtları göster" }} />
      ) : (eskiMi ? eski.length === 0 : satirlar.length === 0) ? (
        <BosDurum ikon={Building2} baslik="Bu süzgece uyan kayıt yok" aciklama="Başka bir sekme seçin ya da bakiye süzgecini temizleyin." eylem={{ href: yol, etiket: "Tüm süzgeçleri temizle" }} />
      ) : eskiMi ? (
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket="Eski malik ve kiracı listesi" ilkSutunSabit>
            <THead><TR className="hover:bg-transparent"><TH className="w-12"><TumSecim hepsi={hepsiSecili} degistir={tumunuDegistir} /></TH><TH>Ad</TH><TH>{birim.tekil}</TH><TH className="hidden sm:table-cell">Görev süresi</TH><TH align="right">Kalan bakiye</TH></TR></THead>
            <TBody>
              {eski.map((k) => (
                <TR key={`${k.kisiId}-${k.daireId}-${k.bitis}`} data-testid="eski-satir" data-secili={secili.has(k.kisiId)}>
                  <TD><input type="checkbox" className="size-5" checked={secili.has(k.kisiId)} onChange={() => degistir(k.kisiId)} aria-label={`${k.ad} kişisini seç`} data-testid="satir-sec" /></TD>
                  <TD className="font-medium"><KisiAdiDugmesi ad={k.ad} onClick={() => baglanti.kisiAc(k.kisiId, false)} testid="eski-kisi-ad" /><span className="block text-xs font-normal text-muted-foreground sm:hidden">{tarihBicim(k.baslangic)} – {tarihBicim(k.bitis)}</span></TD>
                  <TD className="whitespace-nowrap"><button type="button" onClick={() => kartAc(k.daireKodu)} className="-my-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-2 hover:underline">{k.daireKodu}</button></TD>
                  <TD className="hidden whitespace-nowrap tabular-nums sm:table-cell">{tarihBicim(k.baslangic)} – {tarihBicim(k.bitis)}</TD>
                  <TD align="right">{k.kalanBakiyeKurus === undefined ? <span className="text-muted-foreground" title="Bu kişi için ayrı cari hesap yok">—</span> : <Tutar kurus={k.kalanBakiyeKurus} tur={k.kalanBakiyeKurus < 0 ? "alacak" : "borc"} />}</TD>
                </TR>
              ))}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket={`${birim.tekil} listesi`} tabloClassName="[&_td]:px-2 [&_th]:px-2" tabloTestId="daire-tablo">
            <caption className="sr-only">{birim.tekil} listesi</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH className="w-12"><TumSecim hepsi={hepsiSecili} degistir={tumunuDegistir} /></TH>
                <TH>{birim.tekil}</TH>
                <TH className="hidden xl:table-cell">Tür</TH>
                <TH align="right" className="hidden lg:table-cell">m²</TH>
                <TH className="hidden xl:table-cell">Hisse</TH>
                <TH>Malik</TH>
                <TH className="hidden lg:table-cell">Kiracı</TH>
                <TH align="right">Borç</TH>
                <TH align="right" className="hidden lg:table-cell">Yaklaşan / alacak</TH>
                <TH className="w-px"><span className="sr-only">İşlem</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map(({ satir: d, icrada, duzenle, malikKimlikleri }) => {
                const hisseVar = d.arsaPayi > 0;
                return (
                  <TR key={d.id} data-testid="daire-satir" data-daire={d.id} data-borc={d.borcKurus} data-secili={secili.has(d.id)}>
                    <TD><input type="checkbox" form="daire-secim" name="daireler" value={d.id} className="size-5" checked={secili.has(d.id)} onChange={() => degistir(d.id)} aria-label={`${d.id} dairesini seç`} data-testid="daire-sec" /></TD>
                    <TD className="whitespace-nowrap font-semibold">
                      <button type="button" onClick={() => kartAc(d.id)} data-testid="daire-kart-ac" title="Daire kartını aç" className="-my-2 inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">{d.id}</button>
                      {icrada && <Badge tone="warning" className="ml-2" data-testid="icrada-rozet">İcrada</Badge>}
                    </TD>
                    <TD className="hidden xl:table-cell" data-testid="bolum-turu"><Badge tone={d.tur === "KONUT" ? "neutral" : "primary"}>{bolumTuruAdi(d.tur)}</Badge></TD>
                    <TD align="right" className="hidden lg:table-cell" data-testid="daire-m2">{d.m2.toLocaleString("tr-TR")}</TD>
                    <TD className="hidden whitespace-nowrap xl:table-cell" data-testid="daire-hisse">{hisseVar ? `${d.arsaPayi}/${d.arsaPayiPayda}` : (<><span aria-hidden>—</span> <Badge tone="neutral" className="ml-1">girilmedi</Badge></>)}</TD>
                    <TD data-testid="daire-malik" className="max-w-[7rem] md:max-w-[9rem]">
                      <span className="flex min-w-0 flex-wrap gap-x-1 truncate" title={d.malikler.join(", ") || undefined}>{d.malikler.length ? d.malikler.map((ad, i) => malikKimlikleri?.[i] ? <KisiAdiDugmesi key={i} ad={ad + (i < d.malikler.length - 1 ? "," : "")} onClick={() => baglanti.kisiAc(malikKimlikleri[i]!, false)} testid="daire-malik-ad" className="whitespace-nowrap" /> : <span key={i}>{ad}</span>) : <span className="text-muted-foreground">—</span>}</span>
                      {d.kiraci && <span className="block truncate whitespace-nowrap text-xs text-muted-foreground lg:hidden" title={d.kiraci}>kiracı: <button type="button" onClick={() => void kiraciKartiAc(d.id)} className="text-primary hover:underline" data-testid="daire-kiraci-ad-mobil">{d.kiraci}</button></span>}
                    </TD>
                    <TD className="hidden max-w-[8rem] lg:table-cell" data-testid="daire-kiraci">{d.kiraci ? <KisiAdiDugmesi ad={d.kiraci} onClick={() => void kiraciKartiAc(d.id)} testid="daire-kiraci-ad" /> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right" className="whitespace-nowrap" data-testid="daire-borc"><Tutar kurus={d.borcKurus} tur="borc" /></TD>
                    <TD align="right" className="hidden whitespace-nowrap text-xs leading-tight lg:table-cell" data-testid="daire-diger">
                      {d.yaklasanKurus === 0 && d.alacakKurus === 0 ? <span className="text-muted-foreground">—</span> : (<>
                        {d.yaklasanKurus > 0 && <span className="block"><span className="text-muted-foreground">yaklaşan </span><Tutar kurus={d.yaklasanKurus} tur="notr" className="text-xs" /></span>}
                        {d.alacakKurus > 0 && <span className="block"><span className="text-muted-foreground">alacak </span><Tutar kurus={d.alacakKurus} tur="alacak" className="text-xs" /></span>}
                      </>)}
                    </TD>
                    <TD className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-0.5">
                        {duzenle && <DaireDuzenle d={duzenle} />}
                        <KisayolCubugu boyut="satir" etiket={`${d.id} hızlı işlemler`} testid="kisayol-cubugu-satir" ogeler={kisayollariUret({
                          kod: d.id, izinVar, nesne: d.id, testOnek: "eylem",
                          tahsilat: () => setEylem({ kod: d.id, tur: "tahsilat" }), borc: () => setEylem({ kod: d.id, tur: "borc" }), cari: () => setEylem({ kod: d.id, tur: "cari" }),
                          hareketler: true, hareketAria: `${d.id} bakiyesini aç`,
                          kisi: () => { if (malikKimlikleri?.length === 1 && !d.kiraci) baglanti.kisiAc(malikKimlikleri[0]!, false); else kartAc(d.id, "kisiler"); },
                          eskiKisiler: () => kartAc(d.id, "gecmis"),
                        })} />
                        {onizleme && <a href={`/sakin/${encodeURIComponent(d.id)}?onizleme=1`} target="_blank" rel="noopener noreferrer" title="Sakin gözüyle (yeni sekme)" aria-label={`${d.id} dairesini sakin gözüyle aç (yeni sekme)`} className="hidden size-9 items-center justify-center rounded-lg text-primary hover:bg-muted md:inline-flex"><Eye className="size-4" aria-hidden /></a>}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}
      <DaireEylemPaneli satir={eylemSatiri} eylem={eylem?.tur ?? null} kapat={() => setEylem(null)} baglam={baglam} />
      <DaireKarti satir={kartSatir} kod={kartKod} kapat={kartKapat} baglam={baglam} onizleme={onizleme} duzenle={kartDuzenle} kisiId={kisiId} baglanti={baglanti} />
      <form id="daire-secim" method="get" action="/hukuk/adres-etiketi" className="hidden" />
    </>
  );
}

function TumSecim({ hepsi, degistir }: { hepsi: boolean; degistir: () => void }) {
  return <input type="checkbox" className="size-5" checked={hepsi} onChange={degistir} aria-label="Listedeki tümünü seç" data-testid="tumunu-sec" />;
}
