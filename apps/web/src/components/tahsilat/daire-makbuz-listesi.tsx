"use client";
// DZ-2: bir bağımsız bölümün son makbuzları + her satırda ✏️ Düzenle ve 🗑 Sil (DZ-1 bileşenleri; yetki `kayit.iptal`, iki bileşen kendi içinde denetler).
// Daire kartının ve kişi kartının "Tahsilat" sekmesinde AYNI bileşen kullanılır. Yalnız gösterim: düzenleme/silme mevcut sunucu işlemleridir.
import * as React from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Badge } from "@/components/ui/badge";
import { Tutar } from "@/components/tutar";
import { DuzenleDugmesi } from "@/components/duzenle/duzenle-dugmesi";
import { TahsilatDuzenleFormu, type DuzenleDaire } from "@/components/duzenle/tahsilat-duzenle-formu";
import { SilDugmesi } from "@/components/silme/sil-dugmesi";
import { paraBicim, tarihBicim } from "@/lib/format";
import { makbuzListesi } from "@/lib/veri/tahsilat-actions";
import type { MakbuzOzet } from "@/lib/veri/tahsilat";

/** Bu dairenin makbuzları (yeniden eskiye). `anahtar` değişince yeniden okunur. */
export function useDaireMakbuzlari(kod: string, anahtar: number) {
  const [liste, setListe] = React.useState<MakbuzOzet[] | null>(null);
  React.useEffect(() => {
    let iptal = false;
    makbuzListesi(500).then((r) => { if (!iptal) setListe(r.ok ? r.makbuzlar.filter((m) => m.daireKod === kod) : []); });
    return () => { iptal = true; };
  }, [kod, anahtar]);
  return liste;
}

export function MakbuzSatirEylemleri({ m, bugun, daireler, degisti, testOnek = "kart-makbuz" }: { m: MakbuzOzet; bugun: string; daireler?: DuzenleDaire[]; degisti?: () => void; testOnek?: string }) {
  if (m.durum !== "AKTIF") return null;
  const ozet = `${m.daireKod} · ${m.makbuzNo} · ${paraBicim(m.tutarKurus)}`;
  return (
    <span className="inline-flex items-center max-sm:max-w-[6rem] max-sm:flex-wrap max-sm:justify-end" data-testid={`${testOnek}-eylemler`}>
      <DuzenleDugmesi ozet={ozet} testid={`${testOnek}-duzenle`} baslik="Tahsilatı düzenle">
        {({ kapat }) => <TahsilatDuzenleFormu m={m} daireler={daireler ?? [{ kod: m.daireKod }]} bugun={bugun} kapat={kapat} bitti={degisti} />}
      </DuzenleDugmesi>
      <SilDugmesi tur="TAHSILAT" id={m.odemeId} ozet={ozet} testid={`${testOnek}-sil`} kaliciYok bitti={degisti}
        etki="Ödeme geri alınır ve borç yeniden yazılır; ters fiş kesilir. Makbuz silinmez, “İPTAL” damgasıyla kalır." />
    </span>
  );
}

export function DaireMakbuzListesi({ daireKod, anahtar, bugun, degisti }: { daireKod: string; anahtar: number; bugun: string; degisti: () => void }) {
  const makbuzlar = useDaireMakbuzlari(daireKod, anahtar);
  return (
    <section aria-label="Son makbuzlar" data-testid="daire-makbuzlari">
      <h3 className="mb-2 text-sm font-semibold">Bu bölümün son makbuzları</h3>
      {makbuzlar === null ? <div className="h-16 animate-pulse rounded-lg bg-muted" aria-busy="true" /> : makbuzlar.length === 0 ? (
        <BosDurum kucuk ikon={Receipt} baslik="Bu daire için henüz makbuz kesilmedi" aciklama="Tahsilat işlediğinizde makbuz burada listelenir." />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {makbuzlar.slice(0, 6).map((m) => (
            <li key={m.makbuzNo} data-testid="daire-makbuz" data-no={m.makbuzNo} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1 text-sm">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2"><Link href={`/makbuz/${m.makbuzNo}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">{m.makbuzNo}</Link><span className="text-muted-foreground">{tarihBicim(m.tarih)}</span>{m.durum === "IPTAL" && <Badge tone="warning">İptal</Badge>}</span>
              <span className="inline-flex items-center gap-1">
                <Tutar kurus={m.tutarKurus} tur="notr" className={m.durum === "IPTAL" ? "text-muted-foreground line-through" : undefined} />
                <MakbuzSatirEylemleri m={m} bugun={bugun} degisti={degisti} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
