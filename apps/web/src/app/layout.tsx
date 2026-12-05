import type { ReactNode } from "react";
import { headers } from "next/headers";
import "./globals.css";
import { TEMA_BETIGI } from "@/components/yerlesim/tema-betigi";
import { YenileTetik } from "@/components/yenile-tetik";

export const metadata = {
  title: process.env.DEMO_MODE === "false" ? "SiteZeka" : "SiteZeka demo",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/ikon-192.png", apple: "/ikon-192.png" },
  appleWebApp: { capable: true, title: "SiteZeka", statusBarStyle: "default" as const },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // CSP nonce (middleware.ts); tema betiği bununla çalışır
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: TEMA_BETIGI }} />
      </head>
      <body>{children}<YenileTetik /></body>
    </html>
  );
}
