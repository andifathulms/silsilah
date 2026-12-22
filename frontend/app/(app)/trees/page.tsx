"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import GarisKeluarga from "@/components/brand/GarisKeluarga";
import SiteHeader from "@/components/chrome/SiteHeader";
import { useMe } from "@/components/chrome/useMe";
import CodeEntry from "@/components/join/CodeEntry";
import { useMyJoinRequests } from "@/components/join/MyJoinRequests";
import CreateTreeDialog, { NEW_TREE_KEY } from "@/components/trees/CreateTreeDialog";
import NeedsYou from "@/components/trees/NeedsYou";
import TreeCard from "@/components/trees/TreeCard";
import WeekInFamily from "@/components/trees/WeekInFamily";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { greetingKey } from "@/lib/greeting";
import { useI18n } from "@/lib/i18n";
import type { Tree } from "@/lib/types";

const LAST_TREES_KEY = "silsilah_last_trees";

/** Ids of the trees opened on this device, most recent first (the workspace writes them). */
function lastOpened(): number[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(LAST_TREES_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
}

const byActivity = (a: Tree, b: Tree) => (b.last_activity_at ?? b.created_at).localeCompare(a.last_activity_at ?? a.created_at);

/** Pohon saya (07 Task 10, Pohon-saya frames 1-7): what needs the reader, their trees, the week's occasions, a code. */
export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const { me } = useMe();
  const requests = useMyJoinRequests();
  const [trees, setTrees] = useState<Tree[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [creating, setCreating] = useState(false);
  // Device-dependent things (the clock, the order of this device, the tree just made) wait for the mount, so the
  // server's HTML and the first client render agree.
  const [now, setNow] = useState<Date | null>(null);
  const [recent, setRecent] = useState<number[]>([]);
  const [fresh, setFresh] = useState<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.listTrees().then(setTrees, setError);
  }, []);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login?next=/trees");
      return;
    }
    setNow(new Date());
    setRecent(lastOpened());
    try {
      const id = Number(window.sessionStorage.getItem(NEW_TREE_KEY));
      if (id) setFresh(id);
      window.sessionStorage.removeItem(NEW_TREE_KEY);
    } catch {
      /* storage blocked */
    }
    load();
  }, [load, router]);

  const ordered = useMemo(() => {
    if (!trees) return null;
    const rank = new Map(recent.map((id, i) => [id, i]));
    const first = trees.filter((tr) => rank.has(tr.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
    const rest = trees.filter((tr) => !rank.has(tr.id)).sort(byActivity);
    return [...first, ...rest];
  }, [trees, recent]);

  const greeting = now ? t(`home.greet.${greetingKey(now.getHours(), now.getMinutes())}`) : t("home.welcome");
  const hello = me?.first_name ? t("home.greetName", { greeting, name: me.first_name }) : greeting;

  const newButton = (
    <Button icon={Plus} onClick={() => setCreating(true)}>{t("home.newTree")}</Button>
  );
  const titleBlock = (
    <header className="home-top">
      <div className="home-top-words">
        <p className="home-greet">{hello}</p>
        <h1>{t("home.title")}</h1>
        <p className="home-lead">{t("home.subtitle")}</p>
      </div>
      <div className="home-top-action">{newButton}</div>
    </header>
  );

  let body: React.ReactNode;
  if (error && !trees) {
    body = (
      <>
        {titleBlock}
        <Card className="home-error">
          <ErrorState level="section" error={error} title={t("home.loadFailed")} onRetry={load} />
        </Card>
      </>
    );
  } else if (!ordered) {
    body = (
      <SkeletonScreen>
        <div className="home-skeleton">
          <div className="home-skeleton-head">
            <Skeleton width={160} height={16} />
            <Skeleton width={320} height={32} />
            <Skeleton width={360} height={16} />
          </div>
          <ul className="tree-grid">
            {[0, 1, 2].map((i) => (
              <li key={i} className={`tree-card${i === 2 ? " is-third" : ""}`}>
                <div className="card tree-card-skeleton">
                  <Skeleton width="70%" height={22} />
                  <Skeleton width="45%" height={14} />
                  <Skeleton width="40%" height={14} />
                  <Skeleton width="60%" height={14} />
                  <Skeleton width="35%" height={14} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </SkeletonScreen>
    );
  } else if (ordered.length === 0) {
    body = (
      <>
        <p className="home-greet">{hello}</p>
        <NeedsYou trees={[]} requests={requests} now={now} />
        <div className="only-narrow"><CodeEntry first /></div>
        <section className="home-empty">
          <span className="only-wide"><GarisKeluarga on="light" size="cover-desktop" /></span>
          <span className="only-narrow"><GarisKeluarga on="light" size="cover-phone" /></span>
          <h1>{t("home.empty.title")}</h1>
          <p className="home-empty-body">{t("home.empty.body")}</p>
          <Button variant="filled" size={56} icon={Plus} onClick={() => setCreating(true)}>{t("home.empty.create")}</Button>
          <ol className="home-steps">
            <li>{t("home.empty.step1")}</li>
            <li>{t("home.empty.step2")}</li>
            <li>{t("home.empty.step3")}</li>
          </ol>
          <div className="only-wide home-or-code">
            <p className="home-or"><span>{t("joincode.or")}</span></p>
            <CodeEntry first bare />
          </div>
        </section>
      </>
    );
  } else {
    const few = ordered.length <= 1;
    body = (
      <>
        {titleBlock}
        <NeedsYou trees={ordered} requests={requests} now={now} />
        {few && <div className="only-narrow"><CodeEntry /></div>}
        <ul className="tree-grid">
          {ordered.map((tree) => (
            <TreeCard key={tree.id} tree={tree} now={now} isNew={tree.id === fresh} />
          ))}
        </ul>
        <WeekInFamily trees={ordered} />
        <div className={`home-code${few ? " only-wide" : ""}`}><CodeEntry /></div>
      </>
    );
  }

  return (
    <>
      <SiteHeader variant="app" />
      <main className="page-content app-page home">{body}</main>
      <CreateTreeDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
