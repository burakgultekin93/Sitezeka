"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Wallet } from "lucide-react";
import { KisayolCubugu } from "@/components/ortak/kisayol-cubugu";
import { kisayollariUret } from "@/components/daire/daire-kisayollari";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { Card } from "@/components/ui/card";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { DaireKarti, type DaireBaglam, type DaireSekmeIstegi, type KartKisiBaglantisi } from "@/components/daire/daire-islemleri";
import type { DaireDuzenleVeri } from "@/components/daire/daire-duzenle";
import { ListeFiltreCubugu } from "@/components/liste-ekran/liste-filtre-cubugu";
import type { SeritOzeti } from "@/components/ortak/ust-serit";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { sonraYenile } from "@/lib/istemci-yenile";
import type { DaireListeSatiri } from "@/lib/veri/liste-filtre";

/**
 * Bakiyeler listesi: tüm bölümler, Borç (vadesi gelmiş) / Yaklaşan / Avans sütunları, en borçlu üstte.
 * Satıra tıklayınca Daireler ekranındaki AYNI daire kartı açılır (?daire=). Süzgeçler URL'dedir; tutarlar veri katmanından hazır gelir (burada hesap yok).
 */
export function BakiyeListe({ satirlar, ozetler, filtredeAdet, arama, bakiye, kasalar, bugun, kartKod, kartSatir, kartDuzenle, kisiId, onizleme, bos, birim }: {
  satirlar: DaireListeSatiri[]; ozetler: SeritOzeti[]; filtredeAdet: number; arama: string; bakiye: string; kasalar: KasaSecenek[]; bugun: string;
  kartKod: string | null; kartSatir: DaireListeSatiri | null; kartDuzenle?: DaireDuzenleVeri; kisiId: string | null; onizleme: boolean; bos: boolean; birim: { tekil: string; kucukTekil: string };
}) {
  const router = useRouter();
  const { izinVar } = useYetki();
  const yol = usePathname();
  const sp = useSearchParams();
  const baglam: DaireBaglam = { kasalar, bugun, yenile: () => sonraYenile(router) };
  const adresGit = (p: URLSearchParams, yaz: "push" | "replace" = "push") => { const q = p.toString(); router[yaz](q ? `${yol}?${q}` : yol, { scroll: false }); };
  const kartAc = (kod: string, sekme?: DaireSekmeIstegi) => { const p = new URLSearchParams(sp.toString()); p.set("daire", kod); p.delete("kisi"); if (sekme) p.set("ds", sekme); else p.delete("ds"); adresGit(p); };
  const kartKapat = () => { const p = new URLSearchParams(sp.toString()); p.delete("daire"); p.delete("kisi"); p.delete("ds"); adresGit(p, "replace"); };
  const baglanti: KartKisiBaglantisi = {
    kisiAc: (id, karttan) => { const p = new URLSearchParams(sp.toString()); p.set("kisi", id); if (!karttan) p.delete("daire"); adresGit(p); },
    daireAc: kartAc,
    geriDaire: () => { const p = new URLSearchParams(sp.toString()); p.delete("kisi"); adresGit(p); },
  };
  return (
    <>
      <ListeFiltreCubugu
        ozetler={ozetler} aramaYer={`${birim.tekil} no veya kişi ara…`} arama={arama} sekmeler={[]} aktifSekme="TUMU" bakiye={bakiye}
        secili={0} seciliTemizle={() => {}}
        islemler={{ ekran: "daireler", secili: [], filtredeAdet, hesapOzetiVar: false, adresEtiketi: false, bugun }}
      />
      {bos ? (
        <BosDurum ikon={Wallet} baslik={`Henüz ${birim.kucukTekil} eklenmedi`} aciklama="Bakiyeleri görmek için önce bölümleri tanımlayın: Excel listenizi yükleyin ya da kurulum sihirbazını izleyin." eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/kurulum", etiket: "Kurulum sihirbazı" }} />
      ) : satirlar.length === 0 ? (
        <BosDurum ikon={Wallet} baslik="Bu süzgece uyan kayıt yok" aciklama="Bakiye süzgecini ya da aramayı temizleyin." eylem={{ href: yol, etiket: "Tüm süzgeçleri temizle" }} />
      ) : (
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket="Bakiye listesi" tabloTestId="bakiye-tablo">
            <caption className="sr-only">{birim.tekil} bakiyeleri, en borçlu üstte</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH>{birim.tekil}</TH>
                <TH className="hidden sm:table-cell">Malik</TH>
                <TH align="right">Borç</TH>
                <TH align="right" className="hidden md:table-cell">Yaklaşan</TH>
                <TH align="right" className="hidden md:table-cell">Avans</TH>
                <TH className="w-px"><span className="sr-only">Hızlı işlemler</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map((d) => (
                <TR key={d.id} data-testid="bakiye-satir" data-daire={d.id} data-borc={d.borcKurus} data-yaklasan={d.yaklasanKurus} data-avans={d.alacakKurus} className="cursor-pointer" onClick={() => kartAc(d.id)}>
                  <TD className="whitespace-nowrap font-semibold">
                    <button type="button" onClick={(e) => { e.stopPropagation(); kartAc(d.id); }} data-testid="bakiye-kart-ac" title="Daire kartını aç" aria-label={`${d.id} kartını aç`} className="-my-2 inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">{d.id}</button>
                    <span className="block max-w-[11rem] truncate text-xs font-normal text-muted-foreground sm:hidden">{d.malikler.join(", ") || "—"}</span>
                  </TD>
                  <TD className="hidden max-w-[14rem] truncate sm:table-cell" title={d.malikler.join(", ") || undefined}>{d.malikler.length ? d.malikler.join(", ") : <span className="text-muted-foreground">—</span>}{d.kiraci && <span className="block truncate text-xs text-muted-foreground">kiracı: {d.kiraci}</span>}</TD>
                  <TD align="right" className="whitespace-nowrap" data-testid="bakiye-borc"><Tutar kurus={d.borcKurus} tur="borc" /></TD>
                  <TD align="right" className="hidden whitespace-nowrap md:table-cell"><Tutar kurus={d.yaklasanKurus} tur="notr" /></TD>
                  <TD align="right" className="hidden whitespace-nowrap md:table-cell"><Tutar kurus={d.alacakKurus} tur="alacak" /></TD>
                  <TD className="whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end">
                      <KisayolCubugu boyut="satir" etiket={`${d.id} hızlı işlemler`} testid="kisayol-cubugu-satir" ogeler={kisayollariUret({
                        kod: d.id, izinVar, nesne: d.id, testOnek: "bakiye-kisayol",
                        tahsilat: () => kartAc(d.id, "tahsilat"), borc: () => kartAc(d.id, "borc"), cari: () => kartAc(d.id, "cari"), hareketler: true,
                        kisi: () => kartAc(d.id, "kisiler"), eskiKisiler: () => kartAc(d.id, "gecmis"),
                      })} />
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}
      <DaireKarti satir={kartSatir} kod={kartKod} kapat={kartKapat} baglam={baglam} onizleme={onizleme} duzenle={kartDuzenle} kisiId={kisiId} baglanti={baglanti} />
    </>
  );
}
