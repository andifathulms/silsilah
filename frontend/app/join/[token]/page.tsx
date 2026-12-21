import SiteHeader from "@/components/chrome/SiteHeader";
import { getJoinSummary } from "@/lib/join-server";
import CodeForm from "../CodeForm";
import JoinFlow from "./JoinFlow";

type Props = { params: Promise<{ token: string }> };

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
