import type { ReactNode } from "react";
import "./globals.css";
import { YenileTetik } from "@/components/yenile-tetik";

export const metadata = {
  title: "SiteZeka demo",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/ikon-192.png", apple: "/ikon-192.png" },
  appleWebApp: { capable: true, title: "SiteZeka", statusBarStyle: "default" as const },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}<YenileTetik /></body>
    </html>
  );
}
