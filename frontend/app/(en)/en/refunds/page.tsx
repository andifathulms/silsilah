import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("refunds", "en");

export default function RefundsPage() {
  return <LegalPage slug="refunds" locale="en" />;
}
