// lib/breakpoints.ts: the two layout breakpoints (DECISIONS §5.6) and the JS-only 1280 rule (§12.10, §12.12).
import { useMediaQuery } from "./useMediaQuery";

export const TABLET = 760;
export const DESKTOP = 1024;
/** JS only: the workspace control row (DECISIONS §12.10). Never a CSS breakpoint. */
export const WIDE = 1280;

export const MQ = {
  tablet: "(min-width: 760px)",
  desktop: "(min-width: 1024px)",
  wide: "(min-width: 1280px)",
  fine: "(pointer: fine)",
  coarse: "(pointer: coarse)",
} as const;

export type Breakpoint = "phone" | "tablet" | "desktop";

/** "phone" on the server and in the first client render, then the real value (useMediaQuery is false until mounted). */
export function useBreakpoint(): Breakpoint {
  const tablet = useMediaQuery(MQ.tablet);
  const desktop = useMediaQuery(MQ.desktop);
  return desktop ? "desktop" : tablet ? "tablet" : "phone";
}
