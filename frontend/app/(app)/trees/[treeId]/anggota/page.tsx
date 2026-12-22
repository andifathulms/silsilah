"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Info, Plus } from "lucide-react";
import SiteHeader from "@/components/chrome/SiteHeader";
import { useMe } from "@/components/chrome/useMe";
import InviteDialog from "@/components/members/InviteDialog";
import InvitesTab from "@/components/members/InvitesTab";
import JoinRequests from "@/components/members/JoinRequests";
import MembersTab from "@/components/members/MembersTab";
import SettingsTab from "@/components/members/SettingsTab";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import NoticeRow from "@/components/ui/NoticeRow";
import PageHeader from "@/components/ui/PageHeader";
import Tabs, { TabPanel } from "@/components/ui/Tabs";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import StateScreen from "@/components/ui/states/StateScreen";
import TreeState from "@/components/ui/states/TreeState";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Invitation, Membership, Tree } from "@/lib/types";

type Tab = "anggota" | "undangan" | "pengaturan";
const tabOf = (v: string | null): Tab => (v === "undangan" || v === "pengaturan" ? v : "anggota");

/** Anggota (07 Task 14, Anggota frames 1-9): members and roles, invitations and share links, the tree's settings.
 *  The owner sees all of it; the backup admin only who waits to join; everyone else reads why not. */
export default function AnggotaPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Anggota />
    </Suspense>
  );
}

function Loading({ tree }: { tree?: Tree | null }) {
  const { t } = useI18n();
  return (
    <>
      <SiteHeader variant="app" back={tree ? { label: tree.name, href: `/trees/${tree.id}` } : { label: t("nav.myTrees"), href: "/trees" }} />
      <main className="page-content app-page members">
        <SkeletonScreen>
          <div className="members-skeleton">
            <Skeleton width={200} height={38} />
            <Skeleton width={360} height={48} />
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={64} />
            ))}
          </div>
        </SkeletonScreen>
      </main>
    </>
  );
}

