export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Cari hesaplar yükleniyor" className="grid gap-3">
      <div className="h-8 w-56 animate-pulse rounded bg-muted" />
      <div className="h-10 w-80 animate-pulse rounded-lg bg-muted" />
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}
    </div>
  );
}
