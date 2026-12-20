/** Literal brand colours for places CSS variables cannot reach: the mark, <meta name="theme-color">, icons and
 *  emails. Equal to the tokens named beside them; nothing else may hold a hex (CONTRACTS §2.6). */
export const THEME_COLOR = { light: "#EDF1E7", dark: "#0F1511" } as const; // --bg
export const MARK = {
  ink: { stroke: "var(--accent)", leaf: "var(--leaf)" },
  deep: { stroke: "#F1F5EF", leaf: "#62C281" }, // --on-deep and the Teduh --leaf, in both themes
} as const;