function Anggota() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const search = useSearchParams();
  const { t } = useI18n();
  const { me } = useMe();
  const { toast } = useFeedback();
  const [tree, setTree] = useState<Tree | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [members, setMembers] = useState<Membership[] | null>(null);
  const [membersError, setMembersError] = useState<unknown>(null);
  const [codes, setCodes] = useState<Invitation[] | null>(null);
  const [codesError, setCodesError] = useState<unknown>(null);
  const [inviting, setInviting] = useState(false);
  const [shown, setShown] = useState<Invitation | null>(null);
  const [takeoverOpen, setTakeoverOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // "14 menit lalu" waits for the mount, so the server's HTML and the first client render agree.
  const [now, setNow] = useState<Date | null>(null);
  const tab = tabOf(search.get("tab"));

  const loadTree = useCallback(() => {
    setError(null);
    return api.getTree(treeId).then(setTree, setError);
  }, [treeId]);
  const loadMembers = useCallback(() => {
    setMembersError(null);
    api.listMembers(treeId).then(setMembers, setMembersError);
  }, [treeId]);
  const loadCodes = useCallback(() => {
    setCodesError(null);
    api.listInvitations(treeId).then(setCodes, setCodesError);
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/anggota`);
      return;
    }
    setNow(new Date());
    loadTree();
  }, [loadTree, router, treeId]);

  const owner = tree?.my_role === "owner";
  useEffect(() => {
    if (!owner) return;
    loadMembers();
    loadCodes();
  }, [owner, loadMembers, loadCodes]);

  function choose(next: string) {
    const q = new URLSearchParams(window.location.search);
    if (next === "anggota") q.delete("tab");
    else q.set("tab", next);
    const qs = q.toString();
    window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", qs ? `?${qs}` : window.location.pathname);
  }

  async function takeover() {
    if (!tree) return;
    const confirming = tree.takeover_state === "confirm";
    setBusy(true);
    try {
      await api.takeover(treeId);
      setTakeoverOpen(false);
      toast({ tone: "success", message: t(confirming ? "backup.done" : "backup.requested") });
      await loadTree();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <>
        <SiteHeader variant="app" back={{ label: t("nav.myTrees"), href: "/trees" }} />
        <main className="page-content app-page">
          <TreeState error={error} onRetry={() => void loadTree()} />
        </main>
      </>
    );
  }
  if (!tree || (owner && !members && !membersError)) return <Loading tree={tree} />;

  const back = { label: tree.name, href: `/trees/${treeId}` };
  const crumbs = (
    <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: t("tree.members") }]} />
  );

  // Frame 9: not the owner and not reviewing for them.
  if (!owner && !tree.my_can_review) {
    return (
      <>
        <SiteHeader variant="app" back={back} />
        <main className="page-content app-page">
          <StateScreen
            icon={Info}
            motif={false}
            title={t("members.notOwnerTitle")}
            body={t("members.notOwnerBody")}
            actions={<Button href={`/trees/${treeId}`}>{t("workspace.backToTree")}</Button>}
          />
        </main>
      </>
    );
  }

  // Frame 7: the backup admin sees who waits to join, and may ask to take over.
  if (!owner) {
    const state = tree.takeover_state;
    return (
      <>
        <SiteHeader variant="app" back={back} />
        {state && (
          <NoticeRow
            tone="pending"
            action={state === "waiting" ? undefined : { label: t(state === "confirm" ? "backup.confirm" : "backup.request"), onClick: () => setTakeoverOpen(true) }}
          >
            {state === "waiting"
              ? t("backup.waiting")
              : state === "confirm"
                ? t("backup.canConfirm")
                : t("backup.canRequest", { n: tree.owner_inactive_days ?? 0 })}
          </NoticeRow>
        )}
        <main className="page-content app-page members">
          {crumbs}
          <PageHeader title={t("tree.members")} subtitle={t("tree.membersSub")} />
          <JoinRequests treeId={treeId} tree={tree} now={now} showEmpty onChanged={() => void loadTree()} />
        </main>
        <ConfirmDialog
          open={takeoverOpen}
          title={t(state === "confirm" ? "backup.confirmTitle" : "backup.requestTitle")}
          body={t(state === "confirm" ? "backup.confirmBody" : "backup.requestBody")}
          confirmLabel={t(state === "confirm" ? "backup.confirm" : "backup.request")}
          disabled={busy}
          onConfirm={takeover}
          onCancel={() => setTakeoverOpen(false)}
        />
      </>
    );
  }

  const activeCodes = (codes ?? []).filter((c) => !c.problem).length;
  const list = members ?? [];
  return (
    <>
      <SiteHeader variant="app" back={back} />
      <main className="page-content app-page members">
        {crumbs}
        <PageHeader
          title={t("tree.members")}
          subtitle={t("tree.membersSub")}
          actions={
            <Button variant="filled" icon={Plus} onClick={() => { setShown(null); setInviting(true); }}>
              {t("members.inviteCta")}
            </Button>
          }
        />
        <div className="members-body">
          <Tabs
            label={t("members.tabs")}
            idPrefix="anggota"
            active={tab}
            onChange={choose}
            tabs={[
              { id: "anggota", label: t("members.tabMembers", { n: list.length }) },
              { id: "undangan", label: t("members.tabInvites", { n: activeCodes }) },
              { id: "pengaturan", label: t("members.tabSettings") },
            ]}
          />
          <TabPanel id="anggota" active={tab} idPrefix="anggota">
            {membersError ? (
              <ErrorState level="section" error={membersError} title={t("members.listFailed")} onRetry={loadMembers} />
            ) : (
              <MembersTab
                treeId={treeId}
                tree={tree}
                members={list}
                meId={me?.id ?? null}
                now={now}
                onMembers={setMembers}
                onChanged={() => {
                  loadMembers();
                  void loadTree();
                }}
              />
            )}
          </TabPanel>
          <TabPanel id="undangan" active={tab} idPrefix="anggota">
            <InvitesTab
              treeId={treeId}
              tree={tree}
              codes={codes}
              codesError={codesError}
              onReloadCodes={loadCodes}
              onCodes={setCodes}
              onShow={(inv) => {
                setShown(inv);
                setInviting(true);
              }}
              onCreate={() => {
                setShown(null);
                setInviting(true);
              }}
              onMembersChanged={loadMembers}
            />
          </TabPanel>
          <TabPanel id="pengaturan" active={tab} idPrefix="anggota">
            {membersError ? (
              <ErrorState level="section" error={membersError} title={t("members.listFailed")} onRetry={loadMembers} />
            ) : (
              <SettingsTab treeId={treeId} tree={tree} members={list} onTree={setTree} />
            )}
          </TabPanel>
        </div>
      </main>
      <InviteDialog
        open={inviting}
        onClose={() => setInviting(false)}
        treeId={treeId}
        tree={tree}
        shown={shown}
        onCreated={(inv) => setCodes((list) => (list ? [inv, ...list] : [inv]))}
      />
    </>
  );
}
