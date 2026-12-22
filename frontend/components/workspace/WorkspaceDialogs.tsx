"use client";

import { useRef, useState } from "react";
import { ArchiveRestore, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { ChangeSet, commit } from "@/lib/changes";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials } from "@/lib/people";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Field, { Input } from "@/components/ui/Field";
import PersonRow from "@/components/ui/PersonRow";
import { fullName } from "@/lib/people";
import PersonForm from "@/components/person-form/PersonForm";
import RelationshipForm from "@/components/relationship-form/RelationshipForm";
import ShareLinksPanel from "@/components/share/ShareLinksPanel";
import ChangeParentsForm from "@/components/relationship-form/ChangeParentsForm";
import MergeForm from "@/components/relationship-form/MergeForm";
import BirthOrderForm from "@/components/relationship-form/BirthOrderForm";
import PlacesPanel from "@/components/places/PlacesPanel";
import DataPanel from "@/components/data/DataPanel";
import ArchivedDialog from "./ArchivedDialog";
import type { WorkspaceState } from "./Workspace";
import type { Person } from "@/lib/types";

/** The workspace's dialogs that are not views of the panel. */
export default function WorkspaceDialogs({ ws }: { ws: WorkspaceState }) {
  const { t } = useI18n();
  const { treeId, tree, people, relationships, archived, selected, dialog, closeDialog, refresh, announceProposal, proposing } = ws;
  // A dialog keeps what it opened with while it plays its exit; a new opening starts it fresh.
  const opened = useRef(0);
  const orderFor = useRef<{ key: number; ids: number[]; parents: Person[] } | null>(null);
  if (ws.orderParentIds != null && orderFor.current?.ids !== ws.orderParentIds) {
    const ids = ws.orderParentIds;
    const parents = people.filter((p) => ids.includes(p.id));
    orderFor.current = parents.length ? { key: ++opened.current, ids, parents } : null;
  }
  const parentsFor = useRef<{ key: number; child: Person } | null>(null);
  const parentsOpen = dialog === "changeParents" && selected != null;
  const wasParentsOpen = useRef(false);
  if (parentsOpen && !wasParentsOpen.current) parentsFor.current = { key: ++opened.current, child: selected! };
  wasParentsOpen.current = parentsOpen;
  const mergeFor = useRef<{ key: number; person: Person; other?: number } | null>(null);
  const mergeOpen = dialog === "merge" && selected != null;
  const wasMergeOpen = useRef(false);
  if (mergeOpen && !wasMergeOpen.current) mergeFor.current = { key: ++opened.current, person: selected!, other: ws.mergeWith };
  wasMergeOpen.current = mergeOpen;
  const connectFor = useRef<{ key: number; anchor: number | null } | null>(null);
  const wasConnectOpen = useRef(false);
  if (dialog === "connect" && !wasConnectOpen.current) connectFor.current = { key: ++opened.current, anchor: ws.selectedId };
  wasConnectOpen.current = dialog === "connect";
  const renameFor = useRef(0);
  const wasRenameOpen = useRef(false);
  if (dialog === "rename" && !wasRenameOpen.current) renameFor.current = ++opened.current;
  wasRenameOpen.current = dialog === "rename";

  return (
    <>
      <Dialog open={dialog === "addPerson"} onClose={closeDialog} title={t("tree.addPerson")}>
        <p>{t("tree.addPersonSub")}</p>
        <PersonForm
          treeId={treeId}
          submitLabel={t("tree.addPerson")}
          proposing={proposing}
          onCancel={closeDialog}
          onSubmit={async (values, note) => {
            const changes = new ChangeSet();
            const ref = changes.createPerson({ ...values });
            const result = await commit(treeId, changes, note);
            closeDialog();
            await refresh();
            if (announceProposal(result)) return;
            const id = result?.refs[ref];
            if (id) ws.select(id);
          }}
        />
      </Dialog>

      {orderFor.current && (
        <BirthOrderForm key={orderFor.current.key} ws={ws} parents={orderFor.current.parents} open={ws.orderParentIds != null} onClose={() => ws.setOrderParentIds(null)} />
      )}

      {mergeFor.current && (
        <MergeForm key={mergeFor.current.key} ws={ws} person={mergeFor.current.person} initialOther={mergeFor.current.other} open={dialog === "merge"} onClose={closeDialog} />
      )}

      {parentsFor.current && (
        <ChangeParentsForm key={parentsFor.current.key} ws={ws} child={parentsFor.current.child} open={dialog === "changeParents"} onClose={closeDialog} />
      )}

      {connectFor.current && (
        <RelationshipForm key={connectFor.current.key} ws={ws} anchorId={connectFor.current.anchor} open={dialog === "connect"} onClose={closeDialog} />
      )}

      <ArchivedDialog ws={ws} open={dialog === "archived"} onClose={closeDialog} />

      {tree && renameFor.current > 0 && (
        <RenameDialog
          key={renameFor.current}
          open={dialog === "rename"}
          initial={tree.name}
          onClose={closeDialog}
          onSave={async (name) => {
            await api.updateTree(treeId, { name });
            closeDialog();
            await refresh();
          }}
        />
      )}

      <Dialog open={dialog === "share" && !!tree} onClose={closeDialog} title={t("tree.share")}>
        <p>{t("tree.shareSub")}</p>
        <ShareLinksPanel treeId={treeId} people={people} relationships={relationships} />
      </Dialog>

      <Dialog open={dialog === "places" && !!tree} onClose={closeDialog} title={t("tree.placesTitle")}>
        <p>{t("tree.placesSub")}</p>
        <PlacesPanel treeId={treeId} />
      </Dialog>

      {tree && (
        <DataPanel
          open={dialog === "data"}
          onClose={closeDialog}
          tree={tree}
          onImported={() => void refresh()}
          canImport={ws.isOwner || tree.approval_mode === "off"}
        />
      )}
    </>
  );
}

function RenameDialog({
  open,
  initial,
  onSave,
  onClose,
}: {
  open: boolean;
  initial: string;
  onSave: (name: string) => Promise<void>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onSave(name.trim());
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("tree.rename")}
      footer={
        <>
          <Button onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="filled" loading={busy} disabled={busy || !name.trim()} onClick={() => void save()}>
            {busy ? t("common.saving") : t("common.save")}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={t("tree.nameLabel")}>
          <Input value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
      </form>
    </Dialog>
  );
}
