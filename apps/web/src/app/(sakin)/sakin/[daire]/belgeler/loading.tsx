export default function Yukleniyor() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-muted" />
      <div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-muted" />
    </div>
  );
}
