export default function Yukleniyor() {
  return (
    <div role="status" aria-label="Borçlandırma ekranı yükleniyor" className="grid gap-3">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-10 w-96 max-w-full animate-pulse rounded-lg bg-muted" />
      <div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-muted" />
    </div>
  );
}
