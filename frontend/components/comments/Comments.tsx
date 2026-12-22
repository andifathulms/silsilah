"use client";

import { useCallback, useEffect, useState } from "react";
import { Ellipsis, Info } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Textarea } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { relative, stamp } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Comment } from "@/lib/types";

interface Props {
  treeId: number;
  personId: number;
  personName: string;
  canPost: boolean;
  /** The reader's account: they may delete their own stories. */
  meId: number | null;
  /** The owner may delete any story. */
  isOwner: boolean;
}

/** Kisah dari keluarga (07 Task 26.3; Profil frame 4): the family's memories of this person. */
export default function Comments({ treeId, personId, personName, canPost, meId, isOwner }: Props) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.listComments(treeId, personId).then(setComments, setError);
  }, [treeId, personId]);
  useEffect(() => {
    setNow(new Date());
    load();
  }, [load]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await api.createComment(treeId, personId, body.trim());
      setBody("");
      setNow(new Date());
      load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: Comment) {
    const ok = await confirm({ title: t("comments.deleteTitle"), body: t("mem.deleteStoryBody"), confirmLabel: t("mem.deleteStory"), danger: true });
    if (!ok) return;
    try {
      await api.deleteComment(treeId, personId, c.id);
      load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!comments)
    return (
      <SkeletonScreen>
        <Skeleton height={64} />
      </SkeletonScreen>
    );

  return (
    <div className="prof-stories">
      {comments.length === 0 ? (
        <div className="prof-group">
          <p className="prof-answer">{t("comments.none")}</p>
          {canPost && <p className="prof-text">{t("mem.storiesEmptyBody", { name: personName })}</p>}
        </div>
      ) : (
        <ul className="prof-story-list">
          {comments.map((c) => {
            const name = c.author_ref?.name || c.author_username || "—";
            const mine = meId != null && c.author === meId;
            return (
              <li key={c.id} className="prof-story">
                <Avatar person={{ name, gender: c.author_ref?.gender ?? "" }} size={40} />
                <div className="prof-story-words">
                  <p className="prof-story-head">
                    <b>{name}</b>
                    {now && (
                      <time className="prof-note" dateTime={c.created_at} title={stamp(c.created_at, locale)}>
                        {relative(c.created_at, now, locale)}
                      </time>
                    )}
                  </p>
                  <p className="prof-text prof-notes">{c.body}</p>
                </div>
                {(mine || isOwner) && (
                  <Menu label={t("mem.storyMenu")} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
                    <MenuItem danger onSelect={() => void remove(c)}>{t("mem.deleteStory")}</MenuItem>
                  </Menu>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canPost ? (
        <form onSubmit={post} className="prof-composer">
          <Field label={t("mem.composer", { name: personName })}>
            <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <div>
            <Button type="submit" loading={busy} disabled={!body.trim()}>{t("mem.send")}</Button>
          </div>
        </form>
      ) : (
        <p className="prof-lock-row"><Info size={16} aria-hidden /> {t("mem.storiesClosed")}</p>
      )}
    </div>
  );
}
