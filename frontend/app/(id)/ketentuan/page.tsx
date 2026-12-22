import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("terms", "id");

export default function KetentuanPage() {
  return <LegalPage slug="terms" locale="id" />;
}
