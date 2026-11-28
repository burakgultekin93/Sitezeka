export default function Yukleniyor() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-48 animate-pulse rounded-[var(--radius-card)] bg-muted" />
      <div className="h-32 animate-pulse rounded-[var(--radius-card)] bg-muted" />
    </div>
  );
}
