import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "Kata sandi baru" };

/** Make a new password from a reset link. Always light. */
export default async function ResetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  return (
    <div className="auth" data-theme="light">
      <SiteHeader variant="focused" />
      <ResetForm uid={one(sp.uid)} token={one(sp.token)} />
    </div>
  );
}
