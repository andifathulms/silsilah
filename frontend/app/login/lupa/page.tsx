import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import ForgotForm from "./ForgotForm";

export const metadata: Metadata = { title: "Lupa kata sandi" };

/** Ask for a reset link (board Masuk, frames 7-8). Always light. */
export default async function ForgotPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="auth" data-theme="light">
      <SiteHeader variant="focused" />
      <ForgotForm email={typeof sp.email === "string" ? sp.email : ""} />
    </div>
  );
}
