import { DUR, EASE, easing, INERTIA_DECAY, INERTIA_MAX_MS, prefersReducedMotion } from "../../lib/motion.ts";

/** The camera: screen = world * k + (x, y), in CSS px of the canvas element. */
export interface Cam {
  x: number;
  y: number;
  k: number;
}
/** A rectangle: world px for cards and the tree, canvas px for the safe viewport. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Level = "baca" | "ikhtisar";

/** DECISIONS §8.6, §11.6: k from 0.2 to 2.0; Baca from 0.9 (entered at 0.95 from Ikhtisar), Ikhtisar below (entered at
 * 0.85 from Baca); zoom buttons and double-tap step x 1.25 (spec-editor §3.4); the opening frame puts the start card's
 * centre at 40 % of the safe height; "visible" means 48 px inside the safe viewport (32 on a coarse pointer); a move of
 * more than 3 viewport widths jumps instead of animating. */
export const K_MIN = 0.2;
export const K_MAX = 2;
export const K_BACA = 0.9;
export const K_TO_IKHTISAR = 0.85;
export const K_TO_BACA = 0.95;
export const ZOOM_STEP = 1.25;
export const START_Y = 0.4;
/** The opening frame may leave that place by this many px to keep every card and chip in view whole (§12.17). */
export const START_SHIFT = 40;
export const MARGIN = { fine: 48, coarse: 32 } as const;
export const TRAVEL_JUMP = 3;
/** Drag threshold (a tap moves less), the fling threshold and the stop speed, spec-editor §3.6. */
export const DRAG_PX = 6;
export const FLING_MIN = 0.3;
export const FLING_STOP = 0.02;

export const clampK = (k: number) => Math.min(K_MAX, Math.max(K_MIN, k));

/** Baca or Ikhtisar for a scale, with the ±0.05 hysteresis around 0.9 (§8.6). */
export function levelFor(k: number, prev: Level): Level {
  if (prev === "baca") return k <= K_TO_IKHTISAR ? "ikhtisar" : "baca";
  return k >= K_TO_BACA ? "baca" : "ikhtisar";
}

/** Zoom to `k` (clamped) keeping the world point under the canvas point (px, py) where it is. */
export function zoomAbout(cam: Cam, k: number, px: number, py: number): Cam {
  const nk = clampK(k);
  return { k: nk, x: px - ((px - cam.x) / cam.k) * nk, y: py - ((py - cam.y) / cam.k) * nk };
}

/** The camera that puts `box`'s centre in the middle of the safe viewport horizontally, at 40 % of its height. */
export function centreCam(box: Box, safe: Box, k: number): Cam {
  const nk = clampK(k);
  return { k: nk, x: safe.x + safe.w / 2 - (box.x + box.w / 2) * nk, y: safe.y + safe.h * START_Y - (box.y + box.h / 2) * nk };
}

/** How far to move along one axis so that no canvas stays empty on one side while people are cut on the other: `lo` and
 * `hi` are the world's edges on screen, `a` and `b` the safe viewport's. 0 when it is cut on both sides or on neither. */
function roomShift(lo: number, hi: number, a: number, b: number): number {
  if (lo < a && hi < b) return Math.min(a - lo, b - hi);
  if (hi > b && lo > a) return -Math.min(hi - b, lo - a);
  return 0;
}

/** The opening camera. `centreCam`, moved into the empty side when the tree is cut on the other (DESIGN.md §11.5); then
 * §12.17 "First frames never cut a card or a chip": the smallest pan of at most
 * START_SHIFT px (whole px, any direction) for which every box of `boxes` (world px: cards, chips, pills) that shows in
 * the safe viewport shows whole. No such pan (a wide tree): no further move. */
