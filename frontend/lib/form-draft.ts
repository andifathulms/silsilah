// lib/form-draft.ts: what an open form held when the session ended (spec-editor §6.7 "401"). It may hold private data,
// so it is written only when a 401 sends the reader to the login, read once on the way back, and removed either way.
// Files and photos are never kept.

const KEY = "silsilah_form_draft";
const MAX_AGE_MS = 60 * 60 * 1000;

export interface FormDraft {
  /** The panel view to open again (with the person it was for). */
  view: unknown;
  /** The form's own values, as its getter returned them. */
  values: unknown;
}

let current: (() => FormDraft | null) | null = null;

/** The open form says how to read its values; the returned function unregisters it. */
export function registerDraft(get: () => FormDraft | null): () => void {
  current = get;
  return () => {
    if (current === get) current = null;
  };
}

/** The session ended: keep the open form's values for this path. */
export function keepDraft(path: string): void {
  let draft: FormDraft | null = null;
  try {
    draft = current?.() ?? null;
  } catch {
    draft = null;
  }
  if (!draft) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, at: Date.now(), view: draft.view, values: draft.values }));
  } catch {
    /* private mode or full: nothing is kept */
  }
}

/** The kept values for this path, younger than an hour; the key is removed either way. */
export function takeDraft(path: string): FormDraft | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as { path?: string; at?: number; view?: unknown; values?: unknown };
    if (d.path !== path || typeof d.at !== "number" || Date.now() - d.at > MAX_AGE_MS) return null;
    return { view: d.view, values: d.values };
  } catch {
    return null;
  }
}
