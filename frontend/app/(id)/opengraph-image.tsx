import { COPY } from "@/lib/landing-copy";
import { OG_SIZE, renderOgImage } from "@/lib/og-image";

export const alt = COPY.id.meta.ogTitle;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage("id");
}
