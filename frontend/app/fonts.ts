import { Atkinson_Hyperlegible_Next, Literata } from "next/font/google";
import localFont from "next/font/local";

// UI face. subsets is the PRELOAD list in Next 16 (font.md, "subsets"): latin only; latin-ext loads by unicode-range.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], // Google serves one variable file for these four
  style: ["normal"],
  display: "swap",
  variable: "--font-atkinson",
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

// Book face: headings, display, names at 24 px and up, the cover, blog body. Not preloaded.
const literata = Literata({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  display: "swap",
  preload: false,
  variable: "--font-literata",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

// Plain-zero digits for every number (Literata subset, DECISIONS §4.3). .code is the only opt-out.
const angka = localFont({
  src: "./fonts/angka.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: true,
  variable: "--font-angka",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0025, U+0030-0039, U+00B1, U+2013" }],
});

/** Every root layout puts this on <html className> (CONTRACTS §3). */
const fontVariables = `${atkinson.variable} ${literata.variable} ${angka.variable}`;

export { atkinson, literata, angka, fontVariables };
