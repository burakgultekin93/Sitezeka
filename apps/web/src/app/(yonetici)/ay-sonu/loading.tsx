export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Ay sonu paketi yükleniyor" className="grid gap-3">
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
      <div className="h-11 w-96 max-w-full animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-[var(--radius-card)] bg-muted" />)}</div>
    </div>
  );
}
