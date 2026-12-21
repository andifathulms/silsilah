import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import CodeForm from "./CodeForm";

export const metadata: Metadata = {
  title: "Gabung ke pohon keluarga",
  description: "Masukkan kode undangan dari keluarga Anda untuk melihat dan ikut melengkapi pohon keluarga.",
  robots: { index: false, follow: false },
};

/** Typing an invite code (spec-share §3.1). Always light. */
export default function JoinCodePage() {
  return (
    <div className="auth" data-theme="light">
      <SiteHeader variant="focused" />
      <CodeForm />
    </div>
  );
}
