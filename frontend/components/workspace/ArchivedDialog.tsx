"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { lifespan } from "@/lib/format";
import { relativeTime } from "@/lib/proposals";
import type { ChangeRequest } from "@/lib/types";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import GenderGlyph from "@/components/ui/GenderGlyph";
import { DangerText } from "@/components/person-form/PersonForm";
import type { WorkspaceState } from "./Workspace";

/** Who archived a person and when: the newest approved request that archived or merged them away. */
function archivedBy(requests: ChangeRequest[], personId: number): ChangeRequest | null {
  let best: ChangeRequest | null = null;
  for (const cr of requests) {
    if (!cr.ops.some((op) => (op.action === "archive_person" || op.action === "merge_person") && op.target_person === personId)) continue;
    const at = cr.reviewed_at ?? cr.created_at;
    if (!best || at > (best.reviewed_at ?? best.created_at)) best = cr;
  }
  return best;
}

/**
 * "Orang yang diarsipkan" (spec-editor §4.7; BOARDS Ubah 8): restore per row, delete permanently for the owner. No
 * filled button: each row decides for itself. Opened by the top bar's ⋯ and `?panel=arsip`.
 */
export default function ArchivedDialog({ ws, open, onClose }: { ws: WorkspaceState; open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const phone = useMediaQuery(PHONE_QUERY);
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const treeId = ws.treeId;
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .listChangeRequests(treeId, { status: "approved", limit: 200 })
      .then((list) => alive && setRequests(list))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open, treeId]);

  const size = phone ? 48 : 40;
  return (
    <Dialog open={open} onClose={onClose} title={t("archive.title")} footer={<Button onClick={onClose}>{t("common.close")}</Button>}>
      <p className="ar-intro">{t("archive.intro")}</p>
      {ws.archived.length === 0 ? (
        <p className="ar-empty">{t("archive.empty")}</p>
      ) : (
        <ul className={`ar-list${phone ? " is-phone" : ""}`}>
          {ws.archived.map((p, i) => {
            const by = archivedBy(requests, p.id);
            const years = lifespan(p, locale);
            return (
              <li key={p.id} className="ar-row">
                <GenderGlyph gender={p.gender} />
                <div className="ar-text">
                  <p className="ar-name">{p.name}{years && <span className="num"> · {years}</span>}</p>
                  {by && (
                    <p className="ar-when">
                      {t("archive.when", { when: relativeTime(by.reviewed_at ?? by.created_at, locale), name: by.author_name ?? by.author_username ?? "?" })}
                    </p>
                  )}
                </div>
                <div className="ar-buttons">
                  <Button size={size} data-autofocus={i === 0 || undefined} onClick={() => void ws.restorePerson(p.id)}>{t("archive.restore")}</Button>
                  {ws.isOwner && <DangerText dense={!phone} onClick={() => void ws.deleteForever(p.id, p.name)}>{t("archive.delete")}</DangerText>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
