"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Comment } from "@/lib/types";
import { Trash2 } from "lucide-react";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useFeedback } from "@/components/ui/Feedback";

interface Props {
  treeId: number;
  personId: number;
  personName: string;
  canPost: boolean;
}

/** Collaborative memories/stories on a person. */
export default function Comments({ treeId, personId, personName, canPost }: Props) {
  const { t, locale } = useI18n();
  const { confirm } = useFeedback();
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setComments(await api.listComments(treeId, personId));
    } catch {
      setComments([]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId, personId]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await api.createComment(treeId, personId, body.trim());
      setBody("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    const ok = await confirm({
      title: t("comments.deleteTitle"),
      body: t("comments.deleteConfirm"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    await api.deleteComment(treeId, personId, id);
    await load();
  }

  return (
    <div>
      {comments.length === 0 ? (
        <p className={`muted ${canPost ? "" : "mb-0"}`}>
          {t("comments.none")} {canPost ? t("comments.shareMemory", { name: personName }) : ""}
        </p>
      ) : (
        <div className="comment-list">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <div className="avatar brand-av">
                {(c.author_username || "?").charAt(0).toUpperCase()}
              </div>
              <div className="grow">
                <div className="row spread gap-sm">
                  <strong className="text-sm">{c.author_username ?? "—"}</strong>
                  <time className="muted text-xs" dateTime={c.created_at}>
                    {relative(c.created_at, new Date(), locale)}
                  </time>
                </div>
                <p className="comment-body">{c.body}</p>
              </div>
              <button className="icon-btn sm ghost" onClick={() => remove(c.id)} title={t("common.delete")} aria-label={t("common.delete")}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {canPost && (
        <form onSubmit={post} className={comments.length ? "mt-md" : ""}>
          <textarea
            rows={2}
            placeholder={t("comments.placeholder", { name: personName })}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button className="primary form-gap" type="submit" disabled={busy || !body.trim()}>
            {busy ? t("comments.posting") : t("comments.post")}
          </button>
        </form>
      )}
    </div>
  );
}
