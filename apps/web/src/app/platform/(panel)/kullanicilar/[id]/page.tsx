import { notFound } from "next/navigation";
import { platformKullaniciDetay } from "@/lib/platform/kullanici";

export const dynamic = "force-dynamic";

// PL-K1: en sade detay (eylem formları frontend'de; server action'lar app/platform/kullanici-actions.ts).
export default async function KullaniciDetaySayfasi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const k = await platformKullaniciDetay(id);
  if (!k) notFound();
  return (
    <div className="flex flex-col gap-3 text-sm">
      <h1 className="text-2xl font-semibold tracking-tight">{k.ad}</h1>
      <p>Telefon: {k.telefon ?? "—"} · E-posta: {k.eposta ?? "—"} · Giriş e-postası: {k.girisEposta ?? "—"} · {k.aktif ? "Aktif" : "Pasif"} · Şifre: {k.sifreVar ? (k.sifreDegistirmeli ? "geçici" : "var") : "yok"}</p>
      <ul>{k.roller.map((r) => <li key={r.rolId}>{r.siteAd}: {r.rol}{r.daireKodu ? ` (${r.daireKodu})` : ""}</li>)}</ul>
      <h2 className="font-semibold">Son işlemler</h2>
      <ul>{k.izler.map((i, n) => <li key={n}>{i.zaman.slice(0, 16).replace("T", " ")} · {i.kaynak} · {i.eylem} · {i.neden ?? ""}</li>)}</ul>
    </div>
  );
}
