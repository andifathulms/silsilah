"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/* ============================================================
   Toasts — transient confirmation, with optional Undo.
   Reversible actions (archive, disconnect) run immediately and
   offer Undo here instead of asking "are you sure?" first.
   ============================================================ */

interface ToastInput {
  message: React.ReactNode;
  tone?: "default" | "success" | "error";
  action?: { label: string; onAction: () => void | Promise<void> };
  /** ms before auto-dismiss (default 6000; 0 = sticky). */
  duration?: number;
}
interface ToastItem extends ToastInput {
  id: number;
}

/* ============================================================
   Confirm — an in-app dialog for permanent actions. Optionally
   requires typing a phrase (e.g. the tree name) to enable it.
   ============================================================ */

interface ConfirmInput {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** When set, the confirm button stays disabled until this is typed. */
  requireText?: string;
}

interface FeedbackValue {
  toast: (t: ToastInput) => void;
  confirm: (c: ConfirmInput) => Promise<boolean>;
}

const FeedbackCtx = createContext<FeedbackValue | null>(null);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pending, setPending] = useState<(ConfirmInput & { resolve: (v: boolean) => void }) | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      // Keep at most 3 on screen; newest at the bottom.
      setToasts((list) => [...list.slice(-2), { ...input, id }]);
      const ms = input.duration ?? 6000;
      if (ms > 0) setTimeout(() => dismiss(id), ms);
    },
    [dismiss]
  );

  const confirm = useCallback(
    (input: ConfirmInput) =>
      new Promise<boolean>((resolve) => {
        setPending({ ...input, resolve });
      }),
    []
  );

  // Stable identity so the dialog's focus/keyboard effect doesn't re-run
  // whenever the provider re-renders (e.g. a toast appears).
  const settle = useCallback((v: boolean) => {
    setPending((p) => {
      p?.resolve(v);
      return null;
    });
  }, []);

  return (
    <FeedbackCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((x) => (
          <Toast key={x.id} item={x} onDismiss={() => dismiss(x.id)} />
        ))}
      </div>
      {pending && <ConfirmDialog input={pending} onSettle={settle} />}
    </FeedbackCtx.Provider>
  );
}

function Toast({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <div className={`toast ${item.tone ?? "default"}`}>
      {item.tone === "error" ? (
        <AlertTriangle size={16} className="toast-icon" />
      ) : item.tone === "success" ? (
        <CheckCircle2 size={16} className="toast-icon" />
      ) : null}
      <span className="toast-msg">{item.message}</span>
      {item.action && (
        <button
          className="toast-action"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await item.action!.onAction();
            } finally {
              onDismiss();
            }
          }}
        >
          {item.action.label}
        </button>
      )}
      <button className="toast-close" onClick={onDismiss} aria-label={t("common.close")}>
        <X size={14} />
      </button>
    </div>
  );
}

function ConfirmDialog({
  input,
  onSettle,
}: {
  input: ConfirmInput;
  onSettle: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const [typed, setTyped] = useState("");
  const titleId = useId();
  const inputId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const typeRef = useRef<HTMLInputElement>(null);
  const ok = !input.requireText || typed.trim() === input.requireText.trim();

  useEffect(() => {
    // Safe default focus: the text field if required, otherwise Cancel.
    (input.requireText ? typeRef.current : cancelRef.current)?.focus();
    // Capture phase + stopPropagation so Escape closes only this dialog,
    // not a Modal underneath that also listens on document.
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onSettle(false);
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [input.requireText, onSettle]);

  return (
    <div className="modal-overlay confirm-overlay" onMouseDown={() => onSettle(false)}>
      <form
        className="modal-card confirm-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSettle(true);
        }}
      >
        <div className="confirm-body">
          {input.danger && (
            <span className="confirm-icon" aria-hidden>
              <AlertTriangle size={20} />
            </span>
          )}
          <div className="grow">
            <h3 id={titleId} className="modal-title">{input.title}</h3>
            {input.body && <div className="confirm-text">{input.body}</div>}
            {input.requireText && (
              <div className="confirm-type">
                <label htmlFor={inputId}>
                  {t("confirm.typeToConfirm")} <strong>{input.requireText}</strong>
                </label>
                <input
                  id={inputId}
                  ref={typeRef}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            )}
          </div>
        </div>
        <div className="confirm-actions">
          <button type="button" ref={cancelRef} onClick={() => onSettle(false)}>
            {t("common.cancel")}
          </button>
          <button type="submit" className={input.danger ? "danger-solid" : "primary"} disabled={!ok}>
            {input.confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export function useFeedback(): FeedbackValue {
  const ctx = useContext(FeedbackCtx);
  if (!ctx) {
    // Outside the provider (tests): degrade to no-ops that never confirm.
    return { toast: () => {}, confirm: async () => false };
  }
  return ctx;
}
