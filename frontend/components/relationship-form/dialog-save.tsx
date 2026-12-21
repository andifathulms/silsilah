"use client";

import { useCallback, useRef, useState } from "react";
import { isPlanLimit } from "@/lib/api";
import type { ChangeSet } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import type { SaveOptions, WorkspaceState } from "@/components/workspace/Workspace";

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
  const setDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);

  const run = useCallback(
    async (changes: ChangeSet, opts: SaveOptions) => {
      setSaving("sending");
      setAlert(null);
      try {
        await ws.saveChanges(changes, opts);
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

  /** "Batal": a dirty form asks first ("Buang perubahan?"). */
  const cancel = useCallback(async () => {
    if (dirty.current) {
      const ok = await confirm({
        title: t("dirty.title"),
        body: t("dirty.body"),
        cancelLabel: t("dirty.keep"),
        confirmLabel: t("dirty.discard"),
        danger: true,
      });
      if (!ok) return;
    }
    dirty.current = false;
    onClose();
  }, [confirm, onClose, t]);

  return { alert, setAlert, saving, busy: saving !== "idle", readOnly: saving !== "idle", run, cancel, setDirty };
}

export type DialogSave = ReturnType<typeof useDialogSave>;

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
