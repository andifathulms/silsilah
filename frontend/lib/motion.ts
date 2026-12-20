// lib/motion.ts: the JS twin of the motion tokens in app/tokens.css (DECISIONS §7.1, §7.2, §7.6). No imports, so
// node --test can load it. CSS animates with the tokens; only script-driven motion (the tree camera, exit timers)
// reads these numbers.

export const DUR = { press: 90, state: 160, exit: 160, enter: 240, move: 280, view: 320, camera: 400 } as const;

export const STAGGER_ROW = 80;
export const STAGGER_ROW_MAX = 4;
export const STAGGER_ITEM = 30;
export const STAGGER_ITEM_MAX = 4;

export const EASE = {
  standard: [0.2, 0, 0, 1],
  enter: [0.05, 0.7, 0.1, 1],
  exit: [0.3, 0, 0.8, 0.15],
  move: [0.65, 0, 0.35, 1],
} as const;

/** The cubic-bezier of EASE[name] as a function of progress (0..1). */
export function easing(name: keyof typeof EASE): (t: number) => number {
  const [x1, y1, x2, y2] = EASE[name];
  const at = (a: number, b: number, s: number) => ((1 - 3 * b + 3 * a) * s + (3 * b - 6 * a)) * s * s + 3 * a * s;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < t) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

/** Pan inertia: at most this long, and this much speed kept per 16.7 ms frame (DECISIONS §7.5). */
export const INERTIA_MAX_MS = 600;
export const INERTIA_DECAY = 0.94;
export const SAVE_SEQUENCE_MAX_MS = 600;
/** A spinner appears only when the wait is longer than this (DECISIONS §7.2). */
export const SPINNER_DELAY_MS = 400;

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True once per browser session and path: the first reveal may play (DECISIONS §7.2 rule 12). */
export function firstRevealThisSession(path: string): boolean {
  if (typeof window === "undefined") return false;
  const key = `silsilah_reveal_${path}`;
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
    return true;
  } catch {
    return false; // storage blocked: show the final state
  }
}
