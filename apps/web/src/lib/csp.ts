// İçerik Güvenliği Politikası (EDGE-GÜVENLİ). Betikler istek başına nonce ile yetkilenir ('strict-dynamic'); 'unsafe-inline' YALNIZ stilde
// (React stil öznitelikleri + Recharts). Tema betiği (layout) ve Next'in kendi satır içi betikleri aynı nonce'u taşır.
export function cspUret(nonce: string, gelistirme: boolean): string {
  const d = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${gelistirme ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${gelistirme ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
    "manifest-src 'self'",
    "media-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return d.join("; ");
}
export const nonceUret = (): string => btoa(crypto.randomUUID());
