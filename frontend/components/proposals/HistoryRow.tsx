"use client";

import { useId, useState } from "react";
import { Archive, Check, ChevronDown, Info, Link, Merge, Pencil, Undo2, Unlink, UserPlus, type LucideIcon } from "lucide-react";
import { relative } from "@/lib/format";
import type { FeedItem } from "@/lib/history";
import { useI18n } from "@/lib/i18n";
import Button from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";

/** The icon of a feed item: what was done, or `info` for anything that did not happen. */
function iconOf(item: FeedItem): LucideIcon {
  if (item.status === "approved") return Check;
  if (item.status !== "auto" && item.status !== "log") return Info;
  const ops = item.request?.ops ?? [];
  if (ops.some((o) => o.action === "create_person")) return UserPlus;
  if (ops.some((o) => o.action === "merge_person")) return Merge;
  if (ops.some((o) => o.action === "archive_person" || o.action === "restore_person")) return Archive;
  if (ops.some((o) => o.action === "delete_relationship")) return Unlink;
  if (ops.some((o) => o.action === "create_relationship")) return Link;
  return Pencil;
}

const PILL: Partial<Record<FeedItem["status"], { key: string; tone: "success" | "info" }>> = {
  approved: { key: "cr.status.approved", tone: "success" },
  auto: { key: "cr.status.auto", tone: "success" },
  rejected: { key: "cr.status.rejected", tone: "info" },
  reverted: { key: "cr.status.reverted", tone: "info" },
  alternative: { key: "hist.pillAlternative", tone: "info" },
  withdrawn: { key: "cr.status.withdrawn", tone: "info" },
  stale: { key: "cr.status.stale", tone: "info" },
};

/** One entry of the tree's Riwayat (Usulan frame 5): the sentence with its actor, its lines, who and when, the
 *  reason, the status, and "Kembalikan" for a reviewer. The sentence unfolds the request's changes. */
export default function HistoryRow({
  item,
  now,
  canRevert,
  onRevert,
  changes,
}: {
  item: FeedItem;
  now: Date | null;
  canRevert: boolean;
  onRevert: () => void;
  /** The request's changes as the queue shows them, for the unfolded row. */
  changes: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const id = useId();
  const [open, setOpen] = useState(false);
  const Icon = iconOf(item);
  const pill = PILL[item.status];
  const actor = item.actor?.name;
  const words =
    actor && item.sentence.startsWith(actor) ? (
      <>
        <b>{actor}</b>
        {item.sentence.slice(actor.length)}
      </>
    ) : (
      item.sentence
    );
  const meta = [item.meta, now ? relative(item.at, now, locale) : null].filter(Boolean).join(" · ");
  return (
    <li className="card hist-row">
      <Icon className="hist-icon" size={20} aria-hidden />
      <div className="hist-words">
        {item.request ? (
          <button type="button" className="hist-sentence" aria-expanded={open} aria-controls={`${id}-changes`} onClick={() => setOpen((v) => !v)}>
            <span>{words}</span>
            <ChevronDown className="icon" size={20} aria-hidden />
          </button>
        ) : (
          <p className="hist-sentence">{words}</p>
        )}
        {item.lines.map((line, i) => (
          <p key={i} className="hist-line">
            {item.lines.length > 1 && <span className="hist-line-label">{line.label}: </span>}
            {line.from != null && <del>{line.from}</del>}
            {line.from != null && line.to != null && " → "}
            {line.to != null && <span>{line.to}</span>}
          </p>
        ))}
        {meta && <p className="hist-meta">{meta}</p>}
        {item.reason && <p className="hist-reason">{t("cr.reason", { reason: item.reason })}</p>}
        {open && (
          <div id={`${id}-changes`} className="hist-changes">
            {changes}
          </div>
        )}
      </div>
      <div className="hist-side">
        {pill && (
          <StatusPill status={pill.tone} icon={pill.tone === "success" ? Check : Info}>
            {t(pill.key)}
          </StatusPill>
        )}
        {canRevert && (
          <Button variant="text" icon={Undo2} onClick={onRevert}>{t("cr.revert")}</Button>
        )}
      </div>
    </li>
  );
}
