import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("contact", "id");

export default function KontakPage() {
  return <LegalPage slug="contact" locale="id" />;
}
