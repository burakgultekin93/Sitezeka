"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Mail, MailX, MessageSquare, Search, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { BosDurum } from "@/components/ortak/bos-durum";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { UstSerit, type SeritOzeti } from "@/components/ortak/ust-serit";
import { ExcelDugmesi } from "@/components/liste/excel-dugmesi";
import { useUrlFiltre } from "@/components/liste-ekran/liste-filtre-cubugu";
import { KisiAdiDugmesi } from "@/components/kisi/kisi-ortak";
import { DaireKarti, type DaireBaglam, type DaireSekmeIstegi, type KartKisiBaglantisi } from "@/components/daire/daire-islemleri";
import type { DaireDuzenleVeri } from "@/components/daire/daire-duzenle";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { Tutar } from "@/components/tutar";
import { tarihBicim } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { YENI_GUNLERI, rolEtiketi, type UyeRol, type UyeSekme } from "@/lib/uyeler";
import { cn } from "@/lib/utils";
import type { DaireListeSatiri } from "@/lib/veri/liste-filtre";
import type { UyeSatiri } from "@/lib/veri/uyeler";
import { EpostaPenceresi } from "./eposta-penceresi";

/** Süzgeçteki TÜM satırların hafif özeti ("süzgeçtekini seç" ve toplu eylemler için). */
export interface UyeOzet { a: string; k: string; d: string; r: UyeRol; ak: boolean }
export interface UyeKart { kisiId: string | null; kod: string | null; satir: DaireListeSatiri | null; duzenle?: DaireDuzenleVeri; kasalar: KasaSecenek[]; onizleme: boolean }

const SMS_ENCOK = 300;
const SEKME_BOS: Partial<Record<UyeSekme, { baslik: string; aciklama: string }>> = {
  AKTIF_MALIK: { baslik: "Aktif malik yok", aciklama: "Malik eklemek için Taşınmaz listesinden bir bölümün kartını açın ya da Excel'den aktarın." },
  AKTIF_KIRACI: { baslik: "Aktif kiracı yok", aciklama: "Kiracısı olan bölümlerde kartı açıp kiracıyı ekleyebilirsiniz. Kiracı yoksa bu listenin boş olması normaldir." },
  ESKI_MALIK: { baslik: "Eski malik kaydı yok", aciklama: "Bir bölümün maliki değişince önceki malik burada görünür." },
  ESKI_KIRACI: { baslik: "Eski kiracı kaydı yok", aciklama: "Kiracı ayrılınca önceki kiracı burada görünür." },
  YENI_MALIK: { baslik: "Bu sürede yeni malik yok", aciklama: "Süreyi uzatarak (180 gün) daha eski girişleri görebilirsiniz." },
  YENI_KIRACI: { baslik: "Bu sürede yeni kiracı yok", aciklama: "Süreyi uzatarak (180 gün) daha eski girişleri görebilirsiniz." },
  BORCLU: { baslik: "Borçlu üye yok", aciklama: "Vadesi gelmiş borcu olan kimse görünmüyor." },
};

