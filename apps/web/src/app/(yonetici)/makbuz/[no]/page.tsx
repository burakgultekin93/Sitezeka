import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { YazdirDugmesi } from "@/components/cari/yazdir-dugmesi";
import { Makbuz } from "@/components/tahsilat/makbuz";
import { makbuzGetir } from "@/lib/veri/tahsilat";

export const dynamic = "force-dynamic";

export default async function MakbuzSayfasi({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ boyut?: string }> }) {
  const { no } = await params;
  const { boyut } = await searchParams;
  let m;
  try { m = await makbuzGetir(decodeURIComponent(no)); } catch { notFound(); }
  const a4 = boyut === "a4";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/tahsilat" className="inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" aria-hidden /> Tahsilat</Link>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Kâğıt boyutu" className="inline-flex rounded-lg bg-muted p-1 text-sm">
            <Link href={`/makbuz/${m.makbuzNo}`} aria-current={!a4 ? "page" : undefined} className={`flex h-9 items-center rounded-md px-3 font-medium ${!a4 ? "bg-card shadow-card" : "text-muted-foreground"}`}>A5</Link>
            <Link href={`/makbuz/${m.makbuzNo}?boyut=a4`} aria-current={a4 ? "page" : undefined} className={`flex h-9 items-center rounded-md px-3 font-medium ${a4 ? "bg-card shadow-card" : "text-muted-foreground"}`}>A4</Link>
          </nav>
          <YazdirDugmesi />
        </div>
      </div>
      <Makbuz m={m} a4={a4} />
    </>
  );
}
