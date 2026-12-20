"use client";

import { useState } from "react";
import { BadgeCheck, Hourglass, UserCheck } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Person, Tree } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";

/**
 * "Ini saya": shows whose account a person is linked to, or lets a member
 * claim them as their own profile (the admin confirms the claim).
 */
export default function ClaimStrip({
  treeId,
  tree,
  person,
  onChanged,
}: {
  treeId: number;
  tree: Tree;
  person: Person;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const isMine = tree.my_person === person.id;

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    try {
      const message = await fn();
      onChanged();
      toast({ tone: "success", message });
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  if (person.claimed_by) {
    const canUnlink = isMine || tree.my_can_review;
    return (
      <div className={`claim-strip${isMine ? " mine" : ""}`}>
        <BadgeCheck size={15} aria-hidden />
        <span className="grow truncate">
          {isMine ? t("claim.you") : t("claim.linked", { name: person.claimed_by_username ?? "?" })}
        </span>
        {canUnlink && (
          <button
            type="button"
            className="link-btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api.unclaimPerson(treeId, person.id);
                return t("claim.unlinked");
              })
            }
          >
            {t("claim.unlink")}
          </button>
        )}
      </div>
    );
  }

  if (tree.my_claim_pending === person.id) {
    return (
      <div className="claim-strip waiting">
        <Hourglass size={15} aria-hidden />
        <span className="grow">{t("claim.pending")}</span>
      </div>
    );
  }

  // Offer the claim only to members without a profile or a pending claim,
  // and never on a ghost (a person that only exists in a proposal).
  if (!tree.my_role || tree.my_person || tree.my_claim_pending || person.id < 0) return null;
  return (
    <button
      type="button"
      className="claim-strip claim-offer"
      disabled={busy}
      title={t("claim.hint")}
      onClick={() =>
        run(async () => {
          const cr = await api.claimPerson(treeId, person.id);
          return cr.status === "approved" ? t("claim.done") : t("claim.sent");
        })
      }
    >
      <UserCheck size={15} aria-hidden />
      <span className="grow">{t("claim.button")}</span>
    </button>
  );
}
