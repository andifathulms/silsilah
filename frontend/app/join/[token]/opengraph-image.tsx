import { getJoinSummary } from "@/lib/join-server";
import { OG_CONTENT_TYPE, OG_SIZE, ogCard, renderOgImage } from "@/lib/og-image";

// Each invitation draws its own family: never one picture prerendered at build time.
export const dynamic = "force-dynamic";
export const alt = "Undangan ke pohon keluarga";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** The invitation preview card (board OG, card 3): the family, who invites, its size. A code that no longer works gets
 *  the generic card. Always Indonesian. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const look = await getJoinSummary(token);
  if (!look.ok || !look.summary.usable) return renderOgImage("id");
  const s = look.summary;
  const stats = [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""].filter(Boolean).join(" · ");
  return ogCard({ label: "Undangan", title: s.tree_name, note: s.inviter_name ? `${s.inviter_name} mengundang Anda` : undefined, stats });
}
