"use client";

import { useId, useState } from "react";
import { Clock, Info, Undo2 } from "lucide-react";
import ProposalCard, { ProposalChanges } from "@/components/proposals/ProposalCard";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { relative, stamp } from "@/lib/format";
import { groupByDay, type FeedItem } from "@/lib/history";
import { useI18n } from "@/lib/i18n";
import type { ChangeRequest, Person } from "@/lib/types";

const FIRST = 30;

const PILL: Partial<Record<FeedItem["status"], { key: string; tone: "pending" | "info" }>> = {
  pending: { key: "cr.status.pending", tone: "pending" },
  rejected: { key: "cr.status.rejected", tone: "info" },
  reverted: { key: "cr.status.reverted", tone: "info" },
  alternative: { key: "hist.pillAlternative", tone: "info" },
  withdrawn: { key: "cr.status.withdrawn", tone: "info" },
  stale: { key: "cr.status.stale", tone: "info" },
};

/**
 * Riwayat (07 Task 27; Profil frame 6): one feed of this person's requests and changes, newest first, by day. A
 * waiting proposal unfolds its card in place, with its actions; a reviewer can revert what was applied.
 */
export default function HistoryFeed({
  treeId,
  treeName,
  personName,
  items,
  error,
  onRetry,
  now,
  people,
  canReview,
  onRevert,
  onChanged,
}: {
  treeId: number;
  treeName: string;
  personName: string;
  items: FeedItem[] | null;
  error: unknown;
  onRetry: () => void;
  now: Date | null;
  people: Person[];
  canReview: boolean;
  onRevert: (cr: ChangeRequest) => void;
  onChanged: () => void;
}) {
  const { t, locale } = useI18n();
  const [limit, setLimit] = useState(FIRST);
  if (error) return <ErrorState level="section" error={error} onRetry={onRetry} />;
  if (!items || !now)
    return (
      <SkeletonScreen>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={48} />
        ))}
      </SkeletonScreen>
    );
  if (!items.length)
    return (
      <div className="prof-group">
        <p className="prof-answer">{t("pp.histEmptyTitle")}</p>
        <p className="prof-text">{t("pp.histEmptyBody", { name: personName })}</p>
      </div>
    );
  const groups = groupByDay(items.slice(0, limit), now, t, locale);
  return (
    <div className="prof-history">
      {groups.map((g) => (
        <section key={g.label} className="prof-day" aria-label={g.label}>
          <h2 className="prof-day-label">{g.label}</h2>
          <ol className="prof-feed">
            {g.items.map((item) => (
              <Entry
                key={item.key}
                item={item}
                now={now}
                treeId={treeId}
                treeName={treeName}
                people={people}
                canReview={canReview}
                onRevert={onRevert}
                onChanged={onChanged}
              />
            ))}
          </ol>
        </section>
      ))}
      {items.length > limit && (
        <div>
          <Button onClick={() => setLimit((n) => n + FIRST)}>{t("proposals.more")}</Button>
        </div>
      )}
    </div>
  );
}

function Entry({
  item,
  now,
  treeId,
  treeName,
  people,
  canReview,
  onRevert,
  onChanged,
}: {
  item: FeedItem;
  now: Date;
  treeId: number;
  treeName: string;
  people: Person[];
  canReview: boolean;
  onRevert: (cr: ChangeRequest) => void;
  onChanged: () => void;
}) {
  const { t, locale } = useI18n();
  const id = useId();
  const [open, setOpen] = useState(false);
  const cr = item.request;
  const pill = PILL[item.status];
  const pending = item.status === "pending";
  const decided = cr && item.status !== "auto" && item.status !== "approved";
  const revertable = canReview && cr?.status === "approved";
  return (
    <li className="prof-entry">
      {pending ? (
        <span className="prof-entry-pending" aria-hidden><Clock size={16} /></span>
      ) : item.actor ? (
        <Avatar person={{ name: item.actor.name, gender: item.actor.gender }} size={32} />
      ) : (
        <span className="prof-entry-pending is-plain" aria-hidden><Info size={16} /></span>
      )}
      <div className="prof-entry-words">
        <p className="prof-entry-head">
          <span className="prof-entry-sentence">{item.sentence}</span>
          <time className="prof-note" dateTime={item.at} title={stamp(item.at, locale)}>{relative(item.at, now, locale)}</time>
        </p>
        {item.lines.map((line, i) => (
          <p key={i} className="prof-entry-line">
            {item.lines.length > 1 && `${line.label}: `}
            {line.from != null && line.to != null ? `${line.from} → ${line.to}` : line.to ?? line.from}
          </p>
        ))}
        {pill && (
          <div>
            <StatusPill status={pill.tone} icon={pill.tone === "pending" ? Clock : Info}>{t(pill.key)}</StatusPill>
          </div>
        )}
        {item.reason && <p className="prof-entry-line">{t("cr.reason", { reason: item.reason })}</p>}
        {(pending || decided || revertable) && (
          <div className="prof-actions">
            {(pending || decided) && (
              <Button variant="text" size={40} aria-expanded={open} aria-controls={`${id}-cr`} onClick={() => setOpen((v) => !v)}>
                {t("pp.seeProposal")}
              </Button>
            )}
            {revertable && cr && (
              <Button variant="text" size={40} icon={Undo2} onClick={() => onRevert(cr)}>{t("cr.revert")}</Button>
            )}
          </div>
        )}
        {open && cr && (
          <div id={`${id}-cr`} className="prof-entry-cr">
            {pending ? (
              <ProposalCard treeId={treeId} cr={cr} people={people} canReview={canReview} treeName={treeName} onChanged={() => onChanged()} />
            ) : (
              <ProposalChanges cr={cr} people={people} idPrefix={id} />
            )}
          </div>
        )}
      </div>
    </li>
  );
}
