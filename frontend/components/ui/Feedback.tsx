"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CircleAlert, Info, X, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DUR, prefersReducedMotion } from "@/lib/motion";
import ConfirmDialog from "./ConfirmDialog";
import { LAYERS_EVENT } from "./Dialog";
import Field, { Input } from "./Field";

export interface ToastInput {
  message: React.ReactNode;
  tone?: "default" | "success" | "error";
  /** Instead of the tone's icon: `clock` for a change that waits for the admin (spec-editor §6.5). */
  icon?: LucideIcon;
  /** Reversible actions run at once and offer "Urungkan" here instead of asking first. */
  action?: { label: string; onAction: () => void | Promise<void> };
  /** ms before it closes: 6000, or 8000 with an action; 0 = stays. Errors always stay. */
  duration?: number;
}

export interface ConfirmInput {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  /** The button that keeps things as they are; default "Batal". */
  cancelLabel?: string;
  danger?: boolean;
  /** The confirm button waits until this is typed (e.g. the tree name). */
  requireText?: string;
}

interface FeedbackValue {
  toast: (t: ToastInput) => void;
  confirm: (c: ConfirmInput) => Promise<boolean>;
}

const FeedbackCtx = createContext<FeedbackValue | null>(null);
type Pending = ConfirmInput & { resolve: (v: boolean) => void; id: number };

/** The dialog on top, or the page: a modal dialog makes everything outside it inert, toasts included. */
function topHost(): HTMLElement {
  const open = document.querySelectorAll<HTMLElement>("dialog[open]:not(.is-leaving)");
  return open[open.length - 1] ?? document.body;
}

/** Rows 12 and 34. One toast at a time: a new one replaces the current one. */
export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [item, setItem] = useState<(ToastInput & { id: number }) | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  // The last question stays mounted, closed, so its dialog leaves the top layer the normal way and focus goes back to
  // what opened it (an open dialog that is only unmounted leaves focus on the page's body).
  const [last, setLast] = useState<Pending | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    const update = () => setHost(topHost());
    update();
    window.addEventListener(LAYERS_EVENT, update);
    return () => window.removeEventListener(LAYERS_EVENT, update);
  }, []);

  const toast = useCallback((input: ToastInput) => {
    setHost(topHost());
    setItem({ ...input, id: nextId.current++ });
  }, []);
  const dismiss = useCallback((id: number) => setItem((cur) => (cur?.id === id ? null : cur)), []);
  const confirm = useCallback(
    (input: ConfirmInput) =>
      new Promise<boolean>((resolve) => {
        const p = { ...input, resolve, id: nextId.current++ };
        setLast(p);
        setPending(p);
      }),
    []
  );
  const settle = useCallback((v: boolean) => {
    setPending((p) => {
      p?.resolve(v);
      return null;
    });
  }, []);
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      {host && createPortal(
        <div className="toast-host" data-testid="toasts">{item && <Toast key={item.id} item={item} onDismiss={dismiss} />}</div>,
        host
      )}
      {last && <Confirm key={last.id} input={last} open={pending?.id === last.id} onSettle={settle} />}
    </FeedbackCtx.Provider>
  );
}

const ICON = { default: Info, success: Check, error: CircleAlert };
const TONE = { default: "", success: "ok", error: "err" };

function Toast({ item, onDismiss }: { item: ToastInput & { id: number }; onDismiss: (id: number) => void }) {
  const { t } = useI18n();
  const tone = item.tone ?? "default";
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ms = tone === "error" ? 0 : item.duration ?? (item.action ? 8000 : 6000);

  const leave = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onDismiss(item.id), prefersReducedMotion() ? 0 : DUR.exit);
  }, [item.id, onDismiss]);

  // Hover or focus stops the clock; leaving starts it again in full.
  useEffect(() => {
    if (!ms || held || busy) return;
    const id = setTimeout(leave, ms);
    return () => clearTimeout(id);
  }, [ms, held, busy, leave]);

  const Icon = item.icon ?? ICON[tone];
  return (
    <div
      className={`toast${item.action ? " has-action" : ""}${leaving ? " is-leaving" : ""}`}
      role={tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Icon className={`icon ${TONE[tone]}`} aria-hidden />
      <p>{item.message}</p>
      {item.action && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await item.action!.onAction();
            } finally {
              leave();
            }
          }}
        >
          {item.action.label}
        </button>
      )}
      {(tone === "error" || ms === 0) && (
        <button type="button" className="toast-close" onClick={leave} aria-label={t("common.dismiss")}>
          <X className="icon" aria-hidden />
        </button>
      )}
    </div>
  );
}

function Confirm({ input, open, onSettle }: { input: ConfirmInput; open: boolean; onSettle: (v: boolean) => void }) {
  const { t } = useI18n();
  const [typed, setTyped] = useState("");
  const ok = !input.requireText || typed.trim() === input.requireText.trim();
  return (
    <ConfirmDialog
      open={open}
      title={input.title}
      confirmLabel={input.confirmLabel}
      cancelLabel={input.cancelLabel}
      danger={input.danger}
      disabled={!ok}
      onCancel={() => onSettle(false)}
      onConfirm={() => ok && onSettle(true)}
      body={
        <>
          {typeof input.body === "string" ? <p>{input.body}</p> : input.body}
          {input.requireText && (
            <Field label={`${t("confirm.typeToConfirm")} ${input.requireText}`}>
              <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
            </Field>
          )}
        </>
      }
    />
  );
}

export function useFeedback(): FeedbackValue {
  // Outside the provider (tests): no-ops that never confirm.
  return useContext(FeedbackCtx) ?? { toast: () => {}, confirm: async () => false };
}
