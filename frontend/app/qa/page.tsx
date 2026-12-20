import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Gallery from "./Gallery";

export const metadata: Metadata = { title: "Komponen dasar", robots: { index: false, follow: false } };

/** Every primitive in every state, for the QA gate (CONTRACTS §9.5). Only in builds with NEXT_PUBLIC_QA=1. */
export default async function QaPage({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  if (process.env.NEXT_PUBLIC_QA !== "1") notFound();
  const { theme } = await searchParams;
  return <Gallery theme={theme === "dark" || theme === "light" ? theme : undefined} />;
}
