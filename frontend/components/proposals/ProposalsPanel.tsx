"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { touchesPerson } from "@/lib/proposals";
import type { ChangeRequest, Person } from "@/lib/types";
import ProposalCard from "./ProposalCard";

interface Props {
  treeId: number;
  people: Person[];
  canReview: boolean;
  treeName?: string;
  /** Only show proposals that touch this person. */
  personId?: number | null;
  initialTab?: "pending" | "history";
  /** Called after any proposal changes, so the tree can reload. */
  onChanged?: () => void;
}

export default function ProposalsPanel({
  treeId,
  people,
  canReview,
  treeName,
  personId,
  initialTab = "pending",
  onChanged,
}: Props) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"pending" | "history">(initialTab);
  const [items, setItems] = useState<ChangeRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setItems(null);
    setError(null);
    try {
      const list = await api.listChangeRequests(treeId, {
        status: tab === "pending" ? "pending" : "approved,rejected,withdrawn,stale,reverted,alternative",
        limit: 100,
      });
      setItems(list);
    } catch (err) {
      setError(humanizeError(err, t));
    }
  }, [treeId, tab, personId, t]);

  useEffect(() => {
    load();
  }, [load]);

  function changed(next: ChangeRequest) {
    setItems((cur) => {
      if (!cur) return cur;
      // A pending proposal that got decided leaves the "Waiting" tab.
      if (tab === "pending" && next.status !== "pending") return cur.filter((x) => x.id !== next.id);
      return cur.map((x) => (x.id === next.id ? next : x));
    });
    onChanged?.();
  }

  const shown = personId != null && items ? items.filter((cr) => touchesPerson(cr, personId)) : items;

  return (
    <div className="cr-panel">
      <div className="segmented segmented-tight" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "pending"} className={tab === "pending" ? "active" : ""} onClick={() => setTab("pending")}>
          {t("proposals.tabPending")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "history"} className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
          {t("proposals.tabHistory")}
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {!shown && !error && <div className="cr-skeleton skeleton-card" aria-busy="true" />}
      {shown && shown.length === 0 && (
        <p className="muted">{tab === "pending" ? t("proposals.emptyPending") : t("proposals.emptyHistory")}</p>
      )}
      <div className="cr-list">
        {shown?.map((cr) => (
          <ProposalCard
            key={cr.id}
            treeId={treeId}
            cr={cr}
            people={people}
            canReview={canReview}
            treeName={treeName}
            onChanged={changed}
          />
        ))}
      </div>
    </div>
  );
}
