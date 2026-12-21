import type { Metadata } from "next";
import Landing from "@/components/landing/Landing";
import { landingMetadata } from "@/lib/seo";

export const metadata: Metadata = landingMetadata("id");

/** Indonesian landing page (the default language). English lives at /en. */
export default function HomePage() {
  return <Landing locale="id" />;
}
