"use client";

import { useEffect, useState } from "react";
import { Copy, Link2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import { useFeedback } from "@/components/ui/Feedback";
import PersonPicker from "@/components/ui/PersonPicker";
import RadioCardGroup from "@/components/ui/RadioCard";
import Tag from "@/components/ui/Tag";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Person, Relationship, ShareLink } from "@/lib/types";

interface Props {
  treeId: number;
  people: Person[];
  relationships?: Relationship[];
}

function publicUrl(token: string): string {
  if (typeof window === "undefined") return `/share/${token}`;
  return `${window.location.origin}/share/${token}`;
}

/**
 * The link manager (owner and editors; a link is revoked by the owner or whoever made it): one card per link, whole
 * tree or one branch, and whether visitors may ask to join through it (05 Task 21). Visitors see Viewer-level privacy.
 */
export default function ShareLinksPanel({ treeId, people, relationships = [] }: Props) {
  const { t } = useI18n();
  const { confirm, toast } = useFeedback();
  const [links, setLinks] = useState<ShareLink[] | null>(null);
  const [scope, setScope] = useState<"whole_tree" | "branch">("whole_tree");
  const [rootPerson, setRootPerson] = useState<number | null>(null);
  const [includeAncestors, setIncludeAncestors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setLinks(await api.listShareLinks(treeId));
    } catch (err) {
      setLinks([]);
      setError(humanizeError(err, t));
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId]);

  async function create() {
    setError(null);
    if (scope === "branch" && rootPerson == null) {
      setError(t("share.pickRoot"));
      return;
    }
    setBusy(true);
    try {
      await api.createShareLink(treeId, {
        root_person: scope === "branch" ? rootPerson : null,
        include_ancestors: scope === "branch" ? includeAncestors : false,
      });
      setRootPerson(null);
      await load();
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function copy(link: ShareLink) {
    const url = publicUrl(link.token);
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: t("spub.copied"), tone: "success" });
    } catch {
      window.prompt(t("sharebtn.copy"), url);
    }
  }

  async function remove(id: number) {
    const ok = await confirm({
      title: t("share.revokeTitle"),
      body: t("share.revokeBody"),
      confirmLabel: t("members.revoke"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteShareLink(treeId, id);
      await load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  /** The switch moves at once and goes back if the save fails. */
  async function allowJoin(link: ShareLink, on: boolean) {
    setLinks((ls) => ls?.map((l) => (l.id === link.id ? { ...l, allow_join_requests: on } : l)) ?? ls);
    try {
      await api.updateShareLink(treeId, link.id, { allow_join_requests: on });
    } catch (err) {
      setLinks((ls) => ls?.map((l) => (l.id === link.id ? { ...l, allow_join_requests: !on } : l)) ?? ls);
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  return (
    <div className="slinks">
      {links && links.length === 0 && <p className="sharebtn-sub">{t("share.noLinks")}</p>}
      {links?.map((l) => (
        <Card key={l.id} as="section" className="slink">
          <div className="slink-head">
            <Tag variant={l.scope === "branch" ? "neutral" : "info"}>{l.scope === "branch" ? t("share.branch") : t("share.wholeTree")}</Tag>
            {l.root_person_name && (
              <span>{l.include_ancestors ? t("links.includeAncestors", { root: l.root_person_name }) : l.root_person_name}</span>
            )}
          </div>
          <p className="slink-url">{publicUrl(l.token)}</p>
          <div className="slink-actions">
            <button type="button" className="btn btn-dense" onClick={() => void copy(l)}>
              <Copy className="icon" aria-hidden />
              {t("members.copyLink")}
            </button>
            {l.can_revoke && (
              <button type="button" className="btn btn-danger btn-dense" onClick={() => void remove(l.id)}>
                {t("members.revoke")}
              </button>
            )}
          </div>
          {l.can_revoke && (
            <Checkbox checked={l.allow_join_requests} onChange={(on) => void allowJoin(l, on)} label={t("links.allowJoin")} />
          )}
        </Card>
      ))}

      <section className="slinks-new">
        <RadioCardGroup<"whole_tree" | "branch">
          label={t("share.create")}
          name={`slinks-scope-${treeId}`}
          value={scope}
          onChange={setScope}
          options={[
            { value: "whole_tree", title: t("share.wholeTree") },
            { value: "branch", title: t("share.branch") },
          ]}
        />
        {scope === "branch" && (
          <>
            <PersonPicker
              label={t("share.rootPerson")}
              people={people}
              relationships={relationships}
              value={rootPerson}
              onChange={setRootPerson}
            />
            <Checkbox checked={includeAncestors} onChange={setIncludeAncestors} label={t("share.includeAncestors")} />
          </>
        )}
        {error && <p className="sj-error" role="alert">{error}</p>}
        <div>
          <button type="button" className="btn btn-filled" onClick={() => void create()} disabled={busy} aria-busy={busy || undefined}>
            <Link2 className="icon" aria-hidden />
            {t("share.createLink")}
          </button>
        </div>
      </section>
    </div>
  );
}
