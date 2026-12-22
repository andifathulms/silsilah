import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("privacy", "en");

export default function PrivacyPage() {
  return <LegalPage slug="privacy" locale="en" />;
}
