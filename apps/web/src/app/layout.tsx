import type { ReactNode } from "react";
import { headers } from "next/headers";
import "./globals.css";
import { TEMA_BETIGI } from "@/components/yerlesim/tema-betigi";
import { YenileTetik } from "@/components/yenile-tetik";

export const metadata = {
  title: process.env.DEMO_MODE === "false" ? "Doku Yönetim" : "Doku Yönetim demo",
  manifest: "/manifest.webmanifest",
  applicationName: "Doku Yönetim",
  appleWebApp: { capable: true, title: "Doku Yönetim", statusBarStyle: "default" as const },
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
