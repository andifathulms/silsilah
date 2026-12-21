import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";
import { fetchShareSummary } from "@/lib/share-server";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Pohon keluarga di Jejak Silsilah";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await fetchShareSummary(token);
  if (!s) return ogCard({ title: "Pohon keluarga" });
  return ogCard({
    label: s.scope === "branch" ? "Satu cabang pohon keluarga" : "Pohon keluarga",
    title: s.tree_name,
    stats: s.people
      ? [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""].filter(Boolean).join(" · ")
      : "Pohon keluarga yang baru dimulai",
  });
}
