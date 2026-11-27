import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "SiteZeka demo" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
