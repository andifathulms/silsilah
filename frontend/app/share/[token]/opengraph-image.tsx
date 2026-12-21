import { familyTitle } from "@/lib/family-title";
import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";
import { fullName } from "@/lib/people";
import { getShareSummary } from "@/lib/share-server";

// Each link draws its own family: never one picture prerendered at build time (generateImageMetadata would make one).
export const dynamic = "force-dynamic";

/** The card's alternative text names the family and its size, so og:image:alt carries it too (05 Task 16). One image,
 *  id "kartu": its address ends in /kartu (the Bagikan dialog of Task 21 reads it from there). */
export async function generateImageMetadata({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await getShareSummary(token);
  const alt = s ? `Bagan ${familyTitle(s.tree_name, "id")}: ${s.people} orang dalam ${s.generations} generasi` : "Pohon keluarga di Jejak Silsilah";
  return [{ id: "kartu", alt, size: OG_SIZE, contentType: OG_CONTENT_TYPE }];
}

/** The share preview card (board OG, card 2): the family's name, its size and the couple it starts from. Always
 *  Indonesian, like the people sharing it (spec-share §1.1). */
export default async function Image({ params }: { params: Promise<{ token: string }>; id: Promise<string> }) {
  const { token } = await params;
  const s = await getShareSummary(token);
  if (!s) return ogCard({ title: "Pohon keluarga" });
  const extra = Math.max(0, s.founders.length - 3) + s.more_founders;
  return ogCard({
    label: s.scope === "branch" ? "Satu cabang pohon keluarga" : "Pohon keluarga",
    title: s.tree_name,
    stats: s.people
      ? [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""].filter(Boolean).join(" · ")
      : "Pohon keluarga yang baru dimulai",
    founders: s.founders.length
      ? { label: "Berawal dari", names: s.founders.slice(0, 3).map(fullName), more: extra > 0 ? `+${extra} lainnya` : undefined }
      : undefined,
  });
}
