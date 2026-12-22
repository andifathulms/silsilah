"use client";

import { useState } from "react";
import { Clock, Info, UserPlus, type LucideIcon } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useFeedback } from "@/components/ui/Feedback";
import type { MyJoinRequests } from "@/components/join/MyJoinRequests";
import { humanizeError } from "@/lib/errors";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Tree } from "@/lib/types";

const SHOWN = 5;

interface Row {
  key: string;
  icon: LucideIcon;
  tone?: "pending" | "info";
  text: string;
  /** " · {pohon}" or " · dikirim …", in --ink-soft. */
  after?: string;
  /** A second line (the admin's note). */
  note?: string;
  actions?: React.ReactNode;
  /** Two buttons: under 760 px they go under the words. */
  stacked?: boolean;
}

/** "Perlu perhatian" on Pohon saya (07 Task 10): what waits for the reader, tree by tree in card order, then their own
 *  join requests. Hidden when nothing does. */
export default function NeedsYou({ trees, requests, now }: { trees: Tree[]; requests: MyJoinRequests; now: Date | null }) {
  const { t, locale } = useI18n();
  const { confirm, toast } = useFeedback();
  const [all, setAll] = useState(false);

  const rows: Row[] = [];
  for (const tree of trees) {
    const pending = tree.pending_count ?? 0;
    const joiners = tree.join_request_count ?? 0;
    if (tree.my_can_review && pending > 0) {
      rows.push({
        key: `p${tree.id}`, icon: Clock, tone: "pending", text: t("home.needs.pending", { n: pending }), after: tree.name,
        actions: <Button size={40} href={`/trees/${tree.id}/usulan`}>{t("common.review")}</Button>,
      });
    }
    if (joiners > 0) {
      rows.push({
        key: `j${tree.id}`, icon: UserPlus, text: t("home.needs.join", { n: joiners }), after: tree.name,
        actions: <Button size={40} href={`/trees/${tree.id}/anggota`}>{t("common.review")}</Button>,
      });
    }
    if (!tree.my_can_review && pending > 0) {
      rows.push({
        key: `m${tree.id}`, icon: Clock, tone: "pending", text: t("home.needs.mine", { tree: tree.name }),
        actions: <Button size={40} href={`/trees/${tree.id}/usulan`}>{t("home.needs.see")}</Button>,
      });
    }
  }
  for (const r of requests.pending) {
    const wa = `https://wa.me/?text=${encodeURIComponent(t("joincode.remind", { tree: r.tree_name }))}`;
    rows.push({
      key: `r${r.id}`, icon: Clock, tone: "pending", text: t("home.needs.myJoin", { tree: r.tree_name }),
      after: now ? t("home.needs.sent", { when: relative(r.created_at, now, locale) }) : undefined,
      stacked: true,
      actions: (
        <>
          <a className="btn btn-dense" href={wa} target="_blank" rel="noopener noreferrer">{t("home.needs.remind")}</a>
          <Button
            variant="text"
            size={40}
            onClick={async () => {
              const ok = await confirm({
                title: t("home.needs.cancelTitle"),
                body: t("home.needs.cancelBody"),
                confirmLabel: t("home.needs.cancel"),
                cancelLabel: t("home.needs.keep"),
              });
              if (!ok) return;
              try {
                await requests.withdraw(r.id);
              } catch (err) {
                toast({ tone: "error", message: humanizeError(err, t) });
              }
            }}
          >
            {t("home.needs.cancel")}
          </Button>
        </>
      ),
    });
  }
  for (const r of requests.declined) {
    rows.push({ key: `d${r.id}`, icon: Info, tone: "info", text: t("home.needs.declined", { tree: r.tree_name }), note: r.note || undefined });
  }
  if (!rows.length) return null;

  const shown = all ? rows : rows.slice(0, SHOWN);
  return (
    <Card as="section" className="home-list" aria-labelledby="needs-you-title">
      <h2 id="needs-you-title" className="home-list-title">{t("home.needs.title")}</h2>
      <ul className="home-rows">
        {shown.map((row) => (
          <li key={row.key} className={`home-row${row.stacked ? " is-stacked" : ""}`}>
            <row.icon className={`icon home-row-icon${row.tone ? ` is-${row.tone}` : ""}`} aria-hidden />
            <div className="home-row-words">
              <p>
                {row.text}
                {row.after && <span className="home-row-after"> · {row.after}</span>}
              </p>
              {row.note && <p className="home-row-note">{row.note}</p>}
            </div>
            {row.actions && <div className="home-row-actions">{row.actions}</div>}
          </li>
        ))}
      </ul>
      {!all && rows.length > SHOWN && (
        <Button variant="text" onClick={() => setAll(true)}>{t("home.needs.more", { n: rows.length - SHOWN })}</Button>
      )}
    </Card>
  );
}
