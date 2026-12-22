import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Blog Jejak Silsilah";

export default async function Image() {
  return ogCard({ label: "Blog", title: "Cerita keluarga, adat, dan leluhur", titleLines: 3, foot: "Ditulis tim Jejak Silsilah" });
}