export function UyeListe({ satirlar, tumu, sekmeler, aktifSekme, gun, arama, blok, bloklar, ozetler, eylem, izin, excel, bos, kart, bugun }: {
  satirlar: UyeSatiri[]; tumu: UyeOzet[]; sekmeler: { kod: string; ad: string; sayi: number }[]; aktifSekme: UyeSekme; gun: number; arama: string; blok: string; bloklar: string[];
  ozetler: SeritOzeti[]; eylem: "sms" | "eposta" | null; izin: { iletisim: boolean; kisiGorur: boolean }; excel: ListeExcelIstegi; bos: boolean; kart: UyeKart; bugun: string;
}) {
  const router = useRouter();
  const yol = usePathname();
  const sp = useSearchParams();
  const { git, bekliyor } = useUrlFiltre();
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const [epostaAcik, setEpostaAcik] = React.useState(false);
  const [uyari, setUyari] = React.useState<string | null>(null);
  const [q, setQ] = React.useState(arama);
  React.useEffect(() => { setQ(arama); }, [arama]);
  const ilk = React.useRef(true);
  React.useEffect(() => {
    if (ilk.current) { ilk.current = false; return; }
    if (q.trim() === arama) return;
    const t = setTimeout(() => git({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  // Süzgeç değişince seçim temizlenir (görünmeyen satırlara toplu eylem yapılmasın).
  const suzgecAnahtari = `${aktifSekme}|${gun}|${arama}|${blok}`;
  React.useEffect(() => { setSecili(new Set()); setUyari(null); }, [suzgecAnahtari]);

  const sayfaIdleri = satirlar.map((s) => s.anahtar);
  const sayfaHepsi = sayfaIdleri.length > 0 && sayfaIdleri.every((i) => secili.has(i));
  const tumHepsi = tumu.length > 0 && tumu.every((t) => secili.has(t.a));
  const degistir = (a: string) => setSecili((o) => { const y = new Set(o); if (y.has(a)) y.delete(a); else y.add(a); return y; });
  const sayfayiDegistir = () => setSecili((o) => { const y = new Set(o); if (sayfaHepsi) sayfaIdleri.forEach((i) => y.delete(i)); else sayfaIdleri.forEach((i) => y.add(i)); return y; });
  const suzgecTumunu = () => setSecili(tumHepsi ? new Set() : new Set(tumu.map((t) => t.a)));

  const seciliOzet = tumu.filter((t) => secili.has(t.a));
  const aktifSecili = seciliOzet.filter((t) => t.ak);
  const eskiAtlanan = seciliOzet.length - aktifSecili.length;
  const epostaIstekleri = React.useMemo(() => aktifSecili.map((t) => ({ kisiId: t.k, daire: t.d, rol: t.r })), [secili, tumu]); // eslint-disable-line react-hooks/exhaustive-deps

  function topluSms() {
    if (aktifSecili.length === 0) { setUyari("SMS için en az bir aktif malik ya da kiracı seçin. Eski üyelere SMS hazırlanmaz."); return; }
    if (aktifSecili.length > SMS_ENCOK) { setUyari(`Tek seferde en çok ${SMS_ENCOK} kişi seçilebilir.`); return; }
    const alicilar = [...new Set(aktifSecili.map((t) => `${t.k}.${t.r}`))].join(",");
    router.push(`/iletisim?kitle=SECILI&alicilar=${encodeURIComponent(alicilar)}&sekme=yeni`);
  }
  function topluEposta() {
    if (aktifSecili.length === 0) { setUyari("E-posta için en az bir aktif malik ya da kiracı seçin. Eski üyeler için e-posta hazırlanmaz."); return; }
    setUyari(null); setEpostaAcik(true);
  }

  // ---- kartlar (kişi / daire): adres parametreleriyle, Taşınmaz listesindeki kartla aynı bileşen ----
  const adresGit = (p: URLSearchParams, yaz: "push" | "replace" = "push") => { const s = p.toString(); router[yaz](s ? `${yol}?${s}` : yol, { scroll: false }); };
  const baglanti: KartKisiBaglantisi = {
    kisiAc: (id, karttan) => { const p = new URLSearchParams(sp.toString()); p.set("kisi", id); if (!karttan) p.delete("daire"); adresGit(p); },
    daireAc: (kod, sekme?: DaireSekmeIstegi) => { const p = new URLSearchParams(sp.toString()); p.set("daire", kod); p.delete("kisi"); if (sekme) p.set("ds", sekme); else p.delete("ds"); adresGit(p); },
    geriDaire: () => { const p = new URLSearchParams(sp.toString()); p.delete("kisi"); adresGit(p); },
  };
  const kartKapat = () => { const p = new URLSearchParams(sp.toString()); p.delete("daire"); p.delete("kisi"); p.delete("ds"); adresGit(p, "replace"); };
  const baglam: DaireBaglam = { kasalar: kart.kasalar, bugun, yenile: () => sonraYenile(router) };

  const eylemSinif = "inline-flex min-h-11 items-center gap-2";
  const bosSekme = !arama && !blok ? SEKME_BOS[aktifSekme] : undefined;
  const yeniSekme = aktifSekme === "YENI_MALIK" || aktifSekme === "YENI_KIRACI";

  return (
    <>
      {eylem && (
        <p className="mb-3 flex items-start gap-2 rounded-lg bg-primary-soft px-3 py-2.5 text-sm" role="status" data-testid="eylem-bandi">
          {eylem === "sms" ? <MessageSquare className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> : <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />}
          <span>{eylem === "sms" ? "Toplu SMS için listeden kişileri seçin, sonra “Toplu SMS gönder”e basın. Mesajı bir sonraki adımda görüp onaylarsınız." : "Toplu e-posta için listeden kişileri seçin, sonra “Toplu e-posta gönder”e basın. Sistem e-posta göndermez; metni kopyalayıp kendi e-posta programınızdan gönderirsiniz."}</span>
        </p>
      )}
      <div className={cn("transition-opacity", bekliyor && "opacity-70")} aria-busy={bekliyor} data-testid="uye-filtre">
        <UstSerit ozetler={ozetler} className="mb-2" onEk={secili.size > 0 ? (
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary/30 bg-primary-soft py-0.5 pl-2.5 pr-1 text-xs font-semibold text-primary" data-testid="secili-chip">
            {secili.size} seçili
            <button type="button" onClick={() => setSecili(new Set())} aria-label="Seçimi temizle" className="inline-flex size-7 items-center justify-center rounded-full hover:bg-primary/10"><X className="size-3.5" aria-hidden /></button>
          </span>
        ) : undefined}>
          <label className="relative min-w-0 flex-1 sm:max-w-64">
            <span className="sr-only">Üyelerde ara</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad ya da daire ara…" data-testid="liste-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
          </label>
          {bloklar.length > 1 && (
            <label className="flex items-center gap-1.5 text-sm">
              <span className="sr-only">Blok</span>
              <Select value={blok} onChange={(e) => git({ blok: e.target.value || undefined })} data-testid="uye-blok" aria-label="Blok süzgeci" className="h-11 w-32">
                <option value="">Tüm bloklar</option>
                {bloklar.map((b) => <option key={b} value={b}>{b} Blok</option>)}
              </Select>
            </label>
          )}
          <ExcelDugmesi istek={excel} />
        </UstSerit>

        <div className="mb-2 flex gap-1 overflow-x-auto border-b border-border pb-px" role="tablist" aria-label="Üye süzgeci" data-testid="uye-sekmeleri">
          {sekmeler.map((s) => {
            const aktif = s.kod === aktifSekme;
            return (
              <button key={s.kod} type="button" role="tab" aria-selected={aktif} data-testid={`sekme-${s.kod}`} data-sayi={s.sayi} onClick={() => git({ sekme: s.kod === "TUMU" ? undefined : s.kod })}
                className={cn("-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors", aktif ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                {s.ad}<span className={cn("rounded-full px-1.5 py-0.5 text-xs tabular-nums", aktif ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>{s.sayi}</span>
              </button>
            );
          })}
        </div>

        {yeniSekme && (
          <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Yeni sayılma süresi" data-testid="yeni-gun">
            <span className="text-xs font-medium text-muted-foreground">Son:</span>
            {YENI_GUNLERI.map((g) => (
              <button key={g} type="button" aria-pressed={g === gun} data-testid={`yeni-gun-${g}`} onClick={() => git({ gun: g === 90 ? undefined : String(g) })}
                className={cn("inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-medium transition-colors", g === gun ? "border-primary bg-primary-soft text-primary" : "border-border bg-card hover:bg-muted")}>{g} gün</button>
            ))}
            <span className="text-xs text-muted-foreground">içinde göreve başlayanlar</span>
          </div>
        )}
      </div>

      {izin.iletisim && (
        <div className="mb-3 flex flex-wrap items-center gap-2" data-testid="toplu-eylemler" role="group" aria-label="Seçilenlere toplu eylemler">
          <Button type="button" variant={eylem === "sms" ? "default" : "outline"} onClick={topluSms} disabled={secili.size === 0} data-testid="toplu-sms" className={eylemSinif}><MessageSquare aria-hidden /> Toplu SMS gönder</Button>
          {izin.kisiGorur && <Button type="button" variant={eylem === "eposta" ? "default" : "outline"} onClick={topluEposta} disabled={secili.size === 0} data-testid="toplu-eposta" className={eylemSinif}><Mail aria-hidden /> Toplu e-posta gönder</Button>}
          <span className="text-sm text-muted-foreground" data-testid="secim-sayac">{secili.size === 0 ? "Eylem için listeden kişi seçin." : `${secili.size} kişi seçili${eskiAtlanan > 0 ? `, ${eskiAtlanan} eski üye eyleme alınmaz` : ""}.`}</span>
          {sayfaHepsi && !tumHepsi && tumu.length > satirlar.length && <button type="button" onClick={suzgecTumunu} className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-2" data-testid="suzgec-tumunu-sec">Süzgeçteki {tumu.length} kişinin tümünü seç</button>}
          {tumHepsi && tumu.length > satirlar.length && <button type="button" onClick={() => setSecili(new Set())} className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-2">Seçimi kaldır</button>}
          {uyari && <p role="alert" className="w-full rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="toplu-uyari">{uyari}</p>}
        </div>
      )}

      {bos ? (
        <BosDurum ikon={Users} baslik="Henüz üye eklenmedi" aciklama="Malik ve kiracılar Excel listenizden ya da kurulum sihirbazından eklenir." eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/kurulum", etiket: "Kurulum sihirbazı" }} />
      ) : satirlar.length === 0 && bosSekme ? (
        <BosDurum ikon={Users} baslik={bosSekme.baslik} aciklama={bosSekme.aciklama} eylem={{ href: "/uyeler", etiket: "Tüm üyeleri göster" }} />
      ) : satirlar.length === 0 ? (
        <BosDurum ikon={Users} baslik="Bu süzgece uyan üye yok" aciklama="Aramayı ya da blok süzgecini değiştirin." eylem={{ href: "/uyeler", etiket: "Tüm süzgeçleri temizle" }} />
      ) : (
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket="Üye listesi" tabloClassName="[&_td]:px-2 [&_th]:px-2" tabloTestId="uye-tablo">
            <caption className="sr-only">Üye listesi</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH className="w-12"><input type="checkbox" className="size-5" checked={sayfaHepsi} onChange={sayfayiDegistir} aria-label="Sayfadaki tümünü seç" data-testid="tumunu-sec" /></TH>
                <TH>Ad</TH>
                <TH>Rol</TH>
                <TH>Taşınmaz</TH>
                <TH className="hidden md:table-cell">Telefon</TH>
                <TH className="hidden sm:table-cell"><span className="sr-only sm:not-sr-only">E-posta</span></TH>
                <TH align="right">Bakiye</TH>
                <TH className="hidden lg:table-cell">Giriş – çıkış</TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map((s) => (
                <TR key={s.anahtar} data-testid="uye-satir" data-kisi={s.kisiId} data-daire={s.daireKodu} data-rol={s.rol} data-aktif={s.aktif} data-borc={s.borcKurus} data-secili={secili.has(s.anahtar)}>
                  <TD><input type="checkbox" className="size-5" checked={secili.has(s.anahtar)} onChange={() => degistir(s.anahtar)} aria-label={`${s.ad}, ${s.daireKodu}, ${rolEtiketi(s).toLocaleLowerCase("tr-TR")} seç`} data-testid="uye-sec" /></TD>
                  <TD className="max-w-[10rem] font-medium"><KisiAdiDugmesi ad={s.ad} onClick={() => baglanti.kisiAc(s.kisiId, false)} testid="uye-kisi-ad" /></TD>
                  <TD><Badge tone={!s.aktif ? "neutral" : s.rol === "KIRACI" ? "accent" : "primary"} data-testid="uye-rol">{rolEtiketi(s)}</Badge></TD>
                  <TD className="whitespace-nowrap"><button type="button" onClick={() => baglanti.daireAc(s.daireKodu)} data-testid="uye-daire-ac" title="Daire kartını aç" className="-my-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-2 hover:underline">{s.daireKodu}</button></TD>
                  <TD className="hidden whitespace-nowrap tabular-nums md:table-cell" data-testid="uye-telefon">{s.telefon ?? <span className="text-muted-foreground">—</span>}</TD>
                  <TD className="hidden sm:table-cell" data-testid="uye-eposta" data-var={s.epostaVar}>
                    {s.epostaVar ? <Mail className="size-4 text-success-text" role="img" aria-label="E-posta kayıtlı" /> : <MailX className="size-4 text-muted-foreground" role="img" aria-label="E-posta yok" />}
                  </TD>
                  <TD align="right" className="whitespace-nowrap" data-testid="uye-bakiye">
                    {!s.bakiyeVar ? <span className="text-muted-foreground" title="Bu kişi için ayrı cari hesap yok">—</span>
                      : s.borcKurus > 0 ? <Tutar kurus={s.borcKurus} tur="borc" />
                      : s.alacakKurus > 0 ? <Tutar kurus={s.alacakKurus} tur="alacak" /> : <span className="text-muted-foreground">—</span>}
                  </TD>
                  <TD className="hidden whitespace-nowrap tabular-nums lg:table-cell">{tarihBicim(s.baslangic)} – {s.bitis ? tarihBicim(s.bitis) : "devam ediyor"}</TD>
                </TR>
              ))}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}

      {izin.iletisim && izin.kisiGorur && <EpostaPenceresi acik={epostaAcik} kapat={() => setEpostaAcik(false)} istekler={epostaIstekleri} eskiAtlanan={eskiAtlanan} />}
      <DaireKarti satir={kart.satir} kod={kart.kod} kapat={kartKapat} baglam={baglam} onizleme={kart.onizleme} duzenle={kart.duzenle} kisiId={kart.kisiId} baglanti={baglanti} />
    </>
  );
}
