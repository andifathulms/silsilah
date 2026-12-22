import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "../globals.css";
import "../tokens.css";
import "../tokens-legacy.css";
import "../ui.css";
import "@/components/tree-view/tree.css";
import "@/components/workspace/workspace.css";
import "@/components/share/share.css";
import "@/components/pages.css";
import { fontVariables } from "../fonts";
import { THEME_COLOR } from "@/components/brand/colors";
import Providers from "@/components/Providers";
import { DEFAULT_LOCALE, LOCALE_HEADER, isLocale } from "@/lib/locale";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Jejak Silsilah · Pohon keluarga besar Anda",
    template: "%s · Jejak Silsilah",
  },
  description:
    "Susun pohon keluarga besar bersama kerabat. Tambahkan orang, simpan foto dan kisahnya, dan lihat bagaimana semuanya terhubung.",
  applicationName: SITE_NAME,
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const header = (await headers()).get(LOCALE_HEADER);
  const lang = isLocale(header) ? header : DEFAULT_LOCALE;
  return (
    <html lang={lang} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Before paint: 01-app/02-guides/preventing-flash-before-hydration.md */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers initialLocale={lang}>{children}</Providers>
      </body>
    </html>
  );
}
