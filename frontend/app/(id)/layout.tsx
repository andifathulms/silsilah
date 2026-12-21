import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
// Order as CONTRACTS §2.1. globals.css and tokens-legacy.css serve the old landing only; Task 8 removes both lines.
import "../globals.css";
import "../tokens.css";
import "../tokens-legacy.css";
import "../ui.css";
import "@/components/tree-view/tree.css";
import "@/components/landing/landing.css";
import { THEME_COLOR } from "@/components/brand/colors";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: "Jejak Silsilah · Pohon keluarga besar Anda", template: "%s · Jejak Silsilah" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR.light,
  width: "device-width",
  initialScale: 1,
};

/** Root layout of the Indonesian marketing pages: the landing, the blog, the Indonesian legal pages.
 * Static: reads no request header, mounts no providers, always light (DECISIONS §3.1). */
export default function IdRootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the hero script and AuthState set attributes on <html> before hydration (Tasks 5, 6).
    <html lang="id" data-theme="light" className={fontVariables} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
