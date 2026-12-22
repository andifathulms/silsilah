"use client";

import { useCallback } from "react";
import { Clock, UserCheck } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, Relationship, Tree } from "@/lib/types";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import PersonPicker from "@/components/ui/PersonPicker";
import Tag from "@/components/ui/Tag";

/** "Ini saya", "Lepaskan profil saya" and a reviewer's "Lepaskan klaim {name}" (spec-editor §4.12; BOARDS Usulan 11, 12): one question each, one toast. */
export function useClaim(treeId: number, onChanged: () => void | Promise<void>) {
  const { t } = useI18n();
  const { toast, confirm } = useFeedback();
  const fail = useCallback(
    (err: unknown) => {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    },
    [toast, t]
  );

  const claimNow = useCallback(
    async (person: Person) => {
      try {
        const cr = await api.claimPerson(treeId, person.id);
        await onChanged();
        toast(
          cr.status === "approved"
            ? { tone: "success", message: t("claim.doneFor", { name: fullName(person) }) }
            : { message: t("claim.sent"), icon: Clock }
        );
      } catch (err) {
        fail(err);
      }
    },
    [treeId, onChanged, toast, t, fail]
  );

  const claim = useCallback(
    async (person: Person) => {
      const ok = await confirm({ title: t("claim.title"), body: t("claim.body", { name: fullName(person) }), confirmLabel: t("claim.yes") });
      if (ok) await claimNow(person);
    },
    [confirm, t, claimNow]
  );

  const release = useCallback(
    async (person: Person) => {
      const ok = await confirm({
        title: t("claim.releaseTitle"),
        body: t("claim.releaseBody", { name: fullName(person) }),
        confirmLabel: t("claim.releaseYes"),
      });
      if (!ok) return;
      try {
        await api.unclaimPerson(treeId, person.id);
        await onChanged();
        toast({ tone: "success", message: t("claim.released"), action: { label: t("common.undo"), onAction: () => void claimNow(person) } });
      } catch (err) {
        fail(err);
      }
    },
    [confirm, t, treeId, onChanged, toast, claimNow, fail]
  );

  /** A reviewer releases another member's claim (owner ruling 21 Dec): the member stays and may claim again, so there
   *  is no undo here (claiming again would link the profile to the reviewer). */
  const releaseOther = useCallback(
    async (person: Person, member: string) => {
      const ok = await confirm({
        title: t("claim.releaseOtherTitle", { name: member }),
        body: t("claim.releaseOtherBody", { name: member }),
        confirmLabel: t("claim.releaseOtherYes"),
      });
      if (!ok) return;
      try {
        await api.unclaimPerson(treeId, person.id);
        await onChanged();
        toast({ tone: "success", message: t("claim.releasedOther", { name: member }) });
      } catch (err) {
        fail(err);
      }
    },
    [confirm, t, treeId, onChanged, toast, fail]
  );

  return { claim, release, releaseOther };
}

/**
 * The claim line under the panel's actions: "Ini saya" for a member without a profile, the waiting claim, or "Ini
 * Anda" on one's own person. Nothing on a ghost, on somebody else's profile, or for a member who already has one.
 */
export default function ClaimStrip({ treeId, tree, person, onChanged }: { treeId: number; tree: Tree; person: Person; onChanged: () => void | Promise<void> }) {
  const { t } = useI18n();
  const { claim } = useClaim(treeId, onChanged);
  // Nobody can be someone not identified yet.
  if (person.id < 0 || person.is_placeholder) return null;
  if (tree.my_person === person.id) return <div className="claim-line"><Tag icon={UserCheck}>{t("claim.you")}</Tag></div>;
  if (tree.my_claim_pending === person.id)
    return (
      <p className="claim-line is-pending">
        <Clock size={16} aria-hidden />
        <span>{t("claim.pending")}</span>
      </p>
    );
  if (!tree.my_role || tree.my_person != null || tree.my_claim_pending || person.claimed_by || !person.is_living) return null;
  return (
    <div className="claim-line">
      <Button icon={UserCheck} onClick={() => void claim(person)}>{t("claim.button")}</Button>
    </div>
  );
}

/**
 * The person page's claim line (07 Task 22.3): one line without a box. "Akun {name} terhubung" with "Lepaskan" for the
 * claimant and for a reviewer, the waiting claim, or "Ini saya?" for a member without a profile.
 */
export function ClaimLine({ treeId, tree, person, onChanged }: { treeId: number; tree: Tree; person: Person; onChanged: () => void | Promise<void> }) {
  const { t } = useI18n();
  const { toast, confirm } = useFeedback();
  const { claim } = useClaim(treeId, onChanged);
  if (person.id < 0) return null;
  const mine = tree.my_person === person.id;
  const account = person.claimed_by_ref?.name || person.claimed_by_name || person.claimed_by_username || "";
  if (person.claimed_by != null || mine) {
    const canRelease = mine || !!tree.my_can_review;
    async function release() {
      const ok = await confirm({ title: t("pp.releaseTitle"), body: t("pp.releaseBody", { name: fullName(person) }), confirmLabel: t("pp.release") });
      if (!ok) return;
      try {
        await api.unclaimPerson(treeId, person.id);
        await onChanged();
        toast({ tone: "success", message: mine ? t("claim.released") : t("claim.releasedOther", { name: account }) });
      } catch (err) {
        if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
      }
    }
    return (
      <p className="prof-claim">
        <UserCheck size={16} aria-hidden />
        <span>{t("panel.claimed", { name: account })}</span>
        {canRelease && (
          <Button variant="text" size={40} onClick={() => void release()}>{t("pp.release")}</Button>
        )}
      </p>
    );
  }
  if (tree.my_claim_pending === person.id)
    return (
      <p className="prof-claim is-pending">
        <Clock size={16} aria-hidden />
        <span>{t("claim.pending")}</span>
      </p>
    );
  if (!tree.my_role || tree.my_person != null || tree.my_claim_pending || !person.is_living) return null;
  return (
    <p className="prof-claim">
      <Button variant="text" size={40} icon={UserCheck} onClick={() => void claim(person)}>{t("pp.claimAsk")}</Button>
    </p>
  );
}

/** "Yang mana Anda di pohon ini?": living, unclaimed people only, then the same question as "Ini saya". */
export function ClaimPicker({
  open, onClose, treeId, people, relationships, onChanged,
}: { open: boolean; onClose: () => void; treeId: number; people: Person[]; relationships: Relationship[]; onChanged: () => void | Promise<void> }) {
  const { t } = useI18n();
  const { claim } = useClaim(treeId, onChanged);
  const free = people.filter((p) => p.id > 0 && p.is_living && !p.claimed_by);
  const ids = new Set(free.map((p) => p.id));
  return (
    <Dialog open={open} onClose={onClose} title={t("notice.claim")} width={440}>
      <PersonPicker
        inline
        hideLabel
        autoFocus
        label={t("notice.claim")}
        people={free}
        relationships={relationships.filter((r) => ids.has(r.person_a) && ids.has(r.person_b))}
        value={null}
        onChange={(id) => {
          const p = free.find((x) => x.id === id);
          if (!p) return;
          onClose();
          void claim(p);
        }}
      />
    </Dialog>
  );
}
