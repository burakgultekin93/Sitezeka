export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Genel kurul yükleniyor" className="grid gap-3">
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
      <div className="h-56 animate-pulse rounded-[var(--radius-card)] bg-muted" />
      <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-muted" />
    </div>
  );
}
