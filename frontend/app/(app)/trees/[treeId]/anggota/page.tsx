"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Person, Tree } from "@/lib/types";
import TopBar from "@/components/TopBar";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/states/EmptyState";
import ErrorState from "@/components/ui/states/ErrorState";
import MembersPanel from "@/components/members/MembersPanel";

/** Members and invitations (phase 03; phase 07 redesigns it). `?tab=undangan` scrolls to the invitations. The
 *  invitation endpoints answer only the owner, so everyone else reads why. */
export default function AnggotaPage() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const { t } = useI18n();
  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      const [tr, g] = await Promise.all([api.getTree(treeId), api.getGraph(treeId)]);
      setTree(tr);
      setPeople(g.people);
    } catch (err) {
      setError(err);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/anggota`);
      return;
    }
    load();
  }, [load, router, treeId]);

  const owner = tree?.my_role === "owner";
  // "Undang" lands here: bring the invitations into view once they are drawn.
  useEffect(() => {
    if (!owner || new URLSearchParams(window.location.search).get("tab") !== "undangan") return;
    const id = window.setTimeout(() => document.querySelector(".codes")?.scrollIntoView({ block: "start" }), 300);
    return () => window.clearTimeout(id);
  }, [owner]);

  const back = (
    <Link href={`/trees/${treeId}`} className="btn btn-text">
      <ArrowLeft className="icon" aria-hidden />
      {t("workspace.backToTree")}
    </Link>
  );

  return (
    <>
      <TopBar context={back} back={{ label: tree?.name ?? t("workspace.backToTree"), href: `/trees/${treeId}` }} />
      <main className="page-content">
        {error ? (
          <ErrorState
            level="page"
            error={error}
            back={{ label: t("workspace.backToTrees"), href: "/trees" }}
            onRetry={error instanceof ApiError && (error.status === 403 || error.status === 404) ? undefined : load}
          />
        ) : (
          <>
            <PageHeader overline={tree?.name} title={t("tree.members")} subtitle={t("tree.membersSub")} />
            {tree &&
              (owner ? (
                <MembersPanel treeId={treeId} tree={tree} people={people} onTreeChanged={load} />
              ) : (
                <EmptyState
                  title={t("members.ownerOnlyTitle")}
                  body={t("members.ownerOnlyBody")}
                  action={<Button href={`/trees/${treeId}`}>{t("workspace.backToTree")}</Button>}
                />
              ))}
          </>
        )}
      </main>
    </>
  );
}
