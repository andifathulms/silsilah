import { OG_CONTENT_TYPE, OG_SIZE, ogCard, renderOgImage } from "@/lib/og-image";
import { getPatungan } from "@/lib/pay-server";
import { payPreview } from "@/lib/pay-words";

// Each patungan draws its own progress: never one picture prerendered at build time.
export const dynamic = "force-dynamic";
export const alt = "Patungan pohon keluarga";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** The patungan preview card (board OG, card 4): the family, how much is raised, the plan. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { card } = payPreview(await getPatungan(token));
  return card ? ogCard(card) : renderOgImage("id");
}
