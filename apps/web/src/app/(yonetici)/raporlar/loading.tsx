export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Raporlar yükleniyor" className="grid gap-3">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />)}</div>
    </div>
  );
}
