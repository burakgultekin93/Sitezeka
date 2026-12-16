"use client";
import { paraBicim } from "@/lib/format";
import type { BorcYazisi } from "@/lib/veri/bildirim-sablon";
import { YazdirKagidi, type SiteBasligi } from "./yazdir-kagidi";

/** Borç durumu bilgilendirme yazısı (yazdır / PDF olarak kaydet). Veri borcBildirimOnizle().yazi; burada hesap yok. İhtar DEĞİLDİR. */
export function YazdirBorcYazisi({ site, yazi, oto }: { site: SiteBasligi; yazi: BorcYazisi; oto: "yazdir" | "pdf" | null }) {
  return (
    <YazdirKagidi site={site} baslik={yazi.baslik} altBaslik={`${yazi.daireKodu} numaralı bağımsız bölüm`} tarih={yazi.tarih} oto={oto} hazir>
      <p className="mb-3 rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700" data-testid="yazdir-ust-not">{yazi.ustNot}</p>
      <div className="grid gap-3 text-[13px] leading-relaxed" data-testid="yazdir-borc-yazisi">
        <p>{yazi.paragraflar[0]}</p>
        <p>{yazi.paragraflar[1]}</p>
        {yazi.satirlar.length > 0 && (
          <table className="w-full border-collapse text-[12px]" data-testid="yazdir-borc-tablo">
            <thead><tr className="border-b-2 border-zinc-400"><th scope="col" className="px-2 py-1.5 text-left text-xs font-semibold">Dönem</th><th scope="col" className="px-2 py-1.5 text-left text-xs font-semibold">Kalem</th><th scope="col" className="px-2 py-1.5 text-left text-xs font-semibold">Vade</th><th scope="col" className="px-2 py-1.5 text-right text-xs font-semibold">Kalan</th></tr></thead>
            <tbody>{yazi.satirlar.map((s, i) => <tr key={i} className="border-b border-zinc-200 [break-inside:avoid]"><td className="px-2 py-1">{s.donemMetni}</td><td className="px-2 py-1">{s.kalemMetni}</td><td className="whitespace-nowrap px-2 py-1 tabular-nums">{s.vadeMetni}</td><td className="px-2 py-1 text-right tabular-nums">{paraBicim(s.kalanKurus)}</td></tr>)}</tbody>
            <tfoot><tr className="border-t-2 border-zinc-400 font-semibold"><td className="px-2 py-1.5" colSpan={3}>Toplam</td><td className="px-2 py-1.5 text-right tabular-nums" data-testid="yazdir-borc-toplam">{paraBicim(yazi.toplamKurus)}</td></tr></tfoot>
          </table>
        )}
        <p>{yazi.paragraflar[2]}</p>
        <p data-testid="yazdir-iban">{yazi.paragraflar[3]}</p>
        <p className="text-xs text-zinc-600">{yazi.ustNot}</p>
      </div>
    </YazdirKagidi>
  );
}
