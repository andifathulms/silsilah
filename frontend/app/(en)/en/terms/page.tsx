import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("terms", "en");

export default function TermsPage() {
  return <LegalPage slug="terms" locale="en" />;
}
