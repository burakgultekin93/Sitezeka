import { HukukTaslakSeridi } from "@/components/ortak/taslak-seridi";
import { Gavel } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BosDurum } from "@/components/bos-durum";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { AvukatYonetimi, IcraDosyaFormu } from "@/components/hukuk/icra-formlari";
import { icraDosyalariGetir } from "@/lib/veri/icra-actions";
import { birimEtiketi } from "@/lib/birim";
import { BUGUN, daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { yetkiMesaji } from "@/lib/oturum";
import { tarihBicim } from "@/lib/format";
import type { IcraDurumu } from "@/lib/veri/icra";

export const dynamic = "force-dynamic";
const DURUM: Record<IcraDurumu, { ad: string; tone: "warning" | "neutral" | "success" }> = { ACIK: { ad: "Açık", tone: "warning" }, KAPANDI: { ad: "Kapandı", tone: "success" }, IPTAL: { ad: "İptal", tone: "neutral" } };

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ avukat?: string; durum?: string; q?: string }> }) {  const b = birimEtiketi(await siteGetir());

  const sp = await searchParams;
  const durum = (["ACIK", "KAPANDI", "IPTAL"] as const).find((d) => d === sp.durum);
  const q = sp.q?.trim() || undefined;
  const r = await icraDosyalariGetir({ avukatId: sp.avukat || undefined, durum, arama: q });
  const yazabilir = (await yetkiMesaji(["YONETICI"])) === null;
  const filtreli = !!(sp.avukat || durum || q);
  return (
    <>
      <SayfaBasligi baslik="İcra dosyaları" aciklama="İcra takibine giden dosyalar, avukatları ve kalan borçları. Kalan borç her gün borç kayıtlarından yeniden hesaplanır.">
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/hukuk" variant="outline">← Hukuk işlemleri</LinkButton>
          {r.ok && yazabilir && <AvukatYonetimi avukatlar={r.avukatlar} />}
          {r.ok && yazabilir && <IcraDosyaFormu avukatlar={r.avukatlar} daireler={(await daireleriGetir()).map((d) => ({ kod: d.id, malik: d.malikler.join("; ") || d.sakin, kiraci: d.kiraci }))} bugun={BUGUN} />}
        </div>
      </SayfaBasligi>
      <HukukTaslakSeridi />
      {!r.ok ? (
        <p role="alert" data-testid="icra-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{r.hata}</p>
      ) : (
        <>
          {!yazabilir && <p role="note" className="mb-4 text-sm text-muted-foreground">Bu ekranı yalnızca görüntüleyebilirsiniz; dosya ekleme ve düzenleme yöneticiye aittir.</p>}
          <section aria-label="Özet" className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="icra-ozet">
            <Card className="p-4"><p className="text-sm text-muted-foreground">Açık dosya</p><p className="mt-1 text-2xl font-semibold tabular-nums" data-testid="icra-acik-adet">{r.liste.toplamlar.acikDosyaSayisi}</p></Card>
            <Card className="p-4"><p className="text-sm text-muted-foreground">Toplam kalan borç</p><p className="mt-1 text-2xl" data-testid="icra-kalan-toplam"><Tutar kurus={r.liste.toplamlar.kalanKurus} tur="borc" className="text-2xl font-semibold" /></p></Card>
            {r.liste.toplamlar.avukatBazli.map((a) => (
              <Card key={a.avukatId ?? "atanmadi"} className="p-4" data-testid="icra-avukat-ozet" data-avukat={a.avukatAd}>
                <p className="text-sm text-muted-foreground">{a.avukatAd} · {a.acikDosyaSayisi} dosya</p>
                <p className="mt-1 text-xl"><Tutar kurus={a.kalanKurus} tur="borc" className="text-xl font-semibold" /></p>
                <p className="text-xs text-muted-foreground">kalan borç</p>
              </Card>
            ))}
          </section>
          <form method="get" action="/hukuk/icra-dosyalari" role="search" className="mb-4 flex flex-wrap items-end gap-2 print:hidden">
            <label className="grid gap-1 text-sm font-medium">Avukat
              <Select name="avukat" defaultValue={sp.avukat ?? ""} data-testid="icra-avukat-filtre" className="min-w-44"><option value="">Tümü</option><option value="ATANMADI">Atanmadı</option>{r.avukatlar.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}</Select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Durum
              <Select name="durum" defaultValue={durum ?? ""} data-testid="icra-durum-filtre"><option value="">Tümü</option><option value="ACIK">Açık</option><option value="KAPANDI">Kapandı</option><option value="IPTAL">İptal</option></Select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Ara
              <input name="q" defaultValue={q ?? ""} placeholder={`${b.tekil} (B-3), malik adı ya da dosya no`} data-testid="icra-ara" className="h-11 rounded-lg border border-border bg-card px-3 text-sm" />
            </label>
            <Button type="submit" data-testid="icra-filtrele">Filtrele</Button>
            {filtreli && <LinkButton href="/hukuk/icra-dosyalari" variant="ghost">Temizle</LinkButton>}
          </form>
          {r.liste.satirlar.length === 0 ? (
            filtreli
              ? <BosDurum ikon={Gavel} baslik="Bu filtreye uyan dosya yok" aciklama="Filtreyi değiştirin ya da temizleyin." eylem={{ href: "/hukuk/icra-dosyalari", etiket: "Filtreyi temizle" }} />
              : <BosDurum ikon={Gavel} baslik="Henüz icra dosyası yok" aciklama={`Avukata verdiğiniz dosyaları buraya kaydederek kalan borcu izleyin. Önce borçlu ${b.kucukCogul} Hukuk işlemleri ekranında görebilirsiniz.`} eylem={{ href: "/hukuk", etiket: "Hukuk işlemleri" }} />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <caption className="sr-only">İcra dosyaları</caption>
                <THead><TR className="hover:bg-transparent"><TH>{b.tekil}</TH><TH>Dosya no</TH><TH className="hidden md:table-cell">Malik</TH><TH>Avukat</TH><TH className="hidden lg:table-cell">Açılış</TH><TH>Durum</TH><TH align="right" className="hidden lg:table-cell">Takip tutarı</TH><TH align="right">Kalan borç</TH>{yazabilir && <TH className="w-28"><span className="sr-only">İşlem</span></TH>}</TR></THead>
                <TBody>
                  {r.liste.satirlar.map((s) => (
                    <TR key={s.id} data-testid="icra-satir" data-daire={s.daireKod}>
                      <TD className="font-semibold whitespace-nowrap">{s.daireKod}</TD>
                      <TD className="whitespace-nowrap">{s.dosyaNo}</TD>
                      <TD className="hidden md:table-cell">{s.malikAd}</TD>
                      <TD>{s.avukatAd}</TD>
                      <TD className="hidden whitespace-nowrap lg:table-cell">{tarihBicim(s.acilis)}</TD>
                      <TD><Badge tone={DURUM[s.durum].tone}>{DURUM[s.durum].ad}</Badge></TD>
                      <TD align="right" className="hidden lg:table-cell"><Tutar kurus={s.takipKurus} tur="notr" /></TD>
                      <TD align="right"><Tutar kurus={s.kalanKurus} tur="borc" /></TD>
                      {yazabilir && <TD>{s.durum === "ACIK" && <IcraDosyaFormu satir={s} avukatlar={r.avukatlar} daireler={[]} bugun={BUGUN} />}</TD>}
                    </TR>
                  ))}
                </TBody>
              </Table>
            </Card>
          )}
          <p className="mt-3 text-xs text-muted-foreground" data-testid="icra-notu">{r.liste.notu} Hesap tarihi: {tarihBicim(r.liste.hesapTarihi)}.</p>
        </>
      )}
    </>
  );
}
