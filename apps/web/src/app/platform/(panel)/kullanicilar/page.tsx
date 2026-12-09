import Link from "next/link";
import { platformKullaniciListesi } from "@/lib/platform/kullanici";

export const dynamic = "force-dynamic";

// PL-K1: en sade liste (frontend ayrıca güzelleştirecek). Kişisel veri tam görünür (Burak kararı, 2026-12-09).
export default async function KullaniciListesiSayfasi({ searchParams }: { searchParams: Promise<{ ara?: string }> }) {
  const { ara } = await searchParams;
  const l = await platformKullaniciListesi({ ara });
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Kullanıcılar <span className="text-base font-normal text-muted-foreground" data-testid="kullanici-sayisi">({l.length})</span></h1>
      <form method="get" className="flex gap-2"><input name="ara" defaultValue={ara ?? ""} placeholder="Ad, telefon, e-posta" className="rounded-md border px-3 py-2 text-sm" /><button type="submit" className="rounded-md border px-3 py-2 text-sm">Ara</button></form>
      <ul className="flex flex-col gap-2">
        {l.map((k) => (
          <li key={k.id} className="rounded-md border p-3 text-sm">
            <Link href={`/platform/kullanicilar/${k.id}`} className="font-medium underline">{k.ad}</Link> · {k.telefon ?? "—"} · {k.girisEposta ?? k.eposta ?? "—"} · {k.aktif ? "aktif" : "pasif"}
            <div className="text-muted-foreground">{k.roller.map((r) => `${r.siteAd}: ${r.rol}`).join(" · ") || "Rolü yok"}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
