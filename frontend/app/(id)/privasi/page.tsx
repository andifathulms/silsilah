import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("privacy", "id");

export default function PrivasiPage() {
  return <LegalPage slug="privacy" locale="id" />;
}
