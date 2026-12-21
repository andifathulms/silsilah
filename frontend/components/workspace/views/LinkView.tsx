"use client";

import { useEffect, useState } from "react";
import { displayOrder } from "@/lib/birth-order";
import { ChangeSet } from "@/lib/changes";
import { linkKindOf, type LinkKind } from "@/lib/composer";
import { GATES } from "@/lib/gates";
import { useI18n } from "@/lib/i18n";
import { DangerText, FormFooter } from "@/components/person-form/PersonForm";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import { useFeedback } from "@/components/ui/Feedback";
import SegmentedControl from "@/components/ui/SegmentedControl";
import type { WorkspaceState } from "../Workspace";
import { ViewAlert, ViewFrame, useViewSave } from "./MarriageView";

/** "Ubah hubungan" of a parent and a child (spec-editor §4.14, §4.18; BOARDS Ubah 5, 6): kandung or angkat, and
 *  removing the link. */
export default function LinkView({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const rel = ws.relationships.find((r) => r.id === ws.viewState.relationshipId && r.type === "parent_child");
  const parent = ws.people.find((p) => p.id === rel?.person_a);
  const child = ws.people.find((p) => p.id === rel?.person_b);
  const initial: LinkKind = rel ? linkKindOf(rel) : "bio";
  const [kind, setKind] = useState<LinkKind>(initial);
  // The child's other recorded parent with the same kind of link: "Juga untuk {name}", on.
  const otherRel = rel
    ? ws.relationships.find((r) => r.type === "parent_child" && !r._pending && r.person_b === rel.person_b && r.id !== rel.id && linkKindOf(r) === initial)
    : undefined;
  const other = ws.people.find((p) => p.id === otherRel?.person_a);
  const [both, setBoth] = useState(true);
  const { alert, setAlert, busy, run, retrying, onRetrying } = useViewSave(ws);
  const dirty = kind !== initial;
  const setViewDirty = ws.setViewDirty;
  useEffect(() => setViewDirty(dirty), [dirty, setViewDirty]);

  if (!rel || !parent || !child) return null;
  const names = { parent: parent.name, child: child.name };
  const trusted = ws.tree?.my_write_mode === "trusted";
  const kinds: LinkKind[] = GATES.asuh ? ["bio", "adopted", "raised"] : ["bio", "adopted"];
  const siblings = displayOrder(
    ws.people.filter((p) => ws.relationships.some((r) => r.type === "parent_child" && !r._pending && r.person_a === parent.id && r.person_b === p.id))
  );
  const nth = siblings.findIndex((p) => p.id === child.id) + 1;
  const pendingOf = (summary: string) => t("undo.pending", { summary });

  function save() {
    const changes = new ChangeSet();
    const data = { is_biological: kind === "bio", nonbio_kind: kind === "bio" ? "" : kind } as const;
    changes.updateRelationship(rel!, data);
    const parents = [parent!];
    if (otherRel && other && both) {
      changes.updateRelationship(otherRel, data);
      parents.push(other);
    }
    const summary = t(`link.done.${kind}`, { child: child!.name, of: parents.map((p) => p.name).join(" & ") });
    return run(() => ws.saveChanges(changes, { summary, onRetrying }));
  }

  async function remove() {
    const ok = await confirm({
      title: t("link.removeTitle"),
      body: t("link.removeBody", names),
      confirmLabel: t("link.removeYes"),
      danger: true,
    });
    if (!ok) return;
    // Somebody left without any link says so in the same toast (spec-editor §4.11).
    const links = (id: number) => ws.relationships.filter((r) => !r._pending && r.id !== rel!.id && (r.person_a === id || r.person_b === id)).length;
    const alone = [child!, parent!].find((p) => links(p.id) === 0);
    const summary = t("link.removed", { a: parent!.name, b: child!.name }) + (alone ? " " + t("link.alone", { name: alone.name }) : "");
    await run(() =>
      ws.saveChanges(new ChangeSet().unlink(rel!.id), { summary, pending: pendingOf(t("cr.titleUnlink", { a: parent!.name, b: child!.name })), onRetrying })
    );
  }

  // "Ganti orang tua…" and "Urutan lahir…" are dialogs: this view closes first.
  async function leaveFor(open: () => void) {
    if (!(await ws.closeView())) return;
    open();
  }

  return (
    <ViewFrame ws={ws} phone={phone} title={t("view.link", names)}>
      <form
        className={`rc${phone ? " is-phone" : ""}`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (dirty && !busy) save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            if (dirty && !busy) save();
          }
        }}
      >
        <div className="rc-scroll">
          <fieldset className="rc-fields" disabled={busy}>
            <div className="rc-group">
              <span className="rc-label">{t("link.kind")}</span>
              <SegmentedControl
                label={t("link.kind")}
                options={kinds.map((k) => ({ value: k, label: t(`composer.seg.${k}`) }))}
                value={kind}
                onChange={(k) => {
                  setAlert(null);
                  setKind(k);
                }}
              />
            </div>
            {otherRel && other && <Checkbox checked={both} onChange={setBoth} label={t("link.both", { name: other.name })} />}
            {nth > 0 && <p className="rc-order-line num">{t("link.nth", { ...names, n: nth })}</p>}
            <div className="rc-info-actions">
              <Button size={phone ? 48 : 40} onClick={() => leaveFor(() => {
                ws.select(child.id, { centre: true });
                ws.openDialog("changeParents");
              })}>
                {t("link.changeParents")}
              </Button>
              <Button size={phone ? 48 : 40} onClick={() => leaveFor(() => ws.setOrderParentIds(otherRel && other ? [parent.id, other.id] : [parent.id]))}>
                {t("link.order")}
              </Button>
            </div>
            <div className="pf-danger-wrap is-section">
              <DangerText dense={!phone} onClick={remove}>{t("link.remove")}</DangerText>
              {trusted && <span className="rc-muted">{t("link.needsReview")}</span>}
            </div>
          </fieldset>
        </div>
        <ViewAlert text={alert} retrying={retrying} phone={phone} />
        <FormFooter
          retrying={retrying}
          phone={phone}
          submitLabel={ws.proposing ? t("composer.submit.propose") : t("common.save")}
          reason={!dirty ? t("edit.nothingChanged") : null}
          blocked={!dirty}
          submitting={busy}
          onCancel={() => void ws.closeView()}
          onSubmit={save}
        />
      </form>
    </ViewFrame>
  );
}
