import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";

export function SayfaBasligi({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{baslik}</h1>
          <YardimDugmesi />
        </div>
        {aciklama && <p className="mt-1 text-sm text-muted-foreground">{aciklama}</p>}
      </div>
      {children}
    </div>
  );
}
