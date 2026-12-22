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
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/states/ErrorState";
import ProposalsPanel from "@/components/proposals/ProposalsPanel";

/** Every proposal of a tree, behind "Lihat semua usulan" (phase 03; phase 07 redesigns it). `?p=` filters by person. */
export default function UsulanPage() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const { t } = useI18n();
  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [personId, setPersonId] = useState<number | null>(null);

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
      router.replace(`/login?next=/trees/${treeId}/usulan`);
      return;
    }
    const p = Number(new URLSearchParams(window.location.search).get("p"));
    setPersonId(p > 0 ? p : null);
    load();
  }, [load, router, treeId]);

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
            <PageHeader overline={tree?.name} title={t("proposals.title")} subtitle={t("proposals.sub")} />
            {tree && (
              <ProposalsPanel
                treeId={treeId}
                people={people}
                canReview={!!tree.my_can_review}
                treeName={tree.name}
                personId={personId}
                initialTab="pending"
                onChanged={load}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}
