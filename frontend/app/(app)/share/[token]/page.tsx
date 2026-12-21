import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import DeadLink from "@/components/share/DeadLink";
import ShareShell from "@/components/share/ShareShell";
import ShareTreeData from "@/components/share/ShareTreeData";
import TreeFrameSkeleton from "@/components/share/TreeFrameSkeleton";
import { familyTitle } from "@/lib/family-title";
import { fullName } from "@/lib/people";
import { getSharePayload, getShareProblem, getShareSummary, requestLocale } from "@/lib/share-server";
import { SEEN_COOKIE, readSeen, tokenKey } from "@/lib/share-seen";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/**
 * The link preview is what most of the family sees first (in WhatsApp), so it names the family and its size. Always
 * Indonesian, like the people sharing it (spec-share §1.1). The page itself stays noindex (next.config.js).
 */
export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { token } = await params;
  const s = await getShareSummary(token);
  const robots = { index: false, follow: false };
  if (!s) {
    const title = `Tautan pohon keluarga tidak aktif · ${SITE_NAME}`;
    const description = "Minta tautan terbaru di grup keluarga Anda.";
    return { title: { absolute: title }, description, robots, openGraph: { title, description, siteName: SITE_NAME, locale: "id_ID" } };
  }
  const family = familyTitle(cut(s.tree_name, 38), "id");
  const first = s.founders[0];
  const title = s.scope === "branch" && first ? `Cabang ${fullName(first)} · ${family}` : family;
  const facts = [s.people ? `${s.people} orang` : "", s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""]
    .filter(Boolean)
    .join(" · ");
  const description = `${facts ? `${facts}. ` : ""}Lihat silsilahnya dan temukan bagaimana Anda bersaudara.`;
  return {
    title: { absolute: title },
    description,
    robots,
    openGraph: { type: "website", url: `${SITE_URL}/share/${token}`, siteName: SITE_NAME, title, description, locale: "id_ID" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharePage({ params, searchParams }: Props) {
  const [{ token }, sp, locale] = await Promise.all([params, searchParams, requestLocale()]);
  const summary = await getShareSummary(token);
  if (!summary) return <DeadLink kind={(await getShareProblem(token)) === "failed" ? "failed" : "gone"} locale={locale} href={`/share/${token}`} />;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const person = Number(one("p")) || null;
  const list = one("v") === "daftar";
  const key = await tokenKey(token);
  const seen = !!key && readSeen((await cookies()).get(SEEN_COOKIE)?.value).includes(key);
  const cover = !seen && !person && !list && one("gabung") !== "1" && summary.people > 0;
  const data = <ShareTreeData token={token} />;
  if (list) await getSharePayload(token); // without JavaScript nothing streamed would ever show
  return (
    <ShareShell token={token} summary={summary} locale={locale} cover={cover} person={person} list={list} join={one("gabung") === "1"}>
      {list ? data : <Suspense fallback={<TreeFrameSkeleton />}>{data}</Suspense>}
    </ShareShell>
  );
}
