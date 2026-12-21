import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import { familyTitle } from "@/lib/family-title";
import { getJoinSummary } from "@/lib/join-server";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import CodeForm from "../CodeForm";
import JoinFlow from "./JoinFlow";

type Props = { params: Promise<{ token: string }> };

/** The WhatsApp preview of an invitation (spec-share §3.4): who invites to which family; a code that no longer works
 *  says so. Always Indonesian; never indexed. Shares the page's one lookup (lib/join-server.ts). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const look = await getJoinSummary(token);
  const robots = { index: false, follow: false };
  let title = `Undangan pohon keluarga · ${SITE_NAME}`;
  let description = "Kode ini tidak bisa dipakai lagi. Minta kode baru ke admin keluarga.";
  if (look.ok && look.summary.usable) {
    const s = look.summary;
    const family = familyTitle(s.tree_name, "id");
    title = s.inviter_name ? `${s.inviter_name} mengundang Anda ke ${family}` : `Undangan ke ${family}`;
    description = `${s.people} orang · ${s.generations} generasi. Ketuk untuk bergabung di ${SITE_NAME}.`;
  }
  return {
    title: { absolute: title },
    description,
    robots,
    openGraph: { type: "website", url: `${SITE_URL}/join/${token}`, siteName: SITE_NAME, title, description, locale: "id_ID" },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * An invitation (spec-share §3.2): a code nobody knows goes back to the code form with the reason, an expired one names
 * its date there, a used-up or cancelled one names the family and the reason, a usable one opens the three steps.
 * Always light; noindex (next.config.js and the metadata).
 */
export default async function JoinTokenPage({ params }: Props) {
  const { token } = await params;
  const look = await getJoinSummary(token);
  let body: React.ReactNode;
  if (!look.ok) body = <CodeForm initialCode={token} initialProblem={look.reason} />;
  else if (look.summary.problem === "expired") body = <CodeForm initialCode={token} initialProblem="expired" expiresAt={look.summary.expires_at} />;
  // Usable: the three steps. Used up or cancelled: the problem state, or the visitor's own waiting request (JoinFlow).
  else body = <JoinFlow code={token} summary={look.summary} />;
  return (
    <div className="auth" data-theme="light">
      <SiteHeader variant="focused" />
      {body}
    </div>
  );
}
