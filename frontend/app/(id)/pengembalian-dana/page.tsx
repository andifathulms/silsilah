import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("refunds", "id");

export default function PengembalianDanaPage() {
  return <LegalPage slug="refunds" locale="id" />;
}
