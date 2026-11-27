export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Banka hareketleri eşleştiriliyor" className="grid gap-3">
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
      <div className="h-28 animate-pulse rounded-[var(--radius-card)] bg-muted" />
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-[var(--radius-card)] bg-muted" />)}
      <p className="text-sm text-muted-foreground">Satırlar eşleştiriliyor…</p>
    </div>
  );
}
