"use client";

import { useEffect, useState } from "react";
import { Hourglass } from "lucide-react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { relativeTime } from "@/lib/proposals";
import type { JoinRequest } from "@/lib/types";

/** "Menunggu admin" on My trees: your requests that are still waiting. */
export default function MyJoinRequests() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<JoinRequest[]>([]);

  const load = () => api.myJoinRequests().then(setItems).catch(() => setItems([]));
  useEffect(() => {
    load();
  }, []);

  const pending = items.filter((r) => r.status === "pending");
  const declined = items.filter((r) => r.status === "declined" && r.decided_at && Date.now() - new Date(r.decided_at).getTime() < 14 * 864e5);
  if (!pending.length && !declined.length) return null;

  return (
    <section className="my-joinreqs">
      {pending.map((r) => {
        const wa = `https://wa.me/?text=${encodeURIComponent(t("joincode.remind", { tree: r.tree_name }))}`;
        return (
          <div key={r.id} className="my-joinreq">
            <Hourglass size={16} aria-hidden />
            <div className="grow">
              <div className="strong">{t("joincode.waiting", { tree: r.tree_name })}</div>
              <div className="muted text-xs">
                {[t(`role.${r.role}`), r.person_name && t("joincode.as", { name: r.person_name }), relativeTime(r.created_at, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <a className="btn sm" href={wa} target="_blank" rel="noopener noreferrer">{t("joincode.remindBtn")}</a>
            <button type="button" className="sm ghost" onClick={() => api.withdrawJoinRequest(r.id).then(load)}>
              {t("joincode.withdraw")}
            </button>
          </div>
        );
      })}
      {declined.map((r) => (
        <div key={r.id} className="my-joinreq declined">
          <div className="grow">
            <div className="strong">{t("joincode.declined", { tree: r.tree_name })}</div>
            {r.note && <div className="muted text-xs">{r.note}</div>}
          </div>
        </div>
      ))}
    </section>
  );
}
