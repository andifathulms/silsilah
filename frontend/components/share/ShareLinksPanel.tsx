"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Person, ShareLink } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { useFeedback } from "@/components/ui/Feedback";
import { Check, Copy, GitBranch, Link2, Network } from "lucide-react";

interface Props {
  treeId: number;
  people: Person[];
}

function publicUrl(token: string): string {
  if (typeof window === "undefined") return `/share/${token}`;
  return `${window.location.origin}/share/${token}`;
}

/**
 * Manager for read-only public links (owner and editors; a link can be
 * revoked by the owner or whoever made it). A link is either whole-tree
 * or scoped to a single person's branch (open question #21). Anonymous
 * visitors see Viewer-level privacy.
 */
export default function ShareLinksPanel({ treeId, people }: Props) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [scope, setScope] = useState<"whole_tree" | "branch">("whole_tree");
  const [rootPerson, setRootPerson] = useState<number | "">("");
  const [includeAncestors, setIncludeAncestors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  async function load() {
    try {
      setLinks(await api.listShareLinks(treeId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load links");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (scope === "branch" && rootPerson === "") {
      setError(t("share.pickRoot"));
      return;
    }
    try {
      await api.createShareLink(treeId, {
        root_person: scope === "branch" ? Number(rootPerson) : null,
        include_ancestors: scope === "branch" ? includeAncestors : false,
      });
      setRootPerson("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create link");
    }
  }

  async function copy(link: ShareLink) {
    const url = publicUrl(link.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(link.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt("Copy this link:", url);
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
    await api.deleteShareLink(treeId, id);
    await load();
  }

  const sorted = [...people].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      {links.length === 0 ? (
        <p className="muted">{t("share.noLinks")}</p>
      ) : (
        <div className="field">
          {links.map((l) => (
            <div key={l.id} className="share-link-row">
              <div className="row spread wrap gap-sm">
                <span className="row gap-xs">
                  <span className={`badge ${l.scope === "branch" ? "" : "forest"}`}>
                    {l.scope === "branch" ? <GitBranch size={12} /> : <Network size={12} />}
                    {l.scope === "branch" ? t("share.branchBadge") : t("share.wholeTreeBadge")}
                  </span>
                  {l.root_person_name && (
                    <span className="muted text-sm">
                      {l.root_person_name}
                      {l.include_ancestors ? " + " + t("panel.grandparents").toLowerCase() : ""}
                    </span>
                  )}
                </span>
                <span className="row gap-xs">
                  <button className="sm" onClick={() => copy(l)}>
                    {copied === l.id ? <Check size={14} /> : <Copy size={14} />}
                    {copied === l.id ? t("members.copied") : t("members.copyLink")}
                  </button>
                  {l.can_revoke && (
                    <button className="danger sm" onClick={() => remove(l.id)}>
                      {t("members.revoke")}
                    </button>
                  )}
                </span>
              </div>
              <code className="share-link-url">{publicUrl(l.token)}</code>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={create}>
        <label>{t("share.create")}</label>
        <div className="field">
          <select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
            <option value="whole_tree">{t("share.wholeTree")}</option>
            <option value="branch">{t("share.branch")}</option>
          </select>
        </div>
        {scope === "branch" && (
          <>
            <div className="field">
              <label>{t("share.rootPerson")}</label>
              <select
                value={rootPerson}
                onChange={(e) => setRootPerson(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">{t("share.select")}</option>
                {sorted.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="check">
                <input
                  type="checkbox"
                  checked={includeAncestors}
                  onChange={(e) => setIncludeAncestors(e.target.checked)}
                />
                {t("share.includeAncestors")}
              </label>
            </div>
          </>
        )}
        {error && <div className="error">{error}</div>}
        <button className="primary" type="submit">
          <Link2 size={16} /> {t("share.createLink")}
        </button>
      </form>
    </div>
  );
}
