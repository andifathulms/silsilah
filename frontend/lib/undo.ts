import { UNDO_WINDOW_MS } from "./changes.ts";
import type { ChangeRequest } from "./types";

/** One saved action that "Urungkan" can take back (spec-editor §6.5). */
export interface UndoEntry {
  request: ChangeRequest;
  summary: string;
  /** When it was saved (ms). */
  at: number;
}

const MAX = 20;

/** Newest last, at most 20. */
export function pushUndo(stack: UndoEntry[], entry: UndoEntry): UndoEntry[] {
  return [...stack.filter((e) => e.request.id !== entry.request.id), entry].slice(-MAX);
}

/** The newest entry that can still be taken back: a pending one at any age, an applied one inside the window. */
export function newestUndoable(stack: UndoEntry[], now: number): UndoEntry | null {
  for (let i = stack.length - 1; i >= 0; i--) {
    const e = stack[i];
    if (e.request.status === "pending" || now - e.at < UNDO_WINDOW_MS) return e;
  }
  return null;
}

export function dropUndo(stack: UndoEntry[], requestId: number): UndoEntry[] {
  return stack.filter((e) => e.request.id !== requestId);
}