export function openingCam(box: Box, boxes: Iterable<Box>, safe: Box, k: number): Cam {
  const mid = centreCam(box, safe, k);
  const all = [box, ...boxes];
  const lo = (at: "x" | "y") => Math.min(...all.map((q) => q[at])) * mid.k + mid[at];
  const hi = (at: "x" | "y", size: "w" | "h") => Math.max(...all.map((q) => q[at] + q[size])) * mid.k + mid[at];
  const c: Cam = {
    k: mid.k,
    x: mid.x + roomShift(lo("x"), hi("x", "w"), safe.x, safe.x + safe.w),
    y: mid.y + roomShift(lo("y"), hi("y", "h"), safe.y, safe.y + safe.h),
  };
  const right = safe.x + safe.w;
  const bottom = safe.y + safe.h;
  const near: { l: number; t: number; r: number; b: number }[] = [];
  for (const q of boxes) {
    const l = q.x * c.k + c.x;
    const t = q.y * c.k + c.y;
    const s = { l, t, r: l + q.w * c.k, b: t + q.h * c.k };
    if (s.r > safe.x - START_SHIFT && s.l < right + START_SHIFT && s.b > safe.y - START_SHIFT && s.t < bottom + START_SHIFT) near.push(s);
  }
  const whole = (dx: number, dy: number) =>
    near.every((s) => {
      const l = s.l + dx;
      const t = s.t + dy;
      const r = s.r + dx;
      const b = s.b + dy;
      if (r <= safe.x || l >= right || b <= safe.y || t >= bottom) return true;
      return l >= safe.x && r <= right && t >= safe.y && b <= bottom;
    });
  let best: { dx: number; dy: number; d: number } | null = null;
  for (let dy = -START_SHIFT; dy <= START_SHIFT; dy++)
    for (let dx = -START_SHIFT; dx <= START_SHIFT; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= START_SHIFT * START_SHIFT && (!best || d < best.d) && whole(dx, dy)) best = { dx, dy, d };
    }
  return best ? { k: c.k, x: c.x + best.dx, y: c.y + best.dy } : c;
}

/** "Lihat semua" (§8.6): the scale that fits the world into the safe viewport (never above 1), floored at 0.2, centred
 * on the world's middle. `fitK` is the unfloored scale: below 0.2 the caller shows the "too big" toast. */
export function fitCam(world: Box, safe: Box): { cam: Cam; fitK: number } {
  const fitK = Math.min(1, safe.w / Math.max(1, world.w), safe.h / Math.max(1, world.h));
  const k = Math.max(K_MIN, fitK);
  return { fitK, cam: { k, x: safe.x + safe.w / 2 - (world.x + world.w / 2) * k, y: safe.y + safe.h / 2 - (world.y + world.h / 2) * k } };
}

/** The least pan that brings `box` (world px) `margin` px inside the safe viewport; unchanged when it already is. */
export function minimalPan(cam: Cam, box: Box, safe: Box, margin: number): Cam {
  const l = box.x * cam.k + cam.x;
  const t = box.y * cam.k + cam.y;
  const r = l + box.w * cam.k;
  const b = t + box.h * cam.k;
  let dx = 0;
  let dy = 0;
  if (r - l > safe.w - 2 * margin) dx = safe.x + safe.w / 2 - (l + r) / 2;
  else if (l < safe.x + margin) dx = safe.x + margin - l;
  else if (r > safe.x + safe.w - margin) dx = safe.x + safe.w - margin - r;
  if (b - t > safe.h - 2 * margin) dy = safe.y + safe.h / 2 - (t + b) / 2;
  else if (t < safe.y + margin) dy = safe.y + margin - t;
  else if (b > safe.y + safe.h - margin) dy = safe.y + safe.h - margin - b;
  return dx || dy ? { k: cam.k, x: cam.x + dx, y: cam.y + dy } : cam;
}

/** A camera between `a` and `b` at progress t (0..1): x, y and k move together. */
export function lerpCam(a: Cam, b: Cam, t: number): Cam {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, k: a.k + (b.k - a.k) * t };
}

/** The world element's CSS transform for a camera. */
export function camTransform(c: Cam): string {
  return `translate3d(${Math.round(c.x * 100) / 100}px, ${Math.round(c.y * 100) / 100}px, 0) scale(${Math.round(c.k * 10000) / 10000})`;
}

/** True when the move from `a` to `b` travels more than three viewport widths (then the camera jumps). */
export function isFar(a: Cam, b: Cam, viewW: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) > TRAVEL_JUMP * viewW && Math.abs(Math.log(a.k / b.k)) < 0.01;
}

export interface CameraHost {
  /** Writes the camera to the DOM (transform and --inv-k); called at most once per animation frame. */
  apply(cam: Cam): void;
  /** Called when a camera move or a fling ends by itself (not when stopped). */
  settle?(cam: Cam): void;
  now?(): number;
  raf?(cb: (t: number) => void): number;
  caf?(id: number): void;
  reduced?(): boolean;
}

