"use client";

import { useState } from "react";
import { ArchiveRestore, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { ChangeSet, commit } from "@/lib/changes";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials } from "@/lib/people";
import Modal from "@/components/Modal";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import PersonRow from "@/components/ui/PersonRow";
import { fullName } from "@/lib/people";
import PersonForm from "@/components/person-form/PersonForm";
import RelationshipForm from "@/components/relationship-form/RelationshipForm";
import AddRelativeForm from "@/components/relationship-form/AddRelativeForm";
import ShareLinksPanel from "@/components/share/ShareLinksPanel";
import ChangeParentsForm from "@/components/relationship-form/ChangeParentsForm";
import MergeForm from "@/components/relationship-form/MergeForm";
import BirthOrderForm from "@/components/relationship-form/BirthOrderForm";
import MarriageForm from "@/components/relationship-form/MarriageForm";
import GuidedStart from "@/components/onboarding/GuidedStart";
import PlacesPanel from "@/components/places/PlacesPanel";
import DataPanel from "@/components/data/DataPanel";
import type { WorkspaceState } from "./Workspace";

/** Every form of the workspace, in today's Modal until phase 04 replaces them view by view. */
export default function WorkspaceDialogs({ ws }: { ws: WorkspaceState }) {
  const { t } = useI18n();
  const { treeId, tree, people, relationships, archived, selected, dialog, closeDialog, refresh, announceProposal, proposing } = ws;
  const addAnchor = ws.addForId != null ? people.find((p) => p.id === ws.addForId) ?? null : selected;

  return (
    <>
      {dialog === "addPerson" && (
        <Modal title={t("tree.addPerson")} subtitle={t("tree.addPersonSub")} onClose={closeDialog}>
          <PersonForm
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
        </Modal>
      )}

      {ws.guided && (
        <div className="guided-float" role="dialog" aria-label={t("guided.start")}>
          <GuidedStart
            treeId={treeId}
            onSaved={async (id) => {
              await refresh();
              if (id) ws.select(id);
            }}
            onFinish={() => ws.setGuided(false)}
          />
        </div>
      )}

      {dialog === "editPerson" && selected && (
        <Modal title={t("panel.editDetails")} subtitle={selected.name} onClose={closeDialog}>
          <PersonForm
            initial={selected}
            submitLabel={t("person.saveChanges")}
            proposing={proposing}
            onCancel={closeDialog}
            onSubmit={async (values, note) => {
              const result = await commit(treeId, new ChangeSet().updatePerson(selected, { ...values }), note);
              closeDialog();
              await refresh();
              if (!announceProposal(result) && result) ws.toast({ tone: "success", message: t("feedback.saved") });
            }}
          />
        </Modal>
      )}

      {ws.orderParentIds != null && (() => {
        const ids = ws.orderParentIds;
        const parents = people.filter((p) => ids.includes(p.id));
        if (!parents.length) return null;
        return (
          <Modal title={t("order.title")} subtitle={parents.map((p) => p.name).join(" & ")} onClose={() => ws.setOrderParentIds(null)}>
            <BirthOrderForm
              treeId={treeId}
              parents={parents}
              people={people}
              relationships={relationships}
              proposing={proposing}
              onCancel={() => ws.setOrderParentIds(null)}
              onDone={async (result) => {
                ws.setOrderParentIds(null);
                await refresh();
                if (!announceProposal(result) && result) ws.toast({ tone: "success", message: t("order.done") });
              }}
            />
          </Modal>
        );
      })()}

      {dialog === "merge" && selected && (
        <Modal title={t("merge.title")} subtitle={selected.name} onClose={closeDialog}>
          <MergeForm
            treeId={treeId}
            person={selected}
            initialOther={ws.mergeWith}
            people={people}
            relationships={relationships}
            proposing={proposing}
            onCancel={closeDialog}
            onDone={async (result, keepId) => {
              closeDialog();
              await refresh();
              if (announceProposal(result) || !result) return;
              const kept = people.find((p) => p.id === keepId);
              ws.select(keepId);
              ws.toast({
                tone: "success",
                message: t("merge.done", { name: kept?.name ?? "" }),
                action: ws.canReview
                  ? {
                      label: t("common.undo"),
                      onAction: () =>
                        ws.attempt(async () => {
                          await api.revertChangeRequest(treeId, result.request.id);
                          await refresh();
                        }),
                    }
                  : undefined,
              });
            }}
          />
        </Modal>
      )}

      {dialog === "changeParents" && selected && (
        <Modal title={t("changeParents.title")} subtitle={selected.name} onClose={closeDialog}>
          <ChangeParentsForm
            treeId={treeId}
            child={selected}
            people={people}
            relationships={relationships}
            proposing={proposing}
            onCancel={closeDialog}
            onDone={async (result) => {
              closeDialog();
              await refresh();
              if (!announceProposal(result) && result) ws.toast({ tone: "success", message: t("changeParents.done") });
            }}
          />
        </Modal>
      )}

      {ws.marriageRelId != null && (() => {
        const rel = relationships.find((r) => r.id === ws.marriageRelId);
        if (!rel) return null;
        const names = [rel.person_a, rel.person_b].map((id) => people.find((p) => p.id === id)?.name ?? "?").join(" & ");
        return (
          <Modal title={t("marriage.title")} onClose={() => ws.setMarriageRelId(null)}>
            <MarriageForm
              treeId={treeId}
              rel={rel}
              names={names}
              proposing={proposing}
              onCancel={() => ws.setMarriageRelId(null)}
              onDone={async (result) => {
                ws.setMarriageRelId(null);
                await refresh();
                if (!announceProposal(result) && result) ws.toast({ tone: "success", message: t("feedback.saved") });
              }}
            />
          </Modal>
        );
      })()}

      {dialog === "connections" && selected && <ConnectionsDialog ws={ws} />}

      {dialog === "connect" && (
        <Modal title={t("tree.connect")} subtitle={t("tree.connectSub")} onClose={closeDialog}>
          <RelationshipForm
            people={people}
            anchorId={ws.selectedId ?? undefined}
            onCancel={closeDialog}
            onSubmit={async ({ type, person_a, person_b, ...extra }) => {
              const result = await commit(treeId, new ChangeSet().link(type, person_a, person_b, extra));
              closeDialog();
              await refresh();
              announceProposal(result);
            }}
          />
        </Modal>
      )}

      {dialog === "archived" && (
        <Modal title={t("tree.archivedTitle")} subtitle={t("tree.archivedSub")} onClose={closeDialog}>
          {archived.length === 0 ? (
            <p className="muted mb-0">{t("tree.noArchived")}</p>
          ) : (
            <div className="member-list">
              {archived.map((p) => (
                <div key={p.id} className="member-row">
                  <span className={`avatar ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                  <span className="grow truncate">{p.name}</span>
                  {ws.isOwner && (
                    <button
                      className="icon-btn sm danger"
                      onClick={() => ws.deleteForever(p.id, p.name)}
                      title={t("tree.deleteForever")}
                      aria-label={`${t("tree.deleteForever")}: ${p.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                  <button className="sm" onClick={() => ws.restorePerson(p.id)}>
                    <ArchiveRestore size={15} /> {t("tree.restore")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {dialog === "rename" && tree && (
        <Modal title={t("tree.rename")} onClose={closeDialog}>
          <RenameForm
            initial={tree.name}
            onCancel={closeDialog}
            onSave={async (name) => {
              await api.updateTree(treeId, { name });
              closeDialog();
              await refresh();
            }}
          />
        </Modal>
      )}

      {dialog === "share" && tree && (
        <Modal title={t("tree.share")} subtitle={t("tree.shareSub")} onClose={closeDialog} size="lg">
          <ShareLinksPanel treeId={treeId} people={people} />
        </Modal>
      )}

      {dialog === "places" && tree && (
        <Modal title={t("tree.placesTitle")} subtitle={t("tree.placesSub")} onClose={closeDialog} size="lg">
          <PlacesPanel treeId={treeId} />
        </Modal>
      )}

      {dialog === "data" && tree && (
        <Modal title={t("tree.dataTitle")} subtitle={t("tree.dataSub")} onClose={closeDialog}>
          <DataPanel
            treeId={treeId}
            treeName={tree.name}
            onImported={() => refresh()}
            canImport={ws.isOwner || tree.approval_mode === "off"}
          />
        </Modal>
      )}

      {ws.addRelative && addAnchor && (
        <Modal
          title={t("addrel.addKind", { kind: t(`kind.${ws.addRelative}`) })}
          subtitle={t("tree.addPersonSub")}
          onClose={() => ws.setAddRelative(null)}
        >
          <AddRelativeForm
            treeId={treeId}
            anchor={addAnchor}
            kind={ws.addRelative}
            side={ws.addSide}
            people={people}
            proposing={proposing}
            onCancel={() => ws.setAddRelative(null)}
            onDone={async (result, personId) => {
              ws.setAddRelative(null);
              await refresh();
              if (announceProposal(result)) return;
              if (personId && ws.addForId == null) ws.select(personId);
            }}
          />
        </Modal>
      )}
    </>
  );
}

/** "Ubah hubungan": every parent, spouse and child link of the selected person, to change a marriage or to disconnect;
 *  it keeps these reachable until phase 04's marriage and link views. */
function ConnectionsDialog({ ws }: { ws: WorkspaceState }) {
  const { t } = useI18n();
  const me = ws.selected!;
  const byId = new Map(ws.people.map((p) => [p.id, p]));
  const groups = (["parent", "spouse", "child"] as const).map((kind) => ({
    kind,
    links: ws.relationships
      .filter((r) =>
        kind === "parent"
          ? r.type === "parent_child" && r.person_b === me.id
          : kind === "child"
            ? r.type === "parent_child" && r.person_a === me.id
            : r.type === "spouse" && (r.person_a === me.id || r.person_b === me.id)
      )
      .map((r) => ({ r, other: byId.get(r.person_a === me.id ? r.person_b : r.person_a) }))
      .filter((x): x is { r: (typeof x)["r"]; other: NonNullable<(typeof x)["other"]> } => x.other != null),
  }));
  return (
    <Dialog open onClose={ws.closeDialog} title={t("person.editConnections")} width={560}>
      {groups.every((g) => g.links.length === 0) && <p>{t("panel.noFamily")}</p>}
      {groups.filter((g) => g.links.length).map((g) => (
        <section key={g.kind} className="pv-group">
          <h3>{t(`panel.group.${g.kind}`)}</h3>
          {g.links.map(({ r, other }) => (
            <div key={r.id} className="pv-link">
              <PersonRow
                person={other}
                onSelect={(id) => {
                  ws.closeDialog();
                  ws.select(id, { centre: true });
                }}
              />
              <div className="pv-link-actions">
                {g.kind === "spouse" && (
                  <Button size={40} onClick={() => {
                    ws.closeDialog();
                    ws.setMarriageRelId(r.id);
                  }} aria-label={`${t("marriage.edit")}: ${fullName(other)}`}>
                    {t("marriage.edit")}
                  </Button>
                )}
                <Button size={40} variant="danger" onClick={() => {
                  ws.closeDialog();
                  ws.disconnectRel(r.id, other.name);
                }} aria-label={`${t("panel.disconnect")}: ${fullName(other)}`}>
                  {t("panel.disconnect")}
                </Button>
              </div>
            </div>
          ))}
        </section>
      ))}
    </Dialog>
  );
}

function RenameForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        try {
          await onSave(name.trim());
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="tree-name">{t("tree.nameLabel")}</label>
      <input id="tree-name" value={name} onChange={(e) => setName(e.target.value)} required />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
