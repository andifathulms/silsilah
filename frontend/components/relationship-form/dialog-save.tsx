"use client";

import { useCallback, useRef, useState } from "react";
import { isPlanLimit } from "@/lib/api";
import type { ChangeSet } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import type { SaveOptions, WorkspaceState } from "@/components/workspace/Workspace";
import { ViewAlert } from "@/components/workspace/views/MarriageView";

export type Saving = "idle" | "sending" | "retrying";

/**
 * The save of a workspace dialog ("Ganti orang tua", "Urutan lahir", "Hubungkan dua orang", "Gabungkan"): one
 * `saveChanges`, the dialog closed on success, a refusal kept in the form alert with every value (spec-editor §6.7).
 */
export function useDialogSave(ws: WorkspaceState, onClose: () => void) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const [alert, setAlert] = useState<string | null>(null);
  const [saving, setSaving] = useState<Saving>("idle");
  const dirty = useRef(false);
  const stopped = useRef(false);
  const savingRef = useRef<Saving>("idle");
  savingRef.current = saving;
  const setDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);

  const run = useCallback(
    async (changes: ChangeSet, opts: SaveOptions) => {
      setSaving("sending");
      setAlert(null);
      try {
        const result = await ws.saveChanges(changes, { ...opts, onRetrying: () => setSaving("retrying") });
        if (!result && stopped.current) return; // "Buang" stopped the retries; the dialog is already gone
        dirty.current = false;
        onClose();
      } catch (err) {
        if (isPlanLimit(err)) return; // the upgrade sheet opens over the intact form
        const text = humanizeError(err, t);
        if (text === t("error.msg.relationship_gone")) {
          await ws.refresh();
          onClose();
          ws.toast({ message: text });
        } else setAlert(text);
      } finally {
        setSaving("idle");
      }
    },
    [ws, onClose, t]
  );

  /** Closing for good: a save that is retrying stops ("Buang"), nothing is sent again. */
  const discard = useCallback(() => {
    if (savingRef.current === "retrying") {
      stopped.current = true;
      ws.stopRetry();
    }
    dirty.current = false;
    onClose();
  }, [ws, onClose]);

  /** The dialog's own close (Escape, ×, the scrim) asks while something is typed or a save is retrying. */
  const isDirty = useCallback(() => (dirty.current && savingRef.current === "idle") || savingRef.current === "retrying", []);

  /** "Batal": a dirty form, or a save that is retrying, asks first ("Buang perubahan?"). */
  const cancel = useCallback(async () => {
    if (savingRef.current === "sending") return;
    if (dirty.current || savingRef.current === "retrying") {
      const ok = await confirm({
        title: t("dirty.title"),
        body: t("dirty.body"),
        cancelLabel: t("dirty.keep"),
        confirmLabel: t("dirty.discard"),
        danger: true,
      });
      if (!ok) return;
    }
    discard();
  }, [confirm, discard, t]);

  return { alert, setAlert, saving, busy: saving !== "idle", readOnly: saving !== "idle", run, cancel, discard, isDirty, setDirty };
}

export type DialogSave = ReturnType<typeof useDialogSave>;

/** The form alert of a dialog: the refusal, or while the save retries the retry alert. */
export function DialogAlert({ save, phone }: { save: DialogSave; phone: boolean }) {
  return <ViewAlert text={save.alert} retrying={save.saving === "retrying"} phone={phone} />;
}

/** The dialog's sticky footer: outline "Batal", the filled action on the right. */
export function DialogFoot({ save, submitLabel, disabled, onSubmit }: { save: DialogSave; submitLabel: string; disabled?: boolean; onSubmit: () => void }) {
  const { t } = useI18n();
  return (
    <>
      <Button onClick={() => void save.cancel()}>{t("common.cancel")}</Button>
      <Button variant="filled" disabled={disabled} loading={save.busy} onClick={() => !save.busy && onSubmit()}>
        {submitLabel}
      </Button>
    </>
  );
}