/**
 * The camera of one tree view. Gestures call set() per pointer event; it writes at most once per frame. Programmatic
 * moves (animateTo) and flings run on requestAnimationFrame; any new input calls stop() first (spec-editor §3.2,
 * DECISIONS §7.2: the camera moves at most once per user action and never while a pointer is down).
 */
export class TreeCamera {
  cam: Cam;
  private host: CameraHost;
  private frame: number | null = null;
  private anim: { from: Cam; to: Cam; start: number; ms: number; ease: (t: number) => number } | null = null;
  private fling: { vx: number; vy: number; last: number; start: number } | null = null;

  constructor(host: CameraHost, cam: Cam = { x: 0, y: 0, k: 1 }) {
    this.host = host;
    this.cam = { ...cam, k: clampK(cam.k) };
  }

  private now(): number {
    return this.host.now ? this.host.now() : performance.now();
  }
  private reduced(): boolean {
    return this.host.reduced ? this.host.reduced() : prefersReducedMotion();
  }
  private schedule(): void {
    if (this.frame != null) return;
    const raf = this.host.raf ?? ((cb: (t: number) => void) => requestAnimationFrame(cb));
    this.frame = raf(() => this.tick());
  }
  private tick(): void {
    this.frame = null;
    const t = this.now();
    let done = false;
    if (this.anim) {
      const a = this.anim;
      const p = Math.min(1, (t - a.start) / a.ms);
      this.cam = lerpCam(a.from, a.to, a.ease(p));
      if (p >= 1) {
        this.cam = a.to;
        this.anim = null;
        done = true;
      }
    } else if (this.fling) {
      const f = this.fling;
      const dt = Math.max(1, t - f.last);
      f.last = t;
      this.cam = { ...this.cam, x: this.cam.x + f.vx * dt, y: this.cam.y + f.vy * dt };
      const decay = Math.pow(INERTIA_DECAY, dt / 16.67);
      f.vx *= decay;
      f.vy *= decay;
      if (Math.hypot(f.vx, f.vy) < FLING_STOP || t - f.start >= INERTIA_MAX_MS) {
        this.fling = null;
        done = true;
      }
    }
    this.host.apply(this.cam);
    if (this.anim || this.fling) this.schedule();
    else if (done) this.host.settle?.(this.cam);
  }

  /** Puts the camera at `cam` (k clamped) on the next frame; stops any move. */
  set(cam: Cam): void {
    this.anim = null;
    this.fling = null;
    this.cam = { ...cam, k: clampK(cam.k) };
    this.schedule();
  }

  /** Moves to `to` over `ms` with a token easing; at once under reduced motion or when `ms` is 0. */
  animateTo(to: Cam, ms: number = DUR.camera, ease: keyof typeof EASE = "standard"): void {
    const target = { ...to, k: clampK(to.k) };
    this.fling = null;
    if (ms <= 0 || this.reduced()) {
      this.anim = null;
      this.cam = target;
      this.schedule();
      this.host.settle?.(target);
      return;
    }
    this.anim = { from: { ...this.cam }, to: target, start: this.now(), ms, ease: easing(ease) };
    this.schedule();
  }

  /** Inertia after a drag released at (vx, vy) px/ms: decays 0.94 a frame, at most 600 ms; none under reduced motion
   * or below 0.3 px/ms. Returns whether it started. */
  flingFrom(vx: number, vy: number): boolean {
    if (this.reduced() || Math.hypot(vx, vy) < FLING_MIN) return false;
    this.anim = null;
    const t = this.now();
    this.fling = { vx, vy, last: t, start: t };
    this.schedule();
    return true;
  }

  /** Stops a move or a fling where it is (new input: pointerdown, wheel, a key). Returns whether one was running. */
  stop(): boolean {
    const running = !!(this.anim || this.fling);
    if (this.anim) this.cam = lerpCam(this.anim.from, this.anim.to, this.anim.ease(Math.min(1, (this.now() - this.anim.start) / this.anim.ms)));
    this.anim = null;
    this.fling = null;
    return running;
  }

  get moving(): boolean {
    return !!(this.anim || this.fling);
  }

  dispose(): void {
    if (this.frame != null) (this.host.caf ?? ((id: number) => cancelAnimationFrame(id)))(this.frame);
    this.frame = null;
    this.anim = null;
    this.fling = null;
  }
}
