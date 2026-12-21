// Hex values for the share images, which Satori draws without CSS variables. Each equals a token of app/tokens.css
// (light :root block); lib/og-tokens.test.mjs fails when one drifts.
export const DEEP = "#123F2C"; // --deep
export const ON_DEEP = "#F1F5EF"; // --on-deep
export const ON_DEEP_SOFT = "#C6D8CB"; // --on-deep-soft
export const LEAF_ON_DEEP = "#62C281"; // the mark's diamond on deep (dark --leaf)
export const MOTIF_ON_DEEP = { stroke: ON_DEEP_SOFT, opacity: 0.22 } as const; // Garis Keluarga on deep (§6.3)
export const TRACK_OPACITY = 0.25; // progress track: ON_DEEP_SOFT at 25 %
