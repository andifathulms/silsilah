import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./tokens.css";
import "./tokens-legacy.css";
import "./ui.css";
import { fontVariables } from "./fonts";
import Providers from "@/components/Providers";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Silsilah: Your family's story, beautifully mapped",
    template: "%s · Silsilah",
  },
  description:
    "Build a living family tree with the people you love. Add relatives, preserve photos and stories, and explore generations in an interactive, elegant view.",
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#14503a",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = (await headers()).get("x-silsilah-lang") ?? "en";
  return (
    <html lang={lang} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Before paint: 01-app/02-guides/preventing-flash-before-hydration.md */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
