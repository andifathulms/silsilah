"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChangeSet } from "@/lib/changes";
import { registerDraft } from "@/lib/form-draft";
import { familyOf } from "@/lib/composer";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import PersonForm, { type PersonFormValues } from "@/components/person-form/PersonForm";
import type { WorkspaceState } from "../Workspace";
import ViewHeader, { PhoneView } from "./ViewHeader";

const SUGGEST_FIELDS: (keyof PersonFormValues)[] = ["name", "birth_date", "birth_date_precision", "birth_place"];

/**
 * "Ubah", "Sarankan koreksi", "Ubah data saya" and "Tandai wafat" (spec-editor §4.5, §4.6; BOARDS Ubah 1, 2, 12,
 * Usulan 9): the panel's frame around PersonForm. One ChangeSet through the workspace's one save.
 */
export default function EditView({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  const { t } = useI18n();
  const person = ws.selected;
  const mode = ws.viewState.mode ?? "edit";
  const family = useMemo(
    () => (person && person.id > 0 ? familyOf(person.id, ws.people, ws.relationships) : null),
    [person, ws.people, ws.relationships]
  );
  const [retrying, setRetrying] = useState(false);
  // A session that ends keeps what was typed (lib/form-draft.ts); the photo uploads apart and is not kept.
  const values = useRef<PersonFormValues | null>(null);
  const personId = person?.id;
  useEffect(
    () => registerDraft(() => (values.current && personId != null ? { view: { view: "edit", mode, personId }, values: values.current } : null)),
    [mode, personId]
  );
  if (!person || person.id < 0) return null;
  const name = fullName(person);
  const own = mode === "edit" && ws.tree?.my_person === person.id && ws.tree?.my_write_mode == null;
  const title = t(mode === "suggest" ? "view.suggest" : mode === "wafat" ? "view.death" : "view.editPerson", { name });
  const close = () => void ws.closeView();

  async function onSubmit(values: PersonFormValues, note: string) {
    const p = person!;
    const sent = mode === "suggest" ? Object.fromEntries(SUGGEST_FIELDS.map((k) => [k, values[k]])) : values;
    const changes = new ChangeSet().updatePerson(p, sent);
    if (changes.empty) {
      close();
      return;
    }
    const summary = t(mode === "wafat" ? "edit.deathDone" : "edit.done", { name: p.name });
    try {
      await ws.saveChanges(changes, {
        summary,
        note,
        pending: t("undo.pending", { summary: t("cr.titleEdit", { name: p.name }) }),
        onRetrying: () => setRetrying(true),
      });
    } finally {
      setRetrying(false);
    }
  }

  const form = (
    <PersonForm
      key={`${person.id}-${mode}`}
      treeId={ws.treeId}
      initial={person}
      mode={mode}
      own={own}
      proposing={ws.proposing}
      family={family}
      onDirty={ws.setViewDirty}
      onCancel={close}
      onPhotoChange={() => void ws.refresh()}
      onSubmit={onSubmit}
      retrying={retrying}
      draft={ws.viewState.draft as Partial<PersonFormValues> | undefined}
      onValues={(v) => {
        values.current = v;
      }}
    />
  );
  const help = mode === "suggest" ? <p className="rc-muted">{t("view.suggestHelp")}</p> : null;

  if (phone)
    return (
      <PhoneView title={title} onClose={close}>
        {help && <div className="view-intro">{help}</div>}
        {form}
      </PhoneView>
    );
  return (
    <div className="wk-view wk-swap" key={`edit-${person.id}-${mode}`}>
      <ViewHeader backLabel={name} onBack={close} onClose={close} />
      <div className="view-intro">
        <h3 className="h3 rc-title">{title}</h3>
        {help}
      </div>
      {form}
    </div>
  );
}
