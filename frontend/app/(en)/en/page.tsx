import type { Metadata } from "next";
import Landing from "@/components/landing/Landing";
import { landingMetadata } from "@/lib/seo";

export const metadata: Metadata = landingMetadata("en");

/** English landing page. Indonesian is the default, at /. */
export default function EnglishHomePage() {
  return <Landing locale="en" />;
}
