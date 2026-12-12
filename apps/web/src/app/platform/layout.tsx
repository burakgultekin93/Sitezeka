import type { ReactNode } from "react";

export const metadata = { title: "Platform", robots: { index: false, follow: false, nocache: true } };

// B6: /platform kendi sade düzeni (yönetici kabuğu/menüsü YOK). Kimlik denetimi: middleware (404) + (panel)/layout.tsx.
export default function PlatformDuzeni({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-background text-foreground">{children}</div>;
}
