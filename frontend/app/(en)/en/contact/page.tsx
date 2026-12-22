import type { Metadata } from "next";
import LegalPage from "@/components/landing/LegalPage";
import { legalMetadata } from "@/lib/seo";

export const metadata: Metadata = legalMetadata("contact", "en");

export default function ContactPage() {
  return <LegalPage slug="contact" locale="en" />;
}
